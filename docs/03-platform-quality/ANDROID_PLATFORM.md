# Android Platform & Compatibility

**Status:** Planning decisions finalized; technical validation pending  
**Version:** 1.0  
**Implementation status:** No Android project or APK has been built yet.

## 1. Target

SharpOS is an Android-first installable application. Its initial delivery target is Android only. It is not a launcher, replacement OS, or conventional website.

The intended stack is HTML, CSS, Vanilla JavaScript ES modules, Vite, Capacitor, and a native Android project built with Gradle and the Android SDK.

## 2. Runtime architecture

The Android package hosts the SharpOS web application inside the Capacitor Android environment. The host owns the WebView, app lifecycle, navigation, and native plugin bridge.

Mini-apps are features executed inside the SharpOS host environment. They are not automatically independent APKs, Android processes, or security sandboxes.

## 3. Compatibility policy

**Android 10 is the approved initial compatibility target.** The exact minimum SDK/API level and supported-device policy must still be validated against the selected Capacitor version, required plugins, native toolchain, and actual device tests. Android 10 is the target baseline, not a guarantee that every Android 10 device will be supported.


Before implementation is considered stable, record:
- Capacitor major/minor version.
- Android Gradle Plugin and Gradle versions.
- JDK version.
- compileSdk and targetSdk.
- minSdk and the reason for choosing it, confirming whether Android 10 is supported by the complete selected stack.
- Tested Android versions and device classes.
- Known plugin and WebView limitations.

Use a supported, mutually compatible toolchain rather than independently choosing the newest version of each component.

## 3.1. Compatibility planning decisions — Round 1

- **Baseline:** Android 10 (API 29) and newer is the intended compatibility baseline.
- **Dependency policy:** Preserve Android 10 as the target. If a required Capacitor version, plugin, or native toolchain dependency makes Android 10 impractical, document the specific conflict and ask for approval before raising the minimum Android version.
- **Initial testing strategy:** Use both physical-device testing on the Redmi 8 and Android emulator testing.
- **Status:** These are planning decisions, not verified compatibility claims. The exact `minSdk` remains unselected until the complete dependency/toolchain set is evaluated and tested.

## 3.2. Compatibility planning decisions — Round 2

- **Toolchain selection:** Choose mutually compatible stable versions for Capacitor, Android Gradle Plugin, Gradle, JDK, and Android SDK components; pin the selected versions rather than independently choosing each component's newest release.
- **SDK policy:** Use the latest stable SDK level supported by the selected Capacitor/native toolchain. Choose and document `compileSdk`, `targetSdk`, and `minSdk` independently according to their purposes and compatibility requirements.
- **Initial test matrix:** Include the Redmi 8 as a physical-device test target, an Android 10 emulator, and an emulator running a newer supported Android version.
- **Status:** These are planning decisions. Tool versions and SDK levels are not selected or validated yet.

## 3.3. Compatibility planning decisions — Round 3

- **Unsupported or partially supported devices:** Show a clear compatibility warning. Block installation only when essential functionality cannot operate safely; do not treat every device below the intended baseline as an automatic hard block.
- **Performance adaptation:** Adapt visual effects and resource usage to device capability, using safe renderer fallbacks and graceful degradation. Performance adaptation must not compromise essential functionality or data integrity.
- **Release acceptance:** Require the full compatibility checklist before declaring Android compatibility ready, including installation, startup, lifecycle, runtime permissions, low-memory/process-termination behavior, native plugin review, and reproducible debug/release packaging.
- **Category status:** Planning decisions are finalized. Actual compatibility remains unverified until the selected toolchain, SDK levels, plugins, and device test matrix are implemented and tested.

## 4. Device constraints

The first test pass should include a lower-resource Android device. Measure:
- Cold start time.
- Memory use during host startup.
- Mini-app launch and close time.
- UI responsiveness and animation frame stability.
- Storage behavior under low free space.
- Behavior when Android backgrounds or kills the host.
- Network-independent behavior for core shell functions.

The Sakura startup experience must support automatic renderer fallback from the full Three.js scene to lightweight 2D animation or a static illustration with subtle petals. Test all modes on lower-resource Android hardware.

Avoid heavy startup effects, unnecessary dependencies, and loading every mini-app eagerly. Lazy loading and resource cleanup should be considered where they improve measured performance.

## 5. Native integration

Native device functionality must be accessed through reviewed Capacitor plugins or narrowly scoped native Android adapters.

Rules:
- No mini-app receives direct unrestricted access to the Capacitor bridge.
- Host services validate capability grants before invoking native functionality.
- Request Android runtime permissions only when a user invokes a feature that needs them, where appropriate.
- Handle permission denial and unavailable plugins gracefully.
- Keep native secrets and privileged credentials out of the JavaScript bundle.
- Review plugin maintenance, permissions, dependencies, and data handling before adoption.

