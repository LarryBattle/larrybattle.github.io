// The saved shape, checking it, and reading the first version's data. No Vue here, so it can be tested in Node.
import { clean } from '../../shared/share.js';
import { isDay, addDays } from '../../shared/dates.js';
import { TOP } from '../../shared/srs.js';
import { tidy, isWord, MAX_WORDS, MAX_SENTENCE } from './parse.js';
import { STARTER } from './words.js';
import { idOf } from './plan.js';

export const DEFAULTS = {
  lists: [], active: '', progress: {}, run: null, sound: null, undo: null, notice: '',
  draft: { text: '', name: '' }, soundStats: {},
  settings: { voice: '', voiceLang: 'en-US', rate: .85, sentence: true, method: 'hear', pen: false, size: 1, space: 1, font: 'andika', remindAt: '' },
};
let n = 0; export const newId = () => 'l' + Date.now().toString(36) + (n++).toString(36) + Math.floor(Math.random() * 1296).toString(36);
/** Words from a link, file or old version: checked one by one, repeats removed. */
export function cleanWords(v) {
  const seen = new Set();
  return clean.list(v, 1000, x => {
    const w = tidy(clean.str(typeof x === 'string' ? x : x?.w, 60)); if (!isWord(w) || seen.has(idOf(w))) return null; seen.add(idOf(w));
    const s = clean.str(x?.s, MAX_SENTENCE).replace(/\s+/g, ' ').trim(); return s ? { w, s } : { w };
  }).slice(0, MAX_WORDS);
}
/** Shared list: { name, words:[{ w, s? }] }. Nothing else is read. */
export const cleanShared = p => ({ name: clean.str(p?.name, 60).trim() || 'Spelling list', words: cleanWords(p?.words) });
export const shareable = (list, sentences = true) => ({ name: list.name, words: list.words.map(x => sentences && x.s ? { w: x.w, s: x.s } : { w: x.w }) });
const cleanDay = v => isDay(v) ? v : '';
const cleanIdx = v => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([k, c]) => /^\d{1,2}$/.test(k) && Number.isFinite(c)).slice(0, 60).map(([k, c]) => [k, clean.int(c, 0, 999)]));
/** Rebuilds a backup from known fields only. */
export function sanitize(d) {
  if (!Array.isArray(d.lists)) throw Error('That backup has no word lists in it.'); const ids = new Set();
  const lists = clean.list(d.lists, 200, l => {
    if (!l || typeof l !== 'object') return null; const words = cleanWords(l.words); if (!words.length) return null;
    let id = /^l[a-z0-9]{2,30}$/.test(l.id) ? l.id : newId(); if (ids.has(id)) id = newId(); ids.add(id);
    return { id, name: clean.str(l.name, 60).trim() || 'Spelling list', words, test: cleanDay(l.test), done: clean.list(l.done, 400, x => cleanDay(x)), results: clean.list(l.results, 50, r => r && isDay(r.date) ? { date: r.date, right: clean.int(r.right, 0, MAX_WORDS), total: clean.int(r.total, 1, MAX_WORDS) } : null) };
  });
  const progress = {};
  for (const [k, c] of Object.entries(d.progress ?? {}).slice(0, 5000)) { const w = k.slice(2); if (!k.startsWith('w:') || !isWord(w) || !c || typeof c !== 'object') continue; progress[idOf(w)] = { box: clean.int(c.box, 0, TOP), due: cleanDay(c.due), seen: clean.int(c.seen, 0, 1e6), right: clean.int(c.right, 0, 1e6), missed: clean.int(c.missed, 0, 1e6), last: cleanDay(c.last), ...(isDay(c.page) ? { page: c.page } : {}), ...(c.spots ? { spots: cleanIdx(c.spots) } : {}) }; }
  const s = d.settings ?? {}, D = DEFAULTS.settings;
  return {
    lists, active: ids.has(d.active) ? d.active : lists[0]?.id ?? '', progress, run: null, sound: null, undo: null, notice: '',
    draft: { text: clean.str(d.draft?.text, 20000), name: clean.str(d.draft?.name, 60) },
    soundStats: Object.fromEntries(Object.entries(d.soundStats ?? {}).filter(([k]) => /^(letters|vowels|near)-[A-Za-z]{1,3}$/.test(k)).map(([k, v]) => [k, clean.int(v, 0, 10)])),
    settings: { voice: clean.str(s.voice, 200), voiceLang: /^[a-z]{2,3}([-_][A-Za-z0-9]+)*$/.test(s.voiceLang) ? s.voiceLang : D.voiceLang, rate: clean.num(s.rate, .5, 1.2, D.rate), sentence: s.sentence !== false, method: clean.one(s.method, ['hear', 'look']), pen: clean.bool(s.pen), size: clean.int(s.size, 0, 2, 1), space: clean.int(s.space, 0, 2, 1), font: clean.one(s.font, ['andika', 'device', 'mono']), remindAt: /^([01]\d|2[0-3]):[0-5]\d$/.test(s.remindAt) ? s.remindAt : '' },
  };
}
/**
 * Reads 'spelling-drill' from the first version. Its import button cut words into single letters, so three or more
 * lone letters mean the saved list was damaged. Real words added afterwards are kept.
 */
export function fromLegacy(text, today) {
  const o = JSON.parse(text ?? 'null'); if (!o || !Array.isArray(o.words)) return null;
  const all = cleanWords(o.words), lone = all.filter(x => x.w.length === 1), damaged = lone.length >= 3 || (all.length > 0 && lone.length === all.length), words = damaged ? all.filter(x => x.w.length > 1) : all, progress = {};
  for (const { w } of words) {
    const own = (m, k) => m && typeof m === 'object' && Object.hasOwn(m, k) ? m[k] : 0, streak = clean.int(own(o.streaks, w), 0, 3);
    if (own(o.mastered, w) === true) progress[idOf(w)] = { box: 2, due: today, seen: 3, right: 3, missed: 0, last: addDays(today, -1), page: today };
    else if (streak) progress[idOf(w)] = { box: 1, due: today, seen: streak, right: streak, missed: 0, last: addDays(today, -1) };
  }
  const id = newId(), out = { progress, settings: { voice: clean.str(o.settings?.voiceURI, 200) }, notice: damaged ? 'damaged' : '' };
  if (words.length) { out.lists = [{ id, name: 'My words', words, test: '', done: [], results: [] }]; out.active = id; }
  return words.length || damaged ? out : null;
}
export const starterWords = () => STARTER.map(w => ({ w }));
