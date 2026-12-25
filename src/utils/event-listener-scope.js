export function createEventListenerScope() {
  const registrations = [];
  let disposed = false;

  return Object.freeze({
    add(target, type, listener, options) {
      if (disposed) return false;
      target.addEventListener(type, listener, options);
      registrations.push({ target, type, listener, options });
      return true;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (let index = registrations.length - 1; index >= 0; index -= 1) {
        const { target, type, listener, options } = registrations[index];
        target.removeEventListener(type, listener, options);
      }
      registrations.length = 0;
    }
  });
}
