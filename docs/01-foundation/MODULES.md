# SharpOS Modules & Mini-Apps

## 1. Purpose

SharpOS is designed as one installable Android host application that can run multiple independently organized mini-applications inside its own environment.

A mini-app is a self-contained feature with its own UI and functionality. It is not necessarily a separate APK, Android process, or independently sandboxed application.

## 2. Mini-app responsibilities

Each mini-app should:
- Have a stable unique ID and a manifest.
- Own its feature UI and business logic.
- Declare its entry point and version.
- Request only the host capabilities it needs.
- Use host services rather than accessing platform internals.
- Store persistent data through its own app-scoped storage API.
- Follow the documented lifecycle.
- Handle denied capabilities and service failures gracefully.
- Avoid depending on another mini-app's private files or internal modules.

## 3. Manifest

SharpOS v1 registers bundled first-party mini-apps only. Local `.sapp` package importing/installation and Marketplace distribution are out of v1 scope. The manifest contract still describes metadata for bundled mini-apps and may support a future validated package pipeline; it does not imply that users can import packages in v1.

The proposed manifest filename is `sharpos.app.json`. Its fields and validation rules are specified in [MINI_APP_MANIFEST.md](../02-mini-app-platform/MINI_APP_MANIFEST.md).

The host must validate metadata and paths before making a mini-app available. A manifest declaration is untrusted input until validation succeeds.

## 4. Module boundaries

Proposed platform directories:

- `src/core/` — host bootstrap and platform coordination.
- `src/runtime/` — mini-app execution contexts.
- `src/manager/` — discovery, validation, launch, and lifecycle management.
- `src/registry/` — app metadata and registration.
- `src/apps/` — first-party mini-apps.
- `src/services/` — host-controlled APIs.
- `src/components/` — reusable UI.
- `src/styles/` — design tokens and themes.
- `src/platform/` — Capacitor and Android adapters.
- `src/utils/` — small shared helpers.

The directory layout is a proposed logical organization, not an implemented module loader.

## 5. Communication

Mini-apps must not directly import another mini-app's private implementation or read its storage namespace.

Inter-app communication is not part of the initial API. If introduced later, it must be host-mediated, explicitly authorized, validated, and documented with clear data ownership.

## 6. Trust and isolation

Separate folders, IDs, and JavaScript modules do not create a hardened security sandbox. Bundled mini-apps sharing one WebView/runtime must be treated as sharing a broad execution trust boundary. Do not load untrusted remote code into that environment.

## 8. Sakura Customizer responsibilities

Sakura Customizer is an optional host-level full-screen studio, not a mini-app renderer or startup coordinator. Users may leave the default Sakura experience unchanged, personalize it, or choose another supported loading-screen experience. Customization is never required. The studio provides categorized controls and live preview for tree structure/appearance, blossom and falling-petal appearance/movement, animation timing, and supported visual effects. Users can edit built-in presets and save multiple named configurations, duplicate/edit/delete them, and restore previous versions. Preview changes are immediate, while saved changes apply on the next startup so the currently running startup experience is not interrupted.

Rendering quality uses automatic device-based selection by default with manual override. Users can keep Sakura, choose a built-in alternative loading-screen experience when available, or select an approved future custom loading experience. Full Sakura, lightweight 2D Sakura, and static Sakura are Sakura rendering modes/fallbacks. Reset supports individual sections or the full configuration with confirmation and an option to restore the previous configuration. Saved settings persist across launches. The startup coordinator retains control of initialization, completion, error recovery, and transition to Home; no customization may bypass that contract.

## 9. App Library responsibilities

The App Library is a host-level surface for discovering, organizing, launching, and managing installed mini-apps. Its requirements include:
- Customizable grid/list view, icon/tile size, spacing, and supported visual styles; remember the user's preferred presentation.
- Predefined categories with automatic categorization, favourites, pinned favourites, and a separate Recently Used section.
- Sorting by name, recent use, installation date, or custom order.
- Search by app name, description, category, and available tags.
- Minimal main listing showing app icon and name; detailed app information is accessed through the context menu.
- Tap to launch; long-press context menu for launch, favourite/pin, app information/settings, enable/disable, uninstall/remove where supported, clear app data, and permission management.

The initial scope excludes user-created folders/categories. Management actions must respect app criticality and host policy. Confirm destructive actions and explain data-loss consequences before clearing data or removing an app. Core platform apps may be non-removable; show unavailable actions clearly. App Library is a discovery/management interface, not an installer for arbitrary local packages; v1 contains bundled built-in mini-apps only.


