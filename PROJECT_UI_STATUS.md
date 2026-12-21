# SharpOS Project UI Status & Handover

> **Purpose:** Persistent handover note for the Product UI workstream. This file is intended for the UI developer and future ChatGPT conversations; it is not a status report for the entire SharpOS platform.
>
> **Last updated:** 2026-12-21

## 1. Project identity

SharpOS is an Android-first application platform: one installable host app that runs independently organized mini-apps inside the SharpOS environment. It is **not** an Android launcher or a replacement operating system.

The repository is `joshiakash514-arch/SharpOS`.

## 2. Repository and collaboration rules

- Active development branch: `product-ui`.
- Stable integration branch: `main`.
- Make all development changes on `product-ui`; never commit directly to `main`.
- Do not push development changes to `core-platform` (owned by another developer).
- Inspect the current repository state and relevant files before changing anything.
- Preserve user changes and avoid overwriting local work.
- Keep commits focused and descriptive.
- A PR from `product-ui` to `main` may be opened when ready, but **never merge without explicit user approval**.
- Do not claim a change is complete until its GitHub state is verified.
- Do not assume backend/runtime services exist. Define and document contracts before depending on them.

## 3. Product and engineering direction

### Technology
- HTML5, CSS3, vanilla JavaScript ES modules.
- Vite + Node.js/npm for browser-first development.
- Capacitor and native Android project for future Android packaging.
- Three.js is implemented as the primary procedural Sakura tree startup renderer: trunk and branch growth, blossom canopy reveal, and falling petals. A matching Canvas 2D fallback and a completed-tree reduced-motion still are included.
- Android 10 / API 29 is the intended minimum compatibility baseline. The exact toolchain and SDK candidate still need validation; no APK build has yet verified it.

### Design identity
- Sakura visual identity: pure-black foundation, vibrant neon-pink accent, white text and supporting semantic accents.
- Clean sans-serif typography, rounded components, subtle glass treatments, restrained glow and efficient motion.
- Users manually select Sakura (default pink) or Monochrome (near-black grayscale); Light mode is deferred and there is no automatic system-theme-following mode.
- Exact token values and component details remain subject to visual prototyping, accessibility review and Android testing.

### Architecture and security
- Modular host with a central API gateway/registry and modular services.
- Request/response APIs plus asynchronous events.
- Per-app identity, scoped capabilities, fine-grained permissions and continuous host-side enforcement.
- Validate callers, permissions, types, schemas and request/resource limits.
- Typed, schema-validated JSON and approved binary formats.
- Quotas, cancellation, timeouts, lifecycle handling, explicit event subscriptions, structured errors, safe retries and idempotency.
- Privacy-aware audit logging, rate limiting, anomaly detection and temporary restrictions.
- v1 is limited to reviewed, bundled first-party mini-apps. Local `.sapp` importing/installing and Marketplace distribution are future scope.
- A shared WebView/JavaScript runtime is **not** a hardened sandbox. Do not claim strong isolation without a separately designed and tested boundary.

## 4. Planning decisions already recorded

- Host API / Runtime: modular services behind a central gateway and registry; request-response and async events; per-app identity and scoped permissions; validation and quotas; progress/cancellation/timeouts; explicit event subscriptions; structured errors, retry/idempotency; runtime enforcement and privacy-aware auditing.
- Design System & Visual Identity: Sakura direction, pure black + neon pink + white, clean sans-serif, rounded/glass components, restrained motion/effects, consistency-first design. Exact token values still pending.
- Sakura Startup & Customizer: startup animation and essential initialization run concurrently; Home is released only after both complete. If either finishes first, hold its completed state. Recoverable failure handling; no guessed timeout. Full-screen categorized customization studio, live preview, presets, manual save, history and reset; reduced-motion and quality/fallback behavior.
- Android compatibility: Android 10/API 29 baseline, dependency approval, compatible toolchain, adaptive performance, warning on unsupported devices, acceptance matrix required.
- Dashboard planning: multiple customizable pages, edit mode entered by long-pressing empty space, default Clock/Date/Search widgets, favourites separate, constrained widget API, local backup v1.
- Navigation planning: floating glass navigation pill for Home, App Library and Recent Apps; Settings/secondary controls in a side drawer; safe areas and Android Back behavior.
- File Manager planning: scoped storage / Android Storage Access Framework, file operations and Recycle Bin; no cloud storage in v1.

Planning decisions are requirements, not proof that the features have been implemented.

## 5. Implemented repository foundation

The following foundation files have been added on `product-ui`:
- `.editorconfig`, `.gitignore`, `.nvmrc`
- `README.md`
- `package.json`, `vite.config.js`, `index.html`
- `src/config/app.js`
- `src/services/preferences.js`
- `src/core/app-shell.js`
- `src/components/navigation.js`
- `src/styles/tokens.css`, `src/styles/global.css`
- `tests/unit/preferences.test.js`, `tests/unit/routes.test.js`

Foundation behavior includes a browser-first host shell, provisional semantic Light/Dark tokens, basic navigation surfaces/placeholders, route metadata and a safe theme-preference adapter. It is a scaffold, not a functioning Android host or mini-app runtime.

### Mobile OS launcher UI (current browser foundation)

