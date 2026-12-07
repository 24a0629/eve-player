import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {LEGACY_KEYS} from '../assets/js/data/legacy-map.js';

const catalog=JSON.parse(await readFile(new URL('../data/songs.json',import.meta.url),'utf8'));
const readDoc=path=>readFile(new URL(path,import.meta.url),'utf8');

test('Foundation 33 catalog retains the exact 279-track v4.26 snapshot',()=>{
  assert.equal(catalog.length,279);
  assert.equal(new Set(catalog.map(track=>track.id)).size,279);
  const counts=catalog.reduce((result,track)=>{result[track.category]=(result[track.category]??0)+1;return result;},{});
  assert.deepEqual(counts,{'MV・歌ってみた':102,'Topic音源':115,'ニコニコ動画':62});
  const digest=createHash('sha256').update(JSON.stringify(catalog)).digest('hex');
  assert.equal(digest,'27b5525aa6718da21ae72bf43854adeb986a29eb1f2bfb09d3cd74cfabb0aeeb');
});

test('legacy migration map still covers all 19 v4.26 storage keys',()=>{
  assert.deepEqual(Object.keys(LEGACY_KEYS),['tracks','history','theme','favorites','playlists','queue','savedQueues','settings','playback','notes','statistics','dailyPick','radio','smartRules','smartSort','ambient','folders','playlistSort','niconicoMigration']);
  assert.equal(new Set(Object.values(LEGACY_KEYS)).size,19);
});

test('Phase 0 documentation stays explicitly open and assigns implementation to later phases',async()=>{
  const audit=await readDoc('../docs/PHASE0_AUDIT.md');
  assert.match(audit,/判定: 未完了/);
  assert.match(audit,/削除・改変・統合・再設計/);
  assert.match(audit,/Foundation 33では、v5.00の22 JavaScriptモジュール/);
  assert.doesNotMatch(audit,/Phase 0判定：完了/);
});

test('v4.26 feature and data inventories include the complete static counts',async()=>{
  const features=await readDoc('../docs/V426_FEATURE_INVENTORY.md');
  const data=await readDoc('../docs/V426_DATA_SCHEMA.md');
  assert.match(features,/199/);
  assert.match(features,/147/);
  assert.match(data,/19キー/);
  assert.match(data,/17項目/);
  for(const key of Object.values(LEGACY_KEYS)) assert.ok(data.includes(key));
});

test('Foundation history and reference research are recorded',async()=>{
  const history=await readDoc('../docs/FOUNDATION_HISTORY_AUDIT.md');
  const refs=await readDoc('../docs/REFERENCE_RESEARCH.md');
  assert.match(history,/foundation0\.zip/);
  for(let n=1;n<=31;n++) assert.ok(history.includes(`| ${n} |`),`missing Foundation ${n}`);
  for(const name of ['Pocket Casts','Steam','Notion','Plex','VLC']) assert.ok(refs.includes(name),`missing reference ${name}`);
});
