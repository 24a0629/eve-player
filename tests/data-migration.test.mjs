import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectLegacyData,buildV5DataCandidate,applyMigration,validateCandidate} from '../assets/js/data/migration.js';
import {LEGACY_KEYS} from '../assets/js/data/legacy-map.js';
import {STORAGE_KEYS} from '../assets/js/data/storage.js';
class MemoryStorage{constructor(seed={}){this.map=new Map(Object.entries(seed));this.failOn=null;}getItem(k){return this.map.has(k)?this.map.get(k):null;}setItem(k,v){if(k===this.failOn)throw Error('quota');this.map.set(k,String(v));}removeItem(k){this.map.delete(k);}}
function seeded(){return new MemoryStorage({[LEGACY_KEYS.tracks]:JSON.stringify([{id:'abcdefghijk',title:'Eve'}]),[LEGACY_KEYS.favorites]:JSON.stringify(['abcdefghijk']),[LEGACY_KEYS.theme]:'midnight'});}
test('legacy inspection parses known data and preserves raw string settings',()=>{const s=seeded(),r=inspectLegacyData(s);assert.equal(r.hasLegacyData,true);assert.equal(r.trackCount,1);assert.equal(r.found.theme,'midnight');assert.deepEqual(r.problems,[]);});
test('invalid JSON and malformed collection are reported without mutation',()=>{const s=seeded();s.setItem(LEGACY_KEYS.history,'{bad');s.setItem(LEGACY_KEYS.queue,'{}');const before=s.getItem(LEGACY_KEYS.tracks);const r=inspectLegacyData(s);assert.ok(r.problems.length>=2);assert.equal(s.getItem(LEGACY_KEYS.tracks),before);assert.throws(()=>buildV5DataCandidate(r));});
test('migration creates backup and new data while preserving every legacy key',()=>{const s=seeded(),r=inspectLegacyData(s),candidate=buildV5DataCandidate(r);const result=applyMigration(candidate,{storage:s,now:()=> '2026-12-06T00:00:00.000Z'});assert.equal(result.ok,true);assert.equal(s.getItem(STORAGE_KEYS.schema),'1');assert.deepEqual(JSON.parse(s.getItem(STORAGE_KEYS.userData)).tracks,[{id:'abcdefghijk',title:'Eve'}]);assert.ok(JSON.parse(s.getItem('eve_player_v5_migration_backup')).legacySnapshot[LEGACY_KEYS.tracks]);assert.equal(s.getItem(LEGACY_KEYS.theme),'midnight');});
test('migration refuses to overwrite existing v5 data',()=>{const s=seeded();s.setItem(STORAGE_KEYS.userData,'{}');const candidate=buildV5DataCandidate(inspectLegacyData(s));assert.throws(()=>applyMigration(candidate,{storage:s}),/既に存在/);assert.equal(s.getItem(LEGACY_KEYS.theme),'midnight');});
test('failed write rolls back all new keys and keeps legacy data intact',()=>{const s=seeded(),candidate=buildV5DataCandidate(inspectLegacyData(s));s.failOn=STORAGE_KEYS.schema;assert.throws(()=>applyMigration(candidate,{storage:s}),/ロールバック/);assert.equal(s.getItem(STORAGE_KEYS.userData),null);assert.equal(s.getItem('eve_player_v5_migration_backup'),null);assert.equal(s.getItem(LEGACY_KEYS.tracks)!==null,true);});
test('candidate validator rejects duplicate track IDs and unsupported schema',()=>{assert.ok(validateCandidate({schemaVersion:2,userData:{tracks:[{id:'x'},{id:'x'}]}}).includes('unsupported-schema-version'));assert.ok(validateCandidate({schemaVersion:1,userData:{tracks:[{id:'x'},{id:'x'}]}}).includes('duplicate-track-id'));});


test('v4.26 object-shaped stores are accepted and preserved (notes, daily pick, radio, settings, playback, stats, ambient)',()=>{
  const s=seeded();
  const values={notes:{'youtube:abcdefghijk':'note'},dailyPick:{date:'2026-12-07',id:'abcdefghijk'},radio:{active:false,mood:'all',seedId:null,order:['abcdefghijk'],played:[]},settings:{volumeLevel:55},playback:{repeatMode:'all'},statistics:{tracks:{}},ambient:{enabled:false,presets:[]}};
  for(const [name,value] of Object.entries(values))s.setItem(LEGACY_KEYS[name],JSON.stringify(value));
  const inspected=inspectLegacyData(s);
  assert.deepEqual(inspected.problems,[]);
  const candidate=buildV5DataCandidate(inspected);
  for(const [name,value] of Object.entries(values))assert.deepEqual(candidate.userData[name],value);
});

test('v4.26 collection-shaped stores are accepted and preserved',()=>{
  const s=seeded();
  const values={history:[{id:'abcdefghijk',title:'Eve'}],favorites:['abcdefghijk'],playlists:[{id:'p1',name:'Old list',trackIds:['abcdefghijk']}],queue:[{id:'abcdefghijk',title:'Eve'}],savedQueues:[{id:'q1',name:'Saved',tracks:[{id:'abcdefghijk',title:'Eve'}]}],smartRules:[{id:'r1',name:'Rule',logic:'all',conditions:[]}],folders:[{id:'f1',name:'Folder',parentId:null}]};
  for(const [name,value] of Object.entries(values))s.setItem(LEGACY_KEYS[name],JSON.stringify(value));
  const inspected=inspectLegacyData(s);
  assert.deepEqual(inspected.problems,[]);
  const candidate=buildV5DataCandidate(inspected);
  for(const [name,value] of Object.entries(values))assert.deepEqual(candidate.userData[name],value);
});

test('migration backup snapshots every v4.26 legacy key without deleting source keys',()=>{
  const s=seeded();
  for(const [name,key] of Object.entries(LEGACY_KEYS))if(s.getItem(key)===null)s.setItem(key,['theme','smartSort','playlistSort','niconicoMigration'].includes(name)?'legacy-value':JSON.stringify(['settings','playback','notes','statistics','dailyPick','radio','ambient'].includes(name)?{}:[]));
  const before=Object.fromEntries(Object.values(LEGACY_KEYS).map(key=>[key,s.getItem(key)]));
  const result=applyMigration(buildV5DataCandidate(inspectLegacyData(s)),{storage:s});
  const backup=JSON.parse(s.getItem(result.backupKey));
  assert.deepEqual(backup.legacySnapshot,before);
  for(const [key,value] of Object.entries(before))assert.equal(s.getItem(key),value);
});

test('legacy object fields reject array-shaped values and collection fields reject object-shaped values',()=>{
  const s=seeded();s.setItem(LEGACY_KEYS.notes,'[]');s.setItem(LEGACY_KEYS.dailyPick,'[]');s.setItem(LEGACY_KEYS.radio,'[]');
  const result=inspectLegacyData(s);
  assert.ok(result.problems.some(x=>x.key===LEGACY_KEYS.notes&&x.reason==='expected-object'));
  assert.ok(result.problems.some(x=>x.key===LEGACY_KEYS.dailyPick&&x.reason==='expected-object'));
  assert.ok(result.problems.some(x=>x.key===LEGACY_KEYS.radio&&x.reason==='expected-object'));
});
