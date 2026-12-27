# SharpOS Host-to-Mini-App API

**Status:** Foundation specification — proposed version 1.0  
**Scope:** Communication between bundled mini-apps and the SharpOS host.

This document defines the intended public contract between a mini-app and the SharpOS host. The public mini-app-facing API and production service implementations are not complete. Internal foundations now exist for the host gateway, service registry, capability authority, and runtime-issued caller contexts; these components have unit tests but are not wired into production bootstrap or exposed as a complete public API.

## 1. Purpose

Mini-apps must use documented host APIs for platform services. They must not reach into host internals, access another mini-app's private state, or call native Android APIs directly from feature code.

The host owns service access and decides whether a requested operation is allowed.

## 2. API design principles

1. **Host-controlled:** The host creates and provides the API context.
2. **Capability-based:** A mini-app can use only capabilities granted to it.
3. **Scoped:** Data and operations are scoped to the calling mini-app wherever possible.
4. **Asynchronous:** Operations involving storage, notifications, or platform integrations return promises.
5. **Versioned:** The public API exposes a version so compatibility can be checked.
6. **Small:** Mini-apps receive only the interfaces they need.
7. **No direct internals:** Private host objects and other mini-app state are never exposed.

## 3. Proposed API context

The host will provide a context object to a mini-app during initialization. The following is a conceptual shape, not implemented JavaScript:

```js
{
  app: {
    id: "com.sharpos.notes",
    version: "1.0.0"
  },
  apiVersion: 1,
  storage: { /* available only with storage.local */ },
  notifications: { /* available only with notifications.show */ },
  theme: { /* available only with theme.read */ },
  navigation: { /* available only with navigation.open */ },
  lifecycle: { /* host lifecycle callbacks */ },
  logger: { /* scoped diagnostic methods */ }
}
```

Unavailable or ungranted services must not be exposed as usable APIs. A mini-app must be able to determine which optional services are available without probing host internals.

## 4. Initial service contracts

### 4.1 App identity

Read-only metadata supplied by the host:
- `app.id`
- `app.version`
- `apiVersion`

Mini-apps must not be able to change their registered identity at runtime.

### 4.2 Local storage — `storage.local`

Proposed methods:

| Method | Behavior |
| --- | --- |
| `get(key)` | Read a value from this mini-app's own storage namespace |
| `set(key, value)` | Store a serializable value in this mini-app's namespace |
| `remove(key)` | Remove one key from this mini-app's namespace |
| `clear()` | Clear this mini-app's namespace after an explicit call |

Rules:
- Storage is isolated by mini-app ID.
- One mini-app cannot read or write another mini-app's namespace through this API.
- Values must be serializable and subject to documented size limits.
- Storage errors must be returned as rejected promises or typed results.
- The initial API does not promise encryption or secure-vault behavior.

#### 4.3 First-party File Manager storage access

The File Manager uses a dedicated host-controlled storage-access service for user-selected files and folders. This is a privileged first-party integration, not a general mini-app capability in API v1.

- The host owns Android Storage Access Framework (SAF) picker integration, URI-grant persistence and validation, and native provider operations.
- The File Manager is authorized by trusted host registration as the designated first-party consumer; authorization is checked at the service boundary for every operation.
- The service exposes only scoped, documented file-operation results. It does not expose unrestricted filesystem paths, storage roots, or a direct native bridge.
- SAF grants are not shared with other mini-apps. Third-party mini-app file access remains deferred and requires a separate capability, permission, and security design.

### 4.3 Notifications — `notifications.show`

Proposed method:

`notifications.show({ title, body })`

Rules:
- The host validates and displays the notification.
- Android permission requirements and user settings are respected.
- A mini-app cannot silently grant itself notification permission.
- The host may reject requests when permission is unavailable.

### 4.4 Theme — `theme.read`

Proposed methods:
- `theme.getCurrent()` — read approved theme tokens and current theme identity.
- `theme.subscribe(callback)` — receive updates when the active theme changes.

Rules:
- Theme data is read-only to mini-apps in API v1.
- A mini-app must not mutate the host's global theme object.
- Theme subscriptions must be removable when the mini-app closes.

