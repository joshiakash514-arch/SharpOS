import test from "node:test";
import assert from "node:assert/strict";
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
  assert.throws(() => createSakuraRenderer(), TypeError);
});

test("Sakura renderer falls back safely when Canvas 2D is unavailable", async () => {
  const renderer = createSakuraRenderer({ canvas: createCanvas(null) });
  assert.equal(renderer.mode, "static");
  await assert.doesNotReject(renderer.start());
  assert.doesNotThrow(() => renderer.destroy());
});

test("reduced-motion renderer draws a still scene without scheduling animation", async () => {
  const calls = [];
  const context = Object.fromEntries([
    "setTransform", "clearRect", "save", "restore", "beginPath", "moveTo",
    "bezierCurveTo", "stroke", "quadraticCurveTo", "arc", "fill", "translate",
    "rotate", "ellipse"
  ].map(name => [name, (...args) => calls.push([name, ...args])]));
  const canvas = createCanvas(context);
  const renderer = createSakuraRenderer({ canvas, reducedMotion: true });

  assert.equal(renderer.mode, "canvas-2d");
  await renderer.start();
  assert.ok(calls.some(([name]) => name === "bezierCurveTo"));
  assert.ok(calls.some(([name]) => name === "ellipse"));
  renderer.destroy();
  assert.ok(calls.some(([name]) => name === "clearRect"));
});
