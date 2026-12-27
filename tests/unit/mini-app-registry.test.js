import test from 'node:test';
import assert from 'node:assert/strict';

import { createMiniAppRegistry } from '../../src/core/mini-app-registry.js';

const notes = {
  manifest: {
    manifestVersion: 1,
    id: 'com.sharpos.notes',
    name: 'Notes',
    version: '1.0.0',
    description: 'Personal notes.',
    entry: 'index.js',
    icon: 'assets/icon.svg',
    capabilities: ['storage.local', 'theme.read'],
  },
  bundleFiles: ['index.js', 'assets/icon.svg'],
};

const files = {
  manifest: {
    manifestVersion: 1,
    id: 'com.sharpos.files',
    name: 'File Manager',
    version: '1.0.0',
    description: 'Manage user-selected files.',
    entry: 'index.js',
    icon: 'assets/icon.svg',
    capabilities: [],
  },
  bundleFiles: ['index.js', 'assets/icon.svg'],
};

test('registers only validated built-in definitions and exposes immutable app records', () => {
  const registry = createMiniAppRegistry({ builtInApps: [notes, files] });
  assert.equal(registry.has('com.sharpos.notes'), true);
  assert.equal(registry.has('com.sharpos.files'), true);
  assert.equal(registry.has('com.sharpos.missing'), false);
  assert.equal(registry.list().length, 2);
  assert.equal(Object.isFrozen(registry.getAppDefinition('com.sharpos.notes')), true);
  assert.equal(registry.getAppDefinition('com.sharpos.notes').id, 'com.sharpos.notes');
});

test('does not grant requested capabilities unless host policy explicitly grants them', () => {
  const registry = createMiniAppRegistry({
    builtInApps: [notes],
    resolveCapabilities: (manifest) => manifest.capabilities.filter((item) => item === 'theme.read'),
  });
  assert.deepEqual(registry.getAppDefinition('com.sharpos.notes').grantedCapabilities, ['theme.read']);
});

test('rejects duplicate IDs and invalid manifests', () => {
  assert.throws(
    () => createMiniAppRegistry({ builtInApps: [notes, notes] }),
    { code: 'DUPLICATE_APP_ID' },
  );
  assert.throws(
    () => createMiniAppRegistry({ builtInApps: [{ ...notes, manifest: { ...notes.manifest, id: 'bad' } }] }),
    { code: 'INVALID_APP_ID' },
  );
});

test('rejects capability grants not requested by the app or duplicated by policy', () => {
  assert.throws(
    () => createMiniAppRegistry({ builtInApps: [notes], resolveCapabilities: () => ['notifications.show'] }),
    { code: 'INVALID_CAPABILITY_POLICY' },
  );
  assert.throws(
    () => createMiniAppRegistry({ builtInApps: [notes], resolveCapabilities: () => ['theme.read', 'theme.read'] }),
    { code: 'INVALID_CAPABILITY_POLICY' },
  );
});

test('registry definitions match the runtime manager resolver contract', () => {
  const registry = createMiniAppRegistry({
    builtInApps: [notes],
    resolveCapabilities: (manifest) => manifest.capabilities,
  });
  const app = registry.getAppDefinition('com.sharpos.notes');
  assert.equal(app.version, '1.0.0');
  assert.deepEqual(app.grantedCapabilities, ['storage.local', 'theme.read']);
});
