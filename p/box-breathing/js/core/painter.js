// The one animation loop. It moves the session on, then draws either the overview tiles or the full-screen stage.
import { reactive } from '../../../shared/vue.js';
import { reduced } from '../../../shared/motion.js';
import { createRenderer } from './gl.js';
import { locate } from './breath.js';
import { tick, now, session } from './session.js';

// Breathing is slow, so smoothness beyond this is wasted heat. Everything here trades looks for power:
//   pixels  most pixels drawn per frame      detail  uQ in the shaders      points  particles in Orbit
//   fps     most frames a second             others  previews besides the chosen one that move, per frame. 0 keeps them still
export const QUALITY = {
  off: { name: 'Simple circle', note: 'Almost no work for the computer.', pixels: .3e6, detail: .4, points: 40e3, fps: 30, others: 0 },
  low: { name: 'Low power', note: 'For older computers, or if the fan turns on.', pixels: .4e6, detail: .4, points: 50e3, fps: 30, others: 0 },
  medium: { name: 'Medium', note: 'Sharp, and easy on most computers.', pixels: 1e6, detail: .65, points: 200e3, fps: 30, others: 0 },
  high: { name: 'High', note: 'Smoother and sharper. Needs a good graphics card.', pixels: 2.1e6, detail: 1, points: 600e3, fps: 60, others: 1 },
  ultra: { name: 'Ultra', note: 'Everything on, up to 4K. The fan will probably turn on.', pixels: 8.3e6, detail: 1.6, points: 2e6, fps: 60, others: 4 },
};
const BUSY = .4;        // on Automatic, the share of the time the graphics card may work before the picture gets smaller
const IDLE = 30;        // seconds without a tap, key or mouse move before the overview stops moving
export const gpu = reactive({ ok: true, guess: 'medium', battery: false, scale: 1, plain: false });
/** Finger or mouse, in the same units the shaders use. */
export const pointer = { x: 0, y: 0, down: false, press: 0, turn: 0, tilt: 0, zoom: 1, touch: 0 };

const renderer = createRenderer(); let setting = 'auto', time = 40, preview = 0, stage = null, tiles = null, turn = 0, then = 0, touched = 0, still = '';
const name = renderer?.name() ?? '', software = /swiftshader|llvmpipe|basic render|software/i.test(name);
gpu.ok = !!renderer;
gpu.guess = !renderer || software ? 'off' : matchMedia('(pointer: coarse)').matches ? 'medium'
  : /(RTX \d0[789]0|RX (6[89]|7[89]|90)\d\d)/i.test(name) && !/laptop|mobile/i.test(name) ? 'high'
  : /RTX|GTX|RX \d{4}|Arc|Apple/i.test(name) ? 'medium' : 'low';
/** The level in use. On Automatic, a computer on battery gets one level less. */
export function level() { if (setting !== 'auto' && QUALITY[setting]) return renderer ? setting : 'off'; return gpu.battery ? { high: 'medium', medium: 'low' }[gpu.guess] ?? gpu.guess : gpu.guess; }
const tier = () => QUALITY[level()];
function restart() { gpu.scale = 1; gpu.plain = level() === 'off'; Object.assign(slow, { frames: 0, avg: 0, before: 0, locked: false }); renderer?.forgetCost(); tiles?.drawn.clear(); still = ''; }
export const setQuality = q => { setting = q; restart(); };
navigator.getBattery?.().then(b => { const read = () => { if (gpu.battery !== !b.charging) { gpu.battery = !b.charging; if (setting === 'auto') restart(); } }; read(); b.addEventListener('chargingchange', read); }, () => { });
for (const e of ['pointermove', 'pointerdown', 'keydown', 'focus']) addEventListener(e, () => { touched = performance.now(); }, { passive: true });

const listeners = new Set();
/** Calls fn every frame. Returns a function that stops it. */
export const onFrame = fn => (listeners.add(fn), () => listeners.delete(fn));

/** Full screen: `get()` returns the experience to draw. The size is kept up to date. */
export function showStage(host, get) {
  stage = { get, w: host.clientWidth, h: host.clientHeight }; Object.assign(pointer, { turn: 0, tilt: 0, zoom: 1, touch: 0, press: 0, down: false });
  Object.assign(slow, { frames: 0, avg: 0 }); renderer?.forgetCost(); still = '';
  if (renderer && !gpu.plain) host.prepend(renderer.canvas);
  const ro = new ResizeObserver(() => { stage && (stage.w = host.clientWidth, stage.h = host.clientHeight); }); ro.observe(host);
  return () => { ro.disconnect(); stage = null; renderer?.canvas.remove(); };
}
/** Overview: `get()` returns { pattern, selected }, `list` is [{ exp, canvas }]. */
export function showTiles(host, list, get) {
  const size = new Map(), drawn = new Set(), ro = new ResizeObserver(es => es.forEach(e => { size.set(e.target, [e.contentRect.width, e.contentRect.height]); drawn.delete(e.target); }));
  tiles = { host, list, get, size, visible: true, drawn }; touched = performance.now(); list.forEach(t => ro.observe(t.canvas)); ro.observe(host);
  const io = new IntersectionObserver(([e]) => { if (tiles) tiles.visible = e.isIntersecting; }); io.observe(host);
  return () => { ro.disconnect(); io.disconnect(); tiles = null; };
}

