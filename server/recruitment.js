"use strict";

const SOURCE_DETAILS = {
  ssc: {
    name: "Staff Selection Commission",
    note: "The public SSC notice endpoint returned HTTP 203 because query parameters are missing. Its required query contract could not be verified, so automatic requests are paused rather than guessed."
  },
  upsc: {
    name: "Union Public Service Commission",
    note: "Official RSS feed: recruitment advertisements. Notices are matched only when their official title identifies this exact exam."
  },
  railways: {
    name: "Railway Recruitment Boards",
    note: "The checked official RRB sites failed TLS certificate validation from this machine. Certificate checks are not bypassed."
  }
};

const EXAMS_BY_SOURCE = {
  ssc: ["SSC CGL", "SSC CHSL", "SSC MTS", "SSC GD", "SSC CPO", "SSC Selection Post"],
  upsc: ["UPSC Civil Services · CSAT"],
  railways: ["RRB NTPC", "RRB Group D", "RRB ALP", "RRB Technician", "RRB JE", "RPF Constable", "RPF SI"]
};

const EXAM_PATTERNS = {
  ssc: [
    ["SSC CGL", /\b(?:ssc\s+cgl|combined\s+graduate\s+level)\b/i],
    ["SSC CHSL", /\b(?:ssc\s+chsl|combined\s+higher\s+secondary(?:\s+level)?)\b/i],
    ["SSC MTS", /\b(?:ssc\s+)?mts\b|\bmulti[-\s]tasking\b/i],
    ["SSC GD", /\b(?:ssc\s+gd|constable\s+gd|general\s+duty\s+constable)\b/i],
    ["SSC CPO", /\bssc\s+cpo\b|\bsub[-\s]inspector\s+in\s+(?:delhi\s+police|capfs)\b/i],
    ["SSC Selection Post", /\b(?:ssc\s+)?selection\s+post\b/i]
  ],
  upsc: [
    ["UPSC Civil Services · CSAT", /\bupsc\s+cse\b|\b(?:upsc\s+)?civil\s+services(?:\s*(?:\(\s*(?:preliminary|mains)\s*\)|(?:\s+(?:preliminary|mains))))?\s+(?:examination|exam)\b/i]
  ],
  railways: [
    ["RRB NTPC", /\b(?:rrb\s+ntpc|non[-\s]technical\s+popular\s+categories)\b/i],
    ["RRB Group D", /\b(?:rrb\s+group\s*d|level[\s-]*1)\b/i],
    ["RRB ALP", /\b(?:rrb\s+alp|assistant\s+locomotive\s+pilot)\b/i],
    ["RRB Technician", /\brrb\s+technician\b/i],
    ["RRB JE", /\b(?:rrb\s+je|junior\s+engineer)\b/i],
    ["RPF Constable", /\brpf\b.{0,50}\bconstable\b|\bconstable\b.{0,50}\brpf\b/i],
    ["RPF SI", /\brpf\b.{0,50}\bsub[-\s]inspector\b|\bsub[-\s]inspector\b.{0,50}\brpf\b/i]
  ]
};

function createEmptySnapshot() {
  const sources = {};
  for (const [id, details] of Object.entries(SOURCE_DETAILS)) {
    sources[id] = {
      name: details.name,
      note: details.note,
      state: "not-synced",
      lastUpdated: null,
      lastAttemptAt: null,
      error: null
    };
  }
  return { version: 1, sources, updates: [] };
}

function sourceForExam(examName) {
  for (const [sourceId, examNames] of Object.entries(EXAMS_BY_SOURCE)) {
    if (examNames.includes(examName)) return sourceId;
  }
  return null;
}

function matchExamNames(sourceId, text) {
  const patterns = EXAM_PATTERNS[sourceId] || [];
  return patterns.filter(([, pattern]) => pattern.test(String(text || ""))).map(([name]) => name);
}

function normalizeDeadline(value) {
  if (typeof value !== "string") return null;
  const input = value.trim();
  let isoDate = null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(input)) {
    isoDate = input;
  } else {
    const indianDate = input.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (indianDate) {
      isoDate = `${indianDate[3]}-${indianDate[2].padStart(2, "0")}-${indianDate[1].padStart(2, "0")}`;
    }
  }
  if (!isoDate) return null;
  const [year, month, day] = isoDate.split("-").map(Number);
  const checked = new Date(Date.UTC(year, month - 1, day));
  if (checked.getUTCFullYear() !== year || checked.getUTCMonth() !== month - 1 || checked.getUTCDate() !== day) return null;
  return isoDate;
}

function indiaToday(now) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function applicationStatus(deadline, applyUrl, now = new Date()) {
  const date = normalizeDeadline(deadline);
  if (date && date < indiaToday(now)) return "closed";
  if (date && applyUrl) return "open";
  return "unverified";
}

function decodeXml(value) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&apos;/g, "'");
}

