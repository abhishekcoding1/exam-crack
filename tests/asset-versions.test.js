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
  await fs.writeFile(path.join(dir, "index.html"), '<link rel="stylesheet" href="styles/style.css?v=1"><img src="other.png?v=1">');
  await fs.writeFile(path.join(dir, "admin", "index.html"), "<p>no versioned files</p>");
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
  assert.deepEqual(await stampPages(dir), ["index.html"]);
  const first = await fs.readFile(path.join(dir, "index.html"), "utf8");
  assert.deepEqual(await stampPages(dir), []);
  await fs.writeFile(path.join(dir, "styles", "style.css"), "body{color:blue}");
  assert.deepEqual(await stampPages(dir), ["index.html"]);
  const second = await fs.readFile(path.join(dir, "index.html"), "utf8");
  assert.notEqual(first, second);
});