The first mobile-OS visual pass is implemented in `src/core/app-shell.js` and `src/styles/global.css`:
- Replaced the conventional website-style welcome/dashboard presentation with a full-screen, phone-shaped launcher shell.
- Added a status bar with a live local clock, device-style indicator placeholders, and a quick-settings/menu entry point.
- Added a premium glass-style Home clock/date, translucent glass app icons, a darker glass bottom dock with a brighter selected destination, and gesture navigation indicator. Removed the Sakura identity widget from Home to keep the dashboard focused.
- Added a slide-out drawer with manual Light/Dark selection.
- Added responsive sizing and Android safe-area-aware spacing.
- App Library, Recent Apps, and Settings are still placeholder destinations; Files is visibly marked as coming soon.
- The current status, Wi-Fi, and battery symbols are visual placeholders, not readings from Android system services.
- Browser visual review has been performed by the user at a basic level and the current pass was accepted as good for now. Interaction, accessibility, viewport, and Android WebView checks remain outstanding.

This is a mobile-OS-inspired host UI running in a browser preview. It is not an Android launcher or an installable OS.

### Sakura startup scene (current implementation)
Added on `product-ui`:
- `src/startup/startup-coordinator.js` — coordinates initialization and animation completion using both tasks.
- `tests/unit/startup.test.js` — tests coordination and argument validation.
- `src/startup/sakura-three-renderer.js` — procedural Three.js Sakura tree composed of separate tapered structural parts: exposed surface roots, a thicker irregularly curved trunk, three upward-splitting crown leaders, primary boughs sweeping outward and upward at varied angles, secondary branches and fine twigs. The canopy now uses larger, denser blossom clusters for a rounded, uneven silhouette instead of a flat symmetrical fan. Each part grows from its own attachment point with eased scaling before petals shed.
- `src/startup/sakura-renderer.js` — renderer adapter that selects Three.js and falls back to the Canvas 2D renderer if WebGL setup fails.
- `src/startup/sakura-canvas-renderer.js` — lightweight 2D fallback updated with a curved trunk, smooth Bézier branch paths, a wide blossom canopy and drifting petals.
- Startup overlay and dual-canvas renderer selection integrated into `src/core/app-shell.js` and `src/styles/global.css`.
- The scene is a finite ~14.5-second sequence rather than a loop; startup coordination still waits for animation and browser initialization.
- Follow-up visual refinement: after the user supplied a natural Sakura reference, the tree was rebuilt around a continuous curved trunk and an organic branch hierarchy. Primary limbs now emerge at staggered trunk heights; secondary limbs and fine twigs follow smooth curved paths. Each limb scales from its attachment point with eased timing instead of revealing indexed tube segments, reducing the mechanical/stuttering look. The canopy is broad and asymmetric, with blossoms placed along outer twigs and a gentler petal-shedding phase. The Canvas 2D fallback was updated to follow the same silhouette.
- Vite now separates Three.js core and post-processing addon chunks to reduce the initial bundle warning.
- Reduced-motion mode renders a still completed scene; device-pixel ratio and particle count are capped.
- `tests/unit/sakura-renderer.test.js` covers Canvas fallback, no-Canvas behavior, reduced motion, and adapter fallback when WebGL setup fails.
- Home content remains unavailable until startup animation and placeholder browser initialization both complete.
- README and Testing documentation describe current limitations.

The browser initialization is deliberately a placeholder. Real host bootstrap, measured automatic quality adaptation, Capacitor/Android packaging, runtime, app registry, platform services and production mini-apps are **not implemented**. Three.js is now a runtime dependency; run `npm install` after syncing.

### Latest Sakura visual review — 2026-12-19
- The user confirmed that the revised growth animation is smooth.
- The latest browser screenshot still reads as a small, umbrella-shaped tree rather than the intended mature Sakura silhouette. Remaining visual issues: the trunk needs more natural character and a stronger root flare; the canopy needs more depth and rounded, irregular volume; branches should have more varied upward and outward directions; blossom coverage should feel fuller and less like evenly spaced individual clusters.
- The latest geometry pass was pushed in commit `8ac1dc6` (followed by README, Testing and handover documentation updates). It thickens and curves the trunk, adds crown leaders and varied primary boughs, and increases blossom density. The user considers it good enough to pause for today but explicitly wants another visual improvement later.
- Do not treat the Sakura tree as visually finished. Resume from the user's latest screenshot and focus on silhouette, trunk character, canopy depth and blossom massing before changing animation timing again.
- The latest geometry revision has not yet been confirmed by a fresh user-reported `npm run check`; the earlier 16-test/build result predates these later tree changes.

## 6. Current testing status

### User-confirmed local verification
- The user ran `npm run check` on the latest Sakura startup coordinator version: **12 tests passed, 0 failed**, and Vite production build succeeded.
- User reported `npm run check` after the Three.js update: 16 tests passed and Vite build succeeded. The build emitted a >500 kB chunk warning before the vendor chunk split was added. User also reported the initial camera framing showed mainly the trunk; the camera framing fix and chunk split have since been pushed but are not yet locally re-verified.
- Node.js 22.12+ is required by the project. A fresh extracted folder needs `npm install`; overwriting source files in an existing folder normally does not require reinstalling unless dependencies changed.
- The current `product-ui` branch does not contain `package-lock.json`; Core's branch has its own lockfile. Reconcile dependencies and generate one agreed lockfile only as part of an approved integration task.

