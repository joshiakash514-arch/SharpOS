import test from 'node:test';
import assert from 'node:assert/strict';

import { createMiniAppRuntimeManager } from '../../src/core/mini-app-runtime-manager.js';
import { createCapabilityAuthority } from '../../src/core/security/capability-authority.js';

function setup(overrides = {}) {
  const authority = createCapabilityAuthority();
  const revoked = [];
  const originalRevoke = authority.revokeContext;
  const trackedAuthority = Object.freeze({
    ...authority,
    revokeContext(context) { revoked.push(context); return originalRevoke(context); },
  });
  const apps = new Map([
    ['com.sharpos.notes', { id: 'com.sharpos.notes', version: '1.0.0', grantedCapabilities: ['theme.read'] }],
    ['com.sharpos.files', { id: 'com.sharpos.files', version: '1.0.0', grantedCapabilities: [] }],
  ]);
  const events = [];
  let sequence = 0;
  const manager = createMiniAppRuntimeManager({
    getAppDefinition: async (id) => apps.get(id),
    capabilityAuthority: trackedAuthority,
    hostApiGateway: { createFacade: () => Object.freeze({ call: async () => ({}) }) },
    createRuntime: async ({ app }) => ({
      onStart: async () => events.push(`${app.id}:start`),
      onPause: async () => events.push(`${app.id}:pause`),
      onResume: async () => events.push(`${app.id}:resume`),
      onStop: async () => events.push(`${app.id}:stop`),
      onDestroy: async () => events.push(`${app.id}:destroy`),
    }),
    createRuntimeId: () => `runtime_${String(++sequence).padStart(4, '0')}`,
    ...overrides,
  });
  return { manager, events, revoked, apps };
}

test('starts a registered app and exposes a host-owned runtime snapshot', async () => {
  const { manager, events } = setup();
  const result = await manager.start('com.sharpos.notes');
  assert.equal(result.state, 'running');
  assert.equal(manager.foregroundAppId, 'com.sharpos.notes');
  assert.deepEqual(events, ['com.sharpos.notes:start']);
});

test('pauses the previous foreground app and resumes it when selected again', async () => {
  const { manager, events } = setup();
  await manager.start('com.sharpos.notes');
  await manager.start('com.sharpos.files');
  assert.equal(manager.getSnapshot('com.sharpos.notes').state, 'paused');
  assert.equal(manager.foregroundAppId, 'com.sharpos.files');
  await manager.start('com.sharpos.notes');
  assert.equal(manager.getSnapshot('com.sharpos.notes').state, 'running');
  assert.equal(manager.getSnapshot('com.sharpos.files').state, 'paused');
  assert.deepEqual(events, [
    'com.sharpos.notes:start',
    'com.sharpos.notes:pause',
    'com.sharpos.files:start',
    'com.sharpos.files:pause',
    'com.sharpos.notes:resume',
  ]);
});

test('serializes concurrent start requests and avoids duplicate instances', async () => {
  const { manager, events } = setup();
  const results = await Promise.all([
    manager.start('com.sharpos.notes'),
    manager.start('com.sharpos.notes'),
  ]);
  assert.equal(results[0].runtimeId, results[1].runtimeId);
  assert.equal(events.filter((event) => event.endsWith(':start')).length, 1);
});

test('destroys an app whose resume hook fails and restores the prior foreground app', async () => {
  let failResume = false;
  const { manager, events } = setup({
    createRuntime: async ({ app }) => ({
      onStart: async () => events.push(`${app.id}:start`),
      onPause: async () => events.push(`${app.id}:pause`),
      onResume: async () => {
        events.push(`${app.id}:resume`);
        if (app.id === 'com.sharpos.notes' && failResume) throw new Error('resume failed');
      },
      onStop: async () => events.push(`${app.id}:stop`),
      onDestroy: async () => events.push(`${app.id}:destroy`),
    }),
  });

  await manager.start('com.sharpos.notes');
  await manager.start('com.sharpos.files');
  failResume = true;

  await assert.rejects(manager.start('com.sharpos.notes'), /resume failed/);
  assert.equal(manager.getSnapshot('com.sharpos.notes').state, 'stopped');
  assert.equal(manager.getSnapshot('com.sharpos.files').state, 'running');
  assert.equal(manager.foregroundAppId, 'com.sharpos.files');
  assert.deepEqual(events.slice(-5), [
    'com.sharpos.files:pause',
    'com.sharpos.notes:resume',
    'com.sharpos.notes:stop',
    'com.sharpos.notes:destroy',
    'com.sharpos.files:resume',
  ]);
});

