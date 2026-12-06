const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);

export function validateV5Data(value) {
  const errors = [];
  if (!isObject(value)) return ["root-not-object"];
  if (value.schemaVersion !== 1) errors.push("unsupported-schema-version");
  if (typeof value.importedFrom !== "string" || !value.importedFrom) errors.push("invalid-import-source");
  if (!isObject(value.userData)) errors.push("user-data-not-object");
  if (isObject(value.userData)) {
    const tracksValue = value.userData.tracks;
    const tracks = Array.isArray(tracksValue) ? tracksValue : (Array.isArray(tracksValue?.songs) ? tracksValue.songs : null);
    if (tracksValue !== undefined && !tracks) errors.push("tracks-not-array");
    if (tracks) {
      const ids = new Set();
      tracks.forEach((track, index) => {
        if (!isObject(track) || typeof track.id !== "string" || !track.id.trim()) errors.push(`invalid-track-${index}-id`);
        else if (ids.has(track.id)) errors.push(`duplicate-track-id-${track.id}`);
        else ids.add(track.id);
      });
    }
    for (const name of ["favorites", "history", "queue", "savedQueues", "playlists", "folders", "notes", "smartRules"]) {
      const item = value.userData[name];
      if (item !== undefined && !Array.isArray(item) && !isObject(item)) errors.push(`${name}-invalid-container`);
    }
  }
  return errors;
}
