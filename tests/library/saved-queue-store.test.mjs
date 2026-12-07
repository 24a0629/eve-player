import test from "node:test";
import assert from "node:assert/strict";
import { SavedQueueStore } from "../../assets/js/library/saved-queue-store.js";
class MemoryStorage{constructor(){this.map=new Map()}getItem(k){return this.map.get(k)??null}setItem(k,v){this.map.set(k,v)}}
const tracks=[{id:"a",title:"A"},{id:"b",title:"B"}];
test("save queue persists ordered track IDs and resolves tracks",()=>{const storage=new MemoryStorage();const store=new SavedQueueStore({storage,catalog:tracks});store.save("Mix",[tracks[1],tracks[0]]);assert.deepEqual(store.list()[0].tracks.map(x=>x.id),["b","a"]);const restored=new SavedQueueStore({storage,catalog:tracks});assert.deepEqual(restored.list()[0].trackIds,["b","a"]);});
test("rename and delete saved queues",()=>{const store=new SavedQueueStore({storage:new MemoryStorage(),catalog:tracks});const id=store.save("Mix",tracks);store.rename(id,"New Mix");assert.equal(store.list()[0].name,"New Mix");assert.equal(store.delete(id),true);assert.equal(store.list().length,0);});
test("reject empty names and empty queues",()=>{const store=new SavedQueueStore({storage:new MemoryStorage(),catalog:tracks});assert.throws(()=>store.save(" ",tracks));assert.throws(()=>store.save("Empty",[]));});
test("missing track IDs remain visible for recovery",()=>{const storage=new MemoryStorage();storage.setItem("eve_player_v5_saved_queues",JSON.stringify([{id:"x",name:"Old",trackIds:["gone"]}]));const store=new SavedQueueStore({storage,catalog:tracks});assert.deepEqual(store.list()[0].missingTrackIds,["gone"]);});
test('save track IDs from playlist preserves order and unresolved IDs',()=>{const store=new SavedQueueStore({storage:new MemoryStorage(),catalog:tracks});store.saveTrackIds('From playlist',['b','gone','a','b']);const item=store.list()[0];assert.deepEqual(item.trackIds,['b','gone','a']);assert.deepEqual(item.tracks.map(t=>t.id),['b','a']);assert.deepEqual(item.missingTrackIds,['gone']);});
test('saveTrackIds rejects invalid or empty lists',()=>{const store=new SavedQueueStore({storage:new MemoryStorage(),catalog:tracks});assert.throws(()=>store.saveTrackIds('Bad',null));assert.throws(()=>store.saveTrackIds('Empty',[]));assert.equal(store.list().length,0);});


test("rename and delete roll back when persistence fails",()=>{
  const storage=new MemoryStorage();const store=new SavedQueueStore({storage,catalog:tracks});const id=store.save("Original",tracks);
  storage.setItem=()=>{throw new Error("quota")};
  assert.throws(()=>store.rename(id,"Renamed"),/quota/);
  assert.equal(store.list()[0].name,"Original");
  assert.throws(()=>store.delete(id),/quota/);
  assert.equal(store.list()[0].id,id);
});
