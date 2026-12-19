import { createSakuraThreeRenderer } from "./sakura-three-renderer.js";
import { createSakuraCanvasRenderer } from "./sakura-canvas-renderer.js";

export function createSakuraRenderer({ canvas, fallbackCanvas, quality = "auto", reducedMotion = false } = {}) {
  try {
    const renderer = createSakuraThreeRenderer({ canvas, quality, reducedMotion });
    if (fallbackCanvas) fallbackCanvas.hidden = true;
    return renderer;
  } catch (error) {
    if (!fallbackCanvas) throw error;
    canvas.hidden = true;
    fallbackCanvas.hidden = false;
    const renderer = createSakuraCanvasRenderer({ canvas: fallbackCanvas, quality, reducedMotion });
    return {
      ...renderer,
      mode: "canvas-fallback",
      fallbackReason: error instanceof Error ? error.message : "WebGL unavailable"
    };
  }
}
