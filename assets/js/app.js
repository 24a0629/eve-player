import {createAppState} from "./core/state.js";
import {EventBus} from "./core/events.js";
import {startApplication} from "./core/lifecycle.js";
import {StorageService} from "./data/storage.js";
import {PreferencesStore,THEMES} from "./data/preferences-store.js";
import {inspectLegacyData,buildV5DataCandidate,applyMigration} from "./data/migration.js";
import {validateV5Data} from "./data/validation.js";
import {normalizeMigratedUserData,readMigratedUserData} from "./data/user-data.js";
import {ProviderManager} from "./providers/provider-manager.js";
import {YouTubeProvider} from "./providers/youtube.js";
import {NicoNicoProvider} from "./providers/niconico.js";
import {PlaybackManager} from "./playback/playback-manager.js";
import {Catalog} from "./library/catalog.js";
import {selectLibraryTracks,getLibraryCategories,resolveSelectedTracks,toggleSelectedId} from "./library/library-view.js";
import {CollectionStore} from "./library/collection-store.js";
import {renderTrackList,renderQueue} from "./ui/library-ui.js";
import {applySectionLayout,renderSectionCustomizer,normalizeSectionLayout} from "./ui/layout-customizer.js";
const state=createAppState(),events=new EventBus(),storage=new StorageService(),preferences=new PreferencesStore();
const $=s=>document.querySelector(s);const status=$("#app-status"),libraryStatus=$("#library-status"),migrationStatus=$("#migration-status"),message=$("#player-message"),nowTitle=$("#now-title");
const elapsed=$("#elapsed-time"),duration=$("#duration-time"),seek=$("#seek-slider"),volume=$("#volume-slider");
const providers=new ProviderManager();let playback;let seeking=false;
const formatTime=value=>{const n=Math.max(0,Math.floor(Number(value)||0));return `${Math.floor(n/60)}:${String(n%60).padStart(2,"0")}`;};
function updateArtwork(track){const frame=$("#artwork-frame"),image=$("#artwork-image"),fallback=$("#artwork-fallback");if(!frame||!image||!fallback)return;const id=String(track?.id??"");const isYouTube=/^[A-Za-z0-9_-]{11}$/.test(id);image.hidden=!isYouTube;fallback.hidden=isYouTube;fallback.textContent=(track?.title??"EVE").trim().slice(0,1)||"E";if(isYouTube){image.src=`https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`;image.alt=`${track.title} のサムネイル`;image.onerror=()=>{image.hidden=true;fallback.hidden=false;};}frame.dataset.provider=isYouTube?"youtube":"other";}
const youtube=new YouTubeProvider({elementId:"youtube-player",onState:event=>{if(event.state==="playing")playback?.onProviderState("playing",{provider:"youtube"});if(event.state==="buffering")playback?.onProviderState("buffering",{provider:"youtube"});if(event.state==="paused")playback?.onProviderState("paused",{provider:"youtube"});if(event.state==="ended")playback?.playNext();},onError:event=>{message.textContent=event.message;events.emit("playback:error",event);}});providers.register(youtube);providers.register(new NicoNicoProvider());
playback=new PlaybackManager({providers,events,storage,onTrackChange:track=>{nowTitle.textContent=track.title;updateArtwork(track);message.textContent="動画プレイヤーを読み込んでいます…";seek.value="0";elapsed.textContent="0:00";duration.textContent="0:00";seek.disabled=true;},onStatus:data=>{const labels={playing:"再生中",paused:"一時停止中",stopped:"停止中",ended:"再生終了",loading:"読み込み中",error:"再生エラー"};if(data.status){message.textContent=labels[data.status]??data.status;document.querySelector(".player-panel")?.setAttribute("data-playback-state",data.status);}}});
let catalog=new Catalog();let visibleTracks=[];let collections;let libraryView="list";let selectedTrackIds=new Set();
const initialPreferences=preferences.get();
function applyTheme(name){const theme=THEMES[name]??THEMES.midnight;const root=document.documentElement;for(const [key,value] of Object.entries({bg:theme.bg,panel:theme.panel,panel2:theme.panel2,line:theme.line,text:theme.text,muted:theme.muted,blue:theme.accent,violet:theme.accent2}))root.style.setProperty(`--${key}`,value);document.body.dataset.theme=name;document.querySelector('meta[name="theme-color"]')?.setAttribute("content",theme.bg);const select=$("#theme-select");if(select)select.value=name;}
applyTheme(initialPreferences.appearance.theme);
function applyLayout(name){const valid=["balanced","compact","visual"].includes(name)?name:"balanced";document.body.dataset.layout=valid;const select=$("#layout-select");if(select)select.value=valid;}
applyLayout(initialPreferences.appearance.layout);
function updateSettingsSummary(){const theme=THEMES[document.body.dataset.theme]?.label??"Midnight";const layout={balanced:"Balanced",compact:"Compact",visual:"Visual"}[document.body.dataset.layout]??"Balanced";const node=$("#settings-summary");if(node)node.textContent=`現在の設定：${theme} ／ ${layout}`;}
updateSettingsSummary();
let sectionLayout=applySectionLayout(document.querySelector(".shell"),initialPreferences.appearance.sections);
const saveSectionLayout=value=>{sectionLayout=normalizeSectionLayout(value);applySectionLayout(document.querySelector(".shell"),sectionLayout);preferences.save({appearance:{sections:sectionLayout}});};
renderSectionCustomizer($("#section-customizer"),sectionLayout,{onChange:saveSectionLayout});
$("#reset-section-layout")?.addEventListener("click",()=>saveSectionLayout({visible:null,order:null}));
volume.value=String(initialPreferences.playback.volume);
playback.setVolume(initialPreferences.playback.volume);
playback.setShuffle(initialPreferences.playback.shuffleEnabled);
playback.setRepeatMode(initialPreferences.playback.repeatMode);
$("#shuffle-toggle").textContent=`シャッフル ${playback.shuffleEnabled?"ON":"OFF"}`;
$("#shuffle-toggle").setAttribute("aria-pressed",String(playback.shuffleEnabled));
$("#repeat-toggle").textContent=`リピート ${{off:"OFF",all:"ALL",one:"ONE"}[playback.repeatMode]}`;
$("#repeat-toggle").setAttribute("aria-pressed",String(playback.repeatMode!=="off"));
const trackActions=()=>({onAdd:track=>playback.enqueue(track),onPlay:track=>playback.playTrack(track),onSelect:(track,checked)=>{selectedTrackIds=toggleSelectedId(selectedTrackIds,track.id,checked);updateBulkControls();},onDetails:showTrackDetails,isCurrent:id=>String(playback.current?.id??"")===String(id),isSelected:id=>selectedTrackIds.has(String(id)),onFavorite:track=>{try{collections.toggleFavorite(track.id);renderMigratedCollection();renderLibraryRows();}catch(error){message.textContent=error.message;}},onPlaylist:track=>{const lists=collections.getPlaylists();if(!lists.length){message.textContent="先にプレイリストを作成してください。";return;}const choice=prompt(`追加先の番号を入力してください。\n${lists.map((p,i)=>`${i+1}. ${p.name}`).join("\n")}`);const index=Number(choice)-1;if(Number.isInteger(index)&&lists[index]){collections.addTrack(lists[index].id,track.id);renderMigratedCollection();message.textContent=`「${track.title}」を追加しました。`;}} ,isFavorite:id=>collections?.isFavorite(id)??false});
const queueRender=items=>{renderQueue($("#queue-list"),items,{onRemove:i=>playback.removeFromQueue(i),onMove:(from,to)=>playback.moveQueueItem(from,to),onPlay:(track,index)=>{playback.removeFromQueue(index);playback.playTrack(track);}});$("#queue-count").textContent=String(items.length);};events.on("queue:changed",queueRender);
async function loadLibrary(){const response=await fetch("./data/songs.json");if(!response.ok)throw new Error(`songs.json: HTTP ${response.status}`);const data=await response.json();if(!Array.isArray(data))throw new Error("songs.json must contain an array");return data;}
const migration=inspectLegacyData();state.migration.status=migration.hasLegacyData?"legacy-found":"no-legacy-data";state.migration.sourceVersion=migration.hasLegacyData?"v4.26":null;
let migrationCandidate=null;const migrationButton=$("#migration-run");
if(migration.hasLegacyData){try{migrationCandidate=buildV5DataCandidate(migration);const errors=validateV5Data(migrationCandidate);if(errors.length)throw new Error(errors.join(", "));migrationStatus.textContent=`旧データを検出：${Object.keys(migration.found).length}項目・${migration.trackCount??"曲数不明"}曲。検証成功。移行はまだ実行していません。`;migrationButton.hidden=false;}catch(error){migrationStatus.textContent=`旧データの検証で問題を検出：${error.message} 元データは変更していません。`;}}
else migrationStatus.textContent="旧バージョンの保存データは見つかりませんでした。";
migrationButton.addEventListener("click",()=>{if(!migrationCandidate)return;if(!confirm("v4.26のデータをv5.00へ移行します。移行前バックアップを作成し、旧データは削除しません。実行しますか？"))return;try{const result=applyMigration(migrationCandidate,{storage:globalThis.localStorage});migrationStatus.textContent=`移行が完了しました。バックアップ: ${result.backupKey}。旧データはそのまま残しています。ページを再読み込みしてください。`;migrationButton.hidden=true;}catch(error){migrationStatus.textContent=`移行を中止しました：${error.message}`;}});
const ok=await startApplication({state,events,storage,loadLibrary});
if(ok){catalog=new Catalog(state.library.tracks);playback.setCatalog(catalog.tracks);status.textContent="ライブラリと再生画面を初期化しました。YouTube再生に対応しています。";libraryStatus.textContent=`${catalog.count}曲`;visibleTracks=catalog.tracks;collections=new CollectionStore({storage:globalThis.localStorage,catalog:catalog.tracks});renderLibraryRows();const categorySelect=$("#category-filter");for(const category of getLibraryCategories(catalog.tracks)){const option=document.createElement("option");option.value=category;option.textContent=category;categorySelect.append(option);}queueRender(playback.queue);}
else{status.textContent="初期化に失敗しました。";libraryStatus.textContent=state.errors.join(" / ");}
function renderLibraryRows(){renderTrackList($("#track-list"),visibleTracks,{...trackActions(),isCard:libraryView==="cards"});updateBulkControls();}
function refreshLibrary(){const query=$("#search-input").value;const category=$("#category-filter").value;const sort=$("#sort-select").value;visibleTracks=selectLibraryTracks(catalog.tracks,{query,category,sort});renderLibraryRows();$("#library-status").textContent=`${visibleTracks.length} / ${catalog.count}曲`;}
function updateBulkControls(){const count=resolveSelectedTracks(catalog.tracks,selectedTrackIds).length;const label=$("#selection-count");if(label)label.textContent=`${count}曲を選択中`;const add=$("#bulk-add-queue");if(add)add.disabled=count===0;const clear=$("#clear-selection");if(clear)clear.disabled=count===0;const all=$("#select-visible");if(all)all.textContent=visibleTracks.length&&visibleTracks.every(t=>selectedTrackIds.has(String(t.id)))?"表示中を全解除":"表示中を全選択";}
function showTrackDetails(track){const panel=$("#track-details");if(!panel)return;panel.hidden=false;$("#detail-title").textContent=track.title??"タイトル不明";$("#detail-id").textContent=String(track.id);$("#detail-category").textContent=track.category??"未設定";const youtubeId=/^[A-Za-z0-9_-]{11}$/.test(String(track.id));$("#detail-provider").textContent=youtubeId?"YouTube":"NicoNico / その他";const link=$("#detail-open-link");if(youtubeId){link.href=`https://www.youtube.com/watch?v=${encodeURIComponent(track.id)}`;link.hidden=false;}else{link.removeAttribute("href");link.hidden=true;}panel.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"nearest"});}
$("#search-input").addEventListener("input",refreshLibrary);$("#category-filter").addEventListener("change",refreshLibrary);$("#sort-select").addEventListener("change",refreshLibrary);
$("#view-list").addEventListener("click",()=>{libraryView="list";$("#view-list").setAttribute("aria-pressed","true");$("#view-cards").setAttribute("aria-pressed","false");refreshLibrary();});$("#view-cards").addEventListener("click",()=>{libraryView="cards";$("#view-list").setAttribute("aria-pressed","false");$("#view-cards").setAttribute("aria-pressed","true");refreshLibrary();});
$("#select-visible")?.addEventListener("click",()=>{const allVisible=visibleTracks.length&&visibleTracks.every(t=>selectedTrackIds.has(String(t.id)));for(const track of visibleTracks)selectedTrackIds=toggleSelectedId(selectedTrackIds,track.id,!allVisible);renderLibraryRows();});
$("#clear-selection")?.addEventListener("click",()=>{selectedTrackIds.clear();renderLibraryRows();});
$("#bulk-add-queue")?.addEventListener("click",()=>{const selected=resolveSelectedTracks(catalog.tracks,selectedTrackIds);for(const track of selected)playback.enqueue(track);message.textContent=`${selected.length}曲をNEXT UPに追加しました。`;selectedTrackIds.clear();renderLibraryRows();});
$("#close-track-details")?.addEventListener("click",()=>{$("#track-details").hidden=true;});
events.on("playback:track",()=>renderLibraryRows());events.on("playback:status",()=>renderLibraryRows());
$("#clear-queue").addEventListener("click",()=>playback.clearQueue());$("#toggle-play").addEventListener("click",async()=>{const result=await playback.togglePlayPause();if(!result)message.textContent="再生できませんでした。動画ID・公開状態・埋め込み許可を確認してください。";});$("#next-track").addEventListener("click",async()=>{const result=await playback.playNext();if(!result)message.textContent="次に再生できる曲がありません。";});$("#stop-playback").addEventListener("click",()=>playback.stop());
$("#shuffle-toggle").addEventListener("click",e=>{playback.setShuffle(!playback.shuffleEnabled);preferences.save({playback:{...preferences.get().playback,shuffleEnabled:playback.shuffleEnabled}});e.currentTarget.textContent=`シャッフル ${playback.shuffleEnabled?"ON":"OFF"}`;e.currentTarget.setAttribute("aria-pressed",String(playback.shuffleEnabled));});
$("#repeat-toggle").addEventListener("click",e=>{const modes=["off","all","one"];const next=modes[(modes.indexOf(playback.repeatMode)+1)%modes.length];playback.setRepeatMode(next);preferences.save({playback:{...preferences.get().playback,repeatMode:next}});e.currentTarget.textContent=`リピート ${{off:"OFF",all:"ALL",one:"ONE"}[next]}`;e.currentTarget.setAttribute("aria-pressed",String(next!=="off"));});
seek.addEventListener("input",()=>{seeking=true;const total=playback.getDuration();if(total>0)elapsed.textContent=formatTime(total*Number(seek.value)/1000);});seek.addEventListener("change",()=>{const total=playback.getDuration();if(total>0)playback.seek(total*Number(seek.value)/1000);seeking=false;});volume.addEventListener("input",()=>playback.setVolume(Number(volume.value)));volume.addEventListener("change",()=>preferences.save({playback:{...preferences.get().playback,volume:Number(volume.value)}}));
$("#theme-select")?.addEventListener("change",e=>{const theme=THEMES[e.target.value]?e.target.value:"midnight";applyTheme(theme);preferences.save({appearance:{theme}});updateSettingsSummary();message.textContent=`テーマを ${THEMES[theme].label} に変更しました。`;});
$("#layout-select")?.addEventListener("change",e=>{const layout=["balanced","compact","visual"].includes(e.target.value)?e.target.value:"balanced";applyLayout(layout);preferences.save({appearance:{layout}});updateSettingsSummary();message.textContent=`レイアウトを ${layout} に変更しました。`;});

