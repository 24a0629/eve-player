const KEY = "eve_player_v5_saved_queues";
const cleanName = value => String(value ?? "").trim().slice(0, 60);
const cleanIds = values => [...new Set((Array.isArray(values) ? values : []).map(v => String(v)).filter(Boolean))];
export class SavedQueueStore {
  constructor({ storage = globalThis.localStorage, catalog = [] } = {}) { this.storage=storage; this.catalog=new Map(catalog.map(t=>[String(t.id),t])); this.items=this.#read(); }
  #read(){ try { const raw=JSON.parse(this.storage?.getItem(KEY)||"[]"); if(!Array.isArray(raw)) return []; const seen=new Set(); return raw.filter(x=>x&&typeof x.id==="string"&&typeof x.name==="string"&&Array.isArray(x.trackIds)&&!seen.has(x.id)&&seen.add(x.id)).map(x=>({id:x.id,name:cleanName(x.name),trackIds:cleanIds(x.trackIds)})).filter(x=>x.name); } catch { return []; } }
  #save(){ this.storage?.setItem(KEY,JSON.stringify(this.items)); }
  setCatalog(catalog){this.catalog=new Map(catalog.map(t=>[String(t.id),t]));}
  list(){return this.items.map(x=>({...x,tracks:x.trackIds.map(id=>this.catalog.get(id)).filter(Boolean),missingTrackIds:x.trackIds.filter(id=>!this.catalog.has(id))}));}
  save(name,tracks){return this.saveTrackIds(name,(Array.isArray(tracks)?tracks:[]).map(t=>t?.id).filter(Boolean));}
  saveTrackIds(name,trackIds){const label=cleanName(name);if(!label)throw Error("保存名を入力してください");if(!Array.isArray(trackIds)||trackIds.length>10000)throw Error("保存キューの曲数が上限を超えています");const ids=cleanIds(trackIds);if(!ids.length)throw Error("保存できる曲がありません");const item={id:globalThis.crypto?.randomUUID?.()??`saved-${Date.now()}-${Math.random().toString(36).slice(2)}`,name:label,trackIds:ids};this.items.push(item);try{this.#save();}catch(error){this.items.pop();throw error;}return item.id;}
  rename(id,name){const label=cleanName(name);if(!label)throw Error("保存名を入力してください");const item=this.items.find(x=>x.id===String(id));if(!item)throw Error("保存キューが見つかりません");item.name=label;this.#save();}
  delete(id){const before=this.items.length;this.items=this.items.filter(x=>x.id!==String(id));if(before===this.items.length)return false;this.#save();return true;}
}
