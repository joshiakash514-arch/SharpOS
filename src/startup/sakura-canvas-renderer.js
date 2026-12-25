import { buildTree, QUALITY, radiusAt, smooth } from './sakura-tree-model.js';
const BARK = ['#2e2120', '#38262a', '#45303a', '#4d3641', '#523a46'];
const TIME_SCALE = 1.6;

// Canvas 2D fallback: same tree model, orthographic-ish projection, pre-tinted blossom sprites.
export function createSakuraCanvasRenderer({ canvas, quality = 'low', reducedMotion = false, seed = 7, onStage, onComplete } = {}) {
  if (!canvas || typeof canvas.getContext !== 'function') throw new TypeError("Sakura Canvas renderer requires a canvas element.");
  const ctx = canvas.getContext('2d');
  if (!ctx) return {
    mode: 'static',
    duration: 0,
    resize() {},
    start() { onComplete?.(); },
    stop() {},
    dispose() {}
  };
  const M = buildTree(seed, quality === 'high' ? 'medium' : quality), tm = M.times;
  const sprites = Array.from({ length: 8 }, (_, i) => {
    const c = document.createElement('canvas'); c.width = c.height = 40; const x = c.getContext('2d'), k = i / 7;
    x.translate(20, 20); x.fillStyle = `rgb(255,${Math.round(148 + 90 * k)},${Math.round(184 + 60 * k)})`;
    for (let n = 0; n < 5; n++) { x.rotate(1.2566); x.beginPath(); x.ellipse(0, -9, 6.5, 9.5, 0, 0, 6.283); x.fill(); }
    x.fillStyle = '#c0607c'; x.beginPath(); x.arc(0, 0, 2, 0, 6.283); x.fill(); return c;
  });
  const order = M.blossoms.map((_, i) => i).sort((a, b) => M.blossoms[a].p[2] - M.blossoms[b].p[2]);
  const seeds = M.petals.map(() => [Math.random(), Math.random(), Math.random(), Math.random()]);
  let W = 800, H = 600, sc = 40, T = 0, raf = 0, last = 0, done = false, running = false, lastStage = -1;
  const resize = (w = canvas.clientWidth || 800, h = canvas.clientHeight || 600) => {
    const d = Math.min(window.devicePixelRatio || 1, (QUALITY[quality] || QUALITY.low).dpr);
    canvas.width = w * d; canvas.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0); W = w; H = h; sc = Math.min(w / 13.6, h / 11.5) * 0.9;
  };
  const X = (p) => W / 2 + p[0] * sc * (1 + p[2] * 0.02), Y = (p) => H * 0.88 - p[1] * sc * (1 + p[2] * 0.02);
  const draw = () => {
    ctx.fillStyle = '#07050b'; ctx.fillRect(0, 0, W, H);
    const bl = smooth(tm.bloomBegin, tm.bloomEnd, T), g = ctx.createRadialGradient(W / 2, H * 0.88, 0, W / 2, H * 0.88, sc * 7);
    g.addColorStop(0, `rgba(255,120,170,${0.3 * bl})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.translate(0, H * 0.88 * 0.4); ctx.scale(1, 0.55); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * 2); ctx.restore();
    ctx.lineCap = 'round';
    for (const b of [...M.branches].sort((a, c) => a.level - c.level)) {
      const u = Math.min(1, Math.max(0, (T - b.start) / b.dur)); if (u <= 0) continue;
      const f = u * (2 - u) * (b.pts.length - 1); ctx.strokeStyle = BARK[b.level];
      for (let i = 0; i < b.pts.length - 1 && i < f; i++) {
        const k = Math.min(1, f - i), a = b.pts[i], c = b.pts[i + 1], e = [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k, a[2] + (c[2] - a[2]) * k];
        ctx.lineWidth = Math.max(0.7, radiusAt(b, i / (b.pts.length - 1)) * sc * 2); ctx.beginPath(); ctx.moveTo(X(a), Y(a)); ctx.lineTo(X(e), Y(e)); ctx.stroke();
      }
    }
    for (const i of order) {
      const b = M.blossoms[i], s = smooth(0, 1, (T - b.bloom) / 2.2); if (s <= 0) continue;
      const z = 1 + b.p[2] * 0.02, d = b.size * sc * s * 1.9 * z; ctx.globalAlpha = Math.min(1, s * (0.55 + 0.45 * b.shade));
      ctx.drawImage(sprites[Math.max(0, Math.min(7, Math.floor(((b.c[1] - 0.58) / 0.4) * 7)))], X(b.p) - d / 2, Y(b.p) - d / 2, d, d);
    }
    ctx.globalAlpha = 1;
    if (!reducedMotion) M.petals.forEach((o, i) => {
      const [a, b2, c, e] = seeds[i], v = 0.32 + a * 0.28, P = o[1] / v + 2.5, t = T - tm.petalStart - b2 * P * 0.9; if (t < 0) return;
      const tau = t % P, al = smooth(0, 0.8, tau) * (1 - smooth(P - 1.4, P, tau)); if (al < 0.02) return;
      const p = [o[0] + 0.55 * tau * (0.25 + c * 0.3) + Math.sin(tau * 0.9 + e * 6.28) * 0.35, Math.max(o[1] - v * tau, 0.03), o[2]];
      ctx.save(); ctx.translate(X(p), Y(p)); ctx.rotate(tau * (0.8 + a) + e * 6.28); ctx.globalAlpha = al * 0.9; ctx.fillStyle = '#ffc8d8';
      ctx.beginPath(); ctx.ellipse(0, 0, sc * 0.05, sc * (0.09 + c * 0.04), 0, 0, 6.283); ctx.fill(); ctx.restore();
    });
    ctx.globalAlpha = 1;
    const stage = T < tm.growEnd * 0.42 ? 0 : T < tm.bloomBegin ? 1 : T < tm.petalStart ? 2 : 3;
    if (stage !== lastStage) { lastStage = stage; onStage?.(stage); }
  };
  const frame = (now) => {
    raf = requestAnimationFrame(frame); T += Math.min(0.05, (now - last) / 1000) * TIME_SCALE; last = now; draw();
    if (!done && T >= tm.done) { done = true; onComplete?.(); }
  };
  resize();
  return {
    duration: tm.done / TIME_SCALE, resize,
    start() { if (running) return; running = true; last = performance.now(); if (reducedMotion) { T = tm.done; draw(); done = true; onComplete?.(); } else raf = requestAnimationFrame(frame); },
    stop() { running = false; if (raf && typeof globalThis.cancelAnimationFrame === 'function') globalThis.cancelAnimationFrame(raf); raf = 0; },
    dispose() { this.stop(); ctx.clearRect(0, 0, W, H); },
  };
}