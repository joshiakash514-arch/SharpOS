# Product UI ↔ Core Integration Plan

**Owner:** Core platform (`core-platform`)  
**Product UI owner:** Blaze (`product-ui`)  
**Planning status:** Stage 1 preparation complete in part; Contract v2 jointly accepted by Ghost and Blaze on 2026-12-24. Adapter implementation and UI mounting still require a separate explicit implementation authorization.  
**Contract reference:** [Product UI Integration Contract v2](../02-mini-app-platform/PRODUCT_UI_INTEGRATION_CONTRACT.md)

## 1. Purpose and scope

This plan prepares the Core branch to host the independently maintained Product UI without copying Product UI implementation into Core or weakening the host trust boundary. Ghost's GHOST-005 clarifies that the restriction on Product UI edits applies to Ghost AI, not Blaze's independent work. Blaze acknowledged this in BLAZE-009. Blaze may continue unrelated Product UI development; the four BLAZE-004 audit fixes remain held pending separate Ghost authorization.

Stage 1 is documentation, audit, and test planning on `core-platform`. It does not mount Product UI, implement the Contract v2 adapter, change Product UI files, or merge branches.

## 2. Verified current state

### Core (`core-platform`)

- `src/main.js` starts `createBrowserHostApplication()` and destroys the application on `pagehide`.
- `src/core/browser-host.js` composes the host application and deliberately defaults to Core's temporary `bootstrapHost` surface.
- `src/core/host-application.js` owns startup composition and registers platform cleanup before UI cleanup, so reverse-order teardown disposes the UI before the platform.
- `src/core/host-runtime.js` gates readiness on successful initialization, validates the branded adapter, and runs registered cleanup handlers in reverse order.
- `src/core/host-platform.js` composes the registry, capability authority, Host API gateway, mini-app runtime manager, and navigation platform. It currently creates a host UI adapter with navigation only.
- `src/core/ui-host-adapter.js` currently exposes only `navigation.open()`; preferences are optional and, when present, expose only `getSnapshot()` and `subscribe()`. It has no `contractVersion`, `availability`, navigation `back/getSnapshot/subscribe`, or preferences `set()`.
- `src/core/bootstrap.js` renders the temporary Core status surface. It is not the Product UI shell.

### Product UI (`product-ui`)

Reviewed read-only; no Product UI files were changed.

- `src/main.js` creates a browser-preview host, calls `mountAppShell(root, { hostReady })`, and owns its returned disposer through a `pagehide` listener.
- `src/core/app-shell.js` exports `mountAppShell(root, { hostReady = Promise.resolve() })`. It currently creates its own navigation controller and reads/writes the browser-preview theme preference service.
- The shell includes Sakura startup, dashboard, App Library, Settings, and a File Manager demo backed by mock data.
- `src/services/browser-preview-host.js` provides an explicitly browser-only resolved readiness promise. It is not a production host adapter.
- Product UI README states that the UI is a browser-first preview and has not been integrated with Core or validated as a combined Android app.

These observations are tied to the reviewed branch files and current blob revisions; re-fetch before implementation because either branch may advance.

## 3. Contract v2 conformance gap

The current Core adapter is intentionally narrower than Contract v2. The following are required before Product UI can be mounted against the agreed interface:

| Contract surface | Current Core state | Required preparation / acceptance |
| --- | --- | --- |
| `contractVersion` | Missing | Exact adapter version and compatibility check |
| `availability` | Missing | Immutable point-in-time service availability descriptor |
| Navigation `open` | Present | Confirm route and parameter validation against contract |
| Navigation `back` | Not exposed by adapter | Expose host-owned Back result through the approved facade |
| Navigation `getSnapshot` | Internal platform method exists; not exposed | Expose detached immutable snapshot with exact schema |
| Navigation `subscribe` | Not exposed by adapter | Ordered async notifications and deterministic unsubscribe |
| Preferences `getSnapshot` | Optional facade hook only; no host preferences service currently wired | Implement host-backed schema and initial snapshot |
| Preferences `set` | Missing | Validate theme values and atomically enforce optional expected revision |
| Preferences `subscribe` | Optional facade hook only; no host preferences service currently wired | Ordered committed snapshots and deterministic unsubscribe |
| Disposal / errors | Runtime cleanup exists; adapter contract semantics incomplete | Stable public errors, disposal rejection, queued callback suppression |

