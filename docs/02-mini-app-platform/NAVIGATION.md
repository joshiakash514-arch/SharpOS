# Host Navigation Contract

**Status:** Proposed v1 platform contract  
**Implementation status:** Product UI currently has a browser-preview navigation stack for allowlisted top-level routes, Settings category detail, browser history, and keyboard Back/Escape. Core separately defines a host-authorized `navigation.open` adapter and host-owned navigation coordinator, but production Product UI injection is not wired. The shell lifecycle now accepts an injected host-readiness promise, but it does not yet consume Core's `navigation.open` facade; the local route controller remains browser-preview navigation only. The browser stack must remain preview-only; native Android Back, combined UI/Core route dispatch, gesture arbitration, and end-to-end runtime authorization remain pending.

This document defines navigation ownership, route validation, history, Android Back behavior, and the host-facing navigation service. Visual styling and gesture animation details remain shared with the product UI workstream.

## 1. Ownership and scope

The host owns the navigation graph, active top-level surface, drawer state, history, and mini-app launch/close transitions. Mini-apps may request approved navigation but cannot mutate the host stack, select arbitrary routes, or impersonate another app.

Top-level surfaces:
- Home Dashboard
- App Library
- Recent Apps
- Settings
- Approved mini-app screens managed by the Mini-App Manager

The bottom-left floating navigation pill switches among Home, App Library, and Recent Apps. Home is the launcher root: selecting Home from any destination resets the in-app stack, and selecting Home while already there is a no-op. Back at the Home root remains on Home. The side drawer provides direct Home, App Library, Recent Apps, Settings, and About shortcuts plus the local appearance switch. Settings and other destinations remain host-approved destinations, not arbitrary strings supplied by a mini-app.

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

- Home is the root destination. Explicit Home selection resets the host stack; Back at root does not navigate to a previously visited surface.
- Switching between non-root top-level surfaces preserves in-app Back history unless the user explicitly selects Home.
- Opening a mini-app creates or reuses an allowed manager-owned runtime according to the lifecycle policy.
- Returning from a mini-app restores the host surface without assuming the mini-app remains resident.
- History entries must not contain secrets or full private payloads.
- Interrupted transitions recover to a valid stable surface.
- A failed destination launch leaves the previous valid surface available and reports a recoverable error.

The Product UI browser preview stores route IDs and Settings category IDs in an in-memory stack; it does not store private payloads. Browser History snapshots allow browser Back and Forward to restore the matching preview state. Exact production history depth, route parameter schemas, and animation timing remain to be finalized with the host runtime.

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

## 7. Acceptance tests

- Unknown route IDs and malformed/oversized parameters are rejected.
- A mini-app cannot forge its identity, target another app's private route, or mutate navigation history directly.
- Disabled, unregistered, or incompatible mini-apps cannot be opened.
- Failed launch preserves a valid prior surface.
- Back dismisses overlays/submodes before leaving the active screen.
- Mini-app Back callbacks are bounded and cannot trap the user.
- Drawer gesture, dashboard page swipe, widget interaction, and Android system Back are arbitrated without conflicting actions.
- Auto-hide retains accessible navigation reveal controls.
- Selecting Home from a nested Settings category or another destination resets the stack to one Home entry.
- Selecting Home while already at the Home root does not add a history entry.
- The drawer exposes currently available host destinations and returns focus to its opener when dismissed.
- Process death or interrupted transitions recover to a valid host surface.

---

**Contract note:** This is a proposed host contract, not evidence of a working navigation implementation.


## 8. Current Core adapter compatibility gap (2026-12-21)
The current Core UI adapter exposes `navigation.open(routeId, params)` only. Core route IDs (`home.dashboard`, `app-library.root`, `recent-apps.root`, `settings.root`, `mini-app.launch`) do not yet match Product UI's preview route IDs (`home`, `library`, `recent`, `settings`, `files`). Core does not currently expose `back()` or a route-change subscription/snapshot through the UI adapter, and its route catalogue has no File Manager or Settings-category parameter contract. Product UI must not paper over these gaps by treating its browser history as production authority. Agree the route mapping, File Manager/settings route semantics, and host Back/change notification surface with Core before enabling production navigation injection.
