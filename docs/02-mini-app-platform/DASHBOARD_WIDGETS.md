# Dashboard Widget Platform Contract

**Status:** Proposed v1 platform contract  
**Implementation status:** Documentation only; no dashboard data service, widget runtime, scheduler, or backup engine is implemented.

This document defines the host-side contracts for dashboard layout persistence, mini-app widgets, widget permissions, refresh scheduling, actions, failure handling, and local dashboard backups. Visual layout and interaction styling remain the responsibility of the product UI workstream.

## 1. Scope and trust assumptions

The Home Dashboard is host-owned. Its pages, widget instances, positions, sizes, default page, and backup metadata are platform data—not mini-app-owned storage.

V1 supports:
- Host-provided built-in widgets, including Clock, Date, and Search.
- Widgets declared by compatible bundled first-party mini-apps.
- One instance per widget type.
- Small, Medium, and Large presets plus custom sizes constrained by provider-declared minimum and maximum bounds.
- Quick actions and an action to open the owning mini-app.
- Adaptive refresh, manual refresh, failure placeholders, local backup/restore, and user performance/animation preferences.

V1 does not support third-party executable widget providers, remote widget code, arbitrary HTML/JavaScript payloads, or widget-controlled navigation. Widget providers share the v1 first-party code trust domain described in RUNTIME.md and SECURITY.md; a widget API is not a hardened sandbox.

## 2. Ownership and identifiers

The host owns the canonical dashboard document. A mini-app may declare widget types and provide validated data snapshots/actions, but it cannot directly write dashboard layout records or choose another provider's identity.

Identifiers:
- `pageId`: stable host-generated identifier for a dashboard page.
- `instanceId`: stable host-generated identifier for one placed widget.
- `widgetTypeId`: stable provider-defined identifier, namespaced by provider app ID.
- `providerAppId`: host-verified mini-app ID; never accepted from widget output as authority.

A widget type is uniquely identified by the pair `providerAppId + widgetTypeId`. The host enforces the one-instance-per-type rule across the dashboard. Removing an instance does not uninstall or disable its provider app.

## 3. Canonical dashboard data model

The host persists a versioned document conceptually shaped as follows:

```json
{
  "schemaVersion": 1,
  "revision": 12,
  "defaultPageId": "page-home",
  "pages": [
    {
      "pageId": "page-home",
      "title": "Home",
      "order": 0,
      "widgets": [
        {
          "instanceId": "instance-clock",
          "providerAppId": "com.sharpos.host",
          "widgetTypeId": "clock",
          "position": { "column": 0, "row": 0 },
          "size": { "preset": "medium", "columns": 2, "rows": 2 },
          "configuration": {}
        }
      ]
    }
  ],
  "preferences": {
    "qualityMode": "balanced",
    "animationIntensity": "normal",
    "reducedMotion": false
  }
}
```

This is an illustrative shape, not a finalized JSON Schema. Contract rules:
- The host validates the entire document on load and before commit.
- IDs are unique within their defined scope; provider identity is resolved from the registry.
- Page order and widget positions must be deterministic and non-overlapping after layout normalization.
- Widget dimensions must satisfy provider bounds and the host grid constraints.
- Configuration is schema-validated, size-bounded, and treated as untrusted data.
- Unknown fields are rejected or ignored according to the explicit schema-version policy; never reinterpret them silently.
- A revision is host-owned and increases only after a successful atomic save.
- Corrupt or unsupported documents must not crash startup; retain the last known-good copy and offer a safe default/recovery path.

The exact grid dimensions, coordinate units, page-count limits, serialized-size limits, and numeric bounds must be finalized after UI prototype and target-device measurement.

## 4. Widget declaration and provider contract

A mini-app may declare an optional `widgets` array in its manifest. Each declaration must include:
- Stable `id` unique within the provider app.
- Display name and short description.
- Bundle-relative provider entry reference or registered provider module reference.
- Supported minimum and maximum grid dimensions.
- Default size preset.
- Configuration schema and default configuration.
- Declared widget-specific capabilities/data sources.
- Supported action identifiers and input schemas.
- Refresh class (for example static, on-demand, or periodically refreshable).

The host validates declarations with the manifest before registration. Invalid or duplicate widget declarations make the affected widget unavailable; they must not invalidate unrelated installed mini-app functionality unless the manifest itself is structurally invalid.

