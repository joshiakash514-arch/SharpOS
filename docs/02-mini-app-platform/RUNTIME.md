# Mini-App Runtime Contract

**Status:** Proposed specification  
**Version:** 1.0  
**Implementation status (2026-12-21):** An internal mini-app runtime manager and validated built-in registry exist, with unit tests for serialized lifecycle transitions, timeout handling, failed-resume recovery, and cleanup behavior. A production bundle loader, complete execution environment, production bootstrap integration, public mini-app Host API, and Android UI integration remain unimplemented.

## 1. Purpose

The Mini-App Runtime executes mini-app entry points inside the SharpOS host environment and connects them to the documented host API. It is coordinated by the Mini-App Manager and must not be confused with an Android process manager.

## 2. Responsibilities

- Accept only validated, registered mini-app definitions.
- Create a fresh runtime context for each launch.
- Bind the context to the mini-app identity, version, and effective capabilities.
- Load the approved bundled entry point.
- Deliver lifecycle notifications.
- Expose only documented host services.
- Track runtime-owned resources and subscriptions.
- Invalidate the context and release resources when the app stops.
- Report failures to the Mini-App Manager.

## 3. Non-goals

The runtime:
- Does not launch arbitrary Android APKs.
- Is not an Android process manager.
- Does not guarantee independent processes or strong isolation.
- Must not execute arbitrary downloaded JavaScript as trusted code.
- Does not grant capabilities merely because they appear in a manifest.
- Does not promise background execution or process survival.

## 4. Runtime creation

Before loading an entry point, the host must verify registration, manifest compatibility, entry path validity, and capability decisions. The runtime receives an app-scoped context and service handles created by the host.

A runtime context must not expose internal manager objects, raw filesystem paths, unrestricted native bridge access, or another app's private data.

## 5. Host context

The provisional host context is described in [HOST_API.md](./HOST_API.md). It includes app identity, API version, lifecycle hooks, scoped services, and logging.

The exact JavaScript object shape and signatures must be finalized against a working prototype and contract tests. Changes must be reflected in the Host API document.

## 6. Execution and resource ownership

Resources created by a mini-app should be associated with its runtime instance. This includes service subscriptions, timers, event listeners, and UI resources.

The host must be able to revoke service access and tear down the runtime even if mini-app cleanup code fails. A stopped runtime context must not remain usable.

## 7. Failure behavior

- Entry loading or initialization failure prevents the app from reaching Running.
- Partial startup resources must be cleaned up.
- Runtime exceptions must be reported to the manager.
- One mini-app failure should not crash the host shell where the architecture can prevent it.
- Repeated automatic restarts must be bounded.
- Diagnostics must not include secrets or private user content.

## 8. Lifecycle and storage

Follow [LIFECYCLE.md](./LIFECYCLE.md) for state transitions and cleanup. Follow [STORAGE.md](./STORAGE.md) for persistent app data. In-memory runtime state is disposable and must not be treated as durable storage.

## 9. Security boundary

Bundled mini-apps sharing a WebView/JavaScript runtime are not automatically isolated from one another. API scoping and manager checks reduce accidental access and enforce service policy, but do not provide a hardened sandbox against malicious JavaScript executing with equivalent runtime privileges.

A stronger isolation model would require a separately designed and tested execution boundary.

## 10. Acceptance checklist

- [ ] Only registered apps can be launched.
- [ ] Each launch receives a fresh, app-scoped context.
- [ ] Only granted host services are exposed.
- [ ] Runtime context is invalidated on stop.
- [ ] Resources are tracked and cleaned up.
- [ ] Startup/runtime failures are reported without crashing the host.
- [ ] Runtime behavior follows lifecycle, storage, and permission specifications.
- [ ] Security claims match the actual execution boundary.

---

**Runtime note:** This is a contract for future implementation, not evidence that a runtime or sandbox currently exists.

## 11. Confirmed execution-context and resource policy

Each mini-app receives an app-scoped runtime context and a dedicated host-controlled screen. These are lifecycle and interface boundaries; they are not, by themselves, security boundaries between mutually untrusted code.

**v1 trust assumption:** only reviewed, bundled first-party mini-app code executes in the host WebView. v1 does not claim protection against a malicious or compromised bundled mini-app, dependency, or script executing with equivalent JavaScript/DOM privileges. Do not load untrusted remote JavaScript or third-party executable packages into this trusted runtime. Host API authorization protects host services and platform-managed data only to the extent that every access is mediated by those services; it does not make arbitrary code in a shared JavaScript realm safe.

Before implementation, record the chosen WebView/process arrangement, the objects and DOM surfaces visible to each mini-app, the native bridge exposure, and the message/serialization boundary. If the design requires mutually untrusted mini-apps, select and security-test a stronger isolation mechanism before enabling that model; do not treat a separate screen, module, or JavaScript object as a substitute.

The host enforces resource budgets and lifecycle policies based on app type and device capability. Resource limits must cover relevant memory, CPU/time, storage, concurrent work, and background activity where measurable. A resource violation should be handled as an app-scoped failure where possible, with diagnostics and recovery options rather than taking down the host. Android lifecycle and process termination rules take priority over mini-app requests.
## 12. Confirmed runtime enforcement and operation management

The Runtime & Host API questionnaire is complete: **18 decisions across three rounds**, all selected as recommended (C). The host runtime must support the following agreed behavior:

- Create a host-derived identity and scoped service context for every mini-app runtime instance.
- Route service requests through the central Host API gateway and registry; keep service implementations and registry internals private.
- Support both request-response calls and asynchronous operations/events.
- Validate the active caller, current permissions, types, schemas, and request limits before dispatch, with security-critical checks repeated at service boundaries.
- Enforce per-mini-app and per-service quotas. Track concurrent work, bounded event queues, and relevant resource consumption.
- Manage asynchronous work with progress, cancellation, timeouts, terminal outcomes, and lifecycle-aware cleanup.
- Require explicit event subscriptions; validate event filters and remove subscriptions when the runtime stops.
- Use structured errors, safe retry rules, and idempotency protections. Do not retry non-idempotent work automatically.
- Continuously enforce permission state. Revocation must prevent subsequent operations and invalidate affected handles, including handles created before revocation.
- Record privacy-aware diagnostics for security-sensitive operations, permission decisions, failures, and abuse signals.
- Apply rate limits and anomaly detection; temporary restrictions must be host-controlled, bounded, and diagnosable.
- Support versioned service contracts, deprecation notices, and migration guidance.

### 12.1 Host-enforced security boundary

The host—not the mini-app—owns identity, permission decisions, request validation, quota accounting, service routing, and revocation. A caller cannot select another app identity, claim a permission, raise its quota, or bypass the gateway by calling a service implementation directly.

Separate execution contexts are not a complete security boundary. The actual WebView/process arrangement must be threat-modeled and tested; do not claim a hardened sandbox unless the implementation provides and verifies one. Runtime context separation must be paired with host-side authorization, schema validation, resource controls, and continuous permission checks.

### 12.2 Lifecycle behavior for asynchronous work

Every operation and subscription is owned by its originating runtime. On pause, the host applies the documented service-specific policy; on stop, destruction, or revocation, it cancels or terminates work where supported, clears queued events, removes subscriptions, invalidates handles, and releases resources. If an operation cannot be cancelled after dispatch, its completion must not regain access to a stopped runtime or deliver data to a later runtime instance.

Progress and terminal notifications must be bounded and delivered only while the originating context remains authorized. Timeout, cancellation, service failure, and runtime termination must remain distinguishable outcomes.
