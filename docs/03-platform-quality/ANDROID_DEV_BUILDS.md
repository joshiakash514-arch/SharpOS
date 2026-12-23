# Persistent Android Development APKs

**Status:** Development build pipeline implemented; first signed artifact pending signing-secret setup and a manual workflow run.

## Purpose

The normal Core CI workflow remains a smoke test. It builds a temporary Capacitor project with the runner's ephemeral default debug key. That artifact is useful for checking that packaging works, but it is not suitable for reliable in-place updates across separate CI runs.

The separate **SharpOS development APK** workflow runs on every push to `core-platform`. It signs each development APK with one persistent debug keystore when the repository secret is configured. Until then, its signing-check job reports that the APK build was skipped; the normal smoke-test CI remains independent. Keeping the same application ID and signing certificate allows Android to install later builds as updates rather than treating them as unrelated packages.

This is a development-only signing key. It must never be reused as a production/release signing key.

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

The workflow installs the supplied keystore at that exact path before Gradle builds the debug APK.

**Protect the keystore.** Keep an offline backup. Do not commit it, upload it as a normal repository file, paste it into chat, or share it with collaborators. Anyone with this development key can sign APKs that Android will accept as updates to builds signed with the same key.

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

Do not put the Base64 value in a workflow input, issue, commit, or chat message. The workflow fails before building if this secret is absent or the keystore does not contain the expected debug alias.

## Build the APK

1. Open **Actions → SharpOS development APK**.
2. Select **Run workflow** on `core-platform`.
3. Keep the default version name or enter a short value such as `0.1.0-dev`.
4. Download the generated artifact after the workflow succeeds.
5. Verify the included SHA-256 checksum before transferring/installing the APK.

The workflow sets:
- Application ID from `capacitor.config.js`: `com.sharpos.app`.
- Android `versionCode`: the GitHub Actions workflow run number, which increases for each run of this workflow.
- Android `versionName`: the package version followed by `-dev.` and the workflow run number.
- Signing certificate: the persistent development keystore stored in the repository secret.

The APK is still a development build. The current Core host screen is temporary; first-party mini-apps and full production service integration are not included yet.

## Updating an installed build

Install the first APK normally. For later builds, install the newer APK over the existing app. Keep the same package ID and signing key. Android requires a higher versionCode for an in-place update.

If Android reports a signature mismatch, do not uninstall immediately: uninstalling can erase app data. First check that the workflow used the same keystore and package ID as the installed build.

## Current limitations

- The generated Android project is still temporary; this workflow regenerates it from the pinned Capacitor template on every run.
- The workflow currently uses the documented Android 17/API 37 prerelease SDK candidate for build smoke testing. This is not a stable release toolchain or proof of Android 10/Redmi 8 compatibility.
- The APK artifact is retained by GitHub Actions for 30 days. Download and archive builds you want to keep.\n- A signed APK is generated only after the persistent keystore secret exists; pushes before setup skip this optional job without failing the main CI workflow.
- No release keystore or signed production release workflow is configured here.
- Do not install a later build over an existing install if the signing key has changed; Android will reject the update.

## Verification checklist

- [ ] Generate and back up the persistent development keystore.
- [ ] Add `SHARPOS_DEBUG_KEYSTORE_BASE64` to repository Actions secrets.
- [ ] Run the workflow successfully.
- [ ] Verify APK signature and checksum.
- [ ] Install the first APK on the Redmi 8.
- [ ] Install a subsequent higher-versionCode APK over it and verify data continuity.
- [ ] Record Android version, WebView provider/version, install result, and observed startup behavior.
