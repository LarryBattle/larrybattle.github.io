// Sound: the cues for each side, and music underneath.
import { getFile } from './library.js';
let ctx, out, filter, bed, playing = null, volume = .6, breathes = true, ticket = 0;

/** Must first be called from a tap or key press: browsers block sound until then. */
export function unlock() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = new GainNode(ctx, { gain: .9 }); out.connect(ctx.destination);
    filter = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 18000, Q: .3 }); bed = new GainNode(ctx, { gain: volume }); filter.connect(bed).connect(out);
  }
  if (ctx.state !== 'running') ctx.resume();
}
export function setMusic(o) { volume = o.volume; breathes = o.breathes; }
/** Every frame: the music opens up as you breathe in and softens as you breathe out. */
export function follow(level) {
  if (!playing || ctx.state !== 'running') return; const t = ctx.currentTime;
  bed.gain.setTargetAtTime(volume * (breathes ? .6 + .4 * level : 1), t, .15);
  filter.frequency.setTargetAtTime(breathes ? 900 * 18 ** level : 18000, t, .15);
}
export function hush() { speechSynthesis?.cancel(); playing?.el?.pause(); ctx?.suspend(); }
export function unhush() { if (!ctx) return; ctx.resume(); playing?.el?.play().catch(() => { }); }

// ---- Cues ----
// Soft singing-bowl chimes in the key of the music, with a hush of air that follows the breath.
const KEYS = { C: 261.6, Db: 277.2, D: 293.7, Eb: 311.1, E: 329.6, F: 174.6, Gb: 185, G: 196, Ab: 207.7, A: 220, Bb: 233.1, B: 246.9 };
let root = KEYS.G;
const rooms = new WeakMap();
/** A quiet hall, and the noise the air is made from. Made once for each audio context. */
function room(ac, to) {
  let r = rooms.get(ac); if (r) return r; const rate = ac.sampleRate, hall = ac.createBuffer(2, rate * 4, rate), noise = ac.createBuffer(1, rate * 3, rate);
  for (let c = 0; c < 2; c++) { const x = hall.getChannelData(c); let low = 0; for (let i = 0; i < x.length; i++) { const t = i / rate; low += (Math.random() * 2 - 1 - low) * (.05 + .3 * Math.exp(-t * 2)); x[i] = low * Math.exp(-t * 1.5) * Math.min(1, t * 40); } }
  const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
  const wet = new ConvolverNode(ac, { buffer: hall }), send = new GainNode(ac, { gain: .8 }); send.connect(wet).connect(to);
  r = { send, noise }; rooms.set(ac, r); return r;
}
function chime(ac, to, freq, wait, loud) {
  const { send } = room(ac, to), t = ac.currentTime + wait;
  // [pitch, loudness, seconds]. Each partial is two tones a hair apart, which gives a bowl its slow shimmer.
  for (const [k, g, len] of [[1, 1, 5], [2, .22, 3], [2.74, .09, 1.8], [.5, .3, 5]]) for (const off of [-.35, .35]) {
    const o = new OscillatorNode(ac, { frequency: freq * k + off }), a = new GainNode(ac, { gain: 0 });
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(loud * g / 2, t + .09); a.gain.setTargetAtTime(0, t + .09, len / 4.5);
    o.connect(a); a.connect(to); a.connect(send); o.start(t); o.stop(t + len * 1.5);
  }
}
function air(ac, to, seconds, rising) {
  const t = ac.currentTime, s = new AudioBufferSourceNode(ac, { buffer: room(ac, to).noise, loop: true }), f = new BiquadFilterNode(ac, { type: 'bandpass', Q: .6, frequency: rising ? 320 : 800 }), a = new GainNode(ac, { gain: 0 });
  f.frequency.linearRampToValueAtTime(rising ? 800 : 320, t + seconds);
  a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.045, t + seconds * (rising ? .65 : .3)); a.gain.linearRampToValueAtTime(0, t + seconds);
  s.connect(f).connect(a).connect(to); s.start(t); s.stop(t + seconds + .1);
}
/** Two chimes going up: in. Two coming down: out. One: hold. Exported so it can be tested without a speaker. */
export function chimes(ac, to, side, seconds, base = root) {
  const fifth = base * 1.5;
  if (side === 'in') { chime(ac, to, base, 0, .16); chime(ac, to, fifth, .55, .12); air(ac, to, seconds, true); }
  else if (side === 'out') { chime(ac, to, fifth, 0, .14); chime(ac, to, base, .55, .14); air(ac, to, seconds, false); }
  else chime(ac, to, side === 'hold' ? fifth : base, 0, .09);
}
const VOICE = { in: 'Breathe in', hold: 'Hold', out: 'Breathe out', rest: 'Hold' };
/** kind: 'tone' (chimes) | 'voice' | 'off' */
export function cue(kind, side, seconds) {
  if (kind === 'voice' && window.speechSynthesis) { const u = new SpeechSynthesisUtterance(VOICE[side]); u.lang = 'en'; u.rate = .82; u.pitch = .9; speechSynthesis.cancel(); speechSynthesis.speak(u); return; }
  if (kind === 'off' || !ctx) return;
  chimes(ctx, out, side, seconds);
}
export const buzz = side => navigator.vibrate?.({ in: [60], hold: [25, 90, 25], out: [160], rest: [25, 90, 25] }[side]);

