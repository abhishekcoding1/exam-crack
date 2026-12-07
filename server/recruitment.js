"use strict";

// Official sources the notice bot reads (see server/notice-sources.js for how each one is fetched).
const SOURCE_DETAILS = {
  ssc: {
    name: "Staff Selection Commission",
    short: "SSC",
    site: "https://ssc.gov.in/",
    note: "Read from the official SSC notice board."
  },
  upsc: {
    name: "Union Public Service Commission",
    short: "UPSC",
    site: "https://www.upsc.gov.in/active-examinations/",
    note: "Read from UPSC Active Examinations and the official advertisements feed."
  },
  ibps: {
    name: "Institute of Banking Personnel Selection",
    short: "IBPS",
    site: "https://www.ibps.in/",
    note: "Read from the latest notices on the official IBPS website."
  },
  nta: {
    name: "National Testing Agency · UGC NET",
    short: "UGC NET",
    site: "https://ugcnet.nta.ac.in/",
    note: "Read from the official UGC NET website."
  },
  mppsc: {
    name: "Madhya Pradesh Public Service Commission",
    short: "MPPSC",
    site: "https://mppsc.mp.gov.in/",
    note: "Read from the official MPPSC website."
  }
};

const EXAMS_BY_SOURCE = {
  ssc: ["SSC CGL", "SSC CHSL", "SSC MTS", "SSC GD", "SSC CPO", "SSC Selection Post", "Delhi Police Constable"],
  upsc: ["UPSC Civil Services · CSAT", "NDA · GAT Practice", "CDS", "CAPF AC"],
  ibps: ["IBPS PO", "IBPS Clerk / CSA", "IBPS RRB Officer Scale I", "IBPS RRB Office Assistant", "SBI PO", "SBI Clerk"],
  nta: ["UGC NET · Paper 1"],
  mppsc: ["MPPSC State Service"]
};

