"use strict";

const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");
const zlib = require("node:zlib");
const {
  SOURCE_DETAILS,
  createEmptySnapshot,
  mergeSourceResult,
  parseUpscFeed,
  updatesForExam
} = require("./recruitment");

const ROOT = path.resolve(__dirname, "..");
require("dotenv").config({ path: path.join(ROOT, ".env") });
const mysql = require("mysql2/promise");
const { createDb } = require("./db");
const mailer = require("nodemailer");
const { createAdminSystem } = require("./admin-system");
const { createLearnerSystem } = require("./learner-system");
const { buildHomepageSeoTags, buildRobotsTxt, buildSitemapXml, normalizeSiteOrigin } = require("./seo");
const database = createDb(process.env.DATABASE_URL, mysql);
const adminSystem = createAdminSystem({ pool: database, mailer, rootDir: ROOT });
const learnerSystem = createLearnerSystem({ pool: database, rootDir: ROOT });
const DATA_DIR = path.join(ROOT, "data");
const CACHE_FILE = path.join(DATA_DIR, "recruitment-cache.json");
const SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 20_000;
const TESTIMONIAL_ASSET_PATTERN = /^\/assets\/testimonials\/([A-Za-z0-9][A-Za-z0-9_-]{0,49}\.(?:png|jpe?g|webp))$/i;
const STATIC_FILES = new Map([
  ["/", "index.html"],
  ["/index.html", "index.html"],
  ["/sw.js", "sw.js"],
  ["/admin", "admin/index.html"],
  ["/admin/", "admin/index.html"],
  ["/admin/index.html", "admin/index.html"],
  ["/admin/admin.css", "admin/admin.css"],
  ["/admin/admin.js", "admin/admin.js"],
  ["/styles/style.css", "styles/style.css"],
  ["/scripts/app.js", "scripts/app.js"],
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
// Files the pages link with "?v=". The server replaces that number with a hash of the file,
// so any change reaches visitors at once and long browser caching never serves an old copy.
const VERSIONED_ASSETS = [
  "styles/style.css",
  "scripts/app.js",
  "admin/admin.css",
  "admin/admin.js",
  "assets/brand/logo-full.webp",
  "assets/brand/logo.svg"
];
const assetVersions = new Map();

async function assetVersion(file) {
  const stat = await fs.stat(path.join(ROOT, file));
  const known = assetVersions.get(file);
  if (known && known.mtimeMs === stat.mtimeMs && known.size === stat.size) return known.hash;
  const hash = crypto.createHash("sha1").update(await fs.readFile(path.join(ROOT, file))).digest("hex").slice(0, 10);
  assetVersions.set(file, { mtimeMs: stat.mtimeMs, size: stat.size, hash });
  return hash;
}

async function stampAssetVersions(html) {
  for (const file of VERSIONED_ASSETS) {
    const pattern = new RegExp(`(["'(]/?${file.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})\\?v=[^"')\\s]*`, "g");
    if (pattern.test(html)) html = html.replace(pattern, `$1?v=${await assetVersion(file)}`);
  }
  return html;
}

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

async function loadSnapshot() {
  try {
    const parsed = JSON.parse(await fs.readFile(CACHE_FILE, "utf8"));
    if (parsed.version !== 1 || !parsed.sources || !Array.isArray(parsed.updates)) {
      throw new Error("Recruitment cache has an unsupported format.");
    }
    return parsed;
  } catch (error) {
    if (error.code === "ENOENT") return createEmptySnapshot();
    throw error;
  }
}

async function saveSnapshot(value) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const temporary = `${CACHE_FILE}.${process.pid}.tmp`;
  await fs.writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  await fs.rename(temporary, CACHE_FILE);
}

async function fetchUpscNotices() {
  const response = await fetch("https://upsc.gov.in/rss-feed/", {
    headers: { Accept: "application/rss+xml, application/xml, text/xml" },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  });
  if (!response.ok) throw new Error(`UPSC RSS returned HTTP ${response.status}.`);
  const records = parseUpscFeed(await response.text());
  return { ok: true, records };
}

async function syncSource(sourceId) {
  if (sourceId === "upsc") return fetchUpscNotices();
  if (sourceId === "ssc") {
    return {
      ok: false,
      error: "The official public endpoint returned HTTP 203 (“Query params are missing”). The required query contract is not documented in the public application bundle."
    };
  }
  return {
    ok: false,
    error: "The checked official RRB sites failed TLS certificate validation on this machine. Certificate validation was not bypassed."
  };
}

async function syncAllSources() {
  if (syncInFlight) return syncInFlight;
  const operation = (async () => {
    const attemptAt = new Date().toISOString();
    const results = await Promise.all(Object.keys(SOURCE_DETAILS).map(async sourceId => {
      try {
        return [sourceId, await syncSource(sourceId)];
      } catch (error) {
        return [sourceId, { ok: false, error: error.message }];
      }
    }));
    let updated = snapshot;
    for (const [sourceId, result] of results) {
      updated = mergeSourceResult(updated, sourceId, result, attemptAt);
      const state = updated.sources[sourceId];
      console.log(`[recruitment-sync] ${state.name}: ${result.ok ? `synced ${result.records.length} official notice(s)` : result.error}`);
    }
    await saveSnapshot(updated);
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
  if (requestedFile === "index.html" || requestedFile === "admin/index.html") {
    let html = await stampAssetVersions(content.toString("utf8"));
    if (requestedFile === "index.html" && siteOrigin) html = html.replace("</head>", `${buildHomepageSeoTags(siteOrigin)}</head>`);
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
  snapshot = await loadSnapshot();
  await syncAllSources();
  console.log(JSON.stringify(snapshot.sources, null, 2));
}

async function startServer() {
  snapshot = await loadSnapshot();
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
    syncAllSources().catch(error => console.error("[recruitment-sync] Initial sync failed:", error));
  });
  const timer = setInterval(() => {
    syncAllSources().catch(error => console.error("[recruitment-sync] Scheduled sync failed:", error));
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