### Testing approach
- Browser on PC first for routine UI work and responsive checks.
- Then Android emulator and physical-device validation, including the user's Redmi 8 target where practical.
- Browser success does not establish Android WebView, native plugin, permission, storage, lifecycle or device compatibility.

## 7. Known gaps / not yet built

- Real host bootstrap and platform initialization.
- Measured automatic quality adaptation; the Three.js renderer and Canvas 2D fallback are implemented, but visual and performance verification on real browsers/devices remains outstanding.
- Sakura Customizer UI and persistence/history.
- Full Home dashboard, app library, recent apps and settings functionality (current screens are scaffolds/placeholders).
- Mini-app manifest validation, registry, lifecycle manager and runtime.
- Host API services, permission prompts/enforcement and app-scoped storage.
- File Manager and native Storage Access Framework integration.
- Capacitor project, Android Gradle setup, APK, native permissions/plugins and Android test matrix.
- Browser UI/interaction tests, integration/contract/security tests and device tests.
- Final accessibility and performance validation.
- Exact design tokens and detailed visual review.

## 8. Immediate next steps

1. Continue refining the mobile OS Home screen: app icon system, dock behavior, wallpaper/background, responsive layouts, and touch interactions.
2. Build a functional full-screen App Library with search, categories, sorting, favourites, and empty states using real registered app metadata when available.
3. Build the Settings information architecture and functional appearance/device preference screens; keep unavailable native settings clearly marked.
4. Add a Quick Settings / notification shade with honest browser-preview behavior and a documented native integration contract for real Android status.
5. Add Recent Apps behavior and Android-style Back / Escape handling across overlays and destinations.
6. Add browser UI and interaction tests, keyboard/accessibility checks, and viewport screenshots.
7. Revisit the Sakura tree visual design later: use the latest screenshot as the baseline and improve the mature-tree silhouette, sculpted trunk/root flare, layered canopy depth and natural blossom massing. Preserve the already-smooth growth timing; verify the latest geometry with `npm run check` and browser testing before calling it done.
8. Define and implement real host bootstrap, app registry, lifecycle, and Host API contracts before connecting production mini-apps.
9. Validate the Capacitor/Android toolchain and API 29 baseline, then test emulator and physical devices before claiming Android compatibility.
10. Keep this handover and the relevant docs synchronized with verified implementation.

## Latest navigation shell foundation — 2026-12-20

Implemented on `product-ui`:
- Added `src/navigation/navigation-controller.js` with an allowlisted top-level route stack and nested Settings category entries.
- Connected Home, App Library, Recent Apps placeholder, and Settings destinations to the stack.
- Added browser History snapshots so browser Back and Forward restore the corresponding SharpOS preview destination.
- Added keyboard Escape/Backspace handling; a visible drawer is dismissed before route history is changed.
- Added unit tests for invalid routes, duplicate route selection, Settings detail nesting, root behavior, and history snapshot restoration.
- Updated the navigation contract, roadmap, README, and testing guidance.

This is a browser-preview navigation foundation only. Native Android Back integration, gesture arbitration, route authorization through the Core Platform Host API, real mini-app destinations, and lifecycle-aware navigation remain pending. No Recent Apps functionality was added, in line with the decision to defer it until apps exist. Local tests/build and browser interaction verification are still required.

## 9. Working with this handover in a new chat

At the start of a new SharpOS conversation:
1. Read this file from the `product-ui` branch.
2. Inspect the live branch and compare it with `main`; this file may be stale.
3. Verify the current GitHub files/commits before assuming any status.
4. Ask the user for local test output only when it is not already available.
5. Update this file when meaningful implementation, testing, decisions or next steps change.

**Important:** This is a continuity aid, not a substitute for inspecting the live repository. GitHub and verified test results are authoritative.


## Latest Sakura renderer integration — 2026-12-19

The uploaded procedural renderer has now been integrated into the existing startup pipeline on `product-ui`. A deterministic shared tree model drives both the Three.js primary renderer and Canvas 2D fallback. The model builds a hierarchy of roots, trunk, primary/secondary/tertiary branches, blossom positions and falling-petal origins. The medium profile currently generates roughly 390 branch records, about 7,400 blossom points and 140 petal origins; the full sequence completes at approximately 18 seconds. Reduced-motion mode shows the fully blossomed tree as a still and omits falling-petal animation.

The renderer adapter now exposes the lifecycle expected by the startup coordinator and resolves only when the animation reports completion, so Home remains gated until both startup tasks finish. The Canvas fallback handles unavailable 2D contexts safely. Unit coverage was expanded for deterministic model generation, phase timing, reduced motion and fallback selection. **Verification still pending:** a fresh local `npm run check` and real-browser WebGL visual review. Do not treat shader compilation, performance or final tree appearance as verified until those checks are run.


## Latest Sakura scene update — 2026-12-20

The user supplied two new files: `sakuraStartup.js` and `example-usage.js`. The scene implementation is now stored as `src/startup/sakura-startup.js`; `src/startup/sakura-three-renderer.js` adapts its API to the existing host contract. The new scene has four explicit stages (0 Roots, 1 Bark, 2 Blossom, 3 Petals), recursive branching, a bark texture reveal, five-petal blossom sprites, animated falling petals plus petals settled on the ground, rocks, floating dust, bloom post-processing and a slow cinematic camera orbit/push-in. Its duration is approximately 18 seconds.

