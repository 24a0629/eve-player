const KEY="eve_player_v5_preferences";
const REPEAT=new Set(["off","all","one"]);
export const LAYOUTS=Object.freeze({balanced:{label:"Balanced"},compact:{label:"Compact"},visual:{label:"Visual"}});
const validLayout=value=>Object.hasOwn(LAYOUTS,value)?value:"balanced";
export const THEMES=Object.freeze({midnight:{label:"Midnight",bg:"#080a14",panel:"#111526",panel2:"#171d32",line:"#29314b",text:"#edf0ff",muted:"#929bb9",accent:"#8ca8ff",accent2:"#b39aff"},ocean:{label:"Ocean",bg:"#06131b",panel:"#0d202b",panel2:"#153140",line:"#285064",text:"#e7f7ff",muted:"#8eafbd",accent:"#59c5e8",accent2:"#70e0c2"},ember:{label:"Ember",bg:"#17100f",panel:"#261917",panel2:"#35211d",line:"#59352e",text:"#fff0e9",muted:"#c3a39a",accent:"#ff9b70",accent2:"#e8b36d"},paper:{label:"Paper",bg:"#f1f2f5",panel:"#ffffff",panel2:"#e8ebf1",line:"#cbd1dc",text:"#202638",muted:"#687187",accent:"#526bd6",accent2:"#8a65c8"}});
const validTheme=value=>Object.hasOwn(THEMES,value)?value:"midnight";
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
  return {schemaVersion:1,playback:{volume,repeatMode,shuffleEnabled},appearance:{theme:validTheme(raw.appearance?.theme),layout:validLayout(raw.appearance?.layout),legacyTheme:theme},legacySettings:settings};
}
export class PreferencesStore{
  constructor({storage=globalThis.localStorage}={}){this.storage=storage;}
  get(){try{const value=JSON.parse(this.storage?.getItem(KEY)??"null");return value?.schemaVersion===1?value:normalize();}catch{return normalize();}}
  save(value){const current=this.get(),incoming=normalize(value);const next={...current,playback:{...current.playback,...(value?.playback??{})},appearance:{...current.appearance,...(value?.appearance??{})},legacySettings:{...current.legacySettings,...(value?.legacySettings??{})}};next.playback.volume=clamp(Number(next.playback.volume)||0,0,100);if(!REPEAT.has(next.playback.repeatMode))next.playback.repeatMode="off";next.playback.shuffleEnabled=Boolean(next.playback.shuffleEnabled);next.appearance.theme=validTheme(next.appearance.theme);next.appearance.layout=validLayout(next.appearance.layout);this.storage.setItem(KEY,JSON.stringify(next));return next;}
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
    const merged={...current,playback:{...current.playback,...patch},appearance:{...current.appearance,...(userData.theme!==undefined?{legacyTheme:userData.theme}:{})},legacySettings:{...current.legacySettings,...imported.legacySettings}};
    this.storage.setItem(KEY,JSON.stringify(merged));
    return {preferences:merged,sourceKeys:["settings","playback","theme"].filter(key=>userData[key]!==undefined)};
  }
  static key(){return KEY;}
}
export {normalize as normalizePreferences};
