# Build, Versioning & Release Process

**Status:** Proposed specification  
**Version:** 1.0  
**Implementation status:** No build pipeline, signing configuration, or release artifact exists yet.

## 1. Build stages

The future workflow should distinguish:

- **Development:** local Vite development and debugging.
- **Debug Android build:** installable package for development and device testing.
- **Release candidate:** production-mode build tested against the release checklist.
- **Release:** signed, versioned artifact accompanied by release notes.

Build instructions must be added after the exact Vite, Capacitor, Android Gradle Plugin, Gradle, JDK, and SDK versions are selected.

## 2. Versioning

Use semantic versioning for the SharpOS platform once public versioning begins:

- MAJOR: incompatible platform/API changes.
- MINOR: backward-compatible functionality.
- PATCH: backward-compatible fixes.

Android package versionCode must increase for each published update. versionName should communicate the human-readable release version.

Mini-app versions remain independently declared in their manifests. Host API compatibility must be checked separately from a mini-app's own version.

## 3. Release checklist

- [ ] Confirm the release commit and version.
- [ ] Run all required tests.
- [ ] Review permissions and native plugin changes.
- [ ] Check that no secrets or debug-only configuration is included.
- [ ] Build using the documented release toolchain.
- [ ] Sign with the protected release key.
- [ ] Install and upgrade-test on supported Android versions.
- [ ] Verify startup, navigation, storage, and mini-app lifecycle.
- [ ] Generate release notes and checksums.
- [ ] Store release artifacts securely.

## 4. Signing and secrets

Signing keys and credentials are sensitive project assets. Never commit keystores, passwords, tokens, private keys, or production secrets. Keep protected backups and restrict access to the people who need it.

## 5. Release notes

Each release should record:
- Platform version and build identifier.
- New features.
- Fixes and known limitations.
- Host API or manifest compatibility changes.
- Permission changes.
- Minimum supported Android version.
- Upgrade or migration notes.

## 6. Distribution

The distribution channel has not been selected. Do not assume Play Store publication, public APK hosting, or any particular signing/distribution policy until the owner decides.

---

**Release note:** This document defines a future process only. SharpOS has not yet produced a distributable APK.
