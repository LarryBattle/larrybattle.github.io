// What is remembered on this device, and small helpers for reading it.
import { computed } from '../../shared/vue.js';
import { createStore } from '../../shared/store.js';
import { PATTERNS, LIMITS, LENGTHS } from './data/patterns.js';
import { TRACKS } from './data/tracks.js';
import { EXPERIENCES } from './experiences/index.js';
import { SIDES } from './core/breath.js';

const num = (x, a, b, d) => Number.isFinite(+x) ? Math.min(b, Math.max(a, +x)) : d;
export function cleanPattern(p) {
  const o = { id: String(p.id ?? '').slice(0, 40), name: String(p.name ?? '').trim().slice(0, 40) || 'My pace', note: '' };
  for (const k of SIDES) o[k] = Math.round(num(p[k], ...LIMITS[k], 4)); return o;
}
export const store = createStore({
  key: 'lb.box-breathing', app: 'box-breathing', version: 1,
  defaults: {
    experience: EXPERIENCES[0].id, pattern: PATTERNS[0].id, minutes: 3,
    cue: 'tone', vibrate: true, quality: 'auto', progress: true,
    started: false, // a first session was started, so the three steps are not shown on arrival
    music: { id: 'match', volume: .6, breathes: true }, // 'match' | 'synth' | 'none' | a track id | an upload id
    patterns: [], history: [],
  },
  check(d) {
    if (!Array.isArray(d.patterns) || !Array.isArray(d.history)) throw Error('That backup is incomplete.');
    d.patterns = d.patterns.slice(0, 50).map(cleanPattern);
    d.history = d.history.filter(h => h && !isNaN(Date.parse(h.at))).slice(-500).map(h => ({ at: String(h.at), experience: String(h.experience), pace: String(h.pace).slice(0, 12), seconds: num(h.seconds, 0, 86400, 0), rounds: num(h.rounds, 0, 9999, 0), felt: String(h.felt ?? '').slice(0, 10) }));
    d.music.volume = num(d.music.volume, 0, 1, .6); if (!LENGTHS.includes(d.minutes)) d.minutes = 3; return d;
  },
});
export const data = store.data;
export const patterns = computed(() => [...PATTERNS, ...data.patterns]);
export const pattern = computed(() => patterns.value.find(p => p.id === data.pattern) ?? PATTERNS[0]);
export const experience = computed(() => EXPERIENCES.find(e => e.id === data.experience) ?? EXPERIENCES[0]);
/** What to give playMusic for the current choice. */
export function chosenTrack() {
  const id = data.music.id; if (id === 'none') return null; if (id === 'synth') return { kind: 'synth' };
  const t = TRACKS.find(x => x.id === (id === 'match' ? experience.value.track : id));
  return t ? { kind: 'file', ...t } : id === 'match' ? { kind: 'synth' } : { kind: 'upload', id };
}
export const lengthName = m => m ? `${m} min` : 'Until I stop';
