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
    this.data.favorites = this.isFavorite(key) ? this.data.favorites.filter(x => x !== key) : [...this.data.favorites, key];
    this.#save(); return this.isFavorite(key);
  }
  getFavorites() { return this.data.favorites.map(id => this.catalog.get(id)).filter(Boolean); }
  getPlaylists() { return this.data.playlists.map(p => ({ ...p, tracks: p.trackIds.map(id => this.catalog.get(id)).filter(Boolean), missingTrackIds: p.trackIds.filter(id => !this.catalog.has(id)) })); }
  createPlaylist(name) {
    const label = cleanName(name); if (!label) throw new Error('プレイリスト名を入力してください');
    const playlist = { id: globalThis.crypto?.randomUUID?.() ?? `playlist-${Date.now()}-${Math.random().toString(36).slice(2)}`, name: label, trackIds: [] };
    this.data.playlists.push(playlist); this.#save(); return playlist.id;
  }
  renamePlaylist(id, name) { const label = cleanName(name); if (!label) throw new Error('プレイリスト名を入力してください'); const p = this.#find(id); p.name = label; this.#save(); }
  deletePlaylist(id) { this.data.playlists = this.data.playlists.filter(p => p.id !== String(id)); this.#save(); }
  addTrack(id, trackId) { const p = this.#find(id); const key = String(trackId); if (!this.catalog.has(key)) throw new Error('ライブラリに存在しない曲です'); if (!p.trackIds.includes(key)) p.trackIds.push(key); this.#save(); }
  removeTrack(id, trackId) { const p = this.#find(id); p.trackIds = p.trackIds.filter(x => x !== String(trackId)); this.#save(); }
  #find(id) { const p = this.data.playlists.find(item => item.id === String(id)); if (!p) throw new Error('プレイリストが見つかりません'); return p; }
  exportData() { return JSON.stringify(this.data, null, 2); }
  importData(raw) {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.favorites) || !Array.isArray(parsed.playlists)) throw new Error('バックアップ形式が正しくありません');
    const next = { version: 1, favorites: uniqueIds(parsed.favorites), playlists: parsed.playlists.map(p => { if (!p || typeof p.id !== 'string' || typeof p.name !== 'string' || !Array.isArray(p.trackIds)) throw new Error('プレイリストデータが正しくありません'); return { id: p.id, name: cleanName(p.name), trackIds: uniqueIds(p.trackIds) }; }) };
    const previous = this.data; this.data = next; try { this.#save(); } catch (error) { this.data = previous; throw error; }
  }
}
