import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectLegacyData, buildV5DataCandidate, applyMigration } from '../assets/js/data/migration.js';
import { readMigratedUserData } from '../assets/js/data/user-data.js';
import { LEGACY_KEYS } from '../assets/js/data/legacy-map.js';
import { STORAGE_KEYS } from '../assets/js/data/storage.js';

const BACKUP_KEY = 'eve_player_v5_migration_backup';
class FaultStorage {
  constructor(seed = {}) {
    this.map = new Map(Object.entries(seed));
    this.failSet = new Set();
    this.failGet = new Set();
    this.failRemove = new Set();
  }
  getItem(key) {
    if (this.failGet.has(key)) throw new Error(`read denied: ${key}`);
    return this.map.has(key) ? this.map.get(key) : null;
  }
  setItem(key, value) {
    if (this.failSet.has(key)) throw new Error(`quota: ${key}`);
    this.map.set(key, String(value));
  }
  removeItem(key) {
    if (this.failRemove.has(key)) throw new Error(`remove denied: ${key}`);
    this.map.delete(key);
  }
}
function seeded() {
  return new FaultStorage({
    [LEGACY_KEYS.tracks]: JSON.stringify([{ id: 'abcdefghijk', title: 'Eve' }]),
    [LEGACY_KEYS.favorites]: JSON.stringify(['abcdefghijk']),
    [LEGACY_KEYS.theme]: 'midnight'
  });
}
function candidateFor(storage) {
  return buildV5DataCandidate(inspectLegacyData(storage));
}

 test('audit: legacy inspection reports read failures without mutating any source key', () => {
  const storage = seeded();
  const before = storage.getItem(LEGACY_KEYS.tracks);
  storage.failGet.add(LEGACY_KEYS.history);
  const result = inspectLegacyData(storage);
  assert.ok(result.problems.some(item => item.key === LEGACY_KEYS.history && item.reason === 'storage-read-failed'));
  assert.equal(storage.getItem(LEGACY_KEYS.tracks), before);
});

test('audit: apply preflight read failure aborts before creating migration keys', () => {
  const storage = seeded();
  const candidate = candidateFor(storage);
  storage.failGet.add(STORAGE_KEYS.userData);
  assert.throws(() => applyMigration(candidate, { storage }), /read denied/);
  assert.equal(storage.getItem(LEGACY_KEYS.tracks) !== null, true);
  assert.equal(storage.map.has(BACKUP_KEY), false);
  assert.equal(storage.map.has(STORAGE_KEYS.userData), false);
  assert.equal(storage.map.has(STORAGE_KEYS.schema), false);
});

test('audit: quota failure while writing backup leaves legacy data and v5 data untouched', () => {
  const storage = seeded();
  const before = storage.getItem(LEGACY_KEYS.tracks);
  storage.failSet.add(BACKUP_KEY);
  assert.throws(() => applyMigration(candidateFor(storage), { storage }), /ロールバック/);
  assert.equal(storage.getItem(LEGACY_KEYS.tracks), before);
  assert.equal(storage.map.has(STORAGE_KEYS.userData), false);
  assert.equal(storage.map.has(STORAGE_KEYS.schema), false);
  assert.equal(storage.map.has(BACKUP_KEY), false);
});

test('audit: failed user-data write restores a pre-existing backup value when rollback succeeds', () => {
  const storage = seeded();
  storage.setItem(BACKUP_KEY, 'previous-recovery-copy');
  storage.failSet.add(STORAGE_KEYS.userData);
  assert.throws(() => applyMigration(candidateFor(storage), { storage }), /ロールバック/);
  assert.equal(storage.getItem(BACKUP_KEY), 'previous-recovery-copy');
  assert.equal(storage.map.has(STORAGE_KEYS.userData), false);
  assert.equal(storage.map.has(STORAGE_KEYS.schema), false);
});

test('audit: rollback restoration failure can leave partial v5 data while error still claims rollback', () => {
  const storage = seeded();
  storage.failSet.add(STORAGE_KEYS.schema);
  storage.failRemove.add(STORAGE_KEYS.userData);
  assert.throws(() => applyMigration(candidateFor(storage), { storage }), /ロールバック/);
  assert.notEqual(storage.getItem(STORAGE_KEYS.userData), null);
  assert.equal(storage.getItem(STORAGE_KEYS.schema), null);
  assert.equal(storage.getItem(BACKUP_KEY), null);
  assert.notEqual(storage.getItem(LEGACY_KEYS.tracks), null);
});

test('audit: interrupted state with user_data but no schema is readable by app and blocks retry', () => {
  const storage = seeded();
  const partial = { tracks: [{ id: 'abcdefghijk', title: 'Eve' }] };
  storage.setItem(BACKUP_KEY, JSON.stringify({ source: 'v4.26', legacySnapshot: {} }));
  storage.setItem(STORAGE_KEYS.userData, JSON.stringify(partial));
  assert.equal(storage.getItem(STORAGE_KEYS.schema), null);
  assert.deepEqual(readMigratedUserData(storage), partial);
  assert.throws(() => applyMigration(candidateFor(storage), { storage }), /既に存在/);
});

test('audit: successful migration overwrites an existing migration backup when no v5 marker exists', () => {
  const storage = seeded();
  storage.setItem(BACKUP_KEY, 'older-backup-that-may-be-needed');
  applyMigration(candidateFor(storage), { storage });
  assert.notEqual(storage.getItem(BACKUP_KEY), 'older-backup-that-may-be-needed');
  assert.equal(JSON.parse(storage.getItem(BACKUP_KEY)).source, 'v4.26');
});

test('audit: stale candidate is accepted after legacy source changes between inspection and commit', () => {
  const storage = seeded();
  const candidate = candidateFor(storage);
  const changedSource = JSON.stringify([{ id: 'zyxwvutsrqp', title: 'Changed after preview' }]);
  storage.setItem(LEGACY_KEYS.tracks, changedSource);
  applyMigration(candidate, { storage });
  assert.equal(JSON.parse(storage.getItem(STORAGE_KEYS.userData)).tracks[0].id, 'abcdefghijk');
  assert.equal(JSON.parse(storage.getItem(BACKUP_KEY)).legacySnapshot[LEGACY_KEYS.tracks], changedSource);
  assert.equal(storage.getItem(LEGACY_KEYS.tracks), changedSource);
});

test('Foundation 39 audit document records the tested failure and recovery boundaries', async () => {
  const { readFileSync } = await import('node:fs');
  const { fileURLToPath } = await import('node:url');
  const { dirname, resolve } = await import('node:path');
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const report = readFileSync(resolve(root, 'docs/MIGRATION_FAILURE_RECOVERY_AUDIT.md'), 'utf8');
  for (const phrase of ['rollback restoration failure', 'stale candidate', 'pre-existing backup', 'schema marker', 'QuotaExceededError']) {
    assert.ok(report.includes(phrase), `missing report topic: ${phrase}`);
  }
});
