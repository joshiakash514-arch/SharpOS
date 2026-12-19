import * as THREE from 'three';
import { buildTree, QUALITY, smooth } from './sakura-tree-model.js';

const tex = (size, draw) => { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const radial = (size, stops) => tex(size, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); stops.forEach(([o, c]) => g.addColorStop(o, c)); x.fillStyle = g; x.fillRect(0, 0, s, s); });
const blossomTex = () => tex(128, (x, s) => {
  x.translate(s / 2, s / 2);
  for (let k = 0; k < 5; k++) { x.save(); x.rotate((k / 5) * 6.283); const g = x.createLinearGradient(0, 0, 0, -s * 0.46); g.addColorStop(0, '#b89aa6'); g.addColorStop(0.35, '#fff'); g.addColorStop(1, '#f4e8ee');
    x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-s * 0.26, -s * 0.12, -s * 0.22, -s * 0.44, -s * 0.05, -s * 0.46); x.lineTo(0, -s * 0.41); x.lineTo(s * 0.05, -s * 0.46); x.bezierCurveTo(s * 0.22, -s * 0.44, s * 0.26, -s * 0.12, 0, 0); x.fill(); x.restore(); }
  x.fillStyle = '#c0607c'; x.beginPath(); x.arc(0, 0, s * 0.05, 0, 6.283); x.fill();
});
const petalTex = () => tex(64, (x, s) => { x.translate(s / 2, s / 2); x.scale(0.5, 1); const g = x.createRadialGradient(0, 0, 0, 0, 0, s * 0.45); g.addColorStop(0, '#fff'); g.addColorStop(1, '#f2d4de'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, s * 0.45, 0, 6.283); x.fill(); });

function barkGeometry(branches, radial) {
  const P = [], N = [], C = [], A = [], G = [], K = [], I = [];
  const cols = [[0.18, 0.13, 0.13], [0.22, 0.15, 0.15], [0.27, 0.18, 0.2], [0.3, 0.2, 0.24], [0.32, 0.22, 0.26]];
  let base = 0;
  for (const b of branches) {
    const curve = new THREE.CatmullRomCurve3(b.pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
    const segs = Math.min(30, Math.max(6, Math.ceil(b.len * 5))), col = cols[b.level];
    let n = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, c = curve.getPoint(t), tg = curve.getTangent(t);
      n.sub(tg.clone().multiplyScalar(n.dot(tg))); if (n.lengthSq() < 1e-6) n.set(1, 0, 0); n.normalize();
      const bn = new THREE.Vector3().crossVectors(tg, n), r = (b.r0 + (b.r1 - b.r0) * Math.pow(t, 0.85)) * (1 + (b.flare || 0) * Math.exp(-t * 7));
      for (let j = 0; j <= radial; j++) {
        const a = (j / radial) * 6.283, nn = n.clone().multiplyScalar(Math.cos(a)).addScaledVector(bn, Math.sin(a));
        P.push(c.x + nn.x * r, c.y + nn.y * r, c.z + nn.z * r); N.push(nn.x, nn.y, nn.z); C.push(c.x, c.y, c.z);
        A.push(r, t, b.start, b.dur); K.push(...col);
      }
    }
    for (let i = 0; i < segs; i++) for (let j = 0; j < radial; j++) {
      const a = base + i * (radial + 1) + j, d = a + radial + 1; I.push(a, d, a + 1, a + 1, d, d + 1);
    }
    base += (segs + 1) * (radial + 1);
  }
  const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
  g.setAttribute('position', f(P, 3)); g.setAttribute('normal', f(N, 3)); g.setAttribute('aCenter', f(C, 3)); g.setAttribute('aG', f(A, 4)); g.setAttribute('color', f(K, 3));
  g.setIndex(I); return g;
}

