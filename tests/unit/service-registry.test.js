import test from 'node:test';
import assert from 'node:assert/strict';

import { createServiceRegistry } from '../../src/core/services/service-registry.js';

test('registers and resolves a versioned service method', () => {
  const registry = createServiceRegistry();
  const handler = async (value) => ({ value });

  const contract = registry.register({
    name: 'storage.local',
    version: 1,
    methods: { get: handler },
  });

  assert.equal(contract.name, 'storage.local');
  assert.equal(contract.version, 1);
  assert.deepEqual(contract.methods, ['get']);
  assert.equal(registry.resolve('storage.local', 'get', 1), handler);
});

test('does not expose handlers through service descriptions', () => {
  const registry = createServiceRegistry();

  registry.register({
    name: 'theme.read',
    version: 1,
    methods: { getCurrent: () => ({ theme: 'default' }) },
  });

  const [description] = registry.describe();

  assert.deepEqual(description, {
    name: 'theme.read',
    version: 1,
    methods: ['getCurrent'],
  });
  assert.equal(Object.isFrozen(description), true);
  assert.equal(Object.isFrozen(description.methods), true);
  assert.equal(Object.isFrozen(registry.describe()), true);
});

test('rejects duplicate service registration without replacing the original handler', () => {
  const registry = createServiceRegistry();
  const original = () => 'original';

  registry.register({
    name: 'navigation.routes',
    version: 1,
    methods: { open: original },
  });

  assert.throws(
    () => registry.register({
      name: 'navigation.routes',
      version: 1,
      methods: { open: () => 'replacement' },
    }),
    { name: 'ServiceRegistryError', code: 'ALREADY_REGISTERED' },
  );

  assert.equal(registry.resolve('navigation.routes', 'open'), original);
});

test('rejects unknown services, methods, and unsupported versions', () => {
  const registry = createServiceRegistry();

  registry.register({
    name: 'notifications.show',
    version: 1,
    methods: { show: () => true },
  });

  assert.throws(
    () => registry.resolve('missing.service', 'run'),
    { code: 'SERVICE_NOT_FOUND' },
  );
  assert.throws(
    () => registry.resolve('notifications.show', 'missing'),
    { code: 'METHOD_NOT_FOUND' },
  );
  assert.throws(
    () => registry.resolve('notifications.show', 'show', 2),
    { code: 'VERSION_MISMATCH' },
  );
});

test('rejects malformed service definitions and method handlers', () => {
  const registry = createServiceRegistry();

  assert.throws(() => registry.register(null), TypeError);
  assert.throws(() => registry.register({
    name: 'InvalidName',
    version: 1,
    methods: { run: () => true },
  }), TypeError);
  assert.throws(() => registry.register({
    name: 'sample.service',
    version: 0,
    methods: { run: () => true },
  }), TypeError);
  assert.throws(() => registry.register({
    name: 'sample.service',
    version: 1,
    methods: { run: 'not-a-handler' },
  }), TypeError);
});
