const KEY="eve_player_v5_preferences";
const REPEAT=new Set(["off","all","one"]);
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
function normalize(raw={}){
  const settings=raw.settings&&typeof raw.settings==="object"?raw.settings:{};
  const playback=raw.playback&&typeof raw.playback==="object"?raw.playback:{};
  const volumeValue=playback.volume??settings.volume;
  const volume=Number.isFinite(Number(volumeValue))?clamp(Number(volumeValue),0,100):80;
  const repeatCandidate=playback.repeatMode??playback.repeat;
  const repeatMode=REPEAT.has(repeatCandidate)?repeatCandidate:"off";
  const shuffleEnabled=Boolean(playback.shuffleEnabled??playback.shuffle??false);
  const theme=typeof raw.theme==="string"?raw.theme:null;
  return {schemaVersion:1,playback:{volume,repeatMode,shuffleEnabled},appearance:{legacyTheme:theme},legacySettings:settings};
}
export class PreferencesStore{
  constructor({storage=globalThis.localStorage}={}){this.storage=storage;}
  get(){try{const value=JSON.parse(this.storage?.getItem(KEY)??"null");return value?.schemaVersion===1?value:normalize();}catch{return normalize();}}
  save(value){const current=this.get(),incoming=normalize(value);const next={...current,playback:{...current.playback,...(value?.playback??{})},appearance:{...current.appearance,...(value?.appearance??{})},legacySettings:{...current.legacySettings,...(value?.legacySettings??{})}};next.playback.volume=clamp(Number(next.playback.volume)||0,0,100);if(!REPEAT.has(next.playback.repeatMode))next.playback.repeatMode="off";next.playback.shuffleEnabled=Boolean(next.playback.shuffleEnabled);this.storage.setItem(KEY,JSON.stringify(next));return next;}
  importLegacy(userData={}){
    const current=this.get(),imported=normalize(userData);
    const rawPlayback=userData.playback&&typeof userData.playback==="object"?userData.playback:{};
    const rawSettings=userData.settings&&typeof userData.settings==="object"?userData.settings:{};
    const patch={};
    const volumeValue=rawPlayback.volume??rawSettings.volume;
    if(volumeValue!==undefined&&Number.isFinite(Number(volumeValue)))patch.volume=clamp(Number(volumeValue),0,100);
    const repeatValue=rawPlayback.repeatMode??rawPlayback.repeat;
    if(REPEAT.has(repeatValue))patch.repeatMode=repeatValue;
    const shuffleValue=rawPlayback.shuffleEnabled??rawPlayback.shuffle;
    if(shuffleValue!==undefined)patch.shuffleEnabled=Boolean(shuffleValue);
    const merged={...current,playback:{...current.playback,...patch},appearance:{...current.appearance,...(userData.theme!==undefined?imported.appearance:{})},legacySettings:{...current.legacySettings,...imported.legacySettings}};
    this.storage.setItem(KEY,JSON.stringify(merged));
    return {preferences:merged,sourceKeys:["settings","playback","theme"].filter(key=>userData[key]!==undefined)};
  }
  static key(){return KEY;}
}
export {normalize as normalizePreferences};
