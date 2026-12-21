# Testing Strategy

**Status:** Proposed specification  
**Version:** 1.0  
**Implementation status (2026-12-21):** Node's built-in test runner is configured and unit tests are present under `tests/unit/`. CI runs the browser/unit-test job and production browser build; a separate job generates a temporary Capacitor Android project and performs a debug-APK smoke build. The complete integration, UI, Android-device, security, load, and recovery test strategy below remains planned unless explicitly identified as implemented.

## 1. Goals

Testing must verify the host platform, mini-app contracts, security boundaries, and Android behavior independently. A mini-app working on its own is not sufficient; it must also work correctly inside SharpOS.

## 2. Browser-first development and Android validation

Use the PC browser as the primary environment for routine development and fast feedback on the HTML, CSS, and JavaScript experience. Browser checks should cover layout, navigation, mini-app UI and logic, themes, Sakura preview/animation behavior, and common interaction/error states. Use responsive/device emulation to inspect narrow mobile viewports and simulated touch interactions.

Browser testing is not proof of Android compatibility. It does not fully reproduce Android WebView behavior, native Capacitor plugins, OS permissions, SAF/provider behavior, process lifecycle, APK packaging, or real-device performance.

Move to Android validation as the core experience becomes ready, then use both the Redmi 8 physical device and Android emulators. The final compatibility pass must include Android 10 and a newer supported Android version, native permissions and plugins, storage providers, lifecycle/process death, low-memory behavior, performance, and debug/release packaging.

## 2.1. Android toolchain and build reproducibility

The current proposed toolchain candidate is recorded in [ANDROID_PLATFORM.md](./ANDROID_PLATFORM.md). Once the project is scaffolded, CI and local development must verify the same pinned versions and clean-checkout build path.

Required build checks:
- Confirm Node.js and package-manager versions; install from the committed lockfile with a clean install.
- Run Capacitor diagnostics and Android sync; review generated changes rather than blindly committing them.
- Verify Gradle wrapper version and the JDK used by the Gradle daemon.
- Build the debug APK from a clean checkout without relying on untracked local files.
- Build the release variant using CI-provided signing secrets; ensure keystores and credentials never enter source control.
- Record build tool versions, build identifier, artifact checksum, and test device/emulator details for each release candidate.
- Verify dependency resolution does not rely on retired repositories or unpinned dynamic versions.
- Re-run the clean build after native plugin or Capacitor upgrades.

A successful build proves packaging only. It does not establish runtime compatibility, permission correctness, or security.

## 3. Test layers

### Unit tests
Test small deterministic functions such as manifest validation, ID/path validation, state transitions, capability matching, and serialization.

### Contract tests
Verify that runtime and mini-app interactions follow [HOST_API.md](../02-mini-app-platform/HOST_API.md), [MINI_APP_MANIFEST.md](../02-mini-app-platform/MINI_APP_MANIFEST.md), and [LIFECYCLE.md](../02-mini-app-platform/LIFECYCLE.md).

### Integration tests
Verify discovery, registration, launch, host-service calls, pause/resume, stop, cleanup, and error recovery across platform modules.

### UI tests
Verify navigation, focus, touch targets, orientation behavior, loading/error/empty states, theme consistency, and accessibility.

### Android device tests
Verify install, launch, background/resume, process death, storage, permissions, and native plugin behavior on real Android devices.

## 4. Critical test scenarios

- Invalid bundled manifest JSON, missing fields, duplicate IDs, unsupported manifest versions, and invalid entry/icon paths.
- Verify v1 registration is limited to bundled built-in mini-apps; local `.sapp` import and installation remain unavailable.
- If a future package importer is introduced, test archive traversal, unsafe entries, package-size limits, and validation before registration.
- Unknown, denied, and revoked capabilities.
- Cross-app storage access attempts.
- Duplicate start requests and invalid lifecycle transitions.
- Startup failure after partial resource creation.
- Cleanup failure and repeated stop requests.
- Stale callbacks from an earlier runtime instance.
- Process termination without orderly shutdown.
- Low storage, unavailable service, and malformed stored data.
- Mini-app UI errors that must not crash the host shell.

