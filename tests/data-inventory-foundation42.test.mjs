import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const inventory = read('docs/V5_DATA_INVENTORY_FOUNDATION42.md');
const legacyMap = read('assets/js/data/legacy-map.js');
const playback = read('assets/js/playback/playback-manager.js');
const preferences = read('assets/js/data/preferences-store.js');
const collections = read('assets/js/library/collection-store.js');
const savedQueues = read('assets/js/library/saved-queue-store.js');
const userData = read('assets/js/data/user-data.js');

test('Foundation 42 inventory names every active v5 persistence key', () => {
  for (const key of [
    'eve_player_v5_preferences', 'eve_player_v5_collections', 'eve_player_v5_saved_queues',
    'eve_player_v5_queue', 'eve_player_v5_history', 'eve_player_v5_stats',
    'eve_player_v5_user_data', 'eve_player_v5_schema_version', 'eve_player_v5_migration_backup'
  ]) assert.ok(inventory.includes(key), `inventory missing ${key}`);
});

test('Foundation 42 legacy inventory matches all 19 source map keys', () => {
  const keys = [...legacyMap.matchAll(/\w+:"(eve_player_[^"]+)"/g)].map(match => match[1]);
  assert.equal(keys.length, 19);
  for (const key of keys) assert.ok(inventory.includes(key), `inventory missing ${key}`);
});

test('Foundation 42 distinguishes preferences, collections, saved queues and playback stores', () => {
  assert.match(preferences, /eve_player_v5_preferences/);
  assert.match(collections, /eve_player_v5_collections/);
  assert.match(savedQueues, /eve_player_v5_saved_queues/);
  for (const key of ['eve_player_v5_queue', 'eve_player_v5_history', 'eve_player_v5_stats']) assert.ok(playback.includes(key));
  for (const key of ['eve_player_v5_preferences', 'eve_player_v5_collections', 'eve_player_v5_saved_queues', 'eve_player_v5_queue', 'eve_player_v5_history', 'eve_player_v5_stats']) assert.ok(inventory.includes(key));
});

test('Foundation 42 records migration payload read behavior and schema marker separately', () => {
  assert.match(userData, /eve_player_v5_user_data/);
  assert.match(inventory, /does not check the schema marker|schema marker/);
  assert.match(inventory, /eve_player_v5_schema_version/);
});

test('Foundation 42 classifies packaged catalog separately from user data', () => {
  const catalog = JSON.parse(read('data/songs.json'));
  assert.equal(catalog.length, 279);
  const counts = catalog.reduce((result, track) => {
    result[/^[A-Za-z0-9_-]{11}$/.test(String(track.id)) ? 'youtube' : 'niconico']++;
    return result;
  }, { youtube: 0, niconico: 0 });
  assert.deepEqual(counts, { youtube: 217, niconico: 62 });
  assert.match(inventory, /Packaged and derived data/);
  assert.match(inventory, /rather than merged into the active Catalog/i);
});

test('Foundation 42 explicitly distinguishes raw preservation from semantic migration', () => {
  assert.match(inventory, /raw preservation is not semantic migration/i);
  for (const field of ['tracks', 'history', 'statistics', 'queue', 'savedQueues', 'notes', 'dailyPick', 'radio', 'smartRules', 'ambient']) {
    assert.ok(inventory.includes(`\`${field}\``), `missing legacy field ${field}`);
  }
});

test('Foundation 42 documents portability references as examples, not adopted features', () => {
  assert.match(inventory, /Pocket Casts/);
  assert.match(inventory, /Obsidian/);
  assert.match(inventory, /RFC 8216/);
  assert.match(inventory, /No OPML\/M3U import\/export/);
});