## 7. File Manager responsibilities

The File Manager is a first-party mini-app for managing user-selected and otherwise authorized files through host-mediated Android storage access. Its planned v1 capabilities include:
- Customizable grid/list browsing, folders, favourites, and tags.
- Filename search, type/date filters, and safe content search for supported formats.
- Copy, move, rename, delete, batch operations, and supported archive operations (ZIP, TAR, GZIP, 7z).
- File details including hashes and supported metadata.
- Safe previews for images, text, common documents, audio, and video.
- Recycle Bin with configurable retention, duplicate detection with suggestions, and operation history with undo only for reversible actions.
- Android sharing, nearby transfer, and user-initiated local-network transfer.
- Optional Advanced Mode, hidden-file visibility, and a protected folder with optional device-supported biometric unlock.

The mini-app must use a host-provided storage-access service backed by Android's system document/folder picker and scoped URI grants. It must not receive unrestricted filesystem paths or direct native bridge access. Cloud storage is future scope. Archive extraction and file imports must defend against path traversal, malicious names, oversized entries, decompression bombs, and resource exhaustion. Previewers must treat file contents as untrusted data and never execute them. Protected-folder security requires a separately reviewed encryption/key-management design; hiding a folder in the UI is not protection.

### 7.1. Storage scope and permission UX — finalized

- **Storage scope:** Support SharpOS app-private storage plus folders/files the user explicitly selects and grants. Do not imply unrestricted access to the device filesystem.
- **Permission mechanism:** Use Android's Storage Access Framework (SAF) document/folder picker through a reviewed host adapter. Request access in context when the user invokes an operation that needs it. Persist only URI grants Android/provider behavior allows.
- **App-private files:** The File Manager may fully manage SharpOS-managed private files: browse, create folders, copy, move, rename, and delete, subject to host quotas and safety checks.
- **Removable storage:** V1 supports read-only browsing and copying from removable storage where the selected Android document provider exposes it and grants access. Do not promise provider-independent support.
- **Operations:** Include extended operations, bulk selection, and batch operations. Show the affected scope and report partial success/failure rather than presenting a batch as all-or-nothing when providers cannot guarantee atomicity.
- **Permission denial:** Explain why access is needed and offer a user-initiated retry. Do not repeatedly prompt or silently imply access was granted.
- **Revocation:** Detect revoked/expired URI grants or provider failures, invalidate affected handles, explain the issue, and guide the user to reselect the location. Do not keep using stale handles.
- **Deletion and recovery:** Confirm destructive actions and identify the target. Provide a recoverable SharpOS-managed trash area where feasible. External-provider deletion/recovery varies; disclose when restore or undo cannot be guaranteed. Permanent deletion must be explicit.
- **Quotas:** Provide user-configurable quotas for SharpOS-managed private storage. User-selected external locations and removable storage remain governed by their provider/device capacity; SharpOS must not represent its private quota as a quota on those locations.
- **Name conflicts:** Offer conflict choices where supported: overwrite, keep both (safe unique name), skip, and compare relevant metadata when available. Never silently overwrite.
- **Privacy:** Follow least-privilege access and provide transparent visibility into granted locations and sensitive file operations. Do not log file contents or collect routine browsing history unnecessarily.
- **Errors:** Use structured, actionable errors. Preserve unaffected data, report partial results, and offer retry or recovery only when safe and supported.
- **Category status:** Planning decisions finalized; implementation and Android/provider validation remain pending.

### 7.2. Backup behavior under low storage and protected retention — finalized

**Low-storage and failure handling**
- Estimate the space required before starting a backup, warn the user when available space is insufficient, and let the user decide whether to proceed.
- If storage runs out during a backup, pause safely where possible; otherwise stop cleanly and mark the attempt incomplete.
- Never replace the previous successful backup until the new backup has completed and passed integrity verification.
- Mark incomplete backups clearly and exclude them from normal restore choices.
- After failure, remove safe temporary files while retaining recovery metadata needed to understand or recover the operation.
- When retention cleanup is needed, warn the user and recommend eligible old backups for user-approved deletion; do not silently delete backups to make room.

**Retention and protection**
- Retain five successful backup versions by default.
- Allow users to manually protect and unprotect individual backups.
- When the normal retention limit is reached, automatically rotate the oldest unprotected backup.
- Protected backups are retained separately and do not count toward the normal retention limit.
- Support configurable expiry periods for protected backups. Before expiry, notify the user according to notification preferences; when expiry is reached, prompt the user to choose whether to extend protection, remove protection while retaining the backup as an ordinary backup, or delete it. Do not silently delete the backup or silently remove its protection.
- Maintain backup metadata: creation date, size, status, integrity-verification result, and a contents summary.
- Allow restoration from any valid retained backup, including older versions.
- Provide configurable notifications about automatic retention cleanup.