const EXAM_PATTERNS = {
  ssc: [
    ["SSC CGL", /\b(?:ssc\s+cgl|combined\s+graduate\s+level)\b/i],
    ["SSC CHSL", /\b(?:ssc\s+chsl|combined\s+higher\s+secondary(?:\s+level)?)\b/i],
    ["SSC MTS", /\b(?:ssc\s+)?mts\b|\bmulti[-\s]tasking\b/i],
    ["SSC GD", /\b(?:ssc\s+gd|constable\s*\(?\s*gd\b|general\s+duty\s+constable)/i],
    ["SSC CPO", /\bssc\s+cpo\b|\b(?:sub[-\s]inspectors?|si)\s+in\s+(?:delhi\s+police|dp|capfs)\b/i],
    ["SSC Selection Post", /\b(?:ssc\s+)?selection\s+post\b/i],
    ["Delhi Police Constable", /\bconstable\b.{0,40}\bdelhi\s+police\b|\bdelhi\s+police\b.{0,40}\bconstable\b/i]
  ],
  upsc: [
    ["UPSC Civil Services · CSAT", /\bupsc\s+cse\b|\b(?:upsc\s+)?civil\s+services(?:\s*(?:\(\s*(?:preliminary|prelims?|mains?)\s*\)|(?:\s+(?:preliminary|prelims?|mains?))))?\s*,?\s+(?:examination|exam)\b/i],
    ["NDA · GAT Practice", /\bnational\s+defence\s+academy\b|\bnda\b/i],
    ["CDS", /\bcombined\s+defence\s+services\b|\bcds\b/i],
    ["CAPF AC", /\bcentral\s+armed\s+police\s+forces\b|\bcapfs?\s*\(\s*acs?\s*\)/i]
  ],
  ibps: [
    ["IBPS PO", /\bcrp[\s-]*po\b|\bibps\b.{0,40}\b(?:po|probationary\s+officers?)\b/i],
    ["IBPS Clerk / CSA", /\bcrp[\s-]*(?:clerks?|csa)\b|\bcustomer\s+service\s+associates?\b|\bibps\b.{0,30}\bclerks?\b/i],
    ["IBPS RRB Officer Scale I", /\brrbs?\b.{0,60}\bofficers?[\s–-]*(?:scale)?[\s–-]*(?:i|1)\b(?![iv])/i],
    ["IBPS RRB Office Assistant", /\brrbs?\b.{0,60}\boffice\s+assistants?\b/i],
    ["SBI PO", /\bsbi\b.{0,40}\b(?:po|probationary\s+officers?)\b/i],
    ["SBI Clerk", /\bsbi\b.{0,40}\b(?:junior\s+associates?|clerks?)\b/i]
  ],
  nta: [
    ["UGC NET · Paper 1", /\bugc\s*[–—-]?\s*net\b/i]
  ],
  mppsc: [
    ["MPPSC State Service", /\bstate\s+service\s+(?:\(?(?:preliminary|prelims|main|mains)\)?\s+)?exam(?:ination)?\b/i]
  ]
};

// Official websites shown for every exam, so learners can always reach the source.
// Only addresses that were checked to open are listed.
const OFFICIAL_SITES = {
  ...Object.fromEntries(EXAMS_BY_SOURCE.ssc.map(name => [name, { name: "Staff Selection Commission", url: "https://ssc.gov.in/" }])),
  ...Object.fromEntries(["RRB NTPC", "RRB Group D", "RRB ALP", "RRB Technician", "RRB JE"].map(name => [name, { name: "Railway Recruitment Boards", url: "https://www.rrbapply.gov.in/" }])),
  "RPF Constable": { name: "Railway Protection Force", url: "https://rpf.indianrailways.gov.in/RPF/" },
  "RPF SI": { name: "Railway Protection Force", url: "https://rpf.indianrailways.gov.in/RPF/" },
  ...Object.fromEntries(["IBPS PO", "IBPS Clerk / CSA", "IBPS RRB Officer Scale I", "IBPS RRB Office Assistant"].map(name => [name, { name: "IBPS", url: "https://www.ibps.in/" }])),
  "SBI PO": { name: "SBI Careers", url: "https://sbi.bank.in/web/careers/current-openings" },
  "SBI Clerk": { name: "SBI Careers", url: "https://sbi.bank.in/web/careers/current-openings" },
  "RBI Assistant": { name: "RBI Opportunities", url: "https://opportunities.rbi.org.in/Scripts/Vacancies.aspx" },
  "RBI Grade B": { name: "RBI Opportunities", url: "https://opportunities.rbi.org.in/Scripts/Vacancies.aspx" },
  "NABARD Grade A": { name: "NABARD", url: "https://www.nabard.org/" },
  ...Object.fromEntries(EXAMS_BY_SOURCE.upsc.map(name => [name, { name: "UPSC", url: "https://www.upsc.gov.in/active-examinations/" }])),
  "UPPSC PCS · Aptitude": { name: "UPPSC", url: "https://uppsc.up.nic.in/" },
  "BPSC CCE · General Studies": { name: "BPSC", url: "https://bpsc.bihar.gov.in/" },
  "MPPSC State Service": { name: "MPPSC", url: "https://mppsc.mp.gov.in/" },
  "RPSC RAS": { name: "RPSC", url: "https://rpsc.rajasthan.gov.in/" },
  "MPSC State Services": { name: "MPSC", url: "https://mpsc.gov.in/" },
  "TNPSC Group I": { name: "TNPSC", url: "https://www.tnpsc.gov.in/" },
  "Kerala PSC": { name: "Kerala PSC", url: "https://www.keralapsc.gov.in/" },
  "AFCAT": { name: "AFCAT", url: "https://afcat.edcil.co.in/" },
  "Army Agniveer": { name: "Join Indian Army", url: "https://joinindianarmy.nic.in/" },
  "UP Police Constable": { name: "UP Police Recruitment Board", url: "https://uppbpb.gov.in/" },
  "Bihar Police Constable": { name: "CSBC Bihar", url: "https://csbc.bihar.gov.in/" },
  "Punjab Police Constable": { name: "Punjab Police", url: "https://www.punjabpolice.gov.in/" },
  "CTET": { name: "CTET", url: "https://ctet.nic.in/" },
  "REET": { name: "Rajasthan Board", url: "https://rajeduboard.rajasthan.gov.in/" },
  "KVS PRT": { name: "Kendriya Vidyalaya Sangathan", url: "https://kvs.gov.in/" },
  "DSSSB Teaching": { name: "DSSSB", url: "https://dsssb.delhi.gov.in/" },
  "UGC NET · Paper 1": { name: "UGC NET (NTA)", url: "https://ugcnet.nta.ac.in/" }
};

// How many notices each source keeps; older ones drop off.
const MAX_NOTICES_PER_SOURCE = 60;
const LATEST_FROM_SOURCE = 5;
const MATCHING_PER_EXAM = 8;
const HEADLINE_DAYS = 45;
const MAX_HEADLINES = 14;
const HEADLINES_PER_SOURCE = 4;

function createEmptySnapshot() {
  const sources = {};
  for (const [id, details] of Object.entries(SOURCE_DETAILS)) {
    sources[id] = {
      name: details.name,
      site: details.site,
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
    const within = domain => host === domain || host.endsWith(`.${domain}`);
    const allowed = {
      ssc: within("ssc.gov.in"),
      upsc: within("upsc.gov.in") || within("upsconline.nic.in") || within("upsconline.gov.in"),
      ibps: within("ibps.in"),
      nta: within("nta.ac.in") || within("nta.nic.in"),
      mppsc: within("mppsc.mp.gov.in") || within("mppsc.mponline.gov.in")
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
  const details = SOURCE_DETAILS[sourceId] || {};
  const sources = {
    ...snapshot.sources,
    [sourceId]: {
      ...source,
      // Names and notes come from the current code, so older caches pick up wording changes.
      name: details.name || source.name,
      site: details.site || source.site,
      note: details.note || source.note,
      lastAttemptAt: attemptedAt,
      state: result.ok ? "ok" : "unavailable",
      error: result.ok ? null : String(result.error || "The source could not be synced.")
    }
  };
  if (!result.ok) return { ...snapshot, sources };

  sources[sourceId].lastUpdated = attemptedAt;
  sources[sourceId].firstSyncedAt = source.firstSyncedAt || attemptedAt;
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
      // Pages without dates are ordered by when the bot first saw each notice.
      firstSeenAt: previous?.firstSeenAt || attemptedAt,
      examNames: [...new Set(incoming.examNames || previous?.examNames || [])]
    });
  }
  const kept = [...merged.values()].sort(newestFirst).slice(0, MAX_NOTICES_PER_SOURCE);
  const otherSources = snapshot.updates.filter(notice => notice.sourceId !== sourceId);
  return { ...snapshot, sources, updates: [...otherSources, ...kept] };
}

function noticeTime(notice) {
  return String(notice.publishedAt || notice.firstSeenAt || "");
}

function newestFirst(a, b) {
  return noticeTime(b).localeCompare(noticeTime(a));
}

function updatesForExam(snapshot, examName, now = new Date()) {
  const sourceId = sourceForExam(examName);
  const officialSite = OFFICIAL_SITES[examName] || null;
  if (!sourceId) {
    return {
      exam: examName,
      source: null,
      updates: [],
      latest: [],
      officialSite,
      message: "Automatic official recruitment sync is not configured for this exam."
    };
  }
  const source = snapshot.sources[sourceId] || createEmptySnapshot().sources[sourceId];
  const withStatus = notice => ({ ...notice, applicationStatus: applicationStatus(notice.deadline, notice.applyUrl, now) });
  const fromSource = snapshot.updates.filter(notice => notice.sourceId === sourceId).sort(newestFirst);
  const updates = fromSource.filter(notice => notice.examNames.includes(examName)).slice(0, MATCHING_PER_EXAM).map(withStatus);
  // The board's newest notices that did not name this exam, for learners who want everything from the board.
  const latest = fromSource.filter(notice => !notice.examNames.includes(examName)).slice(0, LATEST_FROM_SOURCE).map(withStatus);
  return { exam: examName, source, updates, latest, officialSite };
}

// Newest notices across all boards for the landing-page ticker: applications still open,
// notices published in the last 45 days, or undated notices that appeared after the first read.
function headlines(snapshot, now = new Date()) {
  const today = indiaToday(now);
  const since = now.getTime() - HEADLINE_DAYS * 24 * 60 * 60 * 1000;
  const time = value => Date.parse(value || "") || 0;
  const isRecent = notice => {
    if (notice.deadline && notice.deadline >= today) return true;
    if (notice.publishedAt) return time(notice.publishedAt) >= since;
    const firstSynced = snapshot.sources[notice.sourceId]?.firstSyncedAt;
    return Boolean(firstSynced) && time(notice.firstSeenAt) > time(firstSynced) && time(notice.firstSeenAt) >= since;
  };
  const perSource = {};
  return snapshot.updates
    .filter(notice => SOURCE_DETAILS[notice.sourceId] && notice.noticeUrl && isRecent(notice))
    .sort((a, b) => time(b.publishedAt || b.firstSeenAt) - time(a.publishedAt || a.firstSeenAt))
    .filter(notice => (perSource[notice.sourceId] = (perSource[notice.sourceId] || 0) + 1) <= HEADLINES_PER_SOURCE)
    .slice(0, MAX_HEADLINES)
    .map(notice => ({
      source: SOURCE_DETAILS[notice.sourceId].short,
      title: notice.title,
      noticeUrl: notice.noticeUrl,
      publishedAt: notice.publishedAt || null,
      deadline: notice.deadline || null
    }));
}

// The feed the site reads: one entry per exam plus the ticker headlines. The server sends it
// from /api/recruitment-feed; on GitHub Pages it comes from the notice-feed branch.
function buildPublicFeed(snapshot, now = new Date()) {
  const examNames = [...new Set([...Object.values(EXAMS_BY_SOURCE).flat(), ...Object.keys(OFFICIAL_SITES)])];
  return {
    version: 1,
    generatedAt: now.toISOString(),
    latest: headlines(snapshot, now),
    exams: Object.fromEntries(examNames.map(name => [name, updatesForExam(snapshot, name, now)]))
  };
}

module.exports = {
  EXAMS_BY_SOURCE,
  OFFICIAL_SITES,
  SOURCE_DETAILS,
  applicationStatus,
  buildPublicFeed,
  headlines,
  createEmptySnapshot,
  dedupeNotices,
  decodeXml,
  matchExamNames,
  mergeSourceResult,
  normalizeDeadline,
  officialUrl,
  parseUpscFeed,
  sourceForExam,
  updatesForExam
};
