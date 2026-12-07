"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizePermissions, normalizeSettings } = require("../server/admin-system");
const { hashPassword, normalizeActivity, verifyPassword } = require("../server/learner-system");
const { sendCsv } = require("../server/http-utils");

test("partner permissions drop unknown values and imply view access for managers", () => {
  assert.deepEqual(normalizePermissions(["view_dashboard", "root", "view_dashboard"]), ["view_dashboard"]);
  assert.deepEqual(normalizePermissions(["manage_learners"]).sort(), ["manage_learners", "view_learners"]);
  assert.deepEqual(normalizePermissions("view_dashboard"), []);
});

test("public settings default every mode to on and cap the announcement", () => {
  const settings = normalizeSettings({ announcement: "x".repeat(300), modes: { mock: false } });
  assert.equal(settings.announcement.length, 240);
  assert.deepEqual(settings.modes, { practice: true, mock: false, interview: true });
  assert.equal(settings.maintenanceMode, false);
});

test("public settings keep only complete testimonials with local photo paths and cap the list", () => {
  const entries = Array.from({ length: 7 }, (_, index) => ({
    name: ` Learner ${index + 1} `,
    exam: " SSC CGL ",
    quote: " Approved feedback ",
    image: `/assets/testimonials/learner-${index + 1}.jpg`
  }));
  const settings = normalizeSettings({
    testimonials: [
      ...entries,
      { ...entries[0], image: "/assets/testimonials/../private.jpg" },
      { ...entries[0], quote: " " }
    ]
  });
  assert.equal(settings.testimonials.length, 6);
  assert.deepEqual(settings.testimonials[0], {
    name: "Learner 1",
    exam: "SSC CGL",
    quote: "Approved feedback",
    image: "/assets/testimonials/learner-1.jpg"
  });
});

test("learner passwords are salted scrypt hashes that verify only the right password", async () => {
  const hash = await hashPassword("correct horse");
  assert.match(hash, /^scrypt\$/);
  assert.notEqual(hash, await hashPassword("correct horse"));
  assert.equal(await verifyPassword("correct horse", hash), true);
  assert.equal(await verifyPassword("wrong horse", hash), false);
});

test("activity sync accepts valid records and rejects impossible scores", () => {
  const practice = normalizeActivity({ clientId: "abc-12345", type: "practice", exam: "SSC CGL", topic: "math", correct: true, recordedAt: "2026-12-01T10:00:00Z" });
  assert.equal(practice.correct, true);
  assert.equal(practice.recordedAt.toISOString(), "2026-12-01T10:00:00.000Z");
  assert.equal(normalizeActivity({ clientId: "abc-12345", type: "mock", exam: "SSC CGL", hits: 11, total: 10 }), null);
  assert.equal(normalizeActivity({ clientId: "short", type: "practice", exam: "SSC", topic: "math", correct: true }), null);
  const future = normalizeActivity({ clientId: "abc-12345", type: "mock", exam: "SSC CGL", hits: 5, total: 10, recordedAt: "2099-01-01" });
  assert.ok(future.recordedAt.getTime() <= Date.now());
});

test("CSV exports neutralise spreadsheet formulas and quote commas", () => {
  let body = "";
  const response = { writeHead() {}, end(value) { body = value; } };
  sendCsv(response, "x.csv", [["Name", "Email"], ["=HYPERLINK(\"evil\")", "a,b@test.local"]]);
  assert.ok(body.includes("\"'=HYPERLINK(\"\"evil\"\")\""));
  assert.ok(body.includes("\"a,b@test.local\""));
});

test("$n placeholders become ? in order, including repeated numbers", () => {
  const { toMysqlPlaceholders } = require("../server/db");
  const [sql, params] = toMysqlPlaceholders("WHERE a = $1 OR b = $1 LIMIT $2", ["x", 5]);
  assert.equal(sql, "WHERE a = ? OR b = ? LIMIT ?");
  assert.deepEqual(params, ["x", "x", 5]);
  assert.deepEqual(toMysqlPlaceholders("VALUES ?", [[1]]), ["VALUES ?", [[1]]]);
});
