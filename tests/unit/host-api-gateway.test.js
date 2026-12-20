import test from 'node:test';
import assert from 'node:assert/strict';

import { createHostApiGateway } from '../../src/core/host-api-gateway.js';
import { createServiceRegistry } from '../../src/core/services/service-registry.js';
import { createCapabilityAuthority } from '../../src/core/security/capability-authority.js';

function setup(options = {}) {
  const authority = createCapabilityAuthority();
  const registry = createServiceRegistry();
  const gateway = createHostApiGateway({ registry, capabilityAuthority: authority, ...options });
  const context = authority.createContext({
    appId: 'com.sharpos.notes',
    appVersion: '1.0.0',
    runtimeId: 'runtime_0001',
    grantedCapabilities: ['theme.read'],
  });
  gateway.registerService({
    name: 'theme.read',
    version: 1,
    methods: {
      getCurrent: {
        capability: 'theme.read',
        validateArgs: (args) => Object.keys(args).length === 0,
        handler: async (_args, caller) => ({ theme: 'sakura', appId: caller.appId }),
      },
    },
  });
  return { authority, gateway, context };
}

test('routes calls through the registry and derives caller identity from host context', async () => {
  const { gateway, context } = setup();
  const result = await gateway.createFacade(context).call('theme.read', 'getCurrent', {}, 1);
  assert.deepEqual(result, { theme: 'sakura', appId: 'com.sharpos.notes' });
});

test('rejects forged contexts and denied or revoked capabilities', async () => {
  const { authority, gateway, context } = setup();
  const facade = gateway.createFacade(context);
  await assert.rejects(gateway.createFacade({ ...context }).call('theme.read', 'getCurrent', {}), { code: 'INVALID_RUNTIME_CONTEXT' });
  authority.revokeCapability(context, 'theme.read');
  await assert.rejects(facade.call('theme.read', 'getCurrent', {}), { code: 'CAPABILITY_DENIED' });
  authority.revokeContext(context);
  await assert.rejects(facade.call('theme.read', 'getCurrent', {}), { code: 'RUNTIME_INACTIVE' });
});

test('rejects malformed arguments and method schema failures before dispatch', async () => {
  const { gateway, context } = setup();
  const facade = gateway.createFacade(context);
  await assert.rejects(facade.call('theme.read', 'getCurrent', { extra: true }), { code: 'INVALID_ARGUMENT' });
  const cyclic = {}; cyclic.self = cyclic;
  await assert.rejects(facade.call('theme.read', 'getCurrent', cyclic), { code: 'INVALID_ARGUMENT' });
});

test('enforces per-app, per-service request windows', async () => {
  const { gateway, context } = setup({ maxRequests: 1 });
  const facade = gateway.createFacade(context);
  await facade.call('theme.read', 'getCurrent', {});
  await assert.rejects(facade.call('theme.read', 'getCurrent', {}), { code: 'QUOTA_EXCEEDED' });
});

test('enforces payload limits and service version checks', async () => {
  const { gateway, context } = setup({ maxRequestBytes: 32 });
  const facade = gateway.createFacade(context);
  await assert.rejects(facade.call('theme.read', 'getCurrent', { value: 'x'.repeat(100) }), { code: 'PAYLOAD_TOO_LARGE' });
  await assert.rejects(facade.call('theme.read', 'getCurrent', {}, 2), { code: 'VERSION_MISMATCH' });
});

test('rejects incomplete host service policy definitions', () => {
  const authority = createCapabilityAuthority();
  const gateway = createHostApiGateway({ registry: createServiceRegistry(), capabilityAuthority: authority });
  assert.throws(() => gateway.registerService({
    name: 'sample.service',
    version: 1,
    methods: { run: { handler: () => true } },
  }), TypeError);
});
