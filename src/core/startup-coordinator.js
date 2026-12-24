/**
 * Coordinates the startup gate between essential host initialization and the
 * selected loading experience. Neither task can expose Home on its own.
 *
 * The renderer reports completion through its returned promise; this module
 * deliberately does not guess animation duration or use a fixed timeout.
 * Each attempt receives an AbortSignal so the losing startup task can stop
 * when its peer fails or the whole startup is cancelled.
 */
export function createStartupCoordinator({
  initialize,
  playLoadingExperience,
  onReady,
  onError = () => {},
} = {}) {
  if (typeof initialize !== 'function') {
    throw new TypeError('An essential host initializer is required.');
  }
  if (typeof playLoadingExperience !== 'function') {
    throw new TypeError('A loading-experience runner is required.');
  }
  if (typeof onReady !== 'function') {
    throw new TypeError('A startup-ready handler is required.');
  }
  if (typeof onError !== 'function') {
    throw new TypeError('A startup-error handler must be a function.');
  }

  let state = 'idle';
  let attempt = 0;
  let activeAttempt = 0;
  let activeController = null;
  let startPromise = null;

  async function runAttempt(currentAttempt) {
    const controller = new AbortController();
    activeController = controller;
    state = 'starting';

    try {
      // Start both jobs before awaiting either one. The animation's completion
      // promise is the renderer's signal, not a guessed duration.
      const context = Object.freeze({
        attempt: currentAttempt,
        signal: controller.signal,
      });
      const initialization = Promise.resolve().then(() => initialize(context));
      const loadingExperience = Promise.resolve().then(() => playLoadingExperience(context));

      const [hostContext] = await Promise.all([
        initialization,
        loadingExperience,
      ]);

      if (activeAttempt !== currentAttempt || controller.signal.aborted || state === 'cancelled') {
        return Object.freeze({ status: 'cancelled', attempt: currentAttempt });
      }

      state = 'ready';
      await onReady(hostContext, { attempt: currentAttempt });
      return Object.freeze({ status: 'ready', attempt: currentAttempt });
    } catch (error) {
      if (activeAttempt !== currentAttempt || controller.signal.aborted || state === 'cancelled') {
        return Object.freeze({ status: 'cancelled', attempt: currentAttempt });
      }

      controller.abort(error);
      state = 'failed';
      await onError(error, { attempt: currentAttempt });
      throw error;
    } finally {
      if (activeController === controller) activeController = null;
    }
  }

  function start() {
    if (state === 'cancelled') {
      return Promise.reject(new Error('A cancelled startup coordinator cannot be restarted.'));
    }
    if (startPromise) return startPromise;

    attempt += 1;
    activeAttempt = attempt;
    startPromise = runAttempt(attempt);
    return startPromise;
  }

  function retry() {
    if (state !== 'failed') {
      return Promise.reject(new Error('Startup can only be retried after a failed attempt.'));
    }

    startPromise = null;
    return start();
  }

  function cancel() {
    if (state === 'cancelled') return;
    activeAttempt += 1;
    state = 'cancelled';
    activeController?.abort(new Error('Startup was cancelled.'));
  }

  return Object.freeze({
    start,
    retry,
    cancel,
    get state() {
      return state;
    },
    get attempt() {
      return attempt;
    },
  });
}
