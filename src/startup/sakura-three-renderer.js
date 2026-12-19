import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const smooth = value => { const t = clamp(value, 0, 1); return t * t * (3 - 2 * t); };

function seeded(seed = 1717) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function buildTree(scene, random) {
  const branches = [];
  const blossoms = [];
  const origin = new THREE.Vector3(0, 0, 0);

  function grow(start, direction, length, radius, depth, order) {
    const points = [start.clone()];
    let point = start.clone();
    let heading = direction.clone();
    const steps = depth < 2 ? 7 : 4;
    for (let step = 0; step < steps; step += 1) {
      heading.add(new THREE.Vector3(
        (random() - 0.5) * (depth < 2 ? 0.12 : 0.24),
        0.035 + random() * 0.06,
        (random() - 0.5) * (depth < 2 ? 0.12 : 0.24)
      )).normalize();
      point = point.clone().addScaledVector(heading, length / steps);
      points.push(point);
    }
    branches.push({ points, radius, depth, order: depth * 0.13 + random() * 0.04 });
    if (depth >= 5 || radius < 0.018) {
      blossoms.push(point.clone());
      return;
    }

    const count = depth < 2 ? 3 : 2;
    for (let index = 0; index < count; index += 1) {
      const spread = (index - (count - 1) / 2) * 0.62 + (random() - 0.5) * 0.3;
      const next = heading.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), spread);
      next.x += (random() - 0.5) * 0.35;
      next.y += depth < 2 ? 0.18 : -0.04;
      next.normalize();
      grow(point, next, length * (0.68 + random() * 0.08), radius * 0.68, depth + 1, order + (index + 1) / (count + 1));
    }
  }

  grow(origin, new THREE.Vector3(0.05, 1, 0).normalize(), 2.15, 0.19, 0, 0);
  const skeletonMaterial = new THREE.LineBasicMaterial({
    color: 0x8cff9b, transparent: true, opacity: 0, blending: THREE.AdditiveBlending
  });
  const barkMaterial = new THREE.MeshStandardMaterial({
    color: 0x795044, roughness: 0.94, metalness: 0.02, transparent: true, opacity: 0
  });
  const branchMeshes = [];

  branches.forEach(branch => {
    const curve = new THREE.CatmullRomCurve3(branch.points);
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(branch.points),
      skeletonMaterial
    );
    line.userData.order = branch.order;
    line.material = skeletonMaterial.clone();
    scene.add(line);

    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, branch.points.length * 3, branch.radius, branch.depth < 2 ? 7 : 5, false),
      barkMaterial
    );
    tube.userData.order = branch.order;
    tube.material = barkMaterial.clone();
    scene.add(tube);
    branchMeshes.push({ line, tube, depth: branch.depth, order: branch.order });
  });

  const petalGeometry = new THREE.SphereGeometry(0.055, 7, 5);
  petalGeometry.scale(0.72, 1.65, 0.32);
  const flowerMaterial = new THREE.MeshStandardMaterial({
    color: 0xff8fba, emissive: 0x6c173d, emissiveIntensity: 0.65,
    roughness: 0.62, transparent: true, opacity: 0
  });
  const flowerCount = Math.min(150, blossoms.length * 3);
  const flowerMesh = new THREE.InstancedMesh(petalGeometry, flowerMaterial, flowerCount * 5);
  flowerMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const dummy = new THREE.Object3D();
  let instance = 0;
  for (let flower = 0; flower < flowerCount; flower += 1) {
    const base = blossoms[flower % blossoms.length].clone().add(new THREE.Vector3(
      (random() - 0.5) * 0.62, (random() - 0.5) * 0.46, (random() - 0.5) * 0.62
    ));
    for (let petal = 0; petal < 5; petal += 1) {
      const angle = petal * Math.PI * 2 / 5 + random() * 0.2;
      dummy.position.set(
        base.x + Math.cos(angle) * 0.075,
        base.y + Math.sin(angle) * 0.045,
        base.z + Math.sin(angle) * 0.075
      );
      dummy.rotation.set(0.2, -angle, Math.PI / 2 + angle);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      flowerMesh.setMatrixAt(instance++, dummy.matrix);
    }
  }
  flowerMesh.instanceMatrix.needsUpdate = true;
  const flowerMatrices = Array.from({ length: flowerMesh.count }, (_, index) => {
    const matrix = new THREE.Matrix4();
    flowerMesh.getMatrixAt(index, matrix);
    return matrix;
  });
  scene.add(flowerMesh);
  return { branchMeshes, flowerMesh, flowerMaterial, flowerMatrices };
}