**Security, verification, and restore reliability**
- Encrypt backups by default.
- Store encryption keys through Android Keystore or an equivalent secure host/platform facility; do not store raw keys beside backup data or in ordinary app preferences.
- If an encryption key or recovery credential is lost, explain the consequences and offer recovery only where a recovery method was previously configured. Never bypass encryption or claim unrecoverable data can be restored.
- Perform periodic integrity checks when practical, in addition to verification during backup creation.
- Mark integrity-failed backups as corrupted, warn the user, and exclude them from normal restore choices; do not silently present them as successful.
- Provide a restore preview showing affected files, destination, and potential conflicts before changes are made.
- If a restore fails or runs out of storage, stop safely, report partial results, preserve unaffected data, and provide recovery guidance.
- Offer a user-initiated test restore to a separate location to validate practical restorability without overwriting original files.

- **Category status:** Planning decisions finalized; encryption/key-management implementation, storage-pressure behavior, retention rotation, integrity checks, and restore flows remain subject to implementation and Android/provider validation.



## 7. Current status

The repository now contains an internal validated built-in mini-app registry and a mini-app runtime manager with lifecycle and cleanup tests. These are platform foundations only: there is not yet a trusted bundle loader, production registration/bootstrap path, or implemented first-party mini-app entry module and UI. The v1 mini-app responsibilities below remain product requirements, not claims that the apps are already available.

## 10. Confirmed mini-app architecture requirements

- Modular app structure: multiple JavaScript modules, components, services, styles, and assets.
- Unique app ID, name, version, and developer/publisher metadata.
- Dedicated host-controlled app screen, navigation, and lifecycle.
- Separate execution context per mini-app, shared host services, and controlled communication; do not describe this alone as a hardened sandbox.
- Permission-controlled, validated Host API with scoped services; no direct native bridge access.
- Independent app visual identity within core usability, accessibility, and host-integration requirements.
- Complete validated manifest with entry points, permissions/capabilities, declared versioned dependencies, compatibility, assets, and resource requirements.
- v1 registration for bundled built-in apps; design the validated registration pipeline to support future Marketplace packages.
- First-use permission requests, review/revocation in Settings, host-managed app-scoped storage and quotas.
- Host-enforced resource budgets and lifecycle policies; isolate app failures and offer recovery where possible.
- Best-effort saved-state restoration with safe fallback; versioned Host API and app-scoped privacy-filtered diagnostics.
- Safe updates require validation, version summary, user confirmation, and backup before replacement.

## 11. Mini-app update and data migration contract

The host owns the committed data-schema version for each mini-app. App semantic version, manifest version, and data-schema version are distinct. An incoming update must declare a valid target schema and, when needed, an exact migration from the installed schema.

V1 migration routines are trusted bundled first-party code. The host validates the incoming bundle and migration declaration, creates and verifies a pre-migration snapshot, obtains explicit confirmation for destructive or high-impact changes, and runs the routine with access only to a source snapshot and a separate staging namespace for the same app. The host validates staged output and commits package plus data through a recoverable transaction. If migration, verification, activation, or recovery fails, the old consistent package/data state is preserved; no silent reset or partial live migration is allowed.

The host enforces resource limits and app-scoped access. Migration code is not a sandbox, and third-party migration routines are out of scope until a separate threat model and execution-boundary review is complete. See [STORAGE.md](../02-mini-app-platform/STORAGE.md) and [MINI_APP_MANIFEST.md](../02-mini-app-platform/MINI_APP_MANIFEST.md) for the detailed contracts.

## 12. Dashboard widgets and host navigation contracts

The host owns dashboard pages, widget instances, layout persistence, refresh scheduling, widget grants, and local dashboard backups. Mini-apps may provide declared widgets through the restricted Widget API, but cannot mutate dashboard layout or inherit all parent-app capabilities. Widget providers return validated data snapshots and declared actions; they do not supply arbitrary executable markup or autonomous background work. See [DASHBOARD_WIDGETS.md](../02-mini-app-platform/DASHBOARD_WIDGETS.md).

The host also owns route registration, navigation history, mini-app launch transitions, and Android Back arbitration. Mini-apps can request only allowlisted route IDs with validated parameters. See [NAVIGATION.md](../02-mini-app-platform/NAVIGATION.md).
