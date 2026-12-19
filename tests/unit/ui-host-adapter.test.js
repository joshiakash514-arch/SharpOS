import test from 'node:test';
import assert from 'node:assert/strict';

import { createUiHostAdapter } from '../../src/core/ui-host-adapter.js';

test('exposes only approved navigation and preference facades', () => {
  const open = async () => true;
  const getSnapshot = () => ({ theme: 'dark' });
  const subscribe = () => () => {};

  const adapter = createUiHostAdapter({
    navigation: { open },
    preferences: { getSnapshot, subscribe },
  });

  assert.deepEqual(Object.keys(adapter).sort(), ['navigation', 'preferences']);
  assert.equal(adapter.navigation.open, open);
  assert.equal(adapter.preferences.getSnapshot, getSnapshot);
  assert.equal(adapter.preferences.subscribe, subscribe);
  assert.equal(Object.isFrozen(adapter), true);
  assert.equal(Object.isFrozen(adapter.navigation), true);
  assert.equal(Object.isFrozen(adapter.preferences), true);
});

test('supports omitting optional preferences', () => {
  const adapter = createUiHostAdapter({ navigation: { open: async () => true } });
  assert.deepEqual(Object.keys(adapter), ['navigation']);
});

test('rejects missing or malformed navigation and preferences methods', () => {
  assert.throws(() => createUiHostAdapter(), TypeError);
  assert.throws(() => createUiHostAdapter({ navigation: {} }), TypeError);
  assert.throws(() => createUiHostAdapter({
    navigation: { open() {} },
    preferences: { getSnapshot() {} },
  }), TypeError);
});
