import { LEGACY_KEYS } from "./legacy-map.js";
import { validateV5Data } from "./validation.js";

const RAW_VALUE_KEYS = new Set(["theme", "smartSort", "playlistSort", "niconicoMigration"]);

export function inspectLegacyData(storage = globalThis.localStorage) {
  const found = {};
  const problems = [];
  for (const [name, key] of Object.entries(LEGACY_KEYS)) {
    let raw;
    try { raw = storage.getItem(key); }
    catch { problems.push({ key, reason: "storage-read-failed" }); continue; }
    if (raw === null) continue;
    if (RAW_VALUE_KEYS.has(name)) { found[name] = raw; continue; }
    try { found[name] = JSON.parse(raw); }
    catch { problems.push({ key, reason: "invalid-json" }); }
  }
  const trackData = found.tracks;
  const tracks = Array.isArray(trackData) ? trackData : (Array.isArray(trackData?.songs) ? trackData.songs : null);
  if (trackData !== undefined && !tracks) problems.push({ key: LEGACY_KEYS.tracks, reason: "invalid-track-container" });
  if (tracks) {
    const ids = new Set();
    for (const track of tracks) {
      if (!track || typeof track.id !== "string" || !track.id.trim()) problems.push({ key: LEGACY_KEYS.tracks, reason: "invalid-track-id" });
      else if (ids.has(track.id)) problems.push({ key: LEGACY_KEYS.tracks, reason: "duplicate-track-id", id: track.id });
      else ids.add(track.id);
    }
  }
  return { found, problems, hasLegacyData: Object.keys(found).length > 0, trackCount: tracks?.length ?? null };
}

export function buildV5DataCandidate(inspection) {
  if (!inspection?.hasLegacyData) throw new Error("移行対象の旧データがありません。");
  if (inspection.problems.length) throw new Error("旧データに検証エラーがあります。元データは変更していません。");
  const candidate = {
    schemaVersion: 1,
    importedFrom: "v4.26",
    migratedAt: new Date().toISOString(),
    userData: structuredClone(inspection.found)
  };
  const errors = validateV5Data(candidate);
  if (errors.length) throw new Error(`移行データの検証に失敗しました：${errors.join(" / ")}`);
  return candidate;
}
