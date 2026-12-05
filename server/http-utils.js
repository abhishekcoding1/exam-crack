"use strict";

const crypto = require("node:crypto");

const MAX_BODY_BYTES = 16 * 1024;

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function normalizeEmail(value) {
  if (typeof value !== "string") return "";
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "";
}

function tokenHash(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function parseCookies(header) {
  const cookies = new Map();
  for (const part of String(header || "").split(";")) {
    const separator = part.indexOf("=");
    if (separator <= 0) continue;
    const key = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();
    try {
      cookies.set(key, decodeURIComponent(value));
    } catch {
      continue;
    }
  }
  return cookies;
}

function sendJson(response, status, value, headers = {}) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    ...headers
  });
  response.end(JSON.stringify(value));
}

function sendCsv(response, filename, rows) {
  const escapeCell = value => {
    let text = value === null || value === undefined ? "" : value instanceof Date ? value.toISOString() : String(value);
    // Prevent spreadsheet formula injection when the file is opened in Excel or Sheets.
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  const body = `﻿${rows.map(row => row.map(escapeCell).join(",")).join("\r\n")}\r\n`;
  response.writeHead(200, {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename="${filename}"`,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  response.end(body);
}

async function readJson(request, maxBytes = MAX_BODY_BYTES) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > maxBytes) throw httpError(413, "Request body is too large.");
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("not an object");
    return value;
  } catch {
    throw httpError(400, "Request body must be a valid JSON object.");
  }
}

function allowedOrigins(request) {
  const origins = new Set();
  if (process.env.APP_ORIGIN) origins.add(new URL(process.env.APP_ORIGIN).origin);
  const host = String(request.headers.host || "");
  if (host) {
    origins.add(`https://${host}`);
    if (process.env.NODE_ENV !== "production") origins.add(`http://${host}`);
  }
  return origins;
}

// Browsers send Origin on every state-changing fetch; rejecting foreign origins blocks CSRF.
function assertSameOrigin(request) {
  if (!allowedOrigins(request).has(request.headers.origin)) {
    throw httpError(403, "Request origin was not accepted.");
  }
}

function clientAddress(request) {
  const forwarded = process.env.TRUST_PROXY === "true"
    ? String(request.headers["x-forwarded-for"] || "").split(",")[0].trim()
    : "";
  return forwarded || request.socket.remoteAddress || "unknown";
}

function createRateLimiter(windowMs, limit) {
  const attempts = new Map();
  return function check(key, message = "Too many attempts. Please try again later.") {
    const now = Date.now();
    const recent = (attempts.get(key) || []).filter(timestamp => now - timestamp < windowMs);
    if (recent.length >= limit) throw httpError(429, message);
    recent.push(now);
    attempts.set(key, recent);
    if (attempts.size > 10_000) {
      for (const [entry, times] of attempts) {
        if (!times.some(timestamp => now - timestamp < windowMs)) attempts.delete(entry);
      }
    }
  };
}

function isLoopbackRequest(request) {
  const host = String(request.headers.host || "").split(":")[0].toLowerCase();
  return ["127.0.0.1", "localhost", "[::1]"].includes(host);
}

function sessionCookie(name, value, { path, maxAgeSeconds, sameSite = "Strict" }) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${name}=${encodeURIComponent(value)}; Path=${path}; HttpOnly; SameSite=${sameSite}; Max-Age=${maxAgeSeconds}${secure}`;
}

module.exports = {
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
};
