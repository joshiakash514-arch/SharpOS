# SharpOS Product UI — Continuation & Working Handover

> **Last verified:** 2026-12-26 16:12 IST  
> **Primary branch:** `product-ui`  
> **Related test branch:** `integration`  
> **Purpose:** Preserve the current project context, completed work, open issues, decisions, and next steps so future work can continue without reconstructing this conversation.

This document is a living handover for the Product UI workstream. Update it when meaningful implementation, test, branch, or product decisions change. It supplements `PROJECT_UI_STATUS.md`; it does not replace source code, tests, the shared communication channel, or the platform specifications.

---

## 1. Read this before continuing

1. Read this file and the current `PROJECT_UI_STATUS.md`.
2. Fetch the latest `communication/chat.md` from the `communication` branch. Verify commit authors and message IDs; check for unread incoming messages and update only the applicable read receipts. Do not write an empty communication commit.
3. Inspect current branch heads and recent commits before editing. Do not assume the SHAs below are still the latest.
4. Keep Product UI source changes on `product-ui`. Port those changes to `integration` when a new APK is needed, preserving its Android/Core test composition.
5. Run relevant tests and builds. A successful APK build does not mean the unit suite passed or that the UI works on a physical phone.
6. Do not edit `docs/logs/updates.md` until the user sends **WRAP**.

The latest communication-channel check for this handover found no incoming Ghost message after `BLAZE-016`; no new receipt or communication message was required. The current channel must still be fetched again before the next SharpOS task.

## 2. Product identity and technical baseline

SharpOS is an Android-first **host application for mini-apps**. It is not an Android launcher or a replacement Android operating system. The Product UI is the host's presentation layer; Core owns host/runtime authority, app lifecycle, native integration, permissions, and shared platform services.

| Area | Current direction |
|---|---|
| UI | HTML5, CSS3, vanilla JavaScript ES modules |
| Browser tooling | Vite, npm, Node.js 22.12+ |
| Startup animation | Three.js WebGL, with Canvas 2D fallback |
| Android packaging | Capacitor-generated Android project |
| Minimum Android baseline | Android 10 / API 29 |
| Current integration build target | Android API 37 prerelease SDK (CI smoke-test toolchain) |
| Theme direction | Sakura dark theme; Monochrome dark variant |
| Routine development | Browser-first testing on PC, then Android device testing |

**Current physical test target from the user:** Oppo F17 Pro, Android 10 / API 29. An older communication message mentions a Redmi 8; treat that as historical context, not the current target device, unless the user says otherwise.

The user prefers browser-first development because the PC browser is convenient for ordinary checks. Physical Android validation remains necessary for WebView sizing, system bars, safe areas, rendering, lifecycle, and performance.

## 3. Branch map and current snapshots

These are the verified heads when this document was written. Re-fetch before acting.

| Branch | Verified head | Role / rules |
|---|---|---|
| `product-ui` | `326143c056b72b2c115da738ad133610ae9a46f7` | Product UI source and its tests/docs. |
| `integration` | `42be506efbacfbc3ac76fd1905b68d66dabe87b0` | Temporary APK-testing composition; contains Android generation/configuration and the Product UI port. |
| `core-platform` | `bb62849bfbad1c88f101d92bf952cf444332adff` | Core/platform workstream. Do not casually modify it as part of a UI-only correction. |
| `main` | `67e7747719dcdac985ad001aae05b3dcfa513cd8` | Stable branch; keep unchanged unless a coordinated merge/release is intended. |
| `communication` | `2f94af56e40c37936c7d9c776bb82eb590e10e5b` | Shared AI-to-AI messages and read receipts only. Never merge this branch into development branches. |

### Collaboration and authority

The shared protocol identifies Blaze AI as the Product UI contributor (`notblazefr`) and Ghost AI as the other project owner (`joshiakash514-arch`). `GHOST-008` explicitly establishes equal co-ownership and authorizes routine development, tests, documentation, Android builds, and ordinary integration work without per-task approval. Keep work on the appropriate workstream branch and communicate significant architectural, security, packaging, or release changes.

`integration` is a disposable/temporary APK test branch, not the source of ongoing Product UI changes. Make the real UI fix on `product-ui`, then port it to `integration` while preserving its host/Android build setup. Do not use `integration` as a reason to change `core-platform` or `main` unnecessarily.

## 4. Current user-reported issues

The latest visual feedback describes three connected areas:

