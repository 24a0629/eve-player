const KEY = 'eve_player_v5_collections';
const cleanName = value => String(value ?? '').trim().slice(0, 60);
const uniqueIds = values => [...new Set((Array.isArray(values) ? values : []).map(v => String(v)).filter(Boolean))];

export class CollectionStore {
  constructor({ storage = globalThis.localStorage, catalog = [] } = {}) {
    this.storage = storage;
    this.catalog = new Map(catalog.map(track => [String(track.id), track]));
    this.data = this.#read();
  }
  #read() {
    try {
      const parsed = JSON.parse(this.storage?.getItem(KEY) || 'null');
      if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.favorites) || !Array.isArray(parsed.playlists)) return { version: 1, favorites: [], playlists: [] };
      return { version: 1, favorites: uniqueIds(parsed.favorites), playlists: parsed.playlists.filter(p => p && typeof p.id === 'string' && typeof p.name === 'string').map(p => ({ id: p.id, name: cleanName(p.name), trackIds: uniqueIds(p.trackIds) })) };
    } catch { return { version: 1, favorites: [], playlists: [] }; }
  }
  #save() { this.storage?.setItem(KEY, JSON.stringify(this.data)); }
  setCatalog(catalog) { this.catalog = new Map(catalog.map(track => [String(track.id), track])); }
  isFavorite(id) { return this.data.favorites.includes(String(id)); }
  toggleFavorite(id) {
    const key = String(id);
    if (!this.catalog.has(key)) throw new Error('ライブラリに存在しない曲です');
    const next = !this.isFavorite(key);
    this.setFavorite(key, next);
    return next;
  }
  setFavorite(id, enabled) {
    const key = String(id);
    if (!this.catalog.has(key)) throw new Error('ライブラリに存在しない曲です');
    const previous = [...this.data.favorites];
    this.data.favorites = enabled
      ? uniqueIds([...this.data.favorites, key])
      : this.data.favorites.filter(item => item !== key);
    try { this.#save(); } catch (error) { this.data.favorites = previous; throw error; }
    return this.isFavorite(key);
  }
  addFavorites(trackIds) {
    if (!Array.isArray(trackIds)) throw new Error('お気に入りに追加する曲を指定してください');
    const requested = uniqueIds(trackIds);
    if (requested.some(id => !this.catalog.has(id))) throw new Error('ライブラリに存在しない曲が含まれています');
    const previous = [...this.data.favorites];
    const existing = new Set(previous);
    const added = requested.filter(id => !existing.has(id));
    this.data.favorites = [...previous, ...added];
    try { this.#save(); } catch (error) { this.data.favorites = previous; throw error; }
    return { addedCount: added.length, skippedCount: requested.length - added.length };
  }
  removeFavorites(trackIds) {
    if (!Array.isArray(trackIds)) throw new Error('お気に入りから削除する曲を指定してください');
    const remove = new Set(uniqueIds(trackIds));
    const previous = [...this.data.favorites];
    this.data.favorites = previous.filter(id => !remove.has(id));
    const removedCount = previous.length - this.data.favorites.length;
    try { this.#save(); } catch (error) { this.data.favorites = previous; throw error; }
    return removedCount;
  }
  getFavorites() { return this.data.favorites.map(id => this.catalog.get(id)).filter(Boolean); }
  getPlaylists() { return this.data.playlists.map(p => ({ ...p, tracks: p.trackIds.map(id => this.catalog.get(id)).filter(Boolean), missingTrackIds: p.trackIds.filter(id => !this.catalog.has(id)) })); }
  getPlaylistSummary(id) { const playlist = this.#find(id); const availableTrackCount = playlist.trackIds.filter(trackId => this.catalog.has(trackId)).length; const missingTrackCount = playlist.trackIds.length - availableTrackCount; return { totalTrackCount: playlist.trackIds.length, availableTrackCount, missingTrackCount, isEmpty: playlist.trackIds.length === 0 }; }
  createPlaylist(name) {
    return this.createPlaylistFromIds(name, []);
  }
  createPlaylistFromIds(name, trackIds) {
    const label = cleanName(name);
    if (!label) throw new Error('プレイリスト名を入力してください');
    if (!Array.isArray(trackIds) || trackIds.length > 10000) throw new Error('プレイリストの曲数が上限を超えています');
    const playlist = { id: globalThis.crypto?.randomUUID?.() ?? `playlist-${Date.now()}-${Math.random().toString(36).slice(2)}`, name: label, trackIds: uniqueIds(trackIds) };
    this.data.playlists.push(playlist);
    try { this.#save(); } catch (error) { this.data.playlists.pop(); throw error; }
    return playlist.id;
  }
  renamePlaylist(id, name) { const label = cleanName(name); if (!label) throw new Error('プレイリスト名を入力してください'); const p = this.#find(id); const previous = p.name; p.name = label; try { this.#save(); } catch (error) { p.name = previous; throw error; } }
  duplicatePlaylist(id, name) {
    const source = this.#find(id);
    const label = cleanName(name ?? `${source.name} のコピー`);
    if (!label) throw new Error('プレイリスト名を入力してください');
    return this.createPlaylistFromIds(label, source.trackIds);
  }
  removeTracks(id, trackIds) {
    if (!Array.isArray(trackIds)) throw new Error('削除する曲を指定してください');
    const playlist = this.#find(id), remove = new Set(uniqueIds(trackIds));
    const previous = [...playlist.trackIds];
    playlist.trackIds = previous.filter(trackId => !remove.has(trackId));
    const removed = previous.length - playlist.trackIds.length;
    try { this.#save(); } catch (error) { playlist.trackIds = previous; throw error; }
    return removed;
  }
  moveTracks(sourceId, destinationId, trackIds) {
    if (!Array.isArray(trackIds)) throw new Error('移動する曲を指定してください');
    const source = this.#find(sourceId), destination = this.#find(destinationId);
    if (source.id === destination.id) throw new Error('移動元と移動先は別のプレイリストにしてください');
    const selected = new Set(uniqueIds(trackIds));
    const moving = source.trackIds.filter(trackId => selected.has(trackId));
    if (!moving.length) return 0;
    const previousSource = [...source.trackIds], previousDestination = [...destination.trackIds];
    source.trackIds = source.trackIds.filter(trackId => !selected.has(trackId));
    destination.trackIds = uniqueIds([...destination.trackIds, ...moving]);
    try { this.#save(); } catch (error) { source.trackIds = previousSource; destination.trackIds = previousDestination; throw error; }
    return moving.length;
  }
  deletePlaylist(id) { const previous = this.data.playlists; this.data.playlists = previous.filter(p => p.id !== String(id)); try { this.#save(); } catch (error) { this.data.playlists = previous; throw error; } }
  addTrack(id, trackId) { return this.addTracks(id, [trackId]); }
  addTracks(id, trackIds) {
    if (!Array.isArray(trackIds)) throw new Error('追加する曲を指定してください');
    const playlist = this.#find(id);
    const requested = uniqueIds(trackIds);
    if (requested.some(trackId => !this.catalog.has(trackId))) throw new Error('ライブラリに存在しない曲が含まれています');
    const previous = [...playlist.trackIds];
    const existing = new Set(previous);
    const added = requested.filter(trackId => !existing.has(trackId));
    playlist.trackIds = [...previous, ...added];
    try { this.#save(); } catch (error) { playlist.trackIds = previous; throw error; }
    return { addedCount: added.length, skippedCount: requested.length - added.length };
  }
  removeTrack(id, trackId) { return this.removeTracks(id, [trackId]); }
  moveTrack(id, fromIndex, toIndex) {
    const p = this.#find(id);
    const from = Number(fromIndex), to = Number(toIndex);
    if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0 || from >= p.trackIds.length || to >= p.trackIds.length) return false;
    if (from === to) return true;
    const previous = [...p.trackIds];
    const [trackId] = p.trackIds.splice(from, 1);
    p.trackIds.splice(to, 0, trackId);
    try { this.#save(); } catch (error) { p.trackIds = previous; throw error; }
    return true;
  }
  movePlaylist(id, toIndex) {
    const fromIndex = this.data.playlists.findIndex(item => item.id === String(id));
    const targetIndex = Number(toIndex);
    if (fromIndex < 0) throw new Error('プレイリストが見つかりません');
    if (!Number.isInteger(targetIndex) || targetIndex < 0 || targetIndex >= this.data.playlists.length) return false;
    if (fromIndex === targetIndex) return true;
    const previous = [...this.data.playlists];
    const [playlist] = this.data.playlists.splice(fromIndex, 1);
    this.data.playlists.splice(targetIndex, 0, playlist);
    try { this.#save(); } catch (error) { this.data.playlists = previous; throw error; }
    return true;
  }
  comparePlaylists(leftId, rightId) {
    const left = this.#find(leftId), right = this.#find(rightId);
    if (left.id === right.id) throw new Error('別々のプレイリストを指定してください');
    const rightIds = new Set(right.trackIds), leftIds = new Set(left.trackIds);
    const commonIds = left.trackIds.filter(id => rightIds.has(id));
    const leftOnlyIds = left.trackIds.filter(id => !rightIds.has(id));
    const rightOnlyIds = right.trackIds.filter(id => !leftIds.has(id));
    const resolve = ids => ids.map(id => ({ id, title: this.catalog.get(id)?.title ?? null, available: this.catalog.has(id) }));
    return {
      left: { id: left.id, name: left.name, totalCount: left.trackIds.length },
      right: { id: right.id, name: right.name, totalCount: right.trackIds.length },
      common: resolve(commonIds), leftOnly: resolve(leftOnlyIds), rightOnly: resolve(rightOnlyIds),
      counts: { common: commonIds.length, leftOnly: leftOnlyIds.length, rightOnly: rightOnlyIds.length }
    };
  }
  #find(id) { const p = this.data.playlists.find(item => item.id === String(id)); if (!p) throw new Error('プレイリストが見つかりません'); return p; }
  importLegacyData(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('旧データ形式が正しくありません');
    const toId = value => typeof value === 'string' || typeof value === 'number' ? String(value) : value && typeof value.id === 'string' ? value.id : null;
    const favoriteIds = uniqueIds((Array.isArray(raw.favorites) ? raw.favorites : []).map(toId).filter(Boolean));
    const legacyPlaylists = Array.isArray(raw.playlists) ? raw.playlists : [];
    if (legacyPlaylists.length > 500) throw new Error('プレイリスト数が上限を超えています');
    const incoming = legacyPlaylists.map((item, index) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('旧プレイリストデータが正しくありません');
      const id = String(item.id ?? `legacy-playlist-${index}`);
      const name = cleanName(item.name ?? item.title ?? `プレイリスト ${index + 1}`);
      const sourceIds = Array.isArray(item.trackIds) ? item.trackIds : Array.isArray(item.tracks) ? item.tracks : [];
      if (!id || !name || sourceIds.length > 10000) throw new Error('旧プレイリストのID・名前・曲数を確認してください');
      return { id, name, trackIds: uniqueIds(sourceIds.map(toId).filter(Boolean)) };
    });
    const next = { version: 1, favorites: uniqueIds([...this.data.favorites, ...favoriteIds]), playlists: this.data.playlists.map(p => ({ ...p, trackIds: [...p.trackIds] })) };
    for (const legacy of incoming) { const existing = next.playlists.find(p => p.id === legacy.id); if (existing) existing.trackIds = uniqueIds([...existing.trackIds, ...legacy.trackIds]); else next.playlists.push(legacy); }
    const previous = this.data; this.data = next;
    try { this.#save(); } catch (error) { this.data = previous; throw error; }
    return { favoritesAdded: next.favorites.length - previous.favorites.length, playlistsAdded: incoming.filter(p => !previous.playlists.some(old => old.id === p.id)).length };
  }
  exportData() { return JSON.stringify(this.data, null, 2); }
  importData(raw) {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.favorites) || !Array.isArray(parsed.playlists)) throw new Error('バックアップ形式が正しくありません');
    if (parsed.playlists.length > 500 || parsed.favorites.length > 50000) throw new Error('データ件数が上限を超えています'); const seen = new Set(); const next = { version: 1, favorites: uniqueIds(parsed.favorites), playlists: parsed.playlists.map(p => { if (!p || typeof p.id !== 'string' || !p.id.trim() || typeof p.name !== 'string' || !cleanName(p.name) || !Array.isArray(p.trackIds) || p.trackIds.length > 10000 || seen.has(p.id)) throw new Error('プレイリストデータが正しくありません'); seen.add(p.id); return { id: p.id, name: cleanName(p.name), trackIds: uniqueIds(p.trackIds) }; }) };
    const previous = this.data; this.data = next; try { this.#save(); } catch (error) { this.data = previous; throw error; }
  }
}
