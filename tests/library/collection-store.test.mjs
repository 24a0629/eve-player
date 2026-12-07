import test from 'node:test';
import assert from 'node:assert/strict';
import { CollectionStore } from '../../assets/js/library/collection-store.js';
class MemoryStorage { constructor(){this.map=new Map();} getItem(k){return this.map.get(k)??null;} setItem(k,v){this.map.set(k,v);} }
const tracks=[{id:'a',title:'A'},{id:'b',title:'B'}];
test('favorite toggle persists and rejects unknown IDs',()=>{const storage=new MemoryStorage();const store=new CollectionStore({storage,catalog:tracks});assert.equal(store.toggleFavorite('a'),true);assert.deepEqual(store.getFavorites().map(x=>x.id),['a']);assert.equal(new CollectionStore({storage,catalog:tracks}).isFavorite('a'),true);assert.throws(()=>store.toggleFavorite('x'));});
test('playlist CRUD and track management',()=>{const store=new CollectionStore({storage:new MemoryStorage(),catalog:tracks});const id=store.createPlaylist(' Mix ');store.addTrack(id,'a');store.addTrack(id,'a');assert.deepEqual(store.getPlaylists()[0].tracks.map(x=>x.id),['a']);store.renamePlaylist(id,'New Mix');assert.equal(store.getPlaylists()[0].name,'New Mix');store.removeTrack(id,'a');assert.equal(store.getPlaylists()[0].tracks.length,0);store.deletePlaylist(id);assert.equal(store.getPlaylists().length,0);});
test('backup export/import validates before replacing current data',()=>{const store=new CollectionStore({storage:new MemoryStorage(),catalog:tracks});store.toggleFavorite('a');const backup=store.exportData();store.toggleFavorite('b');store.importData(backup);assert.deepEqual(store.getFavorites().map(x=>x.id),['a']);assert.throws(()=>store.importData({version:1,favorites:[],playlists:[{}]}));assert.deepEqual(store.getFavorites().map(x=>x.id),['a']);});
test('unknown track IDs are retained in playlists and reported',()=>{const store=new CollectionStore({storage:new MemoryStorage(),catalog:tracks});const id=store.createPlaylist('Mix');store.importData({version:1,favorites:[],playlists:[{id,name:'Mix',trackIds:['gone']}]});assert.deepEqual(store.getPlaylists()[0].missingTrackIds,['gone']);});
test('legacy collections merge idempotently and preserve existing collections and unknown IDs',()=>{
  const storage=new MemoryStorage();const store=new CollectionStore({storage,catalog:tracks});
  const own=store.createPlaylist('My list');store.addTrack(own,'b');
  const legacy={favorites:['a','missing','a'],playlists:[{id:'legacy-1',name:'Old mix',trackIds:['a','missing']},{id:own,name:'My list',trackIds:['a']}]};
  const first=store.importLegacyData(legacy);
  assert.deepEqual(first,{favoritesAdded:2,playlistsAdded:1});
  assert.deepEqual(store.getPlaylists().find(p=>p.id===own).trackIds,['b','a']);
  assert.deepEqual(store.getPlaylists().find(p=>p.id==='legacy-1').missingTrackIds,['missing']);
  const second=store.importLegacyData(legacy);
  assert.deepEqual(second,{favoritesAdded:0,playlistsAdded:0});
  assert.equal(storage.getItem('eve_player_v5_user_data'),null);
});
test('invalid legacy collection import leaves current collections unchanged',()=>{
  const store=new CollectionStore({storage:new MemoryStorage(),catalog:tracks});store.toggleFavorite('a');
  assert.throws(()=>store.importLegacyData({favorites:['b'],playlists:[{id:'bad',name:'',trackIds:[]}]}));
  assert.deepEqual(store.getFavorites().map(t=>t.id),['a']);
});
test('backup import rejects duplicate playlist IDs atomically',()=>{
  const store=new CollectionStore({storage:new MemoryStorage(),catalog:tracks});store.toggleFavorite('a');
  assert.throws(()=>store.importData({version:1,favorites:['b'],playlists:[{id:'x',name:'X',trackIds:[]},{id:'x',name:'Y',trackIds:[]}]}));
  assert.deepEqual(store.getFavorites().map(t=>t.id),['a']);
});
test('create playlist from saved queue IDs preserves order and unknown IDs',()=>{const store=new CollectionStore({storage:new MemoryStorage(),catalog:tracks});const id=store.createPlaylistFromIds('Imported',['b','gone','a','b']);const list=store.getPlaylists()[0];assert.equal(list.id,id);assert.deepEqual(list.trackIds,['b','gone','a']);assert.deepEqual(list.tracks.map(t=>t.id),['b','a']);assert.deepEqual(list.missingTrackIds,['gone']);});
test('playlist creation from IDs rejects invalid input without changing data',()=>{const store=new CollectionStore({storage:new MemoryStorage(),catalog:tracks});assert.throws(()=>store.createPlaylistFromIds('Bad',null));assert.equal(store.getPlaylists().length,0);});

