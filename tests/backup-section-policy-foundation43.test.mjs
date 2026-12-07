import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const policy = read('docs/BACKUP_SECTION_POLICY_FOUNDATION43.md');
const inventory = read('docs/V5_DATA_INVENTORY_FOUNDATION42.md');
const preferences = read('assets/js/data/preferences-store.js');
const collections = read('assets/js/library/collection-store.js');
const savedQueues = read('assets/js/library/saved-queue-store.js');
const playback = read('assets/js/playback/playback-manager.js');
const catalog = read('assets/js/library/catalog.js');

test('Foundation 43 policy covers every active user data domain', () => {
  for (const section of ['preferences', 'collections', 'savedQueues', 'nextUpQueue', 'history', 'statistics']) {
    assert.ok(policy.includes(`\`${section}\``), `policy missing ${section}`);
  }
});

test('Foundation 43 policy distinguishes legacy archive and recovery snapshot', () => {
  assert.match(policy, /`legacyArchive`/);
  assert.match(policy, /`migrationRecoverySnapshot`/);
  assert.match(policy, /do not feed directly into active stores/i);
});

test('Foundation 43 matches actual preferences and collection source shapes', () => {
  assert.match(preferences, /playback/);
  assert.match(preferences, /appearance/);
  assert.match(preferences, /legacySettings/);
  assert.match(collections, /favorites/);
  assert.match(collections, /playlists/);
  assert.match(collections, /trackIds/);
  assert.match(policy, /preserve IDs and ordering/i);
});

test('Foundation 43 matches saved queue and playback source domains', () => {
  assert.match(savedQueues, /trackIds/);
  for (const key of ['eve_player_v5_queue', 'eve_player_v5_history', 'eve_player_v5_stats']) assert.ok(playback.includes(key));
  assert.match(policy, /Queue restore never starts playback/i);
});

test('Foundation 43 keeps packaged catalog and transient provider state outside normal user backup', () => {
  assert.match(catalog, /class Catalog/);
  assert.match(inventory, /Built-in 279-track catalog/);
  assert.match(policy, /built-in catalog \/ app assets/);
  assert.match(policy, /current provider object/);
});

test('Foundation 43 specifies omitted versus explicitly empty sections', () => {
  assert.match(policy, /Omitted section means “not included \/ leave current section unchanged,” not “replace with empty.”/);
  assert.match(policy, /explicitly present empty section means “the backup intentionally contains no records/);
});

test('Foundation 43 does not approve unsafe implicit merge semantics', () => {
  assert.match(policy, /Default operation is section replacement, not implicit merge/);
  assert.match(policy, /Do not merge until stable event identity exists/);
  assert.match(policy, /No automatic sum\/merge/);
});

test('Foundation 43 records cross-domain references and non-adoption decisions', () => {
  for (const name of ['Mozilla Support', 'Google Account Help', 'Obsidian Help']) assert.ok(policy.includes(name));
  assert.match(policy, /No sync feature adopted/);
  assert.match(policy, /No cloud or sync feature adopted/);
});
