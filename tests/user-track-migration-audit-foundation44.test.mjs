import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const oldApp = read('tests/fixtures/v426-app-source.js');
const newApp = read('assets/js/app.js');
const migration = read('assets/js/data/migration.js');
const userData = read('assets/js/data/user-data.js');
const catalog = read('assets/js/library/catalog.js');
const html = read('index.html');
const audit = read('docs/USER_TRACK_MIGRATION_AUDIT_FOUNDATION44.md');

const v426AddTrack = raw => {
  const nico = /^(sm|so)\d+$/.test(raw) ? raw : null;
  const youtube = !nico && /^[\w-]{11}$/.test(raw) ? raw : null;
  const id = nico || youtube;
  if (!id) return null;
  const platform = nico ? 'niconico' : 'youtube';
  return { id, title: platform === 'niconico' ? '追加したニコニコ動画' : '追加したYouTube動画', category: '追加', platform };
};

test('Foundation 44: v4.26 save persists the complete active songs array', () => {
  assert.match(oldApp, /localStorage\.setItem\(STORAGE\.tracks,\s*JSON\.stringify\(songs\)\)/);
  assert.match(oldApp, /tracks:\s*"eve_player_v2_tracks"/);
});

test('Foundation 44: v4.26 custom YouTube and NicoNico additions use the observed minimal record shape', () => {
  assert.deepEqual(v426AddTrack('abcdefghijk'), {
    id: 'abcdefghijk', title: '追加したYouTube動画', category: '追加', platform: 'youtube'
  });
  assert.deepEqual(v426AddTrack('sm12345678'), {
    id: 'sm12345678', title: '追加したニコニコ動画', category: '追加', platform: 'niconico'
  });
  assert.equal(v426AddTrack('not-a-video-id'), null);
  assert.match(oldApp, /songs\.push\(\{id,title:platform\s*===\s*"niconico"[\s\S]*?category:"追加",platform\}\)/);
});

test('Foundation 44: v4.26 startup uses saved library and appends newly introduced NicoNico catalog entries', () => {
  assert.match(oldApp, /const savedTracks = safeRead\(STORAGE\.tracks, null\)/);
  assert.match(oldApp, /const newNicoTracks = migrated \? \[\] : builtInTracks\.filter/);
  assert.match(oldApp, /songs = \[\.\.\.savedTracks, \.\.\.newNicoTracks\]/);
  assert.match(oldApp, /return item && \/\^\(sm\|so\)\\d\+\$\/.test\(item.id\) \? "niconico" : "youtube"/);
  assert.match(oldApp, /seenTrackKeys\.add\(key\)/);
});

test('Foundation 44: migration keeps legacy tracks raw but does not convert them into a user-track runtime store', () => {
  assert.match(migration, /userData\[key\]=inspection\.found\[key\]/);
  assert.match(migration, /tracks-not-array/);
  assert.match(userData, /normalizeMigratedUserData/);
  assert.doesNotMatch(userData, /raw\.tracks/);
  assert.match(newApp, /catalog=new Catalog\(state\.library\.tracks\)/);
  assert.doesNotMatch(newApp, /new Catalog\([^)]*user_data|new Catalog\([^)]*\.tracks\s*\+\+/);
});

test('Foundation 44: current v5 UI does not expose the legacy add-track form', () => {
  assert.doesNotMatch(html, /id="video-input"|id="add-form"/);
  assert.doesNotMatch(newApp, /function addTrack\(|extractYouTubeId\(|extractNiconicoId\(/);
});

test('Foundation 44: audit distinguishes preserved data from playable data and avoids fabricated metadata', () => {
  for (const phrase of [
    'not merely a copy of the built-in 279-track catalog',
    'preservation only, not an active runtime restoration path',
    '`origin: built-in | user-added`',
    'must not invent one',
    '`userTracks` section',
    'No real browser profile'
  ]) assert.ok(audit.includes(phrase), `missing audit statement: ${phrase}`);
});

test('Foundation 44: cross-provider identity and unresolved track references remain explicit design requirements', () => {
  assert.match(audit, /\(provider, id\)/);
  assert.match(audit, /unknown providers/);
  assert.match(audit, /unresolved or unavailable user-track references/);
  assert.match(audit, /not automatically trusted runtime data/);
});