const values = (b, unit, q) => ({ uTime: time, uUnit: unit, uQ: q.detail, uLevel: b.level, uFull: b.full, uEmpty: b.empty, uBox: b.box, uJourney: b.journey, uPointer: [0, 0, 0], uLook: [0, 0, 1], uTouch: 0 });
const fit = (w, h, most) => { const dpr = Math.min(devicePixelRatio || 1, 2), k = dpr * Math.min(1, Math.sqrt(most / (w * h * dpr * dpr))) * gpu.scale; return [Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k)), k]; };

const moving = () => session.status === 'run' || session.status === 'settle';
function drawStage(dt) {
  const { w, h, get } = stage, q = tier(), exp = get(); if (!w || !h || exp.plain) return;
  const [bw, bh, k] = fit(w, h, q.pixels);
  pointer.press += ((pointer.down ? 1 : 0) - pointer.press) * Math.min(1, dt * 6);
  // Paused or finished: draw once, then rest until something changes.
  const key = [exp.id, bw, bh, now.t, now.level, pointer.press.toFixed(2), pointer.turn, pointer.tilt, pointer.zoom].join();
  if (!moving() && key === still) return;
  const v = values(now, Math.min(w, h) * k, q); v.uPointer = [pointer.x, pointer.y, pointer.press]; v.uLook = [pointer.turn, pointer.tilt, pointer.zoom]; v.uTouch = pointer.touch;
  if (renderer.draw(exp.scene, v, bw, bh, Math.round(q.points * gpu.scale))) { still = key; if (setting === 'auto' && moving()) watchSpeed(dt, q.fps); }
}
function drawTiles() {
  const { host, list, get, size, drawn } = tiles, q = tier(), { pattern, selected } = get(), [W, H] = size.get(host) ?? [0, 0]; if (!W || !H || software) return;
  const wide = W > H * 1.1, [bw, bh] = fit(wide ? W * .45 : W, wide ? H : H * .42, q.pixels / 4);
  const calm = reduced() || gpu.plain, rest = performance.now() - touched > IDLE * 1000;
  // A still preview is drawn once, part-way through a breath in, and again only if its size changes.
  const paint = (t, b) => {
    const [cw, ch] = size.get(t.canvas) ?? [0, 0]; if (!cw || !ch) return; const unit = Math.min(cw, ch) / Math.max(cw / bw, ch / bh);
    if (!renderer.draw(t.exp.scene, values({ ...b, journey: .62 }, unit, q), bw, bh, Math.round(Math.min(q.points, unit * unit * .6)))) return;
    if (t.canvas.width !== bw || t.canvas.height !== bh) { t.canvas.width = bw; t.canvas.height = bh; }
    t.canvas.getContext('2d', { alpha: false }).drawImage(renderer.canvas, 0, 0); t.canvas.dataset.on = ''; drawn.add(t.canvas);
  };
  const live = locate(pattern, preview), pose = locate(pattern, pattern.in * .7), chosen = list.find(t => t.exp.id === selected) ?? list[0], others = list.filter(t => t !== chosen);
  if (!calm && !rest) paint(chosen, live); else if (!drawn.has(chosen.canvas)) paint(chosen, pose);
  if (q.others && !calm && !rest) for (let i = 0; i < q.others; i++) paint(others[turn++ % others.length], live);
  else { const t = others.find(t => !drawn.has(t.canvas)); if (t) paint(t, pose); }
}
// On Automatic, draw fewer pixels when the card is working hard or frames are late.
// If late frames do not get better (a phone saving battery), stop trying.
const slow = { frames: 0, avg: 0, before: 0, locked: false };
function watchSpeed(dt, fps) {
  slow.avg = slow.avg ? slow.avg * .95 + dt * .05 : dt; if (++slow.frames < fps * 1.5) return; slow.frames = 0;
  if (renderer.cost() * fps / 1000 > BUSY && gpu.scale > .6) { gpu.scale *= .85; renderer.forgetCost(); return; }
  if (slow.locked) return;
  if (slow.before && slow.avg > slow.before * .95) { gpu.scale = Math.min(1, gpu.scale / .8); slow.locked = true; return; }
  if (slow.avg > 1.45 / fps && gpu.scale > .4) { slow.before = slow.avg; gpu.scale *= .8; } else slow.before = 0;
}

function loop(ms) {
  requestAnimationFrame(loop);
  if (ms - then < 1000 / (stage ? tier().fps : 30) - 3) return;
  const real = Math.min(1, (ms - then) / 1000 || 0), dt = Math.min(.1, real); then = ms;
  tick(real); preview += dt; if (!stage || moving()) time += dt * (reduced() ? .12 : 1);
  for (const fn of listeners) fn(dt);
  if (!renderer) return;
  if (stage) { if (!gpu.plain) drawStage(dt); } else if (tiles?.visible) drawTiles();
}
requestAnimationFrame(loop);
