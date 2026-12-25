import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { prepareAndroidProject } from '../../scripts/prepare-android-project.mjs';

async function makeProject() {
  const root = await mkdtemp(join(tmpdir(), 'sharpos-android-'));
  await mkdir(join(root, 'app/src/main/res/xml'), { recursive: true });
  await mkdir(join(root, 'app/src/main/res/values'), { recursive: true });
  await writeFile(join(root, 'variables.gradle'), `ext {
    minSdkVersion = 26
    compileSdkVersion = 37
    targetSdkVersion = 37
  }
`);
  await writeFile(join(root, 'app/build.gradle'), `android {
    defaultConfig {
        minSdkVersion rootProject.ext.minSdkVersion
    }
}
`);
  await writeFile(join(root, 'app/src/main/AndroidManifest.xml'), `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application android:allowBackup="true"></application>
    <uses-permission android:name="android.permission.INTERNET" />
</manifest>
`);
  await writeFile(join(root, 'app/src/main/res/values/styles.xml'), `<resources>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="android:windowActionModeOverlay">true</item>
    </style>
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">@color/white</item>
    </style>
</resources>
`);
  await writeFile(join(root, 'app/src/main/res/xml/file_paths.xml'), `<paths xmlns:android="http://schemas.android.com/apk/res/android">
    <external-path name="all_external" path="." />
    <cache-path name="cache" path="." />
</paths>
`);
  return root;
}

test('prepares Android 10 minimum, explicit target SDK and restrictive backup/file-provider policy', async () => {
  const root = await makeProject();
  try {
    const result = await prepareAndroidProject(root);
    const appGradle = await readFile(join(root, 'app/build.gradle'), 'utf8');
    const manifest = await readFile(join(root, 'app/src/main/AndroidManifest.xml'), 'utf8');
    const filePaths = await readFile(join(root, 'app/src/main/res/xml/file_paths.xml'), 'utf8');
    const styles = await readFile(join(root, 'app/src/main/res/values/styles.xml'), 'utf8');
    assert.deepEqual(result, { minSdkVersion: 29, targetSdkVersion: 37, allowBackup: false, fileProviderPaths: ['cache-path'], systemBars: { statusBarColor: '#08070b', navigationBarColor: '#08070b', lightStatusBarIcons: false, lightNavigationBarIcons: false } });
    assert.match(appGradle, /targetSdkVersion rootProject.ext.targetSdkVersion/);
    assert.match(manifest, /android:allowBackup="false"/);
    assert.equal((styles.match(/name="android:windowLightStatusBar">false<\/item>/g) || []).length, 2);
    assert.equal((styles.match(/name="android:windowLightNavigationBar">false<\/item>/g) || []).length, 2);
    assert.equal((styles.match(/name="android:statusBarColor">#08070b<\/item>/g) || []).length, 2);
    assert.equal((styles.match(/name="android:navigationBarColor">#08070b<\/item>/g) || []).length, 2);
    assert.doesNotMatch(filePaths, /external-path/);
    assert.match(filePaths, /cache-path/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('is idempotent when the project has already been prepared', async () => {
  const root = await makeProject();
  try {
    await prepareAndroidProject(root);
    const result = await prepareAndroidProject(root);
    assert.equal(result.minSdkVersion, 29);
    assert.equal(result.allowBackup, false);
    const styles = await readFile(join(root, 'app/src/main/res/values/styles.xml'), 'utf8');
    assert.equal((styles.match(/name="android:windowLightStatusBar">false<\/item>/g) || []).length, 2);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('rejects unexpected native permissions instead of silently accepting them', async () => {
  const root = await makeProject();
  try {
    const path = join(root, 'app/src/main/AndroidManifest.xml');
    const manifest = await readFile(path, 'utf8');
    await writeFile(path, manifest.replace('</manifest>', '    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />\n</manifest>'));
    await assert.rejects(() => prepareAndroidProject(root), /Unexpected Android permissions/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('rejects conflicting duplicate minimum SDK settings', async () => {
  const root = await makeProject();
  try {
    const path = join(root, 'variables.gradle');
    const source = await readFile(path, 'utf8');
    await writeFile(path, source.replace('compileSdkVersion = 37', 'minSdkVersion = 29\n    compileSdkVersion = 37'));
    await assert.rejects(() => prepareAndroidProject(root), /unambiguous minimum SDK API 29/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('rejects conflicting backup policy declarations', async () => {
  const root = await makeProject();
  try {
    const path = join(root, 'app/src/main/AndroidManifest.xml');
    const source = await readFile(path, 'utf8');
    await writeFile(path, source.replace('</manifest>', '    <application android:allowBackup="false"></application>\n</manifest>'));
    await assert.rejects(() => prepareAndroidProject(root), /unambiguous Android automatic backup policy/);
  } finally { await rm(root, { recursive: true, force: true }); }
});