test('playlist track order can be moved and persists including missing IDs',()=>{
  const storage=new MemoryStorage();const store=new CollectionStore({storage,catalog:tracks});
  const id=store.createPlaylistFromIds('Order',['a','missing','b']);
  assert.equal(store.moveTrack(id,2,0),true);
  assert.deepEqual(store.getPlaylists()[0].trackIds,['b','a','missing']);
  assert.deepEqual(new CollectionStore({storage,catalog:tracks}).getPlaylists()[0].trackIds,['b','a','missing']);
  assert.equal(store.moveTrack(id,8,0),false);
  assert.equal(store.moveTrack(id,1,1),true);
});
test('failed playlist reorder rolls back in-memory order',()=>{
  const storage=new MemoryStorage();const store=new CollectionStore({storage,catalog:tracks});
  const id=store.createPlaylistFromIds('Order',['a','b']);
  storage.setItem=()=>{throw new Error('quota');};
  assert.throws(()=>store.moveTrack(id,0,1),/quota/);
  assert.deepEqual(store.getPlaylists()[0].trackIds,['a','b']);
});

test('playlist duplication copies ordered track IDs including unresolved IDs',()=>{
  const store=new CollectionStore({storage:new MemoryStorage(),catalog:tracks});
  const source=store.createPlaylistFromIds('Original',['b','missing','a']);
  const copy=store.duplicatePlaylist(source,'Copy');
  const lists=store.getPlaylists();
  assert.equal(lists[1].name,'Copy');
  assert.deepEqual(lists[1].trackIds,['b','missing','a']);
  assert.deepEqual(lists[1].missingTrackIds,['missing']);
  assert.notEqual(copy,source);
});

test('bulk removal deletes selected known and unresolved IDs and persists',()=>{
  const storage=new MemoryStorage();const store=new CollectionStore({storage,catalog:tracks});
  const id=store.createPlaylistFromIds('Mix',['a','missing','b']);
  assert.equal(store.removeTracks(id,['missing','a']),2);
  assert.deepEqual(store.getPlaylists()[0].trackIds,['b']);
  assert.deepEqual(new CollectionStore({storage,catalog:tracks}).getPlaylists()[0].trackIds,['b']);
});

test('moving tracks between playlists preserves source order and deduplicates destination',()=>{
  const store=new CollectionStore({storage:new MemoryStorage(),catalog:tracks});
  const source=store.createPlaylistFromIds('Source',['a','missing','b']);
  const destination=store.createPlaylistFromIds('Destination',['b']);
  assert.equal(store.moveTracks(source,destination,['missing','a','b']),3);
  const lists=store.getPlaylists();
  assert.deepEqual(lists[0].trackIds,[]);
  assert.deepEqual(lists[1].trackIds,['b','a','missing']);
  assert.throws(()=>store.moveTracks(source,source,['a']));
});

test('bulk playlist operations roll back when storage write fails',()=>{
  class FailingStorage extends MemoryStorage { setItem(){throw new Error('quota');} }
  const storage=new MemoryStorage();const store=new CollectionStore({storage,catalog:tracks});
  const source=store.createPlaylistFromIds('Source',['a','b']);
  const destination=store.createPlaylist('Destination');
  store.storage=new FailingStorage();
  assert.throws(()=>store.moveTracks(source,destination,['a']),/quota/);
  assert.deepEqual(store.getPlaylists().map(p=>p.trackIds),[['a','b'],[]]);
  assert.throws(()=>store.removeTracks(source,['a']),/quota/);
  assert.deepEqual(store.getPlaylists()[0].trackIds,['a','b']);
});


test('playlist order can be moved and persists across reloads',()=>{
  const storage=new MemoryStorage();const store=new CollectionStore({storage,catalog:tracks});
  const first=store.createPlaylist('First'), second=store.createPlaylist('Second'), third=store.createPlaylist('Third');
  assert.equal(store.movePlaylist(third,0),true);
  assert.deepEqual(store.getPlaylists().map(p=>p.id),[third,first,second]);
  assert.deepEqual(new CollectionStore({storage,catalog:tracks}).getPlaylists().map(p=>p.name),['Third','First','Second']);
  assert.equal(store.movePlaylist(first,2),true);
  assert.deepEqual(store.getPlaylists().map(p=>p.name),['Third','Second','First']);
  assert.equal(store.movePlaylist(first,99),false);
  assert.throws(()=>store.movePlaylist('missing',0));
});

