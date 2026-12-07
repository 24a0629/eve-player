import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const html = read('index.html');
const app = read('assets/js/app.js');
const playback = read('assets/js/playback/playback-manager.js');
const audit = read('docs/V426_OPERATION_PARITY_AUDIT.md');

test('Foundation 36 operation parity audit documents scope and non-equivalence of DOM IDs', () => {
  assert.match(audit, /DOM IDの一致は参考値に留める/);
  assert.match(audit, /意味単位の照合/);
  assert.match(audit, /Phase 0は未完了/);
});

test('legacy saved-queue control finding and current v5 binding are documented', () => {
  assert.match(audit, /save-current-queue/);
  assert.match(audit, /イベント未接続/);
  assert.match(app, /\$\(["']#save-current-queue["']\)\?\.addEventListener/);
});

test('dynamic Ambient Mixer ID handling is documented rather than misclassified', () => {
  assert.match(audit, /動的ID参照/);
  assert.match(audit, /テンプレート文字列/);
});

test('legacy playback options and current playback scope are compared explicitly', () => {
  for (const feature of ['auto-next', 'repeat once', '速度', 'フェード', 'スリープタイマー', '前曲']) {
    assert.ok(audit.includes(feature), `audit should cover ${feature}`);
  }
  assert.match(playback, /setRepeatMode\(m\)/);
  assert.match(playback, /\['off','all','one'\]/);
  assert.doesNotMatch(html, /id="sleep-timer-start"/);
  assert.doesNotMatch(html, /id="speed-mode"/);
});

test('v5 collection and queue controls are recorded as replacements, not presumed losses from ID changes', () => {
  assert.match(app, /moveTrack\(/);
  assert.match(app, /movePlaylist\(/);
  assert.match(audit, /上下ボタン並べ替え/);
  assert.match(audit, /IDが異なるから機能がない/);
});

test('Foundation 40 build metadata is consistent while Foundation 36 audit remains archived', () => {
  assert.match(read('package.json'), /5\.0\.0-foundation40/);
  assert.match(read('sw.js'), /eve-player-v5-foundation40/);
  assert.match(html, /Foundation 40/);
  assert.match(audit, /Foundation 36/);
});
