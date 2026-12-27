# Android Platform & Compatibility

**Status:** Planning decisions finalized; technical validation pending  
**Version:** 1.0  
**Implementation status:** A temporary Capacitor Android project and debug APK have successfully built in CI using the Android 17 Beta SDK. The generated native project is not yet committed, and physical-device compatibility remains untested.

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
- **Status:** These are planning decisions, not verified compatibility claims. The proposed `minSdk` is API 29; it remains provisional until every native dependency and target device is validated.

## 3.2. Compatibility planning decisions — Round 2

- **Toolchain selection:** Choose mutually compatible stable versions for Capacitor, Android Gradle Plugin, Gradle, JDK, and Android SDK components; pin the selected versions rather than independently choosing each component's newest release.
- **SDK policy:** Use the latest stable SDK level supported by the selected Capacitor/native toolchain. Choose and document `compileSdk`, `targetSdk`, and `minSdk` independently according to their purposes and compatibility requirements.
- **Initial test matrix:** Include the Redmi 8 as a physical-device test target, an Android 10 emulator, and an emulator running a newer supported Android version.
- **Status:** Capacitor and Vite package versions are now pinned; native Gradle/SDK values and Android compatibility remain unvalidated.

## 3.3. Compatibility planning decisions — Round 3

- **Unsupported or partially supported devices:** Show a clear compatibility warning. Block installation only when essential functionality cannot operate safely; do not treat every device below the intended baseline as an automatic hard block.
- **Performance adaptation:** Adapt visual effects and resource usage to device capability, using safe renderer fallbacks and graceful degradation. Performance adaptation must not compromise essential functionality or data integrity.
- **Release acceptance:** Require the full compatibility checklist before declaring Android compatibility ready, including installation, startup, lifecycle, runtime permissions, low-memory/process-termination behavior, native plugin review, and reproducible debug/release packaging.
- **Category status:** Planning decisions are finalized. Actual compatibility remains unverified until the selected toolchain, SDK levels, plugins, and device test matrix are implemented and tested.

## 3.4. Provisional toolchain candidate (reviewed 2026-12-19)

The repository now has an initial Vite/JavaScript scaffold and Capacitor configuration. Exact web package versions and a lockfile are committed, and CI has now generated a temporary native Android project and successfully built a debug APK using this candidate. The native project/Gradle wrapper are not yet committed, and this is not a release-validated Android toolchain:

| Component | Candidate | Rationale / status |
| --- | --- | --- |
| Capacitor packages | `@capacitor/core`, `@capacitor/cli`, `@capacitor/android` 9.2.0 | Exact versions are pinned in `package.json`; keep all three aligned. |
| Node.js | 24+ (`.nvmrc` selects major 24) | Capacitor 9 requires Node 24+. Pin an exact patch runtime in developer setup/CI when the team standardizes its environment. |
| Vite | 8.4.4 | Exact version pinned in `package.json`; Vite 8 supports modern Node 20.19+/22.12+ runtimes, while this project uses Node 24 for Capacitor. |
| Android Studio | 2026.1.4 or newer | Capacitor 9's documented minimum. |
| Android Gradle Plugin | 9.4.1 | Capacitor 9's upgrade guide directs projects to AGP 9.4.1. |
| Gradle wrapper | 9.8.2 | Generated by the Capacitor 9.2.0 Android template and explicitly recommended by the Capacitor 9 upgrade guide; preserve the generated wrapper unless a later validated update is required. |
| Gradle runtime JDK | 21 | The generated Capacitor 9.2.0 Android template compiles Java with source release 21. AGP 9.4 itself can run on JDK 17, but this project needs JDK 21 for the generated Java compile target; select it explicitly in local and CI builds. |
| `compileSdk` | 37 | Matches Capacitor 9's target-SDK line; Android 17/API 37 is currently in Beta. |
| `targetSdk` | 37 | Capacitor 9's documented target SDK; Android 17/API 37 is currently in Beta. Do not independently lower it without an explicit compatibility decision. |
| `minSdk` | 29 (proposed SharpOS floor) | Matches the project's Android 10/API 29 requirement. Capacitor 9 itself supports API 26+, so its own minimum does not force SharpOS below API 29. Confirm every selected plugin and native dependency also supports API 29. |

Important compatibility rules:
- Keep `minSdk`, `compileSdk`, and `targetSdk` independent. A target of API 37 does not mean the app requires Android 17 to install. Android 17/API 37 is currently in Beta according to Android's release tracker. Use the Beta SDK channel only for development smoke tests; do not treat API 37 builds as release-ready until Android 17 reaches stable release and the release toolchain is revalidated.
- Capacitor 9's target-SDK contract is tied to its major version. Avoid custom target SDK overrides; with AGP 9, the app target may be inferred from `compileSdk` when not explicitly configured. Keep the generated template behavior aligned with the official Capacitor 9 guide.
- Use the Capacitor 9 template and migration guidance as the source of truth for generated Gradle settings. Do not copy an older Capacitor 8/AGP 8 template into a v9 project.
- Keep Capacitor core, CLI, Android platform, and official plugins on mutually compatible versions; current core/CLI/android packages are pinned to 9.2.0. Generate and commit `package-lock.json` from a clean Node 24 install before treating dependency resolution as reproducible.
- Do not add Google Services, Kotlin, Cordova, NDK, or other build plugins unless a selected feature actually requires them. Capacitor 9 makes Cordova compatibility optional; avoid carrying unused Cordova modules or stale Gradle references.
- Use the Gradle wrapper generated by the selected Capacitor template and a documented JDK selection. Capacitor 9's upgrade guide uses Gradle 9.8.2. Although AGP 9.4 itself supports JDK 17, the generated Capacitor 9.2.0 project sets Java source compatibility to 21; use JDK 21 for compilation. Local Android Studio and CI must use the same Gradle/JDK combination. CI has verified a generated debug APK build with this combination.
- Re-check official compatibility matrices before the first project scaffold and whenever Capacitor or a native plugin is upgraded. Android 17/API 37 remains Beta according to Android's release tracker. The Android scaffold smoke-test job runs automatically in CI using the prerelease SDK channel. It now successfully generates a temporary Capacitor project and builds a debug APK with JDK 21. The generated Android project source is uploaded as a short-lived CI artifact for review before committing it; this validates a development candidate only, not a release toolchain.

