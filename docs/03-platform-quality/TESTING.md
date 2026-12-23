# Testing Strategy

**Status:** Active implementation guidance  
**Version:** 1.2  
**Implementation status:** Product UI has Node.js unit tests and user-performed browser checks for the current preview. Automated DOM/UI and end-to-end Core/Product UI contract tests are not present. Core Platform has a separate unit/CI suite and a temporary Capacitor Android debug-APK smoke-build job; this does not validate the combined application or Android 10 device compatibility.

## 1. Goals

Testing must verify the host platform, mini-app contracts, security boundaries, and Android behavior independently. A mini-app working on its own is not sufficient; it must also work correctly inside SharpOS.

## 2. Browser-first development and Android validation

Use the PC browser as the primary environment for routine development and fast feedback on the HTML, CSS, and JavaScript experience. Browser checks should cover layout, navigation, mini-app UI and logic, themes, Sakura preview/animation behavior, and common interaction/error states. Use responsive/device emulation to inspect narrow mobile viewports and simulated touch interactions.

Browser testing is not proof of Android compatibility. It does not fully reproduce Android WebView behavior, native Capacitor plugins, OS permissions, SAF/provider behavior, process lifecycle, APK packaging, or real-device performance.

Move to Android validation as the core experience becomes ready, then use both the Redmi 8 physical device and Android emulators. The final compatibility pass must include Android 10 and a newer supported Android version, native permissions and plugins, storage providers, lifecycle/process death, low-memory behavior, performance, and debug/release packaging.

## 2.1. Android toolchain and build reproducibility

The current proposed toolchain candidate is recorded in [ANDROID_PLATFORM.md](./ANDROID_PLATFORM.md). Once the project is scaffolded, CI and local development must verify the same pinned versions and clean-checkout build path.

Required build checks:
- Confirm Node.js and package-manager versions; use a clean lockfile install on branches that commit a lockfile. The current Product UI branch has no committed lockfile, while Core's branch does; combined integration must establish one reviewed lockfile before reproducibility claims.
- Run Capacitor diagnostics and Android sync; review generated changes rather than blindly committing them.
- Verify Gradle wrapper version and the JDK used by the Gradle daemon.
- Build the debug APK from a clean checkout without relying on untracked local files.
- Build the release variant using CI-provided signing secrets; ensure keystores and credentials never enter source control.
- Record build tool versions, build identifier, artifact checksum, and test device/emulator details for each release candidate.
- Verify dependency resolution does not rely on retired repositories or unpinned dynamic versions.
- Re-run the clean build after native plugin or Capacitor upgrades.

A successful build proves packaging only. It does not establish runtime compatibility, permission correctness, or security.

## 3. Test layers

### Unit tests

Use Node.js's built-in `node:test` runner for deterministic modules that do not require a browser DOM. The Product UI suite covers route metadata, the browser-preview navigation stack, safe local theme-preference behavior, startup coordination, app/settings catalogs, dashboard state, mock File Manager operations, and Sakura renderer fallback behavior. It does not test host-injected navigation/preferences, production host composition, or full DOM integration. The browser preview readiness adapter has a unit test; shell and File Manager disposer behavior is currently covered by code review only and needs DOM/integration tests. The navigation tests do not exercise DOM focus, browser gestures, native Android Back, or runtime authorization.

### Contract tests

Verify that runtime and mini-app interactions follow [HOST_API.md](../02-mini-app-platform/HOST_API.md), [MINI_APP_MANIFEST.md](../02-mini-app-platform/MINI_APP_MANIFEST.md), and [LIFECYCLE.md](../02-mini-app-platform/LIFECYCLE.md).

### Integration tests

Verify discovery, registration, launch, host-service calls, pause/resume, stop, cleanup, and error recovery across platform modules.

### UI tests

Verify navigation, focus, touch targets, orientation behavior, loading/error/empty states, theme consistency, and accessibility.

For the Product UI File Manager preview, manually verify folder entry and breadcrumb return navigation, search scope after entering a folder, both dialog dismissal controls (× and Cancel), validation only on submit, and theme-consistent App Library launch and native select dropdowns in Sakura and Monochrome. These checks are browser interaction checks, not automated DOM coverage.

