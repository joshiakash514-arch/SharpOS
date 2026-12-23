import test from 'node:test';
import assert from 'node:assert/strict';

import { createBrowserHostApplication } from '../../src/core/browser-host.js';

function createLoadingExperience(events = []) {
  let settled = false;
  return {
    finished: Promise.resolve({ status: 'completed' }),
    cancel: () => {
      if (settled) return;
      settled = true;
      events.push('loading:cancel');
    },
    complete: () => {
      if (settled) return;
      settled = true;
      events.push('loading:complete');
    },
  };
}

test('connects the browser application and waits for loading experience before readiness', async () => {
  const events = [];
  let receivedRoot;
  let receivedHost;
  const root = {};

  const application = createBrowserHostApplication({
    root,
    mountUi: (mountRoot, { host }) => {
      receivedRoot = mountRoot;
      receivedHost = host;
      events.push('ui:mount');
      return () => events.push('ui:destroy');
    },
    startLoadingExperience: () => {
      events.push('loading:start');
      return createLoadingExperience(events);
    },
  });

  await application.ready;

  assert.equal(application.state, 'ready');
  assert.equal(receivedRoot, root);
  assert.equal(typeof receivedHost.navigation.open, 'function');
  assert.deepEqual(events, ['ui:mount', 'loading:start', 'loading:complete']);

  const result = await receivedHost.navigation.open('settings.root');
  assert.equal(result.status, 'accepted');

  await application.destroy();

  assert.deepEqual(events, [
    'ui:mount',
    'loading:start',
    'loading:complete',
    'ui:destroy',
    'loading:cancel',
  ]);
  assert.equal(application.state, 'cancelled');
});

test('does not expose internal platform services through the UI adapter', async () => {
  let receivedHost;
  const application = createBrowserHostApplication({
    root: {},
    mountUi: (_root, { host }) => {
      receivedHost = host;
      return () => {};
    },
    startLoadingExperience: () => createLoadingExperience(),
  });

  await application.ready;

  assert.deepEqual(Object.keys(receivedHost), ['navigation']);
  assert.equal('destroy' in receivedHost, false);
  assert.equal('capabilityAuthority' in receivedHost, false);
  assert.equal('runtimeManager' in receivedHost, false);

  await application.destroy();
});

test('validates trusted UI and loading-experience dependencies', () => {
  assert.throws(
    () => createBrowserHostApplication({ root: {}, mountUi: null }),
    /trusted host UI mount function is required/,
  );
  assert.throws(
    () => createBrowserHostApplication({ root: {}, startLoadingExperience: null }),
    /trusted loading-experience factory is required/,
  );
});

test('cancels the loading experience when host initialization fails', async () => {
  const events = [];
  const application = createBrowserHostApplication({
    root: {},
    mountUi: () => {
      throw new Error('UI mount failed');
    },
    startLoadingExperience: () => {
      events.push('loading:start');
      return createLoadingExperience(events);
    },
  });

  await assert.rejects(application.ready, /UI mount failed/);
  assert.equal(application.state, 'failed');
  assert.deepEqual(events, []);
  await application.destroy();
});
