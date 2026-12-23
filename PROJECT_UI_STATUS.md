# SharpOS Product UI — Status & Handover

> **Last updated:** 2026-12-23  
> **Scope:** Product UI workstream on `product-ui`. This is not a whole-platform completion report.

## Product identity

SharpOS is an Android-first host application platform for bundled mini-apps. It is not an Android launcher or replacement operating system. The Product UI branch is currently a browser-first preview; it is not yet composed with Core Platform into a production Android host.

## Branch and collaboration rules

- Product UI implementation and documentation changes belong on `product-ui`.
- `core-platform` is Ghost's branch; review it read-only and do not push Product UI changes there.
- `main` is the stable integration branch. Do not merge without explicit approval.
- Inspect the latest branch state before editing; keep commits focused and verify every write.
- Keep the daily update log unchanged until the user sends `WRAP`.
- Discussion in the communication branch does not authorize product-branch implementation.

## Technology and design

- HTML5, CSS3, vanilla JavaScript ES modules, Vite, Node.js 22.12+, and Three.js.
- Android 10 / API 29 is the intended minimum compatibility baseline, not yet validated on a physical Android 10 device.
- Sakura is the default dark theme: black foundation, pink accent, white text, rounded surfaces and restrained glass effects.
- Monochrome is the near-black grayscale variant. Light mode is not currently offered.
- Browser-first PC testing is the routine workflow; Android emulator/device testing remains necessary for platform validation.

## Implemented Product UI preview

### Host shell and navigation
- Mobile-oriented shell, status area, drawer, dock, Home root navigation, nested Settings navigation, browser history and keyboard Back/Escape handling.
- Quick Settings and Notifications are presentation previews only; they do not control native Android state.
- Browser-preview navigation and readiness adapters are separate from production Core services.

### Sakura startup
- Three.js is the primary procedural startup renderer, with Canvas 2D fallback and a completed-scene reduced-motion presentation.
- Startup coordination waits for both renderer completion and the injected host-readiness task.
- Renderer appearance and performance still require visual/device validation; browser tests do not prove WebGL or Android behavior.

### Home dashboard
- Clock, Date and Search widget model; Home Edit Mode supports widget ordering/removal, page creation/removal and widget selection.
- Current dashboard state is in-memory. Host persistence, atomic transactions, full grid geometry and live mini-app widgets are not integrated.

### App Library and Settings
- App Library supports catalog search, category filters, sorting, grid/list presentation and app detail previews.
- File Manager is the only current demo launch target; remaining entries are planned and are not installed mini-apps.
- Settings has eight documented categories. Sakura/Monochrome local browser-preview theme selection works; other settings remain planned.

### File Manager
- First-party UI demo backed by an in-memory mock storage adapter.
- Supports root and nested folder browsing with breadcrumbs, scoped search, sorting, grid/list views, item details, text previews, create/rename/copy/move, Recycle Bin, restore and permanent delete.
- Dialogs support explicit Cancel and close controls. Recycle Bin entries can be selected for restore/permanent-delete actions. The latest interaction fix requires a fresh user-side `npm run check` plus browser verification.
- No PC filesystem, Android SAF, native storage, persistence or Core storage service is connected. Mock data resets when the view is recreated.

## Core integration boundary

Core Platform owns runtime/app lifecycle, permission and capability enforcement, native Android integration, Host services and navigation authority. Product UI owns presentation and user interaction. Shared boundaries include bootstrap/readiness, navigation, preferences and mount teardown.

The Product UI Integration Contract v2 review previously identified two unresolved preferences-contract details: an explicit snapshot schema and stale-write/revision-conflict behavior. Do not claim integration approval or begin host integration until the current contract is reviewed and the owners agree. Keep `core-platform` unchanged.

## Known gaps

- No integrated production host bootstrap, committed Android project or end-to-end APK from the combined branches.
- No real Android SAF/storage integration or persistent File Manager data.
- No hardened isolation for untrusted third-party mini-app code.
- No complete mini-app registry/runtime integration in Product UI.
- No automated DOM/UI or full Core/Product UI contract tests.
- Android 10 compatibility, native permissions, lifecycle, performance and physical-device behavior remain unverified.
- Product UI and Core currently have different dependency/toolchain baselines; reconcile only as an explicitly approved integration task.

## Verification

The user reported that `npm run check` (unit tests and production build) passed before the latest UI fixes. The current changes have not yet been run locally by the assistant. After syncing this commit, run:

```powershell
npm run check
npm run dev
```

Then verify in Chrome:
1. Open App Library and confirm the File Manager **Open demo** action follows the active theme in Sakura and Monochrome.
2. Open File Manager, create a folder, and confirm both the × and Cancel controls close the dialog without validation errors or creating a folder.
3. Open the new folder, create a nested folder, and verify breadcrumbs return to each parent.
4. Check the File Manager sort dropdown and App Library sort dropdown in both themes.
5. Recheck responsive layout and keyboard focus.

## Documentation map

- `docs/01-foundation/ARCHITECTURE.md` — platform architecture and boundaries.
- `docs/01-foundation/DEVELOPMENT_RULES.md` — development standards.
- `docs/01-foundation/ROADMAP.md` — planned phases and future scope.
- `docs/02-mini-app-platform/FILE_MANAGER.md` — File Manager UI and adapter boundary.
- `docs/03-platform-quality/DESIGN_SYSTEM.md` — theme and component direction.
- `docs/03-platform-quality/TESTING.md` — browser, unit, contract and Android validation.
- `docs/03-platform-quality/BRANCH_INTEGRATION.md` — branch ownership and integration boundary.
- `docs/logs/updates.md` — daily log; do not update until `WRAP`.
