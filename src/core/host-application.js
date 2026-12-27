import { createHostRuntime } from './host-runtime.js';

/**
 * Composes the platform and UI into one application lifecycle.
 *
 * The platform factory and UI mount function are trusted host-owned modules.
 * The UI receives only the branded adapter plus a lifecycle cleanup registrar.
 * This module does not import product UI code or create mini-app contexts.
 */
export function createHostApplication({ root, createPlatform, mountUi } = {}) {
  if (root === null || (typeof root !== 'object' && typeof root !== 'function')) {
    throw new TypeError('A host root element is required.');
  }
  if (typeof createPlatform !== 'function') {
    throw new TypeError('A trusted host platform factory is required.');
  }
  if (typeof mountUi !== 'function') {
    throw new TypeError('A host UI mount function is required.');
  }

  const runtime = createHostRuntime({
    initialize: async ({ registerCleanup }) => {
      const platform = await createPlatform();

      if (platform === null || typeof platform !== 'object' ||
          typeof platform.destroy !== 'function' ||
          platform.uiHost === null || typeof platform.uiHost !== 'object') {
        throw new TypeError('The platform factory must return uiHost and destroy().');
      }

      // Register platform cleanup first so UI cleanup runs before it.
      registerCleanup(() => platform.destroy());

      const disposeUi = await mountUi(root, Object.freeze({
        host: platform.uiHost,
        // UI code can register rollback before performing fallible mount work.
        registerCleanup,
      }));

      if (typeof disposeUi !== 'function') {
        throw new TypeError('The UI mount function must return a cleanup function.');
      }

      registerCleanup(disposeUi);
      return platform.uiHost;
    },
  });

  return Object.freeze({
    ready: runtime.ready,
    destroy: runtime.destroy,
    get state() {
      return runtime.state;
    },
  });
}
