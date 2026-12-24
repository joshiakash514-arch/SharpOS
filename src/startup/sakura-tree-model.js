// Pure data model (no Three.js). Shared by the WebGL and Canvas 2D renderers.
export const QUALITY = {
  low: { blossoms: 3200, petals: 60, radial: 5, dpr: 1 },
  medium: { blossoms: 7500, petals: 140, radial: 6, dpr: 1.5 },
  high: { blossoms: 13000, petals: 240, radial: 8, dpr: 2 },
};
export const mulberry32 = (a) => () => {
  a |= 0; a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export function pointAt(pts, t) {
  const f = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), k = f - i;
  return mix(pts[i], pts[i + 1], k);
}
const dirAt = (pts, t) => {
  const i = Math.min(pts.length - 2, Math.floor(t * (pts.length - 1)));
  return nrm(add(pts[i + 1], pts[i], -1));
};
export const radiusAt = (b, t) => (b.r0 + (b.r1 - b.r0) * Math.pow(t, 0.85)) * (1 + (b.flare || 0) * Math.exp(-t * 7));
const pathLen = (p) => p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1], q[2] - p[i - 1][2]) : 0), 0);
// Eased growth: p = u(2-u). Inverse used to time children against the parent's front.
export const attachTime = (par, t) => par.start + par.dur * (1 - Math.sqrt(1 - Math.min(t, 0.98)));

function walk(R, p, d, len, n, bend, droop, up) {
  const pts = [p], s = len / n;
  for (let i = 0; i < n; i++) {
    d = nrm([d[0] + (R() - 0.5) * bend, d[1] + (R() - 0.5) * bend + (up - droop * (i / n)) * 0.12, d[2] + (R() - 0.5) * bend]);
    p = add(p, d, s); pts.push(p);
  }
  return pts;
}

// Per-level child config (index = branch level): count, length fraction, radius ratio, wander, segments, duration.
const LV = [0, 0,
  { n: [3, 5], f: [0.3, 0.55], r: 0.5, bend: 0.55, seg: 8, dur: [2.4, 3.2] },
  { n: [2, 4], f: [0.3, 0.55], r: 0.55, bend: 0.8, seg: 6, dur: [1.6, 2.1] },
  { n: [2, 3], f: [0.35, 0.6], r: 0.6, bend: 1.0, seg: 5, dur: [1.1, 1.5] }];

