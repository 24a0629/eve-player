import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {LEGACY_KEYS} from '../assets/js/data/legacy-map.js';

const catalog=JSON.parse(await readFile(new URL('../data/songs.json',import.meta.url),'utf8'));
test('Foundation 31 audit catalog remains the exact v4.26 catalog snapshot',()=>{
  assert.equal(catalog.length,279);
  assert.equal(new Set(catalog.map(track=>track.id)).size,279);
  const counts=catalog.reduce((result,track)=>{result[track.category]=(result[track.category]??0)+1;return result;},{});
  assert.deepEqual(counts,{'MV・歌ってみた':102,'Topic音源':115,'ニコニコ動画':62});
  const digest=createHash('sha256').update(JSON.stringify(catalog)).digest('hex');
  assert.equal(digest,'27b5525aa6718da21ae72bf43854adeb986a29eb1f2bfb09d3cd74cfabb0aeeb');
});

test('legacy migration map covers all 19 storage keys documented by v4.26',()=>{
  assert.deepEqual(Object.keys(LEGACY_KEYS),['tracks','history','theme','favorites','playlists','queue','savedQueues','settings','playback','notes','statistics','dailyPick','radio','smartRules','smartSort','ambient','folders','playlistSort','niconicoMigration']);
  assert.equal(new Set(Object.values(LEGACY_KEYS)).size,19);
});
