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

const state=createAppState();
const events=new EventBus();
const storage=new StorageService();
const providers=new ProviderManager();
providers.register(new YouTubeProvider());
providers.register(new NicoNicoProvider());
const playback=new PlaybackManager({providers,events});
const status=document.querySelector("#app-status");
const libraryStatus=document.querySelector("#library-status");
const migrationStatus=document.querySelector("#migration-status");

async function loadLibrary(){const response=await fetch("./data/songs.json");if(!response.ok)throw new Error(`songs.json: HTTP ${response.status}`);const data=await response.json();if(!Array.isArray(data))throw new Error("songs.json must contain an array");return data;}

const migration=inspectLegacyData();
state.migration.status=migration.hasLegacyData?"legacy-found":"no-legacy-data";
state.migration.sourceVersion=migration.hasLegacyData?"v4.26":null;
if(migration.hasLegacyData){
  try{const candidate=buildV5DataCandidate(migration);const errors=validateV5Data(candidate);if(errors.length)throw new Error(errors.join(", "));migrationStatus.textContent=`旧データを検出：${Object.keys(migration.found).length}項目。読み取り専用で確認済み。自動移行はまだ実行していません。`;}
  catch(error){migrationStatus.textContent=`旧データの検証で問題を検出：${error.message} 元データは変更していません。`;}
}else migrationStatus.textContent="旧バージョンの保存データは見つかりませんでした。";

const ok=await startApplication({state,events,storage,loadLibrary});
if(ok){status.textContent="新しい基盤の初期化が完了しました（再生機能は未実装）。";libraryStatus.textContent=`楽曲データを読み込みました：${state.library.tracks.length}曲`;}
else{status.textContent="初期化に失敗しました。";libraryStatus.textContent=state.errors.join(" / ");}

// Keep references available for future modules; no provider playback is started here.
export {state,events,storage,providers,playback};
