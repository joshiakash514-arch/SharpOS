# Host Navigation Contract

**Status:** v1 host navigation contract with an implemented internal foundation  
**Implementation status:** The core branch now includes a fixed host route catalogue, capability-checked navigation service, serialized host navigation coordinator, in-memory history, runtime-manager-driven mini-app launch/pause/resume, and bounded Back-handler arbitration. Production bootstrap wiring, Android system Back integration, UI rendering/gestures, process-death history recovery, and device validation remain unimplemented.

This document defines navigation ownership, route validation, history, Android Back behavior, and the host-facing navigation service. Visual styling and gesture animation details remain shared with the product UI workstream.

## 1. Ownership and scope

The host owns the navigation graph, active top-level surface, drawer state, history, and mini-app launch/close transitions. Mini-apps may request approved navigation but cannot mutate the host stack, select arbitrary routes, or impersonate another app.

Top-level surfaces:
- Home Dashboard
- App Library
- Recent Apps
- Settings
- Approved mini-app screens managed by the Mini-App Manager

The bottom-left floating navigation pill switches among Home, App Library, and Recent Apps. The side drawer is opened by the left-edge gesture or the Home Dashboard menu button. Settings and other destinations remain host-approved destinations, not arbitrary strings supplied by a mini-app.

## 2. Route model

The host uses an allowlisted route registry. Each route has a stable route ID, owner (host or registered mini-app), required capability/policy, parameter schema, and Back behavior.

A navigation request contains a route ID and typed parameters. It must not accept arbitrary URLs, JavaScript, filesystem paths, native intents, or caller-supplied authorization claims.

The host validates:
- The caller runtime is active and authorized.
- The route exists and is available.
- The caller may request that route.
- Parameters match the route schema and size limits.
- The destination app is registered, enabled, and compatible if the route launches a mini-app.

Unknown routes and malformed parameters fail with stable errors. A request to open a mini-app must pass through the Mini-App Manager; it must not bypass registration, lifecycle, or permission checks.

## 3. History and transitions

The host maintains navigation history and owns transition start/completion. Mini-apps may request a destination but cannot push/pop arbitrary entries or clear host history.

- Switching top-level surfaces follows the product's defined Home/App Library/Recent Apps behavior.
- Opening a mini-app creates or reuses an allowed manager-owned runtime according to the lifecycle policy.
- Returning from a mini-app restores the host surface without assuming the mini-app remains resident.
- History entries must not contain secrets or full private payloads.
- Interrupted transitions recover to a valid stable surface.
- A failed destination launch leaves the previous valid surface available and reports a recoverable error.

v1 stable route IDs are `home.dashboard`, `app-library.root`, `recent-apps.root`, `settings.root`, and `mini-app.launch`. The first four accept no parameters; `mini-app.launch` accepts exactly one reverse-domain-style `appId`. The current coordinator keeps history in memory and delegates all runtime transitions to the Mini-App Manager. Persistence and restoration after process death are deferred.

## 4. Android Back and system integration

Android Back is handled in this order:
1. Dismiss a transient host overlay, drawer, dialog, or contextual panel.
2. Exit Edit Mode or another host-owned submode.
3. Ask the active mini-app whether it can handle Back through a documented, bounded callback.
4. If the mini-app does not consume Back, return to the previous host navigation entry.
5. At the Home root, use the agreed host exit/background behavior; do not silently close the app or lose pending edits.

The host retains final authority over Back. A mini-app cannot trap Back indefinitely, suppress system navigation, or claim that a destructive action completed merely by consuming the event.

Android system Back behavior and edge-to-edge/inset behavior must be validated on API 29 and newer supported versions.

## 5. Gesture arbitration and accessibility

The navigation gesture controller must coordinate with dashboard horizontal page swipes, widget gestures, system edge Back, and drawer opening.

