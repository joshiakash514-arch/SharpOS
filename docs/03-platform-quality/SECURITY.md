# SharpOS Security Model

**Status:** Initial security model  
**Implementation status:** Partial internal security foundations are implemented and unit-tested on `core-platform`, including host-issued runtime identity, capability checks/revocation, gateway validation, bounded JSON cloning, payload limits, and per-app/per-service request windows. A full threat model and implementation review are still required; production integration, persistent grants, concrete service enforcement, adversarial integration testing, and review of the actual WebView/process boundary remain pending.

## Imported theme files

Theme files imported through Theme Studio are untrusted input. Validate the file format, schema/version, supported properties, asset types, file sizes, dimensions, and resource limits before accepting them. Reject malformed, oversized, unsupported, or suspicious content. Do not execute scripts or active content from a theme, and do not allow themes to request permissions, capabilities, or access to app data. Show a preview and require explicit user confirmation before applying an imported theme. Keep import/export scoped to theme configuration and approved assets; never include credentials, tokens, biometric material, or private app data.

## Sakura customization and custom startup content

Sakura configuration is declarative host-owned data. Validate configuration values against supported ranges and renderer capabilities; enforce limits on particle counts, animation duration, effect intensity, memory, and processing cost. Previewing or saving a configuration must not interrupt or bypass the host-controlled startup coordinator.

Any future imported custom startup animation is untrusted content. Accept only a constrained, documented declarative asset format; do not execute uploaded JavaScript, native code, plugins, or active content in the trusted WebView. Validate package structure, asset types, sizes, dimensions, animation complexity, compatibility, and resource requirements. Reject unsupported or unsafe assets, and fall back to built-in Sakura on validation or rendering failure. Custom content cannot navigate to Home, bypass initialization, or hold startup indefinitely.

#### 1. Security objectives

SharpOS should:
- Protect platform-managed settings and records from accidental mini-app access.
- Enforce app-scoped storage and host capability policy.
- Minimize Android permissions and native bridge exposure.
- Validate untrusted manifests, imported data, URLs, and service arguments.
- Fail safely when a mini-app or service misbehaves.
- Be transparent about the limits of its isolation model.

## 2. Trust model

The Android host application and its native code form the platform trust base. Mini-apps are feature modules hosted by SharpOS. The host validates their metadata and controls access to shared services.

Bundled mini-apps that share a WebView and JavaScript runtime are **not strongly isolated** from one another. JavaScript module boundaries, app IDs, dedicated screens, and separate storage namespaces are useful architecture controls, but do not create an OS-level sandbox against malicious code executing with equivalent runtime privileges.

**v1 trust assumption:** only reviewed, bundled first-party mini-app code and its reviewed dependencies execute in the trusted host runtime. This is a supply-chain/trust assumption, not a sandbox guarantee. A malicious or compromised mini-app with equivalent JavaScript/DOM privileges may interfere with other code in the same trust domain even if host services enforce app-scoped permissions. SharpOS must not claim protection from that threat in v1. Third-party or mutually untrusted executable mini-apps remain disabled until a stronger isolation design is selected, implemented, and independently tested.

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

## 7. File Manager security requirements

Treat files, archives, metadata, document-provider responses, and transfer payloads as untrusted input.

- Validate archive paths after normalization; reject absolute paths, traversal sequences, unsafe links, and entries that escape the selected destination.
- Enforce limits for archive entry count, expanded size, nesting, compression ratio, processing time, and memory.
- Preview files as data; never execute scripts, macros, or embedded active content in the trusted host WebView.
- Validate destination names and ask before overwriting. Batch operations must show scope and report partial failures.
- Duplicate cleanup must be suggestion-only; no automatic deletion.
- Recycle Bin restoration guarantees depend on whether content is stored in SharpOS-managed trash or supported by the external document provider.
- Protected-folder claims require reviewed encryption, key management, and recovery behavior. Biometric prompts should use Android-supported authentication APIs and must not treat biometrics alone as an encryption key.
- File Manager backups must be encrypted by default. Keep backup encryption keys in Android Keystore or an equivalent secure host/platform facility, never beside backup data or in ordinary app preferences. Define recovery only through previously configured recovery methods; do not claim lost credentials can be bypassed.
- Verify backup integrity before marking a backup successful and perform periodic checks when practical. Mark failed backups corrupted and exclude them from normal restore choices. Preserve the last known-good backup until its replacement is verified; stop low-storage operations safely and report incomplete/partial outcomes.
- Keep File Manager user-managed backups separate from host-managed mini-app update snapshots and their independent retention policy.
- Protected File Manager backups may have a user-configured expiry. At expiry, notify the user and require an explicit choice to extend protection, remove protection while retaining the backup as an ordinary backup, or delete it. Never silently delete an expired protected backup or silently downgrade its protection.
- Local-network transfer must be opt-in, authenticated or paired, encrypted in transit, limited to the selected transfer session, and shut down after completion/timeout. Do not expose a permanent unauthenticated file server.


