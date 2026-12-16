# Android Platform & Compatibility

**Status:** Planning specification  
**Version:** 1.0  
**Implementation status:** No Android project or APK has been built yet.

## 1. Target

SharpOS is an Android-first installable application. Its initial delivery target is Android only. It is not a launcher, replacement OS, or conventional website.

The intended stack is HTML, CSS, Vanilla JavaScript ES modules, Vite, Capacitor, and a native Android project built with Gradle and the Android SDK.

## 2. Runtime architecture

The Android package hosts the SharpOS web application inside the Capacitor Android environment. The host owns the WebView, app lifecycle, navigation, and native plugin bridge.

Mini-apps are features executed inside the SharpOS host environment. They are not automatically independent APKs, Android processes, or security sandboxes.

## 3. Compatibility policy

The minimum supported Android version is **not yet finalized**. Do not select a minimum SDK/API level until the Capacitor version, required plugins, and target-device tests have been reviewed together.

The first compatibility test device is the project's available Android 10 device. This is a test target, not yet a promise that every Android 10 device will be supported.

Before implementation is considered stable, record:
- Capacitor major/minor version.
- Android Gradle Plugin and Gradle versions.
- JDK version.
- compileSdk and targetSdk.
- minSdk and the reason for choosing it.
- Tested Android versions and device classes.
- Known plugin and WebView limitations.

Use a supported, mutually compatible toolchain rather than independently choosing the newest version of each component.

## 4. Device constraints

The first test pass should include a lower-resource Android device. Measure:
- Cold start time.
- Memory use during host startup.
- Mini-app launch and close time.
- UI responsiveness and animation frame stability.
- Storage behavior under low free space.
- Behavior when Android backgrounds or kills the host.
- Network-independent behavior for core shell functions.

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

## 6. Application lifecycle

Android may pause, recreate, or terminate the host process. SharpOS must not assume that a mini-app receives every lifecycle callback or that in-memory state survives process death.

Use the lifecycle contract in [LIFECYCLE.md](../02-mini-app-platform/LIFECYCLE.md). Persist important user data through host storage before shutdown can occur.

## 7. Packaging and signing

The eventual release process must document:
- Debug vs release build configuration.
- Application ID/package name.
- Version name and version code.
- Signing key ownership and secure backup.
- Build artifact verification.
- Installation and upgrade testing.
- Release artifact storage and checksum.

Signing keys, passwords, and API credentials must never be committed to the repository.

## 8. Compatibility acceptance checklist

- [ ] Toolchain versions are pinned and documented.
- [ ] Minimum Android API level is chosen with evidence.
- [ ] Android 10 test-device compatibility is checked.
- [ ] Host install, launch, background, resume, and uninstall are tested.
- [ ] Runtime permission denial is tested.
- [ ] Low-memory and process-termination behavior is tested.
- [ ] Native plugins are reviewed before use.
- [ ] Debug and release packaging are reproducible.

---

**Decision note:** Android 10 is the initial test-device baseline only. The formal minimum supported Android version remains open until the native toolchain and device tests are known.
