export function registerNativeBackButton({
  isNativePlatform,
  addListener,
  exitApp,
  onBack,
  onError = error => console.error("Native Back-button registration failed.", error)
}) {
  if (!isNativePlatform) return () => {};

  let disposed = false;
  let registration = null;

  function remove(handle) {
    if (typeof handle?.remove !== "function") return;
    try {
      Promise.resolve(handle.remove()).catch(onError);
    } catch (error) {
      onError(error);
    }
  }

  Promise.resolve()
    .then(() => addListener("backButton", () => {
      try {
        if (onBack() !== true) void exitApp();
      } catch (error) {
        onError(error);
      }
    }))
    .then(handle => {
      if (disposed) remove(handle);
      else registration = handle;
    })
    .catch(onError);

  return () => {
    if (disposed) return;
    disposed = true;
    remove(registration);
    registration = null;
  };
}
