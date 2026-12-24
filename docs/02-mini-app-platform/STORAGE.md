# Storage Architecture

**Status:** Proposed specification  
**Version:** 1.0  
**Implementation status:** Core app-scoped storage service and an IndexedDB adapter are implemented and unit-tested; production host integration, cross-instance atomic quota enforcement, corruption recovery, and device validation remain pending.

This document defines how SharpOS stores mini-app data, separates temporary runtime state from persistent data, and enforces app-scoped access through host services.

## 1. Goals

- Give each mini-app a predictable private storage area.
- Prevent one mini-app from reading or changing another mini-app's data through the SharpOS API.
- Keep app data separate from platform-managed data.
- Provide a small, versionable storage API.
- Handle errors, quotas, app removal, and future migrations deliberately.
- Avoid exposing unrestricted filesystem access to mini-app code.
- Preserve existing user data when a mini-app package is updated.

## 2. Storage ownership and boundaries

SharpOS owns the storage implementation. Mini-apps access their data through the host-provided `storage.local` capability defined in [HOST_API.md](./HOST_API.md).

Conceptually, data is divided into these areas:

| Area | Owner | Purpose |
| --- | --- | --- |
| Platform data | SharpOS host | App registry, platform settings, internal metadata, and platform state. |
| Mini-app persistent data | Individual mini-app, managed by SharpOS | User content and settings belonging to that app. |
| Runtime memory | Active mini-app instance | Temporary values, UI state, and in-memory caches. |
| Shared public resources | SharpOS host | Explicitly published resources that are safe for multiple apps to read, if introduced later. |

Mini-apps must not receive direct access to the host's internal storage directory or another app's storage namespace.

## 3. User-selected file access (File Manager)

The File Manager is distinct from mini-app private storage and receives a **dedicated first-party-only, host-mediated storage-access service**. This service is available to the File Manager as a trusted built-in feature; it is not automatically exposed to third-party or other mini-apps through the general mini-app Host API.

- The host service uses Android's system document and folder picker through a reviewed Capacitor/native adapter.
- The host owns native SAF integration, URI-grant persistence, grant validation, and provider interaction. It persists only the URI grants and access metadata Android permits, and handles revoked, moved, or unavailable documents gracefully.
- The File Manager invokes the dedicated service through its approved first-party integration. It receives scoped operation results, not unrestricted filesystem paths, raw storage roots, or direct native bridge access.
- The host validates the File Manager's trusted first-party identity and the relevant operation authorization before every access to a granted URI.
- Other mini-apps cannot invoke this File Manager service or inherit its grants. Any future third-party file-access API requires a separate capability contract, permission UX, and security review.
- Request access contextually when the user selects a file/folder; do not prompt for broad access at first launch.
- File Manager actions must respect provider limitations: not every document provider supports rename, move, delete, metadata, seeking, or persistent grants.
- Cloud providers are not part of v1 and may be added later through explicit integrations.

The File Manager's Recycle Bin and protected folder require separate data-lifecycle and security designs. Never claim deleted external files can always be restored: restoration depends on whether the file was moved into SharpOS-managed trash or the external provider supports the operation.


## 4. App-scoped storage

Every storage request is associated with the authenticated runtime context created by the Mini-App Manager.

The host derives the storage namespace from the runtime's registered mini-app identity. Mini-app code must not be allowed to select an arbitrary app ID to access another namespace.

Conceptual namespace:

`apps/<mini-app-id>/local`

This is a logical model, not a promise about the physical directory layout or underlying database.

Rules:

- A mini-app can access only its own namespace.
- The host verifies that the calling runtime is active and has `storage.local`.
- A stopped or invalidated runtime context cannot continue using storage.
- The host validates keys and values before persistence.
- Internal platform records are never exposed through the mini-app storage API.

## 5. Initial storage API

The initial API remains intentionally small:

| Method | Purpose |
| --- | --- |
| `get(key)` | Read a value belonging to the calling mini-app. |
| `set(key, value)` | Create or replace a value in the calling mini-app's namespace. |
| `remove(key)` | Delete one value from the calling mini-app's namespace. |
| `clear()` | Delete all values in the calling mini-app's namespace. |

These methods are conceptual contracts from the Host API specification. Exact serialization rules, return types, size limits, and error behavior must be finalized before implementation.

The API should not expose arbitrary paths, raw database handles, or unrestricted filesystem operations.

## 6. Data model and validation

The first implementation should support structured values that can be safely serialized and restored. The exact supported value types must be documented before implementation.

The host should:

- Reject values that cannot be safely serialized.
- Reject invalid or excessively large keys and values.
- Avoid silently converting unsupported values into misleading data.
- Handle corrupted or unreadable records without crashing the entire platform.
- Define whether writes are atomic and what guarantees apply when Android terminates the process.

Mini-apps should not store executable code or secrets in ordinary local storage and assume that this makes them protected.

## 7. Persistence and lifecycle

Persistent data is independent of the mini-app's runtime instance.

- Stopping or pausing an app does not delete its stored data.
- Relaunching an app should allow it to read data previously saved successfully.
- In-memory variables are not persistent and may be lost at any time.
- Android may terminate SharpOS without giving every mini-app a final callback.
- Important user changes should be written through the storage service promptly rather than waiting for shutdown.

SharpOS should not promise that every write survives sudden power loss until the chosen storage engine and its durability guarantees are tested.

## 8. Mini-app update and data preservation

A mini-app update must not silently erase or reset the app's existing user data.

The intended update sequence is:

1. Validate the incoming package and compatibility before changing the installed version.
2. Show the user the current version and proposed version, then ask for confirmation.
3. Create a recoverable backup/snapshot of the existing app data before applying the update.
4. Keep the existing installed package and data intact until the new package is ready to replace it.
5. Apply any explicitly defined data migration only after the new package has passed validation.
6. Verify the update result. If the update fails, attempt to restore the previous package/data state.
7. Report success or failure clearly.

Package replacement and user-data migration are separate operations. The first release must define what happens when an app changes its data schema. If no safe migration is available, SharpOS should preserve the prior data and fail or defer the update rather than silently wipe it.

The selected mini-app update snapshot retention is the latest three backups per mini-app, with user protection and manual deletion. Remaining implementation details—including storage overhead limits, atomicity, and rollback guarantees—must be specified and tested. Do not claim guaranteed rollback until implementation proves it. This policy is separate from the five-version user-managed File Manager backup policy.

## 9. Quotas and resource limits

The host should enforce per-app limits so that one mini-app cannot consume unbounded storage.

Before implementation, define:

- Maximum key length.
- Maximum value size.
- Maximum total storage per mini-app.
- Maximum number of stored records, if applicable.
- Behavior when a quota is exceeded.
- Whether users can inspect or clear an app's stored data.

A quota failure should return a clear error such as `QUOTA_EXCEEDED`. It must not silently delete unrelated data to make room.

Initial numeric limits are deliberately deferred until the storage engine and Android target constraints are selected.

## 10. App removal, disablement, and data deletion

Disabling a mini-app should prevent launch but should not automatically erase its persistent data.

Removing a mini-app and deleting its data are separate operations:

- **Disable:** Keep registration/data but prevent launch.
- **Uninstall/remove app package:** Remove the app from the available app registry and runtime.
- **Delete app data:** Explicitly erase the app's stored user data.
- **Full platform reset:** A separate host-level operation with clear user confirmation and scope.

The product must define whether removing an app preserves its data for a future reinstall or offers the user a choice. No silent data-retention or deletion behavior should be assumed.

## 11. Mini-app app-scoped storage backup, export, and import

User-facing backup/export/import of **mini-app app-scoped storage** is a future capability, not part of the initial storage implementation, except for the internal recoverable snapshot required by the mini-app update flow.

