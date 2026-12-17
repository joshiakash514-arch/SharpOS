# SharpOS Host-to-Mini-App API

**Status:** Foundation specification — proposed version 1.0  
**Scope:** Communication between bundled mini-apps and the SharpOS host.

This document defines the intended public contract between a mini-app and the SharpOS host. It is a design specification only. No host API, runtime bridge, or service implementation exists yet.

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
- `onStart(context)`
- `onPause()`
- `onResume()`
- `onStop()`
- `onDestroy()`

These names are provisional until the lifecycle specification is finalized. Mini-apps must release listeners, timers, subscriptions, and other resources when stopped or destroyed.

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

The host must keep mini-app code trusted and bundled for the initial release, validate inputs, scope services, and avoid exposing powerful native bridges directly.

## 10. Deferred decisions

The following are intentionally not specified yet:
- Inter-mini-app messaging.
- Network access APIs.
- File picker and broad file-system access.
- Background tasks.
- Native plugin access beyond host-approved services.
- Deep links and external intents.
- Service quotas and detailed storage limits.

Each requires a separate design and security review.

## 11. Current implementation status

Specification only. The host API context, storage service, notification service, theme service, navigation service, logger, and capability enforcement are not implemented yet.

## 12. Confirmed API evolution and diagnostics requirements

The Host API is a versioned contract. The host checks the mini-app's required API version and compatibility before launch. Breaking changes require a new major API version. Deprecations must be documented with a migration path and reasonable transition policy; do not silently remove a supported contract. Mini-app dependencies must be declared and versioned in metadata and checked by the host before registration/launch; the host must not perform arbitrary dependency downloads or execute remote scripts.

Logging and diagnostics are app-scoped. The host may collect bounded logs and crash/error reports for troubleshooting, subject to privacy controls, retention policy, and sensitive-data filtering. Credentials, tokens, private file contents, and other sensitive payloads must not be recorded. Diagnostic access and export must follow user-facing privacy controls.
