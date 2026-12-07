"use strict";

const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");
const zlib = require("node:zlib");
const { buildPublicFeed, updatesForExam } = require("./recruitment");
const { loadSnapshot, runNoticeBot, writeJson } = require("./notice-bot");

const ROOT = path.resolve(__dirname, "..");
require("dotenv").config({ path: path.join(ROOT, ".env") });
const mysql = require("mysql2/promise");
const { createDb } = require("./db");
const mailer = require("nodemailer");
const { createAdminSystem } = require("./admin-system");
const { createLearnerSystem } = require("./learner-system");
const { buildHomepageSeoTags, buildRobotsTxt, buildSitemapXml, normalizeSiteOrigin } = require("./seo");
const { createAssetVersioner } = require("./asset-versions");
const database = createDb(process.env.DATABASE_URL, mysql);
const adminSystem = createAdminSystem({ pool: database, mailer, rootDir: ROOT });
const learnerSystem = createLearnerSystem({ pool: database, rootDir: ROOT });
const DATA_DIR = path.join(ROOT, "data");
const CACHE_FILE = path.join(DATA_DIR, "recruitment-cache.json");
const SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000;
const TESTIMONIAL_ASSET_PATTERN = /^\/assets\/testimonials\/([A-Za-z0-9][A-Za-z0-9_-]{0,49}\.(?:png|jpe?g|webp))$/i;
const VERSIONED_PAGES = new Set([
  "index.html",
  "admin/index.html",
  "privacy-policy.html",
  "terms-and-conditions.html"
]);
const PUBLIC_PAGE_PATHS = new Map([
  ["privacy-policy.html", "/privacy-policy.html"],
  ["terms-and-conditions.html", "/terms-and-conditions.html"]
]);
const STATIC_FILES = new Map([
  ["/", "index.html"],
  ["/index.html", "index.html"],
  ["/privacy-policy", "privacy-policy.html"],
  ["/privacy-policy/", "privacy-policy.html"],
  ["/privacy-policy.html", "privacy-policy.html"],
  ["/terms-and-conditions", "terms-and-conditions.html"],
  ["/terms-and-conditions/", "terms-and-conditions.html"],
  ["/terms-and-conditions.html", "terms-and-conditions.html"],
  ["/sw.js", "sw.js"],
  ["/admin", "admin/index.html"],
  ["/admin/", "admin/index.html"],
  ["/admin/index.html", "admin/index.html"],
  ["/admin/admin.css", "admin/admin.css"],
  ["/admin/admin.js", "admin/admin.js"],
  ["/styles/style.css", "styles/style.css"],
  ["/scripts/app.js", "scripts/app.js"],
  ["/scripts/legal-page.js", "scripts/legal-page.js"],
  ["/assets/brand/logo.svg", "assets/brand/logo.svg"],
  ["/assets/brand/logo-full.svg", "assets/brand/logo-full.svg"],
  ["/assets/brand/logo-full.png", "assets/brand/logo-full.png"],
  ["/assets/brand/logo-full.webp", "assets/brand/logo-full.webp"],
  ["/assets/hero/hero-study.svg", "assets/hero/hero-study.svg"],
  ["/assets/hero/hero-practice.svg", "assets/hero/hero-practice.svg"],
  ["/assets/hero/hero-mock.svg", "assets/hero/hero-mock.svg"],
  ["/assets/hero/hero-interview.svg", "assets/hero/hero-interview.svg"],
  ["/assets/landing/illustration-hero-duo.png", "assets/landing/illustration-hero-duo.png"],
  ["/assets/modes/illustration-preparation.png", "assets/modes/illustration-preparation.png"],
  ["/assets/modes/illustration-preparation.svg", "assets/modes/illustration-preparation.svg"],
  ["/assets/modes/illustration-mock.png", "assets/modes/illustration-mock.png"],
  ["/assets/modes/illustration-mock.svg", "assets/modes/illustration-mock.svg"],
  ["/assets/modes/illustration-interview.png", "assets/modes/illustration-interview.png"],
  ["/assets/modes/illustration-interview.svg", "assets/modes/illustration-interview.svg"],
  // Smaller WebP versions of the mode illustrations, used by the pages.
  ...["preparation", "mock", "interview"].map(mode => {
    const file = `assets/modes/illustration-${mode}.webp`;
    return [`/${file}`, file];
  }),
  // Landing "inside your account" tour: real app screens, one set per theme.
  ...["catalogue", "practice", "mock", "progress"].flatMap(screen => ["dark", "light"].map(theme => {
    const file = `assets/landing/tour/tour-${screen}-${theme}.webp`;
    return [`/${file}`, file];
  }))
]);
const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp"
};
// Pages get content-hash ?v= numbers, so year-long browser caching never serves an old file.
const { stampAssetVersions } = createAssetVersioner(ROOT);
// Text files are compressed before sending; images are already compressed.
const COMPRESSIBLE = new Set([".html", ".css", ".js", ".svg"]);
const compressedCache = new Map();

