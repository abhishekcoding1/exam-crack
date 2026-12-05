"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const { promisify } = require("node:util");
const {
  assertSameOrigin,
  clientAddress,
  createRateLimiter,
  httpError,
  normalizeEmail,
  parseCookies,
  readJson,
  sendJson,
  sessionCookie,
  tokenHash
} = require("./http-utils");

const scrypt = promisify(crypto.scrypt);
const SESSION_COOKIE = "exam_learner_session";
const SESSION_DAYS = 30;
const MAX_RECORDS_RETURNED = 5000;
const MAX_SYNC_BATCH = 200;
const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(password, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString("base64")}$${hash.toString("base64")}`;
}

async function verifyPassword(password, stored) {
  const [scheme, n, r, p, salt, expected] = String(stored).split("$");
  if (scheme !== "scrypt" || !salt || !expected) return false;
  const expectedBytes = Buffer.from(expected, "base64");
  const actual = await scrypt(password, Buffer.from(salt, "base64"), expectedBytes.length, {
    N: Number(n), r: Number(r), p: Number(p)
  });
  return crypto.timingSafeEqual(actual, expectedBytes);
}

// A fixed hash lets failed look-ups cost the same time as a real password check.
const DUMMY_HASH_PROMISE = hashPassword(crypto.randomBytes(12).toString("hex"));

function cleanText(value, maxLength) {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, maxLength) : "";
}

function certificateCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(8);
  const chars = [...bytes].map(byte => alphabet[byte % alphabet.length]).join("");
  return `EC-${new Date().getUTCFullYear()}-${chars.slice(0, 4)}-${chars.slice(4)}`;
}

function normalizeActivity(record) {
  if (!record || typeof record !== "object") return null;
  const clientId = cleanText(record.clientId, 64);
  const exam = cleanText(record.exam, 120);
  if (!/^[\w-]{8,64}$/.test(clientId) || !exam) return null;
  const now = Date.now();
  const recorded = new Date(record.recordedAt);
  const recordedAt = Number.isNaN(recorded.getTime()) || recorded.getTime() > now + 5 * 60_000
    ? new Date(now)
    : recorded;
  if (record.type === "practice") {
    const topic = cleanText(record.topic, 80);
    if (!topic || typeof record.correct !== "boolean") return null;
    return { clientId, type: "practice", exam, topic, correct: record.correct, hits: null, total: null, answered: null, topicBreakdown: [], recordedAt };
  }
  if (record.type === "mock") {
    const total = Number.isInteger(record.total) && record.total > 0 && record.total <= 200 ? record.total : null;
    const hits = Number.isInteger(record.hits) && record.hits >= 0 ? record.hits : null;
    const answered = Number.isInteger(record.answered) && record.answered >= 0 ? record.answered : null;
    if (total === null || hits === null || hits > total || (answered !== null && answered > total)) return null;
    const topicBreakdown = Array.isArray(record.topicBreakdown)
      ? record.topicBreakdown.slice(0, 30).map(row => ({
        topic: cleanText(row?.topic, 80),
        correct: Number.isInteger(row?.correct) && row.correct >= 0 ? row.correct : 0,
        total: Number.isInteger(row?.total) && row.total >= 0 ? row.total : 0
      })).filter(row => row.topic && row.correct <= row.total)
      : [];
    return { clientId, type: "mock", exam, topic: null, correct: null, hits, total, answered, topicBreakdown, recordedAt };
  }
  return null;
}

function toClientRecord(row) {
  const base = { clientId: row.client_id, type: row.type, exam: row.exam, recordedAt: row.recorded_at };
  if (row.type === "practice") return { ...base, topic: row.topic, correct: Boolean(row.correct) };
  return { ...base, hits: row.hits, total: row.total, answered: row.answered, topicBreakdown: row.topic_breakdown };
}

function createLearnerSystem({ pool, rootDir }) {
  const loginLimiter = createRateLimiter(15 * 60 * 1000, 10);
  const registerLimiter = createRateLimiter(60 * 60 * 1000, 10);
  const newsletterLimiter = createRateLimiter(60 * 60 * 1000, 20);
  const certificateLimiter = createRateLimiter(60 * 60 * 1000, 30);

  function safeLearner(row) {
    return { id: row.id, name: row.name, email: row.email };
  }

  // Sign-in history for the admin Submissions view. A logging failure must never block a learner from signing in.
  async function recordLogin(request, { learnerId = null, email, event, success = true, failureReason = null }) {
    try {
      await pool.query(
        `INSERT INTO learner_logins (learner_id, email, event, success, failure_reason, ip_address, user_agent)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          learnerId,
          cleanText(email, 254) || "(blank)",
          event,
          success ? 1 : 0,
          failureReason,
          clientAddress(request).replace(/^::ffff:/, "").slice(0, 64),
          cleanText(request.headers["user-agent"], 255) || null
        ]
      );
    } catch (error) {
      console.error("[learner-api] Could not record sign-in history:", error.message);
    }
  }

  async function loadRecords(learnerId) {
    const result = await pool.query(
      `SELECT client_id, type, exam, topic, correct, hits, total, answered, topic_breakdown, recorded_at
       FROM (SELECT * FROM learner_activity WHERE learner_id = $1 ORDER BY recorded_at DESC, id DESC LIMIT $2) recent
       ORDER BY recorded_at ASC, id ASC`,
      [learnerId, MAX_RECORDS_RETURNED]
    );
    return result.rows.map(toClientRecord);
  }

  async function createSession(client, learnerId) {
    const token = crypto.randomBytes(32).toString("base64url");
    await client.query(
      "INSERT INTO learner_sessions (id, learner_id, token_hash, expires_at) VALUES ($1, $2, $3, DATE_ADD(UTC_TIMESTAMP(3), INTERVAL $4 DAY))",
      [crypto.randomUUID(), learnerId, tokenHash(token), SESSION_DAYS]
    );
    return sessionCookie(SESSION_COOKIE, token, { path: "/api", maxAgeSeconds: SESSION_DAYS * 86400, sameSite: "Lax" });
  }

  async function getLearner(request) {
    const token = parseCookies(request.headers.cookie).get(SESSION_COOKIE);
    if (!token) return null;
    const result = await pool.query(
      `SELECT l.id, l.name, l.email, s.id AS session_id
       FROM learner_sessions s JOIN learners l ON l.id = s.learner_id
       WHERE s.token_hash = $1 AND s.expires_at > UTC_TIMESTAMP(3) AND l.status = 'active'`,
      [tokenHash(token)]
    );
    return result.rows[0] || null;
  }

  async function requireLearner(request) {
    const learner = await getLearner(request);
    if (!learner) throw httpError(401, "Your session has ended. Log in again to continue.");
    return learner;
  }

  async function register(request, response) {
    registerLimiter(clientAddress(request), "Too many accounts were created from this network. Try again in an hour.");
    const body = await readJson(request);
    const name = cleanText(body.name, 60);
    const email = normalizeEmail(body.email);
    const password = typeof body.password === "string" ? body.password : "";
    if (!name) throw httpError(400, "Enter a display name to create your account.");
    if (!email) throw httpError(400, "Enter a valid email address.");
    if (password.length < 8 || password.length > 128) throw httpError(400, "Use a password between 8 and 128 characters.");
    const passwordHash = await hashPassword(password);
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const learner = { id: crypto.randomUUID(), name, email };
      try {
        await client.query(
          `INSERT INTO learners (id, email, name, password_hash, last_login_at, last_active_at)
           VALUES ($1, $2, $3, $4, UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))`,
          [learner.id, email, name, passwordHash]
        );
      } catch (error) {
        if (error.code === "ER_DUP_ENTRY") throw httpError(409, "An account with this email already exists. Log in instead.");
        throw error;
      }
      const cookie = await createSession(client, learner.id);
      await client.query("COMMIT");
      await recordLogin(request, { learnerId: learner.id, email, event: "register" });
      return sendJson(response, 201, { learner: safeLearner(learner), records: [] }, { "Set-Cookie": cookie });
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async function login(request, response) {
    const body = await readJson(request);
    const email = normalizeEmail(body.email);
    const password = typeof body.password === "string" ? body.password.slice(0, 128) : "";
    loginLimiter(`${clientAddress(request)}:${email}`, "Too many login attempts. Try again in 15 minutes.");
    const result = await pool.query("SELECT id, name, email, password_hash, status FROM learners WHERE email = $1", [email]);
    const learner = result.rows[0];
    const valid = await verifyPassword(password, learner ? learner.password_hash : await DUMMY_HASH_PROMISE);
    if (!learner || !valid) {
      await recordLogin(request, {
        learnerId: learner?.id || null,
        email: email || body.email,
        event: "failed",
        success: false,
        failureReason: learner ? "wrong_password" : "unknown_email"
      });
      throw httpError(401, "Email or password is incorrect. Check your details or create an account.");
    }
    if (learner.status !== "active") {
      await recordLogin(request, { learnerId: learner.id, email, event: "failed", success: false, failureReason: "suspended" });
      throw httpError(403, "This account has been suspended. Contact the Exam Crack team for help.");
    }
    const client = await pool.connect();
    let cookie;
    try {
      await client.query("BEGIN");
      await client.query("UPDATE learners SET last_login_at = UTC_TIMESTAMP(3), last_active_at = UTC_TIMESTAMP(3) WHERE id = $1", [learner.id]);
      cookie = await createSession(client, learner.id);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
    await recordLogin(request, { learnerId: learner.id, email, event: "login" });
    return sendJson(response, 200, { learner: safeLearner(learner), records: await loadRecords(learner.id) }, { "Set-Cookie": cookie });
  }

  async function logout(request, response) {
    const token = parseCookies(request.headers.cookie).get(SESSION_COOKIE);
    if (token) {
      const learner = await getLearner(request);
      await pool.query("DELETE FROM learner_sessions WHERE token_hash = $1", [tokenHash(token)]);
      if (learner) await recordLogin(request, { learnerId: learner.id, email: learner.email, event: "logout" });
    }
    return sendJson(response, 200, { ok: true }, {
      "Set-Cookie": sessionCookie(SESSION_COOKIE, "", { path: "/api", maxAgeSeconds: 0, sameSite: "Lax" })
    });
  }

  async function syncActivity(request, response) {
    const learner = await requireLearner(request);
    const body = await readJson(request, 256 * 1024);
    if (!Array.isArray(body.records) || body.records.length > MAX_SYNC_BATCH) {
      throw httpError(400, `Send between 1 and ${MAX_SYNC_BATCH} activity records.`);
    }
    const records = body.records.map(normalizeActivity).filter(Boolean);
    let accepted = 0;
    if (records.length) {
      // INSERT IGNORE skips records already synced (unique learner_id + client_id), so retries are safe.
      const result = await pool.query(
        `INSERT IGNORE INTO learner_activity
           (learner_id, client_id, type, exam, topic, correct, hits, total, answered, topic_breakdown, recorded_at)
         VALUES ?`,
        [records.map(record => [
          learner.id, record.clientId, record.type, record.exam, record.topic,
          record.correct === null ? null : Number(record.correct),
          record.hits, record.total, record.answered, JSON.stringify(record.topicBreakdown), record.recordedAt
        ])]
      );
      accepted = result.rowCount;
    }
    await pool.query("UPDATE learners SET last_active_at = UTC_TIMESTAMP(3) WHERE id = $1", [learner.id]);
    // Malformed records are acknowledged too, so the browser does not retry them forever.
    return sendJson(response, 200, {
      accepted,
      rejected: body.records.length - records.length,
      synced: body.records.map(record => typeof record?.clientId === "string" ? record.clientId : null).filter(Boolean)
    });
  }

  async function issueCertificate(request, response) {
    const learner = await requireLearner(request);
    certificateLimiter(learner.id, "Too many certificates were issued in the last hour. Try again later.");
    const body = await readJson(request);
    const name = cleanText(body.name, 60) || learner.name;
    const stats = await pool.query(
      `SELECT COALESCE(SUM(type = 'practice'), 0) AS practice_count,
              COALESCE(SUM(type = 'practice' AND correct = 1), 0) AS practice_correct,
              COALESCE(SUM(type = 'mock'), 0) AS mock_count
       FROM learner_activity WHERE learner_id = $1`,
      [learner.id]
    );
    const { practice_count: practiceCount, practice_correct: practiceCorrect, mock_count: mockCount } = stats.rows[0];
    if (!practiceCount && !mockCount) {
      throw httpError(400, "Complete at least one checked practice answer or mock test to unlock the certificate.");
    }
    const practiceAccuracy = practiceCount ? Math.round((practiceCorrect / practiceCount) * 100) : 0;
    const existing = await pool.query(
      `SELECT id, name_on_certificate, practice_count, practice_accuracy, mock_count, issued_at FROM certificates
       WHERE learner_id = $1 AND name_on_certificate = $2 AND practice_count = $3 AND mock_count = $4
         AND practice_accuracy = $5 AND revoked_at IS NULL
       ORDER BY issued_at DESC LIMIT 1`,
      [learner.id, name, practiceCount, mockCount, practiceAccuracy]
    );
    let row = existing.rows[0];
    let created = false;
    if (!row) {
      for (let attempt = 0; attempt < 5 && !row; attempt++) {
        const code = certificateCode();
        try {
          await pool.query(
            `INSERT INTO certificates (id, learner_id, name_on_certificate, practice_count, practice_accuracy, mock_count)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [code, learner.id, name, practiceCount, practiceAccuracy, mockCount]
          );
        } catch (error) {
          if (error.code === "ER_DUP_ENTRY") continue;
          throw error;
        }
        const result = await pool.query(
          "SELECT id, name_on_certificate, practice_count, practice_accuracy, mock_count, issued_at FROM certificates WHERE id = $1",
          [code]
        );
        row = result.rows[0];
      }
      if (!row) throw new Error("Could not allocate a unique certificate ID.");
      created = true;
    }
    return sendJson(response, created ? 201 : 200, {
      certificate: {
        id: row.id,
        name: row.name_on_certificate,
        practiceCount: row.practice_count,
        practiceAccuracy: row.practice_accuracy,
        mockCount: row.mock_count,
        issuedAt: row.issued_at
      }
    });
  }

  async function subscribe(request, response) {
    newsletterLimiter(clientAddress(request), "Too many sign-ups from this network. Try again later.");
    const body = await readJson(request);
    const email = normalizeEmail(body.email);
    if (!email) throw httpError(400, "Enter a valid email address.");
    const result = await pool.query(
      "INSERT IGNORE INTO newsletter_subscribers (email) VALUES ($1)",
      [email]
    );
    return sendJson(response, 200, { email, alreadySubscribed: result.rowCount === 0 });
  }

  async function initialize() {
    if (!pool) return;
    const schema = await fs.readFile(path.join(rootDir, "server", "learner-schema.sql"), "utf8");
    await pool.runScript(schema);
    await pool.query("DELETE FROM learner_sessions WHERE expires_at < UTC_TIMESTAMP(3) - INTERVAL 1 DAY");
    // Keep one year of sign-in history.
    await pool.query("DELETE FROM learner_logins WHERE created_at < UTC_TIMESTAMP(3) - INTERVAL 365 DAY");
  }

  async function handle(request, response, url) {
    if (!pool) {
      return sendJson(response, 503, { error: "Learner accounts are not configured on this server.", serverAccounts: false });
    }
    try {
      if (request.method !== "GET") assertSameOrigin(request);
      const route = `${request.method} ${url.pathname}`;
      if (route === "GET /api/learner/me") {
        const learner = await getLearner(request);
        return sendJson(response, 200, {
          serverAccounts: true,
          authenticated: Boolean(learner),
          learner: learner ? safeLearner(learner) : null,
          records: learner ? await loadRecords(learner.id) : []
        });
      }
      if (route === "POST /api/learner/register") return await register(request, response);
      if (route === "POST /api/learner/login") return await login(request, response);
      if (route === "POST /api/learner/logout") return await logout(request, response);
      if (route === "POST /api/learner/activity") return await syncActivity(request, response);
      if (route === "POST /api/learner/certificates") return await issueCertificate(request, response);
      if (route === "POST /api/newsletter") return await subscribe(request, response);
      return sendJson(response, 404, { error: "Endpoint was not found." });
    } catch (error) {
      if (!error.statusCode) console.error("[learner-api]", error);
      return sendJson(response, error.statusCode || 500, {
        error: error.statusCode ? error.message : "The request could not be completed. Please try again."
      });
    }
  }

  return { initialize, handle };
}

module.exports = { createLearnerSystem, hashPassword, normalizeActivity, verifyPassword };
