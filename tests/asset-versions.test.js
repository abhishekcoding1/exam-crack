"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { createAssetVersioner, stampPages } = require("../server/asset-versions");

async function makeSite(css) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "ec-versions-"));
  await fs.mkdir(path.join(dir, "styles"));
  await fs.mkdir(path.join(dir, "admin"));
  await fs.writeFile(path.join(dir, "styles", "style.css"), css);
  const page = '<link rel="stylesheet" href="styles/style.css?v=1"><img src="other.png?v=1">';
  await fs.writeFile(path.join(dir, "index.html"), page);
  await fs.writeFile(path.join(dir, "admin", "index.html"), "<p>no versioned files</p>");
  for (const name of ["privacy-policy.html", "terms-and-conditions.html"]) {
    await fs.writeFile(path.join(dir, name), page);
  }
  return dir;
}

test("stamps a content hash on versioned files only", async () => {
  const dir = await makeSite("body{color:red}");
  const { stampAssetVersions } = createAssetVersioner(dir);
  const html = await stampAssetVersions(await fs.readFile(path.join(dir, "index.html"), "utf8"));
  assert.match(html, /styles\/style\.css\?v=[0-9a-f]{10}"/);
  assert.match(html, /other\.png\?v=1"/);
});

test("a changed file gets a new version and stamping is idempotent", async () => {
  const dir = await makeSite("body{color:red}");
  const versionedPages = ["index.html", "privacy-policy.html", "terms-and-conditions.html"];
  assert.deepEqual(await stampPages(dir), versionedPages);
  const first = await fs.readFile(path.join(dir, "index.html"), "utf8");
  assert.deepEqual(await stampPages(dir), []);
  await fs.writeFile(path.join(dir, "styles", "style.css"), "body{color:blue}");
  assert.deepEqual(await stampPages(dir), versionedPages);
  const second = await fs.readFile(path.join(dir, "index.html"), "utf8");
  assert.notEqual(first, second);
});
