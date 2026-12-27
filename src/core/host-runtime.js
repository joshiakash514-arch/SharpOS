import { isUiHostAdapter } from './ui-host-adapter.js';

/**
 * Owns host initialization and teardown while exposing only a narrow,
 * readiness-gated adapter to the UI composition layer.
 *
 * This is lifecycle plumbing, not the Host API gateway. The initializer must
 * return the explicitly approved UI-facing adapter; never return registries,
 * capability authorities, native plugin handles, or service implementations.
 */
export function createHostRuntime({ initialize } = {}) {
  if (typeof initialize !== 'function') {
    throw new TypeError('A host initializer function is required.');
  }

  let state = 'starting';
  let destroyPromise;
  const cleanupHandlers = [];
  let acceptingCleanup = true;

  function registerCleanup(handler) {
    if ((!['starting', 'stopping'].includes(state)) || !acceptingCleanup || typeof handler !== 'function') {
      throw new TypeError('Cleanup handlers can only be registered during startup.');
    }
    cleanupHandlers.push(handler);
  }

  async function runCleanup() {
    const errors = [];
    for (const cleanup of cleanupHandlers.reverse()) {
      try {
        await cleanup();
      } catch (error) {
        errors.push(error);
      }
    }
    cleanupHandlers.length = 0;

    if (errors.length) {
      throw new AggregateError(errors, 'One or more host cleanup operations failed.');
    }
  }

  const ready = Promise.resolve()
    .then(async () => {
      try {
        return await initialize(Object.freeze({ registerCleanup }));
      } finally {
        acceptingCleanup = false;
      }
    })
    .then((uiHost) => {
      if (!isUiHostAdapter(uiHost)) {
        throw new TypeError('Host initialization must return a host-issued UI adapter.');
      }
      if (state === 'stopping') {
        throw Object.assign(new Error('Host startup was cancelled.'), {
          name: 'HostRuntimeError',
          code: 'STARTUP_CANCELLED',
        });
      }
      state = 'ready';
      return Object.freeze(uiHost);
    })
    .catch(async (error) => {
      state = 'failed';
      try {
        await runCleanup();
      } catch (cleanupError) {
        throw new AggregateError([error, cleanupError], 'Host startup and cleanup failed.');
      }
      throw error;
    });

  function destroy() {
    if (destroyPromise) return destroyPromise;
    if (state === 'stopped') return Promise.resolve();

    state = 'stopping';
    destroyPromise = (async () => {
      try {
        await ready;
      } catch {
        // Startup failure already triggers cleanup in the ready rejection path.
        if (state === 'failed') {
          state = 'stopped';
          return;
        }
      }

      try {
        await runCleanup();
      } finally {
        state = 'stopped';
      }
    })();
    return destroyPromise;
  }

  return Object.freeze({
    ready,
    destroy,
    get state() {
      return state;
    },
  });
}
