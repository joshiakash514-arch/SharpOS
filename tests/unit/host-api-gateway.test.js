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
        validateResult: (result) => typeof result.theme === 'string' && typeof result.appId === 'string',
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
  assert.throws(() => gateway.createFacade({ ...context }), { code: 'INVALID_RUNTIME_CONTEXT' });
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
    methods: { run: { handler: () => true, validateArgs: () => true } },
  }), TypeError);
});

test('rejects accessors without executing getter code', async () => {
  const { gateway, context } = setup();
  let getterCalls = 0;
  const args = {};
  Object.defineProperty(args, 'extra', {
    enumerable: true,
    get() {
      getterCalls += 1;
      return true;
    },
  });

  await assert.rejects(gateway.createFacade(context).call('theme.read', 'getCurrent', args), {
    code: 'INVALID_ARGUMENT',
  });
  assert.equal(getterCalls, 0);
});

test('rejects symbol keys and non-enumerable object properties', async () => {
  const { gateway, context } = setup();
  const symbolKeyed = { [Symbol('hidden')]: true };
  const nonEnumerable = {};
  Object.defineProperty(nonEnumerable, 'hidden', { value: true });

  const facade = gateway.createFacade(context);
  await assert.rejects(facade.call('theme.read', 'getCurrent', symbolKeyed), { code: 'INVALID_ARGUMENT' });
  await assert.rejects(facade.call('theme.read', 'getCurrent', nonEnumerable), { code: 'INVALID_ARGUMENT' });
});

test('rejects sparse arrays and arrays with custom or accessor properties', async () => {
  const { gateway, context } = setup();
  const facade = gateway.createFacade(context);
  const sparse = new Array(1);
  const custom = [];
  custom.extra = true;
  let getterCalls = 0;
  const accessor = [];
  Object.defineProperty(accessor, '0', {
    enumerable: true,
    get() {
      getterCalls += 1;
      return true;
    },
  });
  accessor.length = 1;

  for (const value of [sparse, custom, accessor]) {
    await assert.rejects(facade.call('theme.read', 'getCurrent', { value }), { code: 'INVALID_ARGUMENT' });
  }
  assert.equal(getterCalls, 0);
});


test('rejects a service response that fails its declared result schema', async () => {
  const authority = createCapabilityAuthority();
  const registry = createServiceRegistry();
  const gateway = createHostApiGateway({ registry, capabilityAuthority: authority });
  const context = authority.createContext({
    appId: 'com.sharpos.notes', appVersion: '1.0.0', runtimeId: 'runtime_0002',
    grantedCapabilities: ['sample.read'],
  });
  gateway.registerService({
    name: 'sample.read', version: 1,
    methods: {
      get: {
        capability: 'sample.read',
        validateArgs: () => true,
        validateResult: (result) => typeof result.value === 'string',
        handler: () => ({ value: 42 }),
      },
    },
  });

  await assert.rejects(gateway.createFacade(context).call('sample.read', 'get', {}), {
    code: 'INVALID_SERVICE_RESPONSE',
  });
});

test('returns a frozen safe clone and rejects service response accessors without executing them', async () => {
  const authority = createCapabilityAuthority();
  const registry = createServiceRegistry();
  const gateway = createHostApiGateway({ registry, capabilityAuthority: authority });
  const context = authority.createContext({
    appId: 'com.sharpos.notes', appVersion: '1.0.0', runtimeId: 'runtime_0003',
    grantedCapabilities: ['sample.read'],
  });
  let getterCalls = 0;
  gateway.registerService({
    name: 'sample.read', version: 1,
    methods: {
      get: {
        capability: 'sample.read',
        validateArgs: () => true,
        validateResult: (result) => result && typeof result.value === 'string',
        handler: () => {
          const result = {};
          Object.defineProperty(result, 'value', {
            enumerable: true,
            get() { getterCalls += 1; return 'unsafe'; },
          });
          return result;
        },
      },
    },
  });

  await assert.rejects(gateway.createFacade(context).call('sample.read', 'get', {}), {
    code: 'INVALID_SERVICE_RESPONSE',
  });
  assert.equal(getterCalls, 0);
});

test('enforces per-method response size limits', async () => {
  const authority = createCapabilityAuthority();
  const registry = createServiceRegistry();
  const gateway = createHostApiGateway({ registry, capabilityAuthority: authority, maxRequestBytes: 64 });
  const context = authority.createContext({
    appId: 'com.sharpos.notes', appVersion: '1.0.0', runtimeId: 'runtime_0004',
    grantedCapabilities: ['sample.read'],
  });
  gateway.registerService({
    name: 'sample.read', version: 1,
    methods: {
      get: {
        capability: 'sample.read',
        maxBytes: 64,
        maxResponseBytes: 8,
        validateArgs: () => true,
        validateResult: () => true,
        handler: () => ({ value: 'too long' }),
      },
    },
  });

  await assert.rejects(gateway.createFacade(context).call('sample.read', 'get', {}), {
    code: 'RESPONSE_TOO_LARGE',
  });
});
