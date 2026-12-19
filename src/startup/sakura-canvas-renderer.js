/**
 * Lightweight 2D fallback for the Sakura startup tree.
 * Uses a curved trunk, staggered branch hierarchy and a wide asymmetric canopy.
 */
export function createSakuraCanvasRenderer({ canvas, quality = "auto", reducedMotion = false } = {}) {
  if (!canvas || typeof canvas.getContext !== "function") {
    throw new TypeError("Sakura renderer requires a canvas element.");
  }
  const context = canvas.getContext("2d");
  if (!context) return { mode: "static", start: () => Promise.resolve(), stop: () => {}, destroy: () => {} };

  const petalCount = quality === "low" ? 18 : quality === "high" ? 58 : 36;
  const trunk = {
    from: [0, 0], c1: [-0.035, -0.2], c2: [0.035, -0.48], to: [0.045, -0.7],
    start: 0, end: 0.32, width: 0.043
  };
  const branches = [];
  const terminals = [];
  // Separate surface roots flare outward before the lower trunk narrows.
  [
    [-1, 0.26, 0.035], [1, 0.29, 0.04],
    [-0.45, 0.2, 0.03], [0.5, 0.22, 0.035]
  ].forEach(([side, reach, width], index) => {
    branches.push({
      from: [0, -0.005],
      c1: [side * reach * 0.25, 0.015],
      c2: [side * reach * 0.7, 0.035],
      to: [side * reach, 0.005],
      start: 0.025 + index * 0.035,
      end: 0.22 + index * 0.035,
      width,
      tipWidth: 0.0025
    });
  });
  const primary = [
    [-1, 0.29, 0.31, -0.12, 0.17, 0.39],
    [1, 0.33, 0.34, 0.12, 0.2, 0.41],
    [-1, 0.43, 0.28, -0.16, 0.3, 0.53],
    [1, 0.48, 0.3, 0.15, 0.34, 0.57],
    [-1, 0.57, 0.22, -0.12, 0.45, 0.65],
    [1, 0.6, 0.24, 0.1, 0.48, 0.68],
    [1, 0.66, 0.15, 0.08, 0.55, 0.72]
  ];
  primary.forEach(([side, y, reach, bend, start, end], index) => {
    const from = [0.045 + (index % 2) * 0.012, -y];
    const to = [side * reach, -y - 0.14 - (index % 3) * 0.025];
    const branch = {
      from,
      c1: [side * reach * 0.25, -y - 0.01],
      c2: [side * reach * 0.68, -y - 0.1 + bend],
      to,
      start,
      end,
      width: 0.018 - index * 0.001
    };
    branches.push(branch);
    for (let fork = 0; fork < 3; fork += 1) {
      const t = 0.34 + fork * 0.22;
      const anchor = cubicPoint(branch, t);
      const forkSide = fork === 1 ? -side : side;
      const forkReach = 0.09 + (fork % 2) * 0.025;
      const secondary = {
        from: anchor,
        c1: [anchor[0] + forkSide * forkReach * 0.2, anchor[1] - 0.035],
        c2: [anchor[0] + forkSide * forkReach * 0.7, anchor[1] - 0.08],
        to: [anchor[0] + forkSide * forkReach, anchor[1] - 0.12],
        start: start + 0.13 + fork * 0.018,
        end: end + 0.12,
        width: 0.009,
        tipWidth: 0.0018
      };
      branches.push(secondary);
      terminals.push({ point: secondary.to, seed: index * 10 + fork });
      for (let twig = 0; twig < 2; twig += 1) {
        const twigAnchor = cubicPoint(secondary, 0.52 + twig * 0.2);
        const twigSide = twig === 0 ? -forkSide : forkSide;
        const twigBranch = {
          from: twigAnchor,
          c1: [twigAnchor[0] + twigSide * 0.025, twigAnchor[1] - 0.025],
          c2: [twigAnchor[0] + twigSide * 0.06, twigAnchor[1] - 0.055],
          to: [twigAnchor[0] + twigSide * 0.085, twigAnchor[1] - 0.075],
          start: start + 0.25 + twig * 0.02,
          end: end + 0.24,
          width: 0.0045,
          tipWidth: 0.0008
        };
        branches.push(twigBranch);
        terminals.push({ point: twigBranch.to, seed: index * 20 + fork * 2 + twig });
      }
    }
  });

  function cubicPoint(curve, t) {
    const u = 1 - t;
    return [
      u * u * u * curve.from[0] + 3 * u * u * t * curve.c1[0] + 3 * u * t * t * curve.c2[0] + t * t * t * curve.to[0],
      u * u * u * curve.from[1] + 3 * u * u * t * curve.c1[1] + 3 * u * t * t * curve.c2[1] + t * t * t * curve.to[1]
    ];
  }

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

  function strokeCurve(curve, progress, cx, groundY, unit, lineWidth, color, tipWidth = lineWidth * 0.18) {
    if (progress <= 0) return;
    const steps = Math.max(3, Math.ceil(30 * Math.min(1, progress)));
    const points = [];
    for (let index = 0; index <= steps; index += 1) {
      const point = cubicPoint(curve, progress * index / steps);
      points.push([cx + point[0] * unit, groundY + point[1] * unit]);
    }
    context.strokeStyle = color;
    context.lineCap = "round";
    context.lineJoin = "round";
    // Draw small tapered segments so roots, trunk and branches have distinct silhouettes.
    for (let index = 1; index < points.length; index += 1) {
      const t = (index - 1) / Math.max(1, points.length - 2);
      context.beginPath();
      context.moveTo(points[index - 1][0], points[index - 1][1]);
      context.lineTo(points[index][0], points[index][1]);
      context.lineWidth = Math.max(0.8, (lineWidth + (tipWidth - lineWidth) * t) * unit);
      context.stroke();
    }
  }

  function drawBlossom(x, y, radius, seed, alpha) {
    context.save();
    context.globalAlpha = alpha;
    const palette = ["#f2a0bd", "#ffc0d5", "#ffd9e5", "#e98eae", "#ffe8ed"];
    for (let petal = 0; petal < 5; petal += 1) {
      const angle = petal * Math.PI * 2 / 5 + seed * 0.17;
      context.save();
      context.translate(x + Math.cos(angle) * radius * 0.42, y + Math.sin(angle) * radius * 0.42);
      context.rotate(angle);
      context.fillStyle = palette[(seed + petal) % palette.length];
      context.beginPath();
      context.ellipse(0, 0, radius * 0.52, radius * 0.28, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    context.fillStyle = "#f7d6a5";
    context.beginPath();
    context.arc(x, y, Math.max(1, radius * 0.12), 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function draw(progress = 1, elapsed = 0) {
    const { width, height } = dimensions();
    context.clearRect(0, 0, width, height);
    const unit = Math.min(width * 1.1, height * 0.9);
    const cx = width * 0.5;
    const groundY = height * 0.83;
    const trunkProgress = smooth((progress - trunk.start) / (trunk.end - trunk.start));
    const branchProgress = smooth((progress - 0.12) / 0.58);
    const blossomProgress = smooth((progress - 0.48) / 0.2);
    const shedding = smooth((progress - 0.72) / 0.24);

    context.save();
    const groundGlow = context.createRadialGradient(cx, groundY, 2, cx, groundY, unit * 0.55);
    groundGlow.addColorStop(0, "rgba(255,155,190,.19)");
    groundGlow.addColorStop(1, "rgba(255,155,190,0)");
    context.fillStyle = groundGlow;
    context.fillRect(0, groundY - unit * 0.2, width, unit * 0.45);
    context.fillStyle = "rgba(12,10,14,.9)";
    context.beginPath();
    context.ellipse(cx, groundY + 4, unit * 0.48, unit * 0.045, 0, 0, Math.PI * 2);
    context.fill();

    // A continuous, curved trunk rises from the ground.
    strokeCurve(trunk, easeOut(trunkProgress), cx, groundY, unit, trunk.width, "#594238", 0.008);
    strokeCurve({
      ...trunk,
      from: [-0.009, -0.012],
      c1: [-0.04, -0.2],
      c2: [0.006, -0.48],
      to: [0.032, -0.69]
    }, easeOut(trunkProgress), cx, groundY, unit, 0.006, "rgba(190,143,116,.42)");

    // Branches start at their natural attachment points and grow along curved paths.
    branches.forEach(branch => {
      const local = smooth((progress - branch.start) / (branch.end - branch.start));
      strokeCurve(branch, easeOut(local), cx, groundY, unit, branch.width, "#67483b", branch.tipWidth);
    });

    // Blossoms form a broad, uneven canopy that follows the twig tips.
    if (blossomProgress > 0) {
      const count = quality === "low" ? 34 : 58;
      for (let index = 0; index < count; index += 1) {
        const terminal = terminals[index % terminals.length];
        const point = terminal.point;
        const spreadX = Math.sin(index * 2.13) * 0.055;
        const spreadY = Math.cos(index * 1.61) * 0.045;
        const local = smooth((blossomProgress - (index % 11) * 0.012) / 0.24) * (1 - shedding * 0.3);
        drawBlossom(cx + (point[0] + spreadX) * unit, groundY + (point[1] + spreadY) * unit, unit * (0.012 + (index % 3) * 0.002), index, local * 0.92);
      }
    }

    if (shedding > 0) {
      for (let index = 0; index < petalCount; index += 1) {
        const t = (elapsed * 0.000055 + index * 0.173) % 1;
        const breeze = Math.sin(t * 5 + index * 1.8);
        const x = cx + breeze * unit * 0.25 + Math.sin(index * 4.1) * unit * 0.12;
        const y = groundY - unit * 0.72 + t * unit * 0.84;
        context.save();
        context.globalAlpha = Math.min(1, t * 4, (1 - t) * 2.5) * shedding * 0.78;
        context.translate(x, y);
        context.rotate(breeze * 0.9);
        context.fillStyle = index % 3 === 0 ? "#ffe0e9" : "#f7a9c5";
        context.beginPath();
        context.ellipse(0, 0, unit * 0.006, unit * 0.012, 0, 0, Math.PI * 2);
        context.fill();
        context.restore();
      }
    }
    context.restore();
  }

  function smooth(value) {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  }

  let frameId = null;
  let resolveRun = null;
  let running = false;
  let startedAt = 0;
  let durationMs = 14500;

  function stop() {
    running = false;
    if (frameId !== null) cancelAnimationFrame(frameId);
    frameId = null;
    if (resolveRun) {
      resolveRun();
      resolveRun = null;
    }
  }

  function start({ duration = 14500 } = {}) {
    stop();
    durationMs = Math.max(1000, duration);
    if (reducedMotion) {
      draw(1, durationMs);
      return Promise.resolve();
    }
    running = true;
    startedAt = performance.now();
    return new Promise(resolve => {
      resolveRun = resolve;
      const tick = now => {
        if (!running) return;
        const elapsed = now - startedAt;
        draw(Math.min(1, elapsed / durationMs), elapsed);
        if (elapsed >= durationMs) {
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
