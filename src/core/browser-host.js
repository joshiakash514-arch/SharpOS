import { createHostApplication } from './host-application.js';
import { createHostPlatform } from './host-platform.js';
import { bootstrapHost } from './bootstrap.js';
import { createStartupCoordinator } from './startup-coordinator.js';
import { createSakuraLoadingExperience } from './sakura-loading-experience.js';

let runtimeSequence = 0;

function createRuntimeId() {
  runtimeSequence += 1;
  return `host_runtime_${String(runtimeSequence).padStart(8, '0')}`;
}

/**
 * Composes the Core host and gates readiness on platform initialization plus
 * the replaceable loading experience. Product UI remains a separate workstream.
 */
export function createBrowserHostApplication({
  root,
  mountUi = bootstrapHost,
  startLoadingExperience = createSakuraLoadingExperience,
} = {}) {
  if (typeof mountUi !== 'function') {
    throw new TypeError('A trusted host UI mount function is required.');
  }
  if (typeof startLoadingExperience !== 'function') {
    throw new TypeError('A trusted loading-experience factory is required.');
  }

  let loadingExperience;
  let resolveLoadingExperience;
  const loadingExperienceReady = new Promise((resolve) => {
    resolveLoadingExperience = resolve;
  });

  const application = createHostApplication({
    root,
    createPlatform: () => createHostPlatform({
      builtInApps: [],
      createRuntime: () => {
        throw new Error('No built-in mini-app runtime is registered.');
      },
      createRuntimeId,
    }),
    mountUi: async (mountRoot, { host, registerCleanup }) => {
      const disposeUi = await mountUi(mountRoot, { host });
      if (typeof disposeUi !== 'function') {
        throw new TypeError('The host UI mount must return a cleanup function.');
      }

      try {
        loadingExperience = startLoadingExperience({ root: mountRoot });
        if (!loadingExperience ||
            !loadingExperience.finished ||
            typeof loadingExperience.cancel !== 'function' ||
            typeof loadingExperience.complete !== 'function') {
          throw new TypeError('The loading experience must expose finished, cancel(), and complete().');
        }
        resolveLoadingExperience(loadingExperience);
      } catch (error) {
        disposeUi();
        throw error;
      }

      registerCleanup(() => loadingExperience?.cancel());
      return disposeUi;
    },
  });

  const startup = createStartupCoordinator({
    initialize: () => application.ready,
    playLoadingExperience: async () => {
      const experience = await loadingExperienceReady;
      return experience.finished;
    },
    onReady: () => loadingExperience?.complete(),
    onError: () => loadingExperience?.cancel(),
  });

  const ready = startup.start();

  return Object.freeze({
    ready,
    destroy: async () => {
      startup.cancel();
      loadingExperience?.cancel();
      await application.destroy();
    },
    get state() {
      return startup.state;
    },
  });
}