Integration changes on `product-ui`:
- The startup renderer adapter forwards `onStage` and continues to use the Canvas 2D fallback when WebGL initialization fails.
- The startup overlay message now changes with each of the four scene stages.
- The new scene stops requesting animation frames after its final frame, supports replay/seek/stop/dispose, and has idempotent cleanup. Shader reveal smoothsteps were normalized to ascending edge order.
- The Canvas fallback reports the same four stage indices, though it remains a simplified 2D rendering path.

**Still unverified:** no local `npm run check` or real-browser WebGL visual/performance review has yet been reported for this update. The new scene imports Three.js addons already covered by the existing Three.js dependency. Its quality option is currently a host-level compatibility parameter; the uploaded scene has one authored particle profile rather than measured adaptive quality tiers. Do not mark the tree visually finished until the user inspects the complete 18-second startup sequence.


## Home dashboard visual refresh — 2026-12-20

The user requested a more aesthetic Home screen and asked for inspiration from other operating systems. The Home composition has been revised on product-ui: compact SharpOS identity header; large live clock/date hero with restrained orbital Sakura detailing; Sakura identity card; refined Quick access grid; and quieter footer. Design references are broad principles only: Nothing OS typographic restraint/monochrome discipline, Pixel glanceable hierarchy, and iOS spacing/material layering. The existing startup animation is unchanged and remains cinematic/automatic. Shortcuts still route to foundation screens; Files remains disabled. No real weather/calendar/network/battery data is fabricated. Visual verification is pending: ask the user to pull and inspect desktop, narrow, short-height and light-theme layouts, then run npm run check. Do not call the Home experience finished or claim responsive/browser verification until reviewed.


## Home launcher redesign v2 — 2026-12-20

Screenshot review showed that the prior Home read as a promotional landing page: two large marketing cards, excessive micro-labels and repeated navigation shortcuts. Replaced it with a quieter wallpaper-led launcher: simple live clock/date, subtle Sakura watermark/ambient petals, compact app shortcuts, and the existing bottom dock as primary navigation. No fabricated widget data or additional app features were introduced; Files remains disabled. User visual acceptance and viewport testing are still pending.


### Sakura-inspired Home composition

Following the user's visual reference, Home now uses a floral Sakura canopy across the upper area, a large live clock/date, two compact widget-style panels (Focus is explicitly marked coming soon; Sakura theme links to Settings), a two-row app icon grid, page indicators and a softer glass dock. Only implemented destinations are interactive; Files, Notes, Calendar, Gallery, Wallet and Focus are visibly unavailable placeholders. The layout intentionally leaves breathing room rather than filling the viewport. Browser visual and viewport verification remain pending.


## Home visual refinement — 2026-12-20

After reviewing the user's reference screenshot, refined the existing composition without changing its layout: replaced the single sweeping branch line with a layered organic branch silhouette, varied blossom rotations, tightened widget proportions and internal spacing, and unified all eight app glyphs as consistent outline icons. The active dock destination now has a restrained pink focus outline. Existing placeholder destinations remain disabled and clearly labeled; the Sakura theme widget still routes to Settings. No startup-scene behavior or feature scope changed. Local browser appearance and `npm run check` remain pending user verification.


## App Library foundation — 2026-12-20

Started the next Product UI milestone after Home visual acceptance. Read the App Library requirements in `docs/01-foundation/MODULES.md`, presentation guidance in `docs/03-platform-quality/DESIGN_SYSTEM.md`, and host navigation contract in `docs/02-mini-app-platform/NAVIGATION.md`.

Implemented on `product-ui`:
- A separate first-party preview catalog module for File Manager, Theme Studio, and Sakura Customizer.
- Responsive App Library grid/list presentation.
- Category filters and search across app name, description, category, and tags.
- Clear Planned labels and explanatory copy so the preview catalog is not misrepresented as installed or launchable apps.
- Unit tests for catalog identity and search/category filtering.

Not implemented yet: live registry integration, app launch, recent-use/install metadata, sorting by runtime metadata, favourites/pinning persistence, context menus, enable/disable, permission shortcuts, app data clearing, or removal. These depend on the App Registry, Mini-App Manager, app lifecycle, and host service contracts. No native Android or Core Platform files were changed. Build/test and browser visual verification remain pending.


## Settings overview foundation — 2026-12-20

Following the user's choice of the visual overview layout and balanced density, added the Settings UI foundation on `product-ui`:
- A visual-first Settings overview with compact personalization summary, working local Light/Dark theme quick control, and balanced category cards.
- Search across category names, descriptions and grouped setting names.
- All eight documented categories in roadmap order: Appearance, Apps, Permissions, Storage, Notifications, Security & Privacy, System, and About.
- Category detail previews with clear Ready/Planned labels. Appearance exposes the existing local theme preference; other settings are not presented as functional before their host services exist.
- Added a settings catalog module and unit tests for category order, search and lookup.

Not implemented: native/device settings, app registry integration, permission management, storage/backup services, notifications, security controls, theme manager, wallpaper controls, and other planned sub-settings. No Recent Apps work was started. Local test/build and browser visual verification remain pending user review; no Android compatibility claim is made.

