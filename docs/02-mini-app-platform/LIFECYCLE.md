# Mini-App Lifecycle & State Management

**Status:** Proposed specification  
**Version:** 1.0  
**Implementation status:** Internal manifest validation, a host-owned built-in registry, and a lifecycle manager foundation exist for trusted bundled apps. They are not wired into production bootstrap or a production bundle loader.

This document defines how SharpOS discovers, validates, starts, pauses, resumes, stops, and cleans up mini-applications. The Mini-App Manager is the authority for lifecycle transitions.

## 1. Design goals

- Give every mini-app a predictable lifecycle.
- Prevent duplicate or conflicting transitions.
- Keep temporary runtime state separate from persistent app data.
- Ensure resources and subscriptions are released when an app stops.
- Handle failures without leaving an app in a misleading state.
- Avoid promising that Android will keep a process or mini-app alive indefinitely.

## 2. Two kinds of state

SharpOS tracks registration state separately from runtime execution state. A mini-app can be registered and available without currently running.

### 2.1 Registration state

| State | Meaning |
| --- | --- |
| Discovered | The manager has found a candidate mini-app bundle. |
| Validating | Its manifest, files, API compatibility, and requested capabilities are being checked. |
| Registered | Validation succeeded and the mini-app is available to launch. |
| Rejected | Validation failed; the mini-app cannot be launched. |
| Unavailable | The mini-app is known but cannot currently be used, for example because a required platform/API feature is unsupported or it has been disabled. |

A rejected or unavailable mini-app must not enter the runtime startup sequence. The manager should retain a useful diagnostic reason for display or logging.

### 2.2 Runtime execution state

| State | Meaning |
| --- | --- |
| Stopped | No active runtime instance exists. |
| Starting | The manager is creating the app context and initializing the entry point. |
| Running | Initialization succeeded and the app may receive normal host interaction. |
| Paused | The app remains loaded but is temporarily inactive. |
| Stopping | The manager is ending the runtime and releasing resources. |
| Error | Startup or runtime execution failed. The manager is performing or awaiting recovery/cleanup. |

The manager, not the mini-app, owns these states. A mini-app may report an error or request an allowed action, but it cannot directly set its own lifecycle state.

## 3. Allowed runtime transitions

The normal lifecycle is:

`Stopped → Starting → Running ↔ Paused → Stopping → Stopped`

Errors can occur during startup or while running:

`Starting/Running/Paused → Error → Stopping → Stopped`

Rules:

- Only a registered, available mini-app may start.
- A start request for an app already starting or running must not create a second instance.
- Pause is valid only for a running app.
- Resume is valid only for a paused app.
- Stop is valid for starting, running, paused, or error states and should be safe to request more than once.
- A failed app must be cleaned up before a fresh launch is attempted.
- If a paused app fails to resume, destroy that failed instance and restore the previously foreground app where possible.
- The manager records transition failures and does not silently pretend a transition succeeded.

## 4. Startup sequence

When the user opens a mini-app, the manager should:

1. Confirm that the app is registered and available.
2. Confirm that its manifest and API version are supported.
3. Resolve its requested capabilities against the host's capability policy and user/OS permissions where applicable.
4. Create a fresh, app-scoped runtime context.
5. Load the app's bundled entry point.
6. Invoke its startup lifecycle hook.
7. Mark the app Running only after initialization succeeds.

If any step fails, startup is aborted, partial resources are cleaned up, and the app enters Error before returning to Stopped or remaining in a recoverable error state for diagnostics.

A capability listed in a manifest is a request, not automatic permission. The host must enforce access at the relevant service boundary.

## 5. Pause and resume

Pause means the app is temporarily inactive but its runtime instance may remain in memory.

Possible pause reasons include:

- The user navigates to another SharpOS screen or mini-app.
- SharpOS moves to the background.
- A host-level interruption requires the current app to become inactive.

On pause, the manager notifies the app and expects it to stop unnecessary foreground work, such as animations or frequent UI updates. It should not assume that timers continue accurately while paused.

On resume, the manager notifies the app that it can refresh its UI and continue eligible work. The app should re-check any information that may have changed while it was inactive.

Pause is not a guarantee of survival. Android may suspend or terminate the host process under memory or system pressure. Apps must not rely on an in-memory instance being preserved.

## 6. Stop and cleanup

Stopping ends the current runtime instance. The manager should:

1. Mark the app as Stopping.
2. Notify the app through its stop lifecycle hook when possible.
3. Close host-service subscriptions created by that app.
4. Remove registered event listeners and cancel app-owned timers/tasks.
5. Release runtime/UI resources owned by the app.
6. Invalidate the app's runtime context so it cannot be used after shutdown.
7. Invoke final destruction cleanup when applicable.
8. Mark the app Stopped.

Cleanup must be idempotent: repeated cleanup attempts must not corrupt state or cause duplicate side effects. Cleanup should be time-bounded. If an app fails to clean up, the host must still be able to tear down its runtime resources rather than wait indefinitely.

Persistent app data must not be deleted just because an app stops.

## 7. Runtime state and persistent data

SharpOS distinguishes:

- **Ephemeral runtime state:** temporary in-memory values, open UI state, and active subscriptions. This may disappear when an app stops or Android terminates the process.
- **Persistent app data:** user-created content and settings stored through the app's scoped host storage service.

