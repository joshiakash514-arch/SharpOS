import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createCapabilityAuthority,
  DEFAULT_CAPABILITIES,
} from '../../src/core/security/capability-authority.js';

const runtime = {
  appId: 'com.sharpos.notes',
  appVersion: '1.2.3',
  runtimeId: 'runtime_12345678',
};

test('issues an immutable context using host-supplied identity and effective grants', () => {
  const authority = createCapabilityAuthority();
  const context = authority.createContext({
    ...runtime,
    grantedCapabilities: ['storage.local'],
  });

  assert.deepEqual(context.app, { id: runtime.appId, version: runtime.appVersion });
  assert.equal(Object.isFrozen(context), true);
  assert.equal(Object.isFrozen(context.app), true);
  assert.equal(authority.getIdentity(context).runtimeId, runtime.runtimeId);
  assert.equal(authority.hasCapability(context, 'storage.local'), true);
  assert.equal(authority.hasCapability(context, 'theme.read'), false);
});

test('does not allow caller-created or copied contexts to claim identity or grants', () => {
  const authority = createCapabilityAuthority();
  const forged = Object.freeze({
    app: { id: 'com.attacker.fake', version: '9.9.9' },
    runtimeId: 'runtime_attacker',
  });

  assert.throws(
    () => authority.assertGranted(forged, 'storage.local'),
    { code: 'INVALID_RUNTIME_CONTEXT' },
  );
  assert.throws(
    () => authority.getIdentity({ ...runtime }),
    { code: 'INVALID_RUNTIME_CONTEXT' },
  );
});

test('rejects unknown capabilities and duplicate grants', () => {
  const authority = createCapabilityAuthority();

  assert.throws(
    () => authority.createContext({ ...runtime, grantedCapabilities: ['system.root'] }),
    { code: 'CAPABILITY_UNSUPPORTED' },
  );
  assert.throws(
    () => authority.createContext({ ...runtime, grantedCapabilities: ['storage.local', 'storage.local'] }),
    TypeError,
  );
  assert.throws(
    () => authority.assertGranted(
      authority.createContext({ ...runtime }),
      'system.root',
    ),
    { code: 'CAPABILITY_UNSUPPORTED' },
  );
});

test('denies by default when a capability was not granted', () => {
  const authority = createCapabilityAuthority();
  const context = authority.createContext({ ...runtime });

  assert.throws(
    () => authority.assertGranted(context, 'storage.local'),
    { code: 'CAPABILITY_DENIED' },
  );
});

test('checks effective grants at each call and applies revocation immediately', () => {
  const authority = createCapabilityAuthority();
  const context = authority.createContext({
    ...runtime,
    grantedCapabilities: ['storage.local'],
  });

  assert.equal(authority.assertGranted(context, 'storage.local').appId, runtime.appId);
  assert.equal(authority.revokeCapability(context, 'storage.local'), true);
  assert.equal(authority.hasCapability(context, 'storage.local'), false);
  assert.throws(
    () => authority.assertGranted(context, 'storage.local'),
    { code: 'CAPABILITY_DENIED' },
  );
});

test('invalidates all grants when a runtime context is revoked', () => {
  const authority = createCapabilityAuthority();
  const context = authority.createContext({
    ...runtime,
    grantedCapabilities: ['storage.local', 'theme.read'],
  });

  assert.equal(authority.revokeContext(context), true);
  assert.equal(authority.revokeContext(context), false);
  assert.throws(
    () => authority.assertGranted(context, 'storage.local'),
    { code: 'RUNTIME_INACTIVE' },
  );
  assert.throws(
    () => authority.getIdentity(context),
    { code: 'RUNTIME_INACTIVE' },
  );
});

test('rejects malformed host identity and invalid catalogue configuration', () => {
  const authority = createCapabilityAuthority();

  assert.throws(
    () => authority.createContext({ ...runtime, appId: 'Notes' }),
    TypeError,
  );
  assert.throws(
    () => authority.createContext({ ...runtime, appVersion: 'latest' }),
    TypeError,
  );
  assert.throws(
    () => authority.createContext({ ...runtime, runtimeId: 'short' }),
    TypeError,
  );
  assert.throws(
    () => authority.createContext({ ...runtime, grantedCapabilities: 'storage.local' }),
    TypeError,
  );
  assert.throws(
    () => createCapabilityAuthority({ supportedCapabilities: ['storage.local', 'storage.local'] }),
    TypeError,
  );
  assert.deepEqual(DEFAULT_CAPABILITIES, [
    'storage.local',
    'notifications.show',
    'theme.read',
    'navigation.open',
  ]);
});
