"use strict";

const SITE_DESCRIPTION = "Practise for SSC, RRB, UPSC Civil Services, banking, police and teaching exams with topic-wise questions, timed mocks and interview practice across 57 tracks.";

function normalizeSiteOrigin(value) {
  if (!value) return null;
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("APP_ORIGIN must be an absolute URL.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("APP_ORIGIN must use HTTP or HTTPS.");
  }
  return url.origin;
}

function buildHomepageSeoTags(origin) {
  const image = `${origin}/assets/landing/illustration-hero-duo.png`;
  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Exam Crack",
    url: `${origin}/`,
    description: SITE_DESCRIPTION,
    inLanguage: "en-IN"
  };
  const jsonLd = JSON.stringify(website).replace(/</g, "\\u003c");
  return [
    `<link rel="canonical" href="${origin}/">`,
    `<meta property="og:url" content="${origin}/">`,
    `<meta property="og:image" content="${image}">`,
    '<meta property="og:image:alt" content="Students practising together with Exam Crack">',
    `<meta name="twitter:image" content="${image}">`,
    '<meta name="twitter:image:alt" content="Students practising together with Exam Crack">',
    `<script type="application/ld+json">${jsonLd}</script>`
  ].join("");
}

function buildRobotsTxt(origin) {
  const lines = ["User-agent: *", "Allow: /", "Disallow: /admin"];
  if (origin) lines.push(`Sitemap: ${origin}/sitemap.xml`);
  return `${lines.join("\n")}\n`;
}

function buildSitemapXml(origin) {
  if (!origin) return null;
  const paths = ["/", "/privacy-policy.html", "/terms-and-conditions.html"];
  const entries = paths.map(route => `  <url>\n    <loc>${origin}${route}</loc>\n  </url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

module.exports = {
  buildHomepageSeoTags,
  buildRobotsTxt,
  buildSitemapXml,
  normalizeSiteOrigin
};
