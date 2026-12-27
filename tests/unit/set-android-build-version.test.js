import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { setAndroidBuildVersion } from '../../scripts/set-android-build-version.mjs';

async function makeGradleFile(source = `android {
    defaultConfig {
        versionCode 1
        versionName "1.0"
    }
}
`) {
  const directory = await mkdtemp(join(tmpdir(), 'sharpos-version-'));
  const path = join(directory, 'build.gradle');
  await writeFile(path, source);
  return { directory, path };
}

test('sets a unique positive versionCode and requested versionName', async () => {
  const file = await makeGradleFile();
  try {
    const result = await setAndroidBuildVersion(file.path, '304', '0.1.0-dev.304');
    const source = await readFile(file.path, 'utf8');
    assert.deepEqual(result, { versionCode: 304, versionName: '0.1.0-dev.304' });
    assert.match(source, /versionCode 304/);
    assert.match(source, /versionName "0.1.0-dev.304"/);
  } finally {
    await rm(file.directory, { recursive: true, force: true });
  }
});

test('rejects non-positive or non-integer version codes', async () => {
  const file = await makeGradleFile();
  try {
    await assert.rejects(() => setAndroidBuildVersion(file.path, '0', '0.1.0'));
    await assert.rejects(() => setAndroidBuildVersion(file.path, '1.5', '0.1.0'));
  } finally {
    await rm(file.directory, { recursive: true, force: true });
  }
});

test('rejects unsafe version names', async () => {
  const file = await makeGradleFile();
  try {
    await assert.rejects(() => setAndroidBuildVersion(file.path, '2', '0.1.0/dev'));
  } finally {
    await rm(file.directory, { recursive: true, force: true });
  }
});

test('fails closed if the generated Gradle template has ambiguous version declarations', async () => {
  const file = await makeGradleFile(`android {
    defaultConfig {
        versionCode 1
        versionCode 2
        versionName "1.0"
    }
}
`);
  try {
    await assert.rejects(() => setAndroidBuildVersion(file.path, '3', '0.1.0'), /exactly one versionCode and versionName/);
  } finally {
    await rm(file.directory, { recursive: true, force: true });
  }
});