## 5. Security testing

Test that:
- Mini-app identity is derived from the host runtime context.
- Services reject calls from inactive or unauthorized contexts.
- A mini-app cannot choose another app's storage namespace.
- User-controlled strings are rendered safely and not interpreted as HTML by default.
- External URLs and imported data are validated.
- No secret values appear in logs or shipped bundles.
- The platform does not claim strong isolation when apps share a WebView/runtime.
- Verify the documented v1 trust assumption: only reviewed bundled first-party code is eligible for registration; untrusted remote scripts and third-party executable packages are rejected/not loadable.
- Inventory the actual WebView/process arrangement, JavaScript realms, DOM visibility, native bridge exposure, and message boundaries; compare the implementation with the documented threat model.
- Verify that app IDs, separate screens, module scopes, and storage namespaces are not represented in tests or product copy as protection against malicious code with equivalent runtime privileges.
- Attempt cross-app access through every exposed host service and verify host-derived identity, authorization at service boundaries, and denial of forged caller/permission claims.
- If a stronger isolation mechanism is later adopted, add adversarial cross-app confidentiality/integrity tests for that exact boundary before enabling third-party code.

Security testing should be performed only against SharpOS and test mini-apps in environments the project owner controls.

## 6. Performance testing

Record baseline measurements for:
- Cold and warm host startup.
- Mini-app discovery and launch.
- Memory usage at idle and during typical use.
- Repeated open/close cycles.
- Long-running sessions and resource cleanup.
- Animation and scrolling responsiveness on lower-resource devices.

Set numeric budgets only after measuring a working prototype on the target device class.

## 7. Test organization

Proposed organization:
- `tests/unit/`
- `tests/contracts/`
- `tests/integration/`
- `tests/ui/`
- `tests/android/`

The current unit-test runner is Node's built-in `node:test`; the repository scripts and CI workflow are the source of truth for the exact commands. Contract, integration, UI, and device-test layers remain to be implemented.

## 8. Definition of done

A feature is not complete until:
1. Its expected behavior and failure cases are documented.
2. Relevant unit and contract tests pass.
3. Integration tests cover its host interactions.
4. Permission and data boundaries are tested where relevant.
5. UI states are checked on the intended viewport/device.
6. No known critical regression is left unresolved.
7. Documentation matches actual implemented behavior.

---

**Testing note:** This document contains both current automated coverage and future test requirements. Passing CI evidence is recorded against a specific commit in the development log; it does not imply that every proposed test layer exists or passes.
## 9. Runtime & Host API contract test coverage

The Runtime & Host API questionnaire is complete: **18 decisions across three rounds**, all selected as recommended (C). Automated coverage must be added as the runtime and services are implemented. At minimum, include:

### Unit and schema tests
- Valid and invalid caller contexts, identity binding, permission resolution, typed payloads, schema validation, and request-boundary checks.
- Per-mini-app and per-service quota accounting, rate limiting, bounded queues, and concurrency limits.
- Structured error mapping, retry classification, and idempotency-key behavior.

### Integration and lifecycle tests
- Gateway/registry routing to modular services without exposing internal service objects.
- Request-response and asynchronous operation flows, including progress, cancellation, timeout, completion, and service failure.
- Explicit event subscriptions, filter validation, queue overflow/backpressure behavior, and subscription cleanup.
- Stop, destroy, and permission revocation while work is pending; verify handles are invalidated and stale callbacks cannot access a later runtime.
- Safe recovery after service failures and resource-limit violations.

### Compatibility tests
- Supported and unsupported API/service versions, additive changes, breaking-version rejection, deprecation behavior, and migration paths.
- Contract fixtures shared by host services, SDKs, examples, and mini-app integrations to detect documentation/implementation drift.

### Security, abuse, and privacy tests
- Attempts to spoof another app identity, forge permission claims, bypass the gateway, or call service internals.
- Permission changes between context creation and method invocation.
- Malformed types/schemas, oversized payloads, excessive request rates, concurrency floods, queue exhaustion, and anomaly-triggered temporary restrictions.
- Audit coverage for sensitive operations, permission decisions, and failures; verify that secrets and private payloads are redacted.
- Verify that separate execution contexts are not treated as proof of a complete sandbox.

