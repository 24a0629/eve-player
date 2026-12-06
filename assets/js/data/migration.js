import {LEGACY_KEYS} from "./legacy-map.js";
const hasOwn=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
export function inspectLegacyData(storage=globalThis.localStorage){
  const found={};const problems=[];
  for(const [name,key] of Object.entries(LEGACY_KEYS)){
    const raw=storage.getItem(key);if(raw===null)continue;
    if(name==="theme"||name==="smartSort"||name==="playlistSort"||name==="niconicoMigration"){found[name]=raw;continue;}
    try{found[name]=JSON.parse(raw);}catch{problems.push({key,reason:"invalid-json"});}
  }
  const trackData=found.tracks;
  const tracks=Array.isArray(trackData)?trackData:Array.isArray(trackData?.songs)?trackData.songs:null;
  if(tracks){const ids=new Set();for(const t of tracks){if(!t||typeof t.id!=="string"||!t.id.trim())problems.push({key:LEGACY_KEYS.tracks,reason:"invalid-track-id"});else if(ids.has(t.id))problems.push({key:LEGACY_KEYS.tracks,reason:"duplicate-track-id",id:t.id});else ids.add(t.id);}}
  return {found,problems,hasLegacyData:Object.keys(found).length>0,trackCount:tracks?.length??null};
}
export function buildV5DataCandidate(inspection){
  if(inspection.problems.length)throw new Error("旧データに検証エラーがあります。元データは変更していません。");
  const source=inspection.found;
  const userData={};for(const key of Object.keys(source))if(hasOwn(source,key))userData[key]=source[key];
  return {schemaVersion:1,importedFrom:"v4.26",migratedAt:new Date().toISOString(),userData};
}
