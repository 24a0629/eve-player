import {LEGACY_KEYS} from "./legacy-map.js";
import {STORAGE_KEYS} from "./storage.js";

const hasOwn=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const RAW_KEYS=new Set(["theme","smartSort","playlistSort","niconicoMigration"]);
const ARRAY_KEYS=new Set(["history","favorites","playlists","queue","savedQueues","smartRules","folders"]);
const OBJECT_KEYS=new Set(["settings","playback","notes","statistics","dailyPick","radio","ambient"]);
const objectLike=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);

export function inspectLegacyData(storage=globalThis.localStorage){
  const found={},problems=[];
  for(const [name,key] of Object.entries(LEGACY_KEYS)){
    let raw;try{raw=storage.getItem(key);}catch(error){problems.push({key,reason:"storage-read-failed",detail:String(error)});continue;}
    if(raw===null)continue;
    if(RAW_KEYS.has(name)){found[name]=raw;continue;}
    try{found[name]=JSON.parse(raw);}catch{problems.push({key,reason:"invalid-json"});}
  }
  const rawTracks=found.tracks;
  const tracks=Array.isArray(rawTracks)?rawTracks:Array.isArray(rawTracks?.songs)?rawTracks.songs:null;
  if(rawTracks!==undefined&&!tracks)problems.push({key:LEGACY_KEYS.tracks,reason:"tracks-not-array"});
  if(tracks){const ids=new Set();for(const [index,t] of tracks.entries()){
    if(!objectLike(t)||typeof t.id!=="string"||!t.id.trim())problems.push({key:LEGACY_KEYS.tracks,reason:"invalid-track-id",index});
    else if(ids.has(t.id))problems.push({key:LEGACY_KEYS.tracks,reason:"duplicate-track-id",id:t.id,index});else ids.add(t.id);
  }}
  for(const name of ARRAY_KEYS){if(found[name]!==undefined&&!Array.isArray(found[name]))problems.push({key:LEGACY_KEYS[name],reason:"expected-array"});}
  for(const name of OBJECT_KEYS){if(found[name]!==undefined&&!objectLike(found[name]))problems.push({key:LEGACY_KEYS[name],reason:"expected-object"});}
  return {found,problems,hasLegacyData:Object.keys(found).length>0,trackCount:tracks?.length??null,sourceKeys:Object.keys(found)};
}

export function buildV5DataCandidate(inspection){
  if(!inspection?.hasLegacyData)throw new Error("移行できる旧データがありません。");
  if(inspection.problems?.length)throw new Error("旧データに検証エラーがあります。元データは変更していません。");
  const userData={};for(const key of Object.keys(inspection.found))if(hasOwn(inspection.found,key))userData[key]=inspection.found[key];
  return {schemaVersion:1,importedFrom:"v4.26",migratedAt:new Date().toISOString(),userData};
}

export function applyMigration(candidate,{storage=globalThis.localStorage,now=()=>new Date().toISOString()}={}){
  if(!storage)throw new Error("保存領域を利用できません。");
  if(storage.getItem(STORAGE_KEYS.userData)!==null||storage.getItem(STORAGE_KEYS.schema)!==null)throw new Error("新しい保存データが既に存在します。上書きせず移行を中止しました。");
  const validation=validateCandidate(candidate);if(validation.length)throw new Error(`移行データが不正です: ${validation.join(", ")}`);
  const legacySnapshot={};for(const key of Object.values(LEGACY_KEYS))legacySnapshot[key]=storage.getItem(key);
  const backup={createdAt:now(),source:"v4.26",legacySnapshot};
  const backupKey="eve_player_v5_migration_backup";
  const writeSnapshot={};for(const key of [STORAGE_KEYS.userData,STORAGE_KEYS.schema,backupKey])writeSnapshot[key]=storage.getItem(key);
  try{
    storage.setItem(backupKey,JSON.stringify(backup));
    storage.setItem(STORAGE_KEYS.userData,JSON.stringify(candidate.userData));
    storage.setItem(STORAGE_KEYS.schema,String(candidate.schemaVersion));
    return {ok:true,backupKey,legacyKeysPreserved:true};
  }catch(error){
    for(const [key,value] of Object.entries(writeSnapshot)){try{if(value===null)storage.removeItem(key);else storage.setItem(key,value);}catch{}}
    throw new Error(`移行に失敗したため、新しい保存領域をロールバックしました: ${error.message}`);
  }
}

export function validateCandidate(value){
  const errors=[];
  if(!objectLike(value))return ["root-not-object"];
  if(value.schemaVersion!==1)errors.push("unsupported-schema-version");
  if(!objectLike(value.userData))errors.push("user-data-not-object");
  const data=value.userData??{};
  const tracks=Array.isArray(data.tracks)?data.tracks:Array.isArray(data.tracks?.songs)?data.tracks.songs:null;
  if(data.tracks!==undefined&&!tracks)errors.push("tracks-not-array");
  if(tracks){const ids=new Set();for(const t of tracks){if(!objectLike(t)||typeof t.id!=="string"||!t.id.trim())errors.push("invalid-track");else if(ids.has(t.id))errors.push("duplicate-track-id");else ids.add(t.id);}}
  for(const name of ARRAY_KEYS)if(data[name]!==undefined&&!Array.isArray(data[name]))errors.push(`${name}-not-array`);
  for(const name of OBJECT_KEYS)if(data[name]!==undefined&&!objectLike(data[name]))errors.push(`${name}-not-object`);
  return [...new Set(errors)];
}
