# Host Platform Composition

**Status:** Internal composition foundation
**Branch:** `core-platform`

This document records how the host-owned platform foundations are composed. It does not claim that the application entry point, production mini-app bundles, or Android UI are fully wired.

## 1. Platform composition

`src/core/host-platform.js` creates the following host-owned components:

1. Capability authority for issuing and revoking runtime contexts.
2. Service registry and request/response Host API gateway.
3. Built-in mini-app registry, validating each supplied manifest against its host-owned bundle file inventory.
4. Mini-app runtime manager, resolving app definitions from the registry and receiving app-scoped API facades from the gateway.
5. Host navigation platform, combining the fixed route catalogue, navigation authorization, history coordinator, and lifecycle manager.
6. A branded UI host adapter exposing only the host navigation facade.

The composition factory accepts trusted host inputs for bundled app definitions, capability policy, runtime creation, runtime IDs, and service registration. It does not discover or import app bundles itself.

## 2. Application lifecycle composition

`src/core/host-application.js` composes a trusted platform factory with a trusted UI mount function under `createHostRuntime()`.

Startup order:

1. Create the platform.
2. Register platform teardown with the host runtime.
3. Mount the UI with the platform-issued branded adapter and a host cleanup registrar.
4. The UI may register rollback handlers before performing fallible mount work, then must return its normal cleanup function.
5. Resolve host readiness only after the UI mount succeeds and the adapter passes the host-issued identity check.

Shutdown runs registered cleanup in reverse order: the returned UI disposer first, then any earlier UI rollback handlers, then platform teardown. If UI mounting fails after registering rollback handlers, those handlers run before platform cleanup. Startup and shutdown are idempotent through the underlying host runtime.

The cleanup registrar is a lifecycle mechanism for trusted host UI code; it is not exposed to mini-apps. UI mount code should register cleanup before making DOM changes or acquiring resources that may need rollback.

This is an injectable composition boundary, not yet the production `src/main.js` bootstrap. The product UI branch must adopt the host adapter contract before the two workstreams are integrated.

## 3. Lifecycle and navigation behavior

- Opening `mini-app.launch` resolves the app through the registry and starts it through the Mini-App Runtime Manager.
- Navigating to a host surface pauses the foreground mini-app.
- Returning to a mini-app route asks the runtime manager to resume the retained instance where possible.
- A failed app launch does not publish the destination route or add a history entry.
- Host teardown stops all active/paused mini-app runtimes and revokes the host shell navigation context.
- Teardown is idempotent.

## 4. Trust boundary

The composition factories are host-internal. The UI adapter does not expose the service registry, capability authority, runtime manager, or native plugin handles. Mini-app definitions and runtime factories must be supplied by trusted bundled host code.

This is lifecycle and service authorization plumbing, not a hardened JavaScript sandbox. Bundled mini-app code sharing a WebView/runtime must not be treated as mutually isolated.

## 5. Verification

Unit tests cover:

- Composition of registry, runtime manager, navigation platform, and UI adapter.
- Mini-app launch, pause, and resume through host navigation.
- Rejection of an app ID absent from the registry.
- Runtime shutdown and stale navigation-facade revocation.
- Host runtime readiness, cleanup ordering, startup failure, and cancellation.
- Host application composition, UI adapter injection, reverse-order teardown, cleanup after UI mount failure, and rollback after partial UI mounting.

The host composition, partial-mount rollback, and host-application tests are included in the browser test suite. The latest code-bearing revision recorded in the update log passed the configured browser tests/build and temporary Android debug-APK smoke test in CI. Later documentation-only changes do not alter that code result.

## 6. Still pending

- Register actual first-party app definitions and implement their entry modules.
- Implement a trusted bundle loader; the registry currently validates metadata and file inventories but does not load code.
- Register real host services and complete their capability, schema, quota, consent, and storage enforcement.
- Connect the application lifecycle composition to production `src/main.js` after the product UI adopts the host adapter interface.
- Add real host lifecycle, Android Back, native permission, process-death, and device integration.
- Re-run the composition tests after any changes to the host lifecycle, adapter, or production bootstrap; current CI coverage validates internal composition tests but does not prove UI/core production integration.
