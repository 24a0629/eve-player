const asId = value => typeof value === 'string' || typeof value === 'number' ? String(value) : value && typeof value.id === 'string' ? value.id : null;

export function normalizeMigratedUserData(raw = {}, catalog = []) {
  const tracks = new Map(catalog.map(track => [String(track.id), track]));
  const favoritesRaw = Array.isArray(raw.favorites) ? raw.favorites : [];
  const favoriteIds = [...new Set(favoritesRaw.map(asId).filter(Boolean))];
  const favorites = favoriteIds.map(id => tracks.get(id)).filter(Boolean);
  const missingFavoriteIds = favoriteIds.filter(id => !tracks.has(id));
  const playlistsRaw = Array.isArray(raw.playlists) ? raw.playlists : [];
  const playlists = playlistsRaw.filter(item => item && typeof item === 'object').map((item, index) => {
    const idsRaw = Array.isArray(item.trackIds) ? item.trackIds : Array.isArray(item.tracks) ? item.tracks : [];
    const ids = [...new Set(idsRaw.map(asId).filter(Boolean))];
    return { id: String(item.id ?? `legacy-playlist-${index}`), name: String(item.name ?? item.title ?? `プレイリスト ${index + 1}`), tracks: ids.map(id => tracks.get(id)).filter(Boolean), missingTrackIds: ids.filter(id => !tracks.has(id)) };
  });
  return { favorites, missingFavoriteIds, playlists, rawSettings: raw.settings && typeof raw.settings === 'object' ? raw.settings : {}, rawTheme: raw.theme ?? null, rawPlayback: raw.playback && typeof raw.playback === 'object' ? raw.playback : {}, rawStatistics: raw.statistics && typeof raw.statistics === 'object' ? raw.statistics : {}, sourceKeys: Object.keys(raw) };
}

export function readMigratedUserData(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem('eve_player_v5_user_data');
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