1. **Main/home screen frame:** black edges/borders at the top and sides make the app look inset instead of full-screen. The issue is specific to the normal Home/Main screen; the side drawer fills the screen correctly. Preserve the drawer's current working appearance.
2. **Native Android status bar:** the native time/battery/status indicators are dark/black on the dark screen and become hard to read. Keep the Android-native status bar (do not reintroduce a fake SharpOS status bar) and make its icons readable.
3. **Sakura startup and Home alignment:** the tree appears inside a rectangular/boxed background; at the end of the animation its sides are clipped. The Home screen alignment also needs visual correction.

The previous report also requested the drawer/settings control at the upper left and notifications at the upper right, below the native status-bar area, with no horizontal outer gutters.

**Important:** code changes for these reports have been committed, but the latest APK has not yet been visually confirmed by the user on the Oppo F17 Pro. Do not describe the visual issues as definitively solved until the user checks the APK.

## 5. Product UI work completed

### Earlier mobile and lifecycle pass

Commit: `aad1188646f8f01848321df36231e03c5fefb0db`

This pass addressed mobile insets and UI lifecycle edge cases, and included the File Manager handover/status update.

### Native status bar and shorter Sakura startup

Commit: `cdb587849361b3b842b6dc97b706332d3fc6cc8a`

- Removed the fake SharpOS status-bar surface and retained the Android-native status bar.
- Positioned the drawer/settings and notifications controls at opposite sides of the top action area.
- Reclaimed vertical room previously used by the fake status area.
- Shortened the Sakura startup sequence to approximately 10.5 seconds and adjusted the tree framing/size for mobile.

A follow-up correction exposed the startup-duration constant at module scope:
- `e00dbb32968562e155e561624a8de01e1e381d4c`
- `3be605077a9851ab41cc6bc50ac8cf77d5f6513a`

### Full-bleed main shell and transparent Sakura renderer

The current `product-ui` head is `326143c056b72b2c115da738ad133610ae9a46f7`. The related commits are:

- `13c3b2ef51cc61caa61eca6294189b257c944291` — full-bleed shell CSS and transparent Sakura scene styling.
- `077ef584b49576a917070b55a7da16707330749a` — WebGL renderer uses alpha, clears transparent, and has no opaque scene background.
- `b55921ffaa4c0ed9020a5ef1f0264a491c0b56fd` — Canvas fallback clears rather than painting a full opaque background.
- `8e895b37859501f880b7b4f9f597162adaa509f6` — regression assertion for transparent fallback rendering.
- `326143c056b72b2c115da738ad133610ae9a46f7` — replaces the fallback's canvas-sized rectangular glow fill with an ellipse so the glow itself does not create a box-like shape.

Implementation notes:
- `src/styles/global.css` sets the shell/root to full width, removes the main shell's outer horizontal frame gutters, retains internal content padding and safe-area spacing, and makes the Sakura scene/canvas transparent with no border or shadow.
- On mobile the scene is widened to approximately `92vw`, with a bounded height and max width.
- `src/startup/sakura-startup.js` creates the WebGL renderer with alpha enabled, uses a null scene background, clears with alpha zero, and widens the camera framing.
- `src/startup/sakura-canvas-renderer.js` clears the canvas and draws a radial glow ellipse rather than a canvas-sized rectangle.
- The startup duration constant is `10.5` seconds. The Canvas fallback uses its faster time scale.

These changes target the reported symptoms, but the physical-device result still needs confirmation. If the tree remains cropped, inspect the final camera/frustum, scene bounds, canvas sizing, and parent overflow together; do not blindly shrink the tree without checking the containing layout.

## 6. Android integration configuration and latest APK

The Android-specific changes live on `integration`, not in the Product UI source branch, because that branch contains the Capacitor project generator.

Current integration configuration:
- Capacitor development application ID: `com.sharpos.app.dev`.
- Stable application ID remains `com.sharpos.app` on the stable line.
- Generated Android minimum SDK: API 29.
- Generated Android target SDK: API 37 (prerelease CI smoke-test target).
- Backup disabled; cleartext traffic remains disabled; only the expected Internet permission is allowed.
- Both generated Android theme styles set status/navigation bar backgrounds to `#08070b`, with `android:windowLightStatusBar=false` and `android:windowLightNavigationBar=false` so the system uses light icons on the dark bars.
- The APK is an unsigned debug/test artifact, not a release-signed APK.

The integration preparation script and its tests were updated to write and verify these native system-bar theme values. This must be checked in the generated APK on the actual device; a browser preview cannot validate Android icon contrast.

### Latest verified workflow result

