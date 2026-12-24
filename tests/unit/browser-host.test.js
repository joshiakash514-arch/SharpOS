import test from 'node:test';
import assert from 'node:assert/strict';

import { createBrowserHostApplication } from '../../src/core/browser-host.js';

test('connects the browser application to the composed Core host platform', async () => {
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
  });

  await application.ready;

  assert.equal(application.state, 'ready');
  assert.equal(receivedRoot, root);
  assert.equal(typeof receivedHost.navigation.open, 'function');

  const result = await receivedHost.navigation.open('settings.root');
  assert.deepEqual(result.current, { routeId: 'settings.root', params: {} });

  await application.destroy();

  assert.deepEqual(events, ['ui:mount', 'ui:destroy']);
  assert.equal(application.state, 'stopped');
});

test('does not expose internal platform services through the UI adapter', async () => {
  let receivedHost;
  const application = createBrowserHostApplication({
    root: {},
    mountUi: (_root, { host }) => {
      receivedHost = host;
      return () => {};
    },
  });

  await application.ready;

  assert.deepEqual(Object.keys(receivedHost), ['contractVersion', 'availability', 'navigation', 'preferences']);
  assert.equal('destroy' in receivedHost, false);
  assert.equal('capabilityAuthority' in receivedHost, false);
  assert.equal('runtimeManager' in receivedHost, false);

  await application.destroy();
});

test('validates the trusted UI mount dependency', () => {
  assert.throws(
    () => createBrowserHostApplication({ root: {}, mountUi: null }),
    /trusted host UI mount function is required/,
  );
});
