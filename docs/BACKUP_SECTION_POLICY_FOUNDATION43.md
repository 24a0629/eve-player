# Full-backup section policy — Foundation 43

**Position:** Phase 0 / backup scope and restore semantics proposal.  
**Baseline:** Foundation 42.  
**Checked:** 2026-12-07.  
**Implementation status:** Design proposal only. No product persistence, migration, playback, import/export or UI behavior changed.

## 1. Purpose

Foundation 42 inventoried what the current v5.00 source stores. Foundation 43 turns that inventory into a proposed section policy: what a future full backup should contain, what should be restored by default, and what must remain separate from runtime user data.

This document does **not** declare a final backup schema or authorize implementation. The final scope must be rechecked after product feature decisions and the storage architecture decision.

## 2. Proposed backup tiers

| Tier | Meaning | Proposed sections |
|---|---|---|
| A — essential user data | Losing it would directly damage user-created organization or preferences | preferences, collections, savedQueues |
| B — personal records / session continuity | Valuable, but may be stale, large, or have different merge semantics | history, statistics, nextUpQueue (optional) |
| C — compatibility archive | Old source data that is not yet semantically restored by v5 | legacyArchive, migrationRecoverySnapshot (separate safety artifact or explicitly opted-in archive) |
| D — reproducible app data | Shipped with a particular app release and not owned by the user | built-in catalog, JS/CSS, icons, manifest, service worker, thumbnails |
| E — ephemeral runtime state | Exists only while the app/provider session is running | current provider object, active playback state, buffering, seek gesture, timers, shuffle-cycle memory |

A user-facing **Full Backup** must include all supported Tier A sections and clearly state whether Tier B/C sections were included. A file that contains only collections must continue to be labelled **Collections Export**, never Full Backup.

## 3. Section-level restore policy proposal

| Section | Include in full backup | Default restore proposal | Merge policy | Priority / reason |
|---|---|---|---|---|
| `preferences` | Yes | Replace this section | Do not merge unknown settings automatically; preserve/report unknown fields | A — user configuration |
| `collections` (favorites + playlists) | Yes | Replace this section after preview | Merge only after stable ID collision and order rules are specified; not enabled by default | A — user-created organization |
| `savedQueues` | Yes | Replace this section after preview | Not enabled by default; duplicate names are not reliable identities | A — user-created lists |
| `nextUpQueue` | Yes, opt-in checkbox in export and restore preview | Restore only if user selects it; never auto-play | Append/replace choice may be offered later, but default must be explicit | B — session continuity; queue may be stale |
| `history` | Yes, opt-in or included with clear preview | Replace this section | Do not merge until stable event identity exists; `trackId + playedAt` may collide or be missing in legacy records | B — personal listening record |
| `statistics` | Yes, opt-in or included with clear preview | Replace this section | No automatic sum/merge; aggregate totals can double-count | B — aggregate record |
| `legacyArchive` | Yes when present, clearly marked as unconverted compatibility data | Preserve as archive; do not feed directly into active stores | No semantic merge | C — prevent loss while converters/feature decisions are pending |
| `migrationRecoverySnapshot` | Separate recovery artifact or explicit advanced inclusion | Never silently overwrite existing recovery material | No merge | C — safety material needs retention and provenance |
| `userTracks` | Include only if/when v5 supports user-owned track records as a first-class store | Restore records with validation and provider availability report | No blind overwrite of built-in catalog | A/C boundary — legacy `tracks` may contain user additions, but current Catalog does not load them |
| built-in catalog / app assets | No | Reacquire from the selected app release | Not applicable | D — versioned/reproducible package data |
| live playback/provider state | No by default | Start stopped; optional resume behavior is a separate feature decision | Not applicable | E — provider state is transient and may no longer be valid |

## 4. Restore semantics: decisions recommended for Phase 1

1. **Default operation is section replacement, not implicit merge.** The preview must say which local sections will be replaced and which will remain untouched.
2. **Omitted section means “not included / leave current section unchanged,” not “replace with empty.”** An explicitly present empty section means “the backup intentionally contains no records for this section.”
3. **Collections and saved queues preserve IDs and ordering.** Unknown track IDs remain in the stored ID lists and appear in the restore report as unresolved references; they are not silently dropped.
4. **History is a record list, not an aggregate.** Restore exact timestamps only when present and valid. Never invent timestamps for legacy history.
5. **Statistics replace as one snapshot.** Do not add totals together during merge because the same listening events may exist in both copies.
6. **Queue restore never starts playback.** Restoring a queue changes only NEXT UP data. The app remains stopped until the user chooses playback.
7. **Legacy data remains an archive until each converter is approved and tested.** The presence of raw `legacyArchive` content does not imply that v5 features have been restored.
8. **User-added tracks need a separate data model decision.** Preserve their legacy source payload meanwhile; do not silently merge them into the built-in catalog or claim they are playable.
9. **Safety snapshots are not ordinary user exports.** They need creation time, source profile/version, restore provenance, retention rules, and a non-destructive restore flow.

