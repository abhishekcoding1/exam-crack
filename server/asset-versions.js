"use strict";

// Content-hash versions for the files the pages link with "?v=".
// The Node server stamps them into each page it sends; `npm run stamp` writes them into the
// HTML files themselves, so static hosting (GitHub Pages) also gets a new URL whenever a file changes.
const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");

const VERSIONED_ASSETS = [
  "styles/style.css",
  "scripts/app.js",
  "scripts/legal-page.js",
  "admin/admin.css",
  "admin/admin.js",
  "assets/brand/logo-full.webp",
  "assets/brand/logo.svg"
];
const PAGES = [
  "index.html",
  "admin/index.html",
  "privacy-policy.html",
  "terms-and-conditions.html"
];

function createAssetVersioner(rootDir) {
  const versions = new Map();

  async function assetVersion(file) {
    const fullPath = path.join(rootDir, file);
    const stat = await fs.stat(fullPath);
    const known = versions.get(file);
    if (known && known.mtimeMs === stat.mtimeMs && known.size === stat.size) return known.hash;
    const hash = crypto.createHash("sha1").update(await fs.readFile(fullPath)).digest("hex").slice(0, 10);
    versions.set(file, { mtimeMs: stat.mtimeMs, size: stat.size, hash });
    return hash;
  }

  async function stampAssetVersions(html) {
    for (const file of VERSIONED_ASSETS) {
      const pattern = new RegExp(`(["'(]/?${file.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})\\?v=[^"')\\s]*`, "g");
      if (pattern.test(html)) html = html.replace(pattern, `$1?v=${await assetVersion(file)}`);
    }
    return html;
  }

  return { assetVersion, stampAssetVersions };
}

async function stampPages(rootDir) {
  const { stampAssetVersions } = createAssetVersioner(rootDir);
  const changed = [];
  for (const page of PAGES) {
    const fullPath = path.join(rootDir, page);
    const before = await fs.readFile(fullPath, "utf8");
    const after = await stampAssetVersions(before);
    if (after !== before) {
      await fs.writeFile(fullPath, after, "utf8");
      changed.push(page);
    }
  }
  return changed;
}

if (require.main === module) {
  stampPages(path.resolve(__dirname, "..")).then(changed => {
    console.log(changed.length ? `Updated asset versions in: ${changed.join(", ")}` : "Asset versions already up to date.");
  }).catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = { VERSIONED_ASSETS, createAssetVersioner, stampPages };
