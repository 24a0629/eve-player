import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(resolve(root,p),'utf8');

test('Foundation 34 crosswalk covers major v4.26 features and all 17 backup fields',()=>{
  const doc=read('docs/V426_V5_FEATURE_CROSSWALK.md');
  for(const name of ['YouTube再生','NicoNico再生','NEXT UPキュー','保存キュー','お気に入り','プレイリスト','フォルダ','曲メモ','履歴','統計','Daily Pick','Radio Mode','Smart Playlists','Ambient Mixer','Sleep Timer','Media Session','Theater Mode','PWA']) assert.ok(doc.includes(name),`missing ${name}`);
  for(const field of ['tracks','history','theme','favorites','playlists','folders','playlistSortMode','queue','savedQueues','settings','playback','notes','statistics','dailyPick','radio','smartRules','ambient']) assert.match(doc,new RegExp('`'+field+'`'),`missing backup field ${field}`);
});

test('crosswalk explicitly distinguishes payload preservation from feature migration and runtime acceptance',()=>{
  const doc=read('docs/V426_V5_FEATURE_CROSSWALK.md');
  assert.match(doc,/保持のみ/);
  assert.match(doc,/機能移行/);
  assert.match(doc,/Phase 0は未完了/);
  assert.match(doc,/ブラウザ実機/);
});

test('crosswalk records the current provider and queue implementation boundaries',()=>{
  const app=read('assets/js/app.js');
  const nico=read('assets/js/providers/niconico.js');
  const queue=read('assets/js/library/queue-store.js');
  assert.match(nico,/実機検証待ち/);
  assert.match(app,/new PlaybackManager/);
  assert.match(queue,/export class QueueStore/);
});
