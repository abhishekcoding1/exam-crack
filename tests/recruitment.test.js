"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  applicationStatus,
  createEmptySnapshot,
  matchExamNames,
  mergeSourceResult,
  parseUpscFeed,
  updatesForExam
} = require("../server/recruitment");

test("exam matching assigns only the exact SSC track named by a notice", () => {
  assert.deepEqual(matchExamNames("ssc", "SSC CGL 2026 application notice"), ["SSC CGL"]);
  assert.deepEqual(matchExamNames("ssc", "Combined Higher Secondary Level Examination"), ["SSC CHSL"]);
  assert.deepEqual(matchExamNames("ssc", "SSC recruitment notice"), []);
  assert.deepEqual(matchExamNames("upsc", "Civil Services (Preliminary) Examination 2026"), ["UPSC Civil Services · CSAT"]);
  assert.deepEqual(matchExamNames("upsc", "Advertisement No. 14 - 2026"), []);
});

test("duplicate notice IDs collapse and a revised deadline replaces the old one", () => {
  const initial = createEmptySnapshot();
  const first = mergeSourceResult(initial, "ssc", {
    ok: true,
    records: [
      { id: "cgl-1", title: "SSC CGL notice", deadline: "2026-12-10", noticeUrl: "https://ssc.gov.in/notice.pdf", examNames: ["SSC CGL"] },
      { id: "duplicate-id", title: "SSC CGL notice", deadline: "2026-12-10", noticeUrl: "https://ssc.gov.in/notice.pdf", examNames: ["SSC CGL"] }
    ]
  }, "2026-12-01T10:00:00.000Z");
  const revised = mergeSourceResult(first, "ssc", {
    ok: true,
    records: [{ id: "cgl-1", title: "SSC CGL notice", deadline: "2026-12-18", noticeUrl: "https://ssc.gov.in/notice.pdf", examNames: ["SSC CGL"] }]
  }, "2026-12-02T10:00:00.000Z");
  assert.equal(revised.updates.length, 1);
  assert.equal(revised.updates[0].deadline, "2026-12-18");
});

test("deadline status closes after the deadline in India and never infers an open application", () => {
  const now = new Date("2026-12-02T00:00:00.000Z");
  assert.equal(applicationStatus("2026-12-01", "https://ssc.gov.in/apply", now), "closed");
  assert.equal(applicationStatus("2026-12-03", "https://ssc.gov.in/apply", now), "open");
  assert.equal(applicationStatus("2026-12-03", null, now), "unverified");
  assert.equal(applicationStatus(null, "https://ssc.gov.in/apply", now), "unverified");
});

test("a failed sync preserves the last successful data and timestamp", () => {
  const initial = mergeSourceResult(createEmptySnapshot(), "ssc", {
    ok: true,
    records: [{ id: "notice-1", title: "SSC CGL", deadline: "2026-12-10", noticeUrl: "https://ssc.gov.in/notice.pdf", examNames: ["SSC CGL"] }]
  }, "2026-12-01T10:00:00.000Z");
  const failed = mergeSourceResult(initial, "ssc", { ok: false, error: "source unavailable" }, "2026-12-02T10:00:00.000Z");
  const result = updatesForExam(failed, "SSC CGL", new Date("2026-12-01T10:00:00.000Z"));
  assert.equal(result.source.state, "unavailable");
  assert.equal(result.source.lastUpdated, "2026-12-01T10:00:00.000Z");
  assert.equal(result.source.lastAttemptAt, "2026-12-02T10:00:00.000Z");
  assert.equal(result.updates.length, 1);
});

test("UPSC RSS duplicates without official links are skipped and titles are not mis-matched", () => {
  const xml = `<?xml version="1.0"?><rss version="2.0"><channel>
    <item><title>Union Public Service Commission</title><link>https://www.upsc.gov.in/uploads/notice.pdf</link><guid>Advertisement No. 14 - 2026</guid><pubDate>Tue, 01 Dec 2026 10:00:00 +0000</pubDate></item>
    <item><description>Advertisement No. 14 - 2026</description></item>
  </channel></rss>`;
  const notices = parseUpscFeed(xml);
  assert.equal(notices.length, 1);
  assert.deepEqual(notices[0].examNames, []);
  assert.equal(notices[0].deadline, null);
  assert.equal(notices[0].applyUrl, null);
});

test("a matched UPSC notice retains its official link but never invents an apply link or deadline", () => {
  const xml = `<rss version="2.0"><channel>
    <item><title>UPSC Civil Services Examination</title><link>https://www.upsc.gov.in/uploads/cse-notice.pdf</link><guid>UPSC CSE Notice</guid></item>
  </channel></rss>`;
  const [notice] = parseUpscFeed(xml);
  const snapshot = mergeSourceResult(createEmptySnapshot(), "upsc", { ok: true, records: [notice] }, "2026-12-01T10:00:00.000Z");
  const result = updatesForExam(snapshot, "UPSC Civil Services · CSAT", new Date("2026-12-01T10:00:00.000Z"));
  assert.equal(result.updates.length, 1);
  assert.equal(result.updates[0].noticeUrl, "https://www.upsc.gov.in/uploads/cse-notice.pdf");
  assert.equal(result.updates[0].deadline, null);
  assert.equal(result.updates[0].applyUrl, null);
  assert.equal(result.updates[0].applicationStatus, "unverified");
});