This section applies only to mini-app app-scoped storage. It does not defer or redefine the separately specified user-managed File Manager backup feature. It also does not change the host-managed mini-app update snapshot policy. Keep all three data domains and their ownership, metadata, and retention policies separate.

If user-facing export/import is introduced, it must:

- Be initiated through a clear user action or documented platform policy.
- Identify which mini-app owns the data.
- Validate imported data and version compatibility.
- Avoid importing executable code as trusted content.
- Explain what is included and excluded.
- Avoid exposing another app's private data.

Cloud synchronization is explicitly out of initial scope and would require a separate privacy, identity, security, and conflict-resolution design.

## 12. Security and privacy requirements

- Enforce app scoping inside the host service, not merely in UI code.
- Derive app identity from the trusted runtime context.
- Validate capability access on every operation.
- Reject calls from stopped, revoked, or invalidated contexts.
- Keep platform-private data outside mini-app namespaces.
- Avoid logging stored values or other sensitive user content.
- Treat local storage as app-scoped, not as encrypted or secure secret storage by default.
- Do not claim protection against a compromised Android device, rooted device, or malicious code running with equivalent host privileges.

App-scoped storage reduces accidental cross-app access through the SharpOS API. It is not, by itself, a hardened security sandbox.

## 13. Testing checklist

Before storage is considered implemented, verify that:

- [ ] Each mini-app receives a separate storage namespace.
- [ ] A mini-app cannot select or access another app's namespace.
- [ ] Calls without `storage.local` are denied.
- [ ] Calls from stopped or revoked runtime contexts are denied.
- [ ] Values can be written, read, replaced, and removed correctly.
- [ ] Clearing one app's storage does not affect another app or platform data.
- [ ] Invalid and unsupported values are rejected predictably.
- [ ] Quotas are enforced and report clear errors.
- [ ] Stored data remains after normal app stop and relaunch.
- [ ] Corrupted records are handled without crashing SharpOS.
- [ ] App disablement and data deletion have distinct behavior.
- [ ] Update backup is created before package/data replacement.
- [ ] Failed updates do not silently erase existing app data.
- [ ] Logs do not expose stored user content.

---

**Specification note:** This document describes the intended storage contract. It does not mean persistent storage, encryption, backup, synchronization, quotas, or app-data management have already been implemented.

## 14. Confirmed app-scoped quota policy

All persistent mini-app data is managed through host-controlled, app-scoped storage APIs. Each mini-app has a separate namespace and a host-enforced quota. Quotas and resource budgets may vary by app type and device capability; exact numeric limits require measurement and later approval. The host validates every operation against the calling app identity and active runtime context. No mini-app can select another app's namespace or directly access platform-private data.

## 15. Mini-app data schema migration contract

Mini-app semantic version, manifest version, and persistent data schema version are separate values. The host owns the recorded data schema version for each app namespace; a mini-app cannot change that metadata by writing an ordinary storage key.

### 14.1 Manifest declaration

A manifest may declare a target `data.schemaVersion` and explicit migration records. Each record identifies one supported source version, one target version, and a bundled migration entry point. The proposed field shape and validation rules are defined in [MINI_APP_MANIFEST.md](./MINI_APP_MANIFEST.md).

The host must find a direct migration from the installed data version to the incoming manifest's target version. It must not guess, skip unknown versions, run a downgrade automatically, or chain unreviewed routines. If no exact supported migration exists, the update is deferred and existing package/data remain available.

### 14.2 Trust and execution constraints

- V1 migration routines are bundled first-party code reviewed with the host release. They are not downloaded or dynamically fetched.
- A migration routine runs only when the user confirms an update and only through a host-controlled migration interface.
- The routine receives read access to a consistent source snapshot and write access to a separate staging destination for the same mini-app.
- It cannot select another app's namespace, access platform-private records, obtain raw filesystem/database handles, invoke the unrestricted native bridge, or grant itself capabilities.
- Migration work is bounded by host-enforced time, memory, storage, record-count, and payload limits where measurable. Cancellation, timeout, process death, and quota exhaustion are explicit failure outcomes.
- The host validates the declared routine path, source/target versions, compatibility, output structure, and storage limits before accepting results.
- Migration code is not a sandbox. V1 is limited to trusted bundled first-party code; support for third-party migration code requires a separate threat model and execution-boundary review.