## Settings overview foundation — 2026-12-20

The user selected the documented **visual overview** layout with **balanced** density. The Settings surface is implemented on `product-ui` using the eight roadmap categories in their documented order: Appearance, Apps, Permissions, Storage, Notifications, Security & Privacy, System, and About.

Implemented:
- Visual-first Settings header and overview area with a Sakura identity entry and compact Appearance quick control.
- Searchable category index covering category names, descriptions, and grouped setting names.
- Dedicated category detail previews with a return-to-overview action.
- Functional Light/Dark theme selection using the existing local preference adapter.
- Responsive two-column category cards, balanced spacing, visible keyboard focus, light-theme styling, and clear Planned/Ready status labels.
- Settings category catalog and unit tests for category order, search, and lookup.
- README and testing guidance updated.

Scope boundaries:
- Only Light/Dark theme selection is currently functional.
- Other category rows are informational previews marked Planned; they do not pretend to grant permissions, inspect storage, manage notifications, or alter native system settings.
- Theme Studio and Sakura Customizer remain separate planned experiences; Settings provides their future entry points rather than duplicating their editors.
- No native Android services, permission manager, app registry, storage service, notification service, or security dashboard were added.
- Recent Apps and Sakura startup behavior were not changed.

Verification still required: run `npm run check`, then inspect Settings in the browser at desktop and narrow mobile widths, including search, category detail/back navigation, Sakura/Monochrome persistence, keyboard focus, and short viewport heights. No local browser or Android visual verification is claimed.


## Appearance theme update — 2026-12-20

The appearance quick control now offers two dark variants only:
- **Sakura** is the default, preserving the pink-accented SharpOS identity.
- **Monochrome** is a near-black, grayscale variant with neutral white/gray accents.

The local theme preference now accepts `sakura` and `monochrome`. Existing stored `dark` values migrate to Sakura; old `light` or invalid values safely fall back to Sakura. The drawer and Settings Appearance page share the same two-way control. Light mode is deferred. Preference tests were updated for defaults, migration, persistence, invalid values and storage failures. Browser visual verification and `npm run check` are still pending.


## Appearance transition — 2026-12-20

Added a brief 420ms transition when switching between Sakura and Monochrome from either Appearance control. Background/surface colors, text, borders, shadows and grayscale treatment transition together; the temporary transition class is removed after the change. The transition is disabled under `prefers-reduced-motion: reduce`. Theme persistence and selected-state behavior are unchanged. Local browser visual verification and `npm run check` are still required.


## Navigation polish and Home-root behavior — 2026-12-20

- Home is now a true launcher root. Selecting Home from another destination resets the route stack to a single Home entry; selecting it while already on Home is a no-op. Browser Back at the root is kept on Home rather than exposing a stale in-app destination.
- Expanded the drawer with direct Home, App Library, Recent Apps, Settings, and About shortcuts, plus the Sakura/Monochrome appearance switch and a clear UI-preview status note. About opens the documented Settings > About category; the page remains a preview where platform data is not yet available.
- Added restrained screen-enter transitions, reduced-motion handling, drawer scrolling for short viewports, keyboard-visible focus, and basic drawer focus return/expanded-state semantics.
- Local `npm run check` and browser/device verification are pending; no test/build result is claimed here. Native Android Back and runtime navigation remain integration work.


## Home Dashboard model foundation — 2026-12-20

Added `src/dashboard/dashboard-controller.js` and `tests/unit/dashboard-controller.test.js` on `product-ui`. The controller provides a versioned in-memory dashboard snapshot, default Clock and Date widget entries, a built-in Search widget type, one instance per widget type, widget remove/reorder operations, page create/select/remove operations, and validated snapshot restoration with defensive cloning.

This is intentionally a model foundation, not a completed dashboard editor. The existing Home visual is unchanged. Still to implement: long-press/Edit Mode entry, widget picker and preview, grid/placement controls, page indicators and gestures, reset/confirmation UX, persistence through a host-owned transaction, and integration with the documented Widget API. Do not use localStorage as the canonical dashboard store or claim a change is saved until the host confirms it. Unit tests were added but have not been run in this session; user should run `npm run check` locally.


## Home Dashboard Edit Mode prototype — 2026-12-20

The Home screen is now connected to the in-memory dashboard controller on `product-ui`. The first Edit Mode UI includes:
- Long-press entry from the Home surface plus an explicit Customize control.
- Built-in Clock, Date and Search widget cards.
- Add-widget picker with one-instance-per-type enforcement.
- Widget move-up/move-down and remove controls.
- Add, switch and remove dashboard pages, with protection against removing the last page.
- Done to retain edits in the current in-memory preview session; Escape cancels and restores the snapshot from Edit Mode entry.
- Responsive styling and reduced-motion handling.

The current dashboard remains non-persistent. Search is a presentation placeholder and is not connected to installed-app search. There is no drag-and-drop grid, native host transaction, or Core Platform storage integration. The user must run `npm run check` and inspect long-press, editor controls and page behavior in the browser before this milestone is considered verified.


## Latest Home Dashboard and drawer polish — 2026-12-20

