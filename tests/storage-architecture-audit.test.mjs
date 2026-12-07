import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const audit = read('../docs/STORAGE_ARCHITECTURE_AUDIT.md');
const storage = read('../assets/js/data/storage.js');
const migration = read('../assets/js/data/migration.js');
const userData = read('../assets/js/data/user-data.js');
const app = read('../assets/js/app.js');

test('audit: storage architecture document records backend comparison and unresolved decision', () => {
  for (const term of ['localStorage', 'IndexedDB', 'Hybrid', 'No product code', 'remains open']) {
    assert.ok(audit.toLowerCase().includes(term.toLowerCase()), `missing audit term: ${term}`);
  }
  assert.match(audit, /No storage backend is selected/);
});

test('audit: document identifies cross-tab stale-write and coordination mechanisms', () => {
  for (const term of ['stale', 'storage event', 'BroadcastChannel', 'Web Locks', 'lost updates']) {
    assert.ok(audit.toLowerCase().includes(term.toLowerCase()), `missing cross-tab topic: ${term}`);
  }
});

test('audit: current StorageService is a localStorage wrapper, not a transaction API', () => {
  assert.match(storage, /this\.storage\.setItem/);
  assert.match(storage, /restoreSnapshot/);
  assert.doesNotMatch(storage, /indexedDB|transaction\(/i);
});

test('audit: migration still performs separate localStorage writes and payload reader does not check schema marker', () => {
  assert.match(migration, /setItem\(backupKey/);
  assert.match(migration, /setItem\(STORAGE_KEYS\.userData/);
  assert.match(migration, /setItem\(STORAGE_KEYS\.schema/);
  assert.match(userData, /getItem\('eve_player_v5_user_data'\)/);
  assert.doesNotMatch(userData, /schema_version/);
});

test('audit: current app source has no explicit cross-tab coordination API', () => {
  assert.doesNotMatch(app, /BroadcastChannel|navigator\.locks|addEventListener\(["']storage["']/);
});
