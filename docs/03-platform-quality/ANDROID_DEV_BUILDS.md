# Persistent Android Development APKs

**Status:** Development APK pipeline implemented; the first stable-signed artifact is pending creation of the signing key and addition of the repository secret.

## Purpose

The regular Core CI workflow is a packaging smoke test. It builds a temporary Capacitor project with the runner's ephemeral default debug key. That artifact proves the configured build can package an APK, but it is not suitable for reliable in-place updates across separate CI runs.

The **SharpOS development APK** workflow runs on every push to `core-platform`. When the persistent development signing secret is configured, it builds and uploads a signed development APK. If the secret is absent, only the signing-check job runs and the signed build is skipped; the regular Core CI remains independent.

The development signing key is not a production/release key and must never be reused for a public release.

## One-time signing-key setup

Generate the keystore on a device/computer you control with JDK 21 or newer:

```bash
keytool -genkeypair -v \
  -keystore sharpos-dev-debug.keystore \
  -storetype JKS \
  -alias androiddebugkey \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -storepass android -keypass android \
  -dname "CN=SharpOS Development,O=SharpOS,C=IN"
```

The standard Android debug signing configuration expects:
- Keystore path: `~/.android/debug.keystore`
- Alias: `androiddebugkey`
- Store password: `android`
- Key password: `android`

The workflow places the supplied keystore at that path before running Gradle.

**Protect the keystore.** Keep an offline backup. Do not commit it, upload it as a normal repository file, paste it into chat, or share it with collaborators. Anyone with this development key can sign APKs Android will accept as updates to builds signed with the same key.

## Add the GitHub Actions secret

Encode the keystore as one Base64 line.

Linux:
```bash
base64 -w 0 sharpos-dev-debug.keystore
```

macOS:
```bash
base64 < sharpos-dev-debug.keystore | tr -d '\n'
```

In the GitHub repository:
1. Open **Settings → Secrets and variables → Actions**.
2. Choose **New repository secret**.
3. Name it exactly `SHARPOS_DEBUG_KEYSTORE_BASE64`.
4. Paste the Base64 output as the secret value.

Do not put the Base64 value in a workflow input, issue, commit, or chat message. The workflow validates that the keystore contains the expected debug alias before building.

## Build the APK

1. Generate and back up the persistent development keystore.
2. Add `SHARPOS_DEBUG_KEYSTORE_BASE64` to repository Actions secrets.
3. Push the next approved change to `core-platform`. The signed development APK workflow runs automatically on that push.
4. Open **Actions → SharpOS development APK** and wait for the signed-build job to finish.
5. Download the generated artifact and verify its SHA-256 checksum before transferring/installing the APK.

The workflow sets:
- Development application ID from `capacitor.config.js`: `com.sharpos.app.dev`.
- The stable application ID is reserved as `com.sharpos.app` on `main`; the development configuration must not be copied into the stable release branch.
- Android `versionCode`: the GitHub Actions workflow run number, increasing on each workflow run.
- Android `versionName`: the package version followed by `-dev.` and the workflow run number.
- Signing certificate: the persistent development keystore stored in the repository secret.

The APK is a development build. The current Core host screen is temporary; first-party mini-apps and complete production service integration are not included yet.

## Updating an installed build

Install the first development APK normally. Later development APKs can be installed over it because they keep the same development application ID (`com.sharpos.app.dev`), development signing key, and a higher `versionCode`.

The stable app (`com.sharpos.app`) is a separate Android package and can coexist with the development app. Do not change the stable package ID on `main` when configuring the development workflow. Stable releases must use their own production signing key and release process; never reuse the development key.

If Android reports a signature mismatch, do not uninstall immediately: uninstalling can erase app data. First check that the workflow used the same keystore and package ID as the installed build.

## Current limitations

- The generated Android project is still temporary; this workflow regenerates it from the pinned Capacitor template on every run.
- The development application ID is intentionally different from the stable application ID so both apps can coexist.
- The workflow currently uses the documented Android 17/API 37 prerelease SDK candidate. This is not a stable release toolchain or proof of Android 10/Redmi 8 compatibility.
- The APK artifact is retained by GitHub Actions for 30 days. Download and archive builds you want to keep.
- A signed APK is generated only after the persistent keystore secret exists; pushes before setup skip this optional job without failing the main CI workflow.
- No release keystore or signed production release workflow is configured here.
- Do not install a later build over an existing install if the signing key has changed; Android will reject the update.

## Verification checklist

- [ ] Generate and back up the persistent development keystore.
- [ ] Add `SHARPOS_DEBUG_KEYSTORE_BASE64` to repository Actions secrets.
- [ ] Push a subsequent Core commit and confirm the signed APK job passes.
- [ ] Verify APK signature and checksum.
- [ ] Install the first APK on the Redmi 8.
- [ ] Install a subsequent higher-`versionCode` APK over it and verify data continuity.
- [ ] Record Android version, WebView provider/version, install result, and observed startup behavior.