## 6. File and document access

The File Manager must use Android's system document/folder picker and scoped URI permissions through a reviewed host adapter. Do not request broad storage access by default or expose unrestricted filesystem paths to mini-app code. Persist only grants Android allows and handle revocation/provider limitations.

Sharing should use Android-supported sharing mechanisms. Nearby and local-network transfers require explicit user initiation, clear peer/destination confirmation, and reviewed network behavior. Any local-network listener must be opt-in, bounded, and stopped when no longer needed. Device, Android-version, and document-provider differences must be tested.

### File Manager storage-access decisions

- Use SAF document/folder pickers and scoped URI grants for user-selected locations. Request access just in time, explain denials, and offer a user-controlled retry.
- Support SharpOS app-private storage and explicitly selected user locations; do not request broad storage access by default or expose unrestricted paths to mini-apps.
- The File Manager may fully manage SharpOS-managed private files. V1 removable-storage support is read-only browsing and copying where the Android provider permits it.
- Detect grant revocation/provider failures, invalidate stale handles, and guide users to reselect the location.
- Apply user-configurable quotas only to SharpOS-managed private storage. External/provider storage capacity and capabilities remain provider-controlled.
- Confirm destructive actions. Offer recoverable SharpOS-managed trash where feasible; external-provider recovery is capability-dependent and must not be promised universally.
- On name conflicts, offer overwrite, keep both, skip, and comparison where supported; never silently overwrite.
- Use structured errors, preserve unaffected data, report partial batch results, and offer retry/recovery only when safe.
- Minimize access and diagnostics: expose granted locations and sensitive-operation history without logging file contents or unnecessary routine browsing activity.


### File Manager backup and retention decisions

- Estimate backup space requirements before starting; warn and let the user decide if space is insufficient. If storage runs out mid-operation, pause safely where possible or stop cleanly and mark the backup incomplete.
- Preserve the previous successful backup until a replacement completes and passes integrity verification. Exclude incomplete backups from normal restore choices and clean up only safe temporary files while retaining necessary recovery metadata.
- Do not silently delete backups to free space. Recommend eligible older backups for user-approved cleanup.
- Retain five successful versions by default. Support manual protection, keep protected backups outside the normal retention limit, and rotate the oldest unprotected version when the limit is reached.
- Support configurable expiry for protected backups and configurable notifications about automatic cleanup. At expiry, notify the user and ask whether to extend protection, remove protection while retaining the backup as an ordinary backup, or delete it; never silently delete it or silently remove its protection. Maintain creation date, size, status, verification result, and a contents summary.
- Permit restore from any valid retained version. Encrypt backups by default and keep keys in Android Keystore or an equivalent secure host facility. Lost credentials are recoverable only through a previously configured recovery method.
- Run periodic integrity checks when practical. Mark failed backups corrupted and exclude them from normal restore choices.
- Show a restore preview with affected files, destination, and conflicts. On restore failure or low storage, stop safely, report partial results, preserve unaffected data, and provide recovery guidance.
- Offer user-initiated test restores to a separate location.



## 7. Application lifecycle

Android may pause, recreate, or terminate the host process. SharpOS must not assume that a mini-app receives every lifecycle callback or that in-memory state survives process death.

Use the lifecycle contract in [LIFECYCLE.md](../02-mini-app-platform/LIFECYCLE.md). Persist important user data through host storage before shutdown can occur.

## 8. Packaging and signing

The eventual release process must document:
- Debug vs release build configuration.
- Application ID/package name.
- Version name and version code.
- Signing key ownership and secure backup.
- Build artifact verification.
- Installation and upgrade testing.
- Release artifact storage and checksum.

Signing keys, passwords, and API credentials must never be committed to the repository.

## 9. Compatibility acceptance checklist

- [ ] Toolchain versions are pinned and documented.
- [ ] Android 10 compatibility is validated against the selected toolchain and plugins.
- [ ] compileSdk, targetSdk, and minSdk are recorded with rationale.
- [ ] Android 10 test-device compatibility is checked, with the Redmi 8 and Android 10 emulator included in the initial matrix.
- [ ] A newer Android emulator is included in the initial test matrix.
- [ ] Unsupported-device messaging and safe installation-blocking criteria are tested.
- [ ] Adaptive performance behavior and renderer fallbacks are tested on lower-resource devices.
- [ ] Host install, launch, background, resume, and uninstall are tested.
- [ ] Runtime permission denial is tested.
- [ ] Low-memory and process-termination behavior is tested.
- [ ] Native plugins are reviewed before use.
- [ ] Debug and release packaging are reproducible.

---

**Decision note:** Android 10 is the initial test-device baseline only. The formal minimum supported Android version remains open until the native toolchain and device tests are known.
