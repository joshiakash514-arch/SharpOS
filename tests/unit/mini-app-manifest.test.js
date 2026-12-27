import test from 'node:test';
import assert from 'node:assert/strict';

import { validateMiniAppManifest } from '../../src/core/mini-app-manifest.js';

const files = ['index.js', 'assets/icon.svg', 'migrations/1-to-2.js'];
const valid = {
  manifestVersion: 1,
  id: 'com.sharpos.notes',
  name: ' Notes ',
  version: '1.2.3',
  description: ' Personal notes ',
  entry: 'index.js',
  icon: 'assets/icon.svg',
  capabilities: ['storage.local'],
};

test('validates and freezes a bundled v1 manifest without granting capabilities', () => {
  const result = validateMiniAppManifest(valid, { bundleFiles: files });
  assert.equal(result.name, 'Notes');
  assert.equal(result.description, 'Personal notes');
  assert.deepEqual(result.capabilities, ['storage.local']);
  assert.deepEqual(result.data, { schemaVersion: 0, migrations: [] });
  assert.equal(Object.isFrozen(result), true);
  assert.equal(Object.isFrozen(result.capabilities), true);
});

test('accepts an empty capability request', () => {
  const result = validateMiniAppManifest({ ...valid, capabilities: [] }, { bundleFiles: files });
  assert.deepEqual(result.capabilities, []);
});

test('validates optional data schema and direct migration declarations', () => {
  const result = validateMiniAppManifest({
    ...valid,
    data: {
      schemaVersion: 2,
      migrations: [{ fromVersion: 1, toVersion: 2, entry: 'migrations/1-to-2.js' }],
    },
  }, { bundleFiles: files });
  assert.equal(result.data.schemaVersion, 2);
  assert.equal(result.data.migrations[0].entry, 'migrations/1-to-2.js');
  assert.equal(Object.isFrozen(result.data.migrations[0]), true);
});

test('rejects unsupported manifest versions and unknown fields', () => {
  assert.throws(() => validateMiniAppManifest({ ...valid, manifestVersion: 2 }, { bundleFiles: files }), { code: 'UNSUPPORTED_MANIFEST_VERSION' });
  assert.throws(() => validateMiniAppManifest({ ...valid, remoteScript: 'https://example.test/a.js' }, { bundleFiles: files }), { code: 'UNKNOWN_FIELD' });
});

test('rejects malformed identity, version, name, and description', () => {
  for (const patch of [
    { id: 'notes' },
    { version: '1.2' },
    { name: '   ' },
    { description: '' },
  ]) {
    assert.throws(() => validateMiniAppManifest({ ...valid, ...patch }, { bundleFiles: files }));
  }
});

test('rejects unknown and duplicate capability requests', () => {
  assert.throws(() => validateMiniAppManifest({ ...valid, capabilities: ['storage.root'] }, { bundleFiles: files }), { code: 'UNKNOWN_CAPABILITY' });
  assert.throws(() => validateMiniAppManifest({ ...valid, capabilities: ['storage.local', 'storage.local'] }, { bundleFiles: files }), { code: 'DUPLICATE_CAPABILITY' });
});

test('rejects traversal, absolute, URL-like, encoded, and missing bundle paths', () => {
  for (const entry of ['../secret.js', '/index.js', 'https://example.test/a.js', 'folder\\\\file.js', '%2e%2e/secret.js', 'missing.js']) {
    assert.throws(() => validateMiniAppManifest({ ...valid, entry }, { bundleFiles: files }), undefined, entry);
  }
});

test('rejects malformed or duplicate migration declarations', () => {
  const base = { ...valid, data: { schemaVersion: 2, migrations: [] } };
  assert.throws(() => validateMiniAppManifest({ ...base, data: { schemaVersion: -1 } }, { bundleFiles: files }));
  assert.throws(() => validateMiniAppManifest({ ...base, data: { schemaVersion: 2, migrations: [{ fromVersion: 2, toVersion: 2, entry: 'migrations/1-to-2.js' }] } }, { bundleFiles: files }));
  assert.throws(() => validateMiniAppManifest({ ...base, data: { schemaVersion: 2, migrations: [
    { fromVersion: 1, toVersion: 2, entry: 'migrations/1-to-2.js' },
    { fromVersion: 1, toVersion: 2, entry: 'migrations/1-to-2.js' },
  ] } }, { bundleFiles: files }), { code: 'DUPLICATE_MIGRATION' });
});
