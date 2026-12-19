import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const smooth = value => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};
const easeOut = value => 1 - Math.pow(1 - clamp(value), 3);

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
  renderer.setClearColor(0x08070b, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x08070b);
  scene.fog = new THREE.FogExp2(0x100b12, 0.018);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0.25, 5.5, 17.8);
  camera.lookAt(0, 3.7, 0);

  scene.add(new THREE.HemisphereLight(0xffeaf0, 0x211914, 1.25));
  const keyLight = new THREE.DirectionalLight(0xffe6d9, 2.1);
  keyLight.position.set(-5, 10, 7);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0xff86b5, 1.35);
  rimLight.position.set(6, 7, -4);
  scene.add(rimLight);
  const groundLight = new THREE.PointLight(0xffa6c7, 18, 12);
  groundLight.position.set(-1, 1.1, 4);
  scene.add(groundLight);

  const world = new THREE.Group();
  scene.add(world);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(8, 72),
    new THREE.MeshStandardMaterial({ color: 0x17131a, roughness: 1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  world.add(ground);

  const groundHalo = new THREE.Mesh(
    new THREE.CircleGeometry(2.7, 64),
    new THREE.MeshBasicMaterial({ color: 0x5a263d, transparent: true, opacity: 0.12 })
  );
  groundHalo.rotation.x = -Math.PI / 2;
  groundHalo.position.y = -0.055;
  world.add(groundHalo);

  const bark = new THREE.MeshStandardMaterial({ color: 0x594238, roughness: 0.94 });
  const barkHighlight = new THREE.MeshStandardMaterial({ color: 0x806052, roughness: 0.9 });
  const branchRecords = [];
  const blossomRecords = [];
  const petalRecords = [];
  const tubeSegments = quality === "low" ? 12 : 20;
  const radialSegments = quality === "low" ? 5 : 7;

  function addLimb({
    parent = world, origin, points, radius, tipRadius = radius * 0.28,
    material = bark, start, end
  }) {
    const group = new THREE.Group();
    group.position.copy(origin);
    parent.add(group);

    const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
    // TubeGeometry is reshaped ring-by-ring so every limb tapers organically
    // from its thicker attachment to a fine tip instead of reading as a cylinder.
    const geometry = new THREE.TubeGeometry(curve, tubeSegments, radius, radialSegments, false);
    const positions = geometry.attributes.position;
    for (let ring = 0; ring <= tubeSegments; ring += 1) {
      const t = ring / tubeSegments;
      const center = curve.getPointAt(t);
      const taper = THREE.MathUtils.lerp(1, tipRadius / radius, Math.pow(t, 0.82));
      for (let side = 0; side <= radialSegments; side += 1) {
        const vertex = ring * (radialSegments + 1) + side;
        const point = new THREE.Vector3().fromBufferAttribute(positions, vertex);
        point.sub(center).multiplyScalar(taper).add(center);
        positions.setXYZ(vertex, point.x, point.y, point.z);
      }
    }
    positions.needsUpdate = true;
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    group.add(mesh);
    group.scale.setScalar(0.0001);

    branchRecords.push({ group, start, end });
    return { group, curve };
  }

  // Exposed roots flare from the base in separate curved limbs, grounding the tree.
  const rootSpecs = [
    { x: -1, z: 0.2, reach: 1.0, lift: 0.08 },
    { x: 1, z: 0.25, reach: 1.12, lift: 0.06 },
    { x: -0.35, z: -1, reach: 0.88, lift: 0.045 },
    { x: 0.42, z: 1, reach: 0.92, lift: 0.07 }
  ];
  rootSpecs.forEach((root, index) => {
    addLimb({
      origin: new THREE.Vector3(0, 0.04, 0),
      points: [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(root.x * 0.22, root.lift, root.z * 0.2),
        new THREE.Vector3(root.x * root.reach * 0.62, root.lift * 0.45, root.z * root.reach * 0.62),
        new THREE.Vector3(root.x * root.reach, -0.015, root.z * root.reach)
      ],
      radius: 0.16 - index * 0.012,
      tipRadius: 0.018,
      material: bark,
      start: 0.05 + index * 0.08,
      end: 1.55 + index * 0.08
    });
  });

  const terminalPoints = [];

  // The trunk has a broad root flare, a narrowing lower bole and a thinner upper leader.
  const trunkPoints = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.2, 0.9, 0.02),
    new THREE.Vector3(0.12, 1.85, 0.08),
    new THREE.Vector3(-0.16, 2.9, 0.02),
    new THREE.Vector3(0.18, 3.85, -0.04),
    new THREE.Vector3(0.42, 4.8, -0.1),
    new THREE.Vector3(0.18, 5.7, -0.12),
    new THREE.Vector3(0.32, 6.35, -0.16)
  ];
  const trunk = addLimb({
    origin: new THREE.Vector3(0, 0, 0),
    points: trunkPoints,
    radius: 0.43,
    tipRadius: 0.055,
    material: bark,
    start: 0.18,
    end: 3.5
  });

  // Two smaller crown leaders split from the upper trunk, creating a real forked crown.
  const crownLeaders = [
    { at: 0.72, side: -1, reach: 1.0, height: 1.42, depth: -0.16, start: 2.55 },
    { at: 0.82, side: 1, reach: 0.88, height: 1.2, depth: 0.18, start: 2.8 },
    { at: 0.9, side: -0.25, reach: 0.48, height: 1.48, depth: -0.28, start: 3.05 }
  ];
  crownLeaders.forEach((leader, index) => {
    const attachment = trunk.curve.getPoint(leader.at);
    const limb = addLimb({
      origin: attachment,
      points: [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(leader.side * 0.16, 0.38, leader.depth * 0.25),
        new THREE.Vector3(leader.side * leader.reach * 0.55, leader.height * 0.7, leader.depth * 0.7),
        new THREE.Vector3(leader.side * leader.reach, leader.height, leader.depth)
      ],
      radius: 0.14,
      tipRadius: 0.022,
      material: bark,
      start: leader.start,
      end: leader.start + 2.15
    });
    terminalPoints.push({ point: attachment.clone().add(limb.curve.getPoint(0.96)), seed: 80 + index });
  });

  const primarySpecs = [
    { side: -1, height: 2.0, reach: 2.55, rise: 1.85, depth: 0.45, start: 1.65, bend: -0.28 },
    { side: 1, height: 2.35, reach: 2.8, rise: 1.7, depth: -0.38, start: 1.85, bend: 0.22 },
    { side: -1, height: 2.85, reach: 3.15, rise: 1.75, depth: -0.25, start: 2.05, bend: 0.32 },
    { side: 1, height: 3.15, reach: 3.0, rise: 1.95, depth: 0.42, start: 2.2, bend: -0.24 },
    { side: -1, height: 3.85, reach: 2.55, rise: 1.85, depth: 0.3, start: 2.45, bend: -0.16 },
    { side: 1, height: 4.05, reach: 2.65, rise: 1.7, depth: -0.34, start: 2.6, bend: 0.25 },
    { side: -1, height: 4.65, reach: 1.9, rise: 1.55, depth: -0.4, start: 2.85, bend: 0.18 },
    { side: 1, height: 4.85, reach: 1.75, rise: 1.45, depth: 0.38, start: 3.0, bend: -0.2 }
  ];

  primarySpecs.forEach((spec, branchIndex) => {
    const origin = trunk.curve.getPoint(clamp(spec.height / 6.35));
    const direction = spec.side;
    const primaryPoints = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(direction * spec.reach * 0.22, spec.rise * 0.08, spec.depth * 0.2),
      new THREE.Vector3(direction * spec.reach * 0.58, spec.rise * 0.52 + spec.bend, spec.depth * 0.62),
      new THREE.Vector3(direction * spec.reach, spec.rise, spec.depth)
    ];
    const primary = addLimb({
      origin,
      points: primaryPoints,
      radius: 0.19 - branchIndex * 0.012,
      tipRadius: 0.028,
      start: spec.start,
      end: spec.start + 2.2
    });

    // Secondary limbs grow out of the parent branch at staggered attachment points.
    [0.32, 0.57, 0.78].forEach((along, forkIndex) => {
      const attachment = primary.curve.getPoint(along);
      const forkSide = forkIndex === 1 ? -direction : direction;
      const forkLength = 1.0 - forkIndex * 0.1 + (branchIndex % 3) * 0.13;
      const forkRise = 0.82 + (forkIndex % 2) * 0.22 + (branchIndex % 2) * 0.12;
      const secondary = addLimb({
        origin: origin.clone().add(attachment),
        points: [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(forkSide * forkLength * 0.28, forkRise * 0.2, 0.015),
          new THREE.Vector3(forkSide * forkLength * 0.7, forkRise * 0.58, 0.035),
          new THREE.Vector3(forkSide * forkLength, forkRise, 0.045)
        ],
        radius: 0.068,
        tipRadius: 0.012,
        material: bark,
        start: spec.start + 1.05 + forkIndex * 0.16,
        end: spec.start + 3.5 + forkIndex * 0.12
      });

      [0.48, 0.76].forEach((twigAlong, twigIndex) => {
        const twigOrigin = secondary.curve.getPoint(twigAlong);
        const twigSide = twigIndex === 0 ? -forkSide : forkSide;
        const twigLength = 0.62 + ((branchIndex + twigIndex) % 3) * 0.1;
        const twig = addLimb({
          origin: origin.clone().add(attachment).add(twigOrigin),
          points: [
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(twigSide * twigLength * 0.35, 0.2, 0.015),
            new THREE.Vector3(twigSide * twigLength * 0.72, 0.42, 0.025),
            new THREE.Vector3(twigSide * twigLength, 0.52, 0.035)
          ],
          radius: 0.032,
          tipRadius: 0.0045,
          material: barkHighlight,
          start: spec.start + 2.6 + twigIndex * 0.12,
          end: spec.start + 4.2 + twigIndex * 0.1
        });
        terminalPoints.push({
          point: origin.clone().add(attachment).add(twig.curve.getPoint(0.96)),
          seed: branchIndex * 10 + forkIndex * 2 + twigIndex
        });
      });
      terminalPoints.push({
        point: origin.clone().add(attachment).add(secondary.curve.getPoint(0.96)),
        seed: branchIndex * 10 + forkIndex
      });
    });
  });

  // Blossoms sit on the ends and outer edges of twigs, leaving the branch silhouette legible.
  const blossomColors = [0xffb1cb, 0xffc4d8, 0xffd9e5, 0xf49ab9, 0xffe7ec];
  const blossomMaterials = blossomColors.map(color => new THREE.MeshStandardMaterial({
    color,
    roughness: 0.68,
    emissive: color,
    emissiveIntensity: 0.035
  }));
  const petalGeometry = new THREE.SphereGeometry(1, 9, 7);
  const blossomCount = quality === "low" ? 72 : quality === "high" ? 168 : 124;

  for (let index = 0; index < blossomCount; index += 1) {
    const terminal = terminalPoints[index % terminalPoints.length];
    const spread = new THREE.Vector3(
      Math.sin(index * 2.17) * 0.34,
      Math.cos(index * 1.43) * 0.28,
      Math.sin(index * 0.83) * 0.32
    );
    const cluster = new THREE.Group();
    cluster.position.copy(terminal.point).add(spread);
    world.add(cluster);

    const petals = 6;
    for (let petalIndex = 0; petalIndex < petals; petalIndex += 1) {
      const angle = (petalIndex / petals) * Math.PI * 2 + (index % 5) * 0.12;
      const petal = new THREE.Mesh(petalGeometry, blossomMaterials[(index + petalIndex) % blossomMaterials.length]);
      petal.position.set(Math.cos(angle) * 0.13, Math.sin(angle) * 0.11, Math.sin(angle * 1.4) * 0.055);
      petal.scale.set(0.13, 0.17, 0.065);
      cluster.add(petal);
    }
    cluster.scale.setScalar(0.0001);
    blossomRecords.push({ cluster, seed: index, phase: (index % 13) * 0.045 });
  }

  const fallingCount = quality === "low" ? 28 : quality === "high" ? 82 : 54;
  const fallingGeometry = new THREE.PlaneGeometry(0.09, 0.14);
  for (let index = 0; index < fallingCount; index += 1) {
    const material = new THREE.MeshBasicMaterial({
      color: index % 3 === 0 ? 0xffd7e4 : 0xffa9c5,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(fallingGeometry, material);
    mesh.visible = false;
    world.add(mesh);
    petalRecords.push({
      mesh,
      seed: index,
      origin: new THREE.Vector3(
        Math.sin(index * 12.989) * 2.65,
        4.2 + (index % 9) * 0.19,
        Math.cos(index * 7.13) * 0.7
      )
    });
  }

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.2, 0.48, 0.9));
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
    branchRecords.forEach(({ group, start, end }) => {
      const progress = easeOut((seconds - start) / (end - start));
      group.scale.setScalar(Math.max(0.0001, progress));
    });

    blossomRecords.forEach(({ cluster, seed, phase }) => {
      const appear = smooth((seconds - 7.0 - phase) / 1.8);
      const settle = 1 - smooth((seconds - 10.4 - (seed % 9) * 0.055) / 2.6);
      const size = 0.78 + ((seed * 7) % 5) * 0.065;
      cluster.scale.setScalar(Math.max(0.0001, appear * settle * size));
    });

    petalRecords.forEach(({ mesh, seed, origin }) => {
      const start = 9.8 + (seed % 19) * 0.075;
      const progress = clamp((seconds - start) / 4.8);
      mesh.visible = progress > 0 && progress < 1;
      if (!mesh.visible) {
        mesh.material.opacity = 0;
        return;
      }
      const breeze = Math.sin(progress * 5.2 + seed * 1.7);
      const drift = breeze * (0.22 + (seed % 4) * 0.075) + progress * Math.sin(seed) * 0.2;
      mesh.position.set(
        origin.x + drift,
        origin.y - progress * (2.4 + (seed % 5) * 0.18),
        origin.z + Math.cos(progress * 4 + seed) * 0.3
      );
      mesh.rotation.set(progress * 2.2 + seed, progress * 1.1, breeze * 0.75);
      mesh.material.opacity = Math.min(1, progress * 5, (1 - progress) * 2.8) * 0.78;
    });

    // A very restrained camera drift gives the scene life without shaking the tree.
    const cameraDrift = smooth(seconds / 14.5);
    camera.position.x = 0.25 + Math.sin(cameraDrift * 0.7) * 0.12;
    camera.position.y = 5.5 + Math.sin(cameraDrift * 0.9) * 0.08;
    camera.lookAt(0, 3.7, 0);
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
