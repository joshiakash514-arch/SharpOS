# Permissions & Capability Management

**Status:** Proposed specification  
**Version:** 1.0  
**Implementation status (2026-12-21):** A host-internal capability authority and request/response gateway exist with unit-tested host-derived identity, capability checks/revocation, request/result validation, bounded JSON cloning, payload limits, and per-app/per-service request windows. The gateway is not yet wired into production bootstrap or concrete service implementations. Consent UI, persistent grant storage, Settings controls, Android permission adapters, and end-to-end service-boundary enforcement remain unimplemented.

## 1. Purpose

This document defines how mini-apps request access to SharpOS services and how the host authorizes, enforces, and revokes that access. A manifest declaration is a request; it is never a permission grant by itself.

SharpOS uses a **first-use permission flow**: when a user first invokes a feature that needs a SharpOS capability, the host explains the purpose and requests the relevant grant. Avoid an upfront permission barrage. Users can later inspect and revoke effective SharpOS grants in Settings. Android OS permissions are requested separately when the feature needs them.

## 2. Permission layers

SharpOS distinguishes three layers:

1. **Manifest capability request:** what a mini-app says it needs.
2. **SharpOS capability grant:** what the host policy allows that mini-app to use.
3. **Android OS permission:** what Android allows the SharpOS host application to do.

A feature requiring native access must pass every applicable layer. A SharpOS grant cannot bypass an Android permission or system restriction.

## 3. Capability catalogue

The initial proposed capability identifiers are:

| Capability | Intended access | Initial status |
| --- | --- | --- |
| `storage.local` | Read/write the calling mini-app's own local data | Proposed |
| `notifications.show` | Ask SharpOS to display a user-facing notification | Proposed |
| `theme.read` | Read the active SharpOS theme and observe theme changes | Proposed |
| `navigation.open` | Request navigation to an approved SharpOS destination | Proposed |

Capabilities not in the supported catalogue must be rejected or marked unsupported. New capabilities require documentation, threat analysis, tests, and an explicit versioned addition.

## 4. User consent and authorization flow

V1 mini-apps are bundled first-party features, so there is no user-facing mini-app package installation or installation-time capability consent flow. A manifest declaration remains a request, not a grant.

### When a feature is first used

1. The mini-app calls the relevant host service.
2. SharpOS checks the mini-app's current capability grant.
3. If the feature requires an Android runtime permission, SharpOS explains the purpose and requests it from Android at the appropriate time.
4. The host handles approval, denial, and later OS settings changes.
5. The service call proceeds only when all applicable checks succeed.

The host must enforce authorization at every service boundary. It must not rely only on hiding a button or API property in the UI.

## 5. Denial and unsupported requests

- A denied capability must not be exposed to the mini-app.
- A call without a grant must fail with a stable error such as `CAPABILITY_DENIED`.
- A capability that SharpOS does not implement must not be silently treated as granted.
- The host should explain why a mini-app feature is unavailable without revealing internal security details.
- A mini-app must continue safely when an optional capability is denied.
- The exact behavior for essential versus optional capabilities requires a manifest-schema decision before implementation.

## 6. Revocation

The host must be able to revoke a grant from Settings or the mini-app's permission details. Revocation should:

- Prevent new service calls immediately.
- Invalidate or update affected service handles.
- Notify the running mini-app where practical.
- Stop or degrade the affected feature safely.
- Be recorded in diagnostics without logging sensitive user data.

If a capability is essential for safe operation and is revoked, the manager may need to stop the mini-app.

## 7. Android permissions

Android permissions belong to the SharpOS host APK, not independently to each bundled mini-app. SharpOS must request only permissions justified by an actual feature.

Before requesting an Android runtime permission, the host should explain the user-facing purpose. It must handle denial, permanent denial/settings changes, and OS-version differences. A mini-app must never be told that it has Android-level access merely because its manifest lists a capability.

The exact Android permissions and native plugins will be documented only when a concrete feature requires them.

## 8. User controls and transparency

The future SharpOS manager/settings UI should let users inspect:

- Which capabilities a mini-app requests.
- Which capabilities are currently granted or denied.
- Why a capability is needed, in plain language.
- How to revoke access or disable the mini-app.

Do not display a permission as granted until the host has confirmed the effective grant.

