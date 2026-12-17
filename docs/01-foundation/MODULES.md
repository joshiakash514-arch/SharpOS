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


## 7. Current status

No mini-app loader, module registry, or first-party mini-app has been implemented. The current repository establishes documentation and placeholder directories only.