Following the dashboard Edit Mode prototype, the user requested two presentation changes:
- Removed the normal Home-screen Customize control and moved the entry point into the navigation drawer as **Customize Home**. Selecting it from another destination returns to Home and opens Edit Mode.
- Corrected the dashboard page indicators, which were previously receiving button-default styling because the CSS selector did not match the rendered button elements. The active page now uses a compact elongated pink indicator; inactive pages are small rounded dots. Edit Mode page selectors are compact pills.
- Updated the relevant styling to avoid `color-mix()`, keeping this UI path compatible with the Android 10 / older WebView baseline.

The changes were pushed to `product-ui`:
- `cd60086` — move Home customization into the drawer.
- `b3f772c` — refine page indicators and Edit Mode page selector styling (latest commit at the time of this update).

The user pulled the changes and confirmed that they work. This is user-reported browser verification; no new `npm run check` result was reported for these final polish commits.

### Vite development-server WebSocket note

The user previously saw Vite HMR WebSocket handshake errors (`ERR_CONNECTION_RESET` / `ERR_CONNECTION_REFUSED`). These concern the development server's hot-module-reload connection, not necessarily the app's runtime. If the preview itself works, basic UI testing can continue temporarily, but hot reload may be unavailable. Restart `npm run dev` and check the configured port if the warnings persist; do not treat a recurring broken HMR connection as a healthy development setup.

### Current dashboard interaction status

- Long-press Home to enter Edit Mode; the drawer's **Customize Home** entry is the explicit alternative.
- Widget add/remove/reorder and page add/select/remove controls are part of the in-memory prototype.
- Done keeps changes for the current preview session; Cancel restores the snapshot from Edit Mode entry.
- Dashboard state is still in-memory only and is not persisted across reloads. Host-owned storage/transaction integration remains future work.
- Recent Apps remains intentionally deferred until actual apps are available.


## Quick Settings and notification centre preview — 2026-12-20

Implemented on product-ui:
- Added an expandable **Quick Settings** section inside the left navigation drawer. Wi-Fi, Bluetooth, Do Not Disturb, Airplane mode, and brightness are explicitly disabled preview controls; they do not read or change device state.
- Added a separate notification bell in the status area that opens a right-side Notifications panel.
- The drawer and notification panel are mutually exclusive and share a dismissible scrim. Escape/Back closes the notification panel first, then the drawer, before navigating route history.
- Added empty notification state and clear copy that device notifications and notification history are not connected.
- Added safe-area-aware, responsive panel styling and a scrollable drawer.

The implementation deliberately does not add top-edge pull-down gestures, preserving Android's real system notification shade and Quick Settings gestures. No native Android controls, notification listener, brightness API, notification history, or live device status have been implemented. These browser-preview surfaces must remain clearly marked as previews until the Core Platform/native integration contract is available.

Changed files:
- src/core/app-shell.js
- src/styles/global.css
- docs/03-platform-quality/TESTING.md

Verification: no local npm run check or browser interaction result has been reported for this milestone. Pull product-ui, run npm run check, then verify drawer expansion, right-side panel behavior, mutual exclusion, scrim/close/Escape handling, focus return, narrow/short layouts, both themes, and reduced motion.


## App Library refinement — 2026-12-20

Expanded the existing catalog presentation rather than rebuilding it:
- Added deterministic alphabetical and category sorting.
- Refined app cards with clearer hierarchy and dedicated Details actions.
- Added individual app detail previews showing description, category, tags and explicit Planned / Not installed status.
- Search, category filters and grid/list switching remain supported; changing search/filter closes any stale detail preview.
- Added catalog sorting unit coverage and updated testing guidance.

No app launch, installation, registry lookup, or native service was introduced. All three catalog entries remain planned first-party previews. Local test/build and browser visual/accessibility checks are pending user verification.


## File Manager first mini-app demo — 2026-12-20

Started the first first-party mini-app UI on `product-ui` using a dedicated module and storage-adapter boundary.

Implemented:
- File Manager route, Home Files shortcut, and App Library **Open demo** entry.
- Responsive grid/list browser, nested folder navigation, breadcrumbs, current-folder filename search, and name/date/size sorting.
- File details, metadata, text preview for sample text entries, folder creation, rename, and delete with confirmation.
- Stable mock entry IDs and an asynchronous adapter with list/get/create/rename/delete/preview methods.
- Explicit **MOCK FILES** notice and footer. Seeded content is fictional and is not read from the PC or Android device.
- Unit tests for directory listing, nested listing, create/rename/delete, duplicate/empty names, non-empty folder protection, and preview behavior.
- `docs/02-mini-app-platform/FILE_MANAGER.md` records the UI adapter seam and the future Core/SAF integration boundary.

Integration boundary:
- UI imports only the mock adapter in the current demo. No direct filesystem, browser File System Access API, Capacitor, Android, or native bridge access was added.
- The future Core-backed adapter must be agreed with the Core owner against the dedicated first-party storage service in `STORAGE.md`; this UI contract is provisional and does not claim the service exists.
- Copy/move, bulk operations, archive support, real image/document previews, trash/recovery, and Android SAF access remain future work.

Verification: GitHub source and branch state are confirmed, but no local `npm run check` or browser interaction result has been reported for this milestone. User should pull `product-ui`, run `npm run check`, and inspect the File Manager demo at desktop and narrow mobile widths.


### File Manager route test follow-up — 2026-12-20