### Android device tests

Verify install, launch, background/resume, process death, storage, permissions, and native plugin behavior on real Android devices.

## 4. Critical test scenarios

- Invalid bundled manifest JSON, missing fields, duplicate IDs, unsupported manifest versions, and invalid entry/icon paths.
- Verify v1 registration is limited to bundled built-in mini-apps; local `.sapp` import and installation remain unavailable.
- If a future package importer is introduced, test archive traversal, unsafe entries, package-size limits, and validation before registration.
- Unknown, denied, and revoked capabilities.
- Cross-app storage access attempts.
- Duplicate start requests and invalid lifecycle transitions.
- Startup failure after partial resource creation.
- Cleanup failure and repeated stop requests.
- Stale callbacks from an earlier runtime instance.
- Process termination without orderly shutdown.
- Low storage, unavailable service, and malformed stored data.
- Mini-app UI errors that must not crash the host shell.

## 5. Security testing

Test that:
- Mini-app identity is derived from the host runtime context.
- Services reject calls from inactive or unauthorized contexts.
- A mini-app cannot choose another app's storage namespace.
- User-controlled strings are rendered safely and not interpreted as HTML by default.
- External URLs and imported data are validated.
- No secret values appear in logs or shipped bundles.
- The platform does not claim strong isolation when apps share a WebView/runtime.
- Verify the documented v1 trust assumption: only reviewed bundled first-party code is eligible for registration; untrusted remote scripts and third-party executable packages are rejected/not loadable.
- Inventory the actual WebView/process arrangement, JavaScript realms, DOM visibility, native bridge exposure, and message boundaries; compare the implementation with the documented threat model.
- Verify that app IDs, separate screens, module scopes, and storage namespaces are not represented in tests or product copy as protection against malicious code with equivalent runtime privileges.
- Attempt cross-app access through every exposed host service and verify host-derived identity, authorization at service boundaries, and denial of forged caller/permission claims.
- If a stronger isolation mechanism is later adopted, add adversarial cross-app confidentiality/integrity tests for that exact boundary before enabling third-party code.

Security testing should be performed only against SharpOS and test mini-apps in environments the project owner controls.

## 6. Performance testing

Record baseline measurements for:
- Cold and warm host startup.
- Mini-app discovery and launch.
- Memory usage at idle and during typical use.
- Repeated open/close cycles.
- Long-running sessions and resource cleanup.
- Animation and scrolling responsiveness on lower-resource devices.

Set numeric budgets only after measuring a working prototype on the target device class.

## 7. Test organization

Current unit tests live in `tests/unit/`. Future suites may use:
- `tests/contracts/`
- `tests/integration/`
- `tests/ui/`
- `tests/android/`

The exact browser and Android test frameworks will be selected when those layers are introduced.

## 8. Definition of done

A feature is not complete until:
1. Its expected behavior and failure cases are documented.
2. Relevant unit and contract tests pass.
3. Integration tests cover its host interactions.
4. Permission and data boundaries are tested where relevant.
5. UI states are checked on the intended viewport/device.
6. No known critical regression is left unresolved.
7. Documentation matches actual implemented behavior.

---

**Testing note:** Unit tests cover pure configuration and preference helpers, startup coordination, and the Canvas 2D fallback adapter with mocked canvas contexts. The Three.js scene still requires visual browser testing; unit tests do not prove WebGL rendering, performance, platform contracts, or Android behavior.


## Sakura startup preview

The browser scaffold now uses a procedural Three.js startup scene based on the supplied `code-sakura.html` visual reference. Its one-shot sequence grows a curved trunk, then primary, secondary and fine branches with eased growth from their attachment points; pink blossoms fill a wide asymmetric canopy before petals fall. Camera movement and bloom are restrained to avoid distracting from the tree. It completes rather than looping, allowing the startup coordinator to release Home only after the animation and initialization task both finish.

