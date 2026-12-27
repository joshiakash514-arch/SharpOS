import test from 'node:test';
import assert from 'node:assert/strict';

import { generateAndroidProject } from '../../scripts/generate-android-project.mjs';

test('runs the local Capacitor CLI and prepares the generated Android project', async () => {
  const calls = [];
  let prepared = false;
  const result = generateAndroidProject({
    androidDirectory: '/tmp/sharpos-android-test',
    platform: 'linux',
    prepare: (directory) => { prepared = directory === '/tmp/sharpos-android-test'; return { minSdkVersion: 29, targetSdkVersion: 37, allowBackup: false, fileProviderPaths: ['cache-path'] }; },
    run: (command, args, options) => {
      calls.push({ command, args, options });
      return { status: 0 };
    },
  });

  assert.equal(prepared, true);
  assert.deepEqual(calls, [{
    command: 'npx',
    args: ['cap', 'add', 'android'],
    options: { stdio: 'inherit' },
  }]);
  assert.deepEqual(result, {
    minSdkVersion: 29,
    targetSdkVersion: 37,
    allowBackup: false,
    fileProviderPaths: ['cache-path'],
  });
});

test('uses the Windows command shim when running on Windows', () => {
  const calls = [];
  generateAndroidProject({
    androidDirectory: '/tmp/sharpos-android-test',
    platform: 'win32',
    prepare: () => ({}),
    run: (command, args) => {
      calls.push({ command, args });
      return { status: 0 };
    },
  });
  assert.equal(calls[0].command, 'npx.cmd');
});

test('stops when Capacitor project generation fails', () => {
  let invoked = false;
  assert.throws(() => generateAndroidProject({
    prepare: () => ({}),
    run: () => {
      invoked = true;
      return { status: 1 };
    },
  }), /generation failed with exit code 1/);
  assert.equal(invoked, true);
});

test('propagates process-launch errors', () => {
  const launchError = new Error('npx unavailable');
  assert.throws(() => generateAndroidProject({
    prepare: () => ({}),
    run: () => ({ error: launchError }),
  }), (error) => error === launchError);
});