### 14.3 Transaction and recovery sequence

1. Validate the incoming app bundle, manifest, compatibility, and exact migration path without executing the routine.
2. Show the current and incoming app versions and explain any data-schema change. Require explicit confirmation for destructive, potentially incompatible, or otherwise high-impact migrations.
3. Check available storage. Create and verify a recoverable snapshot of the existing app data and preserve the currently installed package. If the snapshot cannot be completed and verified, stop the update without changing live data.
4. Run the migration against the source snapshot and a separate staging namespace. The original live namespace remains unchanged.
5. Validate staged records, schema version, quota compliance, and the migration's declared target. A routine cannot self-certify success merely by returning a success flag.
6. Start the incoming package as a candidate against the staged data in a host-controlled validation context. It must not receive normal user input or write to the live namespace. Run registration, compatibility, and required startup/health checks before promotion; if any check fails, discard the candidate and keep the old package/data active.
7. Promote the candidate package and staged data as one host-managed commit. Use an atomic namespace/version switch where the storage engine supports it; otherwise use a durable journal and recoverable commit protocol. Record the target schema version only with this commit, then retain the pre-update snapshot under the independent three-snapshot policy.

The host records durable transaction phases so startup recovery can distinguish an update that was not started, was staged, was being committed, or was committed. After process death, recovery must either finish a verified commit or return to the previous consistent package/data pair. It must never expose a partially migrated live namespace.

### 14.4 Failure and rollback rules

- Validation, confirmation, backup, migration, verification, or activation failure leaves the old package and live data unchanged.
- Discard incomplete staging data only when it is safe to do so; retain the transaction record and recovery snapshot until recovery is resolved.
- If storage is insufficient for the required snapshot or staging area, defer the update and explain what space or user action is needed. Do not silently delete user data or protected snapshots.
- A failed migration must not trigger a destructive reset or an automatic downgrade.
- Automatic rollback is permitted only before the updated app has been accepted as healthy and before it has been allowed to create new user data. After that point, restoring an older package/data snapshot is a user-directed recovery action with a clear warning about changes made since the update.
- If recovery cannot establish a consistent state, keep the app unavailable rather than launching it against uncertain data; provide a clear recovery diagnostic.

### 14.5 Retention and separation

Keep the latest three successful host-managed update snapshots per mini-app by default. User-protected snapshots are excluded from automatic cleanup; manual deletion remains user-controlled. Retention cleanup must never remove the only recovery snapshot for an unresolved update transaction.

These snapshots are separate from File Manager's five-version user-managed backups and from any future user-facing mini-app export. They have separate ownership, metadata, and cleanup rules.

### 14.6 Acceptance tests

- Exact source/target migration is selected; missing, mismatched, duplicate, downgrade, and unsupported migration declarations are rejected.
- Migration cannot read or write another app's namespace or platform-private records.
- Source data remains unchanged while staged output is produced.
- Invalid, oversized, malformed, or out-of-quota output is rejected.
- Destructive/high-impact migration requires confirmation.
- Snapshot failure, low storage, timeout, cancellation, process death, and verification failure preserve the old consistent state.
- Recovery after interruption never exposes a partially migrated namespace.
- Successful activation records the target schema version only as part of the committed transaction.
- Automatic rollback does not discard data created after the updated app has been accepted as healthy.
- Snapshot retention does not delete protected backups or the only snapshot needed by an unresolved transaction.

---

## 16. Dashboard layout and widget data ownership

The Home Dashboard's pages, widget instances, positions, sizes, widget configuration, default page, and dashboard-specific preferences are host-owned platform data. They are not stored in a mini-app's `storage.local` namespace.