export function buildTree(seed = 7, quality = 'medium') {
  const R = mulberry32(seed), rr = (a, b) => a + (b - a) * R(), g = () => (R() + R() + R() - 1.5) * 0.9;
  const Q = QUALITY[quality] || QUALITY.medium, branches = [];
  const push = (o) => { o.len = pathLen(o.pts); o.end = o.start + o.dur; branches.push(o); return o; };

  function spawn(par) {
    const c = LV[par.level + 1]; if (!c) return;
    const n = Math.floor(rr(c.n[0], c.n[1] + 0.99));
    for (let i = 0; i < n; i++) {
      const t = rr(0.18, 0.92), s0 = pointAt(par.pts, t), pd = dirAt(par.pts, t);
      const out = nrm([s0[0], 0, s0[2]]), rn = nrm([R() - 0.5, R() - 0.4, R() - 0.5]);
      const d = nrm([pd[0] * 0.5 + rn[0] * 0.9 + out[0] * 0.35, pd[1] * 0.45 + rn[1] * 0.8 + 0.1, pd[2] * 0.5 + rn[2] * 0.9 + out[2] * 0.35]);
      const L = par.len * rr(c.f[0], c.f[1]) * (1 - t * 0.5), r0 = radiusAt(par, t) * c.r;
      spawn(push({ level: par.level + 1, pts: walk(R, add(s0, d, -r0), d, L, c.seg, c.bend, 0.6, 0.4),
        r0, r1: Math.max(r0 * 0.22, 0.006), start: attachTime(par, t) + 0.2 + R() * 0.5, dur: rr(c.dur[0], c.dur[1]) }));
    }
  }

  // Roots: uneven count, length, thickness; each arches out then dives into the soil.
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.283 + rr(-0.35, 0.35), L = rr(1.1, 2.9), r0 = rr(0.2, 0.38), d = [Math.cos(a), -0.25, Math.sin(a)];
    const pts = walk(R, [Math.cos(a) * 0.18, 0.28, Math.sin(a) * 0.18], d, L, 8, 0.5, 1.6, 0);
    const root = push({ level: 0, root: true, pts, r0, r1: 0.015, start: rr(0, 0.7), dur: rr(1.7, 2.4) });
    const t = rr(0.4, 0.7);
    push({ level: 0, root: true, r0: r0 * 0.4, r1: 0.01, dur: 1.2, start: attachTime(root, t) + 0.1,
      pts: walk(R, pointAt(pts, t), nrm([d[0] + rr(-0.8, 0.8), -0.2, d[2] + rr(-0.8, 0.8)]), L * 0.4, 5, 0.6, 1.2, 0) });
  }

  // Trunk: thick, flared, S-curved, tapering.
  const tp = walk(R, [0, -0.15, 0], [0.1, 1, 0.04], 3.7, 14, 0.26, 0, 0.2)
    .map((p, i, a) => { const k = i / (a.length - 1); return [p[0] + Math.sin(k * 3.1 + 0.4) * 0.45, p[1], p[2] + Math.sin(k * 2.3 + 1.7) * 0.3 * k]; });
  const trunk = push({ level: 0, pts: tp, r0: 0.62, r1: 0.2, flare: 1.3, start: 1.1, dur: 3.6 });

  // Primary branches: irregular heights/azimuths; some low and drooping outward, some steeply up.
  [0.34, 0.46, 0.57, 0.68, 0.78, 0.88].forEach((t, i) => {
    const a = i * 2.4 + rr(-0.7, 0.7) + 0.5, low = i < 2 || (i === 3 && R() < 0.6), e = low ? rr(-0.15, 0.3) : rr(0.55, 1.0);
    const d = nrm([Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)]), r0 = radiusAt(trunk, t) * 0.52;
    spawn(push({ level: 1, r0, r1: r0 * 0.16, start: attachTime(trunk, t) + rr(0.1, 0.6), dur: rr(2.6, 3.6),
      pts: walk(R, add(pointAt(trunk.pts, t), d, -r0 * 0.8), d, rr(2.8, 4.3) * (1.25 - t * 0.5), 10, 0.4, low ? 1.3 : 0.4, low ? 0.1 : 0.7) }));
  });
  for (let i = 0; i < 2; i++) { // leaders from the trunk top
    const a = rr(0, 6.28), e = rr(1.1, 1.35), d = nrm([Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)]);
    spawn(push({ level: 1, r0: 0.18, r1: 0.03, start: trunk.start + trunk.dur * 0.85 + i * 0.4, dur: 3.2,
      pts: walk(R, pointAt(trunk.pts, 1), d, 3.2, 10, 0.4, 0.3, 0.6) }));
  }

  // Blossoms: along twigs (65% of budget lighter), tip clusters, plus dim background masses for depth.
  const growEnd = Math.max(...branches.map((b) => b.end)), bs = growEnd * 0.6;
  const car = branches.filter((b) => b.level >= 2), tips = car.filter((b) => b.level >= 3);
  const wt = (b) => b.len * [0, 0, 0.4, 1, 1.5][b.level], W = car.reduce((s, b) => s + wt(b), 0);
  const N = Q.blossoms, bgN = Math.round(N * 0.12), alongN = N * 0.55, tipN = N - bgN - alongN, out = [];
  const put = (p, size, shade, anchorEnd) => {
    const n = Math.sin(p[0] * 0.7 + p[2] * 0.5) * Math.sin(p[1] * 0.8 + p[0] * 0.3) + Math.sin(p[2] * 1.3 - p[1] * 0.6) * 0.5;
    const pale = smooth(0.25, 0.75, n + (R() - 0.5) * 0.5), k = R(), d = Math.hypot(p[0], p[1] - 3.6, p[2]);
    const c = mix(mix([1, 0.58 + 0.1 * k, 0.72 + 0.06 * k], [1, 0.76, 0.85], k), [1, 0.95, 0.97], pale);
    out.push({ p, size, c, shade: shade * (0.78 + 0.3 * smooth(0, 6, d)), bloom: Math.max(bs + (d / 8.5) * 4.4 + R() * 1.3, anchorEnd - 0.2) });
  };
  for (const b of car) for (let k = Math.round((alongN * wt(b)) / W); k > 0; k--)
    put(add(pointAt(b.pts, rr(0.2, 1)), [g() * 0.22, g() * 0.22, g() * 0.22]), rr(0.2, 0.34), rr(0.82, 1.05), b.end);
  for (const b of tips) { const c = pointAt(b.pts, 1);
    for (let k = Math.round(tipN / tips.length); k > 0; k--) put(add(c, [g() * 0.38, g() * 0.3, g() * 0.38]), rr(0.22, 0.38), rr(0.85, 1.08), b.end); }
  for (let m = 0; m < bgN / 24; m++) { const c = [g() * 4.2, 6.2 + g() * 2.2, -rr(1.5, 3.8)];
    for (let k = 0; k < 24; k++) put(add(c, [g() * 0.9, g() * 0.9, g() * 0.9]), rr(0.3, 0.45), rr(0.62, 0.8), 0); }

  const high = out.filter((b) => b.p[1] > 4), petals = [];
  for (let i = 0; i < Q.petals; i++) petals.push(high[Math.floor(R() * high.length)].p);
  const bloomEnd = Math.max(...out.map((b) => b.bloom)) + 2.2, petalStart = bloomEnd - 1.2;
  return { branches, blossoms: out, petals, Q, times: { growEnd, bloomBegin: bs, bloomEnd, petalStart, done: petalStart + 5 } };
}