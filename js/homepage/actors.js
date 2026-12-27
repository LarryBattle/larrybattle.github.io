// Characters, paddles, the ball and the kaiju, all built from code.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { V, rnd, clamp, lerp, damp, toon, part, glow, inkMat, Ribbon, trailMat } from './engine.js';
export const rbox = (x, y, z, r = 0.04) =>
  new RoundedBoxGeometry(x, y, z, 3, Math.min(r, x / 2.01, y / 2.01, z / 2.01));

// ---------- faces: drawn like cel animation, swapped per expression ----------
const faces = {};
const face = (s, mood) => {
  const id = s.id + mood;
  if (faces[id]) return faces[id];
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d'),
    ink = '#1a1226';
  g.lineCap = g.lineJoin = 'round';
  if (s.beard) {
    g.fillStyle = s.hair;
    g.beginPath();
    g.moveTo(70, 292);
    g.quadraticCurveTo(84, 470, 256, 492);
    g.quadraticCurveTo(428, 470, 442, 292);
    g.quadraticCurveTo(420, 366, 350, 352);
    g.quadraticCurveTo(300, 330, 256, 342);
    g.quadraticCurveTo(212, 330, 162, 352);
    g.quadraticCurveTo(92, 366, 70, 292);
    g.fill();
    g.fillStyle = s.skin;
    g.beginPath();
    g.ellipse(256, 384, 58, 26, 0, 0, 7);
    g.fill();
  }
  const eye = (m) => {
    g.save();
    g.translate(256 + m * 88, 232);
    g.scale(m, 1);
    const shut = mood === 'happy' || mood === 'hurt';
    if (shut) {
      g.strokeStyle = ink;
      g.lineWidth = 15;
      g.beginPath();
      if (mood === 'happy') {
        g.moveTo(-46, 16);
        g.quadraticCurveTo(0, -46, 46, 16);
      } else {
        g.moveTo(-34, -26);
        g.lineTo(26, 2);
        g.lineTo(-34, 30);
      }
      g.stroke();
    } else {
      const h = mood === 'fierce' ? 46 : s.sleepy ? 30 : 60;
      g.save();
      g.beginPath();
      g.ellipse(0, 6, 50, h, 0, 0, 7);
      g.fillStyle = '#fff';
      g.fill();
      g.clip();
      const q = g.createLinearGradient(0, -50, 0, 60);
      q.addColorStop(0, ink);
      q.addColorStop(0.45, s.eye);
      q.addColorStop(1, s.eye2 || '#fff');
      g.fillStyle = q;
      g.beginPath();
      g.ellipse(-4, 4, 33, 52, 0, 0, 7);
      g.fill();
      g.fillStyle = ink;
      g.beginPath();
      g.ellipse(-4, 2, 14, 24, 0, 0, 7);
      g.fill();
      g.fillStyle = '#fff';
      g.beginPath();
      g.ellipse(-4 + 12 * m, -18, 12, 15, 0, 0, 7);
      g.fill();
      g.beginPath();
      g.arc(-4 - 13 * m, 26, 7, 0, 7);
      g.fill();
      g.restore();
      g.strokeStyle = ink;
      g.lineWidth = 17;
      g.beginPath();
      if (mood === 'fierce') {
        g.moveTo(-54, -16);
        g.quadraticCurveTo(-8, -44, 58, -48);
      } else {
        g.moveTo(-52, 6 - h * 0.4);
        g.quadraticCurveTo(0, -h - 20, 56, 2 - h * 0.35);
        g.lineTo(66, -10 - h * 0.3);
      }
      g.stroke();
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(-22, h + 6);
      g.quadraticCurveTo(10, h + 12, 36, h - 4);
      g.stroke();
    }
    g.strokeStyle = s.brow || s.hair;
    g.lineWidth = s.beard ? 20 : 14;
    g.beginPath();
    if (mood === 'fierce') {
      g.moveTo(-52, -62);
      g.lineTo(52, -98);
    } else if (mood === 'hurt') {
      g.moveTo(-46, -96);
      g.lineTo(46, -62);
    } else {
      g.moveTo(-48, -86);
      g.quadraticCurveTo(4, -112, 52, -84);
    }
    g.stroke();
    g.restore();
  };
  eye(-1);
  eye(1);
  g.strokeStyle = ink;
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(250, 300);
  g.lineTo(262, 306);
  g.stroke();
  const y = 382;
  g.lineWidth = 9;
  if (mood === 'fierce') {
    g.fillStyle = '#fff';
    g.beginPath();
    g.moveTo(214, y - 10);
    g.quadraticCurveTo(256, y + 2, 302, y - 18);
    g.quadraticCurveTo(292, y + 30, 246, y + 22);
    g.closePath();
    g.fill();
    g.stroke();
  } else if (mood === 'happy') {
    g.fillStyle = '#8c2338';
    g.beginPath();
    g.moveTo(206, y - 14);
    g.quadraticCurveTo(256, y, 306, y - 14);
    g.quadraticCurveTo(296, y + 48, 256, y + 48);
    g.quadraticCurveTo(216, y + 48, 206, y - 14);
    g.fill();
    g.stroke();
    g.fillStyle = '#fff';
    g.fillRect(222, y - 6, 68, 10);
  } else if (mood === 'hurt') {
    g.fillStyle = '#5c1830';
    g.beginPath();
    g.ellipse(256, y + 8, 24, 30, 0, 0, 7);
    g.fill();
    g.stroke();
  } else {
    g.beginPath();
    g.moveTo(228, y);
    g.quadraticCurveTo(262, y + 12, 290, y - 8);
    g.stroke();
  }
  if (s.blush !== false && mood !== 'fierce') {
    g.strokeStyle = '#ff6f7daa';
    g.lineWidth = 7;
    for (const m of [-1, 1])
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.moveTo(256 + m * 150 + i * 14 - 20, 322);
        g.lineTo(256 + m * 150 + i * 14 - 28, 342);
        g.stroke();
      }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return (faces[id] = t);
};