### 4.5 Navigation — `navigation.open`

Proposed method:

`navigation.open(target)`

The host validates the target and decides whether the requested navigation is allowed. Mini-apps request navigation; they do not control the host's navigation stack directly.

The exact target format and supported navigation destinations will be defined with the navigation architecture.

### 4.6 Logging

A scoped logger may provide:
- `logger.debug(message, metadata?)`
- `logger.info(message, metadata?)`
- `logger.warn(message, metadata?)`
- `logger.error(message, metadata?)`

The host may attach the calling mini-app ID and may filter or limit logs. Sensitive values must not be logged.

## 5. Lifecycle contract

The host controls mini-app lifecycle. The runtime may notify a mini-app through documented callbacks such as:
- `onStart({ api, signal })` — the host supplies an `AbortSignal` and aborts it if startup times out.
- `onPause()`
- `onResume()`
- `onStop()`
- `onDestroy()`

These names are provisional until the lifecycle specification is finalized. Startup hooks must observe the supplied cancellation signal and stop pending work when aborted. The host cannot forcibly terminate arbitrary JavaScript that ignores cancellation; such hooks must not perform late side effects after timeout. Mini-apps must release listeners, timers, subscriptions, and other resources when stopped or destroyed.

## 6. Errors

The API should use predictable error categories, including:
- `CAPABILITY_DENIED`
- `SERVICE_UNAVAILABLE`
- `INVALID_ARGUMENT`
- `NOT_FOUND`
- `QUOTA_EXCEEDED`
- `OPERATION_CANCELLED`
- `INTERNAL_ERROR`

Errors should include a stable code and a safe, human-readable message. They must not expose secrets, filesystem internals, or stack traces to the mini-app UI.

## 7. Capability enforcement

A manifest declaration is only a request. The host must verify that the mini-app was granted the relevant capability before exposing a service or executing an operation.

The host must enforce authorization at the service boundary, not merely hide UI controls. Unknown capabilities are denied by default.

## 8. Compatibility

- API v1 is exposed as `apiVersion: 1`.
- The host must check compatibility before starting a mini-app.
- Breaking changes require a new API major version.
- Additive, backward-compatible methods may be introduced with documented behavior.
- A mini-app requiring an unsupported API version must not start; the host should show a useful compatibility error.

## 9. Security limitations

Mini-apps bundled into one JavaScript runtime are not automatically isolated from malicious code in that same runtime. The API boundary is an architectural contract, not by itself a hardened sandbox.

For v1, the trust model is reviewed, bundled first-party code—not mutually untrusted mini-app publishers. Host-side authorization can prevent a well-behaved or compromised mini-app from using host services beyond its grants only when every operation is mediated and checked by the host. It cannot guarantee confidentiality or integrity against malicious code with equivalent JavaScript/DOM privileges in a shared runtime. In particular, do not describe app-scoped storage namespaces as protection against arbitrary malicious code executing inside the same trust domain.

The host must validate inputs, scope services, derive identity from trusted runtime state, and avoid exposing powerful native bridges directly. Any future third-party or mutually untrusted mini-app model requires a separately designed and tested isolation boundary before distribution is enabled.

## 10. Deferred decisions

The following are intentionally not specified yet:
- Inter-mini-app messaging.
- Network access APIs.
- General-purpose file picker and file-system access for third-party mini-apps (the dedicated first-party File Manager service is specified in §4.3).
- Background tasks.
- Native plugin access beyond host-approved services.
- Deep links and external intents.
- Service quotas and detailed storage limits.

Each requires a separate design and security review.

## 11. Current implementation status

The public mini-app-facing Host API is not yet complete or wired into production bootstrap. Internal gateway foundations now exist and are covered by unit tests. The gateway routes versioned service methods through the host service registry, derives caller identity from a host-issued runtime context, checks the required capability, validates request arguments, clones only bounded JSON-compatible data properties without invoking accessors, enforces request payload limits and per-app/per-service request windows, validates service results, freezes safe response clones, and enforces response payload limits. Registered methods must provide host-owned `validateArgs` and `validateResult` functions. Invalid service output rejects with `INVALID_SERVICE_RESPONSE`; oversized output rejects with `RESPONSE_TOO_LARGE`.

