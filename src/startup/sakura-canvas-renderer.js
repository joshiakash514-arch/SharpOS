/**
 * Lightweight Canvas 2D Sakura fallback renderer.
 *
 * This is the renderer adapter's first implementation. A future Three.js
 * renderer can implement the same start/stop/destroy contract.
 */
export function createSakuraCanvasRenderer({ canvas, quality = "auto", reducedMotion = false } = {}) {
  if (!canvas || typeof canvas.getContext !== "function") {
    throw new TypeError("Sakura renderer requires a canvas element.");
  }

  const context = canvas.getContext("2d");
  if (!context) {
    return {
      mode: "static",
      start: () => Promise.resolve(),
      stop: () => {},
      destroy: () => {}
    };
  }

  const particleCount = quality === "high" ? 32 : quality === "low" ? 10 : 20;
  let frameId = null;
  let startedAt = 0;
  let resolveRun = null;
  let running = false;

  function dimensions() {
    const bounds = canvas.getBoundingClientRect();
    const width = Math.max(1, bounds.width || canvas.clientWidth || 320);
    const height = Math.max(1, bounds.height || canvas.clientHeight || 320);
    const scale = Math.min(typeof window === "undefined" ? 1 : window.devicePixelRatio || 1, 1.5);
    const pixelWidth = Math.round(width * scale);
    const pixelHeight = Math.round(height * scale);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    return { width, height };
  }

  function draw(progress = 1, elapsed = 0) {
    const { width, height } = dimensions();
    context.clearRect(0, 0, width, height);

    const baseX = width * 0.5;
    const baseY = height * 0.86;
    const bloom = Math.max(0.12, Math.min(1, progress));

    context.save();
    context.lineCap = "round";
    context.lineJoin = "round";
    context.shadowColor = "rgba(255, 93, 166, 0.22)";
    context.shadowBlur = 16;

    context.strokeStyle = "rgba(205, 139, 169, 0.82)";
    context.lineWidth = Math.max(3, width * 0.014);
    context.beginPath();
    context.moveTo(baseX, baseY);
    context.bezierCurveTo(baseX - width * 0.12, height * 0.68, baseX + width * 0.08, height * 0.43, baseX - width * 0.02, height * 0.18);
    context.stroke();

    const branches = [
      [0.48, 0.68, 0.24, 0.53, 0.16, 0.35],
      [0.51, 0.57, 0.73, 0.48, 0.82, 0.28],
      [0.49, 0.44, 0.34, 0.34, 0.3, 0.2],
      [0.5, 0.38, 0.64, 0.28, 0.7, 0.14]
    ];
    context.lineWidth = Math.max(1.5, width * 0.008);
    for (const [sx, sy, cx, cy, ex, ey] of branches) {
      context.beginPath();
      context.moveTo(baseX + (sx - 0.5) * width, height * sy);
      context.quadraticCurveTo(baseX + (cx - 0.5) * width, height * cy, baseX + (ex - 0.5) * width, height * ey);
      context.stroke();
    }

    const clusters = [
      [0.16, 0.35], [0.23, 0.27], [0.3, 0.2], [0.42, 0.28],
      [0.58, 0.25], [0.7, 0.14], [0.79, 0.24], [0.82, 0.28],
      [0.66, 0.39], [0.34, 0.42]
    ];
    for (let index = 0; index < clusters.length; index += 1) {
      const [x, y] = clusters[index];
      const radius = (width * 0.035 + (index % 3) * 2) * bloom;
      context.fillStyle = "rgba(255, 113, 177, 0.13)";
      context.beginPath();
      context.arc(width * x, height * y, radius * 1.65, 0, Math.PI * 2);
      context.fill();
      for (let petal = 0; petal < 5; petal += 1) {
        const angle = (Math.PI * 2 * petal) / 5;
        const px = width * x + Math.cos(angle) * radius * 0.58;
        const py = height * y + Math.sin(angle) * radius * 0.58;
        context.save();
        context.translate(px, py);
        context.rotate(angle);
        context.fillStyle = "rgba(255, 157, 202, 0.88)";
        context.beginPath();
        context.ellipse(0, -radius * 0.48, radius * 0.38, radius * 0.68, 0, 0, Math.PI * 2);
        context.fill();
        context.restore();
      }
      context.fillStyle = "rgba(255, 220, 235, 0.95)";
      context.beginPath();
      context.arc(width * x, height * y, Math.max(1.2, radius * 0.12), 0, Math.PI * 2);
      context.fill();
    }
    context.restore();

    if (running && !reducedMotion) {
      context.save();
      for (let index = 0; index < particleCount; index += 1) {
        const seed = index * 37.7;
        const phase = (elapsed * (0.00012 + (index % 4) * 0.000035) + seed) % 1;
        const x = width * (0.12 + ((index * 0.618) % 0.76)) + Math.sin(phase * 6.28) * 12;
        const y = height * (0.2 + phase * 0.66);
        context.globalAlpha = 0.2 + (1 - phase) * 0.55;
        context.fillStyle = "#ff9ac7";
        context.beginPath();
        context.ellipse(x, y, 2.1, 3.8, phase * 3, 0, Math.PI * 2);
        context.fill();
      }
      context.restore();
    }
  }

  function stop() {
    running = false;
    if (frameId !== null) cancelAnimationFrame(frameId);
    frameId = null;
    if (resolveRun) {
      resolveRun();
      resolveRun = null;
    }
  }

  function start({ duration = 2400 } = {}) {
    stop();
    if (reducedMotion) {
      draw(1, 0);
      return Promise.resolve();
    }
    running = true;
    startedAt = performance.now();
    return new Promise(resolve => {
      resolveRun = resolve;
      const tick = now => {
        const elapsed = now - startedAt;
        const progress = Math.min(1, elapsed / duration);
        draw(progress, elapsed);
        if (progress >= 1) {
          running = false;
          frameId = null;
          resolveRun?.();
          resolveRun = null;
          return;
        }
        frameId = requestAnimationFrame(tick);
      };
      frameId = requestAnimationFrame(tick);
    });
  }

  return {
    mode: "canvas-2d",
    start,
    stop,
    destroy() {
      stop();
      context.clearRect(0, 0, canvas.width, canvas.height);
    }
  };
}
