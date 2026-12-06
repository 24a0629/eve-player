export async function startApplication({ state, events, loadLibrary }) {
  try {
    const tracks = await loadLibrary();
    if (!Array.isArray(tracks)) throw new Error("楽曲データの形式が正しくありません。");
    state.library = { tracks, loaded: true };
    state.lifecycle = "ready";
    events.emit("app:ready", { trackCount: tracks.length });
    return true;
  } catch (error) {
    state.lifecycle = "error";
    state.errors.push(String(error?.message ?? error));
    events.emit("app:error", error);
    return false;
  }
}