export function createSakuraThreeRenderer({ canvas, reducedMotion = false, quality = "auto" } = {}) {
  if (!canvas || typeof canvas.getContext !== "function") {
    throw new TypeError("Three.js Sakura renderer requires a canvas element.");
  }

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: quality === "high",
    alpha: false,
    powerPreference: "low-power"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === "high" ? 1.5 : 1.25));
  renderer.setClearColor(0x030205, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030205);
  scene.fog = new THREE.FogExp2(0x100711, 0.035);
  const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 100);
  // Frame the complete tree canopy with breathing room on desktop and narrow mobile canvases.
  camera.position.set(10.2, 5.0, 11.4);
  const ambient = new THREE.HemisphereLight(0xffd7e8, 0x24121d, 1.0);
  const key = new THREE.DirectionalLight(0xffe4ed, 2.1);
  key.position.set(5, 8, 5);
  const rim = new THREE.PointLight(0xff4f9d, 35, 18);
  rim.position.set(-4, 4, -3);
  scene.add(ambient, key, rim);

  const random = seeded();
  const tree = buildTree(scene, random);
  const petalMaterial = new THREE.MeshBasicMaterial({
    color: 0xff9bc3, side: THREE.DoubleSide, transparent: true, opacity: 0
  });
  const falling = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.075, 0.12), petalMaterial, quality === "high" ? 260 : quality === "low" ? 80 : 140
  );
  falling.frustumCulled = false;
  scene.add(falling);
  const fallData = Array.from({ length: falling.count }, () => ({
    x: (random() - 0.5) * 4.8, y: 1.2 + random() * 4.5,
    z: (random() - 0.5) * 3.2, phase: random() * 6.28, speed: 0.55 + random() * 0.8
  }));
  const dummy = new THREE.Object3D();
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(5.5, 48),
    new THREE.MeshStandardMaterial({ color: 0x100a10, roughness: 1, transparent: true, opacity: 0.8 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  scene.add(ground);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.82, 0.65, 0.24);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let frameId = null;
  let resolveRun = null;
  let running = false;
  let startedAt = 0;
  let durationMs = 14500;

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    const width = Math.max(1, bounds.width || canvas.clientWidth || window.innerWidth);
    const height = Math.max(1, bounds.height || canvas.clientHeight || window.innerHeight);
    renderer.setSize(width, height, false);
    composer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function renderAt(seconds) {
    const growth = smooth(seconds / 5.2);
    const wood = smooth((seconds - 4.2) / 3.2);
    const bloomProgress = smooth((seconds - 7.0) / 3.2);
    const fallingProgress = smooth((seconds - 10.0) / 2.2);

    for (const branch of tree.branchMeshes) {
      const reveal = smooth((growth - branch.order * 0.12) / 0.72);
      branch.line.material.opacity = (1 - wood) * reveal * 0.9;
      branch.tube.material.opacity = wood * reveal;
    }
    tree.flowerMaterial.opacity = bloomProgress;
    for (let index = 0; index < tree.flowerMesh.count; index += 1) {
      const scale = bloomProgress * (0.82 + (index % 5) * 0.045);
      dummy.matrix.copy(tree.flowerMatrices[index]);
      dummy.matrix.decompose(dummy.position, dummy.quaternion, dummy.scale);
      dummy.scale.multiplyScalar(scale);
      dummy.updateMatrix();
      tree.flowerMesh.setMatrixAt(index, dummy.matrix);
    }
    tree.flowerMesh.instanceMatrix.needsUpdate = true;

    petalMaterial.opacity = fallingProgress * 0.9;
    fallData.forEach((petal, index) => {
      const fall = Math.max(0, seconds - 10.0) * petal.speed;
      dummy.position.set(
        petal.x + Math.sin(seconds * 0.8 + petal.phase) * 0.45,
        Math.max(-0.02, petal.y - fall),
        petal.z + Math.cos(seconds * 0.65 + petal.phase) * 0.35
      );
      dummy.rotation.set(seconds * petal.speed, petal.phase + seconds, Math.sin(seconds + petal.phase));
      dummy.scale.setScalar(fallingProgress);
      dummy.updateMatrix();
      falling.setMatrixAt(index, dummy.matrix);
    });
    falling.instanceMatrix.needsUpdate = true;

    // A restrained, eased orbit and gentle push-in keep the whole tree in frame.
    const cameraProgress = smooth(seconds / 14.5);
    const orbit = cameraProgress * 0.42 - 0.22;
    const radius = 14.8 - cameraProgress * 1.35;
    const cameraHeight = 5.0 + smooth(seconds / 14.5) * 0.35;
    camera.position.set(Math.cos(orbit) * radius, cameraHeight, Math.sin(orbit) * radius);
    camera.lookAt(0, 3.15 + smooth((seconds - 9) / 5.5) * 0.18, 0);
    bloom.strength = 0.28 + bloomProgress * 0.42;
    composer.render();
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

  function start({ duration = 14500 } = {}) {
    stop();
    durationMs = Math.max(1000, duration);
    resize();
    if (reducedMotion) {
      renderAt(durationMs / 1000);
      return Promise.resolve();
    }
    running = true;
    startedAt = performance.now();
    return new Promise(resolve => {
      resolveRun = resolve;
      const tick = now => {
        if (!running) return;
        const elapsed = Math.min(durationMs, now - startedAt);
        renderAt(elapsed / 1000);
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

  function destroy() {
    stop();
    window.removeEventListener("resize", resize);
    scene.traverse(object => {
      if (object.geometry) object.geometry.dispose();
      if (object.material) {
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach(material => material.dispose());
      }
    });
    composer.dispose();
    renderer.dispose();
  }

  resize();
  window.addEventListener("resize", resize);
  return { mode: "webgl-three", start, stop, destroy };
}
