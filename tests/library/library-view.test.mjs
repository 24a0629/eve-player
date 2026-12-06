import test from 'node:test';
import assert from 'node:assert/strict';
import {selectLibraryTracks,getLibraryCategories} from '../../assets/js/library/library-view.js';
const tracks=[{id:'1',title:'Zeta',category:'Topic'},{id:'2',title:'あいう',category:'MV'},{id:'3',title:'Alpha',category:'MV'}];
test('library search matches title, category and id',()=>{assert.deepEqual(selectLibraryTracks(tracks,{query:'zeta'}).map(t=>t.id),['1']);assert.equal(selectLibraryTracks(tracks,{query:'topic'}).length,1);assert.equal(selectLibraryTracks(tracks,{query:'2'}).length,1);});
test('library category filter narrows results',()=>{assert.deepEqual(selectLibraryTracks(tracks,{category:'MV'}).map(t=>t.id),['2','3']);});
test('library title and category sorting do not mutate source',()=>{assert.deepEqual(selectLibraryTracks(tracks,{sort:'title-asc'}).map(t=>t.id),['3','1','2']);assert.deepEqual(selectLibraryTracks(tracks,{sort:'category'}).map(t=>t.id),['3','2','1']);assert.deepEqual(tracks.map(t=>t.id),['1','2','3']);});
test('categories are unique and sorted',()=>{assert.deepEqual(getLibraryCategories([...tracks,tracks[0]]),['MV','Topic']);});
