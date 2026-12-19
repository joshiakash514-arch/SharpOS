# Testing Strategy

**Status:** Active implementation guidance  
**Version:** 1.1  
**Implementation status:** The initial Node.js built-in unit-test runner is configured for pure JavaScript modules. Browser UI, integration, contract, and Android test suites remain unimplemented.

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

Use Node.js's built-in `node:test` runner for deterministic modules that do not require a browser DOM. The initial suite covers host route metadata and safe theme-preference behavior. Add tests for manifest validation, ID/path validation, state transitions, capability matching, and serialization as those modules are implemented.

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

Current unit tests live in `tests/unit/`. Future suites may use:
- `tests/contracts/`
- `tests/integration/`
- `tests/ui/`
- `tests/android/`

The exact browser and Android test frameworks will be selected when those layers are introduced.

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

**Testing note:** Unit tests cover pure configuration and preference helpers, startup coordination, and the Canvas 2D renderer adapter with mocked canvas contexts. They are not evidence that the rendered browser UI, platform contracts, or Android behavior have been verified.


## Sakura startup preview

The browser scaffold includes a Canvas 2D Sakura renderer behind a small adapter contract (`start`, `stop`, and `destroy`). It draws a procedural blossom tree and drifting petals, uses a capped device-pixel ratio and quality-based particle count, and supports reduced-motion and no-Canvas static fallback behavior. The startup coordinator still waits for both the renderer animation and the initialization task before releasing Home content. The current browser initialization task is intentionally a placeholder; this does not validate real host bootstrap, Three.js rendering, native startup, or Android performance. The Three.js primary renderer and automatic quality selection remain future implementation work.
