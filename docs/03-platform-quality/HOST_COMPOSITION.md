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
3. Mount the UI with the platform-issued branded adapter.
4. Require the UI mount function to return a cleanup function.
5. Resolve host readiness only after the UI mount succeeds and the adapter passes the host-issued identity check.

Shutdown runs registered cleanup in reverse order: UI teardown first, then platform teardown. If UI mounting fails, platform cleanup still runs. Startup and shutdown are idempotent through the underlying host runtime.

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
- Host application composition, UI adapter injection, reverse-order teardown, and cleanup after UI mount failure.

The new host-application tests are committed but require the next CI run for verification.

## 6. Still pending

- Register actual first-party app definitions and implement their entry modules.
- Implement a trusted bundle loader; the registry currently validates metadata and file inventories but does not load code.
- Register real host services and complete their capability, schema, quota, consent, and storage enforcement.
- Connect the application lifecycle composition to production `src/main.js` after the product UI adopts the host adapter interface.
- Add real host lifecycle, Android Back, native permission, process-death, and device integration.
- Run the new integration tests and production build in CI before treating this composition as validated.
