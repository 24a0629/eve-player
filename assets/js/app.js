import {createAppState} from "./core/state.js";
import {EventBus} from "./core/events.js";
import {startApplication} from "./core/lifecycle.js";
import {StorageService} from "./data/storage.js";
import {inspectLegacyData,buildV5DataCandidate,applyMigration} from "./data/migration.js";
import {validateV5Data} from "./data/validation.js";
import {normalizeMigratedUserData,readMigratedUserData} from "./data/user-data.js";
import {ProviderManager} from "./providers/provider-manager.js";
import {YouTubeProvider} from "./providers/youtube.js";
import {NicoNicoProvider} from "./providers/niconico.js";
import {PlaybackManager} from "./playback/playback-manager.js";
import {Catalog} from "./library/catalog.js";
import {renderTrackList,renderQueue} from "./ui/library-ui.js";
const state=createAppState(),events=new EventBus(),storage=new StorageService();
const $=s=>document.querySelector(s);const status=$("#app-status"),libraryStatus=$("#library-status"),migrationStatus=$("#migration-status"),message=$("#player-message"),nowTitle=$("#now-title");
const elapsed=$("#elapsed-time"),duration=$("#duration-time"),seek=$("#seek-slider"),volume=$("#volume-slider");
const providers=new ProviderManager();let playback;let seeking=false;
const formatTime=value=>{const n=Math.max(0,Math.floor(Number(value)||0));return `${Math.floor(n/60)}:${String(n%60).padStart(2,"0")}`;};
const youtube=new YouTubeProvider({elementId:"youtube-player",onState:event=>{if(event.state==="playing")playback?.onProviderState("playing",{provider:"youtube"});if(event.state==="buffering")playback?.onProviderState("buffering",{provider:"youtube"});if(event.state==="paused")playback?.onProviderState("paused",{provider:"youtube"});if(event.state==="ended")playback?.playNext();},onError:event=>{message.textContent=event.message;events.emit("playback:error",event);}});providers.register(youtube);providers.register(new NicoNicoProvider());
playback=new PlaybackManager({providers,events,storage,onTrackChange:track=>{nowTitle.textContent=track.title;message.textContent="動画プレイヤーを読み込んでいます…";seek.value="0";elapsed.textContent="0:00";duration.textContent="0:00";seek.disabled=true;},onStatus:data=>{const labels={playing:"再生中",paused:"一時停止中",stopped:"停止中",ended:"再生終了",loading:"読み込み中",error:"再生エラー"};if(data.status)message.textContent=labels[data.status]??data.status;}});
let catalog=new Catalog();let visibleTracks=[];
const queueRender=items=>{renderQueue($("#queue-list"),items,{onRemove:i=>playback.removeFromQueue(i),onPlay:(track,index)=>{playback.removeFromQueue(index);playback.playTrack(track);}});$("#queue-count").textContent=String(items.length);};events.on("queue:changed",queueRender);
async function loadLibrary(){const response=await fetch("./data/songs.json");if(!response.ok)throw new Error(`songs.json: HTTP ${response.status}`);const data=await response.json();if(!Array.isArray(data))throw new Error("songs.json must contain an array");return data;}
const migration=inspectLegacyData();state.migration.status=migration.hasLegacyData?"legacy-found":"no-legacy-data";state.migration.sourceVersion=migration.hasLegacyData?"v4.26":null;
let migrationCandidate=null;const migrationButton=$("#migration-run");
if(migration.hasLegacyData){try{migrationCandidate=buildV5DataCandidate(migration);const errors=validateV5Data(migrationCandidate);if(errors.length)throw new Error(errors.join(", "));migrationStatus.textContent=`旧データを検出：${Object.keys(migration.found).length}項目・${migration.trackCount??"曲数不明"}曲。検証成功。移行はまだ実行していません。`;migrationButton.hidden=false;}catch(error){migrationStatus.textContent=`旧データの検証で問題を検出：${error.message} 元データは変更していません。`;}}
else migrationStatus.textContent="旧バージョンの保存データは見つかりませんでした。";
migrationButton.addEventListener("click",()=>{if(!migrationCandidate)return;if(!confirm("v4.26のデータをv5.00へ移行します。移行前バックアップを作成し、旧データは削除しません。実行しますか？"))return;try{const result=applyMigration(migrationCandidate,{storage:globalThis.localStorage});migrationStatus.textContent=`移行が完了しました。バックアップ: ${result.backupKey}。旧データはそのまま残しています。ページを再読み込みしてください。`;migrationButton.hidden=true;}catch(error){migrationStatus.textContent=`移行を中止しました：${error.message}`;}});
const ok=await startApplication({state,events,storage,loadLibrary});
if(ok){catalog=new Catalog(state.library.tracks);playback.setCatalog(catalog.tracks);status.textContent="ライブラリと再生画面を初期化しました。YouTube再生に対応しています。";libraryStatus.textContent=`${catalog.count}曲`;visibleTracks=catalog.tracks;renderTrackList($("#track-list"),visibleTracks,{onAdd:track=>playback.enqueue(track),onPlay:track=>playback.playTrack(track)});queueRender(playback.queue);}
else{status.textContent="初期化に失敗しました。";libraryStatus.textContent=state.errors.join(" / ");}
$("#search-input").addEventListener("input",e=>{visibleTracks=catalog.search(e.target.value);renderTrackList($("#track-list"),visibleTracks,{onAdd:track=>playback.enqueue(track),onPlay:track=>playback.playTrack(track)});});
$("#clear-queue").addEventListener("click",()=>playback.clearQueue());$("#toggle-play").addEventListener("click",async()=>{const result=await playback.togglePlayPause();if(!result)message.textContent="再生できませんでした。動画ID・公開状態・埋め込み許可を確認してください。";});$("#next-track").addEventListener("click",async()=>{const result=await playback.playNext();if(!result)message.textContent="次に再生できる曲がありません。";});$("#stop-playback").addEventListener("click",()=>playback.stop());
$("#shuffle-toggle").addEventListener("click",e=>{playback.setShuffle(!playback.shuffleEnabled);e.currentTarget.textContent=`シャッフル ${playback.shuffleEnabled?"ON":"OFF"}`;e.currentTarget.setAttribute("aria-pressed",String(playback.shuffleEnabled));});
$("#repeat-toggle").addEventListener("click",e=>{const modes=["off","all","one"];const next=modes[(modes.indexOf(playback.repeatMode)+1)%modes.length];playback.setRepeatMode(next);e.currentTarget.textContent=`リピート ${{off:"OFF",all:"ALL",one:"ONE"}[next]}`;e.currentTarget.setAttribute("aria-pressed",String(next!=="off"));});
seek.addEventListener("input",()=>{seeking=true;const total=playback.getDuration();if(total>0)elapsed.textContent=formatTime(total*Number(seek.value)/1000);});seek.addEventListener("change",()=>{const total=playback.getDuration();if(total>0)playback.seek(total*Number(seek.value)/1000);seeking=false;});volume.addEventListener("input",()=>playback.setVolume(Number(volume.value)));
let lastStatsTick=Date.now(),listeningRemainder=0;setInterval(()=>{const now=Date.now(),delta=Math.max(0,now-lastStatsTick);if(playback.status==="playing"){listeningRemainder+=delta;const wholeSeconds=Math.floor(listeningRemainder/1000);if(wholeSeconds){playback.addListeningSeconds(wholeSeconds);listeningRemainder-=wholeSeconds*1000;}}lastStatsTick=now;if(!playback.currentProvider||playback.currentProvider.name!=="youtube")return;const total=playback.getDuration(),current=playback.getCurrentTime();if(total>0){seek.disabled=false;seek.max="1000";if(!seeking)seek.value=String(Math.round(current/total*1000));duration.textContent=formatTime(total);if(!seeking)elapsed.textContent=formatTime(current);}},500);
export {state,events,storage,providers,playback,catalog};

