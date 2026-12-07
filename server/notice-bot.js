"use strict";

// Runs the notice bot: reads every official source, merges the results into the saved snapshot
// (a failed source keeps its last good notices) and can publish the static feed for GitHub Pages.
//
//   node server/notice-bot.js                                  uses data/recruitment-cache.json
//   node server/notice-bot.js --cache <file> --feed <file>     also writes the public feed
const fs = require("node:fs/promises");
const path = require("node:path");
const { SOURCE_DETAILS, buildPublicFeed, createEmptySnapshot, mergeSourceResult } = require("./recruitment");
const { syncSource } = require("./notice-sources");

const ROOT = path.resolve(__dirname, "..");
const DEFAULT_CACHE = path.join(ROOT, "data", "recruitment-cache.json");

async function loadSnapshot(file) {
  let parsed;
  try {
    parsed = JSON.parse(await fs.readFile(file, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return createEmptySnapshot();
    throw error;
  }
  if (parsed.version !== 1 || !parsed.sources || !Array.isArray(parsed.updates)) {
    throw new Error("Recruitment cache has an unsupported format.");
  }
  // Keep only sources the bot still reads; add any new ones.
  const empty = createEmptySnapshot();
  const sources = Object.fromEntries(Object.keys(SOURCE_DETAILS).map(id => [id, parsed.sources[id] || empty.sources[id]]));
  return { version: 1, sources, updates: parsed.updates.filter(notice => SOURCE_DETAILS[notice.sourceId]) };
}

async function writeJson(file, value) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temporary = `${file}.${process.pid}.tmp`;
  await fs.writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  await fs.rename(temporary, file);
}

async function runNoticeBot(snapshot, log = console.log) {
  const attemptAt = new Date().toISOString();
  const results = await Promise.all(Object.keys(SOURCE_DETAILS).map(async id => [id, await syncSource(id)]));
  let updated = snapshot;
  for (const [id, result] of results) {
    updated = mergeSourceResult(updated, id, result, attemptAt);
    log(`[notice-bot] ${SOURCE_DETAILS[id].name}: ${result.ok ? `read ${result.records.length} notice(s)` : `not reached - ${result.error}`}`);
  }
  return updated;
}

function argument(name) {
  const index = process.argv.indexOf(name);
  return index > -1 ? process.argv[index + 1] : null;
}

if (require.main === module) {
  (async () => {
    const cacheFile = path.resolve(ROOT, argument("--cache") || DEFAULT_CACHE);
    const feedFile = argument("--feed") ? path.resolve(ROOT, argument("--feed")) : null;
    const snapshot = await runNoticeBot(await loadSnapshot(cacheFile));
    await writeJson(cacheFile, snapshot);
    if (feedFile) await writeJson(feedFile, buildPublicFeed(snapshot));
    const reached = Object.values(snapshot.sources).filter(source => source.state === "ok").length;
    console.log(`[notice-bot] ${reached}/${Object.keys(snapshot.sources).length} sources reached, ${snapshot.updates.length} notices saved.`);
  })().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = { loadSnapshot, runNoticeBot, writeJson };
