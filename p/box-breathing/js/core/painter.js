// The one animation loop. It moves the session on, then draws either the overview tiles or the full-screen stage.
import { reactive } from '../../../shared/vue.js';
import { reduced } from '../../../shared/motion.js';
import { createRenderer } from './gl.js';
import { locate } from './breath.js';
import { tick, now, session } from './session.js';

// pixels: most pixels drawn per frame. detail: uQ in the shaders. points: particles in Orbit. tiles: overview tiles per frame.
export const QUALITY = {
  low: { name: 'Low', pixels: .45e6, detail: .4, points: 60e3, tiles: 1 },
  medium: { name: 'Medium', pixels: 1e6, detail: .65, points: 200e3, tiles: 2 },
  high: { name: 'High', pixels: 3.7e6, detail: 1, points: 800e3, tiles: 5 },
  ultra: { name: 'Ultra', pixels: 8.3e6, detail: 1.6, points: 2e6, tiles: 5 },
};
export const gpu = reactive({ ok: true, name: '', guess: 'medium', scale: 1 });
/** Finger or mouse, in the same units the shaders use. */
export const pointer = { x: 0, y: 0, down: false, press: 0, turn: 0, tilt: 0, zoom: 1, touch: 0 };

const renderer = createRenderer(); let setting = 'auto', time = 40, preview = 0, stage = null, tiles = null, turn = 0, then = 0;
gpu.ok = !!renderer;
if (renderer) {
  const n = gpu.name = renderer.name(), phone = matchMedia('(pointer: coarse)').matches;
  gpu.guess = /swiftshader|llvmpipe|basic render|software/i.test(n) ? 'low' : phone ? 'medium' : /RTX\D*(40|50|60)\d\d/i.test(n) ? 'ultra' : /RTX|GTX|RX \d{4}|Arc|Apple/i.test(n) ? 'high' : 'medium';
}
export const setQuality = q => { setting = q; gpu.scale = 1; slow.locked = false; slow.frames = 0; };
const tier = () => QUALITY[setting] ?? QUALITY[gpu.guess];

const listeners = new Set();
/** Calls fn every frame. Returns a function that stops it. */
export const onFrame = fn => (listeners.add(fn), () => listeners.delete(fn));

/** Full screen: `get()` returns the experience to draw. The size is kept up to date. */
export function showStage(host, get) {
  stage = { get, w: host.clientWidth, h: host.clientHeight }; Object.assign(pointer, { turn: 0, tilt: 0, zoom: 1, touch: 0, press: 0, down: false });
  Object.assign(slow, { frames: 0, avg: 0 });
  if (renderer) host.prepend(renderer.canvas);
  const ro = new ResizeObserver(() => { stage && (stage.w = host.clientWidth, stage.h = host.clientHeight); }); ro.observe(host);
  return () => { ro.disconnect(); stage = null; renderer?.canvas.remove(); };
}
/** Overview: `get()` returns { pattern, selected }, `list` is [{ exp, canvas }]. */
export function showTiles(host, list, get) {
  const size = new Map(), ro = new ResizeObserver(es => es.forEach(e => size.set(e.target, [e.contentRect.width, e.contentRect.height])));
  tiles = { host, list, get, size, visible: true, drawn: new Set() }; list.forEach(t => ro.observe(t.canvas)); ro.observe(host);
  const io = new IntersectionObserver(([e]) => { if (tiles) tiles.visible = e.isIntersecting; }); io.observe(host);
  return () => { ro.disconnect(); io.disconnect(); tiles = null; };
}

const values = (b, unit, q) => ({ uTime: time, uUnit: unit, uQ: q.detail, uLevel: b.level, uFull: b.full, uEmpty: b.empty, uBox: b.box, uJourney: b.journey, uPointer: [0, 0, 0], uLook: [0, 0, 1], uTouch: 0 });
const fit = (w, h, most) => { const dpr = Math.min(devicePixelRatio || 1, 2), k = dpr * Math.min(1, Math.sqrt(most / (w * h * dpr * dpr))) * gpu.scale; return [Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k)), k]; };

function drawStage(dt) {
  const { w, h, get } = stage, q = tier(), exp = get(); if (!w || !h) return;
  const [bw, bh, k] = fit(w, h, q.pixels);
  pointer.press += ((pointer.down ? 1 : 0) - pointer.press) * Math.min(1, dt * 6);
  const v = values(now, Math.min(w, h) * k, q); v.uPointer = [pointer.x, pointer.y, pointer.press]; v.uLook = [pointer.turn, pointer.tilt, pointer.zoom]; v.uTouch = pointer.touch;
  if (renderer.draw(exp.scene, v, bw, bh, Math.round(q.points * gpu.scale)) && setting === 'auto') watchSpeed(dt);
}
function drawTiles() {
  const { host, list, get, size, drawn } = tiles, q = tier(), { pattern, selected } = get(), [W, H] = size.get(host) ?? [0, 0]; if (!W || !H) return;
  const wide = W > H * 1.1, [bw, bh] = fit(wide ? W * .45 : W, wide ? H : H * .42, q.pixels / 4);
  // The picture moves only a little under reduced motion: each preview is drawn once, part-way through a breath.
  const b = { ...(reduced() ? locate(pattern, pattern.in * .7) : locate(pattern, preview)), journey: .62 };
  const rest = list.filter(t => t.exp.id !== selected), order = [list.find(t => t.exp.id === selected), ...rest.slice(turn % rest.length), ...rest.slice(0, turn % rest.length)];
  let n = 0;
  for (const t of q.tiles === 1 && turn % 2 ? order.slice(1) : order) {
    if (n >= q.tiles) break; if (reduced() && drawn.has(t.exp.id)) continue;
    const [cw, ch] = size.get(t.canvas) ?? [0, 0]; if (!cw || !ch) continue; n++;
    const unit = Math.min(cw, ch) / Math.max(cw / bw, ch / bh);
    if (!renderer.draw(t.exp.scene, values(b, unit, q), bw, bh, Math.round(Math.min(q.points, unit * unit * .6)))) continue;
    if (t.canvas.width !== bw || t.canvas.height !== bh) { t.canvas.width = bw; t.canvas.height = bh; }
    t.canvas.getContext('2d', { alpha: false }).drawImage(renderer.canvas, 0, 0); t.canvas.dataset.on = ''; drawn.add(t.exp.id);
  }
  turn++;
}
// On Automatic, draw fewer pixels when frames are late. If that does not help (a phone saving battery), stop trying.
const slow = { frames: 0, avg: 0, before: 0, locked: false };
function watchSpeed(dt) {
  if (slow.locked) return; slow.avg = slow.avg ? slow.avg * .95 + dt * .05 : dt;
  if (++slow.frames < 80) return; slow.frames = 0;
  if (slow.before && slow.avg > slow.before * .95) { gpu.scale = Math.min(1, gpu.scale / .8); slow.locked = true; return; }
  if (slow.avg > .024 && gpu.scale > .4) { slow.before = slow.avg; gpu.scale *= .8; } else slow.before = 0;
}

function loop(ms) {
  requestAnimationFrame(loop);
  const real = Math.min(1, (ms - then) / 1000 || 0), dt = Math.min(.1, real); then = ms;
  tick(real); preview += dt; if (session.status !== 'paused' || !stage) time += dt * (reduced() ? .12 : 1);
  for (const fn of listeners) fn(dt);
  if (!renderer) return;
  if (stage) drawStage(dt); else if (tiles?.visible) drawTiles();
}
requestAnimationFrame(loop);
