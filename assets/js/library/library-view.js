export function selectLibraryTracks(tracks,{query='',category='all',sort='default'}={}){
 const q=String(query).trim().toLocaleLowerCase('ja');let result=(tracks??[]).filter(track=>(category==='all'||track.category===category)&&(!q||`${track.title??''} ${track.category??''} ${track.id??''}`.toLocaleLowerCase('ja').includes(q)));
 if(sort==='title-asc')result.sort((a,b)=>(a.title??'').localeCompare(b.title??'','ja'));
 else if(sort==='title-desc')result.sort((a,b)=>(b.title??'').localeCompare(a.title??'','ja'));
 else if(sort==='category')result.sort((a,b)=>(a.category??'').localeCompare(b.category??'','ja')||(a.title??'').localeCompare(b.title??'','ja'));
 return result;
}
export function getLibraryCategories(tracks){return [...new Set((tracks??[]).map(t=>t.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ja'));}

export function resolveSelectedTracks(tracks,selectedIds){
 const selected=new Set(Array.from(selectedIds??[],String));
 return (tracks??[]).filter(track=>selected.has(String(track.id)));
}
export function toggleSelectedId(selectedIds,id,checked){
 const next=new Set(Array.from(selectedIds??[],String));
 if(checked)next.add(String(id));else next.delete(String(id));
 return next;
}
