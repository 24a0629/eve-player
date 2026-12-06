export function renderTrackList(container,tracks,{onAdd}={}){
  container.replaceChildren();
  if(!tracks.length){const p=document.createElement('p');p.className='empty';p.textContent='曲が見つかりませんでした。';container.append(p);return;}
  const fragment=document.createDocumentFragment();
  for(const track of tracks){
    const row=document.createElement('article');row.className='track-row';
    const info=document.createElement('div');info.className='track-info';
    const title=document.createElement('strong');title.textContent=track.title||'タイトル不明';
    const meta=document.createElement('span');meta.textContent=`${track.category||'未分類'} · ${track.id}`;
    info.append(title,meta);
    const add=document.createElement('button');add.type='button';add.className='add-button';add.textContent='キューに追加';add.addEventListener('click',()=>onAdd?.(track));
    row.append(info,add);fragment.append(row);
  }
  container.append(fragment);
}
export function renderQueue(container,tracks,{onRemove}={}){
  container.replaceChildren();
  if(!tracks.length){const p=document.createElement('p');p.className='empty';p.textContent='キューは空です。';container.append(p);return;}
  tracks.forEach((track,index)=>{const row=document.createElement('article');row.className='queue-row';const label=document.createElement('span');label.textContent=`${index+1}. ${track.title||'タイトル不明'}`;const remove=document.createElement('button');remove.type='button';remove.className='remove-button';remove.textContent='削除';remove.setAttribute('aria-label',`${track.title}をキューから削除`);remove.addEventListener('click',()=>onRemove?.(index));row.append(label,remove);container.append(row);});
}