Provider contract:
- The host invokes a bounded provider operation to obtain a data snapshot for a specific active widget instance.
- The provider returns a typed, schema-validated JSON view model; it does not return executable markup, script, CSS, arbitrary URLs, or native handles.
- The host renders the snapshot using host-owned widget components and safe text/image handling.
- The provider cannot read dashboard layout records or other widget instances.
- Widget configuration is passed only for that instance and is validated on every update.
- The provider cannot start its own timer, background service, or persistent polling loop through the Widget API.

The concrete JavaScript signatures and JSON Schema dialect are implementation decisions to be finalized with contract fixtures.

## 5. Widget API operations

The restricted Widget API should expose only the following conceptual operations:
- `widget.getConfiguration()`: read the validated configuration for the current instance.
- `widget.publishSnapshot(viewModel)`: publish a validated, bounded snapshot for the current instance.
- `widget.requestRefresh()`: request a host-scheduled refresh; repeated requests are coalesced and rate-limited.
- `widget.performAction(actionId, payload)`: request a declared action; the host validates the action schema and re-checks current grants before dispatch.
- `widget.openOwnerApp()`: ask the host to open the owning app through the normal manager/navigation path.

These operations are scoped to the active widget instance and its provider runtime. They do not expose a general dashboard mutation API, arbitrary navigation, storage roots, service registry, or native bridge.

## 6. Permissions and data-source policy

A widget does not automatically inherit every capability granted to its parent mini-app. A widget declaration lists only the capabilities/data sources it needs. The host maintains an effective grant per widget type/instance and provider identity, and checks it at each protected operation.

- First use is contextual: explain the specific widget feature when it first needs protected data or an action.
- Users can review and revoke widget grants independently in Settings.
- Revocation blocks new access immediately, invalidates affected handles, and causes the widget to show an unavailable/permission-needed state.
- Android OS permissions remain separate and belong to the SharpOS host APK.
- Host-provided Clock, Date, and Search widgets use host-owned data and do not request mini-app permissions.
- Search remains limited to installed mini-apps; it does not gain file, system-action, or settings search by being displayed as a widget.
- Widget access to location, contacts, files, network, sensors, or other sensitive sources is not implicitly available. Each future source needs a named capability, data minimization, user-facing purpose, and security review.

The exact widget capability identifiers must be added to the capability catalogue before implementation; unknown identifiers are denied by default.

## 7. Refresh scheduling and resource controls

The host owns refresh scheduling. A widget cannot set arbitrary intervals or keep itself alive.

Scheduling policy:
- Refresh only when required by the widget's declared refresh class and host policy.
- Prioritize visible/active dashboard widgets; reduce or suspend refresh when the dashboard is hidden, the host is backgrounded, battery saver is active, or the device is under resource pressure.
- Coalesce duplicate refresh requests and apply per-widget, per-provider, and global concurrency limits.
- Enforce bounded execution time, memory, payload size, output size, and queue depth.
- Support manual refresh through the host UI, subject to the same limits.
- Cache the last valid snapshot and show its age where staleness matters.
- Never promise exact periodic timing; Android scheduling and process lifecycle constraints take priority.
- Do not run widget provider code as an unrestricted Android background service.

Numeric refresh floors, timeouts, and quotas must be measured on the prototype and documented before release; do not invent fixed guarantees in the spec.

## 8. Actions and navigation

Actions are declarative identifiers registered by the provider, not executable callbacks supplied in a snapshot. The host validates the action ID, payload, active provider/runtime, current widget grants, and destination policy.

V1 action types are limited to:
- Open the owning mini-app.
- Invoke a declared provider action while the owning app/runtime is active and authorized.
- Invoke an explicitly host-approved quick action implemented by a host service.

A widget cannot navigate to arbitrary URLs, arbitrary app IDs, arbitrary native intents, or hidden host routes. Navigation requests pass through NAVIGATION.md and the host manager. High-impact or destructive actions require confirmation in the host-owned UI.

## 9. Failure behavior and diagnostics

Widget failures are instance-scoped where possible:
- Invalid provider output is rejected; retain the last valid snapshot.
- Provider timeout, quota violation, unavailable permission, or service failure produces a stable error state.
- The host displays an error placeholder with Retry and Remove actions.
- Retry is bounded and user initiated after repeated failures; no infinite restart loop.
- Removing a failed widget removes only its instance/configuration, not its provider app or app data.
- A provider failure must not crash the dashboard or unrelated widgets.
- Diagnostics include provider/type/instance identifiers, error category, and timing where useful, but not private widget payloads or sensitive source data.

