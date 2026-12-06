function ytThumb(track){return /^[A-Za-z0-9_-]{11}$/.test(String(track?.id??''))?`https://i.ytimg.com/vi/${encodeURIComponent(track.id)}/mqdefault.jpg`:null;}
export function renderTrackList(container,tracks,{onAdd,onPlay,onFavorite,onPlaylist,onSelect,onDetails,isCard=false,isCurrent=()=>false,isSelected=()=>false}={}){
 container.replaceChildren();container.classList.toggle('track-list-cards',Boolean(isCard));
 if(!tracks.length){const p=document.createElement('p');p.className='empty';p.textContent='該当する曲がありません。';container.append(p);return;}
 for(const track of tracks){
  const row=document.createElement('article');row.className='track-row';row.dataset.trackId=String(track.id);
  const current=Boolean(isCurrent(track.id));row.classList.toggle('is-current-track',current);if(current)row.setAttribute('aria-current','true');
  const selectWrap=document.createElement('label');selectWrap.className='track-select';selectWrap.title='一括操作の対象に選択';
  const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.checked=Boolean(isSelected(track.id));checkbox.setAttribute('aria-label',`${track.title??track.id}を選択`);checkbox.addEventListener('change',()=>onSelect?.(track,checkbox.checked));selectWrap.append(checkbox);
  const thumb=document.createElement('div');thumb.className='track-thumb';const url=ytThumb(track);
  if(url){const img=document.createElement('img');img.loading='lazy';img.alt='';img.src=url;img.onerror=()=>{thumb.textContent='E';thumb.classList.add('thumb-fallback');};thumb.append(img);}else{thumb.textContent='E';thumb.classList.add('thumb-fallback');}
  const info=document.createElement('div');info.className='track-info';const title=document.createElement('strong');title.textContent=track.title??track.id;const meta=document.createElement('span');meta.textContent=`${current?'▶ 再生中 · ':''}${track.category??'カテゴリ未設定'}`;info.append(title,meta);
  const actions=document.createElement('div');actions.className='track-actions';
  const button=(label,cls,fn,aria)=>{const b=document.createElement('button');b.className=cls;b.type='button';b.textContent=label;if(aria)b.setAttribute('aria-label',aria);b.addEventListener('click',fn);return b;};
  actions.append(button('再生','play-button',()=>onPlay?.(track)),button('詳細','add-button',()=>onDetails?.(track)),button('キューへ','add-button',()=>onAdd?.(track)),button(onFavorite?.isFavorite?.(track.id)?'★':'☆','add-button',()=>onFavorite?.(track),'お気に入り切替'),button('＋リスト','add-button',()=>onPlaylist?.(track)));
  row.append(selectWrap,thumb,info,actions);container.append(row);
 }
}
export function renderQueue(container,items,{onRemove,onPlay}={}){container.replaceChildren();if(!items.length){const p=document.createElement('p');p.className='empty';p.textContent='キューは空です。';container.append(p);return;}items.forEach((track,index)=>{const row=document.createElement('article');row.className='queue-row';const info=document.createElement('div');info.className='track-info';const title=document.createElement('strong');title.textContent=track.title;const meta=document.createElement('span');meta.textContent=track.category??'';info.append(title,meta);const actions=document.createElement('div');actions.className='track-actions';const play=document.createElement('button');play.className='play-button';play.type='button';play.textContent='今すぐ再生';play.addEventListener('click',()=>onPlay?.(track,index));const remove=document.createElement('button');remove.className='remove-button';remove.type='button';remove.textContent='削除';remove.addEventListener('click',()=>onRemove?.(index));actions.append(play,remove);row.append(info,actions);container.append(row);});}
