import { createSakuraThreeRenderer } from "./sakura-three-renderer.js";
import { createSakuraCanvasRenderer } from "./sakura-canvas-renderer.js";

export function createSakuraRenderer({ canvas, fallbackCanvas, quality = "auto", reducedMotion = false, seed = 1717, onStage } = {}) {
  if (!canvas) throw new TypeError("Sakura renderer requires a WebGL canvas.");
  let renderer;
  let mode = "webgl";
  let resolveCompletion = null;
  let started = false;
  let destroyed = false;
  const complete = () => {
    if (!resolveCompletion) return;
    const resolve = resolveCompletion;
    resolveCompletion = null;
    resolve();
  };
  const options = { canvas, quality: quality === "auto" ? "medium" : quality, reducedMotion, seed, onStage, onComplete: complete };
  try {
    renderer = createSakuraThreeRenderer(options);
    if (fallbackCanvas) fallbackCanvas.hidden = true;
  } catch (error) {
    if (!fallbackCanvas) throw error;
    mode = "canvas-fallback";
    canvas.hidden = true;
    fallbackCanvas.hidden = false;
    renderer = createSakuraCanvasRenderer({ ...options, canvas: fallbackCanvas, quality: quality === "auto" ? "low" : quality });
  }
  return {
    get duration() { return renderer.duration; },
    get mode() { return mode; },
    resize: (...args) => renderer.resize?.(...args),
    start() {
      if (destroyed) return Promise.reject(new Error("Sakura renderer has been disposed."));
      if (started) return Promise.resolve();
      started = true;
      return new Promise((resolve, reject) => {
        resolveCompletion = resolve;
        try { renderer.start(); }
        catch (error) { resolveCompletion = null; reject(error); }
      });
    },
    stop() { renderer.stop?.(); complete(); },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      renderer.stop?.();
      renderer.dispose?.();
      complete();
    }
  };
}
