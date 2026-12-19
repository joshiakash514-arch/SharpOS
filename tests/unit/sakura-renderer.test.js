import test from "node:test";
import assert from "node:assert/strict";
import { createSakuraCanvasRenderer } from "../../src/startup/sakura-canvas-renderer.js";
import { createSakuraRenderer } from "../../src/startup/sakura-renderer.js";

function createCanvas(context) {
  return {
    width: 0,
    height: 0,
    clientWidth: 320,
    clientHeight: 320,
    getContext: () => context,
    getBoundingClientRect: () => ({ width: 320, height: 320 })
  };
}

test("Sakura renderer requires a canvas", () => {
  assert.throws(() => createSakuraCanvasRenderer(), TypeError);
});

test("Sakura renderer falls back safely when Canvas 2D is unavailable", async () => {
  const renderer = createSakuraCanvasRenderer({ canvas: createCanvas(null) });
  assert.equal(renderer.mode, "static");
  await assert.doesNotReject(renderer.start());
  assert.doesNotThrow(() => renderer.destroy());
});

test("reduced-motion renderer draws a still scene without scheduling animation", async () => {
  const calls = [];
  const context = Object.fromEntries([
    "setTransform", "clearRect", "fillRect", "save", "restore", "beginPath", "moveTo", "lineTo",
    "bezierCurveTo", "stroke", "quadraticCurveTo", "arc", "fill", "translate",
    "rotate", "ellipse"
  ].map(name => [name, (...args) => calls.push([name, ...args])]));
  context.createRadialGradient = () => ({ addColorStop() {} });
  const canvas = createCanvas(context);
  const renderer = createSakuraCanvasRenderer({ canvas, reducedMotion: true });

  assert.equal(renderer.mode, "canvas-2d");
  await renderer.start();
  assert.ok(calls.some(([name]) => name === "arc"));
  assert.ok(calls.some(([name]) => name === "ellipse"));
  renderer.destroy();
  assert.ok(calls.some(([name]) => name === "clearRect"));
});

test("renderer adapter selects Canvas fallback when WebGL initialization fails", async () => {
  const context = Object.fromEntries([
    "setTransform", "clearRect", "fillRect", "save", "restore", "beginPath", "moveTo", "lineTo",
    "bezierCurveTo", "stroke", "quadraticCurveTo", "arc", "fill", "translate",
    "rotate", "ellipse"
  ].map(name => [name, () => {}]));
  context.createRadialGradient = () => ({ addColorStop() {} });
  const webglCanvas = {
    hidden: false,
    style: {},
    addEventListener() {},
    removeEventListener() {},
    getContext: () => null
  };
  const fallbackCanvas = createCanvas(context);
  fallbackCanvas.hidden = true;
  const renderer = createSakuraRenderer({
    canvas: webglCanvas,
    fallbackCanvas,
    reducedMotion: true
  });

  assert.equal(renderer.mode, "canvas-fallback");
  assert.equal(webglCanvas.hidden, true);
  assert.equal(fallbackCanvas.hidden, false);
  await renderer.start();
  renderer.destroy();
});