## 5. Proposed preview report

Before any write, the UI should show:

- backup format and version, source app version, export time;
- sections included, omitted, explicitly empty, unsupported, or unknown;
- per-section record counts and estimated size;
- local records to be replaced, new records, duplicate IDs and ID collisions;
- missing/unavailable catalog references and user-added track records that cannot be activated;
- legacy data that will be archived rather than converted;
- whether queue/history/statistics are included;
- the exact replace/skip choices and the existence of a verified pre-restore safety snapshot.

After commit, a report should distinguish validated, written, read-back verified, skipped, unresolved and failed records. “Import succeeded” must not be shown if only some sections committed or read-back verification failed.

## 6. Backup format invariants

- The envelope has a format identifier and independent format version; app version is separate.
- A manifest explicitly lists included sections and record counts.
- Missing section, empty section and unsupported section are different states.
- Each section has its own schema version or a documented compatibility rule.
- Export is marked incomplete if any required section cannot be read consistently.
- Imported data is treated as untrusted input and validated against allow-listed schemas and resource limits.
- Unknown fields are reported. Forward preservation vs rejection is an explicit per-version rule.
- Integrity digest is optional and only detects accidental corruption if calculated over a defined byte representation; it is not authentication or encryption.
- A backup saved only in browser storage is not an off-device backup. The app must make the downloaded-file step clear.

## 7. Open decisions (not frozen by Foundation 43)

- Final section names, schema and byte/record limits.
- Whether Tier B sections are selected individually or included by default with clear opt-out.
- Whether legacy archive and migration recovery snapshot belong inside the full backup or in separate files.
- User-added track schema, provider identity and availability policy.
- Whether collections merge can be made safe and predictable.
- Stable history event IDs and statistics derivation/rebuild strategy.
- Encryption/password protection, cloud backup and synchronization.
- Retention count and expiry policy for recovery snapshots.
- IndexedDB/Dexie vs localStorage/hybrid persistence.

## 8. Phase routing

| Work | Proposed owner | Why |
|---|---|---|
| Freeze supported data domains and legacy feature decisions | Phase 0 exit / product scope review | Cannot freeze a complete manifest while supported features remain undecided |
| Implement section serializers, validators and version converters | Phase 1 | Data architecture and schema ownership |
| Implement safety snapshot, commit coordinator, read-back and crash recovery | Phase 1 | Must align with chosen persistence backend and transaction boundaries |
| Implement file picker, export/download, preview and accessible progress/report UI | Phase 3/6 | User interaction and release acceptance |
| Verify real localStorage copies, quota failures, multi-tab conflicts and full restore | Phase 6 | Requires isolated real-browser profiles and user-provided test data |

## 9. Cross-domain references checked 2026-12-07

- [Mozilla Support — Export Firefox bookmarks to HTML](https://support.mozilla.org/en-US/kb/export-firefox-bookmarks-to-backup-or-transfer): distinguishes a portable export from Firefox-specific JSON backup/restore. **Lesson:** portability and exact application restore are different products. Candidate adopted as a design principle; do not copy Firefox's formats.
- [Mozilla Support — Restore bookmarks from backup or move them](https://support.mozilla.org/en-US/kb/restore-bookmarks-from-backup-or-move-them): makes replacement behavior explicit and distinguishes restore from an import/merge path. **Lesson:** label replacement and merge as separate operations. Candidate adopted as a requirement, not its UI.
- [Mozilla Support — Firefox Backup](https://support.mozilla.org/en-US/kb/firefox-backup): distinguishes ongoing Sync from a separately stored backup file and describes restore during setup. **Lesson:** sync is not a backup; a downloadable off-device copy matters. No sync feature adopted.
- [Google Account Help — Download your Google data](https://support.google.com/accounts/answer/3024190): export format varies by data type and archive creation may not include changes made after export starts. **Lesson:** format should fit the data domain and export should represent a defined snapshot/time. No Google Takeout-style archive dependency adopted.
- [Obsidian Help — Back up your Obsidian files](https://obsidian.md/help/backup): explains that synchronization is not a backup and recommends a separate one-way copy. **Lesson:** keep future sync and backup responsibilities distinct. No cloud or sync feature adopted.

## 10. Verification boundary

- Policy is based on static inspection of Foundation 42 source and prior v4.26 audits.
- Node tests verify source/document consistency only.
- No browser restore UI, multi-section commit, crash recovery, real localStorage profile, provider availability, or actual user backup was tested.
- Phase 0 remains open.
