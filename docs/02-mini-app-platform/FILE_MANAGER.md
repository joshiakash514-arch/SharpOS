# File Manager Mini-App

**Status:** Product UI demo implemented; Core Platform storage integration pending.  
**Branch:** `product-ui`

## 1. Boundary

File Manager is a first-party mini-app surface. Its UI talks only to an injected asynchronous storage adapter; it must not access browser filesystem APIs, Capacitor plugins, Android APIs, or raw filesystem paths directly.

The current `createMockStorageAdapter()` is an in-memory demonstration. Its seeded entries are fictional sample data and are not files on the user's computer or Android device. Data resets when the File Manager view is recreated or the page reloads.

## 2. Current demo behavior

- Browse root and nested sample folders using stable entry IDs and breadcrumbs.
- Search the current directory by filename; sort by name, modification date, or size.
- Switch between grid and list presentation.
- Inspect file metadata and text previews for sample text entries.
- Create folders, rename entries, copy files/folders recursively, and move entries between folders.
- Move deleted entries to a Recycle Bin; restore them to their original parent (or root if that parent is unavailable), or permanently delete them.
- Use in-app dialogs for create, rename, copy, move, and destructive confirmation; both the × close control and Cancel dismiss without submitting or validating the form.
- Display explicit mock-data messaging; no device permission is requested.

All operations are in-memory mock behavior. They do not touch PC or Android storage and do not persist after the demo adapter is recreated. The shell now retains the File Manager mount disposer and invokes it before replacing the route content and during shell teardown. This cleanup path and the rendered dialog/folder interactions are not covered by automated DOM/integration tests.

## 3. Storage adapter contract

The current UI-facing contract is asynchronous and uses opaque stable IDs:

| Method | Input | Result |
| --- | --- | --- |
| `listDirectory(parentId)` | Parent ID; `root` for root | Entry summaries |
| `getEntry(id)` | Stable entry ID | Entry summary or null |
| `createFolder(parentId, name)` | Parent ID and name | Created entry |
| `rename(id, name)` | Entry ID and new name | Updated entry |
| `copy(id, destinationId)` | Source ID and destination folder ID | New copied entry |
| `move(id, destinationId)` | Source ID and destination folder ID | Updated entry |
| `delete(id)` | Entry ID | Moves item/tree to SharpOS-managed trash |
| `listTrash()` | — | Top-level trashed entries |
| `restore(id)` | Trashed entry ID | Restored entry/tree |
| `permanentlyDelete(id)` | Trashed entry ID | Permanent deletion result |
| `emptyTrash()` | — | Count of removed trash entries; adapter method only, not currently exposed as a UI action |
| `readPreview(id)` | File entry ID | Safe preview text or supported preview payload |

Entry summaries currently use `id`, `parentId`, `name`, `kind`, `mimeType`, `size`, and `modifiedAt`. Trash entries additionally carry mock-only original-parent and trashed-time metadata.

This is a provisional Product UI integration seam, not a finalized Core Host API. Before native integration, Core and Product UI owners must agree on operation names, structured errors, cancellation, conflicts, quota limits, URI-grant lifecycle, capability checks, copy semantics, and partial batch results. Do not silently map unsupported provider operations to success.

## 4. Planned Core adapter

A future trusted first-party adapter will connect this UI to the host-mediated File Manager storage service described in `STORAGE.md`. Android Storage Access Framework (SAF) document/folder picker access remains host-owned. The mini-app must receive scoped operation results, never unrestricted storage roots or raw native bridge access.

The adapter must handle permission denial, revoked grants, unavailable providers, provider-specific unsupported operations, conflicts, quota limits, and partial batch failures. It must not promise recycle-bin recovery for external providers unless the host can guarantee that behavior.

## 5. Security and product constraints

- Request access only when the user initiates an operation that needs it.
- Never imply unrestricted access to device storage.
- Do not execute or trust file contents; previews treat content as untrusted.
- Destructive actions identify the target and require confirmation.
- Copy/move must reject invalid destinations, name collisions, and moving a folder into itself or a descendant.
- External-provider delete/undo behavior is not guaranteed; only SharpOS-managed trash can provide host-defined recovery.
- Archive extraction, protected folders, biometric access, cloud providers, and bulk operations remain outside this demo.

## 6. Verification

Run `npm run check`. In the browser, verify root and nested folder entry, breadcrumb navigation to each ancestor, scoped search, sort dropdown styling, grid/list, details, preview, create/rename, and that both × and Cancel dismiss the create dialog without a name-required error. Also verify recursive folder copy, file/folder move, collision and invalid-destination errors, trash, restore, permanent deletion, and narrow viewport layout. Confirm the mock-data banner remains visible and no native picker or real device files are accessed.