The renderer is selected through the existing `start`, `stop`, and `destroy` adapter contract. If WebGL initialization fails, the adapter uses the retained Canvas 2D renderer on a separate canvas. Reduced-motion mode renders a still completed scene. The scene caps device-pixel ratio and uses a reduced particle count outside the high-quality setting; this is not yet measured automatic quality adaptation. The camera now frames the full canopy with a wider field of view, a higher look-at target and a slower eased orbit/push-in. Following visual feedback, the abstract emblem was replaced with a procedural Sakura tree sequence: the trunk grows from the ground, branches spread from multiple heights, blossom clusters fill the canopy, and individual petals fall during the final stage. The Canvas 2D fallback follows the same staged concept. The revised full sequence is approximately 14.5 seconds. The tree is built from distinct tapered parts: flared surface roots, a thicker irregularly curved trunk, upward-splitting crown leaders, and primary boughs that sweep outward and upward at varied angles before dividing into secondary branches and fine twigs. The blossom clusters are larger and denser, intended to form a rounded but uneven canopy rather than a flat symmetrical fan. Each part grows from its own attachment point with eased timing before petals shed. The user's latest screenshot review confirms the animation timing is smooth, but the tree still reads as an artificial umbrella/bonsai silhouette; trunk character, root flare, canopy depth and blossom massing remain open visual-refinement work. The latest geometry update has not yet been re-verified by a fresh local test/build report. The Canvas 2D fallback has been updated to use curved branch paths and a matching canopy concept. Verify smoothness, silhouette, framing and timing in both browser and Android preview. Three.js core and post-processing addons remain split into separate build chunks.

Unit tests cover startup coordination and Canvas fallback behavior. They do not exercise a real WebGL context or establish visual quality/performance on target devices. The browser initialization task remains a placeholder, and the Android host bootstrap is not implemented. Run `npm install` after syncing because Three.js is now a runtime dependency.


## Mobile OS launcher browser preview

The current `product-ui` browser shell has an initial mobile OS-style Home presentation: status-bar clock and placeholder indicators, a premium glass clock/date with a dotted display typeface, glass app icons, a darker glass dock with a brighter selected destination, gesture handle, and a slide-out appearance drawer. The earlier Sakura identity widget has been removed from Home. The dotted typeface is loaded from Google Fonts with a monospace fallback, so verify both online and offline behavior. These visual changes still require browser and Android-device review.

The status indicators are decorative placeholders; they do not read Android signal, Wi-Fi, or battery state. App Library, Recent Apps, and Settings are still foundation destinations rather than completed features. Browser testing should cover desktop and narrow mobile viewports, touch targets, scrolling, drawer dismissal, theme persistence, keyboard navigation, reduced motion, and layout at short viewport heights. Settings checks should include the eight-category overview, category detail/back navigation, search across category names and individual settings, empty search results, Sakura/Monochrome persistence, and the short animated theme change (which should become immediate when reduced motion is enabled). Only the Light/Dark theme control is currently connected; other Settings entries are clearly marked Planned. Android WebView and native status/navigation integration remain unverified.


## Sakura renderer integration update — 2026-12-19

The latest Product UI integration replaces the earlier hand-authored tree geometry with the uploaded procedural implementation. `src/startup/sakura-tree-model.js` is a deterministic, seeded tree data model shared by the Three.js primary renderer and Canvas 2D fallback. The model generates separate roots, trunk, primary/secondary/tertiary branches, blossom positions and petal origins. The current medium profile generates roughly 390 branch records, about 7,400 blossom points and 140 petal origins. The animation phases are model-timed and complete at approximately 18 seconds; the startup coordinator waits for the renderer completion callback before releasing Home. Reduced-motion mode displays a fully blossomed still without falling-petal animation.

The renderer adapter normalizes the generated renderer lifecycle to the host startup contract and selects Canvas 2D if WebGL initialization fails. Unit tests now cover deterministic generation, phase ordering, missing Canvas 2D context, reduced-motion completion and adapter fallback. These tests do not compile or visually validate the real WebGL shader path. Run `npm run check`, then inspect the actual browser animation at desktop and narrow mobile sizes before treating the integration as verified.


## Latest Sakura scene integration — 2026-12-20