## 10. Persistence, reset, and backup

Dashboard layout and widget configuration are stored in a host-owned namespace, separate from mini-app app-scoped storage and File Manager user backups.

- Save layout changes through host-controlled validated transactions; a successful UI gesture is not durable until the host confirms commit.
- Process death during a save must recover either the previous valid revision or the complete new revision.
- Widget removal does not erase provider app data.
- Full dashboard reset restores the default dashboard layout and default host widgets. It does not uninstall apps, erase app data, revoke unrelated permissions, or reset global themes.
- Selective reset may target a page, widget instance, or layout preferences and must clearly identify its scope.
- Destructive reset requires confirmation and a recoverable pre-reset dashboard snapshot.
- Local dashboard backup captures only dashboard pages, widget placement/configuration, and dashboard-specific preferences. It must not include app-private data, credentials, tokens, or unrelated platform settings.
- Restore validates schema and provider availability, previews unavailable widgets and conflicts, and applies the chosen dashboard state atomically. It never installs a mini-app or grants a permission.
- If a provider is missing/disabled or a widget grant is revoked, restore skips or marks that widget unavailable; it does not silently enable the provider or grant access.
- Dashboard backups remain a separate data domain from mini-app update snapshots and File Manager backups. No cloud backup is part of v1.

Backup retention limits, encryption details, export format, and whether backup creation is automatic or user-triggered must be finalized before implementation. Until then, no automatic deletion or retention guarantee may be claimed.

## 11. Acceptance and implementation gates

Before the widget system is considered implemented:
- Finalize JSON Schemas, manifest field bounds, capability identifiers, and API signatures.
- Test manifest declaration validation and duplicate widget type rejection.
- Test widget identity binding, output schema validation, configuration isolation, and denial of forged provider identity.
- Test per-widget grants, first-use prompts, revocation, and Android permission separation.
- Test refresh coalescing, scheduling under battery/background/resource pressure, timeouts, quotas, and queue overflow.
- Test action allowlisting, payload validation, navigation policy, and destructive-action confirmation.
- Test provider crashes, malformed snapshots, stale cached data, retry bounds, and dashboard availability.
- Test atomic layout save, process death, corrupt configuration recovery, backup/restore preview, and reset isolation.
- Verify that a widget cannot access another widget's configuration, other apps' data, dashboard internals, or native bridge.

---

**Contract note:** This document defines a proposed host contract. It is not evidence that widgets, scheduling, dashboard backups, or any runtime controls are implemented.


## Product UI model foundation — 2026-12-20

The Product UI branch now contains an initial pure-JavaScript dashboard layout controller at `src/dashboard/dashboard-controller.js`. It provides an in-memory version-1 snapshot, the built-in Clock/Date/Search widget type catalogue, one-instance-per-type enforcement, widget removal and ordering, page creation/selection/removal, and validated snapshot restoration. Reads return cloned state so callers cannot mutate the controller's internal layout by reference.

The controller is connected to the Home screen and the browser Edit Mode prototype described below. It remains in-memory only and is not connected to browser persistence, a host-owned storage transaction, widget provider execution, grid placement, drag gestures, backup/restore, or Core Platform services. Do not treat controller state as durable dashboard state; the host must validate and confirm a transaction before a layout change is considered saved.


## Product UI Edit Mode prototype — 2026-12-20

The Product UI branch now connects the Home screen to the in-memory dashboard controller and exposes a first Edit Mode prototype:
- Enter Edit Mode with the Customize control or by pressing and holding an empty/non-control area of Home.
- Add the built-in Clock, Date, and Search widgets, with the controller enforcing one instance of each widget type across all pages.
- Reorder or remove widgets.
- Create, switch between, and remove dashboard pages; the last remaining page cannot be removed.
- Done keeps the current in-memory edits for the active preview session. Escape cancels the current edit session and restores its starting snapshot.
- Widget cards and editor controls use host-owned markup and respect reduced-motion preferences.

This is a browser-preview interaction layer only. It does not persist across reloads, commit through a Core Platform host transaction, execute mini-app widget providers, or implement drag-and-drop placement. The Search widget submits its query to the App Library preview; it is not connected to an authoritative installed-app registry/search service. Do not describe Done as a durable save.
