import { preferredVoice } from './voice-picker.js';
// Voices and speech recognition that the browser and operating system already provide.
const synth = globalThis.speechSynthesis, Rec = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;
const same = (a, b) => a.toLowerCase().replace('_', '-').split('-')[0] === b.toLowerCase().split('-')[0];
export const canSpeak = () => !!synth;
export const canListen = () => !!Rec;
/** Voices load late in some browsers, so this waits up to a second and a half. */
export function voices(lang) {
  if (!synth) return Promise.resolve([]);
  const pick = () => synth.getVoices().filter(v => !lang || same(v.lang, lang)).sort((a, b) => (b.lang.replace('_', '-') === lang) - (a.lang.replace('_', '-') === lang) || b.localService - a.localService);
  return new Promise(done => { if (synth.getVoices().length) return done(pick()); const end = () => { clearTimeout(t); synth.removeEventListener?.('voiceschanged', end); done(pick()); }, t = setTimeout(end, 1500); synth.addEventListener?.('voiceschanged', end); });
}
let turn = 0;
/** Resolves 'done', 'stopped', 'no-voice' or 'failed'. It never rejects. */
export async function speak(text, { lang = 'en-US', rate = 1, voice = '', onWord } = {}) {
  if (!synth) return 'no-voice'; const mine = ++turn; synth.cancel(); const list = await voices(lang); if (mine !== turn) return 'stopped'; if (!list.length) return 'no-voice';
  return new Promise(done => {
    const u = new SpeechSynthesisUtterance(text), v = (voice ? list.find(v => v.voiceURI === voice) : preferredVoice(list)) ?? list[0]; u.voice = v; u.lang = v.lang; u.rate = rate;
    let t; const end = r => { clearTimeout(t); done(r); };
    if (onWord) u.onboundary = e => e.name !== 'sentence' && onWord(e.charIndex, e.charLength ?? 0);
    u.onend = () => end(mine === turn ? 'done' : 'stopped'); u.onerror = e => end(/cancel|interrupt/.test(e.error) ? 'stopped' : 'failed');
    t = setTimeout(() => end('failed'), 6000 + text.length * 250 / rate); synth.speak(u);
  });
}
export const hush = () => { turn++; synth?.cancel(); };
/**
 * Can this browser recognize the language on the device?
 * 'available' means ready now, with nothing to download. Other values: 'downloadable', 'downloading',
 * 'unavailable', or 'unknown' when the browser cannot say. Only offer it when 'available'.
 */
export async function localSpeech(lang) { if (!Rec?.available) return 'unknown'; try { return await Rec.available({ langs: [lang], processLocally: true }); } catch { return 'unknown'; } }
const WHY = { 'not-allowed': 'The microphone is blocked. Allow it in the browser’s site settings.', 'service-not-allowed': 'This browser does not allow speech recognition here.', 'no-speech': 'Nothing was heard. Try again, a little closer to the microphone.', 'audio-capture': 'No microphone was found.', network: 'The browser’s speech service could not be reached.', 'language-not-supported': 'This browser cannot recognize that language.' };
/** Starts listening. { stop, result } where result resolves to { heard:[best, …], error } and never rejects. */
export function listen({ lang = 'en-US', local = false, onPartial, seconds = 12 } = {}) {
  if (!Rec) return { stop() { }, result: Promise.resolve({ heard: [], error: 'This browser has no speech recognition. Chrome, Edge and Safari usually do.' }) };
  hush(); const r = new Rec(); r.lang = lang; r.interimResults = !!onPartial; r.maxAlternatives = 5; if (local && 'processLocally' in r) r.processLocally = true;
  let heard = [], error = '', t;
  const result = new Promise(done => {
    r.onresult = e => { const x = e.results[e.results.length - 1]; if (x.isFinal) heard = Array.from(x, a => a.transcript); else onPartial?.(x[0].transcript); };
    r.onerror = e => { if (e.error !== 'aborted') error = WHY[e.error] ?? 'Speech recognition stopped unexpectedly.'; };
    r.onend = () => { clearTimeout(t); done({ heard, error: heard.length ? '' : error || WHY['no-speech'] }); };
    try { r.start(); t = setTimeout(() => r.stop(), seconds * 1000); } catch { done({ heard, error: 'The microphone is already in use.' }); }
  });
  return { stop: () => r.stop(), result };
}
