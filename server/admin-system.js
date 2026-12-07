"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const {
  assertSameOrigin,
  clientAddress,
  createRateLimiter,
  httpError,
  isLoopbackRequest,
  normalizeEmail,
  parseCookies,
  readJson,
  sendCsv,
  sendJson,
  sessionCookie,
  tokenHash
} = require("./http-utils");
const { hashPassword, verifyPassword } = require("./learner-system");

const PERMISSIONS = Object.freeze({
  view_dashboard: "View overview & analytics",
  view_learners: "View learner & certificate records",
  manage_learners: "Suspend learners & revoke certificates",
  view_audit: "View audit activity",
  manage_settings: "Manage app settings"
});
const ALLOWED_PERMISSIONS = new Set(Object.keys(PERMISSIONS));
const DEFAULT_SETTINGS = Object.freeze({
  announcement: "",
  maintenanceMode: false,
  modes: { practice: true, mock: true, interview: true },
  testimonials: []
});
const MAX_TESTIMONIALS = 6;
const MAX_TESTIMONIAL_PHOTO_BYTES = 3 * 1024 * 1024;
const TESTIMONIAL_PHOTO_PATTERN = /^\/assets\/testimonials\/[A-Za-z0-9][A-Za-z0-9_-]{0,49}\.(?:png|jpe?g|webp)$/i;
const MAGIC_LINK_MINUTES = 15;
const SESSION_DAYS = 30;
const INVITE_DAYS = 14;
const PAGE_SIZE = 25;
const SESSION_COOKIE = "exam_admin_session";
const IST_OFFSET_MINUTES = 330;
const UUID_PATTERN = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;
const CERTIFICATE_PATTERN = /^E[MC]-\d{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/;

function isValidTestimonial(value) {
  return Boolean(value && typeof value === "object"
    && typeof value.name === "string" && value.name.trim().length > 0 && value.name.length <= 80
    && typeof value.exam === "string" && value.exam.trim().length > 0 && value.exam.length <= 80
    && typeof value.quote === "string" && value.quote.trim().length > 0 && value.quote.length <= 500
    && typeof value.image === "string" && TESTIMONIAL_PHOTO_PATTERN.test(value.image));
}

function normalizeTestimonials(value) {
  if (!Array.isArray(value)) return [];
  return value.slice(0, MAX_TESTIMONIALS).map(entry => ({
    name: typeof entry?.name === "string" ? entry.name.trim().slice(0, 80) : "",
    exam: typeof entry?.exam === "string" ? entry.exam.trim().slice(0, 80) : "",
    quote: typeof entry?.quote === "string" ? entry.quote.trim().slice(0, 500) : "",
    image: typeof entry?.image === "string" ? entry.image.trim().slice(0, 140) : ""
  })).filter(isValidTestimonial);
}

function normalizePermissions(value) {
  if (!Array.isArray(value)) return [];
  const permissions = new Set(value.filter(permission => ALLOWED_PERMISSIONS.has(permission)));
  // Managing learners is meaningless without being able to see them.
  if (permissions.has("manage_learners")) permissions.add("view_learners");
  return [...permissions];
}

function normalizeSettings(value) {
  const settings = value && typeof value === "object" ? value : {};
  const modes = settings.modes && typeof settings.modes === "object" ? settings.modes : {};
  return {
    announcement: typeof settings.announcement === "string" ? settings.announcement.slice(0, 240) : "",
    maintenanceMode: settings.maintenanceMode === true,
    modes: {
      practice: modes.practice !== false,
      mock: modes.mock !== false,
      interview: modes.interview !== false
    },
    testimonials: normalizeTestimonials(settings.testimonials)
  };
}

function likePattern(value) {
  return `%${String(value || "").trim().slice(0, 120).replace(/[\\%_]/g, character => `\\${character}`)}%`;
}

function pageNumber(value) {
  const page = Number.parseInt(value, 10);
  return Number.isInteger(page) && page > 0 && page < 100_000 ? page : 1;
}

function percent(part, whole) {
  return whole ? Math.round((Number(part) / Number(whole)) * 100) : 0;
}

// Databases created before password sign-in was added need the column added once.
async function ensureAdminPasswordColumn(pool) {
  const result = await pool.query(
    `SELECT COUNT(*) AS found FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'admin_users' AND COLUMN_NAME = 'password_hash'`
  );
  if (!Number(result.rows[0].found)) {
    await pool.query("ALTER TABLE admin_users ADD COLUMN password_hash VARCHAR(255) NULL AFTER status");
  }
}

// Used by `npm run admin:password`. A new email becomes a Super Admin; an existing admin keeps its role.
async function setAdminPassword(pool, rawEmail, password) {
  const email = normalizeEmail(rawEmail);
  if (!email) throw new Error("Enter a valid admin email address.");
  if (typeof password !== "string" || password.length < 8 || password.length > 128) {
    throw new Error("Use a password between 8 and 128 characters.");
  }
  await ensureAdminPasswordColumn(pool);
  const passwordHash = await hashPassword(password);
  const existing = (await pool.query("SELECT id, role, status FROM admin_users WHERE email = $1", [email])).rows[0];
  if (existing?.status === "revoked") throw new Error("This admin's access was revoked. Re-invite them from the console first.");
  let role = existing?.role || "super_admin";
  if (existing) {
    await pool.query("UPDATE admin_users SET password_hash = $1 WHERE id = $2", [passwordHash, existing.id]);
  } else {
    await pool.query(
      "INSERT INTO admin_users (id, email, role, permissions, status, password_hash) VALUES ($1, $2, 'super_admin', '[]', 'active', $3)",
      [crypto.randomUUID(), email, passwordHash]
    );
  }
  await pool.query(
    "INSERT INTO admin_audit_log (actor_id, actor_email, action, target, details) VALUES (NULL, 'system', 'admin.password_set', $1, $2)",
    [email, JSON.stringify({ created: !existing, role })]
  );
  return { email, role, created: !existing };
}

function createAdminSystem({ pool, mailer, rootDir }) {
  const bootstrapEmail = normalizeEmail(process.env.ADMIN_BOOTSTRAP_EMAIL);
  const smtpHost = process.env.SMTP_HOST;
  const transport = smtpHost ? mailer.createTransport({
    host: smtpHost,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined
  }) : null;
  const signInLimiter = createRateLimiter(15 * 60 * 1000, 5);
  const passwordLimiter = createRateLimiter(15 * 60 * 1000, 8);
  // Compared against when the email has no password, so every failed attempt costs the same time.
  const dummyHashPromise = hashPassword(crypto.randomBytes(12).toString("hex"));

  function appOrigin(request) {
    if (process.env.APP_ORIGIN) return new URL(process.env.APP_ORIGIN).origin;
    return `http://${request.headers.host}`;
  }

  async function audit(client, actor, action, target = null, details = {}) {
    await client.query(
      "INSERT INTO admin_audit_log (actor_id, actor_email, action, target, details) VALUES ($1, $2, $3, $4, $5)",
      [actor?.id || null, actor?.email || "system", action, target, JSON.stringify(details)]
    );
  }

  async function inTransaction(work) {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const result = await work(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async function sendMail(to, subject, text) {
    const from = process.env.SMTP_FROM;
    if (!from) throw new Error("SMTP_FROM must be configured before email can be sent.");
    await transport.sendMail({ from, to, subject, text });
  }

  async function lookupEligibleEmail(client, email) {
    if (email === bootstrapEmail) return true;
    const result = await client.query(
      `SELECT 1 FROM admin_users WHERE email = $1 AND status = 'active'
       UNION ALL
       SELECT 1 FROM admin_invites WHERE email = $1 AND accepted_at IS NULL
         AND revoked_at IS NULL AND expires_at > UTC_TIMESTAMP(3)
       LIMIT 1`,
      [email]
    );
    return result.rowCount > 0;
  }

  async function createMagicLink(request, email) {
    const token = crypto.randomBytes(32).toString("base64url");
    await pool.query(
      "INSERT INTO admin_magic_links (id, email, token_hash, expires_at) VALUES ($1, $2, $3, DATE_ADD(UTC_TIMESTAMP(3), INTERVAL $4 MINUTE))",
      [crypto.randomUUID(), email, tokenHash(token), MAGIC_LINK_MINUTES]
    );
    const url = new URL("/admin/", appOrigin(request));
    url.hash = `token=${encodeURIComponent(token)}`;
    return url.href;
  }

  function emailUnavailable(request) {
    return !transport && (process.env.NODE_ENV === "production" || !isLoopbackRequest(request));
  }

  async function requestSignIn(request, response) {
    const body = await readJson(request);
    const email = normalizeEmail(body.email);
    if (!email) return sendJson(response, 400, { error: "Enter a valid email address." });
    signInLimiter(`${clientAddress(request)}:${email}`, "Too many sign-in requests. Try again in 15 minutes.");
    const genericMessage = "If this email has dashboard access, a sign-in link has been sent. Check your inbox.";
    if (!await lookupEligibleEmail(pool, email)) return sendJson(response, 200, { message: genericMessage });
    if (emailUnavailable(request)) {
      return sendJson(response, 503, { error: "Admin email delivery is not configured. Set SMTP settings before requesting a sign-in link." });
    }
    const link = await createMagicLink(request, email);
    if (transport) {
      await sendMail(email, "Your Exam Crack admin sign-in link",
        `Use this one-time link within ${MAGIC_LINK_MINUTES} minutes to open the Exam Crack admin console:\n\n${link}\n\nIf you did not request access, you can ignore this email.`);
      return sendJson(response, 200, { message: genericMessage });
    }
    return sendJson(response, 200, { message: "Development mode (no SMTP configured): open this local-only sign-in link.", developmentLink: link });
  }

  async function consumeSignIn(request, response) {
    const body = await readJson(request);
    if (typeof body.token !== "string" || body.token.length < 32 || body.token.length > 128) {
      return sendJson(response, 400, { error: "This sign-in link is invalid or expired." });
    }
    const sessionToken = crypto.randomBytes(32).toString("base64url");
    const outcome = await inTransaction(async client => {
      const tokenResult = await client.query(
        "SELECT id, email FROM admin_magic_links WHERE token_hash = $1 AND used_at IS NULL AND expires_at > UTC_TIMESTAMP(3) FOR UPDATE",
        [tokenHash(body.token)]
      );
      if (!tokenResult.rowCount) return { status: 400, error: "This sign-in link is invalid, expired or already used. Request a new one." };
      const email = tokenResult.rows[0].email;
      await client.query("UPDATE admin_magic_links SET used_at = UTC_TIMESTAMP(3) WHERE id = $1", [tokenResult.rows[0].id]);
      if (!await lookupEligibleEmail(client, email)) return { status: 403, error: "This email no longer has dashboard access." };
      const inviteResult = await client.query(
        `SELECT id, permissions FROM admin_invites WHERE email = $1 AND accepted_at IS NULL
         AND revoked_at IS NULL AND expires_at > UTC_TIMESTAMP(3) ORDER BY created_at DESC LIMIT 1 FOR UPDATE`,
        [email]
      );
      const isBootstrap = email === bootstrapEmail;
      const invite = inviteResult.rows[0];
      const existingUser = (await client.query("SELECT id, role FROM admin_users WHERE email = $1 FOR UPDATE", [email])).rows[0];
      const invitedPermissions = JSON.stringify(normalizePermissions(invite?.permissions || []));
      if (!existingUser) {
        await client.query(
          `INSERT INTO admin_users (id, email, role, permissions, status, last_login_at)
           VALUES ($1, $2, $3, $4, 'active', UTC_TIMESTAMP(3))`,
          [crypto.randomUUID(), email, isBootstrap ? "super_admin" : "partner", isBootstrap ? "[]" : invitedPermissions]
        );
      } else if (isBootstrap || existingUser.role === "super_admin") {
        await client.query(
          "UPDATE admin_users SET role = 'super_admin', permissions = '[]', status = 'active', last_login_at = UTC_TIMESTAMP(3) WHERE id = $1",
          [existingUser.id]
        );
      } else if (invite) {
        await client.query(
          "UPDATE admin_users SET permissions = $1, status = 'active', last_login_at = UTC_TIMESTAMP(3) WHERE id = $2",
          [invitedPermissions, existingUser.id]
        );
      } else {
        await client.query("UPDATE admin_users SET status = 'active', last_login_at = UTC_TIMESTAMP(3) WHERE id = $1", [existingUser.id]);
      }
      const user = (await client.query("SELECT id, email, role, permissions FROM admin_users WHERE email = $1", [email])).rows[0];
      if (invite) await client.query("UPDATE admin_invites SET accepted_at = UTC_TIMESTAMP(3) WHERE id = $1", [invite.id]);
      await client.query(
        "INSERT INTO admin_sessions (id, admin_id, token_hash, expires_at) VALUES ($1, $2, $3, DATE_ADD(UTC_TIMESTAMP(3), INTERVAL $4 DAY))",
        [crypto.randomUUID(), user.id, tokenHash(sessionToken), SESSION_DAYS]
      );
      await audit(client, user, "admin.login", user.email);
      return { status: 200, user };
    });
    if (outcome.error) return sendJson(response, outcome.status, { error: outcome.error });
    return sendJson(response, 200, { user: safeUser(outcome.user) }, {
      "Set-Cookie": sessionCookie(SESSION_COOKIE, sessionToken, { path: "/api/admin", maxAgeSeconds: SESSION_DAYS * 86400 })
    });
  }

  async function passwordSignIn(request, response) {
    const body = await readJson(request);
    const email = normalizeEmail(body.email);
    const password = typeof body.password === "string" ? body.password.slice(0, 128) : "";
    if (!email || !password) return sendJson(response, 400, { error: "Enter your admin email and password." });
    passwordLimiter(`${clientAddress(request)}:${email}`, "Too many sign-in attempts. Try again in 15 minutes.");
    const found = (await pool.query(
      "SELECT id, email, role, permissions, status, password_hash FROM admin_users WHERE email = $1",
      [email]
    )).rows[0];
    const usable = found && found.status === "active" && found.password_hash;
    const valid = await verifyPassword(password, usable ? found.password_hash : await dummyHashPromise);
    if (!usable || !valid) {
      await audit(pool, { id: null, email }, "admin.login_failed", email, { method: "password" });
      return sendJson(response, 401, { error: "Email or password is incorrect." });
    }
    const sessionToken = crypto.randomBytes(32).toString("base64url");
    await inTransaction(async client => {
      await client.query("UPDATE admin_users SET last_login_at = UTC_TIMESTAMP(3) WHERE id = $1", [found.id]);
      await client.query(
        "INSERT INTO admin_sessions (id, admin_id, token_hash, expires_at) VALUES ($1, $2, $3, DATE_ADD(UTC_TIMESTAMP(3), INTERVAL $4 DAY))",
        [crypto.randomUUID(), found.id, tokenHash(sessionToken), SESSION_DAYS]
      );
      await audit(client, found, "admin.login", found.email, { method: "password" });
    });
    return sendJson(response, 200, { user: safeUser(found) }, {
      "Set-Cookie": sessionCookie(SESSION_COOKIE, sessionToken, { path: "/api/admin", maxAgeSeconds: SESSION_DAYS * 86400 })
    });
  }

  function safeUser(user) {
    return { id: user.id, email: user.email, role: user.role, permissions: normalizePermissions(user.permissions) };
  }

  async function getSession(request) {
    const token = parseCookies(request.headers.cookie).get(SESSION_COOKIE);
    if (!token) return null;
    const result = await pool.query(
      `SELECT u.id, u.email, u.role, u.permissions, s.id AS session_id
       FROM admin_sessions s JOIN admin_users u ON u.id = s.admin_id
       WHERE s.token_hash = $1 AND s.expires_at > UTC_TIMESTAMP(3) AND u.status = 'active'`,
      [tokenHash(token)]
    );
    if (!result.rowCount) return null;
    await pool.query("UPDATE admin_sessions SET last_seen_at = UTC_TIMESTAMP(3) WHERE id = $1", [result.rows[0].session_id]);
    return result.rows[0];
  }

  function hasPermission(user, permission) {
    return user.role === "super_admin" || normalizePermissions(user.permissions).includes(permission);
  }

  async function requireUser(request, permission) {
    const user = await getSession(request);
    if (!user) throw httpError(401, "Sign in to continue.");
    if (permission === "super_admin" && user.role !== "super_admin") throw httpError(403, "Only the Super Admin can do this.");
    if (permission && permission !== "super_admin" && !hasPermission(user, permission)) {
      throw httpError(403, "Your dashboard role does not allow this action. Ask the Super Admin for access.");
    }
    return user;
  }

  async function getSettings() {
    if (!pool) return DEFAULT_SETTINGS;
    const result = await pool.query("SELECT value FROM app_settings WHERE setting_key = 'public'");
    return normalizeSettings(result.rows[0]?.value || DEFAULT_SETTINGS);
  }

  async function overview(user) {
    const canAudit = hasPermission(user, "view_audit");
    const [team, totals, daily, exams, recentCertificates, recent] = await Promise.all([
      pool.query(
        `SELECT
           (SELECT COUNT(*) FROM admin_users WHERE status = 'active') AS active_staff,
           (SELECT COUNT(*) FROM admin_users WHERE role = 'partner' AND status = 'active') AS partners,
           (SELECT COUNT(*) FROM admin_invites WHERE accepted_at IS NULL AND revoked_at IS NULL AND expires_at > UTC_TIMESTAMP(3)) AS pending_invites,
           (SELECT COUNT(*) FROM admin_audit_log WHERE created_at >= UTC_TIMESTAMP(3) - INTERVAL 30 DAY) AS audit_30d`
      ),
      pool.query(
        `SELECT
           (SELECT COUNT(*) FROM learners) AS learners,
           (SELECT COUNT(*) FROM learners WHERE created_at >= UTC_TIMESTAMP(3) - INTERVAL 7 DAY) AS new_7d,
           (SELECT COUNT(*) FROM learners WHERE last_active_at >= UTC_TIMESTAMP(3) - INTERVAL 7 DAY) AS active_7d,
           (SELECT COUNT(*) FROM learners WHERE status = 'suspended') AS suspended,
           (SELECT COUNT(*) FROM certificates WHERE revoked_at IS NULL) AS certificates,
           (SELECT COUNT(*) FROM certificates WHERE revoked_at IS NULL AND issued_at >= UTC_TIMESTAMP(3) - INTERVAL 30 DAY) AS certificates_30d,
           (SELECT COUNT(DISTINCT learner_id) FROM certificates WHERE revoked_at IS NULL) AS certified_learners,
           (SELECT COUNT(*) FROM certificates WHERE revoked_at IS NOT NULL) AS revoked_certificates,
           (SELECT COUNT(*) FROM learner_activity WHERE type = 'practice') AS practice,
           (SELECT COUNT(*) FROM learner_activity WHERE type = 'practice' AND correct = 1) AS practice_correct,
           (SELECT COUNT(*) FROM learner_activity WHERE type = 'mock') AS mocks,
           (SELECT COALESCE(ROUND(AVG(hits * 100.0 / NULLIF(total, 0))), 0) FROM learner_activity WHERE type = 'mock') AS mock_average,
           (SELECT COUNT(*) FROM newsletter_subscribers) AS subscribers`
      ),
      pool.query(
        // India has no daylight saving, so IST is always UTC + 330 minutes (no time-zone tables needed).
        `WITH RECURSIVE days AS (
           SELECT DATE(DATE_ADD(UTC_TIMESTAMP(), INTERVAL $1 MINUTE)) - INTERVAL 29 DAY AS day
           UNION ALL
           SELECT day + INTERVAL 1 DAY FROM days WHERE day < DATE(DATE_ADD(UTC_TIMESTAMP(), INTERVAL $1 MINUTE))
         ),
         signups AS (
           SELECT DATE(DATE_ADD(created_at, INTERVAL $1 MINUTE)) AS day, COUNT(*) AS total FROM learners
           WHERE created_at >= UTC_TIMESTAMP() - INTERVAL 31 DAY GROUP BY DATE(DATE_ADD(created_at, INTERVAL $1 MINUTE))
         ),
         issued AS (
           SELECT DATE(DATE_ADD(issued_at, INTERVAL $1 MINUTE)) AS day, COUNT(*) AS total FROM certificates
           WHERE issued_at >= UTC_TIMESTAMP() - INTERVAL 31 DAY AND revoked_at IS NULL GROUP BY DATE(DATE_ADD(issued_at, INTERVAL $1 MINUTE))
         ),
         active AS (
           SELECT DATE(DATE_ADD(recorded_at, INTERVAL $1 MINUTE)) AS day, COUNT(DISTINCT learner_id) AS total FROM learner_activity
           WHERE recorded_at >= UTC_TIMESTAMP() - INTERVAL 31 DAY GROUP BY DATE(DATE_ADD(recorded_at, INTERVAL $1 MINUTE))
         )
         SELECT DATE_FORMAT(days.day, '%Y-%m-%d') AS day,
           COALESCE(signups.total, 0) AS signups,
           COALESCE(issued.total, 0) AS certificates,
           COALESCE(active.total, 0) AS active_learners
         FROM days
         LEFT JOIN signups ON signups.day = days.day
         LEFT JOIN issued ON issued.day = days.day
         LEFT JOIN active ON active.day = days.day
         ORDER BY days.day`,
        [IST_OFFSET_MINUTES]
      ),
      pool.query(
        `SELECT exam,
           COUNT(DISTINCT learner_id) AS learners,
           SUM(type = 'practice') AS practice,
           SUM(type = 'practice' AND correct = 1) AS practice_correct,
           SUM(type = 'mock') AS mocks
         FROM learner_activity GROUP BY exam
         ORDER BY COUNT(DISTINCT learner_id) DESC, COUNT(*) DESC LIMIT 8`
      ),
      hasPermission(user, "view_learners")
        ? pool.query(
          `SELECT c.id, c.name_on_certificate, c.issued_at, l.email FROM certificates c
           JOIN learners l ON l.id = c.learner_id WHERE c.revoked_at IS NULL ORDER BY c.issued_at DESC LIMIT 5`
        )
        : Promise.resolve({ rows: [] }),
      canAudit
        ? pool.query("SELECT id, actor_email, action, target, details, created_at FROM admin_audit_log ORDER BY created_at DESC LIMIT 6")
        : Promise.resolve({ rows: [] })
    ]);
    const t = totals.rows[0];
    const s = team.rows[0];
    return {
      learners: {
        total: t.learners,
        new7d: t.new_7d,
        active7d: t.active_7d,
        suspended: t.suspended,
        subscribers: t.subscribers
      },
      certificates: {
        total: t.certificates,
        last30d: t.certificates_30d,
        certifiedLearners: t.certified_learners,
        revoked: t.revoked_certificates
      },
      activity: {
        practiceAnswers: t.practice,
        practiceAccuracy: percent(t.practice_correct, t.practice),
        mockTests: t.mocks,
        mockAverage: t.mock_average
      },
      team: {
        activeStaff: s.active_staff,
        partners: s.partners,
        pendingInvitations: s.pending_invites,
        auditEvents30d: canAudit ? s.audit_30d : null
      },
      daily: daily.rows.map(row => ({
        day: row.day,
        signups: row.signups,
        certificates: row.certificates,
        activeLearners: row.active_learners
      })),
      topExams: exams.rows.map(row => ({
        exam: row.exam,
        learners: row.learners,
        practiceAnswers: row.practice,
        practiceAccuracy: percent(row.practice_correct, row.practice),
        mockTests: row.mocks
      })),
      recentCertificates: recentCertificates.rows.map(row => ({
        id: row.id, name: row.name_on_certificate, email: row.email, issuedAt: row.issued_at
      })),
      recentActivity: recent.rows.map(auditRow)
    };
  }

  function auditRow(row) {
    return { id: row.id, actor: row.actor_email, action: row.action, target: row.target, details: row.details, createdAt: row.created_at };
  }

  const LEARNER_SORTS = {
    newest: "l.created_at DESC",
    active: "l.last_active_at IS NULL, l.last_active_at DESC",
    practice: "practice DESC, l.created_at DESC",
    certificates: "certificates DESC, l.created_at DESC",
    name: "lower(l.name) ASC"
  };

  async function queryLearners({ search = "", status = "all", certified = "all", sort = "newest", limit = PAGE_SIZE, offset = 0 }) {
    const orderBy = LEARNER_SORTS[sort] || LEARNER_SORTS.newest;
    const result = await pool.query(
      `SELECT l.id, l.name, l.email, l.status, l.created_at, l.last_login_at, l.last_active_at,
         COALESCE(a.practice, 0) AS practice, COALESCE(a.practice_correct, 0) AS practice_correct,
         COALESCE(a.mocks, 0) AS mocks, a.mock_average AS mock_average,
         COALESCE(c.total, 0) AS certificates, COUNT(*) OVER() AS total_rows
       FROM learners l
       LEFT JOIN (
         SELECT learner_id,
           SUM(type = 'practice') AS practice,
           SUM(type = 'practice' AND correct = 1) AS practice_correct,
           SUM(type = 'mock') AS mocks,
           ROUND(AVG(CASE WHEN type = 'mock' THEN hits * 100.0 / NULLIF(total, 0) END)) AS mock_average
         FROM learner_activity GROUP BY learner_id
       ) a ON a.learner_id = l.id
       LEFT JOIN (
         SELECT learner_id, COUNT(*) AS total FROM certificates WHERE revoked_at IS NULL GROUP BY learner_id
       ) c ON c.learner_id = l.id
       WHERE ($1 = '%%' OR l.email LIKE $1 OR l.name LIKE $1)
         AND ($2 = 'all' OR l.status = $2)
         AND ($3 = 'all' OR ($3 = 'yes' AND COALESCE(c.total, 0) > 0) OR ($3 = 'no' AND COALESCE(c.total, 0) = 0))
       ORDER BY ${orderBy}
       LIMIT $4 OFFSET $5`,
      [likePattern(search), ["active", "suspended"].includes(status) ? status : "all",
        ["yes", "no"].includes(certified) ? certified : "all", limit, offset]
    );
    return {
      total: result.rows[0]?.total_rows || 0,
      rows: result.rows.map(row => ({
        id: row.id,
        name: row.name,
        email: row.email,
        status: row.status,
        joinedAt: row.created_at,
        lastLoginAt: row.last_login_at,
        lastActiveAt: row.last_active_at,
        practiceAnswers: row.practice,
        practiceAccuracy: percent(row.practice_correct, row.practice),
        mockTests: row.mocks,
        mockAverage: row.mock_average,
        certificates: row.certificates
      }))
    };
  }

  async function listLearners(url) {
    const page = pageNumber(url.searchParams.get("page"));
    const result = await queryLearners({
      search: url.searchParams.get("q") || "",
      status: url.searchParams.get("status") || "all",
      certified: url.searchParams.get("certified") || "all",
      sort: url.searchParams.get("sort") || "newest",
      offset: (page - 1) * PAGE_SIZE
    });
    return { learners: result.rows, total: result.total, page, pageSize: PAGE_SIZE };
  }

  async function learnerDetail(id) {
    if (!UUID_PATTERN.test(id)) throw httpError(400, "Learner ID is invalid.");
    const profile = await pool.query(
      "SELECT id, name, email, status, created_at, last_login_at, last_active_at FROM learners WHERE id = $1",
      [id]
    );
    if (!profile.rowCount) throw httpError(404, "Learner was not found.");
    const [exams, topics, mocks, certificates] = await Promise.all([
      pool.query(
        `SELECT exam, SUM(type = 'practice') AS practice,
           SUM(type = 'practice' AND correct = 1) AS practice_correct,
           SUM(type = 'mock') AS mocks,
           ROUND(AVG(CASE WHEN type = 'mock' THEN hits * 100.0 / NULLIF(total, 0) END)) AS mock_average,
           MAX(recorded_at) AS last_activity
         FROM learner_activity WHERE learner_id = $1 GROUP BY exam ORDER BY MAX(recorded_at) DESC`,
        [id]
      ),
      pool.query(
        `SELECT topic, COUNT(*) AS attempts, SUM(correct = 1) AS correct
         FROM learner_activity WHERE learner_id = $1 AND type = 'practice' GROUP BY topic ORDER BY COUNT(*) DESC LIMIT 12`,
        [id]
      ),
      pool.query(
        `SELECT exam, hits, total, answered, recorded_at FROM learner_activity
         WHERE learner_id = $1 AND type = 'mock' ORDER BY recorded_at DESC LIMIT 10`,
        [id]
      ),
      pool.query(
        `SELECT id, name_on_certificate, practice_count, practice_accuracy, mock_count, issued_at, revoked_at
         FROM certificates WHERE learner_id = $1 ORDER BY issued_at DESC`,
        [id]
      )
    ]);
    const row = profile.rows[0];
    const totals = exams.rows.reduce((sum, exam) => ({
      practice: sum.practice + exam.practice,
      correct: sum.correct + exam.practice_correct,
      mocks: sum.mocks + exam.mocks
    }), { practice: 0, correct: 0, mocks: 0 });
    return {
      learner: {
        id: row.id, name: row.name, email: row.email, status: row.status,
        joinedAt: row.created_at, lastLoginAt: row.last_login_at, lastActiveAt: row.last_active_at,
        practiceAnswers: totals.practice, practiceAccuracy: percent(totals.correct, totals.practice), mockTests: totals.mocks
      },
      exams: exams.rows.map(exam => ({
        exam: exam.exam, practiceAnswers: exam.practice, practiceAccuracy: percent(exam.practice_correct, exam.practice),
        mockTests: exam.mocks, mockAverage: exam.mock_average, lastActivity: exam.last_activity
      })),
      topics: topics.rows.map(topic => ({ topic: topic.topic, attempts: topic.attempts, accuracy: percent(topic.correct, topic.attempts) })),
      recentMocks: mocks.rows.map(mock => ({
        exam: mock.exam, hits: mock.hits, total: mock.total, answered: mock.answered, recordedAt: mock.recorded_at
      })),
      certificates: certificates.rows.map(certificateRow)
    };
  }

  function certificateRow(row) {
    return {
      id: row.id,
      name: row.name_on_certificate,
      email: row.email,
      learnerId: row.learner_id,
      practiceCount: row.practice_count,
      practiceAccuracy: row.practice_accuracy,
      mockCount: row.mock_count,
      issuedAt: row.issued_at,
      revokedAt: row.revoked_at,
      status: row.revoked_at ? "revoked" : "valid"
    };
  }

  async function setLearnerStatus(request, user, id) {
    if (!UUID_PATTERN.test(id)) throw httpError(400, "Learner ID is invalid.");
    const body = await readJson(request);
    if (!["active", "suspended"].includes(body.status)) throw httpError(400, "Choose active or suspended.");
    return inTransaction(async client => {
      const found = await client.query("SELECT email FROM learners WHERE id = $1 FOR UPDATE", [id]);
      if (!found.rowCount) throw httpError(404, "Learner was not found.");
      await client.query("UPDATE learners SET status = $1 WHERE id = $2", [body.status, id]);
      if (body.status === "suspended") await client.query("DELETE FROM learner_sessions WHERE learner_id = $1", [id]);
      await audit(client, user, body.status === "suspended" ? "learner.suspended" : "learner.reactivated", found.rows[0].email);
      return { status: body.status };
    });
  }

  async function updateLearner(request, user, id) {
    if (!UUID_PATTERN.test(id)) throw httpError(400, "Learner ID is invalid.");
    const body = await readJson(request);
    const name = typeof body.name === "string" ? body.name.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 60) : "";
    const email = normalizeEmail(body.email);
    if (!name) throw httpError(400, "Enter the learner's display name.");
    if (!email) throw httpError(400, "Enter a valid email address.");
    return inTransaction(async client => {
      const found = (await client.query("SELECT name, email FROM learners WHERE id = $1 FOR UPDATE", [id])).rows[0];
      if (!found) throw httpError(404, "Learner was not found.");
      try {
        await client.query("UPDATE learners SET name = $1, email = $2 WHERE id = $3", [name, email, id]);
      } catch (error) {
        if (error.code === "ER_DUP_ENTRY") throw httpError(409, "Another learner already uses this email address.");
        throw error;
      }
      const changes = {};
      if (found.name !== name) changes.name = { from: found.name, to: name };
      if (found.email !== email) changes.email = { from: found.email, to: email };
      if (Object.keys(changes).length) await audit(client, user, "learner.updated", email, changes);
      return { learner: { id, name, email } };
    });
  }

  async function deleteLearner(user, id) {
    if (!UUID_PATTERN.test(id)) throw httpError(400, "Learner ID is invalid.");
    return inTransaction(async client => {
      const found = (await client.query("SELECT name, email FROM learners WHERE id = $1 FOR UPDATE", [id])).rows[0];
      if (!found) throw httpError(404, "Learner was not found.");
      const counts = (await client.query(
        `SELECT (SELECT COUNT(*) FROM learner_activity WHERE learner_id = $1) AS activity,
                (SELECT COUNT(*) FROM certificates WHERE learner_id = $1) AS certificates`,
        [id]
      )).rows[0];
      // Sessions, activity and certificates are removed by ON DELETE CASCADE; sign-in history keeps the email only.
      await client.query("DELETE FROM learners WHERE id = $1", [id]);
      await audit(client, user, "learner.deleted", found.email, {
        name: found.name, activity: Number(counts.activity), certificates: Number(counts.certificates)
      });
      return { ok: true };
    });
  }

  async function deleteLogin(user, rawId) {
    const id = Number.parseInt(rawId, 10);
    if (!Number.isSafeInteger(id) || id <= 0 || String(id) !== rawId) throw httpError(400, "Record ID is invalid.");
    return inTransaction(async client => {
      const found = (await client.query("SELECT email, event, created_at FROM learner_logins WHERE id = $1 FOR UPDATE", [id])).rows[0];
      if (!found) throw httpError(404, "This sign-in record was not found.");
      await client.query("DELETE FROM learner_logins WHERE id = $1", [id]);
      await audit(client, user, "login.deleted", found.email, { event: found.event, recordedAt: found.created_at });
      return { ok: true };
    });
  }

  async function updateSubscriber(request, user, rawEmail) {
    const current = normalizeEmail(rawEmail);
    if (!current) throw httpError(400, "Subscriber email is invalid.");
    const body = await readJson(request);
    const email = normalizeEmail(body.email);
    if (!email) throw httpError(400, "Enter a valid email address.");
    return inTransaction(async client => {
      const found = await client.query("SELECT email FROM newsletter_subscribers WHERE email = $1 FOR UPDATE", [current]);
      if (!found.rowCount) throw httpError(404, "This newsletter email was not found.");
      if (email !== current) {
        try {
          await client.query("UPDATE newsletter_subscribers SET email = $1 WHERE email = $2", [email, current]);
        } catch (error) {
          if (error.code === "ER_DUP_ENTRY") throw httpError(409, "This email is already on the newsletter list.");
          throw error;
        }
        await audit(client, user, "subscriber.updated", email, { from: current, to: email });
      }
      return { email };
    });
  }

  async function deleteSubscriber(user, rawEmail) {
    const email = normalizeEmail(rawEmail);
    if (!email) throw httpError(400, "Subscriber email is invalid.");
    return inTransaction(async client => {
      const result = await client.query("DELETE FROM newsletter_subscribers WHERE email = $1", [email]);
      if (!result.rowCount) throw httpError(404, "This newsletter email was not found.");
      await audit(client, user, "subscriber.deleted", email);
      return { ok: true };
    });
  }

  async function queryCertificates({ search = "", status = "all", limit = PAGE_SIZE, offset = 0 }) {
    const result = await pool.query(
      `SELECT c.id, c.learner_id, c.name_on_certificate, c.practice_count, c.practice_accuracy, c.mock_count,
         c.issued_at, c.revoked_at, l.email, COUNT(*) OVER() AS total_rows
       FROM certificates c JOIN learners l ON l.id = c.learner_id
       WHERE ($1 = '%%' OR c.id LIKE $1 OR c.name_on_certificate LIKE $1 OR l.email LIKE $1)
         AND ($2 = 'all' OR ($2 = 'valid' AND c.revoked_at IS NULL) OR ($2 = 'revoked' AND c.revoked_at IS NOT NULL))
       ORDER BY c.issued_at DESC LIMIT $3 OFFSET $4`,
      [likePattern(search), ["valid", "revoked"].includes(status) ? status : "all", limit, offset]
    );
    return { total: result.rows[0]?.total_rows || 0, rows: result.rows.map(certificateRow) };
  }

  async function listCertificates(url) {
    const page = pageNumber(url.searchParams.get("page"));
    const result = await queryCertificates({
      search: url.searchParams.get("q") || "",
      status: url.searchParams.get("status") || "all",
      offset: (page - 1) * PAGE_SIZE
    });
    return { certificates: result.rows, total: result.total, page, pageSize: PAGE_SIZE };
  }

  /* ---------- Submissions: learner sign-in history and newsletter emails ---------- */

  const LOGIN_EVENTS = ["register", "login", "logout", "failed"];

  async function queryLogins({ search = "", event = "all", limit = PAGE_SIZE, offset = 0 }) {
    const result = await pool.query(
      `SELECT g.id, g.learner_id, g.email, g.event, g.success, g.failure_reason, g.ip_address, g.user_agent, g.created_at,
         l.name, COUNT(*) OVER() AS total_rows
       FROM learner_logins g LEFT JOIN learners l ON l.id = g.learner_id
       WHERE ($1 = '%%' OR g.email LIKE $1 OR l.name LIKE $1 OR g.ip_address LIKE $1)
         AND ($2 = 'all' OR g.event = $2)
       ORDER BY g.created_at DESC, g.id DESC LIMIT $3 OFFSET $4`,
      [likePattern(search), LOGIN_EVENTS.includes(event) ? event : "all", limit, offset]
    );
    return {
      total: result.rows[0]?.total_rows || 0,
      rows: result.rows.map(row => ({
        id: row.id,
        learnerId: row.learner_id,
        name: row.name,
        email: row.email,
        event: row.event,
        success: Boolean(row.success),
        failureReason: row.failure_reason,
        ipAddress: row.ip_address,
        userAgent: row.user_agent,
        createdAt: row.created_at
      }))
    };
  }

  async function listLogins(url) {
    const page = pageNumber(url.searchParams.get("page"));
    const [result, summary] = await Promise.all([
      queryLogins({ search: url.searchParams.get("q") || "", event: url.searchParams.get("event") || "all", offset: (page - 1) * PAGE_SIZE }),
      pool.query(
        `SELECT COALESCE(SUM(event = 'login' AND created_at >= UTC_TIMESTAMP(3) - INTERVAL 1 DAY), 0) AS logins24h,
                COALESCE(SUM(event = 'failed' AND created_at >= UTC_TIMESTAMP(3) - INTERVAL 1 DAY), 0) AS failed24h,
                COUNT(DISTINCT CASE WHEN event IN ('login', 'register') AND created_at >= UTC_TIMESTAMP(3) - INTERVAL 7 DAY THEN learner_id END) AS learners7d
         FROM learner_logins WHERE created_at >= UTC_TIMESTAMP(3) - INTERVAL 7 DAY`
      )
    ]);
    const counts = summary.rows[0];
    return {
      logins: result.rows,
      total: result.total,
      page,
      pageSize: PAGE_SIZE,
      summary: { logins24h: Number(counts.logins24h), failed24h: Number(counts.failed24h), learners7d: Number(counts.learners7d) }
    };
  }

  async function querySubscribers({ search = "", limit = PAGE_SIZE, offset = 0 }) {
    const result = await pool.query(
      `SELECT s.email, s.created_at, l.id AS learner_id, l.name, COUNT(*) OVER() AS total_rows
       FROM newsletter_subscribers s LEFT JOIN learners l ON l.email = s.email
       WHERE ($1 = '%%' OR s.email LIKE $1 OR l.name LIKE $1)
       ORDER BY s.created_at DESC LIMIT $2 OFFSET $3`,
      [likePattern(search), limit, offset]
    );
    return {
      total: result.rows[0]?.total_rows || 0,
      rows: result.rows.map(row => ({ email: row.email, subscribedAt: row.created_at, learnerId: row.learner_id, name: row.name }))
    };
  }

  async function listSubscribers(url) {
    const page = pageNumber(url.searchParams.get("page"));
    const [result, summary] = await Promise.all([
      querySubscribers({ search: url.searchParams.get("q") || "", offset: (page - 1) * PAGE_SIZE }),
      pool.query(
        `SELECT COUNT(*) AS total, COALESCE(SUM(created_at >= UTC_TIMESTAMP(3) - INTERVAL 7 DAY), 0) AS last7d,
                COALESCE(SUM(EXISTS (SELECT 1 FROM learners l WHERE l.email = s.email)), 0) AS learners
         FROM newsletter_subscribers s`
      )
    ]);
    const counts = summary.rows[0];
    return {
      subscribers: result.rows,
      total: result.total,
      page,
      pageSize: PAGE_SIZE,
      summary: { total: Number(counts.total), last7d: Number(counts.last7d), learners: Number(counts.learners) }
    };
  }

  async function revokeCertificate(request, user, id) {
    if (!CERTIFICATE_PATTERN.test(id)) throw httpError(400, "Certificate ID is invalid.");
    const body = await readJson(request);
    const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 200) : "";
    return inTransaction(async client => {
      const result = await client.query(
        "UPDATE certificates SET revoked_at = UTC_TIMESTAMP(3) WHERE id = $1 AND revoked_at IS NULL",
        [id]
      );
      if (!result.rowCount) throw httpError(404, "A valid certificate with this ID was not found.");
      await audit(client, user, "certificate.revoked", id, reason ? { reason } : {});
      return { ok: true };
    });
  }

  async function exportCsv(response, user, kind) {
    const date = new Date().toISOString().slice(0, 10);
    if (kind === "learners") {
      const { rows } = await queryLearners({ limit: 100_000 });
      sendCsv(response, `exam-crack-learners-${date}.csv`, [
        ["Name", "Email", "Status", "Joined", "Last active", "Practice answers", "Practice accuracy %", "Mock tests", "Mock average %", "Certificates"],
        ...rows.map(row => [row.name, row.email, row.status, row.joinedAt, row.lastActiveAt, row.practiceAnswers,
          row.practiceAccuracy, row.mockTests, row.mockAverage ?? "", row.certificates])
      ]);
    } else if (kind === "certificates") {
      const { rows } = await queryCertificates({ limit: 100_000 });
      sendCsv(response, `exam-crack-certificates-${date}.csv`, [
        ["Certificate ID", "Name on certificate", "Learner email", "Practice answers", "Practice accuracy %", "Mock tests", "Issued", "Status", "Revoked"],
        ...rows.map(row => [row.id, row.name, row.email, row.practiceCount, row.practiceAccuracy, row.mockCount,
          row.issuedAt, row.status, row.revokedAt || ""])
      ]);
    } else if (kind === "logins") {
      const { rows } = await queryLogins({ limit: 100_000 });
      sendCsv(response, `exam-crack-logins-${date}.csv`, [
        ["Time", "Email", "Learner name", "Event", "Result", "Reason", "IP address", "Browser"],
        ...rows.map(row => [row.createdAt, row.email, row.name || "", row.event, row.success ? "success" : "failed",
          row.failureReason || "", row.ipAddress || "", row.userAgent || ""])
      ]);
    } else {
      const { rows } = await querySubscribers({ limit: 100_000 });
      sendCsv(response, `exam-crack-subscribers-${date}.csv`, [
        ["Email", "Subscribed", "Registered learner"],
        ...rows.map(row => [row.email, row.subscribedAt, row.name || ""])
      ]);
    }
    await audit(pool, user, `export.${kind}`, `${kind}.csv`);
  }

  async function invitePartner(request, user) {
    const body = await readJson(request);
    const email = normalizeEmail(body.email);
    if (!email) throw httpError(400, "Enter a valid partner email address.");
    if (email === bootstrapEmail) throw httpError(409, "The Super Admin email cannot be invited as a partner.");
    if (body.permissions !== undefined && (!Array.isArray(body.permissions) || body.permissions.some(value => !ALLOWED_PERMISSIONS.has(value)))) {
      throw httpError(400, "Choose valid partner permissions.");
    }
    const permissions = normalizePermissions(body.permissions || ["view_dashboard"]);
    if (!permissions.length) throw httpError(400, "Choose at least one permission for this partner.");
    const existing = (await pool.query("SELECT id, role, status FROM admin_users WHERE email = $1", [email])).rows[0];
    if (existing?.role === "super_admin") throw httpError(409, "A Super Admin cannot be changed into a partner.");
    const activeExisting = existing?.status === "active";
    if (!activeExisting && emailUnavailable(request)) {
      throw httpError(503, "Admin email delivery is not configured. Set SMTP settings before inviting partners.");
    }

    const invite = await inTransaction(async client => {
      if (activeExisting) {
        await client.query("UPDATE admin_users SET permissions = $1 WHERE id = $2", [JSON.stringify(permissions), existing.id]);
        await audit(client, user, "partner.permissions_updated", email, { permissions });
        return null;
      }
      await client.query("UPDATE admin_invites SET revoked_at = UTC_TIMESTAMP(3) WHERE email = $1 AND accepted_at IS NULL AND revoked_at IS NULL", [email]);
      const inviteId = crypto.randomUUID();
      await client.query(
        `INSERT INTO admin_invites (id, email, permissions, invited_by, expires_at)
         VALUES ($1, $2, $3, $4, DATE_ADD(UTC_TIMESTAMP(3), INTERVAL $5 DAY))`,
        [inviteId, email, JSON.stringify(permissions), user.id, INVITE_DAYS]
      );
      const result = await client.query("SELECT expires_at FROM admin_invites WHERE id = $1", [inviteId]);
      await audit(client, user, existing ? "partner.reinvited" : "partner.invited", email, { permissions });
      return result.rows[0];
    });
    if (!invite) return { message: `Permissions updated for ${email}. Changes apply on their next page load.` };

    const signInLink = await createMagicLink(request, email);
    const invitation = { email, permissions, expiresAt: invite.expires_at };
    if (transport) {
      await sendMail(email, "You have been invited to the Exam Crack admin console",
        `${user.email} has invited you to the Exam Crack admin console as a partner.\n\nAccess granted: ${permissions.map(permission => PERMISSIONS[permission]).join(", ")}.\n\nUse this one-time sign-in link within ${MAGIC_LINK_MINUTES} minutes:\n\n${signInLink}\n\nIf the link expires, request a new one at ${new URL("/admin/", appOrigin(request)).href} with this email. Your invitation stays open for ${INVITE_DAYS} days.`);
      return { invitation, message: `Invitation email sent to ${email}.` };
    }
    return { invitation, developmentLink: signInLink, message: "Development mode (no SMTP configured): share this local-only link with the partner." };
  }

  async function listPartners() {
    const [users, invites] = await Promise.all([
      pool.query(
        `SELECT id, email, role, permissions, status, created_at, last_login_at
         FROM admin_users WHERE role = 'partner' ORDER BY created_at DESC`
      ),
      pool.query(
        `SELECT i.email, i.permissions, i.created_at, i.expires_at FROM admin_invites i
         WHERE i.accepted_at IS NULL AND i.revoked_at IS NULL AND i.expires_at > UTC_TIMESTAMP(3)
           AND NOT EXISTS (SELECT 1 FROM admin_users u WHERE u.email = i.email AND u.status = 'active')
         ORDER BY i.created_at DESC`
      )
    ]);
    return {
      partners: users.rows.map(row => ({ ...safeUser(row), status: row.status, createdAt: row.created_at, lastLoginAt: row.last_login_at })),
      invitations: invites.rows.map(row => ({
        email: row.email, permissions: normalizePermissions(row.permissions), createdAt: row.created_at, expiresAt: row.expires_at
      }))
    };
  }

  async function revokePartner(user, id) {
    if (!UUID_PATTERN.test(id)) throw httpError(400, "Partner ID is invalid.");
    return inTransaction(async client => {
      const result = await client.query(
        "SELECT email FROM admin_users WHERE id = $1 AND role = 'partner' AND status = 'active' FOR UPDATE",
        [id]
      );
      if (!result.rowCount) throw httpError(404, "Active partner was not found.");
      await client.query("UPDATE admin_users SET status = 'revoked' WHERE id = $1", [id]);
      await client.query("DELETE FROM admin_sessions WHERE admin_id = $1", [id]);
      await client.query("UPDATE admin_invites SET revoked_at = UTC_TIMESTAMP(3) WHERE email = $1 AND accepted_at IS NULL AND revoked_at IS NULL", [result.rows[0].email]);
      await audit(client, user, "partner.revoked", result.rows[0].email);
      return { ok: true };
    });
  }

  async function cancelInvitation(request, user) {
    const body = await readJson(request);
    const email = normalizeEmail(body.email);
    if (!email) throw httpError(400, "Invitation email is invalid.");
    return inTransaction(async client => {
      const result = await client.query(
        "UPDATE admin_invites SET revoked_at = UTC_TIMESTAMP(3) WHERE email = $1 AND accepted_at IS NULL AND revoked_at IS NULL",
        [email]
      );
      if (!result.rowCount) throw httpError(404, "No pending invitation was found for this email.");
      await audit(client, user, "partner.invitation_cancelled", email);
      return { ok: true };
    });
  }

  async function verifyTestimonialPhotos(testimonials) {
    for (const testimonial of testimonials) {
      const filePath = path.join(rootDir, "assets", "testimonials", path.basename(testimonial.image));
      let photo;
      try {
        photo = await fs.stat(filePath);
      } catch (error) {
        if (error.code === "ENOENT") {
          throw httpError(400, "A testimonial photo was not found. Add it under assets/testimonials/ and check its path.");
        }
        throw error;
      }
      if (!photo.isFile() || photo.size > MAX_TESTIMONIAL_PHOTO_BYTES) {
        throw httpError(400, "Testimonial photos must be image files no larger than 3 MB.");
      }
    }
  }

  async function saveSettings(request, user) {
    const body = await readJson(request);
    if (typeof body.announcement !== "string" || body.announcement.length > 240
      || typeof body.maintenanceMode !== "boolean"
      || !body.modes || typeof body.modes !== "object"
      || ["practice", "mock", "interview"].some(key => typeof body.modes[key] !== "boolean")
      || !Array.isArray(body.testimonials) || body.testimonials.length > MAX_TESTIMONIALS
      || body.testimonials.some(testimonial => !isValidTestimonial(testimonial))) {
      throw httpError(400, "Settings are invalid. Check the announcement, study modes and testimonial fields.");
    }
    const value = normalizeSettings(body);
    await verifyTestimonialPhotos(value.testimonials);
    await inTransaction(async client => {
      await client.query(
        "UPDATE app_settings SET value = $1, updated_by = $2, updated_at = UTC_TIMESTAMP(3) WHERE setting_key = 'public'",
        [JSON.stringify(value), user.id]
      );
      await audit(client, user, "settings.updated", "public", {
        announcement: value.announcement ? "set" : "cleared", maintenanceMode: value.maintenanceMode,
        modes: value.modes, testimonialCount: value.testimonials.length
      });
    });
    return value;
  }

  async function listAudit(url) {
    const page = pageNumber(url.searchParams.get("page"));
    const search = url.searchParams.get("q") || "";
    const result = await pool.query(
      `SELECT id, actor_email, action, target, details, created_at, COUNT(*) OVER() AS total_rows
       FROM admin_audit_log
       WHERE ($1 = '%%' OR actor_email LIKE $1 OR action LIKE $1 OR target LIKE $1)
       ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
      [likePattern(search), 50, (page - 1) * 50]
    );
    return { events: result.rows.map(auditRow), total: result.rows[0]?.total_rows || 0, page, pageSize: 50 };
  }

  async function logout(request, response) {
    const session = await getSession(request);
    if (session) {
      await inTransaction(async client => {
        await client.query("DELETE FROM admin_sessions WHERE id = $1", [session.session_id]);
        await audit(client, session, "admin.logout", session.email);
      });
    }
    sendJson(response, 200, { ok: true }, {
      "Set-Cookie": sessionCookie(SESSION_COOKIE, "", { path: "/api/admin", maxAgeSeconds: 0 })
    });
  }

  async function initialize() {
    if (!pool) return;
    if (!bootstrapEmail) throw new Error("ADMIN_BOOTSTRAP_EMAIL must be a valid email before admin routes can start.");
    if (process.env.NODE_ENV === "production" && !String(process.env.APP_ORIGIN || "").startsWith("https://")) {
      throw new Error("APP_ORIGIN must use HTTPS in production.");
    }
    const schema = await fs.readFile(path.join(rootDir, "server", "admin-schema.sql"), "utf8");
    await pool.runScript(schema);
    await ensureAdminPasswordColumn(pool);
    const existing = await pool.query("SELECT id FROM admin_users WHERE email = $1", [bootstrapEmail]);
    if (existing.rowCount) {
      await pool.query("UPDATE admin_users SET role = 'super_admin', permissions = '[]', status = 'active' WHERE id = $1", [existing.rows[0].id]);
    } else {
      await pool.query(
        "INSERT INTO admin_users (id, email, role, permissions, status) VALUES ($1, $2, 'super_admin', '[]', 'active')",
        [crypto.randomUUID(), bootstrapEmail]
      );
    }
    await pool.query("DELETE FROM admin_magic_links WHERE expires_at < UTC_TIMESTAMP(3) - INTERVAL 1 DAY");
    await pool.query("DELETE FROM admin_sessions WHERE expires_at < UTC_TIMESTAMP(3) - INTERVAL 1 DAY");
    await pool.query("DELETE FROM admin_invites WHERE expires_at < UTC_TIMESTAMP(3) - INTERVAL 30 DAY");
  }

  async function route(request, response, url) {
    const { pathname } = url;
    const method = request.method;
    if (method === "POST" && pathname === "/api/admin/auth/request") return requestSignIn(request, response);
    if (method === "POST" && pathname === "/api/admin/auth/consume") return consumeSignIn(request, response);
    if (method === "POST" && pathname === "/api/admin/auth/password") return passwordSignIn(request, response);
    if (method === "POST" && pathname === "/api/admin/auth/logout") return logout(request, response);
    if (method === "GET" && pathname === "/api/admin/me") {
      const user = await getSession(request);
      return sendJson(response, 200, { authenticated: Boolean(user), user: user ? safeUser(user) : null, permissionLabels: PERMISSIONS });
    }
    if (method === "GET" && pathname === "/api/admin/overview") {
      return sendJson(response, 200, await overview(await requireUser(request, "view_dashboard")));
    }
    if (method === "GET" && pathname === "/api/admin/learners") {
      await requireUser(request, "view_learners");
      return sendJson(response, 200, await listLearners(url));
    }
    const learnerMatch = pathname.match(/^\/api\/admin\/learners\/([^/]+)(\/status)?$/);
    if (learnerMatch && method === "GET" && !learnerMatch[2]) {
      await requireUser(request, "view_learners");
      return sendJson(response, 200, await learnerDetail(learnerMatch[1]));
    }
    if (learnerMatch && method === "POST" && learnerMatch[2]) {
      const user = await requireUser(request, "manage_learners");
      return sendJson(response, 200, await setLearnerStatus(request, user, learnerMatch[1]));
    }
    if (learnerMatch && method === "PATCH" && !learnerMatch[2]) {
      const user = await requireUser(request, "manage_learners");
      return sendJson(response, 200, await updateLearner(request, user, learnerMatch[1]));
    }
    if (learnerMatch && method === "DELETE" && !learnerMatch[2]) {
      const user = await requireUser(request, "manage_learners");
      return sendJson(response, 200, await deleteLearner(user, learnerMatch[1]));
    }
    const loginRecordMatch = pathname.match(/^\/api\/admin\/submissions\/logins\/([^/]+)$/);
    if (loginRecordMatch && method === "DELETE") {
      const user = await requireUser(request, "manage_learners");
      return sendJson(response, 200, await deleteLogin(user, loginRecordMatch[1]));
    }
    const subscriberMatch = pathname.match(/^\/api\/admin\/submissions\/newsletter\/([^/]+)$/);
    if (subscriberMatch && (method === "PATCH" || method === "DELETE")) {
      const user = await requireUser(request, "manage_learners");
      let email;
      try { email = decodeURIComponent(subscriberMatch[1]); } catch { throw httpError(400, "Subscriber email is invalid."); }
      return sendJson(response, 200, method === "PATCH"
        ? await updateSubscriber(request, user, email)
        : await deleteSubscriber(user, email));
    }
    if (method === "GET" && pathname === "/api/admin/certificates") {
      await requireUser(request, "view_learners");
      return sendJson(response, 200, await listCertificates(url));
    }
    const certificateMatch = pathname.match(/^\/api\/admin\/certificates\/([^/]+)\/revoke$/);
    if (certificateMatch && method === "POST") {
      const user = await requireUser(request, "manage_learners");
      return sendJson(response, 200, await revokeCertificate(request, user, decodeURIComponent(certificateMatch[1])));
    }
    if (method === "GET" && pathname === "/api/admin/submissions/logins") {
      await requireUser(request, "view_learners");
      return sendJson(response, 200, await listLogins(url));
    }
    if (method === "GET" && pathname === "/api/admin/submissions/newsletter") {
      await requireUser(request, "view_learners");
      return sendJson(response, 200, await listSubscribers(url));
    }
    const exportMatch = pathname.match(/^\/api\/admin\/export\/(learners|certificates|subscribers|logins)\.csv$/);
    if (exportMatch && method === "GET") {
      const user = await requireUser(request, "view_learners");
      return exportCsv(response, user, exportMatch[1]);
    }
    if (method === "GET" && pathname === "/api/admin/partners") {
      await requireUser(request, "super_admin");
      return sendJson(response, 200, await listPartners());
    }
    if (method === "POST" && pathname === "/api/admin/partners") {
      const user = await requireUser(request, "super_admin");
      return sendJson(response, 201, await invitePartner(request, user));
    }
    if (method === "POST" && pathname === "/api/admin/partners/invitations/cancel") {
      const user = await requireUser(request, "super_admin");
      return sendJson(response, 200, await cancelInvitation(request, user));
    }
    const revokeMatch = pathname.match(/^\/api\/admin\/partners\/([^/]+)\/revoke$/);
    if (revokeMatch && method === "POST") {
      const user = await requireUser(request, "super_admin");
      return sendJson(response, 200, await revokePartner(user, revokeMatch[1]));
    }
    if (method === "GET" && pathname === "/api/admin/settings") {
      await requireUser(request, "manage_settings");
      return sendJson(response, 200, await getSettings());
    }
    if (method === "PUT" && pathname === "/api/admin/settings") {
      const user = await requireUser(request, "manage_settings");
      return sendJson(response, 200, await saveSettings(request, user));
    }
    if (method === "GET" && pathname === "/api/admin/audit") {
      await requireUser(request, "view_audit");
      return sendJson(response, 200, await listAudit(url));
    }
    return sendJson(response, 404, { error: "Admin API endpoint was not found." });
  }

  async function handle(request, response, url) {
    try {
      if (url.pathname === "/api/public-settings" && request.method === "GET") {
        return sendJson(response, 200, await getSettings(), { "Cache-Control": "no-cache" });
      }
      if (!pool) return sendJson(response, 503, { error: "Admin system is not configured. Set DATABASE_URL and ADMIN_BOOTSTRAP_EMAIL." });
      if (request.method !== "GET") assertSameOrigin(request);
      return await route(request, response, url);
    } catch (error) {
      if (!error.statusCode) console.error("[admin-api]", error);
      if (response.headersSent) return response.destroy(error);
      return sendJson(response, error.statusCode || 500, {
        error: error.statusCode ? error.message : "The admin request could not be completed."
      });
    }
  }

  return { initialize, handle, pool };
}

module.exports = {
  setAdminPassword,
  ALLOWED_PERMISSIONS,
  DEFAULT_SETTINGS,
  PERMISSIONS,
  createAdminSystem,
  normalizePermissions,
  normalizeSettings
};
