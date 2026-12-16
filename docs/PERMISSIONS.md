# Permissions & Capability Management

**Status:** Proposed specification  
**Version:** 1.0  
**Implementation status:** Documentation only.

## 1. Purpose

This document defines how mini-apps request access to SharpOS services and how the host authorizes, enforces, and revokes that access. A manifest declaration is a request; it is never a permission grant by itself.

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

## 4. Authorization flow

When a mini-app is installed, discovered, or launched, the host should:

1. Parse and validate the manifest.
2. Compare requested capabilities with the supported catalogue.
3. Determine which capabilities are allowed by platform policy and user choices.
4. Check relevant Android permissions when a service requires them.
5. Create a runtime context containing only the approved service interfaces.
6. Enforce authorization again at each service boundary.

The host must not rely only on hiding a button or API property in the UI. Service implementations must verify the caller's active runtime identity and granted capability.

## 5. Denial and unsupported requests

- A denied capability must not be exposed to the mini-app.
- A call without a grant must fail with a stable error such as `CAPABILITY_DENIED`.
- A capability that SharpOS does not implement must not be silently treated as granted.
- The host should explain why a mini-app feature is unavailable without revealing internal security details.
- A mini-app must continue safely when an optional capability is denied.

Whether a missing capability blocks launch or disables only the affected feature depends on whether the manifest marks it as essential. The manifest schema must add that distinction before this behavior is implemented; the current manifest format does not yet define optional/required capability metadata.

## 6. Revocation

The host must be able to revoke a grant. Revocation should:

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
- [ ] Services enforce grants at call time.
- [ ] Calls from stopped or revoked contexts are denied.
- [ ] Android OS permissions are checked independently.
- [ ] Denial produces clear, stable errors.
- [ ] Revocation blocks subsequent calls.
- [ ] Users can inspect and change effective grants.
- [ ] No feature requests an Android permission without a documented need.

---

**Specification note:** This is a proposed contract. No permission manager, consent screen, or native permission integration is implemented yet.
