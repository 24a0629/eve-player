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
import {QueueStore} from "./library/queue-store.js";
import {renderTrackList,renderQueue} from "./ui/library-ui.js";

const state=createAppState(),events=new EventBus(),storage=new StorageService();
const providers=new ProviderManager();providers.register(new YouTubeProvider());providers.register(new NicoNicoProvider());
const playback=new PlaybackManager({providers,events});
const $=s=>document.querySelector(s);
const status=$("#app-status"),libraryStatus=$("#library-status"),migrationStatus=$("#migration-status");
let catalog=new Catalog();
const queue=new QueueStore({onChange:items=>{renderQueue($("#queue-list"),items,{onRemove:i=>queue.remove(i)});$("#queue-count").textContent=String(items.length);}});
async function loadLibrary(){const response=await fetch("./data/songs.json");if(!response.ok)throw new Error(`songs.json: HTTP ${response.status}`);const data=await response.json();if(!Array.isArray(data))throw new Error("songs.json must contain an array");return data;}
const migration=inspectLegacyData();state.migration.status=migration.hasLegacyData?"legacy-found":"no-legacy-data";state.migration.sourceVersion=migration.hasLegacyData?"v4.26":null;
if(migration.hasLegacyData){try{const candidate=buildV5DataCandidate(migration);const errors=validateV5Data(candidate);if(errors.length)throw new Error(errors.join(", "));migrationStatus.textContent=`旧データを検出：${Object.keys(migration.found).length}項目。読み取り専用で確認済み。移行は未実行です。`;}catch(error){migrationStatus.textContent=`旧データの検証で問題を検出：${error.message} 元データは変更していません。`;}}else migrationStatus.textContent="旧バージョンの保存データは見つかりませんでした。";
const ok=await startApplication({state,events,storage,loadLibrary});
if(ok){catalog=new Catalog(state.library.tracks);status.textContent="ライブラリ基盤を初期化しました。実際の動画再生は次工程です。";libraryStatus.textContent=`楽曲データを読み込みました：${catalog.count}曲`;renderTrackList($("#track-list"),catalog.tracks,{onAdd:track=>queue.add(track)});renderQueue($("#queue-list"),queue.items,{onRemove:i=>queue.remove(i)});}
else{status.textContent="初期化に失敗しました。";libraryStatus.textContent=state.errors.join(" / ");}
$("#search-input").addEventListener("input",e=>renderTrackList($("#track-list"),catalog.search(e.target.value),{onAdd:track=>queue.add(track)}));
$("#clear-queue").addEventListener("click",()=>queue.clear());
$("#play-selected").addEventListener("click",()=>{const message=$("#player-message");message.textContent="再生プロバイダーはまだ接続されていません。次の開発段階でYouTube・ニコニコの実機再生を統合します。";});
export {state,events,storage,providers,playback,catalog,queue};
