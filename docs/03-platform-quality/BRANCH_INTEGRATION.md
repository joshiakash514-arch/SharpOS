# Development Branch Integration Contract

**Status:** Coordination guidance for `core-platform` and `product-ui`; Contract v2 is jointly accepted, but no branch merge is authorized.
**Last reviewed:** 2026-12-19

## 1. Ownership and integration boundary

- `main` is the stable integration branch.
- `core-platform` owns runtime, host architecture, service registry/API, identity and capability enforcement, storage, native Android integration, lifecycle, and platform reliability.
- `product-ui` owns the browser-first host experience, visual system, Sakura startup presentation, UI navigation surfaces, and UI interaction behavior.
- Each workstream changes only its assigned branch. Cross-branch integration happens through reviewed pull requests or an explicitly approved integration plan; neither workstream silently copies or overwrites the other's files.

## 2. Current overlapping files

The two development branches independently introduced or changed these shared paths:

- `package.json`, `package-lock.json`, `.nvmrc`, `.gitignore`
- `index.html`, `vite.config.js`, `src/main.js`
- `README.md`, `docs/03-platform-quality/TESTING.md`

The UI branch additionally owns the initial app shell, visual tokens/styles, route metadata, preferences adapter, and Sakura renderers. The core branch owns the bootstrap scaffold, service registry, capability authority, Capacitor configuration and Android CI foundation.

These files must be reconciled by responsibility, not resolved by choosing one branch wholesale.

## 3. Proposed host composition boundary

The UI should expose a mount/unmount boundary rather than owning platform authority:

```js
const ui = mountAppShell(root, {
  host: {
    ready: hostRuntime.ready,
    navigation: hostRuntime.navigation,
    preferences: hostRuntime.preferences
  }
});

// During host shutdown:
ui.destroy();
```

This is an illustrative contract, not an implemented API. The final interface must be versioned and documented before the branches are integrated.

Required responsibilities:

- The platform bootstrap owns creation, readiness, failure handling, and shutdown of host services.
- The UI owns rendering, user interaction, visual state, and accessible presentation.
- The UI must not create or forge app identity, capability grants, service authorization, storage namespaces, or native permissions.
- The UI requests platform operations through narrow injected interfaces; it does not access internal service handlers or Capacitor plugins directly.
- Startup coordination must await real host initialization and the Sakura renderer completion signal. A placeholder browser initializer must not be represented as runtime readiness.
- The UI must provide a deterministic teardown path for listeners, animation frames, WebGL resources, and subscriptions.

## 4. Verified product-ui implementation notes

Reviewed against `product-ui` commit `223a381e097362c88865812f1fac3d17ed5276fb` on 2026-12-19:

- `mountAppShell(root)` currently accepts only the root element and returns a cleanup function. The cleanup clears the clock interval, removes the document key handler, destroys navigation, and destroys the Sakura renderer.
- `src/main.js` currently calls `mountAppShell(root)` without retaining or invoking its returned cleanup function. The integration entry point must own that disposer and invoke it during host shutdown/page teardown.
- Startup currently uses an `initializeBrowserPreview()` placeholder that immediately returns `{ status: "ready", environment: "browser-preview" }`. This is appropriate only as a clearly isolated browser-preview adapter; it must be replaced by, or injected alongside, the real host readiness promise for platform startup.
- The startup coordinator waits for both initialization and the Sakura animation promise. The composition layer should preserve this barrier and propagate initialization/render failures rather than reporting readiness early.
- The status bar currently displays decorative signal, Wi-Fi, and battery glyphs. These are presentation placeholders, not device telemetry; native telemetry must be injected only when a real host capability exists.

For the first integration, prefer preserving the existing cleanup-function return shape and adding an optional, narrowly typed host adapter argument. The host bootstrap should retain and call the disposer. Do not let the UI import service-registry internals or Capacitor plugins.

## 3.1 Implemented host lifecycle primitive

The core branch now has an internal `createHostRuntime({ initialize })` coordinator. It exposes a readiness promise and a `destroy()` operation, accepts cleanup handlers only during initialization, runs cleanup in reverse registration order, cleans up after startup failure, and handles teardown requested while startup is still pending.

This is not yet the complete UI composition contract. The initializer must return only an explicitly approved UI-facing adapter; the runtime does not expose the service registry, capability authority, native plugin handles, or service implementations. The UI mount/disposer integration and real service initialization remain follow-up work.

## 3.2 Launcher-facing adapter boundary

The core branch now defines `createUiHostAdapter({ navigation, preferences? })`. It accepts a required `navigation.open(routeId, params)` facade and an optional preferences facade with `getSnapshot()` and `subscribe(listener)`. The resulting object and nested facades are frozen and host-branded in a private `WeakSet`.

`createHostRuntime` rejects arbitrary objects and accepts only an adapter issued by this factory. This is an API-shape guard, not a substitute for authorization: every facade method must still delegate to a host service that validates the active runtime, route, capability, arguments, and lifecycle state. Do not pass the registry, capability authority, native plugin handles, or unrestricted DOM/browser objects into the adapter.

## 4. Dependency and toolchain reconciliation

The current branch candidates differ:

| Concern | core-platform | product-ui | Integration requirement |
| --- | --- | --- | --- |
| Node | 24+ | 22.12+ | Standardize on Node 24 for the Capacitor 9 toolchain |
| Vite | 8.4.4 | 7.x | Validate the UI plugins/chunk config against Vite 8 before adoption |
| Capacitor | 9.2.0 | Not configured | Keep Capacitor host integration on core-platform |
| Three.js | Not configured | `^0.180.0` | Retain as an explicit UI dependency if the Sakura renderer is adopted |
| CSS entry points | Core shell CSS | UI tokens + global CSS | UI entry point owns the UI styles; avoid duplicate global resets |