test('restores the previous foreground app when runtime ID generation fails', async () => {
  let sequence = 0;
  const { manager, events } = setup({
    createRuntimeId: () => {
      sequence += 1;
      if (sequence === 2) throw new Error('runtime ID generation failed');
      return 'runtime_0001';
    },
  });

  await manager.start('com.sharpos.notes');
  await assert.rejects(
    manager.start('com.sharpos.files'),
    /runtime ID generation failed/,
  );

  assert.equal(manager.getSnapshot('com.sharpos.notes').state, 'running');
  assert.equal(manager.getSnapshot('com.sharpos.files').state, 'stopped');
  assert.equal(manager.foregroundAppId, 'com.sharpos.notes');
  assert.deepEqual(events, [
    'com.sharpos.notes:start',
    'com.sharpos.notes:pause',
    'com.sharpos.notes:resume',
  ]);
});

test('rejects invalid transitions and unknown apps', async () => {
  const { manager } = setup();
  await assert.rejects(manager.resume('com.sharpos.notes'), { code: 'APP_NOT_RUNNING' });
  await assert.rejects(manager.start('com.sharpos.unknown'), { code: 'APP_UNAVAILABLE' });
  await manager.start('com.sharpos.notes');
  await assert.rejects(manager.resume('com.sharpos.notes'), { code: 'INVALID_TRANSITION' });
});

test('revokes the runtime context and remains idempotent on repeated stop', async () => {
  const { manager, revoked, events } = setup();
  await manager.start('com.sharpos.notes');
  await manager.stop('com.sharpos.notes');
  await manager.stop('com.sharpos.notes');
  assert.equal(revoked.length, 1);
  assert.equal(manager.getSnapshot('com.sharpos.notes').state, 'stopped');
  assert.deepEqual(events.slice(-2), ['com.sharpos.notes:stop', 'com.sharpos.notes:destroy']);
});

test('cleans up failed startup and restores the previously foreground app', async () => {
  let fail = false;
  const { manager, events } = setup({
    createRuntime: async ({ app }) => ({
      onStart: async () => { events.push(`${app.id}:start`); if (fail) throw new Error('boot failed'); },
      onPause: async () => events.push(`${app.id}:pause`),
      onResume: async () => events.push(`${app.id}:resume`),
      onDestroy: async () => events.push(`${app.id}:destroy`),
    }),
  });
  await manager.start('com.sharpos.notes');
  fail = true;
  await assert.rejects(manager.start('com.sharpos.files'), /boot failed/);
  assert.equal(manager.foregroundAppId, 'com.sharpos.notes');
  assert.equal(manager.getSnapshot('com.sharpos.notes').state, 'running');
  assert.deepEqual(events.slice(-4), [
    'com.sharpos.notes:pause',
    'com.sharpos.files:start',
    'com.sharpos.files:destroy',
    'com.sharpos.notes:resume',
  ]);
});

test('aborts a timed-out startup hook and revokes its runtime context', async () => {
  let finishStart;
  let startupSignal;
  let destroyed = 0;
  const { manager, revoked } = setup({
    startupTimeoutMs: 5,
    createRuntime: async () => ({
      onStart: ({ signal }) => {
        startupSignal = signal;
        return new Promise((resolve) => { finishStart = resolve; });
      },
      onDestroy: async () => { destroyed += 1; },
    }),
  });

  await assert.rejects(manager.start('com.sharpos.notes'), { code: 'STARTUP_TIMEOUT' });
  assert.equal(startupSignal.aborted, true);
  assert.equal(revoked.length, 1);
  assert.equal(manager.getSnapshot('com.sharpos.notes').state, 'stopped');
  assert.equal(manager.foregroundAppId, null);

  finishStart();
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(destroyed, 1);
  assert.equal(manager.getSnapshot('com.sharpos.notes').state, 'stopped');
});

