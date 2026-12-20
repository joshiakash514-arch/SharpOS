import test from 'node:test';
import assert from 'node:assert/strict';

import { createCapabilityAuthority } from '../../src/core/security/capability-authority.js';
import { createNavigationService } from '../../src/core/services/navigation-service.js';

function createFixture(options = {}) {
  const authority = createCapabilityAuthority();
  const context = authority.createContext({
    appId: 'com.sharpos.notes',
    appVersion: '1.0.0',
    runtimeId: 'runtime_notes_123',
    grantedCapabilities: options.grants ?? ['navigation.open'],
  });
  const calls = [];
  const service = createNavigationService({
    capabilityAuthority: authority,
    routes: options.routes ?? [{ id: 'settings.appearance' }],
    dispatch: async (request) => calls.push(request),
    ...(options.maxParamsBytes === undefined ? {} : { maxParamsBytes: options.maxParamsBytes }),
  });
  return { authority, context, calls, service };
}

test('opens only a registered route using a host-issued authorized runtime', async () => {
  const { context, calls, service } = createFixture();
  const facade = service.createFacade(context);

  const result = await facade.open('settings.appearance', { tab: 'themes' });

  assert.deepEqual(result, { status: 'accepted', routeId: 'settings.appearance' });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].caller.appId, 'com.sharpos.notes');
  assert.deepEqual(JSON.parse(JSON.stringify(calls[0].params)), { tab: 'themes' });
  assert.equal(Object.isFrozen(calls[0]), true);
  assert.equal(Object.isFrozen(calls[0].params), true);
});

test('rejects unregistered routes and malformed route IDs', async () => {
  const { context, service } = createFixture();
  const facade = service.createFacade(context);

  await assert.rejects(facade.open('https://example.com'), { code: 'INVALID_ARGUMENT' });
  await assert.rejects(facade.open('admin.root'), { code: 'ROUTE_NOT_FOUND' });
});

test('checks the navigation capability at facade creation and on every request', async () => {
  const { authority, context, service } = createFixture();
  const facade = service.createFacade(context);

  assert.equal(authority.revokeCapability(context, 'navigation.open'), true);
  await assert.rejects(facade.open('settings.appearance'), { code: 'CAPABILITY_DENIED' });
  assert.throws(
    () => service.createFacade({ app: { id: 'com.fake', version: '1.0.0' } }),
    { code: 'INVALID_RUNTIME_CONTEXT' },
  );
});

test('enforces per-route app allowlists', async () => {
  const { context, service, calls } = createFixture({
    routes: [{ id: 'settings.appearance', allowedAppIds: ['com.sharpos.settings'] }],
  });

  await assert.rejects(
    service.createFacade(context).open('settings.appearance'),
    { code: 'ROUTE_DENIED' },
  );
  assert.equal(calls.length, 0);
});

test('validates route-specific parameters before dispatch', async () => {
  const { context, service, calls } = createFixture({
    routes: [{
      id: 'notes.open',
      validateParams: (params) => typeof params.noteId === 'string',
    }],
  });

  await assert.rejects(
    service.createFacade(context).open('notes.open', { noteId: 42 }),
    { code: 'INVALID_ARGUMENT' },
  );
  assert.equal(calls.length, 0);
});

test('rejects non-JSON, cyclic, reserved-key, deeply nested, and oversized parameters', async () => {
  const { context, service } = createFixture({ maxParamsBytes: 64 });
  const facade = service.createFacade(context);
  const cyclic = {};
  cyclic.self = cyclic;

  await assert.rejects(facade.open('settings.appearance', { callback() {} }), { code: 'INVALID_ARGUMENT' });
  await assert.rejects(facade.open('settings.appearance', cyclic), { code: 'INVALID_ARGUMENT' });
  await assert.rejects(facade.open('settings.appearance', JSON.parse('{"__proto__":{"polluted":true}}')), { code: 'INVALID_ARGUMENT' });
  await assert.rejects(facade.open('settings.appearance', { text: 'x'.repeat(100) }), { code: 'PAYLOAD_TOO_LARGE' });
  await assert.rejects(facade.open('settings.appearance', { nested: { nested: { nested: { nested: { nested: { nested: { nested: { nested: { tooDeep: true } } } } } } } }), { code: 'INVALID_ARGUMENT' });
});

test('rejects invalid route catalogues and exposes only route IDs', () => {
  const { service } = createFixture();
  assert.deepEqual(service.listRoutes(), ['settings.appearance']);
  assert.equal(Object.isFrozen(service.listRoutes()), true);

  const authority = createCapabilityAuthority();
  assert.throws(() => createNavigationService({
    capabilityAuthority: authority,
    routes: [{ id: 'bad route' }],
    dispatch() {},
  }), TypeError);
  assert.throws(() => createNavigationService({
    capabilityAuthority: authority,
    routes: [{ id: 'same' }, { id: 'same' }],
    dispatch() {},
  }), TypeError);
});