The service registry and capability authority are internal host components, not public mini-app APIs. The gateway is not yet wired into production bootstrap or exposed as a complete public facade. Concrete production storage, notification, theme, and logging services are not implemented. Persistent grant/consent storage, service-level defense-in-depth, richer quota dimensions, auditing, anomaly detection, async operation handles, progress/cancellation/timeouts, and lifecycle-bound event subscriptions remain pending.

Other internal foundations include a mini-app runtime manager, validated built-in registry, host readiness/cleanup coordinator, branded UI adapter, navigation service bridge, fixed route catalogue, and serialized navigation coordinator. These are not yet composed into a production host startup path or end-to-end UI experience. The UI adapter currently exposes narrow navigation and optional preferences facades; it does not itself create or authorize platform services.

CI for commit `ff55b83a1320ede0206f29b3bbdb5d6802309c5d` passed both configured jobs: browser tests/build and a temporary Capacitor Android debug-APK smoke build. The Android job uses an Android 17 prerelease SDK environment and a temporary generated project; it does not validate Android 10 compatibility or a committed native project. No physical-device validation is claimed.

## 12. Confirmed API evolution and diagnostics requirements

The Host API is a versioned contract. The host checks the mini-app's required API version and compatibility before launch. Breaking changes require a new major API version. Deprecations must be documented with a migration path and reasonable transition policy; do not silently remove a supported contract. Mini-app dependencies must be declared and versioned in metadata and checked by the host before registration/launch; the host must not perform arbitrary dependency downloads or execute remote scripts.

Logging and diagnostics are app-scoped. The host may collect bounded logs and crash/error reports for troubleshooting, subject to privacy controls, retention policy, and sensitive-data filtering. Credentials, tokens, private file contents, and other sensitive payloads must not be recorded. Diagnostic access and export must follow user-facing privacy controls.
## 13. Confirmed Runtime & Host API decisions — Round 1–3

The Runtime & Host API questionnaire is complete: **18 decisions across three rounds**, with every decision set to the recommended option (C). This section is the consolidated decision record and is authoritative when refining the proposed contracts below. These are design decisions, not evidence of implementation.

| Area | Confirmed direction |
| --- | --- |
| API architecture | Modular services behind a central gateway and service registry. |
| Communication | Support request-response calls and asynchronous events. |
| Identity and access | Give each mini-app a host-derived identity, scoped capabilities, and fine-grained permissions. |
| Validation | Validate caller identity, permissions, argument types, schemas, and request limits. |
| Data exchange | Use typed, schema-validated JSON and explicitly approved binary formats. |
| Resource controls | Apply quotas per mini-app and per service. |
| Async operations | Define progress reporting, cancellation, timeouts, and lifecycle-aware operation handling. |
| Events | Require explicit subscriptions, support filtering, and deliver through controlled queues. |
| Reliability | Use structured errors, safe retry rules, and idempotency for operations where retries are permitted. |
| Security | Enforce policy in the host, maintain resource isolation, and re-check permissions continuously. |
| Auditing | Keep privacy-aware records for sensitive operations, permission decisions, and failures. |
| Abuse prevention | Apply rate limits, anomaly detection, and temporary restrictions when needed. |
| Compatibility | Version contracts and provide deprecation and migration guidance. |
| Developer tools | Provide documentation, SDKs, examples, test utilities, and runtime debugging support. |
| Testing | Plan automated unit, integration, compatibility, security, load, and recovery tests. |

### 13.1 Gateway, registry, and service modules

The host exposes one controlled API gateway to each mini-app. The gateway resolves requests through a host-owned registry of modular services. Mini-apps must not access the registry or service implementations directly. The registry is an internal routing and policy mechanism, not a capability-grant mechanism: every resolved operation still requires host-side authorization and validation.

Each service must publish a versioned contract describing its methods, input/output schemas, required capabilities, request limits, error codes, async behavior, and lifecycle rules. Only services and methods supported by the running host version may be resolved.

### 13.2 Request and event contracts

Request-response operations return a documented typed result or a structured error. Long-running operations use an operation handle with documented progress events, cancellation behavior, timeout policy, and terminal outcome. Handles are bound to the caller's active runtime and become unusable when that runtime stops or loses the required grant.

