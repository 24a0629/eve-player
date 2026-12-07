import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
const v5App = read("assets/js/app.js");
const v5Html = read("index.html");
const v5Collection = read("assets/js/library/collection-store.js");
const v426Contract = JSON.parse(read("tests/fixtures/v426-backup-contract.json"));
const audit = read("docs/BACKUP_RESTORE_AUDIT.md");

test("v5 UI backup controls are explicitly collection-only", () => {
  assert.match(v5Html, /id="export-collections"/);
  assert.match(v5Html, /id="import-collections"/);
  assert.doesNotMatch(v5Html, /id="backup-export"/);
  assert.match(v5App, /collections\.exportData\(\)/);
  assert.match(v5App, /collections\.importData\(await file\.text\(\)\)/);
  assert.match(v5Collection, /exportData\(\)\s*\{\s*return JSON\.stringify\(this\.data/);
});

test("v5 collection import replaces the collection payload and has bounded record counts", () => {
  assert.match(v5Collection, /parsed\.version !== 1/);
  assert.match(v5Collection, /parsed\.playlists\.length > 500/);
  assert.match(v5Collection, /parsed\.favorites\.length > 50000/);
  assert.match(v5Collection, /const previous = this\.data; this\.data = next/);
  assert.match(v5Collection, /this\.data = previous; throw error/);
});

test("v5 file import has no pre-read file-size guard in the current handler", () => {
  const start = v5App.indexOf('$("#import-collections")');
  const handler = start >= 0 ? v5App.slice(start, v5App.indexOf("\n", start) < 0 ? undefined : v5App.indexOf("\n", start)) : "";
  assert.match(handler, /file\.text\(\)/);
  assert.doesNotMatch(handler, /file\.size/);
});

test("v4.26 full backup exports the documented 17 legacy data fields", () => {
  assert.equal(v426Contract.exportFields.length, 17);
  assert.deepEqual(v426Contract.exportFields, ["tracks", "history", "theme", "favorites", "playlists", "folders", "playlistSortMode", "queue", "savedQueues", "settings", "playback", "notes", "statistics", "dailyPick", "radio", "smartRules", "ambient"]);
  assert.equal(v426Contract.importMaxBytes, 2 * 1024 * 1024);
  assert.match(v426Contract.sourceSha256, /^[a-f0-9]{64}$/);
});

test("v4.26 restore writes mapped keys sequentially without a pre-restore snapshot", () => {
  assert.equal(v426Contract.restoreStrategy, "sequential-localStorage-writes");
  assert.equal(v426Contract.preRestoreSnapshot, false);
  assert.equal(v426Contract.multiKeyAtomicRollback, false);
  assert.match(audit, /partially restored profile/);
});

test("audit specifies versioning, preview, safety snapshot, commit, verification and recovery", () => {
  for (const phrase of ["formatVersion", "Preview", "Safety snapshot", "Commit", "Verify", "Recover", "SHA-256", "Phase 0 remains open"]) {
    assert.ok(audit.toLowerCase().includes(phrase.toLowerCase()), `missing requirement: ${phrase}`);
  }
});
