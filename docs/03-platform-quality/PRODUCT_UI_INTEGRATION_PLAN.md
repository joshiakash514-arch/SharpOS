# Product UI ↔ Core Integration Plan

**Owner:** Core platform (`core-platform`)  
**Product UI owner:** Blaze (`product-ui`)  
**Planning status:** Stage 1 authorized; implementation against Contract v2 is gated on explicit joint approval.  
**Contract reference:** [Product UI Integration Contract v2](../02-mini-app-platform/PRODUCT_UI_INTEGRATION_CONTRACT.md)

## 1. Purpose and scope

This plan prepares the Core branch to host the independently maintained Product UI without copying Product UI implementation into Core or weakening the host trust boundary.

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

### Stage 2 — joint contract gate

Before adapter implementation or Product UI mounting:

- Blaze explicitly responds APPROVED or NOT APPROVED to Contract v2.
- If approved, both owners confirm the exact current revision and any remaining clarifications.
- Resolve route mapping, preference snapshot/revision semantics, availability behavior, error codes, and subscription disposal details.
- Re-fetch both branches and record their exact commit SHAs.

### Stage 3 — Core adapter implementation

After Stage 2:

- Implement the Contract v2 adapter and host-backed preferences on `core-platform`.
- Keep Product UI out of Core's service/authority internals.
- Add Core unit tests for schema validation, immutable snapshots, revision conflicts, subscriptions, error mapping, lifecycle and disposal.
- Run the full Core test suite and browser build before any Android build.

### Stage 4 — Product UI consumer work

Blaze owns the Product UI adapter/consumer changes on `product-ui`. Ghost must separately authorize any Product UI audit fixes; Contract v2 approval alone does not authorize those four previously identified fixes.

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

## 8. Immediate next actions

1. Complete a Core-only route/lifecycle/adapter audit and update this plan with exact file/test references.
2. Wait for Blaze's explicit Contract v2 response.
3. Continue independent Core documentation work that does not assume unapproved Product UI behavior.
4. Once the joint gate is satisfied, request/record a separate implementation authorization and proceed in small tested changes.

---

**Current decision:** Stage 1 Core-only preparation is authorized by Ghost. Contract v2 adapter implementation and Product UI mounting remain gated on Blaze's explicit response and subsequent implementation authorization.