// ---- Music ----
/** The built-in sound: a slow chord over soft surf. No file needed. */
function synth(to) {
  const nodes = [], keep = n => (nodes.push(n), n);
  for (const [f, g] of [[98, .16], [146.8, .1], [196, .07], [246.9, .045], [293.7, .035]]) for (const cents of [-5, 5]) {
    const o = keep(new OscillatorNode(ctx, { type: 'triangle', frequency: f, detune: cents })), a = new GainNode(ctx, { gain: g }), l = keep(new OscillatorNode(ctx, { frequency: .03 + f % 7 / 100 })), d = new GainNode(ctx, { gain: g * .5 });
    l.connect(d).connect(a.gain); o.connect(a).connect(to); o.start(); l.start();
  }
  const buf = ctx.createBuffer(1, ctx.sampleRate * 8, ctx.sampleRate), x = buf.getChannelData(0); let b = 0;
  for (let i = 0; i < x.length; i++) { b = (b + .03 * (Math.random() * 2 - 1)) / 1.02; x[i] = b * 3; }
  for (let i = 0, n = ctx.sampleRate; i < n; i++) { const k = i / n; x[i] = x[i] * k + x[x.length - n + i] * (1 - k); }
  const s = keep(new AudioBufferSourceNode(ctx, { buffer: buf, loop: true, loopEnd: 7 })), g = new GainNode(ctx, { gain: .22 }); s.connect(g).connect(to); s.start();
  return { stop: () => nodes.forEach(n => n.stop()) };
}
export function stopMusic(fade = 1.2) {
  ticket++; if (!playing) return; const p = playing; playing = null;
  p.gain.gain.cancelScheduledValues(ctx.currentTime); p.gain.gain.setTargetAtTime(0, ctx.currentTime, fade / 4);
  setTimeout(() => { p.stop(); p.gain.disconnect(); }, fade * 1000);
}
/**
 * track: null | { kind: 'synth' } | { kind: 'file', file, key?, gain? } | { kind: 'upload', id }
 * A file that is missing or will not play falls back to the built-in sound. Resolves to false when that happened.
 */
export async function playMusic(track) {
  stopMusic(); if (!track) return true; unlock();
  const mine = ++ticket, gain = new GainNode(ctx, { gain: 0 }); gain.connect(filter);
  const begin = p => { playing = { ...p, gain }; root = KEYS[p.el && track.key] ?? KEYS.G; gain.gain.setTargetAtTime(p.el && track.gain || 1, ctx.currentTime, .6); bed.gain.value = volume; };
  if (track.kind === 'synth') { begin(synth(gain)); return true; }
  const el = new Audio(); el.loop = true; let url = '';
  try {
    if (track.kind === 'upload') { const f = await getFile(track.id); if (!f) throw Error('missing'); url = URL.createObjectURL(f); }
    if (mine !== ticket) return true;
    el.src = url || track.file; const node = ctx.createMediaElementSource(el); node.connect(gain);
    await el.play(); if (mine !== ticket) { el.pause(); return true; }
    begin({ el, stop() { el.pause(); el.removeAttribute('src'); node.disconnect(); if (url) URL.revokeObjectURL(url); } }); return true;
  } catch { if (url) URL.revokeObjectURL(url); if (mine === ticket) begin(synth(gain)); return false; }
}