$("#reset-appearance")?.addEventListener("click",()=>{applyTheme("midnight");applyLayout("balanced");preferences.save({appearance:{theme:"midnight",layout:"balanced"}});updateSettingsSummary();message.textContent="テーマとレイアウトを初期設定に戻しました。";});
$("#import-legacy-preferences")?.addEventListener("click",()=>{const raw=readMigratedUserData();if(!raw){message.textContent="取り込める旧設定がありません。";return;}if(!confirm("旧設定・再生設定を新しい設定領域へ取り込みます。元データは変更しません。実行しますか？"))return;try{const result=preferences.importLegacy(raw);volume.value=String(result.preferences.playback.volume);playback.setVolume(result.preferences.playback.volume);playback.setShuffle(result.preferences.playback.shuffleEnabled);playback.setRepeatMode(result.preferences.playback.repeatMode);applyTheme(preferences.get().appearance.theme);updateSettingsSummary();message.textContent=`旧設定を取り込みました（対象: ${result.sourceKeys.join("・")||"設定項目なし"}）。旧テーマ値は保持し、現在のテーマは維持しました。`;}catch(error){message.textContent=`設定を取り込めませんでした：${error.message}`;}});
let lastStatsTick=Date.now(),listeningRemainder=0;setInterval(()=>{const now=Date.now(),delta=Math.max(0,now-lastStatsTick);if(playback.status==="playing"){listeningRemainder+=delta;const wholeSeconds=Math.floor(listeningRemainder/1000);if(wholeSeconds){playback.addListeningSeconds(wholeSeconds);listeningRemainder-=wholeSeconds*1000;}}lastStatsTick=now;if(!playback.currentProvider||playback.currentProvider.name!=="youtube")return;const total=playback.getDuration(),current=playback.getCurrentTime();if(total>0){seek.disabled=false;seek.max="1000";if(!seeking)seek.value=String(Math.round(current/total*1000));duration.textContent=formatTime(total);if(!seeking)elapsed.textContent=formatTime(current);}},500);
export {state,events,storage,providers,playback,catalog,preferences};