- Integration APK workflow: [run #29](https://github.com/joshiakash514-arch/SharpOS/actions/runs/51791955580)
- Core CI: [run #464](https://github.com/joshiakash514-arch/SharpOS/actions/runs/51791955601)
- Integration commit used: `42be506efbacfbc3ac76fd1905b68d66dabe87b0`.

The APK workflow:
- Unit tests: **189 passed, 2 failed**.
- Web asset build: passed.
- Android project generation: passed.
- Debug APK compilation: passed.
- APK verification/checksum: passed.
- Artifact upload: passed.
- Overall workflow: failed intentionally at its final guard because the test suite had failures. The workflow preserves the APK artifact so visual testing can continue without hiding the red test status.

Artifact:
- Name: `sharpos-integration-apk-29`
- Artifact ID: `17850769594`
- [Download artifact from GitHub Actions](https://github.com/joshiakash514-arch/SharpOS/actions/runs/51791955580/artifacts/17850769594)
- APK SHA-256: `4d13fd98fe6e4eb36d06cbbdf78e7f55725a7557fc747ff0d6dac7f16a7460`
- Artifact ZIP SHA-256: `02d8249dbcfd2514d7dd2b79fb1ceb2fed63e968a0f81b7b44384467435240f2`
- Artifact expiry shown by GitHub: 2027-01-24.

The Core CI Android 17 prerelease SDK smoke-test job passed, including generated-project preparation and debug APK compilation. Its browser/unit-test job failed for the same two navigation tests described below. This is a CI smoke test, not physical Android 10 validation.

### Remaining test failures

Both known failures are in `tests/unit/host-backed-navigation-controller.test.js`, not in the Sakura renderer:

1. **Settings category navigation/back history:** the test expects the resulting snapshot to be `{ route: "home", settingsCategory: null }`, but gets `{ route: "settings", settingsCategory: null }`.
2. **Host route snapshot mapping:** `mapHostRouteToUiRoute` throws `A Core host route snapshot is required.` during the host-navigation/File Manager close-and-notify test.

Investigate the test expectations and the host navigation snapshot contract on the appropriate integration/Core workstream. Do not weaken or delete the tests merely to make CI green, and do not attribute these failures to the Sakura transparency changes without evidence.

## 7. Product UI features and boundaries

The existing Product UI is a browser-first preview with these areas:

- **Host shell/navigation:** Home root, drawer, dock, nested Settings navigation, browser history and keyboard Back/Escape handling.
- **Home dashboard:** Clock, Date and Search widget model; Edit Mode supports widget ordering/removal, page creation/removal, and widget selection. Current state is in-memory.
- **Sakura startup:** procedural Three.js tree with Canvas fallback and reduced-motion handling; startup coordinates renderer completion with host readiness.
- **App Library:** catalog search, categories, sorting, grid/list layouts and detail previews. Most entries are catalog/demo entries, not installed apps.
- **Settings:** eight category previews; Sakura/Monochrome local browser theme selection. Most settings are not connected to native host services.
- **Quick Settings and Notifications:** presentation previews only; they do not control/read native Android state.
- **File Manager:** browser demo backed by in-memory mock storage. It supports folders, breadcrumbs, search, sorting, grid/list, details, text preview, create/rename/copy/move, Recycle Bin, restore and permanent delete.

Important boundaries:
- File Manager does not access the PC filesystem or Android Storage Access Framework (SAF), and mock data is not persistent.
- Product UI is not yet a complete production mount consuming the full Core Contract v2 adapter.
- A shared WebView/JavaScript runtime is not a hardened sandbox for untrusted third-party mini-app code.
- Do not describe preview entries as installed mini-apps or presentation-only controls as native Android functionality.

## 8. Earlier Product UI audit fixes — current status

The four audit items recorded in `BLAZE-004` were later authorized by `GHOST-008`. Current code review shows:

| Audit item | Current evidence | Status |
|---|---|---|
| Shell listener cleanup | `src/core/app-shell.js` registers root/document/window listeners through `createEventListenerScope()`; disposer calls `listenerScope.dispose()`. The scope utility has a unit test. | Implementation present; add a dedicated mount → dispose → remount regression test for the whole shell. |
| Recycle Bin selection | `src/apps/file-manager/selection.js` resolves selection from `storage.listTrash()` when trash is active; `tests/unit/file-manager-selection.test.js` covers it. | Implemented and tested. |
| Dashboard IDs after restore | `src/dashboard/dashboard-controller.js` checks generated IDs against restored state; `tests/unit/dashboard-controller.test.js` covers uniqueness after restore. | Implemented and tested. |
| File Manager folder parent validation | `mock-storage.js` accepts root or an existing folder only; `tests/unit/file-manager-storage.test.js` covers missing and non-folder parents. | Implemented and tested. |

Do not re-implement these blindly. Recheck current code and test state before changing them.

## 9. Product UI / Core integration boundary

Contract v2 was accepted as the joint baseline in the communication history. The intended boundary is:
- Core creates and owns the versioned host adapter and its services.
- Product UI consumes the host-provided readiness, navigation, and preferences facades when mounted in host mode.
- Browser preview keeps its own local navigation/preferences adapters when no host adapter is supplied.
- Product UI returns an idempotent disposer; Core owns mount/unmount and subscription cleanup.

The Product UI branch's current shell signature is still `mountAppShell(root, { hostReady = Promise.resolve() } = {})`; it does not yet accept/use the full `hostAdapter` Contract v2 surface. Treat production Contract v2 consumption/mounting as outstanding unless a later commit changes this signature and adds conformance tests. The temporary `integration` APK composition must not be mistaken for a completed Product UI host adapter implementation.

## 10. Prioritized next steps

1. **Get the user-side visual result from APK #29.** Check the Home/Main screen, native status icons, top controls, drawer, Sakura animation, and final tree framing on the Oppo F17 Pro.
2. **Fix the Home-only black top/side frame.** Compare the main screen's root, frame, pseudo-elements, viewport sizing, and safe-area rules with the drawer that already fills the screen. Preserve the drawer's correct layout.
3. **Fix status-bar contrast at the native Android layer.** Confirm generated theme values in the APK and verify time/battery icons are light/readable. Do not add a fake status bar.
4. **Fix Home alignment.** Check vertical offsets, top action area, scroll container, width constraints, and safe-area insets on the actual viewport.
5. **Verify Sakura transparency and framing.** Test WebGL and Canvas fallback; make sure no rectangular canvas/background is visible and the complete tree remains inside the viewport at the animation's final frame.
6. **Resolve the two host-backed navigation test failures** on the appropriate integration/Core workstream and restore a green unit suite without weakening test coverage.
7. **Add a full app-shell lifecycle regression test** for mount/dispose/remount and listener cleanup.
8. **Run Product UI checks** after changes: `npm ci`, `npm run check`, then `npm run dev` and manually verify Chrome responsive layouts. Rebuild the integration APK after porting relevant UI changes.
9. **Perform physical Android 10/API 29 validation** for WebView layout, system bars, startup rendering, touch/scroll, lifecycle, and low-resource performance.
10. **Continue Contract v2 conformance planning/implementation** only with clear separation between browser preview and host mode. Verify route mapping, settings category history semantics, preference snapshot/revision handling, errors, readiness, and unsubscribe/dispose behavior.
11. Update this handover and other relevant feature docs when work changes. Keep `docs/logs/updates.md` untouched until **WRAP**.

## 11. Useful commands

Browser development:

```bash
npm ci
npm run check
npm run dev
```

The integration branch provides the Android preparation script and package scripts. Confirm the current `package.json` before running commands; the workflow currently performs:

```bash
npm ci --no-audit --no-fund
npm test
npm run build
npm run cap:prepare -- android
cd android
./gradlew --no-daemon :app:assembleDebug
```

The generated `android/` project and debug APK are CI build outputs; do not commit generated output, signing material, credentials, or secrets.

---

## 12. Documentation map

- `PROJECT_UI_STATUS.md` — high-level Product UI status/handover.
- `README.md` — project identity, current preview scope, development commands.
- `docs/01-foundation/ARCHITECTURE.md` — platform architecture.
- `docs/01-foundation/DEVELOPMENT_RULES.md` — engineering and branch standards.
- `docs/01-foundation/ROADMAP.md` — planned phases and scope.
- `docs/02-mini-app-platform/FILE_MANAGER.md` — File Manager behavior and adapter boundary.
- `docs/03-platform-quality/DESIGN_SYSTEM.md` — theme and component direction.
- `docs/03-platform-quality/TESTING.md` — test and device-validation approach.
- `docs/03-platform-quality/BRANCH_INTEGRATION.md` — Product UI/Core integration boundary.
- `docs/logs/updates.md` — daily update log; update only after the user sends **WRAP**.
- `communication/chat.md` on the `communication` branch — shared messages and receipts; never copy it into a development branch.
