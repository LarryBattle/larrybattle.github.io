// Renderer, cel shading, post effects, particles, camera and sound.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const INK = new THREE.Color('#17132b');

// ---------- cel shading ----------
const steps = new THREE.DataTexture(new Uint8Array([96, 96, 176, 255]), 4, 1, THREE.RedFormat);
steps.minFilter = steps.magFilter = THREE.NearestFilter;
steps.needsUpdate = true;
export const toon = (color, o = {}) => {
  const { rim = 0.35, ...rest } = o,
    m = new THREE.MeshToonMaterial({ color, gradientMap: steps, ...rest });
  if (rim)
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `float rimV = 1. - max(dot(normalize(normal), normalize(vViewPosition)), 0.); outgoingLight += diffuseColor.rgb * smoothstep(.62, .7, rimV) * ${rim.toFixed(2)};\n#include <opaque_fragment>`,
      );
    };
  return m;
};
const inks = {};
export const inkMat = (w = 1, c = INK) =>
  (inks[w + c.getHexString()] ||= new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { w: { value: w * 0.0022 }, c: { value: c } },
    vertexShader: `uniform float w; void main(){ vec4 p = vec4(position, 1.); vec3 n = normal;
    #ifdef USE_INSTANCING
      p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
    #endif
    p = modelViewMatrix * p; p.xyz += normalize(normalMatrix * n) * w * clamp(-p.z, 1.5, 30.); gl_Position = projectionMatrix * p; }`,
    fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.); }',
  }));
// a mesh with an ink outline
export const part = (geo, mat, w = 1, cast = true) => {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = true;
  if (w) {
    const o = new THREE.Mesh(geo, inkMat(w));
    o.raycast = () => {};
    m.add(o);
    m.ink = o;
  }
  return m;
};
export const glow = (color, k = 2.4, o = {}) =>
  new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), ...o });

// ---------- final pass: speed lines, impact frames, flash, darkness ----------
const Finish = {
  uniforms: {
    tDiffuse: { value: null },
    time: { value: 0 },
    lines: { value: 0 },
    impact: { value: 0 },
    tint: { value: new THREE.Color('#fff') },
    flash: { value: 0 },
    dark: { value: 0 },
    aspect: { value: 1 },
    center: { value: new THREE.Vector2(0.5, 0.5) },
  },
  vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `varying vec2 u; uniform sampler2D tDiffuse; uniform float time, lines, impact, flash, dark, aspect; uniform vec3 tint; uniform vec2 center;
    float h(float n){ return fract(sin(n * 127.1) * 43758.5); }
    void main(){ vec2 d = (u - center) * vec2(aspect, 1.); float r = length(d), ca = lines * .004 * r;
      vec3 c = vec3(texture2D(tDiffuse, u + d * ca).r, texture2D(tDiffuse, u).g, texture2D(tDiffuse, u - d * ca).b);
      if (lines > .01) { float a = atan(d.y, d.x) * 28.6, f = floor(time * 18.), k = h(floor(a) + f * 13.), e = .62 - lines * .3 + k * .35; float w = abs(fract(a) - .5) * 2.; c = mix(c, vec3(1.), smoothstep(e, e + .3, r) * step(w, .25 + k * .5) * step(.55, k) * min(lines, 1.) * .85); }
      if (impact > .01) { float l = dot(c, vec3(.3, .6, .1)); vec3 b = mix(vec3(.02, .015, .05), tint, step(.36, l)); c = mix(c, b, step(.02, impact)); }
      c *= 1. - dark * smoothstep(.1, .75, r) ; c *= 1. - .22 * smoothstep(.55, 1.15, r); c += tint * flash; gl_FragColor = vec4(c, 1.); }`,
};

