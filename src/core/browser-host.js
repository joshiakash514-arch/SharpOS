import { createHostApplication } from './host-application.js';
import { createHostPlatform } from './host-platform.js';
import { bootstrapHost } from './bootstrap.js';

let runtimeSequence = 0;

function createRuntimeId() {
  runtimeSequence += 1;
  return `host_runtime_${String(runtimeSequence).padStart(8, '0')}`;
}

/**
 * Creates the browser/Capacitor host application using the existing Core
 * composition. Product UI is intentionally not imported here; the default
 * mount is a temporary Core status surface until the UI workstream is ready.
 */
export function createBrowserHostApplication({ root, mountUi = bootstrapHost } = {}) {
  if (typeof mountUi !== 'function') {
    throw new TypeError('A trusted host UI mount function is required.');
  }

  return createHostApplication({
    root,
    createPlatform: () => createHostPlatform({
      builtInApps: [],
      createRuntime: () => {
        throw new Error('No built-in mini-app runtime is registered.');
      },
      createRuntimeId,
    }),
    mountUi: (mountRoot, { host }) => mountUi(mountRoot, { host }),
  });
}