// Versioned URLs (?v=) never change, so browsers may keep them for a year.
// Pages revalidate on every visit; other files are kept for a day.
function cacheControlFor(requestedFile, requestUrl, isTestimonial) {
  if (requestedFile.startsWith("admin/")) return "no-store";
  if (path.extname(requestedFile) === ".html" || requestedFile === "sw.js") return "no-cache";
  if (isTestimonial) return "public, max-age=3600";
  if (requestUrl.searchParams.has("v")) return "public, max-age=31536000, immutable";
  return "public, max-age=86400";
}

function pickEncoding(request) {
  const accepted = String(request.headers["accept-encoding"] || "");
  if (/\bbr\b/.test(accepted)) return "br";
  if (/\bgzip\b/.test(accepted)) return "gzip";
  return null;
}

function compressContent(content, encoding, etag) {
  const key = `${etag}:${encoding}`;
  let body = compressedCache.get(key);
  if (!body) {
    body = encoding === "br"
      ? zlib.brotliCompressSync(content, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: content.length } })
      : zlib.gzipSync(content, { level: 9 });
    if (compressedCache.size >= 64) compressedCache.clear();
    compressedCache.set(key, body);
  }
  return body;
}
let snapshot;
let syncInFlight;

async function syncAllSources() {
  if (syncInFlight) return syncInFlight;
  const operation = (async () => {
    const updated = await runNoticeBot(snapshot);
    await writeJson(CACHE_FILE, updated);
    snapshot = updated;
    return updated;
  })();
  syncInFlight = operation.finally(() => {
    syncInFlight = null;
  });
  return syncInFlight;
}

function sendJson(response, status, value) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  response.end(JSON.stringify(value));
}