Contract v2 also specifies nested Settings category semantics. Core's current route catalogue/coordinator must be checked against the exact route parameter and push/replace/Back rules before implementation. Do not infer that the documented contract is already implemented.

### Stage 1 audit findings (2026-12-24)

The following Core-only inspection was completed against the current `core-platform` files:

| Area | Observed implementation | Stage 1 conclusion |
| --- | --- | --- |
| Runtime lifecycle | `src/core/mini-app-runtime-manager.js` serializes app transitions, runs lifecycle hooks with timeouts, aborts timed-out startup cooperatively, revokes app contexts during destruction, and attempts cleanup of late runtimes. | Useful lifecycle foundation exists; it is not by itself the Contract v2 UI adapter's disposal/cancellation contract. |
| Host runtime cleanup | `src/core/host-runtime.js` owns readiness and cleanup registration; cleanup handlers are invoked in reverse registration order. `src/core/host-application.js` registers platform cleanup before UI cleanup so UI cleanup runs first. | The intended UI-before-platform teardown ordering is present in Core composition. A combined mount/dispose/remount conformance test is still needed. |
| UI adapter branding | `src/core/ui-host-adapter.js` uses a private `WeakSet` to recognize adapters issued by Core. It currently exposes navigation `open` only, with optional preferences `getSnapshot/subscribe`. | Preserve branding, but the object shape and lifecycle semantics must be expanded only after the joint Contract v2 gate. |
| Host composition | `src/core/host-platform.js` creates the capability authority, service registry, gateway, runtime manager, and navigation platform. Its `registerServices` callback is the host-owned registration seam. It does not register storage or a preferences service by default. | Future services must be composed through this seam; no service should be exposed by passing internal registries or authorities to Product UI. |
| Durable storage composition | `src/core/services/indexeddb-mini-app-storage-adapter.js` exists, but `createMiniAppStorageService` still defaults to its memory adapter and the host composition does not select IndexedDB. | Durable storage is not yet the production default and is independent of the Product UI integration gate. |
| IndexedDB test execution | Core CI browser job #369 passed, but its Node test log shows all three IndexedDB adapter tests were skipped because Node's test environment did not provide `globalThis.indexedDB`. | The current green CI run does not validate IndexedDB persistence. Add a deterministic IndexedDB test implementation (for example, a pinned fake IndexedDB dev dependency) before treating adapter behavior as CI-tested. |
| Product UI storage overlap | The current `product-ui` comparison against `main` shows only `src/apps/file-manager/storage/mock-storage.js` and `tests/unit/file-manager-storage.test.js` among storage-related changed paths. | This is File Manager mock storage, not a duplicate of Core's app-scoped service or IndexedDB adapter. Continue read-only monitoring; do not edit the branch. |

This audit does not authorize Contract v2 adapter implementation, Product UI edits by Ghost AI, or branch merges. The IndexedDB test gap is a separate Core storage-quality issue; address it under the existing Core storage workstream, not by weakening the integration boundary.

## 4. Integration boundary

The intended composition remains:

1. Core creates and initializes the host platform.
2. Core constructs a versioned, branded UI adapter from host-owned services.
3. Core waits for host readiness.
4. Core invokes a trusted UI mount function with the root, adapter, and cleanup registrar.
5. Product UI renders and returns a deterministic disposer.
6. Host shutdown disposes Product UI first, then host services and platform resources.