After the user ran `npm run check`, 42 tests passed and the route registration test failed because its expected route list predated the new `files` route. Updated `tests/unit/routes.test.js` to include and validate `files`. The user should pull and rerun `npm run check`; no post-fix local result is available yet.


## File Manager v2 — copy, move and Recycle Bin

Expanded the first-party File Manager demo on `product-ui`:
- Added asynchronous mock adapter operations for file/folder copy, move, trash listing, restore, permanent deletion, and emptying trash.
- Folder copy recursively duplicates its sample tree with new stable mock IDs. Folder move/copy rejects self/descendant destinations and name collisions.
- Delete now moves the selected item and its descendant tree into the mock Recycle Bin. Restore returns the tree to its original parent, falling back to root if that parent is unavailable.
- Added UI actions for Copy, Move, Move to bin, Restore, and Delete forever, plus a Recycle Bin view.
- Replaced browser text prompts with an in-app SharpOS dialog for create, rename, copy and move. Destructive confirmation dialogs are also in-app.
- Expanded unit coverage for recursive copy, move validation, trash/restore, permanent deletion, and fallback restore.
- Updated `docs/02-mini-app-platform/FILE_MANAGER.md` with the provisional adapter contract and Core integration boundaries.

All operations remain in-memory mock behavior. They do not access real PC/Android storage and are not persistent. The Core storage API names and semantics remain provisional pending agreement with the Core owner.

**Verification pending:** run `npm run check` and inspect copy/move dialogs, recursive folder operations, trash/restore/permanent delete, error states, and narrow viewport layout in the browser. No test/build result is claimed for this update.


### File Manager v2 test follow-up

- Fixed the recursive-copy test setup: the original test attempted to copy the seeded `Documents` folder into the root, where an item named `Documents` already exists. The adapter correctly rejected that collision.
- The test now creates a fresh `Archive` destination, verifies the copied nested contents, then separately asserts that a second copy into the same destination is rejected.
- Commit: `2caaaa1`.
- Verification remains pending until the updated branch is pulled and `npm run check` is rerun locally.

## Sakura startup renderer consolidation — 2026-12-20

Consolidated the startup renderer path on `product-ui` after the user reported a visual change following ZIP replacement:

- The renderer adapter now imports the authored `createSakuraStartup` scene directly as the sole primary WebGL implementation.
- Removed the redundant `sakura-three-renderer.js` forwarding wrapper.
- Removed OrbitControls and all manual camera override logic. Startup camera movement is fully cinematic and automatic, as previously specified.
- Retained the Canvas 2D fallback and its tree model for environments where WebGL cannot initialize. This fallback is still a distinct lightweight renderer and is not claimed to be pixel-identical to the primary Three.js scene.
- The WebGL context creation error is an environment/browser capability issue when it occurs; this refactor does not itself guarantee WebGL will become available. If WebGL remains disabled, the Canvas fallback will still be selected.

Verification: source changes were reviewed, but tests/build and browser visual verification have not been run in this environment. Pull `product-ui`, run `npm run check`, then inspect the startup animation. If the Canvas fallback still appears, test WebGL availability in the same browser and report whether the browser's WebGL test succeeds.


## 12. Cross-branch audit — 2026-12-21

### Repository snapshot
- `product-ui` head reviewed: `abd7d6f901deac3e78de2b3a8ef6d1e459dafb60` (`Document Sakura renderer consolidation`).
- `core-platform` head reviewed: `52dcc54f2b89463c5174361560926256586e5bc0`.
- Core PR #2 remains open and draft, targeting `main`. No merge was performed.
- Core CI runs #222 and #221 were inspected: browser test/build and temporary Android debug-APK smoke jobs both completed successfully. This is Core-branch CI evidence, not combined Product UI validation.

### Confirmed Product UI integration gaps
1. `src/main.js` now retains the `mountAppShell` disposer and invokes it on browser `pagehide`. `mountAppShell` teardown is idempotent.
2. `src/core/app-shell.js` constructs `createNavigationController()` and uses browser History as its active navigation authority. This is acceptable only as a browser-preview implementation; production composition must consume Core's injected `host.navigation.open` rather than run a competing production history/route system.
3. `src/services/preferences.js` reads/writes `localStorage` directly. Production platform preferences must use the injected preferences facade; localStorage belongs behind a clearly separated browser-preview adapter.
4. The immediate browser readiness value is now isolated in `src/services/browser-preview-host.js`; `mountAppShell(root, { hostReady })` accepts an injected readiness promise and the coordinator still waits for it alongside Sakura completion. Production Core host readiness is not yet wired.
5. `renderNavigationState()` now retains the File Manager disposer and calls it before route content replacement and during shell teardown.
6. Product UI's mount API currently accepts only `root`; Core's current composition contract expects `mountUi(root, { host, registerCleanup })` and requires the returned cleanup function. The Core adapter currently provides required `navigation.open` and optional preferences; Core's current `createHostPlatform()` only wires navigation, so the preferences provider still needs Core-side implementation.

