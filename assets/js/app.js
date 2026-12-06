import { createAppState } from "./core/state.js";
import { EventBus } from "./core/events.js";
import { startApplication } from "./core/lifecycle.js";
import { StorageService, STORAGE_KEYS } from "./data/storage.js";
import { inspectLegacyData, buildV5DataCandidate } from "./data/migration.js";
import { validateV5Data } from "./data/validation.js";
import { ProviderManager } from "./providers/provider-manager.js";
import { YouTubeProvider } from "./providers/youtube.js";
import { NicoNicoProvider } from "./providers/niconico.js";
import { PlaybackManager } from "./playback/playback-manager.js";

const $ = selector => document.querySelector(selector);
const state = createAppState();
const events = new EventBus();
const storage = new StorageService();
const providers = new ProviderManager();
providers.register(new YouTubeProvider());
providers.register(new NicoNicoProvider());
const playback = new PlaybackManager({ providers, events });
const status = $("#app-status");
const libraryStatus = $("#library-status");
const migrationStatus = $("#migration-status");
const migrationButton = $("#migration-button");

async function loadLibrary() {
  const response = await fetch("./data/songs.json");
  if (!response.ok) throw new Error(`songs.json: HTTP ${response.status}`);
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error("songs.json must contain an array");
  return data;
}

let inspection;
try {
  inspection = inspectLegacyData();
  state.migration.status = inspection.hasLegacyData ? "legacy-found" : "no-legacy-data";
  state.migration.sourceVersion = inspection.hasLegacyData ? "v4.26" : null;
  if (inspection.hasLegacyData) {
    const candidate = buildV5DataCandidate(inspection);
    const errors = validateV5Data(candidate);
    if (errors.length) throw new Error(errors.join(", "));
    migrationStatus.textContent = `旧データを検出：${Object.keys(inspection.found).length}項目。内容を確認しました。旧データは変更していません。`;
    migrationButton.hidden = false;
  } else {
    migrationStatus.textContent = "旧バージョンの保存データは見つかりませんでした。";
  }
} catch (error) {
  state.migration.status = "legacy-invalid";
  migrationStatus.textContent = `旧データの確認で問題を検出：${error.message} 元データは変更していません。`;
}

migrationButton?.addEventListener("click", () => {
  try {
    const candidate = buildV5DataCandidate(inspection);
    const errors = validateV5Data(candidate);
    if (errors.length) throw new Error(errors.join(" / "));
    if (storage.read(STORAGE_KEYS.userData) !== null) {
      const proceed = window.confirm("v5.00側に既存データがあります。新しい移行データで置き換えますか？");
      if (!proceed) return;
    }
    const confirmed = window.confirm("v4.26の保存データをv5.00に取り込みます。元のv4.26データは削除しません。続行しますか？");
    if (!confirmed) return;
    // Single envelope key is the data commit point; old v4.26 keys remain untouched.
    storage.commitUserData(candidate);
    state.migration.status = "migrated";
    migrationStatus.textContent = `移行データをv5.00に保存しました（${Object.keys(candidate.userData).length}項目）。v4.26側のデータは保持されています。`;
    migrationButton.disabled = true;
  } catch (error) {
    migrationStatus.textContent = `移行できませんでした：${error.message} 元のv4.26データは変更していません。`;
  }
});

const ok = await startApplication({ state, events, loadLibrary });
if (ok) {
  status.textContent = "新しい基盤の初期化が完了しました（再生機能は未実装）。";
  libraryStatus.textContent = `楽曲データを読み込みました：${state.library.tracks.length}曲`;
} else {
  status.textContent = "初期化に失敗しました。";
  libraryStatus.textContent = state.errors.join(" / ");
}

export { state, events, storage, providers, playback };