const historyList=$("#history-list"),statsSummary=$("#stats-summary");
function renderHistory(){if(!historyList)return;const rows=playback.getHistory();historyList.replaceChildren();if(!rows.length){historyList.textContent="まだ再生履歴はありません。";return;}for(const row of rows.slice(0,20)){const item=document.createElement("div");item.className="history-item";const title=document.createElement("span");title.textContent=row.track.title||row.track.id;const time=document.createElement("time");time.dateTime=row.playedAt;time.textContent=new Date(row.playedAt).toLocaleString("ja-JP");item.append(title,time);historyList.append(item);}}
function renderStats(){if(!statsSummary)return;const v=playback.getStats();statsSummary.textContent=`再生開始 ${v.playCount||0} 回 · 累計再生時間 ${Math.floor((v.totalListeningSeconds||0)/60)} 分`; }
events.on("history:changed",renderHistory);events.on("stats:changed",renderStats);renderHistory();renderStats();


// Restore the legacy collection as a read-only view first. Original v4.26 keys remain untouched.
const favoriteList=$("#favorite-list"),playlistList=$("#playlist-list"),collectionStatus=$("#collection-status"),migrationDataNote=$("#migration-data-note");
function renderMigratedCollection(){
  if(!favoriteList||!playlistList)return;
  const raw=readMigratedUserData();
  if(!raw){favoriteList.textContent="移行済みのお気に入りはありません。";playlistList.textContent="移行済みのプレイリストはありません。";collectionStatus.textContent="未移行";migrationDataNote.textContent="v4.26のデータを移行すると、ここにコレクションが表示されます。";return;}
  const data=normalizeMigratedUserData(raw,catalog.tracks);
  favoriteList.replaceChildren();playlistList.replaceChildren();
  if(!data.favorites.length)favoriteList.textContent="表示できるお気に入りはありません。";
  for(const track of data.favorites){const row=document.createElement("div");row.className="collection-item";const title=document.createElement("span");title.textContent=track.title||track.id;const play=document.createElement("button");play.type="button";play.className="add-button";play.textContent="再生";play.addEventListener("click",()=>playback.playTrack(track));row.append(title,play);favoriteList.append(row);}
  if(!data.playlists.length)playlistList.textContent="プレイリストはありません。";
  for(const list of data.playlists){const row=document.createElement("div");row.className="collection-item";const title=document.createElement("span");title.textContent=list.name;const actions=document.createElement("small");actions.textContent=`${list.tracks.length}曲`+(list.missingTrackIds.length?` · 未照合 ${list.missingTrackIds.length}`:"");row.append(title,actions);playlistList.append(row);}
  collectionStatus.textContent=`${data.favorites.length}お気に入り · ${data.playlists.length}プレイリスト`;
  const missing=data.missingFavoriteIds.length+data.playlists.reduce((n,p)=>n+p.missingTrackIds.length,0);
  migrationDataNote.textContent=`旧設定など ${data.sourceKeys.length} 項目を保持中。${missing?`ライブラリと照合できない曲IDが ${missing} 件あります。元データは保持されています。`:"曲IDの照合に問題はありません。"}`;
}
renderMigratedCollection();