- Do not steal Android system Back gestures from the OS.
- Use an explicit gesture priority/recognition policy; ambiguous gestures should resolve to the system or the least destructive action.
- Provide the menu button as an alternative to the edge-swipe drawer gesture.
- Respect touch target, focus, keyboard, screen-reader, and reduced-motion requirements.
- Auto-hide behavior must never remove the only accessible way to reveal navigation.
- Gesture and auto-hide timing values are to be selected with UI prototype testing; no fixed millisecond value is asserted here.

## 6. Navigation service

The `navigation.open` service accepts only a host-defined route identifier and validated parameters. It returns a structured result indicating accepted, denied, unavailable, or failed. Acceptance means the host accepted the request—not that the destination has completed loading.

The service is versioned and bound to the caller's active runtime. It re-checks route authorization and destination state at dispatch. It cannot open arbitrary external URLs or native intents in v1.

## 6.1 Implemented navigation service foundation

The core branch now includes an internal `createNavigationService({ capabilityAuthority, routes, dispatch })` primitive and `createHostNavigationBridge(...)` composition. The host supplies a static route catalogue and dispatcher. A facade is issued only for a host-created runtime context; the service checks the `navigation.open` capability on every call, verifies the route is registered and permitted for the caller app, validates route-specific parameters, rejects non-JSON/reserved/cyclic/deep/oversized payloads, including accessor properties, symbol keys, sparse arrays, and arrays with custom properties, and passes a frozen request with host-derived caller identity to the dispatcher. It returns `{ status: "accepted", routeId }` only after the dispatcher resolves. The bridge registers a versioned `navigation.service.open` handler in the host service registry and issues a narrow facade that closes over the host-issued runtime context. The facade is injected into the branded UI adapter in integration tests; the registry and runtime context are not exposed. When created with the host runtime cleanup registrar, the bridge also revokes that runtime context during teardown, invalidating retained facade references. This remains an internal primitive, not the complete navigation coordinator or public Host API. The production route catalogue, history/Back coordinator, lifecycle-managed destination launch, and UI branch integration remain unimplemented.

## 6.2 Implemented route catalogue and coordinator foundation

`src/core/route-catalogue.js` defines the five approved stable route IDs and strict route-specific parameter validators. `src/core/host-navigation-coordinator.js` serializes route transitions, owns an in-memory history stack, pauses the foreground mini-app when moving to a host surface, and asks the runtime manager to start or resume a mini-app when its route becomes active again. Back handling checks transient overlays, host submodes, and the active mini-app callback in that order; callbacks are bounded by a host timeout and failures fall through to host history. Each callback receives an optional context containing an `AbortSignal`; the host aborts it when the timeout expires. Handlers should observe the signal and stop pending work promptly. JavaScript cannot forcibly stop a callback that ignores cancellation, so handlers must not perform late side effects after cancellation. At the root, Back returns `at-root` and does not silently exit the host.

`src/core/host-navigation-platform.js` composes the route catalogue, coordinator, and existing capability-checked navigation bridge. It provides a narrow facade that can be injected into the branded UI host adapter. These modules are covered by unit tests but are not yet connected to production bootstrap or Android system event listeners. A timed-out mini-app Back callback is no longer awaited by the host, and its cancellation signal is aborted. Callback implementations must still observe cancellation and avoid late side effects because the host cannot forcibly terminate arbitrary JavaScript.

## 7. Acceptance tests

- Unknown route IDs and malformed/oversized parameters are rejected.
- A mini-app cannot forge its identity, target another app's private route, or mutate navigation history directly.
- Disabled, unregistered, or incompatible mini-apps cannot be opened.
- Failed launch preserves a valid prior surface.
- Back dismisses overlays/submodes before leaving the active screen.
- Mini-app Back callbacks are bounded and cannot trap the user.
- Drawer gesture, dashboard page swipe, widget interaction, and Android system Back are arbitrated without conflicting actions.
- Auto-hide retains accessible navigation reveal controls.
- Process death or interrupted transitions recover to a valid host surface.

---

**Contract note:** The route/service/coordinator foundation is implemented and unit-tested on `core-platform`. This does not establish production UI integration, Android Back wiring, gesture arbitration, process-death recovery, or Android device compatibility.
