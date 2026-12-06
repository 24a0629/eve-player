const PREFIX="eve_player_v5_";
export const STORAGE_KEYS=Object.freeze({schema:PREFIX+"schema_version",userData:PREFIX+"user_data"});
export class StorageService {
  constructor(storage=globalThis.localStorage){this.storage=storage;}
  read(key,fallback=null){try{const raw=this.storage.getItem(key);return raw===null?fallback:JSON.parse(raw);}catch{return fallback;}}
  write(key,value){this.storage.setItem(key,JSON.stringify(value));}
  remove(key){this.storage.removeItem(key);}
  snapshot(keys){const result={};for(const key of keys)result[key]=this.storage.getItem(key);return result;}
  restoreSnapshot(snapshot){for(const [key,value] of Object.entries(snapshot)){if(value===null)this.storage.removeItem(key);else this.storage.setItem(key,value);}}
}