## 8. Security response

Before release, define a process to:
- Record and triage security reports.
- Assess severity and affected versions.
- Prepare and test fixes.
- Communicate affected versions and mitigations.
- Publish security-relevant release notes.
- Review whether a capability or plugin must be disabled.

A public security contact and disclosure policy have not yet been selected.

## 9. Required reviews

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

## 10. Mini-app execution, diagnostics, and update safeguards

Separate mini-app execution contexts and app-scoped storage reduce accidental cross-app access but do not automatically create a hardened sandbox. The actual WebView/process boundary must be threat-modeled and tested. Host API calls must be permission-checked and validated at the service boundary, and stopped/revoked contexts must lose access.

Host-enforced resource budgets should limit resource exhaustion and isolate failures where possible. App-scoped logs and crash reports must apply privacy controls, bounded retention, and sensitive-data filtering; never collect credentials, tokens, private file contents, or unnecessary personal payloads. Updates must validate the incoming package, show the version change, obtain confirmation, and back up app data before replacement. Declared dependencies must be versioned and validated; arbitrary remote code/dependency execution is prohibited.
## 11. Confirmed Runtime & Host API security controls

The Runtime & Host API questionnaire is complete: **18 decisions across three rounds**, all selected as recommended (C). The host must enforce the following controls independently of mini-app cooperation:

1. **Trusted identity:** Derive the calling mini-app identity and active runtime from host-owned state. Never authorize from caller-supplied identity or permission claims.
2. **Gateway and service enforcement:** Route calls through the host gateway/registry and enforce permissions again at each service boundary. Do not expose direct service internals or unrestricted native bridges.
3. **Complete validation:** Check caller, current permissions, method, types, schemas, payload bounds, and request limits before processing.
4. **Continuous authorization:** Re-check grants for protected operations and invalidate handles/subscriptions after revocation or runtime termination.
5. **Resource isolation:** Enforce quotas per mini-app and per service, including applicable request rates, concurrency, queue depth, payload size, and resource consumption.
6. **Async/event controls:** Require explicit subscriptions, validate filters, bound queues, and tie operations and subscriptions to the originating runtime lifecycle.
7. **Reliability controls:** Use structured errors, safe retry policies, and idempotency protections. Do not blindly retry operations that may have side effects.
8. **Abuse prevention:** Apply rate limits and anomaly detection. Temporary restrictions must be scoped, time-bounded, and logged without collecting unnecessary personal data.
9. **Privacy-aware auditing:** Record security-sensitive operations, permission decisions, and failures with data minimization, bounded retention, and sensitive-field redaction.
10. **Compatibility governance:** Version contracts and document deprecations, supported transitions, and migration guidance.

### 11.1 Isolation is not authorization

Separate execution contexts alone do not establish a complete security boundary. They do not replace host-enforced caller validation, permission checks, schema validation, resource quotas, or continuous revocation enforcement. The project must document and test the actual WebView/process isolation model and must not claim a hardened sandbox unless that property is demonstrated by the implementation and security review.

## 12. Implemented security foundations — 2026-12-21

The current `core-platform` branch includes unit-tested internal foundations for:
- Host-issued runtime contexts with identity derived from private host state.
- Capability grant checks, revocation, and inactive-context rejection.
- Gateway dispatch through a host-owned service registry with capability checks before handler execution.
- Request and service-response validation using host-provided validators.
- Bounded JSON cloning that rejects accessors without invoking getters, symbol keys, sparse arrays, custom array properties, cycles, unsupported prototypes, and non-finite numbers.
- Request/response payload limits and per-app/per-service request-window limits.
- Runtime lifecycle cleanup and stale-context invalidation tests.

These are defense-in-depth building blocks, not a completed security architecture. The gateway is not yet part of the production bootstrap or public mini-app API; concrete services, persistent grant handling, async/event lifecycle controls, comprehensive service-boundary enforcement, adversarial integration tests, and review of the actual WebView/process isolation model remain outstanding. CI passing does not establish a hardened sandbox or a security audit.