Mini-apps should save important changes through the host storage API rather than relying on memory. The host may later add explicit save/restore lifecycle hooks, but their signatures and guarantees are deferred until the state and storage design is finalized.

SharpOS must not promise automatic restoration of every screen or in-memory value after process death.

## 8. Multiple mini-apps and scheduling

The Mini-App Manager is the single source of truth for all mini-app runtime instances and their states.

The initial product behavior should prioritize predictable transitions and resource safety. Whether SharpOS will keep background mini-apps paused, stop them when another app opens, or support a limited number of simultaneous instances remains an implementation decision.

The first implementation must document its chosen policy. It must not imply independent Android processes or strong security isolation merely because mini-apps have separate IDs or runtime contexts.

## 9. Concurrency and failure handling

- Serialize lifecycle transitions per mini-app.
- Ignore or safely coalesce duplicate requests where appropriate.
- Do not allow stale callbacks from a stopped instance to mutate a newly launched instance.
- Associate service subscriptions and resources with the runtime instance that created them.
- Apply timeouts to startup and cleanup operations. The runtime factory and `onStart` hook receive an `AbortSignal`; abort it when startup times out. If a trusted runtime factory resolves after its startup timeout, destroy any late-created runtime. Hooks must observe cancellation and stop pending work; the host cannot forcibly terminate arbitrary JavaScript that ignores its signal.
- Record diagnostic errors without exposing secrets or sensitive user data.
- Do not automatically retry a failing app in an unbounded loop.

## 10. Relationship to the Host API

The lifecycle hooks described here are conceptual and align with the provisional hooks in [HOST_API.md](./HOST_API.md): `onStart`, `onPause`, `onResume`, `onStop`, and `onDestroy`.

The runtime manager currently invokes `onStart({ api, signal })`; the signal is aborted when startup times out. Other lifecycle hook signatures remain provisional. A timed-out hook may continue executing if it ignores cancellation, so hooks must cooperate with the signal and avoid late side effects. Lifecycle hooks do not grant additional capabilities.

## 11. Security considerations

- A mini-app must not be able to impersonate another app or alter manager-owned lifecycle state.
- Every service operation must verify that its calling runtime context is still active and authorized.
- Stopping an app must revoke access through its old runtime context.
- App cleanup must not be trusted as the only security boundary; the host must be able to revoke and release resources itself.
- Separate lifecycle management does not create a hardened sandbox for bundled JavaScript sharing one WebView/runtime.

## 12. Acceptance and test checklist

Before lifecycle management is considered implemented, verify that:

- [ ] Invalid or incompatible manifests cannot be launched.
- [ ] A registered app can start and reaches Running only after successful initialization.
- [ ] Duplicate start requests do not create duplicate instances.
- [ ] Running apps can pause and resume through valid transitions.
- [ ] Invalid transitions are rejected or safely handled.
- [ ] Startup failures release partially created resources.
- [ ] Stop works from Running, Paused, and Error states.
- [ ] Repeated stop/cleanup calls are safe.
- [ ] Old contexts and callbacks cannot access a later runtime instance.
- [ ] Persistent app data survives a normal stop.
- [ ] The app behaves safely if Android terminates the host process.
- [ ] Startup and cleanup timeouts do not leave the manager stuck indefinitely.

---

**Implementation note:** The internal manager implements serialized start/pause/resume/stop transitions, a single foreground runtime, best-effort paused-instance retention, startup/lifecycle timeouts, context revocation, and cleanup hooks. A built-in registry now validates manifest/bundle inventories and resolves effective capabilities through host policy. Production bootstrap, actual bundled app definitions/entry modules, runtime loading, process-death recovery, resource-pressure eviction, and Android lifecycle integration remain unimplemented. This is not process isolation or automatic state restoration.

## 13. Confirmed full lifecycle and recovery requirements

The lifecycle model must represent initialization, launch, foreground, background, pause, resume, stop, destroy, and recovery as host-managed states/transitions. The host owns transition validation and resource cleanup; a mini-app cannot set its own manager-owned lifecycle state. Dedicated mini-app screens remain under host navigation control.

When Android terminates the host process or a runtime is lost, the host may restore previously saved app state on a best-effort basis. Restoration must be validated; if state is missing, corrupt, incompatible, or cannot be restored safely, launch through a safe fallback rather than repeatedly failing. Do not promise process residency or perfect restoration. Resource budgets and scheduling policies are host-enforced and may vary by app type and device capability. A mini-app failure should be contained where possible so the host and other mini-apps remain usable.

## 13. Dashboard widget lifecycle

The host owns widget refresh scheduling and widget-instance lifecycle. A widget provider cannot keep itself alive, create autonomous polling loops, or assume background execution.

Widget provider work is bounded and associated with the host-verified provider/runtime and widget instance. Refresh requests are coalesced and subject to host scheduling, visibility, battery, background, and resource policies. When the dashboard becomes inactive or the host is backgrounded, refresh may be reduced or suspended. Android process termination may discard in-memory widget provider state; the host retains the last valid persisted snapshot where policy allows.

When a provider app is stopped, disabled, unavailable, or loses a required widget grant, the host prevents further protected calls, invalidates widget handles, and presents an unavailable state or cached snapshot as appropriate. A widget failure must not keep the provider app alive or crash the dashboard. See [DASHBOARD_WIDGETS.md](./DASHBOARD_WIDGETS.md) for refresh, quota, stale-data, and failure contracts.
