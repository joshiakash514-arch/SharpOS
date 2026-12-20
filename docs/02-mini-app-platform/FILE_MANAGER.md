# File Manager Mini-App

**Status:** Product UI demo implemented; Core Platform storage integration pending.  
**Branch:** `product-ui`

## 1. Boundary

File Manager is a first-party mini-app surface. Its UI talks only to an injected asynchronous storage adapter; it must not access browser filesystem APIs, Capacitor plugins, Android APIs, or raw filesystem paths directly.

The current `createMockStorageAdapter()` is an in-memory demonstration. Its seeded entries are fictional sample data and are not files on the user's computer or Android device. Data resets when the File Manager view is recreated or the page reloads.

## 2. Current demo behavior

- Browse the root and nested sample folders using stable entry IDs.
- Navigate back through breadcrumbs.
- Search the current directory by filename.
- Sort by name, modification date, or size.
- Switch between grid and list presentation.
- Inspect file metadata and a text preview for sample text files.
- Create folders, rename entries, and delete sample files or empty sample folders.
- Display explicit mock-data messaging; no device permission is requested.

The demo intentionally does not claim support for actual file import, copy/move, archives, image/document rendering, trash recovery, external storage, or persistent history.

## 3. Storage adapter contract

The initial UI-facing contract is asynchronous and uses opaque stable IDs:

| Method | Input | Result |
| --- | --- | --- |
| `listDirectory(parentId)` | Parent entry ID; `root` for the root | Entry summaries |
| `getEntry(id)` | Stable entry ID | Entry summary or null |
| `createFolder(parentId, name)` | Parent ID and requested name | Created entry |
| `rename(id, name)` | Entry ID and new name | Updated entry |
| `delete(id)` | Entry ID | Operation result |
| `readPreview(id)` | File entry ID | Safe preview text or supported preview payload |

Entry summaries currently use `id`, `parentId`, `name`, `kind`, `mimeType`, `size`, and `modifiedAt`. Optional fields may be absent when a document provider cannot supply them.

The interface is a Product UI integration seam, not a finalized Core Host API. Before native integration, Core and Product UI owners must agree on operation names, structured errors, cancellation, partial batch results, URI-grant lifecycle, capability checks, and preview limits. Do not silently map unsupported provider operations to success.

## 4. Planned Core adapter

A future trusted first-party adapter will connect this UI to the dedicated host-mediated File Manager storage service described in `STORAGE.md`. Android Storage Access Framework (SAF) document/folder picker access remains host-owned. The mini-app must receive scoped operation results, never unrestricted storage roots or raw native bridge access.

The adapter must handle permission denial, revoked grants, unavailable providers, provider-specific unsupported operations, conflicts, quota limits, and partial batch failures. It must return actionable structured errors without exposing sensitive provider internals.

## 5. Security and product constraints

- Request access only when the user initiates an operation that needs it.
- Never imply unrestricted access to device storage.
- Do not execute or trust file contents; previews treat content as untrusted.
- Destructive actions identify the target and require confirmation.
- External-provider delete/undo behavior is not guaranteed; only SharpOS-managed trash can provide host-defined recovery.
- Archive extraction, protected folders, biometric access, and cloud providers are outside this first UI demo.

## 6. Verification

Run `npm run check`. In the browser, verify folder navigation, breadcrumbs, search, sort, grid/list, details, text preview, create/rename/delete, duplicate-name errors, and narrow viewport layout. Confirm the demo banner remains visible and no native file picker or real device files are accessed.