const historyList=$("#history-list"),statsSummary=$("#stats-summary");
function renderHistory(){if(!historyList)return;const rows=playback.getHistory();historyList.replaceChildren();if(!rows.length){historyList.textContent="まだ再生履歴はありません。";return;}for(const row of rows.slice(0,20)){const item=document.createElement("div");item.className="history-item";const title=document.createElement("span");title.textContent=row.track.title||row.track.id;const time=document.createElement("time");time.dateTime=row.playedAt;time.textContent=new Date(row.playedAt).toLocaleString("ja-JP");item.append(title,time);historyList.append(item);}}
function renderStats(){if(!statsSummary)return;const v=playback.getStats();statsSummary.textContent=`再生開始 ${v.playCount||0} 回 · 累計再生時間 ${Math.floor((v.totalListeningSeconds||0)/60)} 分`; }
events.on("history:changed",renderHistory);events.on("stats:changed",renderStats);renderHistory();renderStats();


// Restore the legacy collection as a read-only view first. Original v4.26 keys remain untouched.
const favoriteList=$("#favorite-list"),playlistList=$("#playlist-list"),collectionStatus=$("#collection-status"),migrationDataNote=$("#migration-data-note");
function renderMigratedCollection(){
  if(!favoriteList||!playlistList)return;
  const raw=readMigratedUserData();
  const migrated=raw?normalizeMigratedUserData(raw,catalog.tracks):null;
  const favorites=collections?collections.getFavorites():[];
  const allFavorites=[...new Map([...(migrated?.favorites??[]),...favorites].map(t=>[String(t.id),t])).values()];
  favoriteList.replaceChildren();
  if(!allFavorites.length)favoriteList.textContent="お気に入りはまだありません。";
  for(const track of allFavorites){const row=document.createElement("div");row.className="collection-item";const title=document.createElement("span");title.textContent=track.title||track.id;const actions=document.createElement("div");actions.className="track-actions";const play=document.createElement("button");play.className="play-button";play.textContent="再生";play.addEventListener("click",()=>playback.playTrack(track));actions.append(play);if(collections?.isFavorite(track.id)){const remove=document.createElement("button");remove.className="remove-button";remove.textContent="解除";remove.addEventListener("click",()=>{collections.toggleFavorite(track.id);renderMigratedCollection();});actions.append(remove);}row.append(title,actions);favoriteList.append(row);}
  playlistList.replaceChildren();
  const lists=collections?collections.getPlaylists():[];
  const legacyLists=migrated?.playlists??[];
  if(!lists.length&&!legacyLists.length)playlistList.textContent="プレイリストはまだありません。";
  for(const list of lists){const group=document.createElement("div");group.className="playlist-group";const head=document.createElement("div");head.className="collection-item";const title=document.createElement("strong");title.textContent=list.name;const controls=document.createElement("div");controls.className="track-actions";const addAll=document.createElement("button");addAll.className="add-button";addAll.textContent="全曲をNEXT UPへ";addAll.disabled=list.tracks.length===0;addAll.addEventListener("click",()=>{const count=playback.enqueueMany(list.tracks);message.textContent=`「${list.name}」から${count}曲をNEXT UPへ追加しました。`;});const playList=document.createElement("button");playList.className="play-button";playList.textContent="このリストを再生";playList.disabled=list.tracks.length===0;playList.addEventListener("click",async()=>{if(playback.queue.length&&!confirm("現在のNEXT UPを置き換えて、このプレイリストを再生しますか？"))return;const [first,...rest]=list.tracks;playback.replaceQueue(rest);const ok=await playback.playTrack(first);message.textContent=ok?`「${list.name}」を再生キューに設定しました。`:`「${list.name}」の再生を開始できませんでした。`;});controls.append(addAll,playList);const rename=document.createElement("button");rename.className="add-button";rename.textContent="名前変更";rename.addEventListener("click",()=>{const name=prompt("新しいプレイリスト名",list.name);if(name!==null){try{collections.renamePlaylist(list.id,name);renderMigratedCollection();}catch(e){message.textContent=e.message;}}});const del=document.createElement("button");del.className="remove-button";del.textContent="削除";del.addEventListener("click",()=>{if(confirm(`「${list.name}」を削除しますか？`)){collections.deletePlaylist(list.id);renderMigratedCollection();}});controls.append(rename,del);head.append(title,controls);group.append(head);
    for(const track of list.tracks){const item=document.createElement("div");item.className="collection-item";const name=document.createElement("span");name.textContent=track.title;const buttons=document.createElement("div");buttons.className="track-actions";const play=document.createElement("button");play.className="play-button";play.textContent="再生";play.addEventListener("click",()=>playback.playTrack(track));const remove=document.createElement("button");remove.className="remove-button";remove.textContent="削除";remove.addEventListener("click",()=>{collections.removeTrack(list.id,track.id);renderMigratedCollection();});buttons.append(play,remove);item.append(name,buttons);group.append(item);}
    playlistList.append(group);
  }
  for(const list of legacyLists){
    if(lists.some(current=>current.id===list.id))continue;
    const group=document.createElement("div");group.className="playlist-group legacy-playlist";
    const head=document.createElement("div");head.className="collection-item";
    const title=document.createElement("strong");title.textContent=`${list.name}（旧データ・未取込）`;
    const meta=document.createElement("span");meta.className="hint";meta.textContent=`${list.tracks.length}曲 · 未照合 ${list.missingTrackIds.length}曲`;
    head.append(title,meta);group.append(head);
    for(const track of list.tracks){const item=document.createElement("div");item.className="collection-item";const name=document.createElement("span");name.textContent=track.title||track.id;const play=document.createElement("button");play.className="play-button";play.textContent="再生";play.addEventListener("click",()=>playback.playTrack(track));item.append(name,play);group.append(item);}
    playlistList.append(group);
  }
  if(migrated){collectionStatus.textContent=`お気に入り ${allFavorites.length} · プレイリスト ${lists.length+legacyLists.filter(p=>!lists.some(x=>x.id===p.id)).length}`;const missing=migrated.missingFavoriteIds.length+migrated.playlists.reduce((n,p)=>n+p.missingTrackIds.length,0);migrationDataNote.textContent=`旧データ ${migrated.sourceKeys.length} 項目を保持中。${missing?`旧データ内の未照合曲ID ${missing} 件。`:"旧データの曲ID照合に問題はありません。"}`;}else{collectionStatus.textContent=`お気に入り ${allFavorites.length} · プレイリスト ${lists.length}`;migrationDataNote.textContent="新しいコレクションはこのブラウザに保存されます。";}
}
renderMigratedCollection();
$("#import-legacy-collections")?.addEventListener("click",()=>{
  const raw=readMigratedUserData();
  if(!raw){message.textContent="取り込める旧コレクションがありません。";return;}
  if(!confirm("旧v4.26のお気に入り・プレイリストを新しいコレクションへ追加します。既存の新コレクションは残し、旧データも削除しません。実行しますか？"))return;
  try{const result=collections.importLegacyData(raw);renderMigratedCollection();message.textContent=`旧コレクションを取り込みました（お気に入り +${result.favoritesAdded}・プレイリスト +${result.playlistsAdded}）。`;}
  catch(error){message.textContent=`取り込めませんでした：${error.message}`;}
});
$("#create-playlist")?.addEventListener("click",()=>{const name=prompt("プレイリスト名");if(name!==null){try{collections.createPlaylist(name);renderMigratedCollection();}catch(e){message.textContent=e.message;}}});
$("#export-collections")?.addEventListener("click",()=>{const blob=new Blob([collections.exportData()],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="eve-player-collections.json";a.click();URL.revokeObjectURL(url);});
$("#import-collections")?.addEventListener("change",async e=>{const file=e.target.files?.[0];if(!file)return;try{collections.importData(await file.text());renderMigratedCollection();message.textContent="コレクションを復元しました。";}catch(error){message.textContent=`復元できませんでした：${error.message}`;}finally{e.target.value="";}});
