// The rooftop over downtown Dallas.
import * as THREE from 'three';
import { V, rnd, clamp, lerp, toon, part, glow, inkMat, drift } from './engine.js';
import { rbox } from './actors.js';
const M = new THREE.Object3D(),
  C = (c) => new THREE.Color(c);
const inst = (stage, geo, mat, list, ink = 0, cast = false) => {
  const m = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((o, i) => {
    M.position.set(...o.p);
    M.rotation.set(...(o.r || [0, 0, 0]));
    const s = o.s || 1;
    Array.isArray(s) ? M.scale.set(...s) : M.scale.setScalar(s);
    M.updateMatrix();
    m.setMatrixAt(i, M.matrix);
    if (o.c) m.setColorAt(i, C(o.c));
  });
  m.castShadow = cast;
  m.receiveShadow = true;
  m.frustumCulled = false;
  stage.add(m);
  if (ink) {
    const k = new THREE.InstancedMesh(geo, inkMat(ink), list.length);
    k.instanceMatrix = m.instanceMatrix;
    k.frustumCulled = false;
    stage.add(k);
    m.ink = k;
  }
  return m;
};

export const sky = (stage, p) => {
  const u = {
    time: { value: 0 },
    a: { value: C(p.top) },
    b: { value: C(p.mid) },
    c: { value: C(p.low) },
    sun: { value: C(p.sun) },
    cl: { value: C(p.cloud) },
    cs: { value: C(p.shade) },
    dir: { value: V(...p.dir).normalize() },
    sz: { value: p.size ?? 0.12 },
    amt: { value: p.clouds ?? 0.5 },
    star: { value: p.stars ?? 0 },
    dim: { value: 1 },
  };
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(420, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: u,
      vertexShader:
        'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 d; uniform float time, sz, amt, star, dim; uniform vec3 a, b, c, sun, cl, cs, dir;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float s = 0., w = .5; for (int i = 0; i < 5; i++) { s += n(p) * w; p = p * 2.03 + 7.1; w *= .5; } return s; }
      void main(){ vec3 v = normalize(d); float y = v.y; vec3 k = y > .22 ? mix(b, a, smoothstep(.22, .75, y)) : mix(c, b, smoothstep(-.02, .22, y)); float s = distance(v, dir);
        k = mix(k, sun, (1. - smoothstep(sz, sz * 1.03, s)) ); k += sun * .28 * (1. - smoothstep(sz, sz * 4.5, s)); k += sun * .12 * step(s, sz * 1.5);
        if (star > 0.) { vec2 g = vec2(atan(v.x, v.z) * 60., y * 70.); float q = h(floor(g)); vec2 f = fract(g) - .5; k += star * step(.965, q) * smoothstep(.22, .0, abs(f.x) + abs(f.y)) * (1.2 + sin(time * 3. + q * 90.)) * smoothstep(.02, .3, y); }
        if (y > .01) { vec2 q = v.xz / (y + .16) * 1.05 + time * .012; float f = fbm(q), t = 1. - amt * .62; float l = smoothstep(t, t + .025, f), z = smoothstep(t + .07, t + .095, fbm(q + vec2(.06, -.09))); k = mix(k, mix(cl, cs, z), l * smoothstep(.02, .14, y) * .95); }
        gl_FragColor = vec4(k * dim, 1.); }`,
    }),
  );
  m.frustumCulled = false;
  stage.add(m);
  stage.sky = u;
  stage.updaters.push((dt, t) => {
    u.time.value = t;
    u.dim.value = lerp(0.12, 1, stage.dim);
    if (stage.sun) {
      stage.sun.intensity = stage.sunK * 0.82 * lerp(0.06, 1, stage.dim);
      stage.hemi.intensity = stage.hemiK * lerp(0.22, 1, stage.dim);
      if (stage.fill) stage.fill.intensity *= lerp(0.15, 1, stage.dim);
    }
  });
  return u;
};
// sky, light and mood can glide from one chapter to the next
export const light = (stage, p) => {
  stage.light(p.light, p.amb1, p.amb2, p.ldir || [6, 12, 7], p.k ?? 2.1, p.ak ?? 1.05);
  stage.sunK = p.k ?? 2.1;
  stage.hemiK = p.ak ?? 1.05;
};
export const shift = (stage, p) => {
  const s = stage.sky;
  s.a.value.set(p.top);
  s.b.value.set(p.mid);
  s.c.value.set(p.low);
  s.sun.value.set(p.sun);
  s.cl.value.set(p.cloud);
  s.cs.value.set(p.shade);
  s.dir.value.set(...p.dir).normalize();
  s.sz.value = p.size ?? 0.12;
  s.amt.value = p.clouds ?? 0.5;
  s.star.value = p.stars ?? 0;
  stage.sun.color.set(p.light);
  stage.hemi.color.set(p.amb1);
  stage.hemi.groundColor.set(p.amb2);
  stage.sunK = p.k ?? 2.1;
  stage.hemiK = p.ak ?? 1.05;
  stage.scene.fog = p.fog ? new THREE.Fog(p.fog, 40, 210) : null;
};

export const court = (stage, p) => {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 2048;
  const g = c.getContext('2d'),
    X = (x) => 512 + x * 128,
    Z = (z) => 1024 + z * 128;
  g.fillStyle = p.out;
  g.fillRect(0, 0, 1024, 2048);
  g.fillStyle = p.in;
  g.fillRect(X(-3.05), Z(-6.7), 6.1 * 128, 13.4 * 128);
  g.fillStyle = p.kitchen;
  g.fillRect(X(-3.05), Z(-2.13), 6.1 * 128, 4.26 * 128);
  g.fillStyle = p.name || '#ffffff26';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const [s, z, r] of [
    ['モノ', 4.35, 0],
    ['リス', -4.35, 0],
  ]) {
    g.save();
    g.translate(512, Z(z));
    g.rotate(r);
    g.font = "400 232px 'Dela Gothic One', sans-serif";
    g.fillText(s, 0, 0, 740);
    g.restore();
  }
  g.strokeStyle = '#fff';
  g.lineWidth = 9;
  g.strokeRect(X(-3.05), Z(-6.7), 6.1 * 128, 13.4 * 128);
  g.beginPath();
  for (const z of [-2.13, 2.13]) {
    g.moveTo(X(-3.05), Z(z));
    g.lineTo(X(3.05), Z(z));
  }
  g.moveTo(512, Z(-6.7));
  g.lineTo(512, Z(-2.13));
  g.moveTo(512, Z(2.13));
  g.lineTo(512, Z(6.7));
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  const f = new THREE.Mesh(new THREE.PlaneGeometry(8, 16), toon('#fff', { map: t, rim: 0 }));
  f.rotation.x = -Math.PI / 2;
  f.position.y = 0.012;
  f.receiveShadow = true;
  stage.add(f);
  // net
  const n = document.createElement('canvas');
  n.width = n.height = 64;
  const q = n.getContext('2d');
  q.strokeStyle = p.net || '#1a1630';
  q.lineWidth = 7;
  q.strokeRect(0, 0, 64, 64);
  const nt = new THREE.CanvasTexture(n);
  nt.wrapS = nt.wrapT = THREE.RepeatWrapping;
  nt.repeat.set(66, 8.5);
  nt.anisotropy = 8;
  const net = (stage.net = new THREE.Mesh(
    new THREE.PlaneGeometry(6.9, 0.82, 40, 6),
    new THREE.MeshBasicMaterial({ map: nt, transparent: true, side: THREE.DoubleSide, alphaTest: 0.25 }),
  ));
  net.position.y = 0.46;
  stage.add(net);
  const tape = part(rbox(6.9, 0.075, 0.05, 0.02), toon('#fff'), 0.8);
  tape.position.y = 0.89;
  stage.add(tape);
  for (const x of [-3.5, 3.5]) {
    const o = part(new THREE.CylinderGeometry(0.05, 0.06, 1, 14), toon(p.post || '#20243a'), 1);
    o.position.set(x, 0.5, 0);
    stage.add(o);
  }
};
const ground = (stage, color, y = 0, s = 500) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), toon(color, { rim: 0 }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  m.receiveShadow = true;
  stage.add(m);
  return m;
};
const winTex = (lit, wall) => {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = wall;
  g.fillRect(0, 0, 128, 256);
  for (let y = 6; y < 250; y += 14)
    for (let x = 6; x < 120; x += 15) {
      g.fillStyle = Math.random() < 0.42 ? lit : '#00000055';
      g.fillRect(x, y, 9, 8);
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
// a city on the horizon, with one round-topped tower
const city = (
  stage,
  { wall, lit, z = -120, n = 90, h = [12, 52], y = -2, span = 210, tower = '#ffd9a0' },
) => {
  const l = [];
  for (let i = 0; i < n; i++) {
    const w = rnd(6, 13),
      H = rnd(...h) * (1 - Math.abs(i / n - 0.5) * 0.9);
    l.push({ p: [(i / n - 0.5) * span * 1.5 + rnd(-4, 4), y + H / 2, z - rnd(50)], s: [w, H, w] });
  }
  const m = inst(
    stage,
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ map: winTex(lit, wall) }),
    l,
  );
  stage.cityMat = m.material;
  const t = part(
    new THREE.CylinderGeometry(1.1, 1.8, 44, 10),
    new THREE.MeshBasicMaterial({ color: wall }),
    0,
    false,
  );
  t.position.set(-46, y + 22, z + 8);
  stage.add(t);
  const b = part(new THREE.IcosahedronGeometry(5.4, 1), glow(tower, 1), 1.5, false);
  b.position.set(-46, y + 46, z + 8);
  stage.add(b);
  return m;
};
export const DUSK = {
  top: '#2a1038',
  mid: '#c22f3f',
  low: '#ff9a4a',
  sun: '#ffe9a0',
  cloud: '#7a2145',
  shade: '#4d1638',
  dir: [0.55, 0.16, -1],
  size: 0.13,
  clouds: 0.8,
  light: '#ffb088',
  amb1: '#c77aa8',
  amb2: '#7a3a4a',
  fog: '#d9543f',
  k: 2.2,
  ldir: [-7, 11, 8],
};
export const roof = (stage) => {
  // kaiju: a rooftop court over a burning downtown
  sky(stage, DUSK);
  light(stage, DUSK);
  shift(stage, DUSK);
  court(stage, { out: '#3f4a6e', in: '#e0523a', kitchen: '#ffc247', name: '#ffffff33' });
  const b = part(rbox(17, 60, 21, 0.3), toon('#6d6480', { rim: 0 }), 1.6);
  b.position.set(0, -30.03, -0.4);
  stage.add(b);
  for (const [x, z, w, d] of [
    [-8.2, -0.4, 0.5, 21],
    [8.2, -0.4, 0.5, 21],
  ]) {
    const p = part(rbox(w, 1.1, d, 0.1), toon('#8d83a3'), 1.4);
    p.position.set(x, 0.5, z);
    stage.add(p);
  }
  const T = new THREE.Group(),
    tk = part(new THREE.CylinderGeometry(1.3, 1.3, 2.4, 22), toon('#b5683f'), 1.4);
  tk.position.y = 3.2;
  T.add(tk);
  const tp = part(new THREE.ConeGeometry(1.6, 1, 22), toon('#54496b'), 1.4);
  tp.position.y = 4.9;
  T.add(tp);
  for (const [x, z] of [
    [-0.8, -0.8],
    [0.8, -0.8],
    [-0.8, 0.8],
    [0.8, 0.8],
  ]) {
    const l = part(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8), toon('#3a3450'), 1);
    l.position.set(x, 1, z);
    T.add(l);
  }
  T.position.set(-6.4, 0, -7.6);
  stage.add(T);
  for (let i = 0; i < 3; i++) {
    const a = part(rbox(1.6, 1.1, 1.5, 0.12), toon('#c9c3d6'), 1.2);
    a.position.set(6.4, 0.55, -8 + i * 2);
    stage.add(a);
  }
  const l = [];
  for (let i = 0; i < 420; i++) {
    const x = rnd(-150, 150),
      z = rnd(-190, 5);
    if (Math.abs(x) < 17 && z > -52) continue;
    const h = rnd(22, 56) + (z < -60 ? rnd(26) : 0);
    l.push({ p: [x, -60 + h / 2 + 6, z], s: [rnd(7, 13), h, rnd(7, 13)] });
  }
  inst(
    stage,
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ map: winTex('#ffcf6b', '#4a2747') }),
    l,
  );
  const tw = part(
    new THREE.CylinderGeometry(1, 1.6, 70, 10),
    new THREE.MeshBasicMaterial({ color: '#4a2747' }),
    0,
    false,
  );
  tw.position.set(-42, -25, -70);
  stage.add(tw);
  const ball = part(new THREE.IcosahedronGeometry(5, 1), glow('#ffcf6b', 1.1), 1.5, false);
  ball.position.set(-42, 12, -70);
  stage.add(ball);
  // smoke columns
  const s = [];
  for (let k = 0; k < 6; k++) {
    const x = [-70, -34, 38, 74, 105, -100][k],
      z = -95 + rnd(-20, 20);
    for (let i = 0; i < 9; i++)
      s.push({ p: [x + i * i * 0.5, -18 + i * 7, z], s: 4 + i * 1.5, c: i < 2 ? '#ff8a3c' : '#3a1b38' });
  }
  inst(stage, new THREE.IcosahedronGeometry(1, 2), toon('#fff', { rim: 0.3 }), s);
  stage.ambientAdd(
    drift(14000, { color: '#ff8a3c', size: 26, box: [40, 18, 46], vel: [0.9, 1.5, 0.4], glowy: 1.7 }),
  );
};
