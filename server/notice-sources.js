"use strict";

// Exam Crack notice bot: reads official recruitment sources and turns each notice into
// { id, title, noticeUrl, publishedAt, deadline, examNames }. Titles are the official
// wording (one line); links always point to the official site that published the notice.
const {
  decodeXml,
  dedupeNotices,
  matchExamNames,
  normalizeDeadline,
  officialUrl,
  parseUpscFeed
} = require("./recruitment");

const REQUEST_TIMEOUT_MS = 20_000;
const RETRY_DELAY_MS = 3_000;
const MAX_PER_SOURCE = 25;
const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

async function fetchText(url, accept = "text/html,application/xhtml+xml") {
  const response = await fetch(url, { headers: { Accept: accept }, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`${new URL(url).hostname} returned HTTP ${response.status}.`);
  return response.text();
}

function cleanText(value) {
  return decodeXml(String(value || "").replace(/<[^>]+>/g, " "))
    .replace(/&nbsp;/gi, " ")
    .replace(/&rsquo;|&lsquo;/gi, "'")
    .replace(/&ndash;|&mdash;/gi, "-")
    .replace(/\s*\bopen_in_new\b\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// "22 Dec 2026", "01-Dec-2026", "26/11/2026" or "30.11.2026" -> "2026-12-22"
function parseIndianDate(text) {
  const value = String(text || "");
  let match = value.match(/\b(\d{1,2})[\s-]+([A-Za-z]{3})[a-z]*[\s-,]+(\d{4})\b/);
  if (match && MONTHS[match[2].toLowerCase()]) {
    return normalizeDeadline(`${match[3]}-${String(MONTHS[match[2].toLowerCase()]).padStart(2, "0")}-${match[1].padStart(2, "0")}`);
  }
  match = value.match(/\b(\d{1,2})[./](\d{1,2})[./](\d{4})\b/);
  if (match) return normalizeDeadline(`${match[3]}-${match[2].padStart(2, "0")}-${match[1].padStart(2, "0")}`);
  return null;
}

function toIsoDate(date) {
  return date ? `${date}T00:00:00.000+05:30` : null;
}

function anchors(html, baseUrl) {
  return [...String(html).matchAll(/<a\b[^>]*?href\s*=\s*["']([^"'#][^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi)].map(match => {
    let href = null;
    try { href = new URL(decodeXml(match[1].trim()), baseUrl).href; } catch {}
    return { href, text: cleanText(match[2]) };
  }).filter(link => link.href && link.text);
}

function record(sourceId, { id, title, noticeUrl, publishedAt = null, deadline = null }) {
  const url = officialUrl(noticeUrl, sourceId);
  const line = cleanText(title).slice(0, 220);
  if (!url || line.length < 8) return null;
  return {
    id: id || url,
    sourceId,
    title: line,
    noticeUrl: url,
    applyUrl: null,
    publishedAt,
    deadline,
    examNames: matchExamNames(sourceId, line)
  };
}

function finish(sourceId, records) {
  return dedupeNotices(records.filter(Boolean), sourceId).slice(0, MAX_PER_SOURCE);
}

// SSC: the same notice-board query the official website makes.
const SSC_NOTICE_URL = "https://ssc.gov.in/api/general-website/portal/notice-boards?" + new URLSearchParams({
  page: 1,
  limit: 20,
  contentType: "notice-boards",
  key: "createdAt",
  order: "DESC",
  isAttachment: true,
  language: "english",
  attributes: "id,headline,examId,contentType,redirectUrl,startDate,endDate,language,createdAt"
});

function parseSscNotices(json) {
  const body = typeof json === "string" ? JSON.parse(json) : json;
  if (String(body?.statusCode) !== "200" || !Array.isArray(body.data)) throw new Error("The SSC notice board did not return notices.");
  return finish("ssc", body.data.map(item => {
    const attachment = (item.attachments || []).find(file => file.fileName);
    const fileUrl = attachment
      ? `https://ssc.gov.in/api/attachment/${String(attachment.path || `uploads/masterData/NoticeBoards/${attachment.fileName}`).replace(/\\/g, "/").split("/").map(encodeURIComponent).join("/")}`
      : null;
    return record("ssc", {
      id: item.id,
      title: item.headline,
      noticeUrl: fileUrl || item.redirectUrl,
      publishedAt: item.createdAt || null
    });
  }));
}

// UPSC Active Examinations: name, notice number, exam date and last date to apply.
function parseUpscActiveExams(html, baseUrl = "https://www.upsc.gov.in/active-examinations/") {
  const rows = String(html).match(/<tr\b[\s\S]*?<\/tr>/gi) || [];
  return finish("upsc", rows.map(row => {
    const cells = (row.match(/<td\b[\s\S]*?<\/td>/gi) || []).map(cleanText);
    const link = anchors(row, baseUrl)[0];
    if (cells.length < 4 || !link) return null;
    const [name, noticeNo, , lastDate] = cells;
    const notice = noticeNo && noticeNo !== "—" && noticeNo !== "-" ? ` (Notice ${noticeNo})` : "";
    return record("upsc", { id: link.href, title: `${name}${notice}`, noticeUrl: link.href, deadline: parseIndianDate(lastDate) });
  }));
}

// IBPS: the latest-notices list on the home page ("... Registration From 01-Dec-2026").
// Menu entries (all capitals, "-->" arrows, bare "CRP ..." section names) are skipped.
const IBPS_NOTICE = /registration\s+from|recruitment|crp[\s-]|notification|call\s+letter|result|score\s*card/i;
const IBPS_ACTION = /registration|call\s+letter|result|score\s*card|allotment|document|notification|interview|answer\s+key/i;
function parseIbpsHome(html, baseUrl = "https://www.ibps.in/") {
  return finish("ibps", anchors(html, baseUrl)
    .filter(link => IBPS_NOTICE.test(link.text) && link.text.length > 20 && link.text.length < 200)
    .filter(link => !link.text.includes("-->") && link.text !== link.text.toUpperCase())
    .filter(link => !/^crp\b/i.test(link.text) || IBPS_ACTION.test(link.text))
    .map(link => {
      const date = parseIndianDate(link.text);
      const title = link.text.replace(/\s*registration\s+from\s+\d{1,2}[\s-]+[a-z]{3}[a-z]*[\s-]+\d{4}\s*$/i, "");
      return record("ibps", { title, noticeUrl: link.href, publishedAt: toIsoDate(date) });
    }));
}

// UGC NET (NTA): public notices are PDFs linked from the home page.
function parseNtaHome(html, baseUrl = "https://ugcnet.nta.ac.in/") {
  return finish("nta", anchors(html, baseUrl)
    .filter(link => /\.pdf(?:$|\?)|\/images\//i.test(link.href) && link.text.length > 20 && !/^(?:click here|download)$/i.test(link.text))
    .map(link => record("nta", { title: link.text, noticeUrl: link.href, publishedAt: toIsoDate(parseIndianDate(link.text)) })));
}

// MPPSC: uploaded notices on the home page, usually ending "Dated 26/11/2026".
function parseMppscHome(html, baseUrl = "https://mppsc.mp.gov.in/") {
  return finish("mppsc", anchors(html, baseUrl)
    .filter(link => /\/uploads\/files\/|advertisement|admit\s+card/i.test(`${link.href} ${link.text}`) && link.text.length > 20)
    .map(link => record("mppsc", { title: link.text, noticeUrl: link.href, publishedAt: toIsoDate(parseIndianDate(link.text)) })));
}

const SOURCES = {
  ssc: async () => parseSscNotices(await fetchText(SSC_NOTICE_URL, "application/json")),
  upsc: async () => {
    const [active, feed] = await Promise.allSettled([
      fetchText("https://www.upsc.gov.in/active-examinations/").then(parseUpscActiveExams),
      fetchText("https://upsc.gov.in/rss-feed/", "application/rss+xml, application/xml, text/xml").then(parseUpscFeed)
    ]);
    if (active.status === "rejected" && feed.status === "rejected") throw active.reason;
    return [...(active.value || []), ...(feed.value || [])];
  },
  ibps: async () => parseIbpsHome(await fetchText("https://www.ibps.in/")),
  nta: async () => parseNtaHome(await fetchText("https://ugcnet.nta.ac.in/")),
  mppsc: async () => parseMppscHome(await fetchText("https://mppsc.mp.gov.in/"))
};

// Returns { ok: true, records } or { ok: false, error } for one source; never throws.
async function syncSource(sourceId) {
  const reader = SOURCES[sourceId];
  if (!reader) return { ok: false, error: "No reader is configured for this source." };
  let failure;
  // Government websites often drop a single connection, so each source gets a second try.
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const records = await reader();
      if (records.length) return { ok: true, records };
      failure = "The official page was reached but no notices could be read from it.";
    } catch (error) {
      failure = error.cause?.code ? `${error.message} (${error.cause.code})` : error.message;
    }
    if (attempt === 1) await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));
  }
  return { ok: false, error: failure };
}

module.exports = {
  SOURCES,
  cleanText,
  parseIbpsHome,
  parseIndianDate,
  parseMppscHome,
  parseNtaHome,
  parseSscNotices,
  parseUpscActiveExams,
  syncSource
};