async function handleRequest(request, response) {
  const requestUrl = new URL(request.url, "http://localhost");
  if (requestUrl.pathname === "/api/public-settings" || requestUrl.pathname.startsWith("/api/admin/")) {
    await adminSystem.handle(request, response, requestUrl);
    return;
  }
  if (requestUrl.pathname.startsWith("/api/learner/") || requestUrl.pathname === "/api/newsletter") {
    await learnerSystem.handle(request, response, requestUrl);
    return;
  }
  if (request.method !== "GET") {
    sendJson(response, 405, { error: "Method not allowed." });
    return;
  }
  const siteOrigin = normalizeSiteOrigin(process.env.APP_ORIGIN);
  if (requestUrl.pathname === "/robots.txt") {
    response.writeHead(200, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
      "X-Content-Type-Options": "nosniff"
    });
    response.end(buildRobotsTxt(siteOrigin));
    return;
  }
  if (requestUrl.pathname === "/sitemap.xml") {
    const sitemap = buildSitemapXml(siteOrigin);
    if (!sitemap) {
      response.writeHead(503, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("Set APP_ORIGIN to publish the sitemap.");
      return;
    }
    response.writeHead(200, {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
      "X-Content-Type-Options": "nosniff"
    });
    response.end(sitemap);
    return;
  }
  if (requestUrl.pathname === "/api/recruitment-feed") {
    sendJson(response, 200, buildPublicFeed(snapshot));
    return;
  }
  if (requestUrl.pathname === "/api/recruitment-updates") {
    const exam = requestUrl.searchParams.get("exam");
    if (!exam || exam.length > 120) {
      sendJson(response, 400, { error: "Provide an exam name." });
      return;
    }
    sendJson(response, 200, updatesForExam(snapshot, exam));
    return;
  }

  const testimonialAsset = requestUrl.pathname.match(TESTIMONIAL_ASSET_PATTERN);
  const requestedFile = STATIC_FILES.get(requestUrl.pathname)
    || (testimonialAsset ? path.join("assets", "testimonials", testimonialAsset[1]) : null);
  if (!requestedFile) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", "X-Content-Type-Options": "nosniff" });
    response.end("Not found");
    return;
  }
  const filePath = path.join(ROOT, requestedFile);
  let content;
  try {
    content = await fs.readFile(filePath);
  } catch (error) {
    if (testimonialAsset && error.code === "ENOENT") {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", "X-Content-Type-Options": "nosniff" });
      response.end("Not found");
      return;
    }
    throw error;
  }
  if (VERSIONED_PAGES.has(requestedFile)) {
    let html = await stampAssetVersions(content.toString("utf8"));
    if (requestedFile === "index.html" && siteOrigin) html = html.replace("</head>", `${buildHomepageSeoTags(siteOrigin)}</head>`);
    else if (PUBLIC_PAGE_PATHS.has(requestedFile) && siteOrigin) {
      html = html.replace("</head>", `<link rel="canonical" href="${siteOrigin}${PUBLIC_PAGE_PATHS.get(requestedFile)}"></head>`);
    }
    content = Buffer.from(html, "utf8");
  }
  const extension = path.extname(filePath).toLowerCase();
  const etag = `"${crypto.createHash("sha1").update(content).digest("base64url").slice(0, 27)}"`;
  const compressible = COMPRESSIBLE.has(extension);
  const headers = {
    "Content-Type": CONTENT_TYPES[extension],
    "Cache-Control": cacheControlFor(requestedFile, requestUrl, Boolean(testimonialAsset)),
    "ETag": etag,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "DENY",
    ...(compressible ? { "Vary": "Accept-Encoding" } : {})
  };
  const knownTags = String(request.headers["if-none-match"] || "").split(",").map(tag => tag.trim().replace(/^W\//, ""));
  if (knownTags.includes(etag)) {
    response.writeHead(304, headers);
    response.end();
    return;
  }
  const encoding = compressible && content.length > 1024 ? pickEncoding(request) : null;
  if (encoding) {
    content = compressContent(content, encoding, etag);
    headers["Content-Encoding"] = encoding;
  }
  headers["Content-Length"] = content.length;
  response.writeHead(200, headers);
  response.end(content);
}

async function runSyncOnce() {
  snapshot = await loadSnapshot(CACHE_FILE);
  await syncAllSources();
  console.log(JSON.stringify(snapshot.sources, null, 2));
}

async function startServer() {
  snapshot = await loadSnapshot(CACHE_FILE);
  await learnerSystem.initialize();
  await adminSystem.initialize();
  const server = http.createServer((request, response) => {
    handleRequest(request, response).catch(error => {
      console.error("[server] Request failed:", error);
      if (!response.headersSent) sendJson(response, 500, { error: "The request could not be completed." });
      else response.destroy(error);
    });
  });
  const host = process.env.HOST || "127.0.0.1";
  const port = Number(process.env.PORT || 3000);
  server.listen(port, host, () => {
    console.log(`Exam Crack is listening at http://${host}:${port}`);
    syncAllSources().catch(error => console.error("[notice-bot] Initial sync failed:", error));
  });
  const timer = setInterval(() => {
    syncAllSources().catch(error => console.error("[notice-bot] Scheduled sync failed:", error));
  }, SYNC_INTERVAL_MS);
  server.on("close", () => clearInterval(timer));
}

if (require.main === module) {
  const operation = process.argv.includes("--sync-once") ? runSyncOnce() : startServer();
  operation.catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