Do not manually edit the lockfile to combine dependency graphs. Reconcile `package.json`, run a clean Node 24 `npm install`, review the lockfile diff, and require CI tests/build after the combined graph is established.

## 5. Native Android and UI boundary

- Capacitor configuration, Android project files, plugin registration, native permission declarations, and Android CI remain core-platform owned.
- UI code must work in browser preview without assuming native services are present.
- Native-only status indicators must display unavailable/placeholder state in browser preview; they must not fabricate device readings.
- File access, notifications, navigation, preferences, and other privileged operations go through versioned host APIs.
- No UI mini-app receives direct unrestricted access to the Capacitor bridge.
- Android API 29 remains the proposed minimum. API 37 Beta builds are smoke tests only and do not prove stable release compatibility.

## 6. Integration acceptance checklist

Before proposing a combined branch for `main`:

- [ ] Both development branches are compared with the current `main` head.
- [ ] Ownership and changed-file overlaps are reviewed.
- [ ] A single app entry point and host bootstrap sequence are agreed.
- [ ] UI mount/unmount and host-service injection interfaces are versioned and tested.
- [ ] Startup waits for real host initialization and animation completion; failures recover safely.
- [ ] Node/Vite/Capacitor/Three.js dependencies are reconciled with a clean lockfile.
- [ ] Browser tests, unit tests, production build, and UI interaction/accessibility checks pass.
- [ ] Android debug build passes from the committed native project.
- [ ] No undocumented permissions, broad file-provider paths, automatic backup exposure, or privileged UI-to-native bypasses are introduced.
- [ ] Android 10 and newer-device validation is scheduled/completed before compatibility claims.
- [ ] Documentation and roadmap status reflect actual implementation, not planned behavior.

A green APK smoke build is necessary build evidence, not sufficient acceptance for merging the product UI and core runtime.

## 7. Current integration posture

The development branches are intentionally kept separate while they evolve. `product-ui` currently contains an initial mobile launcher-style shell, preferences adapter, navigation placeholders, and a Three.js Sakura startup renderer. `core-platform` currently contains the runtime/security foundations and a separate browser bootstrap scaffold plus temporary Capacitor Android CI generation.

The core branch now defines and tests an injectable host composition boundary, but the product UI has not yet adopted the required injected host adapter, lifecycle disposer, readiness promise, and preferences boundary. Dependency reconciliation and end-to-end UI/core integration remain pending. Do not merge either development branch into the other or into `main` solely because the branches are individually green.


## 3.3 Host navigation registry bridge

The core branch now includes `createHostNavigationBridge({ capabilityAuthority, routes, dispatch })`. It creates the host-owned navigation service, registers its `open` operation as version 1 of `navigation.service`, and exposes only a context-bound `navigation.open(routeId, params)` facade. The runtime context is captured by the host closure and is not passed to the UI. The navigation service re-checks the grant on each request, so capability revocation remains effective after adapter creation.

Unit integration tests exercise the complete internal path: host-issued runtime context → registry-resolved navigation method → route/capability/parameter validation → host dispatcher → branded UI adapter. This bridge is not yet called by the production bootstrap; the route catalogue and dispatcher remain host integration inputs, and navigation history, Android Back coordination, and real destination lifecycle management are still pending.


### Navigation runtime teardown

The bridge can register revocation of its bound runtime context with the host runtime's cleanup registrar. Production initialization must pass its `registerCleanup` hook when creating the UI facade. This makes a retained navigation facade fail with `RUNTIME_INACTIVE` after its owning runtime shuts down, rather than allowing stale runtime authority to remain usable.


## 8. Current Contract v2 integration preparation (2026-12-24)

The current Core and Product UI source trees were re-audited for Stage 1 preparation. See [Product UI Integration Plan](./PRODUCT_UI_INTEGRATION_PLAN.md) for the staged plan and exact conformance gaps.

Verified current implementation details:
- Core's `createUiHostAdapter()` currently exposes `navigation.open()`; optional preferences expose only `getSnapshot()` and `subscribe()`. The Contract v2 top-level version/availability fields, navigation Back/snapshot/subscription methods, and writable preferences method are not yet present in this adapter.
- Core's `createHostPlatform()` currently creates the adapter with navigation only. The host navigation platform has internal Back and snapshot accessors, but those are not currently surfaced through the UI adapter.
- Product UI's current `mountAppShell(root, { hostReady })` accepts a readiness promise, creates its own navigation controller, and uses browser-preview theme read/write helpers. Its browser entry point retains the returned cleanup function for page teardown.
- Product UI's browser-preview readiness object is explicitly browser-only and must not be treated as production host readiness.

**Stage 1 / Contract v2 status (2026-12-24):** Ghost authorized Core-only audit, planning, and documentation work on `core-platform`. Blaze explicitly accepted Contract v2 as written in BLAZE-008, and Ghost acknowledged that acceptance in GHOST-006. The joint contract gate is satisfied. Contract v2 adapter implementation and Product UI mounting still require separate explicit implementation authorization; no branch merge is authorized. Ghost AI's restriction against editing `product-ui` does not pause Blaze's independent Product UI work. Blaze may continue unrelated UI development; the four audit fixes in BLAZE-004 remain on hold pending separate Ghost authorization.