Events are delivered only to explicitly registered subscriptions. Subscriptions declare the event types and supported filters; the host validates them, applies bounded queue and delivery policies, and removes subscriptions during teardown. Event payloads use the same typed schema and permission checks as request-response data.

### 13.3 Validation, quotas, and reliability

Before dispatch, the host validates the active caller identity, current capability grants, method availability, argument types and schema, payload bounds, and per-caller/per-service request limits. Services must repeat security-critical checks at their own boundary; validation at the gateway does not replace service-level enforcement.

Quotas are tracked per mini-app and per service. Limits may cover request rate, concurrent operations, queue depth, payload size, storage, and execution/resource consumption as applicable. Exact numeric limits are implementation decisions to be measured and documented; they must not be invented in this specification.

Errors use stable machine-readable codes and safe messages. Retry guidance must distinguish transient failures from permanent failures. Retried operations must be idempotent or use an explicit idempotency key; the host must not automatically retry non-idempotent actions. Cancellation and timeout outcomes must be explicit and must not imply that an external side effect was rolled back unless that is guaranteed.

### 13.4 Observability and developer experience

The host provides bounded, privacy-aware diagnostics for sensitive operations, permission decisions, validation failures, service failures, quota enforcement, and suspicious request patterns. Logs must identify the relevant app/service/operation without recording credentials, tokens, private file contents, or unnecessary payload data. Retention and user-facing diagnostic controls must be documented before collection is enabled.

Developer-facing documentation, SDKs, examples, contract fixtures, test utilities, and runtime debugging tools should be derived from the same versioned contracts to reduce drift. Debugging tools must not bypass production authorization checks.

### 13.5 Compatibility and deprecation

Every public service contract is versioned. The host checks compatibility before launch and at service resolution where relevant. Breaking changes require a new major contract version. Deprecations must include notice, a supported transition period where practical, and migration guidance. Unsupported contracts fail clearly rather than being silently mapped to different behavior.

### 13.6 Implementation boundary

All security-critical enforcement belongs to the host. A mini-app's identity, permission set, quotas, and service access must be derived from trusted host state, never accepted from caller-supplied fields. Separate execution contexts are useful but do not, by themselves, form a complete security boundary. Runtime isolation must be assessed against the actual WebView/process model and must not be described as a hardened sandbox without evidence.

## 14. Dashboard Widget API

Dashboard widgets use the restricted host contract in [DASHBOARD_WIDGETS.md](./DASHBOARD_WIDGETS.md). The host owns dashboard layout and persistence. A widget provider may read its own validated instance configuration, publish a schema-validated JSON snapshot, request a coalesced refresh, invoke a declared action, or ask to open its owning mini-app.

Widget API access is scoped to the active widget instance and provider identity. Widgets do not receive a general dashboard mutation API, arbitrary HTML/JavaScript rendering, arbitrary URLs, native handles, or autonomous background scheduling. A widget does not automatically inherit its parent mini-app's capabilities; widget grants are evaluated independently at every protected operation.

## 15. Navigation route contract

The `navigation.open` service accepts only host-registered route IDs and validated parameters. The host owns route availability, history, mini-app launch, and Android Back behavior. Mini-apps cannot mutate navigation history or request arbitrary URLs/native intents through this service. See [NAVIGATION.md](./NAVIGATION.md) for the route, history, gesture-arbitration, and Back contract.


### 15.1 Host gateway response validation

Every registered gateway method must provide a host-owned `validateResult` function. After the handler resolves, the gateway accepts only bounded JSON-compatible data properties, clones and freezes the result, enforces the method's `maxResponseBytes` limit (which cannot exceed the gateway payload limit), and then applies the result validator. Accessors, symbols, sparse arrays, custom array properties, cycles, unsupported object prototypes, and non-finite numbers are rejected without invoking getters. A failed result contract rejects with `INVALID_SERVICE_RESPONSE`; an oversized serialized result rejects with `RESPONSE_TOO_LARGE`. This protects the mini-app-facing boundary from malformed host service output; service modules must still validate their own security-critical state and side effects.