### Load and recovery tests
- Sustained and burst request load across multiple mini-apps and services.
- Resource quota enforcement under memory, CPU/time, storage, and concurrent-operation pressure where measurable.
- Recovery after host/service restart, process death, interrupted async work, and partial cleanup.

Passing tests must be demonstrated by an implemented automated suite; this specification does not claim that these tests or runtime controls currently exist.

## 10. Mini-app update and migration tests

Before update/migration behavior is considered implemented, automate coverage for:

- Manifest schema validation, exact source/target matching, duplicate/ambiguous declarations, unsupported versions, missing routines, and downgrade rejection.
- Package validation and compatibility checks before any migration code executes.
- Host-owned data-schema metadata; mini-app code cannot change the committed schema version directly.
- Source snapshot immutability and staging writes restricted to the originating app namespace.
- Rejection of cross-app access, platform-private access, raw filesystem/native bridge access, and undeclared migration entry paths.
- Output validation, malformed records, quota/size limits, bounded execution, cancellation, and timeout behavior.
- User confirmation for destructive, potentially incompatible, or high-impact migrations.
- Snapshot creation and integrity verification before migration; low-storage and snapshot-failure behavior.
- Failures at each transaction phase, including process death during snapshot, migration, verification, activation, and commit.
- Recovery that yields either the previous consistent package/data pair or the fully verified new pair, never a partially migrated live namespace.
- Automatic rollback only before the updated app is accepted as healthy; user-directed recovery after that point must disclose potential loss of post-update changes.
- Retention behavior for the latest three update snapshots, protected snapshots, manual deletion, and unresolved transaction recovery snapshots.
- Separation between host-managed mini-app update snapshots and File Manager user-managed backups.

A passing specification checklist is not evidence that migration code or automated tests already exist.

## 11. Dashboard, widget, and navigation contract tests

Automated coverage must be added before these platform contracts are considered implemented.

### Dashboard persistence and backup
- Validate dashboard schema versions, unique page/instance IDs, provider identity, ordering, grid bounds, widget size constraints, and configuration schemas.
- Verify atomic revision commits and recovery after process death or corrupt/unsupported documents.
- Verify full/selective reset scope; app data, installed apps, permissions, and global themes remain untouched.
- Verify local backup excludes app-private data and secrets; restore previews missing/disabled providers and applies atomically without installing apps or granting capabilities.
- Verify dashboard backups remain separate from mini-app update snapshots and File Manager backups.

### Widget provider and permission boundary
- Reject duplicate widget types, unknown capabilities, malformed declarations, oversized output, invalid view models, and forged provider identities.
- Verify a widget receives only its own configuration and cannot mutate layout or read another widget/app's data.
- Verify widget grants do not inherit parent-app grants; test first-use explanation, revocation, and Android permission checks independently.
- Verify actions are allowlisted, payload-validated, and routed through host navigation/services.

### Scheduling and failure handling
- Test refresh coalescing, concurrency/queue bounds, timeout, resource limits, dashboard-hidden/background behavior, battery saver, and manual refresh.
- Test stale snapshot display, invalid provider output, provider crash, repeated failure, bounded retry, and failure isolation from other widgets/dashboard.
- Verify widget code cannot create autonomous background loops or unrestricted native work.

### Navigation
- Test unknown routes, malformed parameters, unauthorized callers, disabled/unregistered destinations, and launch failures.
- Verify history is host-owned, interrupted transitions recover to a valid surface, and mini-apps cannot mutate the host stack.
- Verify Back dismisses overlays/submodes before leaving a screen and that mini-app Back handling is bounded.
- Test drawer/page-swipe/widget/system-Back gesture arbitration and accessible navigation reveal behavior on API 29 and newer supported Android versions.

These are planned test cases. Internal navigation catalogue/coordinator foundations and unit tests now exist on `core-platform`; production UI/Android navigation integration remains pending. No dashboard/widget implementation or corresponding test suite is claimed.
