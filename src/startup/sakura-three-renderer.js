import { createSakuraStartup } from "./sakura-startup.js";

// Adapt the uploaded scene API to the host renderer lifecycle.
export function createSakuraThreeRenderer({
  canvas,
  quality = "medium",
  reducedMotion = false,
  seed = 1717,
  onStage,
  onComplete
} = {}) {
  // The uploaded scene currently has one authored quality profile.
  void quality;
  const scene = createSakuraStartup({ canvas, onStage, onComplete, reducedMotion, seed });
  return {
    get duration() { return scene.duration; },
    start: () => scene.start(),
    stop: () => scene.stop(),
    replay: () => scene.replay(),
    seek: (seconds) => scene.seek(seconds),
    resize: () => {},
    dispose: () => scene.dispose()
  };
}