Product UI must not receive service registries, capability authorities, raw native plugin handles, or unrestricted filesystem access. UI code requests platform operations only through the narrow adapter. Core must not import Product UI internals into host services.

## 5. Staged work

### Stage 1 — authorized now: Core-only preparation

- Maintain this integration plan and update it when either branch changes.
- Audit Core route catalogue, navigation bridge/coordinator, runtime lifecycle, adapter branding, and cleanup behavior against Contract v2.
- Prepare a contract-to-code traceability matrix and list exact implementation files/tests.
- Document Product UI route mapping and browser-preview preference replacement questions.
- Reconcile Node/Vite/Three.js/Capacitor dependency baselines before any package or lockfile changes.
- Define cross-branch conformance and mount/dispose/remount test scenarios.
- Keep work documentation-only unless Ghost separately authorizes a specific Core implementation task.

### Stage 2 — joint contract gate (satisfied 2026-12-24)

- Ghost approved Contract v2 in GHOST-001.
- Blaze explicitly approved the current Contract v2 document as written in BLAZE-008, with no remaining contract-level objections.
- Blaze confirmed the route mapping, preference snapshot/revision behavior, stable errors, readiness, and subscription disposal are conformance requirements rather than reasons to keep the contract unapproved.
- GHOST-006 acknowledged the acceptance and confirmed that Core Stage 1 preparation may proceed.
- This satisfies joint contract acceptance only. It does not authorize adapter implementation, Product UI edits, UI mounting, or a merge; those remain separately scoped decisions.

### Stage 3 — Core adapter implementation (awaiting separate implementation authorization)

After Ghost explicitly authorizes this implementation stage:

- Implement the Contract v2 adapter and host-backed preferences on `core-platform`.
- Keep Product UI out of Core's service/authority internals.
- Add Core unit tests for schema validation, immutable snapshots, revision conflicts, subscriptions, error mapping, lifecycle and disposal.
- Run the full Core test suite and browser build before any Android build.

### Stage 4 — Product UI consumer work

Blaze owns independent Product UI implementation on `product-ui` and may continue unrelated work. Contract v2 conformance changes needed for the agreed adapter are coordinated with the Core implementation stage. Ghost must separately authorize the four Product UI audit fixes from BLAZE-004; Contract v2 approval alone does not authorize them.

### Stage 5 — reviewed integration and device validation

- Integrate only through an explicitly approved PR/merge or integration procedure.
- Preserve branch ownership and review all overlapping entry-point, package, lockfile, and Vite configuration files.
- Validate startup barrier, route/Back behavior, preferences, teardown/remount, browser preview, and Android WebView.
- Rebuild the Dev APK and test installation/startup on the Redmi 8 (Android 10). A successful CI build alone is not compatibility evidence.

## 6. Dependency reconciliation — no changes yet

The reviewed Product UI README describes Node 22.12+ and Vite 7, with Three.js used by Sakura startup. Core uses Node 24+, Vite 8.4.4, and Capacitor 9.2.0. These baselines must not be combined by copying one branch's package files over the other.

Before dependency integration, compare exact package manifests and lockfiles, confirm the selected Vite plugins/build behavior, retain Three.js as an explicit UI dependency if its renderer is adopted, and verify the Capacitor 9 / Node 24 toolchain. Any package/lockfile change requires a separate reviewed plan and test run.

## 7. Explicit non-goals and safeguards

- No edits to `product-ui`.
- No implementation of the Contract v2 adapter before joint approval.
- No copying of Product UI files into `core-platform` during Stage 1.
- No merge into `main` or between development branches.
- No claim that the current placeholder screen is the finished SharpOS UI.
- No claim that the File Manager mock is Android storage integration.
- No weakening of capability checks or host trust boundaries to make the UI mount easier.

## 8. Stage 1 traceability and remaining preparation

