import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const legacy = read('tests/fixtures/v426-app-source.js');
const playback = read('assets/js/playback/playback-manager.js');
const youtube = read('assets/js/providers/youtube.js');
const niconico = read('assets/js/providers/niconico.js');
const app = read('assets/js/app.js');
const migration = read('assets/js/data/migration.js');
const audit = read('docs/PROVIDER_TRACK_ID_VALIDATION_FOUNDATION45.md');

test('Foundation 45: legacy YouTube URL extraction does not revalidate every extracted ID', () => {
  assert.match(legacy, /function extractYouTubeId\(value\)/);
  assert.match(legacy, /hostname === "youtu\.be"\) return url\.pathname\.slice\(1\)\.split\("\/"\)\[0\]/);
  assert.match(legacy, /pathname === "\/watch"\) return url\.searchParams\.get\("v"\)/);
  assert.match(audit, /抽出後の共通検証/);
});

test('Foundation 45: legacy NicoNico extraction supports only sm and so in observed code', () => {
  assert.match(legacy, /\^\(sm\|so\)\\d\+\$/);
  assert.match(legacy, /nicovideo\.jp/);
  assert.match(audit, /旧版の対応形式は`sm`\/`so`に限定/);
});

test('Foundation 45: legacy duplicate identity lowercases IDs across providers', () => {
  assert.match(legacy, /song\.id\.toLowerCase\(\)===id\.toLowerCase\(\)/);
  assert.match(audit, /全providerでIDを小文字化/);
});

test('Foundation 45: v5 playback and artwork use different YouTube ID expressions', () => {
  assert.match(playback, /\[\\w-\]\{11\}/);
  assert.match(youtube, /\[\\w-\]\{11\}/);
  assert.match(app, /\[A-Za-z0-9_-\]\{11\}/);
  assert.match(audit, /判定規則が複数/);
});

test('Foundation 45: provider selection is inferred from ID shape rather than explicit provider field', () => {
  assert.match(playback, /#providerFor\(t\).*\[\\w-\]\{11\}.*youtube.*niconico/s);
  assert.match(audit, /明示`provider`\/`platform`を参照しない/);
});

test('Foundation 45: NicoNico provider remains explicitly unverified at runtime', () => {
  assert.match(niconico, /実機検証待ち/);
  assert.match(audit, /現状v5\.00で再生できることを意味しない/);
});

test('Foundation 45: migration track validation does not yet validate provider-specific identity', () => {
  assert.match(migration, /invalid-track-id/);
  assert.match(migration, /duplicate-track-id/);
  assert.doesNotMatch(migration, /provider-specific|providerId|validateTrackProvider/);
  assert.match(audit, /ProviderとIDの整合性/);
});

test('Foundation 45: proposed identity separates syntax validity from runtime availability', () => {
  assert.match(audit, /`syntactically-valid`と`runtime-availability`を別状態/);
  assert.match(audit, /原本archiveから消さず/);
  assert.match(audit, /\{ provider, id \}/);
});