test('failed playlist reorder restores the original order',()=>{
  const storage=new MemoryStorage();const store=new CollectionStore({storage,catalog:tracks});
  store.createPlaylist('First');store.createPlaylist('Second');
  store.storage={getItem:storage.getItem.bind(storage),setItem(){throw new Error('quota');}};
  assert.throws(()=>store.movePlaylist(store.getPlaylists()[1].id,0),/quota/);
  assert.deepEqual(store.getPlaylists().map(p=>p.name),['First','Second']);
});

test('playlist summary distinguishes available, unresolved, and empty tracks',()=>{
  const store=new CollectionStore({storage:new MemoryStorage(),catalog:tracks});
  const empty=store.createPlaylist('Empty');
  const mixed=store.createPlaylistFromIds('Mixed',['a','gone','b','gone']);
  assert.deepEqual(store.getPlaylistSummary(empty),{totalTrackCount:0,availableTrackCount:0,missingTrackCount:0,isEmpty:true});
  assert.deepEqual(store.getPlaylistSummary(mixed),{totalTrackCount:3,availableTrackCount:2,missingTrackCount:1,isEmpty:false});
  assert.throws(()=>store.getPlaylistSummary('missing'));
});


test('bulk add to playlist preserves selection order, skips duplicates, and persists',()=>{
  const storage=new MemoryStorage();const store=new CollectionStore({storage,catalog:tracks});
  const id=store.createPlaylistFromIds('Mix',['b']);
  assert.deepEqual(store.addTracks(id,['a','b','a']),{addedCount:1,skippedCount:1});
  assert.deepEqual(store.getPlaylists()[0].trackIds,['b','a']);
  assert.deepEqual(new CollectionStore({storage,catalog:tracks}).getPlaylists()[0].trackIds,['b','a']);
});

test('bulk add validates all IDs before changing a playlist',()=>{
  const store=new CollectionStore({storage:new MemoryStorage(),catalog:tracks});
  const id=store.createPlaylistFromIds('Mix',['a']);
  assert.throws(()=>store.addTracks(id,['b','unknown']),/存在しない曲/);
  assert.deepEqual(store.getPlaylists()[0].trackIds,['a']);
});

test('bulk add rolls back when storage write fails',()=>{
  const store=new CollectionStore({storage:new MemoryStorage(),catalog:tracks});
  const id=store.createPlaylist('Mix');
  store.storage={setItem(){throw new Error('quota');}};
  assert.throws(()=>store.addTracks(id,['a','b']),/quota/);
  assert.deepEqual(store.getPlaylists()[0].trackIds,[]);
});

test('playlist comparison separates common and unique IDs and retains unresolved IDs',()=>{
  const store=new CollectionStore({storage:new MemoryStorage(),catalog:tracks});
  const left=store.createPlaylistFromIds('Left',['a','missing','b','a']);
  const right=store.createPlaylistFromIds('Right',['b','c','gone']);
  const result=store.comparePlaylists(left,right);
  assert.deepEqual(result.counts,{common:1,leftOnly:2,rightOnly:2});
  assert.deepEqual(result.common.map(item=>item.id),['b']);
  assert.deepEqual(result.leftOnly.map(item=>item.id),['a','missing']);
  assert.equal(result.leftOnly[1].available,false);
  assert.deepEqual(result.rightOnly.map(item=>item.id),['c','gone']);
  assert.throws(()=>store.comparePlaylists(left,left),/別々/);
  assert.throws(()=>store.comparePlaylists(left,'missing'),/見つかりません/);
});

test('favorite transfers add and remove multiple tracks without duplicates',()=>{
  const storage=new MemoryStorage();const store=new CollectionStore({storage,catalog:tracks});
  assert.deepEqual(store.addFavorites(['a','b','a']),{addedCount:2,skippedCount:0});
  assert.deepEqual(store.addFavorites(['a']),{addedCount:0,skippedCount:1});
  assert.deepEqual(store.getFavorites().map(track=>track.id),['a','b']);
  assert.equal(store.removeFavorites(['b','missing']),1);
  assert.deepEqual(new CollectionStore({storage,catalog:tracks}).getFavorites().map(track=>track.id),['a']);
});

test('favorite bulk add validates all IDs before changing data',()=>{
  const store=new CollectionStore({storage:new MemoryStorage(),catalog:tracks});
  assert.throws(()=>store.addFavorites(['a','unknown']),/存在しない曲/);
  assert.deepEqual(store.getFavorites(),[]);
});

test('favorite changes roll back in memory when persistence fails',()=>{
  const storage=new MemoryStorage();const store=new CollectionStore({storage,catalog:tracks});
  store.addFavorites(['a']);
  storage.setItem=()=>{throw new Error('quota');};
  assert.throws(()=>store.addFavorites(['b']),/quota/);
  assert.deepEqual(store.getFavorites().map(track=>track.id),['a']);
  assert.throws(()=>store.toggleFavorite('b'),/quota/);
  assert.deepEqual(store.getFavorites().map(track=>track.id),['a']);
});
