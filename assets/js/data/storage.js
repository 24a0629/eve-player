const PREFIX = "eve_player_v5_";
export const STORAGE_KEYS = Object.freeze({
  schema: `${PREFIX}schema_version`,
  userData: `${PREFIX}user_data`,
  migrationBackup: `${PREFIX}migration_backup`
});

export class StorageService {
  constructor(storage = globalThis.localStorage) {
    if (!storage) throw new Error("このブラウザではlocalStorageを利用できません。");
    this.storage = storage;
  }

  getRaw(key) { return this.storage.getItem(key); }
  read(key, fallback = null) {
    const raw = this.getRaw(key);
    if (raw === null) return fallback;
    try { return JSON.parse(raw); } catch { return fallback; }
  }
  write(key, value) {
    const serialized = JSON.stringify(value);
    if (serialized === undefined) throw new TypeError("保存できないデータ形式です。");
    this.storage.setItem(key, serialized);
  }
  remove(key) { this.storage.removeItem(key); }
  snapshot(keys) {
    return Object.fromEntries(keys.map(key => [key, this.getRaw(key)]));
  }
  restoreSnapshot(snapshot) {
    // Restore best-effort. Original raw values are retained exactly.
    const failures = [];
    for (const [key, value] of Object.entries(snapshot)) {
      try {
        if (value === null) this.storage.removeItem(key);
        else this.storage.setItem(key, value);
      } catch (error) { failures.push({ key, error }); }
    }
    if (failures.length) throw new AggregateError(failures.map(x => x.error), "保存データのロールバックに失敗しました。");
  }

  /** One localStorage key is the commit point: setItem is atomic for that key. */
  commitUserData(envelope) {
    const serialized = JSON.stringify(envelope);
    if (serialized === undefined) throw new TypeError("保存データをJSON化できません。");
    this.storage.setItem(STORAGE_KEYS.userData, serialized);
    this.storage.setItem(STORAGE_KEYS.schema, String(envelope.schemaVersion));
  }
}
