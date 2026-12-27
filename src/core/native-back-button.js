/**
 * Connects a native Android Back event to a host-owned Back handler.
 *
 * Capacitor is deliberately injected by the caller so the Core package stays
 * testable in browsers and does not depend directly on a native plugin.
 */
export function registerNativeBackButton({
  isNativePlatform,
  addListener,
  exitApp,
  onBack,
  onError = error => console.error('Native Back-button handling failed.', error),
} = {}) {
  if (isNativePlatform !== true) return () => {};

  for (const [name, handler] of Object.entries({ addListener, exitApp, onBack, onError })) {
    if (typeof handler !== 'function') {
      throw new TypeError(`${name} must be a function on native platforms.`);
    }
  }

  let disposed = false;
  let registration = null;

  function report(error) {
    try {
      onError(error);
    } catch {
      // Error reporting must not break native event dispatch.
    }
  }

  function remove(handle) {
    if (typeof handle?.remove !== 'function') return;
    try {
      Promise.resolve(handle.remove()).catch(report);
    } catch (error) {
      report(error);
    }
  }

  async function handleBack() {
    if (disposed) return;
    try {
      const handled = await onBack();
      if (!disposed && handled !== true) {
        await exitApp();
      }
    } catch (error) {
      report(error);
    }
  }

  Promise.resolve()
    .then(() => addListener('backButton', handleBack))
    .then(handle => {
      if (disposed) remove(handle);
      else registration = handle;
    })
    .catch(report);

  return () => {
    if (disposed) return;
    disposed = true;
    remove(registration);
    registration = null;
  };
}
