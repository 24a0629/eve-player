import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectLegacyData, buildV5DataCandidate } from '../assets/js/data/migration.js';
import { LEGACY_KEYS } from '../assets/js/data/legacy-map.js';
import { PreferencesStore } from '../assets/js/data/preferences-store.js';
import { SavedQueueStore } from '../assets/js/library/saved-queue-store.js';

class MemoryStorage {
  constructor(seed = {}) { this.map = new Map(Object.entries(seed)); }
  getItem(key) { return this.map.has(key) ? this.map.get(key) : null; }
  setItem(key, value) { this.map.set(key, String(value)); }
  removeItem(key) { this.map.delete(key); }
}

test('audit: real v4.26 settings field names are preserved but not applied by current preferences importer', () => {
  const storage = new MemoryStorage();
  const legacy = {
    settings: {
      autoNextEnabled: true,
      repeatMode: 'infinite',
      shuffleEnabled: true,
      volumeLevel: 37,
      playbackSpeed: 1.25,
      fadeTransitionEnabled: true,
      fadeDurationSeconds: 5
    },
    playback: { id: 'abcdefghijk', title: 'Eve', platform: 'youtube', savedAt: '2026-12-07T00:00:00.000Z' }
  };
  const store = new PreferencesStore({ storage });
  const result = store.importLegacy(legacy);
  assert.equal(result.preferences.playback.volume, 80);
  assert.equal(result.preferences.playback.repeatMode, 'off');
  assert.equal(result.preferences.playback.shuffleEnabled, false);
  assert.equal(result.preferences.legacySettings.volumeLevel, 37);
  assert.equal(result.preferences.legacySettings.playbackSpeed, 1.25);
  assert.equal(result.preferences.legacySettings.fadeTransitionEnabled, true);
});

test('audit: serialized null in nullable v4.26 stores is rejected by current legacy scanner', () => {
  const storage = new MemoryStorage({
    [LEGACY_KEYS.tracks]: 'null',
    [LEGACY_KEYS.playback]: 'null',
    [LEGACY_KEYS.dailyPick]: 'null',
    [LEGACY_KEYS.ambient]: 'null'
  });
  const inspected = inspectLegacyData(storage);
  assert.ok(inspected.problems.some(item => item.key === LEGACY_KEYS.tracks && item.reason === 'tracks-not-array'));
  assert.ok(inspected.problems.some(item => item.key === LEGACY_KEYS.playback && item.reason === 'expected-object'));
  assert.ok(inspected.problems.some(item => item.key === LEGACY_KEYS.dailyPick && item.reason === 'expected-object'));
  assert.ok(inspected.problems.some(item => item.key === LEGACY_KEYS.ambient && item.reason === 'expected-object'));
  assert.throws(() => buildV5DataCandidate(inspected), /検証エラー/);
});

test('audit: v4.26 playback settings live in settings, while playback stores last-track metadata', () => {
  const storage = new MemoryStorage({
    [LEGACY_KEYS.settings]: JSON.stringify({ volumeLevel: 42, repeatMode: 'infinite', shuffleEnabled: true }),
    [LEGACY_KEYS.playback]: JSON.stringify({ id: 'abcdefghijk', title: 'Eve', platform: 'youtube', savedAt: '2026-12-07T00:00:00.000Z' })
  });
  const inspected = inspectLegacyData(storage);
  assert.deepEqual(inspected.problems, []);
  const candidate = buildV5DataCandidate(inspected);
  assert.equal(candidate.userData.settings.volumeLevel, 42);
  assert.equal(candidate.userData.settings.repeatMode, 'infinite');
  assert.equal(candidate.userData.playback.id, 'abcdefghijk');
  assert.equal(candidate.userData.playback.volume, undefined);
});

test('Foundation 37 audit documents all 17 backup fields and distinguishes preservation from restoration', async () => {
  const { readFileSync } = await import('node:fs');
  const { fileURLToPath } = await import('node:url');
  const { dirname, resolve } = await import('node:path');
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const audit = readFileSync(resolve(root, 'docs/V426_V5_DATA_MIGRATION_AUDIT.md'), 'utf8');
  for (const field of ['tracks', 'history', 'theme', 'favorites', 'playlists', 'folders', 'playlistSortMode', 'queue', 'savedQueues', 'settings', 'playback', 'notes', 'statistics', 'dailyPick', 'radio', 'smartRules', 'ambient']) {
    assert.ok(audit.includes(`| \`${field}\` |`), `audit should map ${field}`);
  }
  assert.match(audit, /移行ペイロード内に保持されるだけ/);
  assert.match(audit, /Phase 0は継続中/);
});


test('audit: current SavedQueueStore does not consume the v4.26 saved-queue key and tracks[] shape', () => {
  const storage = new MemoryStorage({
    [LEGACY_KEYS.savedQueues]: JSON.stringify([{ id: 'old-q', name: 'Old queue', tracks: [{ id: 'abcdefghijk', title: 'Eve' }] }])
  });
  const store = new SavedQueueStore({ storage, catalog: [{ id: 'abcdefghijk', title: 'Eve' }] });
  assert.deepEqual(store.list(), []);
  assert.equal(storage.getItem(LEGACY_KEYS.savedQueues) !== null, true);
});