// ---------- paddle ----------
export const paddle = (color, mark = '') => {
  const p = new THREE.Group(),
    sh = new THREE.Shape();
  sh.moveTo(-0.05, 0.06);
  sh.bezierCurveTo(-0.09, 0.12, -0.125, 0.13, -0.125, 0.22);
  sh.lineTo(-0.125, 0.36);
  sh.quadraticCurveTo(-0.125, 0.44, -0.05, 0.44);
  sh.lineTo(0.05, 0.44);
  sh.quadraticCurveTo(0.125, 0.44, 0.125, 0.36);
  sh.lineTo(0.125, 0.22);
  sh.bezierCurveTo(0.125, 0.13, 0.09, 0.12, 0.05, 0.06);
  sh.closePath();
  const body = part(
    new THREE.ExtrudeGeometry(sh, {
      depth: 0.022,
      bevelSize: 0.008,
      bevelThickness: 0.006,
      bevelSegments: 2,
      curveSegments: 14,
    }),
    toon('#20243a'),
    0.7,
  );
  body.position.z = -0.011;
  p.add(body);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 400;
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.fillRect(0, 0, 256, 400);
  g.fillStyle = '#ffffffe8';
  for (const [y, h] of [
    [250, 44],
    [310, 14],
  ]) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(256, y - 110);
    g.lineTo(256, y - 110 + h);
    g.lineTo(0, y + h);
    g.fill();
  }
  g.fillStyle = '#0002';
  for (let y = 0; y < 400; y += 8)
    for (let x = ((y / 8) % 2) * 4; x < 256; x += 8) g.fillRect(x, y, 3, 3);
  g.fillStyle = '#17132b';
  g.font = "900 82px 'Dela Gothic One', sans-serif";
  g.textAlign = 'center';
  g.fillText(mark, 128, 118);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const fg = new THREE.ShapeGeometry(sh, 14),
    uv = fg.attributes.uv,
    ps = fg.attributes.position;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (ps.getX(i) + 0.125) / 0.25, (ps.getY(i) - 0.06) / 0.38);
  for (const s of [1, -1]) {
    const f = new THREE.Mesh(fg, toon('#fff', { map: t, rim: 0 }));
    f.scale.set(0.91 * s, 0.93, s);
    f.position.set(0, 0.018, 0.0185 * s);
    f.scale.z = 1;
    if (s < 0) {
      f.rotation.y = Math.PI;
      f.scale.x = 0.91;
    }
    p.add(f);
  }
  const grip = part(new THREE.CylinderGeometry(0.021, 0.024, 0.15, 12), toon('#2c3145'), 0.6);
  grip.position.y = -0.01;
  p.add(grip);
  for (let i = 0; i < 6; i++) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0035, 6, 14), toon('#5c6684'));
    w.rotation.set(Math.PI / 2 + 0.3, 0, 0);
    w.position.y = -0.07 + i * 0.023;
    p.add(w);
  }
  p.scale.setScalar(1.55);
  return p;
};

// ---------- fighters ----------
export const CAST = {
  hero: {
    id: 'hero',
    name: 'You',
    skin: '#f3c19b',
    hair: '#ff5a1f',
    brow: '#b53a0c',
    eye: '#1fa6b8',
    eye2: '#b9fff4',
    shirt: '#ffffff',
    trim: '#ff5a1f',
    shorts: '#243056',
    shoe: '#ffd23c',
    style: 'spikes',
    scarf: '#e5263c',
    paddle: '#ffd23c',
    num: '1',
  },
  larry: {
    id: 'larry',
    name: 'Larry',
    skin: '#8f5c3e',
    hair: '#17100e',
    eye: '#5a2e16',
    eye2: '#d08a4a',
    shirt: '#1c4fd8',
    trim: '#ffd23c',
    shorts: '#f4f1ea',
    shoe: '#ff5a1f',
    style: 'short',
    beard: true,
    scarf: '#ffd23c',
    band: '#ffd23c',
    paddle: '#ff5a1f',
    num: 'LB',
    blush: false,
  },
};
const DOWN = V(0, -1, 0),
  cap = (r, l, m, w) => part(new THREE.CapsuleGeometry(r, l, 6, 16), m, w),
  tmp = V();