// comic print: richer color, warm paper, and dots that grow as the tone gets darker
const Print = {
  uniforms: { tDiffuse: { value: null }, size: { value: new THREE.Vector2(1, 1) } },
  depthTest: false,
  depthWrite: false,
  vertexShader:
    'varying vec2 u; void main(){ u = vec2(uv.x, 1. - uv.y); gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `varying vec2 u; uniform sampler2D tDiffuse; uniform vec2 size;
    vec3 g(vec3 c){ c = clamp(c, 0., 1.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
    void main(){ vec3 c = g(texture2D(tDiffuse, u).rgb); float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, 1.18);
      vec2 q = mat2(.7071, -.7071, .7071, .7071) * (u * size) / max(5., size.y / 95.); float d = length(fract(q) - .5), k = smoothstep(.78, .18, l) * .5;
      c = mix(c, c * vec3(.62, .55, .74), 1. - smoothstep(k - .09, k + .03, d)); c = mix(c, c * vec3(1.04, 1., .93) + .015, .8); gl_FragColor = vec4(c, 1.); }`,
};

// ---------- sparks: all motion happens on the graphics card ----------
class Sparks {
  constructor(n) {
    this.n = n;
    this.i = 0;
    const g = (this.g = new THREE.BufferGeometry()),
      mk = (k, s) => {
        const a = new THREE.BufferAttribute(new Float32Array(n * s), s);
        a.setUsage(THREE.DynamicDrawUsage);
        g.setAttribute(k, a);
        return a;
      };
    this.p = mk('position', 3);
    this.v = mk('vel', 3);
    this.c = mk('col', 3);
    this.t = mk('life', 4);
    this.t.array.fill(-99);
    this.mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { now: { value: 0 }, px: { value: 1 } },
      vertexShader: `attribute vec3 vel, col; attribute vec4 life; uniform float now, px; varying vec3 vc; varying float a; void main(){ float t = now - life.x, k = t / life.y; vc = col; a = (t < 0. || k > 1.) ? 0. : 1. - k * k;
        vec3 q = position + vel * (1. - exp(-t * 2.6)) / 2.6; q.y -= .5 * life.w * t * t; q.y = max(q.y, .03); vec4 m = modelViewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * m; gl_PointSize = a <= 0. ? 0. : life.z * px * (1. - k * .7) / -m.z; if (a <= 0.) gl_Position = vec4(9.); }`,
      fragmentShader:
        'varying vec3 vc; varying float a; void main(){ vec2 d = abs(gl_PointCoord - .5) * 2.; float s = 1. - (d.x + d.y); if (s < 0.) discard; gl_FragColor = vec4(vc * (1. + s * 1.5), a * smoothstep(0., .3, s)); }',
    });
    this.mesh = new THREE.Points(g, this.mat);
    this.mesh.frustumCulled = false;
    this.now = 0;
  }
  emit(
    at,
    count,
    {
      color = '#ffd23c',
      speed = 6,
      up = 2,
      size = 60,
      life = 0.7,
      grav = 9,
      dir = null,
      spread = 1,
    } = {},
  ) {
    const c = new THREE.Color(color).multiplyScalar(1.8),
      a = this.i;
    for (let k = 0; k < count; k++) {
      const i = this.i;
      this.i = (i + 1) % this.n;
      const th = rnd(6.283),
        z = rnd(-1, 1),
        s = speed * (0.25 + rnd(0.85)),
        q = Math.sqrt(1 - z * z);
      this.p.setXYZ(i, at.x, at.y, at.z);
      this.v.setXYZ(
        i,
        q * Math.cos(th) * s * spread + (dir ? dir.x * s : 0),
        z * s * spread + up + (dir ? dir.y * s : 0),
        q * Math.sin(th) * s * spread + (dir ? dir.z * s : 0),
      );
      const w = 0.6 + rnd(0.6);
      this.c.setXYZ(i, c.r * w, c.g * w, c.b * w);
      this.t.setXYZW(i, this.now, life * (0.5 + rnd(0.7)), size * (0.4 + rnd(0.8)), grav);
    }
    this.p.needsUpdate = this.v.needsUpdate = this.c.needsUpdate = this.t.needsUpdate = true;
  }
}
// drifting petals, embers or snow of light filling the scene
export const drift = (
  n,
  { color, size = 60, box = [34, 14, 40], center = [0, 6, -6], vel = [1.1, -0.7, 0.5], glowy = 0 },
) => {
  const g = new THREE.BufferGeometry(),
    p = new Float32Array(n * 3),
    s = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    p.set([rnd(box[0]), rnd(box[1]), rnd(box[2])], i * 3);
    s.set([rnd(), rnd(6.3)], i * 2);
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('s', new THREE.BufferAttribute(s, 2));
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: glowy ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      time: { value: 0 },
      px: { value: 1 },
      c: { value: new THREE.Color(color).multiplyScalar(glowy || 1) },
      box: { value: V(...box) },
      o: { value: V(...center) },
      vel: { value: V(...vel) },
    },
    vertexShader: `attribute vec2 s; uniform float time, px; uniform vec3 box, o, vel; varying float r, sh; void main(){ vec3 q = mod(position + vel * time * (.6 + s.x) + vec3(sin(time * .9 + s.y), 0., cos(time * .7 + s.y)) * .6, box) - box * .5 + o; r = time * (1. + s.x * 2.) + s.y; sh = s.x; vec4 m = modelViewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * m; gl_PointSize = min(${size.toFixed(1)} * px * (.5 + s.x) / max(-m.z, 1.), 60.); }`,
    fragmentShader: `varying float r, sh; uniform vec3 c; void main(){ vec2 d = gl_PointCoord - .5; d = mat2(cos(r), sin(r), -sin(r), cos(r)) * d; d.y /= .35 + .3 * abs(sin(r * .7)); float k = length(d); if (k > .46) discard; gl_FragColor = vec4(c * (.82 + sh * .3), ${glowy ? '1. - k * 2.' : '.95'}); }`,
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  return pts;
};
// a ribbon through a list of points: ball trails, scarves
export class Ribbon {
  constructor(n, width, mat, cloth) {
    this.n = n;
    this.w = width;
    this.cloth = cloth;
    this.pts = Array.from({ length: n }, () => V());
    this.old = this.pts.map(() => V());
    this.live = false;
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(n * 6), 3);
    const uv = new Float32Array(n * 4),
      ix = [],
      nm = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) {
      uv.set([i / (n - 1), 0, i / (n - 1), 1], i * 4);
      nm.set([0, 0, 1, 0, 0, 1], i * 6);
      if (i < n - 1) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    g.setAttribute('position', this.pos);
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('normal', new THREE.BufferAttribute(nm, 3));
    g.setIndex(ix);
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
  }
  reset(p) {
    this.pts.forEach((q, i) => {
      q.copy(p);
      this.old[i].copy(p);
    });
    this.live = true;
  }
  push(p) {
    if (!this.live) this.reset(p);
    for (let i = this.n - 1; i > 0; i--) this.pts[i].copy(this.pts[i - 1]);
    this.pts[0].copy(p);
  }
  sim(anchor, dt, t, wind) {
    if (!this.live) this.reset(anchor);
    const L = this.cloth;
    this.pts[0].copy(anchor);
    for (let i = 1; i < this.n; i++) {
      const p = this.pts[i],
        o = this.old[i],
        vx = (p.x - o.x) * 0.9,
        vy = (p.y - o.y) * 0.9,
        vz = (p.z - o.z) * 0.9;
      o.copy(p);
      p.x += vx + (wind.x + Math.sin(t * 7 + i * 0.7) * 5) * dt * dt;
      p.y += vy + (-5 + Math.sin(t * 9 + i) * 5) * dt * dt;
      p.z += vz + wind.z * dt * dt;
      const q = this.pts[i - 1],
        d = p.distanceTo(q) || 1;
      if (d > L) p.lerp(q, 1 - L / d);
    }
  }
  draw(cam, taper = true) {
    const d = V(),
      side = V(),
      eye = V();
    for (let i = 0; i < this.n; i++) {
      const p = this.pts[i],
        a = this.pts[Math.max(0, i - 1)],
        b = this.pts[Math.min(this.n - 1, i + 1)];
      d.subVectors(b, a);
      eye.subVectors(cam.position, p);
      side.crossVectors(d, eye);
      if (side.lengthSq() < 1e-9) side.set(1, 0, 0);
      side.normalize().multiplyScalar(this.w * (taper ? 1 - i / this.n : 0.6 + (0.4 * i) / this.n));
      this.pos.setXYZ(i * 2, p.x + side.x, p.y + side.y, p.z + side.z);
      this.pos.setXYZ(i * 2 + 1, p.x - side.x, p.y - side.y, p.z - side.z);
    }
    this.pos.needsUpdate = true;
  }
}
export const trailMat = (color) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { c: { value: new THREE.Color(color).multiplyScalar(1.6) }, k: { value: 1 } },
    vertexShader:
      'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader:
      'varying vec2 u; uniform vec3 c; uniform float k; void main(){ float e = 1. - abs(u.y - .5) * 2.; gl_FragColor = vec4(c * (1. + step(.55, e)), (1. - u.x) * .75 * k * smoothstep(0., .25, e)); }',
  });

// ---------- sound: everything is synthesised, nothing to download ----------
class Sound {
  constructor() {
    this.muted = false;
    this.song = null;
  }
  wake() {
    try {
      if (!this.a) {
        const a = (this.a = new (window.AudioContext || window.webkitAudioContext)()),
          c = a.createDynamicsCompressor();
        this.out = a.createGain();
        this.out.gain.value = this.muted ? 0 : 0.8;
        this.mus = a.createGain();
        this.mus.gain.value = 0.5;
        this.mus.connect(this.out);
        this.out.connect(c).connect(a.destination);
        const b = (this.nb = a.createBuffer(1, a.sampleRate, a.sampleRate)),
          d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      this.a.resume();
    } catch {
      this.a = null;
    }
  }
  mute(m) {
    this.muted = m;
    if (this.a) this.out.gain.setTargetAtTime(m ? 0 : 0.8, this.a.currentTime, 0.02);
  }
  get on() {
    return this.a && this.a.state === 'running';
  }
  tone(f, { t = 0, d = 0.15, type = 'square', v = 0.15, to = f, out } = {}) {
    if (!this.on) return;
    const a = this.a,
      s = (out ? 0 : a.currentTime) + t,
      o = a.createOscillator(),
      g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, s);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), s + d);
    g.gain.setValueAtTime(v, s);
    g.gain.exponentialRampToValueAtTime(0.001, s + d);
    o.connect(g).connect(out || this.out);
    o.start(s);
    o.stop(s + d + 0.02);
  }
  hiss({ t = 0, d = 0.1, v = 0.2, f = 4000, type = 'highpass', out } = {}) {
    if (!this.on) return;
    const a = this.a,
      s = (out ? 0 : a.currentTime) + t,
      n = a.createBufferSource(),
      q = a.createBiquadFilter(),
      g = a.createGain();
    n.buffer = this.nb;
    n.loop = true;
    q.type = type;
    q.frequency.value = f;
    g.gain.setValueAtTime(v, s);
    g.gain.exponentialRampToValueAtTime(0.001, s + d);
    n.connect(q)
      .connect(g)
      .connect(out || this.out);
    n.start(s, rnd(0.8));
    n.stop(s + d + 0.02);
  }
  hit(q) {
    this.tone(q > 2 ? 1250 : 880, { d: 0.09, type: 'triangle', v: 0.5, to: 380 });
    this.hiss({ d: 0.05, v: 0.3, f: 2500 });
    if (q > 2) {
      this.tone(1760, { d: 0.3, type: 'sine', v: 0.16, to: 1720 });
      this.tone(2637, { t: 0.04, d: 0.35, type: 'sine', v: 0.1, to: 2600 });
    }
  }
  boom(k = 1) {
    this.tone(150, { d: 0.5, type: 'sine', v: 0.7 * k, to: 32 });
    this.hiss({ d: 0.45, v: 0.4 * k, f: 900, type: 'lowpass' });
  }
  zap() {
    this.tone(300, { d: 0.5, type: 'sawtooth', v: 0.16, to: 2400 });
    this.hiss({ d: 0.5, v: 0.12, f: 5000 });
  }
  cheer(k = 1) {
    this.hiss({ d: 1.6, v: 0.22 * k, f: 1300, type: 'bandpass' });
  }
  bad() {
    this.tone(300, { d: 0.35, type: 'sawtooth', v: 0.18, to: 90 });
  }
  blip(f) {
    this.tone(f * rnd(0.94, 1.08), { d: 0.05, type: 'triangle', v: 0.12 });
  }
  win() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, { t: i * 0.11, d: 0.35, v: 0.13 }));
  }
  play(song) {
    this.song = song;
    this.k = 0;
    if (this.on) this.t0 = this.a.currentTime + 0.12;
    else this.t0 = null;
  }
  stop() {
    this.song = null;
  }
  get songTime() {
    return this.on && this.t0 != null ? this.a.currentTime - this.t0 : null;
  }
  tick() {
    const s = this.song;
    if (!s || !this.on) return;
    if (this.t0 == null) this.t0 = this.a.currentTime + 0.1;
    const st = 15 / s.bpm;
    if (this.t0 + this.k * st < this.a.currentTime - 0.5)
      this.k = Math.ceil((this.a.currentTime - this.t0) / st);
    while (this.t0 + this.k * st < this.a.currentTime + 0.18) {
      const t = this.t0 + this.k * st,
        i = this.k % 16,
        bar = Math.floor(this.k / 16),
        out = this.mus,
        root = s.root * 2 ** (s.prog[bar % s.prog.length] / 12),
        full = bar % 16 >= (s.rest ?? 2);
      if (i % 4 === 0 && full) this.tone(140, { t, d: 0.22, type: 'sine', v: 0.75, to: 42, out });
      if (i % 8 === 4 && full) {
        this.hiss({ t, d: 0.16, v: 0.34, f: 1600, out });
        this.tone(230, { t, d: 0.1, type: 'triangle', v: 0.3, to: 120, out });
      }
      if (i % 2 === 0) this.hiss({ t, d: i % 4 === 2 ? 0.09 : 0.03, v: 0.13, f: 8000, out });
      if (i % 4 !== 0 || !full)
        if (i % 2 === 0) this.tone(root, { t, d: st * 1.8, type: 'sawtooth', v: 0.17, to: root, out });
      if (i === 0)
        for (const n of [0, 3 + (s.major ? 1 : 0), 7])
          this.tone(root * 4 * 2 ** (n / 12), { t, d: st * 13, type: 'triangle', v: 0.06, out });
      const n = s.lead[(this.k + (bar % 4 === 3 ? 5 : 0)) % s.lead.length];
      if (n != null && bar % 8 > 0) {
        const f = s.root * 8 * 2 ** ((s.prog[bar % s.prog.length] * (s.follow ?? 1) + n) / 12);
        this.tone(f, { t, d: st * 1.6, type: 'square', v: 0.055, out });
        this.tone(f * 1.006, { t, d: st * 2.2, type: 'sawtooth', v: 0.03, out });
      }
      this.k++;
    }
  }
}

// ---------- quality: starts from the graphics card, then adjusts itself to the real frame rate ----------
const LEVELS = [
  { dpr: 1, shadow: 1024, msaa: 0, amb: 0.12, bloom: false },
  { dpr: 1, shadow: 2048, msaa: 2, amb: 0.35, bloom: true },
  { dpr: 1.5, shadow: 2048, msaa: 4, amb: 0.7, bloom: true },
  { dpr: 2, shadow: 4096, msaa: 8, amb: 1.6, bloom: true },
];
export class Stage {
  constructor(canvas) {
    const r = (this.r = new THREE.WebGLRenderer({
      canvas,
      powerPreference: 'high-performance',
      antialias: false,
    }));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.NoToneMapping;
    const gl = r.getContext(),
      e = gl.getExtension('WEBGL_debug_renderer_info'),
      name = String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    this.gpu = name;
    const phone = matchMedia('(pointer: coarse)').matches;
    this.q = phone
      ? 1
      : /RTX\s*(30[789]0|40\d0|50\d0)|RX\s*[79]\d{3}|M\d (Max|Ultra)/i.test(name)
        ? 3
        : /swiftshader|llvmpipe|software/i.test(name)
          ? 0
          : 2;
    this.auto = true;
    this.cam = new THREE.PerspectiveCamera(48, 1, 0.1, 900);
    this.snd = new Sound();
    this.time = 0;
    this.slow = 1;
    this.slowTo = 1;
    this.shakeK = 0;
    this.view = { p: V(0, 4.7, 13.4), l: V(0, 0.3, -0.6), fov: 46 };
    this.at = { p: V(0, 9, 22), l: V(0, 1, 0), fov: 46 };
    this.shot = null;
    this.shotK = 0;
    this.lines = 0;
    this.linesTo = 0;
    this.dark = 0;
    this.darkTo = 0;
    this.frames = [];
    this.juice = true;
    this.reset();
  }
  reset() {
    if (this.scene)
      this.scene.traverse((o) => {
        o.geometry?.dispose?.();
      });
    this.scene = new THREE.Scene();
    this.sparks = new Sparks(24000);
    this.scene.add(this.sparks.mesh);
    this.updaters = [];
    this.rings = [];
    this.ringGeo = new THREE.RingGeometry(0.86, 1, 56);
    this.chunks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), toon('#fff'), 260);
    this.chunks.castShadow = true;
    this.chunks.frustumCulled = false;
    this.ch = Array.from({ length: 260 }, () => ({
      p: V(0, -99, 0),
      v: V(),
      r: V(),
      w: V(),
      s: 0,
      t: 0,
    }));
    this.chI = 0;
    for (let i = 0; i < 260; i++) {
      this.chunks.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0));
      this.chunks.setColorAt(i, new THREE.Color('#fff'));
    }
    this.scene.add(this.chunks);
    this.ambient = null;
    this.sun = null;
    this.dim = 1;
    this.slow = this.slowTo = 1;
    this.dark = this.darkTo = 0;
    this.linesTo = 0;
    this.shot = null;
    this.build();
  }
  get level() {
    return LEVELS[this.q];
  }
  build() {
    const L = this.level,
      r = this.r;
    const w = this.w || 2,
      h = this.h || 2;
    r.setPixelRatio(Math.min(devicePixelRatio || 1, L.dpr));
    r.setSize(w, h, false);
    const k = r.getPixelRatio();
    this.comp?.dispose();
    this.comp = new EffectComposer(
      r,
      new THREE.WebGLRenderTarget(w * k, h * k, { type: THREE.HalfFloatType, samples: L.msaa }),
    );
    this.comp.setPixelRatio(k);
    this.comp.setSize(w, h);
    this.rp = new RenderPass(this.scene, this.cam);
    this.comp.addPass(this.rp);
    if (L.bloom)
      this.comp.addPass((this.bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.55, 0.5, 0.98)));
    this.fin = new ShaderPass(Finish);
    this.comp.addPass(this.fin);
    this.comp.addPass(new OutputPass());
    this.fin.uniforms.aspect.value = w / h;
    this.px = (h * k) / 700;
    if (this.sun) {
      this.sun.shadow.mapSize.set(L.shadow, L.shadow);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
    this.ambient?.forEach((a) =>
      a.geometry.setDrawRange(
        0,
        Math.floor(a.geometry.attributes.position.count * Math.min(1, L.amb / 1.6)),
      ),
    );
  }
  size(w, h) {
    if (!w || !h) return;
    this.w = w;
    this.h = h;
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
    this.build();
  }
  light(sun, sky, ground, dir = [6, 12, 7], k = 1.9, amb = 1.05) {
    const s = (this.sun = new THREE.DirectionalLight(sun, k));
    s.position.set(...dir).multiplyScalar(2);
    s.castShadow = true;
    Object.assign(s.shadow.camera, { left: -13, right: 13, top: 14, bottom: -14, near: 1, far: 70 });
    s.shadow.mapSize.set(this.level.shadow, this.level.shadow);
    s.shadow.bias = -0.0004;
    s.shadow.normalBias = 0.03;
    this.hemi = new THREE.HemisphereLight(sky, ground, amb);
    this.fill = new THREE.DirectionalLight('#fff4ea', 0.85);
    this.scene.add(s, this.hemi, this.fill, this.fill.target);
  }
  add(...o) {
    this.scene.add(...o);
    return o[0];
  }
  ambientAdd(p) {
    (this.ambient ||= []).push(p);
    this.scene.add(p);
    this.updaters.push((dt, t) => {
      p.material.uniforms.time.value = t;
      p.material.uniforms.px.value = this.px;
    });
    p.geometry.setDrawRange(
      0,
      Math.floor(p.geometry.attributes.position.count * Math.min(1, this.level.amb / 1.6)),
    );
  }
  // --- punchy bits ---
  shake(k) {
    if (!CALM && this.juice) this.shakeK = Math.min(1.4, this.shakeK + k);
  }
  impact(color = '#fff', d = 0.07) {
    if (CALM || !this.juice) return;
    this.imp = d;
    this.fin.uniforms.tint.value.set(color);
  }
  flash(k, color = '#fff') {
    if (CALM || !this.juice) return;
    this.fl = k;
    this.fin.uniforms.tint.value.set(color);
  }
  ring(p, color = '#fff', size = 1.6, d = 0.45, flat = true) {
    const m = new THREE.Mesh(
      this.ringGeo,
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(1.7),
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    m.position.copy(p);
    if (flat) {
      m.rotation.x = -Math.PI / 2;
      m.position.y = Math.max(0.04, p.y);
    } else m.quaternion.copy(this.cam.quaternion);
    this.scene.add(m);
    this.rings.push({ m, t: 0, d, size });
  }
  burst(p, n, color, size = 0.2, k = 7) {
    const c = new THREE.Color(color);
    for (let i = 0; i < n; i++) {
      const j = (this.chI = (this.chI + 1) % 260),
        o = this.ch[j];
      o.p.copy(p).add(V(rnd(-0.4, 0.4), rnd(-0.4, 0.4), rnd(-0.4, 0.4)));
      o.v.set(rnd(-k, k), rnd(k * 0.3, k * 1.3), rnd(-k * 0.4, k));
      o.w.set(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9));
      o.s = size * rnd(0.5, 1.5);
      o.t = 2.2;
      this.chunks.setColorAt(j, c);
    }
    this.chunks.instanceColor.needsUpdate = true;
  }
  cut(shot, hard) {
    this.shot = shot;
    if (hard && shot) {
      this.at.p.copy(shot.p);
      this.at.l.copy(shot.l);
      this.at.fov = shot.fov || 40;
    }
  }
  screen(p) {
    const v = p.clone().project(this.cam);
    return { x: ((v.x + 1) / 2) * this.w, y: ((1 - v.y) / 2) * this.h };
  }
  update(real) {
    this.slow = damp(this.slow, this.slowTo, 14, real);
    const dt = real * this.slow;
    this.time += dt;
    this.sparks.now += dt;
    const g = this.sparks.mat.uniforms;
    g.now.value = this.sparks.now;
    g.px.value = this.px;
    this.updaters.forEach((f) => f(dt, this.time, real));
    this.rings = this.rings.filter((r) => {
      r.t += real / r.d;
      r.m.scale.setScalar(r.size * (1 - (1 - r.t) ** 3) + 0.01);
      r.m.material.opacity = 1 - r.t;
      if (r.t >= 1) {
        this.scene.remove(r.m);
        r.m.material.dispose();
        return false;
      }
      return true;
    });
    const M = (this._m ||= new THREE.Object3D());
    let any = false;
    this.ch.forEach((o, i) => {
      if (o.t <= 0 && o.t !== -1) return;
      if (o.t > 0) {
        any = true;
        o.t -= dt;
        o.v.y -= 16 * dt;
        o.p.addScaledVector(o.v, dt);
        if (o.p.y < o.s / 2 && Math.abs(o.p.x) < 11 && o.p.z > -12) {
          o.p.y = o.s / 2;
          o.v.y *= -0.45;
          o.v.x *= 0.7;
          o.v.z *= 0.7;
        }
        o.r.addScaledVector(o.w, dt);
        M.position.copy(o.p);
        M.rotation.set(o.r.x, o.r.y, o.r.z);
        M.scale.setScalar(o.s * clamp(o.t * 2));
        M.updateMatrix();
        this.chunks.setMatrixAt(i, M.matrix);
      }
    });
    if (any) this.chunks.instanceMatrix.needsUpdate = true;
    const s = this.shot || this.view,
      k = this.shot ? 7 : 5;
    const tall = this.w < this.h;
    this.at.p.x = damp(this.at.p.x, s.p.x, k, real);
    this.at.p.y = damp(this.at.p.y, s.p.y + (tall && !this.shot ? 1.6 : 0), k, real);
    this.at.p.z = damp(this.at.p.z, s.p.z + (tall && !this.shot ? 2.2 : 0), k, real);
    this.at.l.lerp(s.l, 1 - Math.exp(-k * real));
    this.at.fov = damp(this.at.fov, (s.fov || 46) * (tall ? 1.38 : 1), k, real);
    this.shakeK = Math.max(0, this.shakeK - real * 2.4);
    const q = this.shakeK ** 2 * 0.35,
      t = performance.now() / 1000;
    this.cam.position.copy(this.at.p).add(V(Math.sin(t * 71) * q, Math.sin(t * 83 + 1) * q, 0));
    this.cam.lookAt(this.at.l.x + Math.sin(t * 61) * q * 0.6, this.at.l.y, this.at.l.z);
    if (Math.abs(this.cam.fov - this.at.fov) > 0.01) {
      this.cam.fov = this.at.fov;
      this.cam.updateProjectionMatrix();
    }
    if (this.fill) {
      this.fill.position.copy(this.cam.position).add(V(-1.5, 2, 0));
      this.fill.target.position.copy(this.at.l);
      this.fill.intensity = this.shot ? 1.15 : 0.7;
    }
    this.lines = damp(this.lines, this.linesTo, 10, real);
    this.dark = damp(this.dark, this.darkTo, 6, real);
    this.imp = Math.max(0, (this.imp || 0) - real);
    this.fl = Math.max(0, (this.fl || 0) - real * 2.5);
    const u = this.fin.uniforms;
    u.time.value += real;
    u.lines.value = CALM ? 0 : this.lines;
    u.impact.value = this.imp;
    u.flash.value = this.fl;
    u.dark.value = this.dark;
    this.snd.tick();
    return dt;
  }
  render() {
    this.comp.render();
  }
  // Photograph the scene for a comic panel: a separate camera, then a print pass with halftone dots.
  snap(p, l, fov, w, h, roll = 0) {
    const r = this.r,
      cam = (this.snapCam ||= new THREE.PerspectiveCamera(40, 1, 0.1, 900));
    w = Math.round(w);
    h = Math.round(h);
    cam.fov = fov;
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    cam.position.copy(p);
    cam.lookAt(l);
    cam.rotateZ(roll);
    cam.updateMatrixWorld();
    this.fill.position.copy(p).add(V(-1.5, 2, 0));
    this.fill.target.position.copy(l);
    this.fill.intensity = 1.1;
    this.fill.target.updateMatrixWorld();
    if (!this.print) {
      const m = new THREE.ShaderMaterial(Print);
      this.print = {
        m,
        scene: new THREE.Scene().add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m)),
        cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
      };
    }
    const a = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }),
      b = new THREE.WebGLRenderTarget(w, h),
      old = r.getRenderTarget();
    r.setRenderTarget(a);
    r.clear();
    r.render(this.scene, cam);
    this.print.m.uniforms.tDiffuse.value = a.texture;
    this.print.m.uniforms.size.value.set(w, h);
    r.setRenderTarget(b);
    r.render(this.print.scene, this.print.cam);
    const px = new Uint8ClampedArray(w * h * 4);
    r.readRenderTargetPixels(b, 0, 0, w, h, px);
    r.setRenderTarget(old);
    a.dispose();
    b.dispose();
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    c.getContext('2d').putImageData(new ImageData(px, w, h), 0, 0);
    return c;
  }
  pace(ms) {
    if (!this.auto || document.hidden) return;
    this.frames.push(ms);
    if (this.frames.length < 90) return;
    const a = this.frames.sort((x, y) => x - y)[60];
    this.frames = [];
    if (a > 21 && this.q > 0) {
      this.q--;
      this.build();
    }
  }
}