Widget providers receive only the validated configuration for their own instance and return bounded, schema-validated snapshots. They cannot read or mutate dashboard layout records, another widget's configuration, another app's storage, or platform-private data. Widget-specific user data, if later required, must use a separately documented app-scoped contract and must not be conflated with host dashboard layout.

Dashboard local backups are a separate data domain. They contain dashboard layout/configuration only—not mini-app private data, credentials, tokens, or File Manager backups. Restore validates the document and provider availability, previews unavailable widgets, and applies the selected dashboard state atomically without installing apps or granting permissions. See [DASHBOARD_WIDGETS.md](./DASHBOARD_WIDGETS.md) for the canonical data model, reset semantics, and backup requirements.


## 17. Initial Core storage service implementation (2026-12-24)

The Core branch now contains an initial host-internal app-scoped storage service at `src/core/services/mini-app-storage-service.js`, with unit tests in `tests/unit/mini-app-storage-service.test.js`.

Implemented in this first slice:
- Namespace is derived from the host-issued runtime context's app identity; callers cannot choose an app ID.
- Every operation checks the `storage.local` capability, so denied, forged, or revoked runtime contexts fail closed.
- Async `get`, `set`, `remove`, `clear`, and `getUsage` operations are provided.
- Values are restricted to bounded plain JSON data; cyclic values, accessors, unsupported prototypes, reserved property names, non-finite numbers, and malformed keys are rejected.
- Initial configurable defaults: key length 128 characters, value size 64 KiB, per-app quota 5 MiB, and 1,000 records.
- The service accepts an asynchronous adapter contract. The included default memory adapter is for tests/development only and does **not** persist across process restarts.

Not yet implemented: durable production host selection, corruption detection/recovery, integration into the production host bootstrap, and registration through the Host API gateway. Per-service-instance namespace locks still serialize calls made through one service instance. In addition, quota validation and writes now use the adapter's atomic namespace-update operation; the IndexedDB implementation performs the read/check/write inside one readwrite transaction, so separate adapter/service instances sharing the same database cannot both commit writes against the same stale quota snapshot. This is a Core storage foundation, not a completed production storage feature. The limits are initial policy values and must be revisited after device measurements.


## 18. IndexedDB adapter implementation progress (2026-12-24)

Core now includes `src/core/services/indexeddb-mini-app-storage-adapter.js`, an asynchronous adapter implementing `get`, `set`, `delete`, `entries`, and atomic `updateNamespace` operations.

- Uses an IndexedDB object store with a host-derived namespace index; records are keyed by namespace plus mini-app key.
- Keeps the raw database handle private and supports explicit connection cleanup.
- Creates the object store and namespace index during the initial database upgrade.
- Reports safe, machine-readable failures for unavailable IndexedDB, blocked/open failures, and aborted transactions.
- Unit tests cover persistence across adapter instances, namespace isolation, CRUD behavior, and use through separate mini-app storage service instances. The tests use the pinned `fake-indexeddb` development dependency so IndexedDB code runs in Node CI instead of being skipped; a new concurrent cross-service quota test verifies the transaction boundary.

The adapter is injected into `createMiniAppStorageService`; the memory adapter remains the default for tests and development until the production host composition explicitly selects durable storage. This avoids silently changing existing host/test behavior.

**Guarantee boundary:** `updateNamespace` reads the target namespace, runs a synchronous host-supplied mutation callback, and applies its bounded writes/deletes inside one IndexedDB readwrite transaction. The storage service performs quota and record-count checks inside that callback, making each `set` quota decision atomic across adapter/service instances using the same database. `clear` also deletes a namespace in one transaction. The memory adapter implements the same operation synchronously for tests/development. The first CI run with the newly enabled tests exposed a NUL-separator mismatch in the new transaction path; that was corrected in a follow-up commit, and a post-fix CI run is pending. Durable corruption detection/recovery, production bootstrap registration, and Android 10 / Redmi 8 validation remain outstanding. IndexedDB persistence is not encryption and must not be used as a secure secret store.