function xmlField(item, name) {
  const match = item.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)<\\/${name}>`, "i"));
  return match ? decodeXml(match[1].trim()) : "";
}

function officialUrl(value, sourceId) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    const host = url.hostname.toLowerCase();
    const allowed = {
      ssc: host === "ssc.gov.in" || host.endsWith(".ssc.gov.in"),
      upsc: host === "upsc.gov.in" || host.endsWith(".upsc.gov.in"),
      railways: host === "indianrailways.gov.in" || /^rrb[a-z0-9-]*\.gov\.in$/.test(host)
    }[sourceId];
    return allowed ? url.href : null;
  } catch {
    return null;
  }
}

function parseUpscFeed(xml) {
  if (!/<rss\b/i.test(xml)) throw new Error("The official UPSC response was not an RSS feed.");
  const notices = [];
  const items = xml.match(/<item\b[^>]*>[\s\S]*?<\/item>/gi) || [];
  for (const item of items) {
    const link = officialUrl(xmlField(item, "link"), "upsc");
    const guid = xmlField(item, "guid");
    const description = xmlField(item, "description");
    const title = guid || description || xmlField(item, "title");
    if (!link || !title) continue;
    const pubDate = xmlField(item, "pubDate");
    const publishedAt = Number.isNaN(Date.parse(pubDate)) ? null : new Date(pubDate).toISOString();
    notices.push({
      id: guid || link,
      sourceId: "upsc",
      title,
      noticeUrl: link,
      deadline: null,
      applyUrl: null,
      publishedAt,
      examNames: matchExamNames("upsc", `${title} ${description}`)
    });
  }
  return dedupeNotices(notices, "upsc");
}

function noticeKey(notice, sourceId) {
  const id = String(notice.id || "").trim();
  if (id) return id.startsWith(`${sourceId}:`) ? id : `${sourceId}:${id.toLowerCase()}`;
  const link = String(notice.noticeUrl || "").trim();
  if (link) return `${sourceId}:${link.toLowerCase()}`;
  const title = String(notice.title || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return `${sourceId}:${title}`;
}

function dedupeNotices(notices, sourceId) {
  const unique = new Map();
  const linkKeys = new Map();
  for (const notice of notices) {
    const link = String(notice.noticeUrl || "").toLowerCase();
    const key = (link && linkKeys.get(link)) || noticeKey(notice, sourceId);
    if (key === `${sourceId}:`) continue;
    const previous = unique.get(key);
    unique.set(key, {
      ...previous,
      ...notice,
      id: key,
      sourceId,
      deadline: normalizeDeadline(notice.deadline) || previous?.deadline || null,
      examNames: [...new Set([...(previous?.examNames || []), ...(notice.examNames || [])])]
    });
    if (link) linkKeys.set(link, key);
  }
  return [...unique.values()];
}

function mergeSourceResult(snapshot, sourceId, result, attemptedAt) {
  const source = snapshot.sources[sourceId] || {
    ...createEmptySnapshot().sources[sourceId]
  };
  const sources = {
    ...snapshot.sources,
    [sourceId]: {
      ...source,
      lastAttemptAt: attemptedAt,
      state: result.ok ? "ok" : "unavailable",
      error: result.ok ? null : String(result.error || "The source could not be synced.")
    }
  };
  if (!result.ok) return { ...snapshot, sources };

  sources[sourceId].lastUpdated = attemptedAt;
  const existing = snapshot.updates.filter(notice => notice.sourceId === sourceId);
  const merged = new Map(dedupeNotices(existing, sourceId).map(notice => [noticeKey(notice, sourceId), notice]));
  for (const incoming of dedupeNotices(result.records || [], sourceId)) {
    const key = noticeKey(incoming, sourceId);
    const previous = merged.get(key);
    merged.set(key, {
      ...previous,
      ...incoming,
      id: key,
      sourceId,
      deadline: normalizeDeadline(incoming.deadline) || previous?.deadline || null,
      applyUrl: incoming.applyUrl || null,
      examNames: [...new Set(incoming.examNames || previous?.examNames || [])]
    });
  }
  const otherSources = snapshot.updates.filter(notice => notice.sourceId !== sourceId);
  return { ...snapshot, sources, updates: [...otherSources, ...merged.values()] };
}

function updatesForExam(snapshot, examName, now = new Date()) {
  const sourceId = sourceForExam(examName);
  if (!sourceId) {
    return {
      exam: examName,
      source: null,
      updates: [],
      message: "Automatic official recruitment sync is not configured for this exam."
    };
  }
  const source = snapshot.sources[sourceId] || createEmptySnapshot().sources[sourceId];
  const updates = snapshot.updates
    .filter(notice => notice.sourceId === sourceId && notice.examNames.includes(examName))
    .map(notice => ({ ...notice, applicationStatus: applicationStatus(notice.deadline, notice.applyUrl, now) }))
    .sort((a, b) => String(b.publishedAt || "").localeCompare(String(a.publishedAt || "")));
  return { exam: examName, source, updates };
}

module.exports = {
  EXAMS_BY_SOURCE,
  SOURCE_DETAILS,
  applicationStatus,
  createEmptySnapshot,
  matchExamNames,
  mergeSourceResult,
  normalizeDeadline,
  parseUpscFeed,
  sourceForExam,
  updatesForExam
};