export class Fighter {
  constructor(stage, spec, facing) {
    this.s = spec;
    this.stage = stage;
    const W = spec.wide || 1,
      root = (this.root = new THREE.Group()),
      skin = toon(spec.skin),
      shirt = toon(spec.shirt),
      trim = toon(spec.trim),
      shorts = toon(spec.shorts),
      shoe = toon(spec.shoe),
      hair = toon(spec.hair, { rim: 0.5 });
    root.rotation.y = this.face = facing;
    this.home = facing;
    const hips = (this.hips = new THREE.Group());
    hips.position.y = 0.84;
    root.add(hips);
    const pel = part(new THREE.CylinderGeometry(0.155 * W, 0.2 * W, 0.24, 20), shorts);
    pel.position.y = -0.03;
    pel.scale.z = 0.82;
    hips.add(pel);
    const tor = (this.tor = new THREE.Group());
    tor.position.y = 0.06;
    hips.add(tor);
    const chest = part(new THREE.CapsuleGeometry(0.165, 0.24, 8, 22), shirt);
    chest.scale.set(1.18 * W, 1, 0.82);
    chest.position.y = 0.23;
    tor.add(chest);
    const belt = part(new THREE.CylinderGeometry(0.172 * W, 0.172 * W, 0.045, 22), trim, 0.5);
    belt.scale.z = 0.84;
    belt.position.y = 0.04;
    tor.add(belt);
    // number on the back and front
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    g.font = `900 ${spec.num.length > 1 ? 66 : 96}px 'Dela Gothic One', sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = spec.trim;
    g.fillText(spec.num, 64, 70);
    const nt = new THREE.CanvasTexture(c);
    nt.colorSpace = THREE.SRGBColorSpace;
    for (const s of [1, -1]) {
      const n = new THREE.Mesh(
        new THREE.PlaneGeometry(0.21, 0.21),
        new THREE.MeshBasicMaterial({ map: nt, transparent: true }),
      );
      n.position.set(0, 0.27, s * 0.1425);
      n.rotation.y = s < 0 ? Math.PI : 0;
      tor.add(n);
    }
    const neck = part(new THREE.CylinderGeometry(0.055, 0.06, 0.1, 12), skin, 0.5);
    neck.position.y = 0.49;
    tor.add(neck);
    const head = (this.head = new THREE.Group());
    head.position.y = 0.72;
    tor.add(head);
    const sk = part(new THREE.SphereGeometry(0.232, 36, 28), skin, 1.1);
    sk.scale.set(0.98, 1.06, 0.97);
    head.add(sk);
    for (const s of [1, -1]) {
      const e = part(new THREE.SphereGeometry(0.045, 12, 10), skin, 0.7);
      e.position.set(s * 0.226, -0.02, 0);
      e.scale.set(0.6, 1, 0.8);
      head.add(e);
    }
    this.faceM = new THREE.MeshToonMaterial({
      map: face(spec, 'calm'),
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const f = new THREE.Mesh(
      new THREE.SphereGeometry(
        0.2335,
        40,
        40,
        0.14 * Math.PI,
        0.72 * Math.PI,
        0.2 * Math.PI,
        0.6 * Math.PI,
      ),
      this.faceM,
    );
    f.scale.set(0.985, 1.065, 0.985);
    head.add(f);
    this.hairdo(head, spec, hair, trim);
    const limb = (x, y, r1, l1, r2, l2, m1, m2) => {
      const a = new THREE.Group();
      a.position.set(x, y, 0);
      const u = cap(r1, l1, m1);
      u.position.y = -(l1 / 2 + r1 * 0.4);
      a.add(u);
      const b = new THREE.Group();
      b.position.y = -(l1 + r1 * 0.9);
      a.add(b);
      const w = cap(r2, l2, m2);
      w.position.y = -(l2 / 2 + r2 * 0.3);
      b.add(w);
      a.low = b;
      return a;
    };
    this.legs = [-1, 1].map((s) => {
      const L = limb(s * 0.1 * W, -0.08, 0.078 * W, 0.24, 0.06 * W, 0.24, skin, skin);
      const sr = part(new THREE.CylinderGeometry(0.1 * W, 0.115 * W, 0.2, 16), shorts);
      sr.position.y = -0.07;
      L.add(sr);
      const sock = part(new THREE.CylinderGeometry(0.066 * W, 0.066 * W, 0.1, 14), toon('#fff'), 0.6);
      sock.position.y = -0.24;
      L.low.add(sock);
      const sh = part(rbox(0.14 * W, 0.11, 0.3, 0.05), shoe);
      sh.position.set(0, -0.345, 0.055);
      L.low.add(sh);
      hips.add(L);
      return L;
    });
    this.arms = [-1, 1].map((s) => {
      const A = limb(s * 0.235 * W, 0.4, 0.056 * W, 0.17, 0.048 * W, 0.17, skin, skin);
      const sl = part(new THREE.CylinderGeometry(0.068 * W, 0.084 * W, 0.15, 16), shirt);
      sl.position.y = -0.045;
      A.add(sl);
      const cf = part(new THREE.CylinderGeometry(0.087 * W, 0.087 * W, 0.025, 16), trim, 0.4);
      cf.position.y = -0.12;
      A.add(cf);
      const h = part(new THREE.SphereGeometry(0.062 * W, 14, 12), skin, 0.8);
      h.position.y = -0.25;
      A.low.add(h);
      A.hand = h;
      const wb = part(new THREE.CylinderGeometry(0.056 * W, 0.056 * W, 0.05, 14), trim, 0.5);
      wb.position.y = -0.17;
      A.low.add(wb);
      tor.add(A);
      return A;
    });
    this.pad = paddle(spec.paddle, spec.num);
    this.pad.position.set(0, -0.03, 0);
    this.pad.rotation.set(Math.PI, 0, 0);
    this.arms[0].hand.add(this.pad);
    root.scale.setScalar(spec.big || 1);
    this.pos = root.position;
    this.vel = V();
    this.phase = rnd(6);
    this.sw = 1;
    this.kind = 'fore';
    this.y = 0;
    this.vy = 0;
    this.dir = V(-0.55, -0.35, 0.75);
    this.off = V(0.6, -0.35, 0.7);
    this.pose = 'ready';
    this.twist = 0;
    this.t = rnd(9);
    if (spec.scarf) {
      this.scarfs = [0, 1].map(() => {
        const r = new Ribbon(
          13,
          spec.band ? 0.035 : 0.055,
          toon(spec.scarf, { side: THREE.DoubleSide, rim: 0 }),
          spec.band ? 0.055 : 0.075,
        );
        stage.add(r.mesh);
        r.mesh.castShadow = true;
        return r;
      });
      if (!spec.band) {
        const k = part(new THREE.TorusGeometry(0.105, 0.05, 12, 22), toon(spec.scarf), 0.8);
        k.rotation.x = Math.PI / 2;
        k.position.y = 0.47;
        tor.add(k);
      }
    }
    this.aura = new THREE.Mesh(
      new THREE.ConeGeometry(0.75, 2.6, 28, 1, true),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          t: { value: 0 },
          k: { value: 0 },
          c: { value: new THREE.Color(spec.trim).multiplyScalar(1.5) },
        },
        vertexShader:
          'varying vec2 u; uniform float t; void main(){ u = uv; vec3 p = position; float w = sin(uv.x * 37.7 + t * 9.) * .1 * uv.y; p.xz *= 1. + w; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
        fragmentShader:
          'varying vec2 u; uniform float t, k; uniform vec3 c; void main(){ float n = sin(u.x * 50.3 + t * 7.) * sin(u.x * 25.1 - t * 11. + u.y * 6.); gl_FragColor = vec4(c, k * smoothstep(1., 0., u.y) * step(.15, n + .5 - u.y) * .6); }',
      }),
    );
    this.aura.position.y = 1.28;
    root.add(this.aura);
    this.auraK = 0;
    stage.add(root);
    stage.updaters.push((dt, t) => this.update(dt, t));
  }
  hairdo(head, s, m, trim) {
    const shell = (th, sc, tilt = -0.25) => {
      const h = part(new THREE.SphereGeometry(0.246, 32, 20, 0, 6.2832, 0, th), m, 1);
      h.material.side = THREE.DoubleSide;
      h.scale.setScalar(sc);
      h.rotation.x = tilt;
      head.add(h);
      return h;
    };
    const spike = (d, r, l, bend = 0, seg = 5) => {
      const c = part(new THREE.ConeGeometry(r, l, seg), m, 0.9);
      const v = V(...d).normalize();
      c.position.copy(v).multiplyScalar(0.2 + l * 0.32);
      c.quaternion.setFromUnitVectors(V(0, 1, 0), v.add(V(0, bend * 0.5, -bend)).normalize());
      head.add(c);
    };
    if (s.style === 'spikes') {
      shell(1.5, 1.02, -0.42);
      for (const [x, y, z, r, l] of [
        [0, 1, 0.1, 0.1, 0.34],
        [0.45, 0.9, 0.1, 0.1, 0.32],
        [-0.45, 0.9, 0.1, 0.1, 0.32],
        [0.8, 0.6, -0.1, 0.1, 0.3],
        [-0.8, 0.6, -0.1, 0.1, 0.3],
        [0.2, 0.9, -0.45, 0.11, 0.36],
        [-0.25, 0.85, -0.5, 0.11, 0.36],
        [0.6, 0.5, -0.65, 0.11, 0.32],
        [-0.6, 0.5, -0.65, 0.11, 0.32],
        [0, 0.35, -1, 0.12, 0.34],
        [0.5, 0.05, -0.9, 0.1, 0.28],
        [-0.5, 0.05, -0.9, 0.1, 0.28],
        [0, -0.2, -1, 0.1, 0.24],
      ])
        spike([x, y, z], r, l, 0.35);
      for (const [x, y, z] of [
        [-0.55, 0.66, 0.72],
        [-0.18, 0.74, 0.85],
        [0.22, 0.74, 0.85],
        [0.58, 0.64, 0.7],
      ]) {
        const c = part(new THREE.ConeGeometry(0.062, 0.2, 4), m, 0.8);
        c.position.set(x * 0.25, y * 0.25 - 0.012, z * 0.25);
        c.rotation.set(Math.PI - 0.35, 0, x * 0.55);
        head.add(c);
      }
      for (const q of [-1, 1]) {
        const c = part(new THREE.ConeGeometry(0.045, 0.2, 4), m, 0.7);
        c.position.set(q * 0.225, -0.02, 0.075);
        c.rotation.x = Math.PI;
        head.add(c);
      }
    }
    if (s.style === 'short') {
      shell(1.28, 1.015, -0.3);
      const top = part(new THREE.SphereGeometry(0.2, 24, 14, 0, 6.2832, 0, 1.2), m, 0);
      top.scale.set(1.05, 0.82, 1.02);
      top.position.set(0, 0.085, -0.02);
      head.add(top);
    }
    if (s.band) {
      const b = part(new THREE.TorusGeometry(0.243, 0.013, 10, 48), toon(s.band), 0.7);
      b.scale.set(1, 1, 2.4);
      b.rotation.x = Math.PI / 2 - 0.12;
      b.position.y = 0.098;
      head.add(b);
    }
    if (s.style === 'hood') {
      const cl = toon(s.shirt, { side: THREE.DoubleSide });
      const h = part(new THREE.SphereGeometry(0.29, 32, 24, 0, 6.2832, 0, 1.9), cl, 1);
      h.rotation.x = -0.72;
      h.position.set(0, 0.01, -0.045);
      head.add(h);
      const t = part(new THREE.ConeGeometry(0.13, 0.34, 16), cl, 1);
      t.position.set(0.03, 0.28, -0.2);
      t.rotation.x = -0.95;
      head.add(t);
      for (const x of [-0.13, -0.04, 0.06, 0.14]) {
        const c = part(new THREE.ConeGeometry(0.055, 0.2, 4), m, 0.7);
        c.position.set(x, 0.15, 0.185);
        c.rotation.set(Math.PI - 0.25, 0, x * 2);
        head.add(c);
      }
    }
    if (s.style === 'block') {
      const t = part(rbox(0.42, 0.16, 0.4, 0.05), m, 1.1);
      t.position.set(0, 0.2, -0.02);
      head.add(t);
      for (const x of [-1, 1]) {
        const b = part(rbox(0.07, 0.26, 0.22, 0.02), m, 0.9);
        b.position.set(x * 0.225, 0.07, -0.04);
        head.add(b);
        const p = part(rbox(0.26, 0.2, 0.3, 0.05), toon(s.shirt), 1.2);
        p.position.set(x * 0.34, 0.44, 0);
        this.tor.add(p);
        const q = part(rbox(0.14, 0.06, 0.31, 0.02), trim, 0.6);
        q.position.set(x * 0.34, 0.48, 0);
        this.tor.add(q);
      }
    }
    if (s.style === 'long') {
      shell(1.55, 1.03, -0.4);
      for (const x of [-0.17, -0.09, 0, 0.09, 0.17]) {
        const c = part(new THREE.CapsuleGeometry(0.055, 0.62, 4, 10), m, 0.9);
        c.position.set(x, -0.27, -0.17 + Math.abs(x) * 0.3);
        c.rotation.x = 0.14;
        head.add(c);
      }
      for (const [x, r] of [
        [-0.14, 0.3],
        [-0.05, 0.1],
        [0.05, -0.1],
        [0.14, -0.3],
      ]) {
        const c = part(new THREE.ConeGeometry(0.058, 0.19, 4), m, 0.7);
        c.position.set(x, 0.142, 0.19);
        c.rotation.set(Math.PI - 0.2, 0, -r);
        head.add(c);
      }
      for (const x of [-1, 1]) {
        const c = part(new THREE.CapsuleGeometry(0.036, 0.34, 4, 8), m, 0.8);
        c.position.set(x * 0.222, -0.13, 0.08);
        head.add(c);
        const h = part(new THREE.ConeGeometry(0.045, 0.16, 8), trim, 0.7);
        h.position.set(x * 0.13, 0.26, 0.02);
        h.rotation.z = -x * 0.4;
        head.add(h);
      }
    }
  }
  mood(m, hold = 0) {
    if (this.md !== m) {
      this.md = m;
      this.faceM.map = face(this.s, m);
    }
    this.moodT = hold;
  }
  swing(kind) {
    this.kind = kind;
    this.sw = 0;
    this.pose = 'ready';
    if (kind === 'smash') {
      this.vy = 3.6;
      this.y = 0.05;
    }
    if (kind === 'dive') {
      this.vy = 2.2;
      this.y = 0.05;
    }
  }
  // run towards a point, no faster than speed; returns distance left
  run(x, z, speed, dt) {
    const dx = x - this.pos.x,
      dz = z - this.pos.z,
      d = Math.hypot(dx, dz),
      s = Math.min(speed, d * 9);
    if (d > 0.01) {
      this.pos.x += (dx / d) * Math.min(d, s * dt);
      this.pos.z += (dz / d) * Math.min(d, s * dt);
      this.vel.set((dx / d) * s, 0, (dz / d) * s);
    } else this.vel.set(0, 0, 0);
    this.moving = 0.12;
    return d;
  }
  handPos() {
    return this.pad.localToWorld(V(0, 0.25, 0));
  }
  update(dt, t) {
    this.t += dt;
    if ((this.moving -= dt) < 0) this.vel.multiplyScalar(Math.exp(-8 * dt));
    if (this.moodT > 0 && (this.moodT -= dt) <= 0) this.mood('calm');
    if (this.y > 0 || this.vy > 0) {
      this.y += this.vy * dt;
      this.vy -= 11 * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        this.stage.ring(this.pos.clone().setY(0.05), '#fff', 0.8, 0.3);
      }
    }
    this.pos.y = this.y;
    const sp = this.vel.length(),
      r = clamp(sp / 5),
      c = Math.cos(this.face),
      s = Math.sin(this.face),
      lx = this.vel.x * c - this.vel.z * s,
      lz = this.vel.x * s + this.vel.z * c;
    this.phase += (sp * 2.9 + 1) * dt;
    const P = this.phase,
      air = this.y > 0.02;
    this.sw = Math.min(1, this.sw + dt / (this.kind === 'smash' ? 0.5 : 0.42));
    const k = this.sw,
      win = this.pose === 'win',
      lose = this.pose === 'lose',
      talk = this.pose === 'talk',
      crouch = win || talk ? 0 : lose ? 0.16 : 0.07 + (1 - r) * Math.sin(this.t * 5) * 0.012;
    this.hips.position.y =
      0.84 -
      crouch +
      Math.abs(Math.sin(P)) * 0.045 * r +
      (win ? Math.abs(Math.sin(this.t * 6)) * 0.16 : 0);
    this.hips.rotation.set(
      clamp(lz * 0.045, -0.25, 0.3) + (lose ? 0.35 : 0),
      0,
      clamp(lx * -0.05, -0.3, 0.3),
    );
    this.legs.forEach((L, i) => {
      const q = Math.sin(P + i * Math.PI),
        b = lerp(0.3, 0.1, talk || win ? 1 : 0);
      L.rotation.x = air ? (i ? -0.9 : 0.4) : lerp(-b - (lose ? 0.5 : 0), q * 0.95, r);
      L.rotation.z = (i ? 1 : -1) * lerp(talk || win ? 0.04 : 0.17, 0.03, r);
      L.low.rotation.x = air
        ? 1.1
        : lerp(b * 2 + (lose ? 1.1 : 0), Math.max(0, Math.sin(P + i * Math.PI - 1.4)) * 1.5 + 0.15, r);
    });
    const K = {
      fore: [[-0.9, -0.1, -0.65], [-0.85, -0.12, 0.6], [0.55, 0.5, 0.65], -0.75, 0.7],
      back: [[0.75, 0.05, 0.3], [-0.05, -0.1, 1], [-0.9, 0.45, 0.2], 0.75, -0.5],
      smash: [[-0.3, 0.85, -0.55], [-0.2, 1, 0.45], [0.3, -0.6, 0.75], -0.5, 0.55],
      dive: [[-0.8, 0.1, 0.2], [-0.9, 0.05, 0.55], [-0.2, 0.5, 0.8], -0.3, 0.5],
    }[this.kind];
    let tw = 0,
      d = tmp;
    if (k < 1) {
      const a = K[0],
        b = K[1],
        e = K[2];
      if (k < 0.2) {
        d.set(...a);
        tw = K[3];
      } else if (k < 0.42) {
        const q = (k - 0.2) / 0.22;
        d.set(...a).lerp(V(...b), q);
        tw = lerp(K[3], K[4] * 0.5, q);
      } else {
        const q = (k - 0.42) / 0.58;
        d.set(...b).lerp(V(...e), Math.min(1, q * 1.6));
        tw = lerp(K[4] * 0.5, K[4], q);
      }
    } else if (win) d.set(-0.35, 0.95, 0.1);
    else if (lose) d.set(-0.2, -1, 0.15);
    else if (talk) d.set(-0.4, -0.75, 0.3);
    else if (this.pose === 'charge') d.set(-0.7, 0.4, -0.6);
    else d.set(-0.5, -0.35, 0.75).add(V(0, Math.sin(P * 2) * 0.1 * r, 0));
    this.dir.lerp(d, 1 - Math.exp(-(k < 1 ? 46 : 12) * dt));
    this.twist = damp(this.twist, tw, 26, dt);
    this.tor.rotation.set(k < 1 && this.kind === 'smash' ? lerp(-0.35, 0.5, k) : 0.08, this.twist, 0);
    this.arms[0].quaternion.setFromUnitVectors(DOWN, d.copy(this.dir).normalize());
    this.arms[0].low.rotation.x = k < 1 ? -0.25 : -0.75;
    d.set(
      ...(win
        ? [0.35, 0.95, 0.1]
        : lose
          ? [0.2, -1, 0.1]
          : talk
            ? [0.45, -0.7, 0.45 + Math.sin(this.t * 3) * 0.1]
            : k < 1
              ? [0.8, 0.1, 0.4]
              : [0.5, -0.45 + Math.sin(P + 1) * 0.15 * r, 0.6]),
    );
    this.off.lerp(d, 1 - Math.exp(-12 * dt));
    this.arms[1].quaternion.setFromUnitVectors(DOWN, d.copy(this.off).normalize());
    this.arms[1].low.rotation.x = -0.7;
    this.head.rotation.set(
      (lose ? 0.5 : -0.02) + Math.sin(this.t * 2.2) * 0.02,
      -this.twist * 0.8 + (this.look || 0),
      0,
    );
    this.root.rotation.y = this.face;
    this.root.rotation.z =
      this.kind === 'dive' && k < 1 ? Math.sin(k * Math.PI) * 0.7 * (this.diveDir || 1) : 0;
    if (this.spin) {
      this.root.rotation.y += this.spin;
      this.spin = Math.max(0, this.spin - dt * 14);
    }
    this.aura.material.uniforms.t.value = t;
    this.aura.material.uniforms.k.value = damp(this.aura.material.uniforms.k.value, this.auraK, 8, dt);
    this.aura.visible = this.aura.material.uniforms.k.value > 0.02;
    if (this.scarfs && dt > 0) {
      this.root.updateMatrixWorld(true);
      const back = V(Math.sin(this.face), 0, Math.cos(this.face)).multiplyScalar(-26);
      this.scarfs.forEach((q, i) => {
        const a = (this.s.band ? this.head : this.tor).localToWorld(
          this.s.band ? V((i - 0.5) * 0.05, 0.09, -0.25) : V((i - 0.5) * 0.12, 0.47, -0.13),
        );
        q.sim(a, Math.min(dt, 0.03), t + i * 2, back);
        q.draw(this.stage.cam, false);
      });
    }
  }
}

// ---------- the ball: every flight is solved exactly, so timing is always fair ----------
export const GRAV = 11;
const holes = (() => {
  const g = new THREE.SphereGeometry(0.022, 8, 6),
    a = [],
    n = 26;
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n,
      r = Math.sqrt(1 - y * y),
      t = i * 2.39996;
    a.push(V(r * Math.cos(t), y, r * Math.sin(t)).multiplyScalar(0.094));
  }
  return { g, a };
})();
export class Ball {
  constructor(stage, { color = '#e9ff3a', trail = '#e9ff3a', size = 1.25, bomb = false } = {}) {
    this.stage = stage;
    this.color = trail;
    this.m = new THREE.Group();
    this.m.add(
      part(
        new THREE.SphereGeometry(0.105, 24, 18),
        toon(color, { emissive: color, emissiveIntensity: 0.45 }),
        1.1,
      ),
    );
    const h = new THREE.InstancedMesh(
      holes.g,
      new THREE.MeshBasicMaterial({ color: bomb ? '#ff2f2f' : '#5d7a00' }),
      holes.a.length,
    );
    holes.a.forEach((p, i) => h.setMatrixAt(i, new THREE.Matrix4().setPosition(p)));
    this.m.add(h);
    if (bomb)
      for (const a of holes.a) {
        const c = part(
          new THREE.ConeGeometry(0.03, 0.1, 6),
          toon('#ff2f2f', { emissive: '#ff0000', emissiveIntensity: 0.6 }),
          0.5,
        );
        c.position.copy(a).multiplyScalar(1.35);
        c.quaternion.setFromUnitVectors(V(0, 1, 0), a.clone().normalize());
        this.m.add(c);
      }
    this.m.scale.setScalar(size);
    this.bomb = bomb;
    this.tr = new Ribbon(22, 0.11 * size, trailMat(trail));
    this.sh = new THREE.Mesh(
      new THREE.CircleGeometry(0.16 * size, 20),
      new THREE.MeshBasicMaterial({
        color: '#0b0820',
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      }),
    );
    this.sh.rotation.x = -Math.PI / 2;
    stage.add(this.m, this.tr.mesh, this.sh);
    this.t = 0;
    this.pl = null;
    this.p = this.m.position;
  }
  // from -> land in t1 seconds, then one bounce to the contact point in t2 seconds. With air, contact comes before the bounce.
  fly(from, land, t1, contact, t2, o = {}) {
    const s = (a, b, t) => V((b.x - a.x) / t, (b.y - a.y) / t + (GRAV * t) / 2, (b.z - a.z) / t);
    this.pl = {
      a: from.clone(),
      va: s(from, land, t1),
      t1,
      b: land.clone(),
      vb: contact ? s(land, contact, t2) : null,
      t2: t2 || 0,
      c: contact || land.clone(),
      tc: t1 + (t2 || 0),
      hold: 0,
      ...o,
    };
    this.t = 0;
    this.bounced = false;
    this.tr.reset(from);
    this.p.copy(from);
  }
  at(t, out) {
    const p = this.pl,
      q = t < p.t1 || !p.vb,
      a = q ? p.a : p.b,
      v = q ? p.va : p.vb,
      s = q ? t : t - p.t1;
    return out.set(a.x + v.x * s, a.y + v.y * s - (GRAV * s * s) / 2, a.z + v.z * s);
  }
  recolor(c) {
    this.tr.mesh.material.uniforms.c.value.set(c).multiplyScalar(1.6);
    this.color = c;
  }
  update(dt) {
    const p = this.pl;
    if (!p) return;
    if (p.hold > 0 && this.t >= p.tc - p.holdAt) {
      p.hold -= dt;
      this.m.rotation.y += dt * 30;
      if (Math.random() < 0.5)
        this.stage.sparks.emit(this.p, 2, { color: '#a8dcff', speed: 1.5, up: 0, size: 50, grav: 0 });
      return;
    }
    this.t += dt;
    this.at(this.t, this.p);
    if (!this.bounced && p.vb && this.t >= p.t1) {
      this.bounced = true;
      this.stage.ring(p.b.clone().setY(0.05), this.color, 0.75, 0.35);
      this.stage.sparks.emit(p.b, 14, { color: this.color, speed: 2.4, up: 1, size: 40, life: 0.4 });
    }
    if (this.p.y < 0.1 && this.t > p.tc) this.p.y = 0.1 + Math.abs(Math.sin(this.t * 9)) * 0.15;
    this.m.rotation.x += dt * 14;
    this.m.rotation.y += dt * 9;
    this.tr.push(this.p);
  }
  draw(cam) {
    this.tr.draw(cam);
    this.sh.position.set(this.p.x, 0.035, this.p.z);
    this.sh.scale.setScalar(clamp(1.5 - this.p.y * 0.2, 0.5, 1.5));
    this.sh.visible = this.m.visible && this.p.z > -9;
  }
  remove() {
    this.stage.scene.remove(this.m, this.tr.mesh, this.sh);
    this.pl = null;
    this.gone = true;
  }
}
// timing ring that closes on the ball as it reaches you
export class Cue {
  constructor(stage) {
    this.stage = stage;
    const mk = (a, b, c) => {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(a, b, 56),
        new THREE.MeshBasicMaterial({
          color: c,
          transparent: true,
          depthTest: false,
          depthWrite: false,
        }),
      );
      m.renderOrder = 20;
      stage.add(m);
      return m;
    };
    this.a = mk(0.3, 0.335, '#ffffff');
    this.b = mk(0.93, 1, '#ffd23c');
    this.foot = mk(0.42, 0.52, '#ffd23c');
    this.foot.rotation.x = -Math.PI / 2;
    this.foot.material.depthTest = true;
  }
  show(ball, left, color = '#ffd23c') {
    const v = !!ball;
    this.a.visible = this.b.visible = this.foot.visible = v;
    if (!v) return;
    const c = ball.pl.c;
    for (const m of [this.a, this.b]) {
      m.position.copy(c);
      m.quaternion.copy(this.stage.cam.quaternion);
    }
    this.foot.position.set(c.x, 0.05, c.z);
    const q = clamp(left / 0.9, 0, 1.3),
      hot = Math.abs(left) < 0.085;
    this.b.scale.setScalar(0.33 + q * 1.35);
    this.b.material.color.set(hot ? '#7dff6a' : color).multiplyScalar(hot ? 2 : 1.2);
    this.b.material.opacity = clamp(1.5 - q);
    this.a.material.opacity = clamp(1.4 - q);
    this.a.material.color.set(hot ? '#7dff6a' : '#fff');
  }
}

// ---------- the Monolith: a server-rack kaiju with 14 parts to break ----------
export class Kaiju {
  constructor(stage) {
    this.stage = stage;
    const g = (this.g = new THREE.Group()),
      dark = toon('#3a3548', { rim: 0.6 }),
      mid = toon('#5b5470', { rim: 0.6 }),
      bone = toon('#d8cbb4');
    this.dark = dark;
    g.position.set(0, -13, -29);
    g.scale.setScalar(1.14);
    const B = (x, y, z, w, h, d, m = dark, r = 0.5, par = g, o = 2.2) => {
      const b = part(rbox(w, h, d, r), m, o, false);
      b.position.set(x, y, z);
      par.add(b);
      return b;
    };
    this.body = new THREE.Group();
    g.add(this.body);
    const b = this.body;
    B(0, 12, 0, 15, 13, 7, dark, 0.9, b);
    B(0, 4.5, 0, 11, 6, 6, mid, 0.8, b);
    for (let i = 0; i < 6; i++) B(0, 7 + i * 1.9, 3.55, 12.6, 0.22, 0.3, mid, 0.08, b, 1);
    for (const s of [-1, 1]) {
      const c = part(new THREE.ConeGeometry(1.5, 6, 6), bone, 2, false);
      c.position.set(s * 8.2, 19.5, -0.5);
      c.rotation.z = -s * 0.5;
      b.add(c);
      for (let i = 0; i < 3; i++) {
        const p = part(new THREE.ConeGeometry(0.9, 4 - i * 0.6, 5), bone, 1.6, false);
        p.position.set(s * (2.4 + i * 1.9), 20 - i * 0.5, -3);
        p.rotation.x = -0.4;
        b.add(p);
      }
    }
    const head = (this.head = new THREE.Group());
    head.position.set(0, 20.6, 1.6);
    b.add(head);
    B(0, 0, 0, 6.4, 4.6, 5.4, dark, 0.8, head);
    this.jaw = B(0, -2.6, 0.9, 5.4, 1.5, 4.8, mid, 0.4, head);
    for (let i = 0; i < 6; i++) {
      const t = part(new THREE.ConeGeometry(0.35, 1, 5), bone, 1, false);
      t.position.set(-2.1 + i * 0.84, -1.9, 3);
      t.rotation.x = Math.PI;
      head.add(t);
    }
    this.eyeM = glow('#ff3b1f', 2.6);
    for (const s of [-1, 1]) {
      const e = new THREE.Mesh(rbox(1.7, 0.65, 0.3, 0.1), this.eyeM);
      e.position.set(s * 1.65, 0.5, 2.75);
      e.rotation.z = s * 0.32;
      head.add(e);
      const h = part(new THREE.ConeGeometry(0.95, 5, 6), bone, 1.8, false);
      h.position.set(s * 3, 3.4, -0.4);
      h.rotation.z = -s * 0.55;
      head.add(h);
    }
    this.arms = [-1, 1].map((s) => {
      const a = new THREE.Group();
      a.position.set(s * 9.2, 17, 0.5);
      B(s * 0.8, -3.6, 0, 3.6, 8.2, 3.8, mid, 0.8, a);
      const f = new THREE.Group();
      f.position.set(s * 0.8, -7.4, 0);
      a.add(f);
      B(0, -2.6, 1.6, 4.4, 5.6, 4.6, dark, 0.8, f);
      for (let i = 0; i < 3; i++) {
        const c = part(new THREE.ConeGeometry(0.55, 2.4, 6), bone, 1.4, false);
        c.position.set(-1.3 + i * 1.3, -6, 2.6);
        c.rotation.x = Math.PI;
        f.add(c);
      }
      a.fist = f;
      b.add(a);
      return a;
    });
    this.weak = [];
    const spots = [
      [-5, 16, 3.7],
      [-3, 16, 3.7],
      [3, 16, 3.7],
      [5, 16, 3.7],
      [-5.6, 13.2, 3.7],
      [-3.2, 13.2, 3.7],
      [3.2, 13.2, 3.7],
      [5.6, 13.2, 3.7],
      [-4.4, 10.2, 3.7],
      [4.4, 10.2, 3.7],
      [-2.2, 8.6, 3.7],
      [2.2, 8.6, 3.7],
      [-1.3, 17.4, 3.7],
      [1.3, 17.4, 3.7],
    ];
    spots.forEach(([x, y, z], i) => {
      const m = part(
        rbox(1.75, 1.75, 1.1, 0.2),
        toon('#ffb02e', { emissive: '#ff7a12', emissiveIntensity: 0.75 }),
        1.8,
        false,
      );
      m.position.set(x, y, z);
      b.add(m);
      const l = new THREE.Mesh(rbox(1.1, 0.22, 0.1, 0.05), glow('#fff3c0', 1.6));
      l.position.set(0, 0.3, 0.56);
      m.add(l);
      const l2 = l.clone();
      l2.position.y = -0.25;
      m.add(l2);
      this.weak.push({ m, hp: 4, max: 4, id: i });
    });
    this.core = part(
      new THREE.IcosahedronGeometry(1.75, 1),
      toon('#ff3b6b', { emissive: '#ff1f4d', emissiveIntensity: 0.55 }),
      2,
      false,
    );
    this.core.position.set(0, 13, 3.6);
    b.add(this.core);
    this.core.visible = false;
    this.lid = B(0, 13, 3.7, 3.8, 3.8, 0.8, mid, 0.3, b);
    stage.add(g);
    this.t = 0;
    this.hurt = 0;
    this.throwT = [9, 9];
    this.rise = 0;
    this.z = -29;
    stage.updaters.push((dt, t) => this.update(dt, t));
  }
  // how far away it stands: -29 is face to face
  standAt(z, now) {
    this.z = z;
    if (now) this.g.position.z = z;
  }
  where(m) {
    return m.getWorldPosition(V());
  }
  hand(i) {
    return this.arms[i].fist.localToWorld(V(0, -5, 3));
  }
  toss(i) {
    this.throwT[i] = 0;
  }
  update(dt, t) {
    this.t += dt;
    this.hurt = Math.max(0, this.hurt - dt * 3);
    this.rise = damp(this.rise, this.down ? 0 : 1, this.down ? 0.8 : 1.6, dt);
    this.g.position.y = lerp(-26, -7.5, this.rise);
    this.g.position.z = damp(this.g.position.z, this.z, 1.3, dt);
    this.g.rotation.z = this.down ? damp(this.g.rotation.z, 0.4, 1, dt) : 0;
    this.body.rotation.set(
      Math.sin(t * 0.9) * 0.03 - this.hurt * 0.08,
      Math.sin(t * 0.6) * 0.06,
      Math.sin(t * 0.5) * 0.025,
    );
    this.head.rotation.set(-this.hurt * 0.3 + (this.roar > 0 ? -0.35 : 0), Math.sin(t * 0.7) * 0.16, 0);
    this.roar = Math.max(0, (this.roar || 0) - dt);
    this.jaw.position.y = damp(this.jaw.position.y, this.roar > 0 ? -4 : -2.6, 10, dt);
    this.dark.emissive.setRGB(this.hurt * 0.5, this.hurt * 0.15, this.hurt * 0.1);
    this.arms.forEach((a, i) => {
      const k = (this.throwT[i] += dt),
        s = i ? 1 : -1;
      const lift =
        k < 0.35
          ? k / 0.35
          : k < 0.55
            ? 1
            : k < 0.75
              ? 1 - ((k - 0.55) / 0.2) * 1.4
              : k < 1.4
                ? -0.4 + ((k - 0.75) / 0.65) * 0.4
                : 0;
      a.rotation.x = -0.2 - lift * 1.7 + Math.sin(t + i) * 0.06;
      a.rotation.z = s * 0.14;
    });
    this.weak.forEach((w) => {
      if (w.m.visible) {
        const p = 1 + Math.sin(t * 5 + w.id) * 0.035 + (w.aim ? 0.14 : 0);
        w.m.scale.setScalar(p);
      }
    });
    if (this.core.visible) {
      this.core.rotation.y += dt * 2;
      this.core.scale.setScalar(1 + Math.sin(t * 9) * 0.06);
    }
  }
}