export function createSakuraThreeRenderer({ canvas, quality = 'medium', reducedMotion = false, seed = 7, onComplete } = {}) {
  const M = buildTree(seed, quality), Q = QUALITY[quality] || QUALITY.medium, tm = M.times;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality !== 'low', alpha: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x07050b); scene.fog = new THREE.Fog(0x07050b, 24, 48);
  const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  const uTime = { value: 0 }, uScale = { value: 800 }, disposables = [];
  const keep = (o) => (disposables.push(o), o);

  // Lighting: pink fill under the canopy, warm key, faint cool rim.
  scene.add(new THREE.HemisphereLight(0x6a5070, 0x0a0610, 0.6));
  const key = new THREE.DirectionalLight(0xffd9e6, 1.4); key.position.set(-4, 8, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0x6f7cff, 0.9); rim.position.set(3, 6, -6); scene.add(rim);
  const fill = new THREE.PointLight(0xff8fb3, 30, 14, 2); fill.position.set(0, 2.4, 3.2); scene.add(fill);

  // Ground, reflected pink glow and faint backdrop haze.
  const ground = new THREE.Mesh(keep(new THREE.CircleGeometry(30, 64)), keep(new THREE.MeshStandardMaterial({ color: 0x0c0911, roughness: 0.9 })));
  ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const glowMat = keep(new THREE.MeshBasicMaterial({ map: keep(radial(256, [[0, 'rgba(255,130,175,1)'], [0.45, 'rgba(255,110,160,.35)'], [1, 'rgba(0,0,0,0)']])), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
  const glow = new THREE.Mesh(keep(new THREE.PlaneGeometry(22, 22)), glowMat); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.02; scene.add(glow);
  const hazeMat = keep(new THREE.MeshBasicMaterial({ map: keep(radial(256, [[0, 'rgba(120,50,95,1)'], [1, 'rgba(0,0,0,0)']])), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0 }));
  const haze = new THREE.Mesh(keep(new THREE.PlaneGeometry(64, 44)), hazeMat); haze.position.set(0, 7, -16); scene.add(haze);

  // Bark (roots, trunk and all branch levels in one draw call; growth runs in the vertex shader).
  const bark = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 }));
  bark.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; attribute vec3 aCenter; attribute vec4 aG;')
      .replace('#include <begin_vertex>', `float u = clamp((uTime - aG.z) / aG.w, 0., 1.);
        float p = u * (2. - u) * 1.07; float s = smoothstep(0., .07, p - aG.y);
        vec3 transformed = aCenter + normal * aG.x * s;`);
  };
  const tree = new THREE.Mesh(keep(barkGeometry(M.branches, Q.radial)), bark); tree.frustumCulled = false; scene.add(tree);

  // Blossoms: one Points object; per-point bloom time, size ease-in and bud-to-open colour shift (no popping).
  const B = M.blossoms, bp = new Float32Array(B.length * 3), bc = new Float32Array(B.length * 3), bsz = new Float32Array(B.length), bb = new Float32Array(B.length), bsh = new Float32Array(B.length);
  B.forEach((b, i) => { bp.set(b.p, i * 3); bc.set(b.c, i * 3); bsz[i] = b.size; bb[i] = b.bloom; bsh[i] = b.shade; });
  const bg = keep(new THREE.BufferGeometry());
  [['position', bp, 3], ['aColor', bc, 3], ['aSize', bsz, 1], ['aBloom', bb, 1], ['aShade', bsh, 1]].forEach(([n, a, s]) => bg.setAttribute(n, new THREE.BufferAttribute(a, s)));
  const bm = keep(new THREE.ShaderMaterial({
    uniforms: { uTime, uScale, uMap: { value: keep(blossomTex()) }, uSway: { value: reducedMotion ? 0 : 1 } },
    vertexShader: `uniform float uTime,uScale,uSway; attribute vec3 aColor; attribute float aSize,aBloom,aShade; varying vec3 vC; varying float vR;
      void main(){ float b=clamp((uTime-aBloom)/2.2,0.,1.); b=b*b*(3.-2.*b); vec3 p=position;
        p+=.035*uSway*b*vec3(sin(uTime*.8+p.y*2.+p.x),sin(uTime*.6+p.x*3.),cos(uTime*.7+p.z*2.));
        vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=aSize*b*uScale/-mv.z;
        vC=mix(aColor*vec3(.9,.65,.78),aColor,b)*aShade; vR=fract(aBloom*91.7)*6.283; }`,
    fragmentShader: `uniform sampler2D uMap; varying vec3 vC; varying float vR;
      void main(){ vec2 q=gl_PointCoord-.5; float c=cos(vR),s=sin(vR); q=mat2(c,-s,s,c)*q+.5; vec4 t=texture2D(uMap,q); if(t.a<.45) discard; gl_FragColor=vec4(vC*t.rgb,1.); }`,
  }));
  const blossoms = new THREE.Points(bg, bm); blossoms.frustumCulled = false; scene.add(blossoms);

  // Falling petals: motion is analytic in the shader (drift, flutter, spin, per-petal speed, looping lifetimes).
  let petals = null;
  const pm = keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime, uScale, uStart: { value: reducedMotion ? 1e9 : tm.petalStart }, uMap: { value: keep(petalTex()) } },
    vertexShader: `uniform float uTime,uScale,uStart; attribute vec4 aSeed; varying float vA,vR; varying vec3 vC;
      void main(){ float v=.32+aSeed.x*.28, P=position.y/v+2.5, t=uTime-uStart-aSeed.y*P*.9, on=step(0.,t), tau=mod(t,P);
        vec3 p=position; p.y=max(position.y-v*tau,.03); p.x+=.55*tau*(.25+aSeed.z*.3)+sin(tau*.9+aSeed.w*6.28)*.35; p.z+=cos(tau*.7+aSeed.z*6.28)*.35+tau*.08;
        vA=on*smoothstep(0.,.8,tau)*(1.-smoothstep(P-1.4,P,tau)); vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
        gl_PointSize=(.17+aSeed.z*.1)*(.75+.25*abs(cos(tau*1.7+aSeed.w*9.)))*uScale/-mv.z*on; vR=tau*(.8+aSeed.x)+aSeed.w*6.28; vC=mix(vec3(1.,.78,.86),vec3(1.,.95,.97),aSeed.z); }`,
    fragmentShader: `uniform sampler2D uMap; varying float vA,vR; varying vec3 vC;
      void main(){ vec2 q=gl_PointCoord-.5; float c=cos(vR),s=sin(vR); q=mat2(c,-s,s,c)*q+.5; vec4 t=texture2D(uMap,q); gl_FragColor=vec4(vC*t.rgb,t.a*vA*.9); if(gl_FragColor.a<.01) discard; }`,
  }));
  if (!reducedMotion && M.petals.length) {
    const pg = keep(new THREE.BufferGeometry()), pp = new Float32Array(M.petals.length * 3), ps = new Float32Array(M.petals.length * 4);
    M.petals.forEach((p, i) => { pp.set(p, i * 3); for (let k = 0; k < 4; k++) ps[i * 4 + k] = Math.random(); });
    pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('aSeed', new THREE.BufferAttribute(ps, 4));
    petals = new THREE.Points(pg, pm); petals.frustumCulled = false; scene.add(petals);
  }

  // Camera: fit the canopy to the viewport (portrait-safe), then a very small dolly + sway.
  let dist = 20, T = 0, raf = 0, last = 0, done = false, running = false;
  const resize = (w = canvas.clientWidth || 800, h = canvas.clientHeight || 600) => {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, Q.dpr)); renderer.setSize(w, h, false);
    const th = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2); cam.aspect = w / h; cam.updateProjectionMatrix();
    dist = Math.max(5.6 / th, 6.6 / (th * cam.aspect)); uScale.value = (h * renderer.getPixelRatio()) / (2 * th);
  };
  const draw = () => {
    uTime.value = T; const bl = smooth(tm.bloomBegin, tm.bloomEnd, T);
    glowMat.opacity = bl * 0.5; hazeMat.opacity = bl * 0.22;
    const k = smooth(0, tm.petalStart, T); cam.position.set(Math.sin(T * 0.11) * 0.5, 3.2, dist * (1.05 - 0.05 * k)); cam.lookAt(0, 4.4, 0);
    renderer.render(scene, cam);
  };
  const frame = (now) => {
    raf = requestAnimationFrame(frame); T += Math.min(0.05, (now - last) / 1000); last = now; draw();
    if (!done && T >= tm.done) { done = true; onComplete?.(); }
  };
  resize();
  return {
    duration: tm.done, resize,
    start() {
      if (running) return; running = true; last = performance.now();
      if (reducedMotion) { T = tm.petalStart; draw(); done = true; onComplete?.(); } else raf = requestAnimationFrame(frame);
    },
    stop() { running = false; cancelAnimationFrame(raf); },
    dispose() {
      this.stop(); disposables.forEach((d) => d.dispose()); renderer.dispose(); renderer.forceContextLoss(); scene.clear();
    },
  };
}