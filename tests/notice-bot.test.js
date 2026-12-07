"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  parseIbpsHome,
  parseIndianDate,
  parseMppscHome,
  parseNtaHome,
  parseSscNotices,
  parseUpscActiveExams
} = require("../server/notice-sources");
const { buildPublicFeed, createEmptySnapshot, mergeSourceResult, updatesForExam } = require("../server/recruitment");

test("Indian date formats used by official websites are read", () => {
  assert.equal(parseIndianDate("Last date 22 Dec 2026"), "2026-12-22");
  assert.equal(parseIndianDate("Registration From 01-Dec-2026"), "2026-12-01");
  assert.equal(parseIndianDate("Dated 26/11/2026"), "2026-11-26");
  assert.equal(parseIndianDate("30.11.2026"), "2026-11-30");
  assert.equal(parseIndianDate("no date"), null);
});

test("SSC notice board entries become official PDF links matched to the exam", () => {
  const records = parseSscNotices({
    statusCode: 200,
    data: [{
      id: "n1",
      headline: "Important Notice-Re-Exam of SI in DP and CAPFs Examination, 2026 (Paper-1)",
      createdAt: "2026-11-27T10:00:00.000Z",
      attachments: [{ fileName: "notice 1.pdf", path: "uploads\\masterData\\NoticeBoards\\notice 1.pdf" }]
    }]
  });
  assert.equal(records.length, 1);
  assert.equal(records[0].noticeUrl, "https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/notice%201.pdf");
  assert.deepEqual(records[0].examNames, ["SSC CPO"]);
  assert.throws(() => parseSscNotices({ statusCode: 203, data: null }));
});

test("UPSC active examinations keep the notice number and last date", () => {
  const html = `<table><tr><th>Name</th></tr>
    <tr><td><a href="/sites/default/files/Notif-CDS-I-27.pdf">Combined Defence Services Examination (I), 2027</a></td>
    <td>04/2027</td><td>12/04/2027</td><td>22/12/2026</td></tr></table>`;
  const [record] = parseUpscActiveExams(html);
  assert.equal(record.title, "Combined Defence Services Examination (I), 2027 (Notice 04/2027)");
  assert.equal(record.deadline, "2026-12-22");
  assert.equal(record.noticeUrl, "https://www.upsc.gov.in/sites/default/files/Notif-CDS-I-27.pdf");
  assert.deepEqual(record.examNames, ["CDS"]);
});

test("IBPS menu entries are skipped and registration dates become the publish date", () => {
  const html = `
    <a href="/index.php/home">HOME RECRUITMENT EXAMS</a>
    <a href="/index.php/clerical-cadre/">CRP CSA(Customer Service Associates)</a>
    <a href="/index.php/regional-rural-bank">CRP - RRBs CRP - CLERKS CRP - PSBs --> CRP - PO/MTs</a>
    <a href="https://ibpsreg.ibps.in/sidbimay26/">SIDBI Recruitment of Officers Registration From 21-Nov-2026</a>
    <a href="/index.php/rural-bank-xv/">Online Preliminary Exam Call Letter for CRP-RRBs-XV- Office Assistant (Multipurpose)</a>
    <a href="https://example.com/ad">Recruitment of officers on another website</a>`;
  const records = parseIbpsHome(html);
  assert.deepEqual(records.map(record => record.title), [
    "SIDBI Recruitment of Officers",
    "Online Preliminary Exam Call Letter for CRP-RRBs-XV- Office Assistant (Multipurpose)"
  ]);
  assert.equal(records[0].publishedAt, "2026-11-21T00:00:00.000+05:30");
  assert.deepEqual(records[1].examNames, ["IBPS RRB Office Assistant"]);
});