The current WebGL startup scene is the uploaded `createSakuraStartup()` implementation, adapted through `createSakuraThreeRenderer()` and the existing renderer adapter. Its four callback stages are Roots, Bark, Blossom and Petals. The scene uses recursive procedural branching, a textured bark reveal, blossom sprites, 3D falling petals, ground-settled petals, rocks, floating dust, bloom post-processing and a slow automatic camera orbit/push-in. It runs as a finite approximately 18-second startup sequence, then holds its final frame and stops requesting animation frames. The exported scene API supports `start()`, `replay()`, `seek(seconds)`, `stop()` and `dispose()`.

The host forwards stage changes to the startup message and still waits for the completion callback before releasing Home. The Canvas 2D fallback reports matching stage changes, but remains a separate lighter renderer rather than a pixel-identical implementation. Reduced-motion mode immediately renders the completed scene. Unit tests and a production build do not validate actual WebGL shader compilation, camera framing, tree appearance, frame rate, or memory use; inspect the full sequence in a real browser at desktop and narrow/mobile viewport sizes before accepting the visual result.


## Home dashboard visual refresh

The Home browser preview now uses a compact brand header, a large live clock/date hero, an ornamental Sakura identity card, and a Quick access grid. The composition borrows broad design principles from Nothing OS (typographic restraint and disciplined monochrome), Pixel (glanceable information hierarchy), and iOS (spacing and layered materials), while retaining SharpOS's dark Sakura/pink identity. No live weather, calendar, battery or network data is fabricated; status indicators remain placeholders. Verify the new composition at 320px–560px widths, short viewport heights, light/dark themes, keyboard focus, touch target size, and reduced-motion settings. The app shortcuts still lead to foundation destinations; widget placement, editable pages and real app metadata are not implemented by this visual pass.


### Home launcher redesign v2

The prior Home composition (two stacked promotional cards, repeated branding and a labeled quick-access section) was removed after screenshot review. The replacement is a wallpaper-led launcher: a simple live clock/date, subtle Sakura-inspired background artwork and a compact app shortcut row. Existing bottom navigation remains the primary destination switcher. Files stays disabled because its feature is not implemented. This is still a browser preview; visual spacing must be checked at short and tall viewports before acceptance.


### Sakura-inspired Home composition

Following the user's visual reference, Home now uses a floral Sakura canopy across the upper area, a large live clock/date, two compact widget-style panels (Focus is explicitly marked coming soon; Sakura theme links to Settings), a two-row app icon grid, page indicators and a softer glass dock. Only implemented destinations are interactive; Files, Notes, Calendar, Gallery, Wallet and Focus are visibly unavailable placeholders. The layout intentionally leaves breathing room rather than filling the viewport. Browser visual and viewport verification remain pending.


### Home launcher visual refinement

The Home reference-led composition now uses layered decorative branch paths and varied blossom rotations, consistent outline glyphs for the app grid, refined widget spacing, and a restrained active-dock outline. Verify the 320px–560px width range, short/tall viewports, light and dark themes, and keyboard focus. The visual changes do not add app functionality: Files, Notes, Calendar, Gallery, Wallet and Focus remain unavailable placeholders, while the Sakura theme widget opens the Settings foundation screen. Run `npm run check` and inspect the browser preview before treating the pass as verified.


### App Library foundation

The current Product UI implementation includes a responsive first-party preview catalog, grid/list switching, category filters, and search across names, descriptions, categories, and tags. Entries are marked Planned and must not be treated as installed or launchable mini-apps. Unit tests cover catalog identity and filtering. Still pending: run `npm run check`, verify narrow and wide layouts, keyboard/screen-reader interaction, and integrate live app data and lifecycle actions only after the App Registry and Mini-App Manager contracts are available.


## Settings overview UI foundation

The browser-first Settings surface uses a visual overview with balanced spacing, a searchable directory of the eight documented categories (Appearance, Apps, Permissions, Storage, Notifications, Security & Privacy, System, About), category detail previews, and a local Sakura/Monochrome theme quick control (Sakura is the pink default; Monochrome is a near-black grayscale variant). Light mode is deferred. The category catalog and search behavior have unit tests. Only Sakura/Monochrome selection in the local theme preference is a working setting; other entries are explicitly labelled Planned and must not be treated as implemented host services. Browser layout/accessibility review and Android validation remain pending.


