/**
 * Explicit no-op readiness adapter for the browser-only Product UI preview.
 * Production startup must inject the real host readiness promise instead.
 */
export function createBrowserPreviewHost() {
  return Object.freeze({
    ready: Promise.resolve(Object.freeze({
      status: "ready",
      environment: "browser-preview"
    }))
  });
}