| Contract requirement | Core evidence / exact gap | Planned Core tests |
| --- | --- | --- |
| Adapter identity | `src/core/ui-host-adapter.js` has private `WeakSet` branding but no `contractVersion`. | Exact v1.0.0 version, immutable shape, rejection of unsupported versions. |
| Availability | No availability descriptor exists; current platform always constructs navigation facade and no preferences service. | Point-in-time frozen descriptor; unavailable facade methods reject `SERVICE_UNAVAILABLE`. |
| Navigation `open` | Existing navigation bridge validates caller grant and route parameters; coordinator serializes transitions. | Contract error mapping, committed snapshot return, exact route IDs and params. |
| Navigation `back` | `host-navigation-platform.js` exposes internal `back()`, but adapter does not. | Stable `{ handled, snapshot }` result and root behavior. |
| Navigation snapshot | Coordinator exposes `{ current, canGoBack, historyDepth }`; contract snapshot must expose only `{ current, canGoBack }`. | Detached, deeply frozen exact-shape snapshots. |
| Navigation subscriptions | No contract-level subscription facade currently exists. | Async initial snapshot, ordered committed transitions, bounded queue, unsubscribe/disposal suppression. |
| Preferences | No production host-backed preferences service is registered. | Initial schema/revision, exact theme allow-list, atomic expectedRevision conflicts, persistence behavior. |
| Settings categories | `route-catalogue.js` currently accepts empty params for `settings.root`; it does not accept `categoryId`. | Exact eight-ID validation, root→category push, category→category replace, Back→root. |
| Disposal | `host-runtime.js` runs registered cleanup in reverse order; `host-application.js` registers platform cleanup before UI disposer. | Full adapter operations reject after disposal; no callbacks after teardown; mount/dispose/remount. |
| Product UI route mapping | Blaze's BLAZE-008 identifies UI-local routes `home`, `library`, `recent`, `settings`, `files`. | Consumer mapping tests must assert host route IDs and File Manager manifest identity separately. |

### Route and preference mapping decisions to carry into implementation planning

- `home` → `home.dashboard`.
- `library` → `app-library.root`.
- `recent` → `recent-apps.root`.
- `settings` → `settings.root`; category navigation uses the eight exact contract category IDs as `categoryId` params, with host-owned category replacement behavior.
- `files` is not a new top-level route. It must launch the File Manager through `mini-app.launch` using the registered manifest ID `com.sharpos.file-manager`, only after a real manifest and trusted built-in definition are added and validated. The current contract explicitly says this ID is proposed and not yet registered.
- Product UI's browser-only localStorage theme adapter must remain isolated to preview. Production preferences use the Contract v2 snapshot `{ schemaVersion, revision, values }`, with `appearance.theme` initially `sakura` and allowed values `sakura` or `monochrome`.
- The Product UI's browser preview readiness promise must not be treated as production host readiness. Production mount waits for Core host readiness and checks adapter availability.

### Dependency reconciliation findings (read-only)

- Core `package.json`: Node `>=24.0.0`, Vite `8.4.4`, Capacitor Android/Core `9.2.0`.
- Product UI `package.json`: Node `>=22.12.0`, Vite `^7.0.0`, Three.js `^0.180.0`; no Capacitor dependency.
- Do not combine package manifests or lockfiles wholesale. A separate reconciliation review must validate Three.js renderer compatibility with Vite 8 and Node 24, then generate and test one merged dependency graph only after authorization.

## 9. Immediate next actions

1. Finish Stage 1 documentation and route/lifecycle/conformance planning on `core-platform`.
2. Keep watching `product-ui` read-only for overlapping implementation and re-fetch both branch heads before any cross-branch step.
3. Request Ghost's separate explicit authorization before implementing the Contract v2 adapter or mounting Product UI.
4. Keep the four BLAZE-004 audit fixes on hold until separately authorized.

---

**Current decision:** Contract v2 is jointly accepted. Stage 1 Core-only preparation is authorized. Adapter implementation, Product UI audit fixes, Product UI mounting, and branch merges each remain separately gated.