test("UGC NET and MPPSC notices link only to their official websites", () => {
  const nta = parseNtaHome(`<a href="/images/notice.pdf">Release of Admit Card for UGC - NET June 2025 - reg.</a>
    <a href="/images/x.pdf">Download</a>`);
  assert.equal(nta.length, 1);
  assert.equal(nta[0].noticeUrl, "https://ugcnet.nta.ac.in/images/notice.pdf");
  assert.deepEqual(nta[0].examNames, ["UGC NET · Paper 1"]);

  const mppsc = parseMppscHome(`<a href="/uploads/files/ssc27.pdf">Exam Plan and Syllabus - State Service Examination 2027, Dated 26/11/2026</a>`);
  assert.equal(mppsc[0].publishedAt, "2026-11-26T00:00:00.000+05:30");
  assert.deepEqual(mppsc[0].examNames, ["MPPSC State Service"]);
});

test("the public feed shows matching notices, the board's latest and the official website", () => {
  const snapshot = mergeSourceResult(createEmptySnapshot(), "ssc", {
    ok: true,
    records: [
      { id: "a", title: "SSC CGL notice", noticeUrl: "https://ssc.gov.in/a.pdf", publishedAt: "2026-12-02T00:00:00.000Z", examNames: ["SSC CGL"] },
      { id: "b", title: "Junior Engineer Examination notice", noticeUrl: "https://ssc.gov.in/b.pdf", publishedAt: "2026-12-03T00:00:00.000Z", examNames: [] }
    ]
  }, "2026-12-04T00:00:00.000Z");
  const cgl = updatesForExam(snapshot, "SSC CGL");
  assert.deepEqual(cgl.updates.map(notice => notice.id), ["ssc:a"]);
  assert.deepEqual(cgl.latest.map(notice => notice.id), ["ssc:b"]);
  assert.equal(cgl.officialSite.url, "https://ssc.gov.in/");

  const feed = buildPublicFeed(snapshot, new Date("2026-12-04T00:00:00.000Z"));
  assert.equal(feed.generatedAt, "2026-12-04T00:00:00.000Z");
  assert.equal(feed.exams["SSC CHSL"].latest.length, 2);
  assert.equal(feed.exams["RRB NTPC"].source, null);
  assert.equal(feed.exams["RRB NTPC"].officialSite.url, "https://www.rrbapply.gov.in/");
});

test("the landing ticker lists recent and still-open notices, not old undated ones", () => {
  const { headlines } = require("../server/recruitment");
  let snapshot = mergeSourceResult(createEmptySnapshot(), "nta", {
    ok: true,
    records: [{ id: "old", title: "Information Bulletin December 2023", noticeUrl: "https://ugcnet.nta.ac.in/old.pdf", examNames: [] }]
  }, "2026-12-01T00:00:00.000Z");
  snapshot = mergeSourceResult(snapshot, "nta", {
    ok: true,
    records: [
      { id: "old", title: "Information Bulletin December 2023", noticeUrl: "https://ugcnet.nta.ac.in/old.pdf", examNames: [] },
      { id: "new", title: "Opening of the online portal for UGC-NET December 2026", noticeUrl: "https://ugcnet.nta.ac.in/new.pdf", examNames: [] }
    ]
  }, "2026-12-06T00:00:00.000Z");
  snapshot = mergeSourceResult(snapshot, "upsc", {
    ok: true,
    records: [
      { id: "open", title: "Combined Defence Services Examination (I), 2027", noticeUrl: "https://upsc.gov.in/cds.pdf", deadline: "2026-12-22", examNames: ["CDS"] },
      { id: "stale", title: "Engineering Services (Preliminary) Examination, 2026", noticeUrl: "https://upsc.gov.in/ese.pdf", publishedAt: "2026-01-10T00:00:00.000Z", examNames: [] }
    ]
  }, "2026-12-06T00:00:00.000Z");
  const titles = headlines(snapshot, new Date("2026-12-07T00:00:00.000Z")).map(item => `${item.source}: ${item.title}`);
  assert.deepEqual(titles.sort(), [
    "UGC NET: Opening of the online portal for UGC-NET December 2026",
    "UPSC: Combined Defence Services Examination (I), 2027"
  ]);
});
