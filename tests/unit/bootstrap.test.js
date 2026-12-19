import test from 'node:test';
import assert from 'node:assert/strict';

import { bootstrapHost } from '../../src/core/bootstrap.js';

class FakeElement {
  constructor(tagName) {
    this.tagName = tagName;
    this.children = [];
    this.attributes = {};
    this.className = '';
    this.textContent = '';
    this.id = '';
  }

  setAttribute(name, value) {
    this.attributes[name] = value;
  }

  append(...elements) {
    this.children.push(...elements);
  }

  replaceChildren(...elements) {
    this.children = elements;
  }
}

globalThis.HTMLElement = FakeElement;
globalThis.document = {
  createElement: (tagName) => new FakeElement(tagName),
};

test('mounts an accessible scaffold without claiming runtime services are ready', () => {
  const root = new FakeElement('div');

  bootstrapHost(root);

  assert.equal(root.children.length, 1);

  const [shell] = root.children;
  assert.equal(shell.tagName, 'main');
  assert.equal(shell.attributes['aria-labelledby'], 'host-title');
  assert.equal(shell.children[1].textContent, 'SharpOS');
  assert.match(shell.children[3].textContent, /not implemented yet/);
});

test('rejects a missing or invalid host root', () => {
  assert.throws(() => bootstrapHost(null), {
    name: 'TypeError',
    message: 'A valid host root element is required.',
  });
});