### Integration constraints and non-findings
- Do not copy Core files or modify `core-platform` as part of Product UI work. Core owns host runtime, navigation authorization/history, service registry, capability authority, Android/Capacitor integration, and host composition.
- Do not merge PR #2 yet. Its CI is green, but the PR itself remains draft and the Core composition module documents that production `src/main.js` wiring and Product UI adapter adoption are still pending.
- Do not combine dependency manifests/lockfiles by hand: Product UI currently uses Node `>=22.12.0`, Vite 7 and Three.js; Core uses Node 24, Vite 8 and Capacitor 9.2.0. Reconcile under one agreed toolchain and clean install.
- File Manager remains mock-only. Its current storage interface is provisional and is not a finalized Core storage contract.
- The Sakura renderer consolidation is structural; no visual redesign was intended. Chrome is the user's current browser test environment; Opera WebGL remains a deferred environment issue.
- The Product UI branch was inspected remotely. No local `npm run check`, production build, DOM test, or Android device test was run during this audit. Do not mark those checks as passed based on Core CI.

### Audit disposition
The UI is a useful browser preview but is not ready for cross-branch integration. The next engineering task should be a small Product UI lifecycle/injection refactor against the documented Core adapter shape, after the Core owner confirms the final mount signature and preferences facade availability. Fix disposer ownership and File Manager route teardown as part of that task; add tests and update this handover after each milestone. Do not start File Manager v3 until these integration seams are addressed.


### Documentation alignment follow-up — 2026-12-21
After the audit, corrected stale cross-branch status in README.md, ROADMAP.md, ARCHITECTURE.md, MODULES.md, HOST_API.md, RUNTIME.md, LIFECYCLE.md, PERMISSIONS.md, NAVIGATION.md, DASHBOARD_WIDGETS.md, FILE_MANAGER.md, DESIGN_SYSTEM.md, TESTING.md, and ANDROID_PLATFORM.md. The updates distinguish Product UI browser previews from Core's internal foundations and temporary CI APK build, and explicitly retain integration/device validation as pending. No daily-log entry was added; the WRAP rule remains in effect.


## 13. Product UI lifecycle preparation — 2026-12-21

Completed on `product-ui`:
- `src/main.js` retains the shell disposer and invokes it on browser `pagehide`; shell teardown is idempotent and clears the long-press timer, File Manager mount, clock interval, document/window listeners, navigation UI and Sakura renderer.
- File Manager route rendering retains the disposer returned by `mountFileManager()` and invokes it before route replacement or shell teardown.
- Browser-only theme persistence moved to `src/services/browser-preview-preferences.js`; the ambiguous generic `src/services/preferences.js` module was removed. This does not implement or claim Core platform preferences.
- Browser-only readiness moved to `src/services/browser-preview-host.js`. `mountAppShell(root, { hostReady })` now accepts an injected readiness promise; the startup coordinator waits for that promise and Sakura completion before revealing Home.
- Added `tests/unit/browser-preview-host.test.js` for the preview readiness adapter.

Still pending:
- Product UI does not yet consume Core's `host.navigation.open` facade. Its local route controller and browser History remain preview navigation only.
- Core's current UI adapter has read/subscribe preferences only when provided, and Core's host platform currently supplies no preferences facade or write operation. Theme writes cannot be integrated until both owners agree a writable preference contract.
- No local tests/build or DOM integration tests were run by the assistant. Run `npm run check` and browser smoke tests before treating this milestone as verified.
- Do not modify Core or merge PR #2. Coordinate the missing navigation/back and preference write semantics with the Core owner before the next injection milestone.


### Core navigation/preferences contract review — 2026-12-21
A closer comparison with the latest Core source found that direct navigation injection is not yet safe to implement against the current adapter:
- Core route IDs are `home.dashboard`, `app-library.root`, `recent-apps.root`, `settings.root`, and `mini-app.launch`; Product UI currently uses `home`, `library`, `recent`, `settings`, and `files`. A host-owned mapping/catalogue agreement is required.
- Core's UI adapter exposes only `navigation.open(routeId, params)`. It does not expose the host-owned `back()` operation or a route-change subscription/snapshot. Without those, Product UI cannot render host Back/Forward changes or keep drawer/category state synchronized without creating a competing navigation authority.
- Core's current route catalogue does not define a File Manager route or Settings-category route parameters. These need to be agreed before route wiring.
- Core's preference facade is optional, read-only (`getSnapshot`, `subscribe`), and is not supplied by `createHostPlatform()`. Product UI theme changes require an approved write method and a defined snapshot schema.

Therefore this milestone deliberately stops short of claiming host navigation or platform preference integration. The Product UI preview remains functional with its isolated local adapters. Coordinate the above contract with the Core owner before the next injection change; do not modify Core from this branch.


## Browser-preview preference test fix — 2026-12-21

Fixed the injectable-storage seam in `src/services/browser-preview-preferences.js`:
- `readThemePreference(storage?)` now forwards an explicitly supplied Storage-compatible object to a fresh browser-preview adapter.
- `writeThemePreference(theme, storage?)` does the same for writes.
- Calls without an injected storage object continue to use the module's default browser-preview adapter, preserving the application call path.
- The existing tests remain unchanged and continue to exercise Sakura/Monochrome values, invalid/legacy values, and storage exceptions.

This addresses the mismatch where the test suite supplied mock storage to exported wrappers that previously ignored their arguments. The source fix and this handover update are committed on `product-ui`; local `npm run check` has not been run by the assistant. Re-run it after pulling and report the complete result before marking the regression verified. No Core files, `main`, or daily log were changed.