## Dashboard layout controller — 2026-12-20

The unit suite now includes `tests/unit/dashboard-controller.test.js`, covering the initial Clock/Date layout, built-in widget uniqueness, widget ordering/removal, page management, snapshot restoration, defensive cloning, and rejection of duplicate widget IDs/types. These tests exercise only the in-memory model; they do not validate a Home Edit Mode interface, persistence, atomic host transactions, grid geometry, provider execution, or Android behavior.


## Quick Settings and notification centre preview — 2026-12-20

The browser-first shell now exposes Quick Settings from the left navigation drawer and a separate Notifications panel from a bell control in the status area. The two overlays are mutually exclusive, dismiss through the shared scrim or Escape/Back, and use the existing reduced-motion and safe-area styling conventions.

Manual browser checks:
- Open the drawer and expand Quick Settings; confirm the preview tiles and brightness control are visibly unavailable/disabled.
- Confirm Quick Settings does not claim to change Wi-Fi, Bluetooth, Do Not Disturb, airplane mode, or device brightness.
- Open Notifications from the status-area bell; confirm it appears from the right and the drawer closes.
- Confirm the empty state does not invent device notifications and clearly states that the native notification service is not connected.
- Close each overlay with its close control, the scrim, and Escape/Back; verify focus returns to the invoking control.
- Open one overlay while the other is open and confirm only one panel remains visible.
- Check desktop, narrow mobile, short viewport, keyboard focus, Sakura/Monochrome themes, and reduced-motion behavior.

These are presentation-only browser previews. There is no native Android Quick Settings control, brightness integration, notification listener, notification history, or Android shade gesture interception. Do not add top-edge pull-down gestures: the real Android system shade must retain those gestures. A future Core Platform/native contract is required before showing real device state or enabling these controls.


## App Library refinement

The Product UI App Library now includes alphabetical and category sorting, more descriptive app cards, and an individual detail preview for each planned first-party app. Detail previews show the catalog description, category, tags and explicit Planned / Not installed status. Closing a detail preview returns to the catalog; changing search or category clears the stale detail view. Grid/list switching, category filters and search remain available. Sorting is deterministic and uses only catalog metadata. No app is launchable, and no live registry or installed-app state is implied.

Manual UI checks: change sort order, combine sorting with search and category filters, open/close each app detail preview, and verify grid/list layout and keyboard focus at narrow and wide widths.


## 7. Cross-branch integration checks

The `product-ui` and `core-platform` branches currently have independent entry points and different dependency baselines. Product UI uses Node `>=22.12.0`, Vite 7, and Three.js; Core uses Node 24, Vite 8, and Capacitor 9.2.0. Do not combine lockfiles manually. The Core branch's latest inspected CI run on 2026-12-21 completed both browser tests/build and the temporary Android debug-APK smoke job successfully. This is branch-local evidence only.

Before combined validation, Product UI must accept the Core-issued UI adapter (`navigation.open`, plus preferences when Core supplies them), retain and invoke its mount disposer, separate browser-preview adapters from production host services, and wait for actual host readiness alongside Sakura completion. File Manager mount cleanup must also be retained when leaving the route. Add contract and integration tests for these boundaries before claiming integration complete.


## Browser-preview preference adapter regression — 2026-12-21

The exported `readThemePreference(storage?)` and `writeThemePreference(theme, storage?)` helpers support an optional injected Storage-compatible object for deterministic unit tests. When no storage argument is supplied, the browser preview uses its default browser storage adapter. This injection is a test seam only; it does not change the production host-preference integration boundary or imply that Core preferences are connected.

When changing this adapter, keep coverage for Sakura and Monochrome reads/writes, legacy-value fallback, invalid themes, and storage exceptions. Run `npm run check`; a passing unit suite and build still do not establish Core preference integration or Android persistence.
