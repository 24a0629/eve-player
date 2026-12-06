import {createAppState} from "./core/state.js";
import {EventBus} from "./core/events.js";
import {startApplication} from "./core/lifecycle.js";
import {StorageService} from "./data/storage.js";
import {inspectLegacyData,buildV5DataCandidate} from "./data/migration.js";
import {validateV5Data} from "./data/validation.js";
import {ProviderManager} from "./providers/provider-manager.js";
import {YouTubeProvider} from "./providers/youtube.js";
import {NicoNicoProvider} from "./providers/niconico.js";
import {PlaybackManager} from "./playback/playback-manager.js";
import {Catalog} from "./library/catalog.js";
import {renderTrackList,renderQueue} from "./ui/library-ui.js";
const state=createAppState(),events=new EventBus(),storage=new StorageService();
const $=s=>document.querySelector(s);const status=$("#app-status"),libraryStatus=$("#library-status"),migrationStatus=$("#migration-status"),message=$("#player-message"),nowTitle=$("#now-title");
const providers=new ProviderManager();let playback;const youtube=new YouTubeProvider({elementId:"youtube-player",onState:event=>{message.textContent=`YouTube：${event.state}`;if(event.state==="ended")playback?.playNext();},onError:event=>{message.textContent=event.message;events.emit("playback:error",event);}});providers.register(youtube);providers.register(new NicoNicoProvider());
playback=new PlaybackManager({providers,events,onTrackChange:track=>{nowTitle.textContent=track.title;message.textContent="YouTubeで再生を開始しています…";}});
let catalog=new Catalog();let visibleTracks=[];
const queueRender=items=>{renderQueue($("#queue-list"),items,{onRemove:i=>playback.removeFromQueue(i),onPlay:(track,index)=>{playback.removeFromQueue(index);playback.playTrack(track);}});$("#queue-count").textContent=String(items.length);};events.on("queue:changed",queueRender);
async function loadLibrary(){const response=await fetch("./data/songs.json");if(!response.ok)throw new Error(`songs.json: HTTP ${response.status}`);const data=await response.json();if(!Array.isArray(data))throw new Error("songs.json must contain an array");return data;}
const migration=inspectLegacyData();state.migration.status=migration.hasLegacyData?"legacy-found":"no-legacy-data";state.migration.sourceVersion=migration.hasLegacyData?"v4.26":null;
if(migration.hasLegacyData){try{const candidate=buildV5DataCandidate(migration);const errors=validateV5Data(candidate);if(errors.length)throw new Error(errors.join(", "));migrationStatus.textContent=`旧データを検出：${Object.keys(migration.found).length}項目。読み取り専用で確認済み。移行は未実行です。`;}catch(error){migrationStatus.textContent=`旧データの検証で問題を検出：${error.message} 元データは変更していません。`;}}else migrationStatus.textContent="旧バージョンの保存データは見つかりませんでした。";
const ok=await startApplication({state,events,storage,loadLibrary});
if(ok){catalog=new Catalog(state.library.tracks);playback.setCatalog(catalog.tracks);status.textContent="ライブラリと再生画面を初期化しました。YouTube動画は再生できます。";libraryStatus.textContent=`${catalog.count}曲`;visibleTracks=catalog.tracks;renderTrackList($("#track-list"),visibleTracks,{onAdd:track=>playback.enqueue(track),onPlay:track=>playback.playTrack(track)});queueRender([]);}
else{status.textContent="初期化に失敗しました。";libraryStatus.textContent=state.errors.join(" / ");}
$("#search-input").addEventListener("input",e=>{visibleTracks=catalog.search(e.target.value);renderTrackList($("#track-list"),visibleTracks,{onAdd:track=>playback.enqueue(track),onPlay:track=>playback.playTrack(track)});});
$("#clear-queue").addEventListener("click",()=>playback.clearQueue());$("#toggle-play").addEventListener("click",async()=>{const ok=await playback.togglePlayPause();if(!ok)message.textContent="再生できませんでした。動画ID・公開状態・埋め込み許可を確認してください。";});$("#next-track").addEventListener("click",async()=>{const ok=await playback.playNext();if(!ok)message.textContent="次に再生できる曲がありません。";});$("#stop-playback").addEventListener("click",()=>playback.stop());
export {state,events,storage,providers,playback,catalog};
