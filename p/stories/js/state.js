// Everything saved on this device, and how old or imported data is checked.
import { reactive } from '../../shared/vue.js';
import { createStore } from '../../shared/store.js';
import { clean } from '../../shared/share.js';
import { iso, isDay, today } from '../../shared/dates.js';
import { TOP } from '../../shared/srs.js';
import { STORIES, story } from './stories.js';
import { buildText, pastedParagraphs } from './text.js';
export const LANGS = [['en-US', 'English'], ['es-ES', 'Spanish'], ['fr-FR', 'French'], ['de-DE', 'German'], ['pt-BR', 'Portuguese'], ['it-IT', 'Italian'], ['zh-CN', 'Chinese'], ['ja-JP', 'Japanese']];
export const THEMES = [['auto', 'Same as device'], ['day', 'Day'], ['sepia', 'Sepia'], ['dark', 'Night']];
export const SPEEDS = [[.6, 'Very slow'], [.8, 'Slow'], [1, 'Normal'], [1.2, 'Quick']];
export const MAX_TEXT = 20_000, MAX_TEXTS = 12, MAX_WORDS = 500;
const defaults = { set: { theme: 'auto', size: 2, gap: 1, font: 'book', dim: true, rate: .8, voice: '', voices: {} }, last: '', places: {}, done: {}, words: [], cards: {}, quiz: null, texts: [], draft: { title: '', text: '', lang: 'en-US' } };

// The old page counted sentences a little differently. This turns its paragraph and sentence numbers into ours.
const OLD = {
  manystars: [[0, 1, 2], [3], [4, 5], [6, 7, 8, 9, 10, 11], [12], [14, 15], [16, 17, 18, 19, 20, 21, 22], [23, 23, 24, 26], [27], [28], [29, 30, 32], [33, 34, 35], [36, 37, 38, 39, 40], [41, 42], [44, 44, 45], [46, 47, 50, 51], [52, 53, 54], [55, 56], [57, 58], [60, 61, 62], [63, 64], [65, 66, 67, 68, 69, 70, 71]],
  matterville: [[0, 1, 2, 3, 4], [5, 6], [7], [8, 9, 10, 11], [12, 13, 14], [15, 16, 17], [18, 19, 20], [21, 22], [23, 24], [26, 27, 28, 29], [30, 31, 32, 33], [34, 35], [36, 37, 38], [39, 40, 41, 42], [43, 44], [45, 46, 47], [48, 49, 50, 51, 52, 53], [54, 55], [56, 57], [58, 59, 60], [61, 62, 64], [65, 66], [67, 68], [69, 70, 71]],
};
function legacy() {
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const theme = get('sr-theme'), last = get('sr-last'), out = { set: {}, places: {} }; let any = false;
  if (typeof theme === 'boolean') { any = true; if (theme) out.set.theme = 'dark'; }
  if (story(last)) { any = true; out.last = last; }
  for (const s of STORIES) { const p = get('sr-pos-' + s.id), row = OLD[s.id][p?.pi], n = row?.[Math.min(row.length - 1, Math.max(0, p.si | 0))]; if (n > 0) { any = true; out.places[s.id] = { n, day: today() }; } }
  return any ? out : null;
}
const OWN = /^t[a-z0-9]{1,16}$/;
function check(d) {
  const c = clean, obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, day = v => isDay(v) ? v : today(), lang = v => c.one(v, LANGS.map(l => l[0]));
  const texts = c.list(d.texts, MAX_TEXTS, t => OWN.test(t?.id) && c.str(t.text, MAX_TEXT).trim() ? { id: t.id, title: c.str(t.title, 80) || 'My text', text: c.str(t.text, MAX_TEXT), lang: lang(t.lang), day: day(t.day) } : null);
  const ids = [...STORIES.map(s => s.id), ...texts.map(t => t.id)], pick = (o, f) => Object.fromEntries(ids.filter(id => Object.hasOwn(obj(o), id) && obj(o)[id]).map(id => [id, f(o[id])]));
  const seen = new Set(), words = c.list(d.words, MAX_WORDS, w => { const k = c.str(w?.w, 60).trim(); if (!k || seen.has(k)) return null; seen.add(k); return { w: k, own: w.own !== false, from: c.str(w.from, 80), s: c.str(w.s, 400), note: c.str(w.note, 200), lang: lang(w.lang), day: day(w.day) }; });
  const cards = {}; for (const w of words) { const x = Object.hasOwn(obj(d.cards), 'w:' + w.w) ? d.cards['w:' + w.w] : null; if (x && typeof x === 'object') cards['w:' + w.w] = { box: c.int(x.box, 0, TOP), due: isDay(x.due) ? x.due : '', seen: c.int(x.seen, 0, 1e6), right: c.int(x.right, 0, 1e6), missed: c.int(x.missed, 0, 1e6), last: isDay(x.last) ? x.last : '' }; }
  const s = obj(d.set), dr = obj(d.draft);
  return {
    set: { theme: c.one(s.theme, THEMES.map(t => t[0])), size: c.int(s.size, 0, 5, 2), gap: c.int(s.gap, 0, 2, 1), font: c.one(s.font, ['book', 'clear']), dim: s.dim !== false, rate: c.one(s.rate, SPEEDS.map(x => x[0]), .8), voice: c.str(s.voice, 200), voices: Object.fromEntries(LANGS.slice(1).map(([l]) => [l, c.str(obj(s.voices)[l], 200)]).filter(x => x[1])) },
    last: ids.includes(d.last) ? d.last : '', places: pick(d.places, p => ({ n: c.int(p.n, 0, 5000), day: day(p.day) })), done: pick(d.done, p => ({ times: c.int(p.times, 1, 1e5), day: day(p.day) })),
    words, cards, quiz: null, texts, draft: { title: c.str(dr.title, 80), text: c.str(dr.text, MAX_TEXT), lang: lang(dr.lang) },
  };
}
export const store = createStore({ key: 'lb.stories', app: 'stories', defaults, legacy, check });
export const data = store.data;

const built = new Map();
/** A built-in story or one of the person's own texts, ready to read. Null when it is not here. */
export function textById(id) {
  const s = story(id); if (s) return s; const t = data.texts.find(x => x.id === id); if (!t) return null;
  const key = t.id + t.lang + t.text; if (!built.has(key)) built.set(key, buildText({ lang: t.lang, paras: pastedParagraphs(t.text).map(text => ({ text })) }));
  return { id: t.id, own: true, lang: t.lang, title: t.title, by: 'Your own text', ...built.get(key) };
}
export const savedWord = w => data.words.find(x => x.w === w) ?? null;
/** Adds a word. A word found in a story counts as public even if it was first met in private text. */
export function saveWord({ w, s, own, from, lang }) {
  const old = savedWord(w);
  if (old) { if (old.own && !own) Object.assign(old, { own, s, from, lang }); return 'had'; }
  if (data.words.length >= MAX_WORDS) return 'full'; data.words.push({ w, s, own, from, lang, note: '', day: today() }); return 'new';
}
export function dropWord(w) {
  const i = data.words.findIndex(x => x.w === w); if (i < 0) return () => { }; const [gone] = data.words.splice(i, 1), card = data.cards['w:' + w]; delete data.cards['w:' + w];
  return () => { if (!savedWord(w)) { data.words.splice(i, 0, gone); if (card) data.cards['w:' + w] = card; } };
}
export const cardIds = () => data.words.map(w => 'w:' + w.w);
/** What is open over the page right now. */
export const ui = reactive({ word: null, list: null, settings: false, share: null, note: '' });
export { iso, today };
