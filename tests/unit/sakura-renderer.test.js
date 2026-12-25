import test from "node:test";
import assert from "node:assert/strict";
import { buildTree } from "../../src/startup/sakura-tree-model.js";
import { createSakuraCanvasRenderer } from "../../src/startup/sakura-canvas-renderer.js";
import { createSakuraRenderer } from "../../src/startup/sakura-renderer.js";

function createCanvas(context) {
  return {
    width: 0,
    height: 0,
    clientWidth: 320,
    clientHeight: 320,
    hidden: false,
    getContext: () => context,
    getBoundingClientRect: () => ({ width: 320, height: 320 })
  };
}

function create2dContext() {
  const calls = [];
  const context = Object.fromEntries([
    "setTransform", "clearRect", "fillRect", "save", "restore", "beginPath", "moveTo", "lineTo",
    "bezierCurveTo", "stroke", "quadraticCurveTo", "arc", "fill", "translate",
    "rotate", "ellipse", "drawImage", "scale"
  ].map(name => [name, (...args) => calls.push([name, ...args])]));
  context.createRadialGradient = () => ({ addColorStop() {} });
  globalThis.window ||= { devicePixelRatio: 1 };
  globalThis.document ||= { createElement: () => createCanvas(context) };
  return { context, calls };
}

test("tree model is deterministic for a fixed seed", () => {
  const first = buildTree(7, "low");
  const second = buildTree(7, "low");
  assert.deepEqual(first, second);
  assert.ok(first.branches.length > 100);
  assert.ok(first.blossoms.length > 2500);
  assert.equal(first.petals.length, 60);
});

test("tree model exposes ordered growth, bloom and petal phases", () => {
  const { times } = buildTree(7, "low");
  assert.ok(times.growEnd > 0);
  assert.ok(times.bloomBegin < times.bloomEnd);
  assert.ok(times.bloomEnd <= times.petalStart + 1.21);
  assert.ok(times.petalStart < times.done);
});

test("Canvas renderer validates its canvas and handles missing 2D context", () => {
  assert.throws(() => createSakuraCanvasRenderer(), TypeError);
  const renderer = createSakuraCanvasRenderer({ canvas: createCanvas(null) });
  assert.equal(renderer.mode, "static");
  assert.doesNotThrow(() => renderer.start());
  assert.doesNotThrow(() => renderer.dispose());
});

test("reduced-motion Canvas renderer draws a completed scene and completes immediately", () => {
  const { context, calls } = create2dContext();
  const canvas = createCanvas(context);
  let completed = false;
  const stages = [];
  const renderer = createSakuraCanvasRenderer({
    canvas,
    reducedMotion: true,
    onStage: stage => stages.push(stage),
    onComplete: () => { completed = true; }
  });
  assert.equal(renderer.mode, undefined);
  renderer.start();
  assert.equal(completed, true);
  assert.deepEqual(stages, [3]);
  assert.ok(calls.some(([name]) => name === "arc"));
  assert.ok(calls.some(([name]) => name === "clearRect"));
  assert.equal(calls.some(([name]) => name === "fillRect"), false, "fallback must not paint an opaque rectangular background");
  renderer.dispose();
  assert.ok(calls.some(([name]) => name === "clearRect"));
});

test("renderer adapter uses Canvas fallback when WebGL initialization fails", async () => {
  const { context } = create2dContext();
  const webglCanvas = createCanvas(null);
  webglCanvas.addEventListener = () => {};
  webglCanvas.removeEventListener = () => {};
  const fallbackCanvas = createCanvas(context);
  fallbackCanvas.hidden = true;
  const stages = [];
  const renderer = createSakuraRenderer({
    canvas: webglCanvas,
    fallbackCanvas,
    reducedMotion: true,
    onStage: stage => stages.push(stage)
  });
  assert.equal(renderer.mode, "canvas-fallback");
  assert.equal(webglCanvas.hidden, true);
  assert.equal(fallbackCanvas.hidden, false);
  await renderer.start();
  assert.deepEqual(stages, [3]);
  renderer.destroy();
});


test("Sakura startup WebGL sequence uses the shorter mobile-friendly duration", async () => {
  const { SAKURA_STARTUP_DURATION } = await import("../../src/startup/sakura-startup.js");
  assert.equal(SAKURA_STARTUP_DURATION, 10.5);
});

test("Canvas fallback completes faster than its authored tree timeline", () => {
  const { context } = create2dContext();
  const renderer = createSakuraCanvasRenderer({ canvas: createCanvas(context) });
  const model = buildTree(7, "low");
  assert.ok(renderer.duration < model.times.done);
  assert.ok(renderer.duration > 0);
  renderer.dispose();
});
