# Development Branch Integration Contract

**Status:** Coordination guidance for `core-platform` and `product-ui`; not an approval to merge either branch.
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

## 4. Dependency and toolchain reconciliation

The current branch candidates differ:

| Concern | core-platform | product-ui | Integration requirement |
| --- | --- | --- | --- |
| Node | 24+ | 22.12+ | Standardize on Node 24 for the Capacitor 9 toolchain |
| Vite | 8.4.4 | 7.x | Validate the UI plugins/chunk config against Vite 8 before adoption |
| Capacitor | 9.2.0 | Not yet configured | Keep Capacitor host integration on core-platform |
| Three.js | Not yet configured | `^0.180.0` | Retain as an explicit UI dependency if the Sakura renderer is adopted |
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

The next shared milestone is to agree the host composition interface and reconcile the dependency graph. Do not merge either development branch into the other or into `main` solely because the branches are individually green.
