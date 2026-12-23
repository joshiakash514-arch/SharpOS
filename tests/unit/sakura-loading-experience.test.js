import test from 'node:test';
import assert from 'node:assert/strict';

import { createSakuraLoadingExperience } from '../../src/core/sakura-loading-experience.js';

class FakeElement {
  constructor(tagName) {
    this.tagName = tagName;
    this.children = [];
    this.attributes = {};
    this.listeners = new Map();
    this.removed = false;
    this.className = '';
    this.textContent = '';
  }

  setAttribute(name, value) {
    this.attributes[name] = value;
  }

  append(...elements) {
    this.children.push(...elements);
  }

  addEventListener(name, listener) {
    this.listeners.set(name, listener);
  }

  removeEventListener(name) {
    this.listeners.delete(name);
  }

  remove() {
    this.removed = true;
  }

  dispatch(name, event) {
    this.listeners.get(name)?.(event);
  }
}

function createDocument() {
  return {
    createElement: (tagName) => new FakeElement(tagName),
  };
}

test('mounts an accessible Sakura loading layer and completes on renderer animationend', async () => {
  const root = new FakeElement('main');
  const experience = createSakuraLoadingExperience({
    root,
    documentRef: createDocument(),
  });

  assert.equal(root.children.length, 1);
  const [overlay] = root.children;
  assert.equal(overlay.attributes.role, 'status');
  assert.equal(overlay.attributes['aria-label'], 'SharpOS is starting');

  const [mark] = overlay.children;
  assert.equal(mark.children.length, 5);
  mark.dispatch('animationend', { target: mark });

  assert.deepEqual(await experience.finished, { status: 'completed' });
  assert.equal(mark.listeners.has('animationend'), false);
});

test('cancels the loading experience without waiting for an animation event', async () => {
  const root = new FakeElement('main');
  const experience = createSakuraLoadingExperience({
    root,
    documentRef: createDocument(),
  });

  const [overlay] = root.children;
  experience.cancel();

  assert.deepEqual(await experience.finished, { status: 'cancelled' });
  assert.equal(overlay.removed, true);
});