test('rejects invalid runtime factories and enforces startup timeout', async () => {
  const invalid = setup({ createRuntime: async () => null });
  await assert.rejects(invalid.manager.start('com.sharpos.notes'), { code: 'STARTUP_FAILED' });
  const timeout = setup({
    startupTimeoutMs: 5,
    createRuntime: async () => new Promise(() => {}),
  });
  await assert.rejects(timeout.manager.start('com.sharpos.notes'), { code: 'STARTUP_TIMEOUT' });
});

test('aborts timed-out runtime creation and destroys a runtime that resolves late', async () => {
  let finishCreation;
  let receivedSignal;
  let destroyed = 0;
  const { manager, revoked } = setup({
    startupTimeoutMs: 5,
    createRuntime: ({ signal }) => {
      receivedSignal = signal;
      return new Promise((resolve) => { finishCreation = resolve; });
    },
  });

  await assert.rejects(manager.start('com.sharpos.notes'), { code: 'STARTUP_TIMEOUT' });
  assert.equal(receivedSignal.aborted, true);
  assert.equal(revoked.length, 1);

  finishCreation({
    onDestroy: async () => { destroyed += 1; },
  });
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(destroyed, 1);
  assert.equal(manager.getSnapshot('com.sharpos.notes').state, 'stopped');
});

test('stopAll releases paused and foreground runtimes', async () => {
  const { manager, revoked } = setup();
  await manager.start('com.sharpos.notes');
  await manager.start('com.sharpos.files');
  await manager.stopAll();
  assert.equal(manager.list().length, 0);
  assert.equal(revoked.length, 2);
});


test('a failed pause hook leaves the current app running and foreground', async () => {
  const { manager, events } = setup({
    createRuntime: async ({ app }) => ({
      onStart: async () => events.push(`${app.id}:start`),
      onPause: async () => {
        events.push(`${app.id}:pause`);
        if (app.id === 'com.sharpos.notes') throw new Error('pause failed');
      },
      onDestroy: async () => events.push(`${app.id}:destroy`),
    }),
  });

  await manager.start('com.sharpos.notes');
  await assert.rejects(manager.start('com.sharpos.files'), /pause failed/);

  assert.equal(manager.foregroundAppId, 'com.sharpos.notes');
  assert.equal(manager.getSnapshot('com.sharpos.notes').state, 'running');
  assert.equal(manager.getSnapshot('com.sharpos.files').state, 'stopped');
  assert.deepEqual(events, ['com.sharpos.notes:start', 'com.sharpos.notes:pause']);
});

test('stop revokes and removes an app even when its stop hook fails', async () => {
  const { manager, events, revoked } = setup({
    createRuntime: async ({ app }) => ({
      onStart: async () => events.push(`${app.id}:start`),
      onStop: async () => {
        events.push(`${app.id}:stop`);
        throw new Error('stop failed');
      },
      onDestroy: async () => events.push(`${app.id}:destroy`),
    }),
  });

  await manager.start('com.sharpos.notes');
  await assert.rejects(manager.stop('com.sharpos.notes'), AggregateError);

  assert.equal(manager.getSnapshot('com.sharpos.notes').state, 'stopped');
  assert.equal(manager.foregroundAppId, null);
  assert.equal(manager.list().length, 0);
  assert.equal(revoked.length, 1);
  assert.deepEqual(events, [
    'com.sharpos.notes:start',
    'com.sharpos.notes:stop',
    'com.sharpos.notes:destroy',
  ]);
});

test('stopAll continues cleaning other apps after one app cleanup fails', async () => {
  const { manager, events, revoked } = setup({
    createRuntime: async ({ app }) => ({
      onStart: async () => events.push(`${app.id}:start`),
      onStop: async () => {
        events.push(`${app.id}:stop`);
        if (app.id === 'com.sharpos.files') throw new Error('files stop failed');
      },
      onDestroy: async () => events.push(`${app.id}:destroy`),
    }),
  });

  await manager.start('com.sharpos.notes');
  await manager.start('com.sharpos.files');
  await assert.rejects(manager.stopAll(), AggregateError);

  assert.equal(manager.list().length, 0);
  assert.equal(manager.foregroundAppId, null);
  assert.equal(revoked.length, 2);
  assert.deepEqual(events.slice(-4), [
    'com.sharpos.files:stop',
    'com.sharpos.files:destroy',
    'com.sharpos.notes:stop',
    'com.sharpos.notes:destroy',
  ]);
});