## 9. Security requirements

- Use an allowlist of known capability identifiers.
- Deny by default.
- Apply least privilege.
- Bind grants to a mini-app identity and active runtime context.
- Never trust a mini-app to self-report its grants.
- Validate all arguments passed to host services.
- Avoid broad filesystem, arbitrary intent, or unrestricted native bridge access.
- Keep an audit-friendly diagnostic record of grant changes without recording private payloads.

Capability separation is not equivalent to strong JavaScript sandboxing. Mini-apps sharing one WebView/runtime may still share a broad execution trust boundary.

## 10. Acceptance checklist

- [ ] Unknown capabilities are rejected.
- [ ] Manifest requests do not automatically grant access.
- [ ] V1 does not show an installation-time capability consent screen; each capability is explained and requested at first use.
- [ ] Services enforce grants at call time.
- [ ] Sensitive Android permissions are requested when the feature is first used.
- [ ] Calls from stopped or revoked contexts are denied.
- [ ] Android OS permissions are checked independently.
- [ ] Denial produces clear, stable errors.
- [ ] Revocation blocks subsequent calls.
- [ ] Users can inspect and change effective grants.
- [ ] No feature requests an Android permission without a documented need.

---

**Implementation note:** `src/core/security/capability-authority.js` now provides a host-internal foundation for issuing immutable runtime contexts, binding them to host-supplied app identity, checking the supported capability allowlist, and revoking grants or whole contexts. It is not yet connected to a persistent permission manager, first-use consent UI, runtime manager, or Host API gateway. Android OS permission checks remain separate and unimplemented.

## 11. Confirmed permission timing and user controls

A mini-app requests a capability when the user first invokes a feature that needs it, rather than presenting an upfront permission barrage. Explain the purpose in plain language at that point. Users can later review and revoke effective grants in Settings. Revocation must be enforced at the host-service boundary, including for already-running contexts. Android OS permission state is checked separately; a SharpOS capability grant does not bypass Android consent.
## 12. Confirmed identity, validation, and continuous enforcement

The Runtime & Host API questionnaire is complete: **18 decisions across three rounds**, all selected as recommended (C). The permission model is therefore refined as follows:

- Each mini-app receives a host-derived identity bound to its registered app and active runtime instance. Caller-supplied identity values are never trusted for authorization.
- Grants are scoped to the mini-app and to the specific service/method capability required; broad service access must not be inferred from a related grant.
- The host checks caller identity and current permission state on every protected operation, not only when constructing the API context or displaying a UI control.
- The gateway and each service validate the caller, permission, argument types, schema, and applicable request limits. A valid schema does not imply authorization.
- Permission revocation takes effect at the host-service boundary for already-running contexts. Affected handles and subscriptions are invalidated, and subsequent calls are denied.
- Permission decisions, denials, revocations, and suspicious access attempts may be recorded in privacy-aware audit diagnostics without storing sensitive request payloads.
- Temporary restrictions used for abuse prevention are host-controlled and must not silently become permanent permission changes.

The host must keep the distinction between a SharpOS capability grant and Android OS permission state. Both checks are required whenever a service depends on a protected Android feature.

## 13. Dashboard widget capabilities

Widget permissions are evaluated separately from the parent mini-app's general capability grants. A manifest may declare the capabilities/data sources required by each widget type, but declarations remain requests and do not create grants.

The host must:
- Maintain widget-scoped effective grants associated with the host-verified provider and widget type/instance.
- Explain a protected data source or action when the user first invokes that widget feature.
- Allow users to inspect and revoke widget grants independently in Settings.
- Re-check the current grant at every protected data read/action; revocation blocks subsequent access and invalidates affected handles.
- Keep Android OS permission state separate and request it only through the host when a concrete feature requires it.
- Deny unknown widget capabilities by default.

Host-provided Clock, Date, and Search widgets use host-owned data and do not require mini-app grants. Search remains limited to installed mini-apps. Widget capabilities for sensitive sources such as location, contacts, files, network, or sensors are not implicitly included; each requires a named capability, purpose, data-minimization review, and security tests.

The initial widget capability identifiers and exact consent copy must be finalized before implementation. See [DASHBOARD_WIDGETS.md](./DASHBOARD_WIDGETS.md).
