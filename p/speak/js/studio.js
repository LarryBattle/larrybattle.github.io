// The one place that uses the voice, the microphone and recordings, so everything can be switched off at once.
import { reactive } from '../../shared/vue.js';
import { speak, hush, listen } from '../../shared/speech.js';
/** phase: off, asking, voice, listen, record, playback. level: 0 to 1 while the microphone is open here. */
export const studio = reactive({ phase: 'off', level: 0, metered: false, quiet: false });
let turn = 0, mic = null, ear = null, recorder = null, player = null, pause = null;
const closeMic = () => { mic?.close(); mic = null; Object.assign(studio, { level: 0, metered: false, quiet: false }); };
/** Stops the voice, the microphone and any playback now. Results still on their way are ignored. */
export function stopAll() {
  turn++; hush(); ear?.stop(); ear = null; if (recorder?.state === 'recording') recorder.stop(); recorder = null;
  player?.pause(); player = null; pause?.(); pause = null; closeMic(); studio.phase = 'off';
}
const WHY = { NotAllowedError: 'The microphone is blocked. Allow it in the browser’s site settings, then try again.', NotFoundError: 'No microphone was found.', NotReadableError: 'Another app is using the microphone.' };
async function openMic() {
  if (!navigator.mediaDevices?.getUserMedia) throw Error('This browser cannot use a microphone on this page.');
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch (e) { throw Error(WHY[e.name] ?? 'The microphone could not be started.'); }
  let frame = 0, ctx = null; const box = { stream, close() { cancelAnimationFrame(frame); stream.getTracks().forEach(t => t.stop()); ctx?.close().catch(() => { }); } };
  try {
    ctx = new AudioContext(); const an = ctx.createAnalyser(), buf = new Float32Array(an.fftSize = 1024), start = performance.now(); let peak = 0; ctx.createMediaStreamSource(stream).connect(an); ctx.resume?.();
    const tick = () => { an.getFloatTimeDomainData(buf); let sum = 0; for (const x of buf) sum += x * x; const v = Math.min(1, Math.sqrt(sum / buf.length) * 5); peak = Math.max(peak, v); studio.level = v; studio.quiet = peak < 0.015 && performance.now() - start > 2500; frame = requestAnimationFrame(tick); };
    box.meter = () => { studio.metered = true; tick(); };
  } catch { box.meter = () => { }; }
  return box;
}
/** Says the text. Resolves like speak() in speech.js. */
export async function say(text, options) { stopAll(); const mine = turn; studio.phase = 'voice'; const r = await speak(text, options); if (mine === turn) studio.phase = 'off'; return r; }
// A second microphone stream next to recognition is safe in desktop Chromium. On phones it can cut recognition off.
const canMeterWhileListening = () => navigator.userAgentData?.mobile === false;
/** Resolves { heard, error } or null when it was stopped by leaving. */
export async function check(options) {
  stopAll(); const mine = turn; studio.phase = 'listen'; ear = listen(options);
  if (canMeterWhileListening()) openMic().then(m => { if (mine === turn && studio.phase === 'listen') { mic = m; m.meter(); } else m.close(); }).catch(() => { });
  const r = await ear.result; if (mine !== turn) return null; ear = null; closeMic(); studio.phase = 'off'; return r;
}
export const finishCheck = () => ear?.stop();
export const canRecord = () => typeof MediaRecorder === 'function' && !!navigator.mediaDevices?.getUserMedia;
/** Records until finishRecording() or 15 seconds. Resolves { blob }, { error } or null when stopped by leaving. */
export async function record() {
  stopAll(); const mine = turn; studio.phase = 'asking'; let m;
  try { m = await openMic(); } catch (e) { if (mine !== turn) return null; studio.phase = 'off'; return { error: e.message }; }
  if (mine !== turn) { m.close(); return null; }
  try {
    mic = m; const parts = [], rec = recorder = new MediaRecorder(m.stream); rec.ondataavailable = e => e.data.size && parts.push(e.data);
    const done = new Promise(ok => { rec.onstop = ok; rec.onerror = ok; }); rec.start(); m.meter(); studio.phase = 'record'; const t = setTimeout(() => rec.state === 'recording' && rec.stop(), 15000);
    await done; clearTimeout(t); if (mine !== turn) return null; recorder = null; closeMic(); studio.phase = 'off';
    return parts.length ? { blob: new Blob(parts, { type: rec.mimeType }) } : { error: 'Nothing was recorded. Try again.' };
  } catch { if (mine !== turn) return null; closeMic(); recorder = null; studio.phase = 'off'; return { error: 'This browser could not record.' }; }
}
export const finishRecording = () => recorder?.state === 'recording' && recorder.stop();
/** Plays a recording. Resolves true at the end, false when stopped. */
export async function play(url) {
  stopAll(); const mine = turn, a = player = new Audio(url); studio.phase = 'playback';
  const ok = await new Promise(done => { a.onended = () => done(true); a.onerror = () => done(false); a.onpause = () => a.ended || done(false); a.play().catch(() => done(false)); });
  if (mine !== turn) return false; player = null; studio.phase = 'off'; return ok;
}
/** Says the text several times for shadowing. each(round) runs before every round. */
export async function loop(text, options, rounds, each) {
  stopAll(); const mine = turn;
  for (let i = 1; i <= rounds; i++) {
    each(i); studio.phase = 'voice'; const r = await speak(text, options); if (mine !== turn) return 'stopped'; if (r !== 'done') { studio.phase = 'off'; return r; }
    if (i < rounds) { await new Promise(ok => { const t = setTimeout(ok, 700); pause = () => { clearTimeout(t); ok(); }; }); if (mine !== turn) return 'stopped'; }
  }
  studio.phase = 'off'; return 'done';
}
