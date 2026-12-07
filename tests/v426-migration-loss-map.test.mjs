import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { normalizeMigratedUserData } from '../assets/js/data/user-data.js';
import { CollectionStore } from '../assets/js/library/collection-store.js';
import { SavedQueueStore } from '../assets/js/library/saved-queue-store.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const v426Facts = JSON.parse(readFileSync(resolve(root, 'tests/fixtures/v426-source-shapes.json'), 'utf8'));
const v5Playback = readFileSync(resolve(root, 'assets/js/playback/playback-manager.js'), 'utf8');
const v5App = readFileSync(resolve(root, 'assets/js/app.js'), 'utf8');

class MemoryStorage {
  constructor(seed = {}) { this.map = new Map(Object.entries(seed)); }
  getItem(key) { return this.map.has(key) ? this.map.get(key) : null; }
  setItem(key, value) { this.map.set(key, String(value)); }
  removeItem(key) { this.map.delete(key); }
}

test('Foundation 38 audit: built-in 279-track catalogs are record-for-record identical', () => {
  const oldCatalog = JSON.parse(readFileSync(resolve(root, 'tests/fixtures/v426-songs.json'), 'utf8'));
  const newCatalog = JSON.parse(readFileSync(resolve(root, 'data/songs.json'), 'utf8'));
  assert.equal(oldCatalog.length, 279);
  assert.deepEqual(newCatalog, oldCatalog);
});

test('Foundation 38 audit: v4.26 persisted library can contain full songs array, while v5 catalog loads packaged songs only', () => {
  assert.equal(v426Facts.tracksPersistedValue, 'songs');
  assert.equal(v426Facts.startupTracksMerge, '[...savedTracks, ...newNicoTracks]');
  assert.equal(v426Facts.catalogCount, 279);
  assert.match(v5App, /async function loadLibrary\(\)\{const response=await fetch\("\.\/data\/songs\.json"\)/);
  assert.match(v5App, /catalog=new Catalog\(state\.library\.tracks\)/);
});

test('Foundation 38 audit: legacy history has no playback timestamp but v5 history stores playedAt', () => {
  assert.deepEqual(v426Facts.historyFields, ['id', 'title', 'platform']);
  assert.equal(v426Facts.historyTimestampField, null);
  assert.match(v5Playback, /history\.unshift\(\{track:\{id:t\.id,title:t\.title\},playedAt:now\}\)/);
});

test('Foundation 38 audit: legacy per-track statistics carry details absent from current v5 aggregate shape', () => {
  assert.deepEqual(v426Facts.statisticsTrackFields, ['playCount', 'totalSeconds', 'lastPlayed', 'days']);
  assert.match(v5Playback, /playCount:0,tracks:\{\},totalListeningSeconds:0,lastPlayedAt:null/);
  assert.match(v5Playback, /this\.stats\.tracks\[id\]=\(Number\(this\.stats\.tracks\[id\]\)\|\|0\)\+1/);
});

test('Foundation 38 audit: repeat-once is a distinct v4.26 behavior, not v5 repeat-one', () => {
  assert.match(v426Facts.repeatModes.once, /repeat current track once/);
  assert.match(v426Facts.repeatModes.infinite, /repeat current track indefinitely/);
  assert.match(v5Playback, /\['off','all','one'\]/);
  assert.doesNotMatch(v5Playback, /repeatOncePending/);
});

test('Foundation 38 audit: collection import retains IDs but drops legacy playlist metadata', () => {
  const store = new CollectionStore({ storage: new MemoryStorage(), catalog: [{ id: 'abcdefghijk', title: 'Example' }] });
  store.importLegacyData({ favorites: ['abcdefghijk'], playlists: [{
    id: 'legacy-1', name: 'Old list', trackIds: ['abcdefghijk'], description: 'Preserve this',
    folderId: 'folder-1', pinned: true, createdAt: 10, updatedAt: 20
  }] });
  const imported = JSON.parse(store.exportData()).playlists[0];
  assert.deepEqual(imported, { id: 'legacy-1', name: 'Old list', trackIds: ['abcdefghijk'] });
});

test('Foundation 38 audit: normalized legacy collection preview omits playlist metadata and exposes missing IDs separately', () => {
  const normalized = normalizeMigratedUserData({
    favorites: ['abcdefghijk', 'missing-track'],
    playlists: [{ id: 'legacy-2', name: 'Legacy', trackIds: ['abcdefghijk', 'missing-track'], description: 'old', pinned: true }]
  }, [{ id: 'abcdefghijk', title: 'Example' }]);
  assert.deepEqual(normalized.missingFavoriteIds, ['missing-track']);
  assert.deepEqual(normalized.playlists[0].missingTrackIds, ['missing-track']);
  assert.equal(normalized.playlists[0].description, undefined);
  assert.equal(normalized.playlists[0].pinned, undefined);
});

test('Foundation 38 audit: saved queue runtime store has no legacy-key import path', () => {
  const storage = new MemoryStorage({
    eve_player_v4_saved_queues: JSON.stringify([{ id: 'old', name: 'Old', tracks: [{ id: 'abcdefghijk', title: 'Example' }] }])
  });
  const store = new SavedQueueStore({ storage, catalog: [{ id: 'abcdefghijk', title: 'Example' }] });
  assert.deepEqual(store.list(), []);
  assert.ok(storage.getItem('eve_player_v4_saved_queues'));
});

test('Foundation 38 audit document distinguishes convertible fields from lossy and unsupported data', () => {
  const doc = readFileSync(resolve(root, 'docs/V426_V5_DATA_RECONCILIATION.md'), 'utf8');
  for (const term of ['279/279完全一致', '再生日時は復元できない', '日別回数', '`once`は1回だけ再生後', '冪等性', 'Phase 0は継続中']) {
    assert.ok(doc.includes(term), `reconciliation document should include ${term}`);
  }
  for (const field of ['tracks', 'history', 'theme', 'favorites', 'playlists', 'folders', 'playlistSortMode', 'queue', 'savedQueues', 'settings', 'playback', 'notes', 'statistics', 'dailyPick', 'radio', 'smartRules', 'ambient']) {
    assert.ok(doc.includes('| `' + field + '` |'), `mapping should include ${field}`);
  }
});