### Initial build smoke-test sequence

Once the Vite/Capacitor project exists, the first reproducible Android build should verify:

1. `node --version`, package-manager version, and lockfile-based clean install.
2. `npx cap doctor` and `npx cap sync android`.
3. `./gradlew --version` confirms the wrapper and JDK actually used.
4. `./gradlew :app:assembleDebug` succeeds from a clean checkout.
5. Install and launch the debug APK on an API 29 emulator and a newer emulator.
6. Repeat on the Redmi 8, recording Android version, security patch, available System WebView provider/version, memory, and free storage.
7. Build a release variant in CI with signing material supplied securely outside the repository; verify the artifact and install/upgrade path.

Do not claim Android 10 compatibility from a successful compile alone. It requires the device/emulator acceptance matrix in §9, including native plugins, WebView, permissions, storage, lifecycle, and low-memory behavior.

The application ID in `capacitor.config.js` is currently a provisional reverse-domain identifier and must be confirmed before the first public/release build.

References reviewed for this candidate:
- [Capacitor 9 support policy](https://capacitorjs.com/docs/main/reference/support-policy)
- [Capacitor 9 Android requirements](https://capacitorjs.com/docs/android)
- [Capacitor 9 target SDK policy](https://capacitorjs.com/docs/android/setting-target-sdk)
- [Android 17 SDK setup](https://developer.android.com/about/versions/17/setup-sdk) — API 37 is currently in Android 17 Beta; use SDK channel 3 (canary) packages for smoke testing only.
- [Capacitor 9 upgrade guide](https://capacitorjs.com/docs/updating/9-0)
- [Android Gradle Plugin compatibility](https://developer.android.com/build/releases/about-agp) — AGP 9.4 requires Gradle 9.6.0 or newer and supports JDK 17, but the Capacitor 9.2.0 generated Java source target requires JDK 21 in this project.
- [Android Gradle JDK guidance](https://developer.android.com/build/jdks)

## 3.5. Generated Android project hardening

The generated Capacitor template is treated as input, not as a security-reviewed final project. CI now runs `scripts/prepare-android-project.mjs` after project generation and before the APK build. The script is idempotent and fails closed when the expected template structure or permission set changes.

The current reviewed smoke-test defaults are:
- `minSdkVersion` is explicitly API 29.
- `targetSdkVersion` is explicitly wired from the reviewed API 37 setting in `variables.gradle`; API 37 remains prerelease-only for this smoke test.
- Android automatic backup is disabled until SharpOS's own encrypted backup/retention implementation and restore rules are ready.
- FileProvider access is restricted to the app cache path; the template's broad external-storage root is removed.
- The only currently permitted Android manifest permission is `INTERNET`. Additional permissions require a documented feature need and review.
- Cleartext traffic must not be enabled.

The script has unit tests for the minimum/target SDK configuration, backup policy, FileProvider path restriction, idempotency, and rejection of unexpected permissions. These checks harden the generated development project; they do not replace a full manifest, plugin, native-code, or device security review.

The generated project is still temporary and is not committed. The next native-project milestone is to review and commit a reproducible Android source tree, then have CI build that committed project using `npx cap sync android` rather than regenerating it from scratch.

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

- [x] Candidate toolchain versions are pinned and documented; native project files still need to be committed and reviewed.
- [ ] Android 10 compatibility is validated on the Redmi 8 and Android 10 emulator; CI has only verified a generated APK with proposed `minSdk` 29.
- [x] Record compileSdk, targetSdk, and minSdk with rationale in this document and the generated-project hardening script; physical-device compatibility validation remains a separate pending item.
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

## 5.1. Native Android Back event handling

The Core layer exposes a platform-neutral adapter in `src/core/native-back-button.js`. It accepts the native platform check, Capacitor listener registration, app-exit callback, and host Back handler as injected functions. Core does not import Capacitor directly; this keeps native plugin wiring at the trusted application boundary and allows the adapter to be unit-tested without Android.

Integration requirements:
- Register the listener only when running on a native platform.
- Route each native Back event to the host's asynchronous Back handler and await its result.
- The host Back handler returns `true` when an overlay, submode, mini-app, or navigation history consumed Back; it returns `false` only when the host is at its root.
- Call the native app-exit callback only when the handler returns `false`.
- Report handler/registration errors through the supplied error callback; do not exit unexpectedly after a handler error.
- Remove the listener during host teardown, including when asynchronous listener registration finishes after teardown.
- Browser Back remains a separate browser-history concern and must not register the native listener.

The Core navigation coordinator already supports ordered Back handlers (`dismissOverlay`, `exitSubmode`, and `handleMiniAppBack`), timeout/abort behavior, and a non-exiting `at-root` result. The native adapter translates that host decision into Android behavior. The Product UI remains responsible for supplying UI-specific overlay/submode handlers; Core owns navigation history and the adapter lifecycle.

Unit tests cover web no-op behavior, asynchronous handled/unhandled results, error handling, registration failure, listener cleanup, and late registration cleanup. Physical-device verification is still required before claiming Android Back compatibility.
