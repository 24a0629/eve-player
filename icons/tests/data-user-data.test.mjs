import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeMigratedUserData,readMigratedUserData} from '../assets/js/data/user-data.js';

test('restores matching favorites from string and object IDs',()=>{
 const result=normalizeMigratedUserData({favorites:['a',{id:'b'},'missing']},[{id:'a',title:'A'},{id:'b',title:'B'}]);
 assert.deepEqual(result.favorites.map(x=>x.id),['a','b']);
 assert.deepEqual(result.missingFavoriteIds,['missing']);
});
test('restores playlist tracks and reports unmatched IDs',()=>{
 const result=normalizeMigratedUserData({playlists:[{id:'p1',name:'Mix',trackIds:['a','gone','a']}]},[{id:'a',title:'A'}]);
 assert.equal(result.playlists.length,1);assert.equal(result.playlists[0].name,'Mix');
 assert.deepEqual(result.playlists[0].tracks.map(x=>x.id),['a']);assert.deepEqual(result.playlists[0].missingTrackIds,['gone']);
});
test('keeps unknown legacy fields available without mutating input',()=>{
 const raw={theme:'#123456',settings:{volume:50},ambient:{enabled:true}};
 const copy=structuredClone(raw);const result=normalizeMigratedUserData(raw,[]);
 assert.deepEqual(raw,copy);assert.equal(result.rawTheme,'#123456');assert.deepEqual(result.rawSettings,{volume:50});
});
test('reads persisted migration data safely',()=>{
 const storage={getItem:key=>key==='eve_player_v5_user_data'?'{"favorites":[]}':null};
 assert.deepEqual(readMigratedUserData(storage),{favorites:[]});
 assert.equal(readMigratedUserData({getItem:()=>'{broken'}),null);
});
