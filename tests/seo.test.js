"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  buildHomepageSeoTags,
  buildRobotsTxt,
  buildSitemapXml,
  normalizeSiteOrigin
} = require("../server/seo");

test("site origin normalizes production URLs and rejects unsupported protocols", () => {
  assert.equal(normalizeSiteOrigin("https://examcrack.in/path"), "https://examcrack.in");
  assert.throws(() => normalizeSiteOrigin("javascript:alert(1)"), /HTTP or HTTPS/);
  assert.throws(() => normalizeSiteOrigin("not a URL"), /absolute URL/);
});

test("homepage SEO URLs and structured data follow the configured domain", () => {
  const tags = buildHomepageSeoTags("https://examcrack.in");
  assert.match(tags, /rel="canonical" href="https:\/\/examcrack\.in\/"/);
  assert.match(tags, /og:image" content="https:\/\/examcrack\.in\/assets\/landing\/illustration-hero-duo\.png"/);
  assert.match(tags, /"@type":"WebSite"/);
  assert.match(tags, /"url":"https:\/\/examcrack\.in\/"/);
});

test("robots and sitemap expose public pages without exposing the admin console", () => {
  const origin = "https://examcrack.in";
  const robots = buildRobotsTxt(origin);
  const sitemap = buildSitemapXml(origin);
  assert.match(robots, /Disallow: \/admin/);
  assert.match(robots, /Sitemap: https:\/\/examcrack\.in\/sitemap\.xml/);
  assert.match(sitemap, /<loc>https:\/\/examcrack\.in\/<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/examcrack\.in\/privacy-policy\.html<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/examcrack\.in\/terms-and-conditions\.html<\/loc>/);
  assert.doesNotMatch(sitemap, /about-us/);
  assert.doesNotMatch(sitemap, /\/admin/);
  assert.equal(buildSitemapXml(null), null);
});
