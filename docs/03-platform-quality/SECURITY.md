# SharpOS Security Model

**Status:** Initial security model  
**Implementation status:** Planning only; a full threat model and implementation review are still required.

## 1. Security objectives

SharpOS should:
- Protect platform-managed settings and records from accidental mini-app access.
- Enforce app-scoped storage and host capability policy.
- Minimize Android permissions and native bridge exposure.
- Validate untrusted manifests, imported data, URLs, and service arguments.
- Fail safely when a mini-app or service misbehaves.
- Be transparent about the limits of its isolation model.

## 2. Trust model

The Android host application and its native code form the platform trust base. Mini-apps are feature modules hosted by SharpOS. The host validates their metadata and controls access to shared services.

Bundled mini-apps that share a WebView and JavaScript runtime are **not strongly isolated** from one another. JavaScript module boundaries, app IDs, and separate storage namespaces are useful architecture controls, but do not create an OS-level sandbox against malicious code executing with equivalent runtime privileges.

## 3. Threats to consider

The implementation threat model must include:
- Malformed or malicious mini-app manifests.
- Path traversal and entry-point substitution.
- Unauthorized host-service calls.
- Cross-mini-app data access attempts.
- Stale runtime contexts after stop or revocation.
- Malicious or malformed imported data and network responses.
- Unsafe rendering of user-controlled text.
- Vulnerable or over-privileged native plugins.
- Accidental disclosure through logs, crash reports, or bundled secrets.
- Resource exhaustion and repeated lifecycle failures.
- Compromise of the Android device or host application.

## 4. Core controls

1. Deny unknown capabilities by default.
2. Validate manifest schema, IDs, versions, and bundle-relative paths.
3. Bind service calls to a trusted, active runtime context.
4. Enforce capability grants inside each host service.
5. Scope storage to the calling mini-app identity.
6. Invalidate service handles when a runtime stops or a grant is revoked.
7. Validate inputs and use safe rendering practices.
8. Avoid arbitrary downloaded JavaScript in the trusted WebView.
9. Request only justified Android permissions.
10. Review and minimize native plugins and third-party dependencies.
11. Keep secrets out of source control and client-side bundles.
12. Avoid logging private user content or credentials.

## 5. Native and Android boundary

Mini-apps must not access the Capacitor bridge or native Android APIs directly. Native functionality is mediated by host services that enforce SharpOS capabilities and the relevant Android OS permission state.

An Android permission granted to the host does not automatically mean every mini-app may use the corresponding feature.

## 6. Data protection

Local app-scoped storage is not automatically encrypted secret storage. Do not place credentials or cryptographic secrets in ordinary mini-app storage unless a separately designed secure-storage mechanism is implemented and reviewed.

SharpOS can protect data and settings managed by its own host services. It cannot claim to secure the entire Android device, protect a compromised OS, or defeat a user/device with equivalent privileged access.

## 7. Security response

Before release, define a process to:
- Record and triage security reports.
- Assess severity and affected versions.
- Prepare and test fixes.
- Communicate affected versions and mitigations.
- Publish security-relevant release notes.
- Review whether a capability or plugin must be disabled.

A public security contact and disclosure policy have not yet been selected.

## 8. Required reviews

- [ ] Threat model reviewed before sensitive native capabilities.
- [ ] Manifest and path validation tested.
- [ ] Capability enforcement tested at service boundaries.
- [ ] Storage isolation tests pass.
- [ ] Lifecycle revocation and cleanup tested.
- [ ] Native plugins and dependencies reviewed.
- [ ] Logging and secret-handling reviewed.
- [ ] Security claims checked against the real runtime architecture.

---

**Security note:** These are design requirements, not a claim that SharpOS is currently secure, audited, encrypted, or sandboxed.
