// What this app keeps in the browser, and the checks for anything that comes from a file or a link.
import { clean } from '../../shared/share.js';
import { isDay } from '../../shared/dates.js';
import { TOP } from '../../shared/srs.js';
import { LANG_IDS } from './langs.js';
import { SITUATIONS } from './phrases.js';
export const MODES = ['check', 'ear', 'shadow'], MAX_ITEMS = 40;
export const DEFAULTS = { lang: '', region: {}, voice: {}, mode: '', service: false, shadowRate: 0.8, progress: {}, words: {}, lists: [], draft: null, daily: {}, at: {} };
const line = (v, n) => clean.str(v, n).replace(/\s+/g, ' ').trim();
const day = v => isDay(v) ? v : '';
const entries = (o, max = 5000) => o && typeof o === 'object' && !Array.isArray(o) ? Object.entries(o).filter(([k]) => k !== '__proto__' && k.length < 300).slice(0, max) : [];
const map = (o, each) => { const out = {}; for (const [k, v] of entries(o)) { const x = v && each(v, k); if (x) out[k] = x; } return out; };
const byLang = (o, each) => map(o, (v, k) => LANG_IDS.includes(k) ? each(v) : null);
export const newId = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36);
const item = i => { const t = line(i?.t, 160); return t ? { t, m: line(i.m, 160), r: line(i.r, 160) } : null; };
const listOf = (l, id) => l && LANG_IDS.includes(l.lang) ? { id: id ?? (/^[a-z0-9]{1,24}$/.test(l.id) ? l.id : newId()), lang: l.lang, title: line(l.title, 80) || 'My list', items: clean.list(l.items, MAX_ITEMS, item) } : null;
/** Rebuilds imported data field by field, so nothing unexpected is stored. */
export function checkData(d) {
  if (!LANG_IDS.includes(d.lang) && d.lang !== '') throw Error('That backup has a language this app does not know.');
  const ids = v => clean.list(v, 20, x => clean.str(x, 240));
  return {
    lang: d.lang, region: byLang(d.region, v => clean.str(v, 12)), voice: byLang(d.voice, v => clean.str(v, 200)), mode: clean.one(d.mode, ['', ...MODES]), service: clean.bool(d.service), shadowRate: clean.num(d.shadowRate, 0.5, 1.2, 0.8),
    progress: map(d.progress, c => ({ box: clean.int(c.box, 0, TOP), due: day(c.due), seen: clean.int(c.seen, 0, 1e6), right: clean.int(c.right, 0, 1e6), missed: clean.int(c.missed, 0, 1e6), last: day(c.last) })),
    words: map(d.words, w => LANG_IDS.includes(w.lang) && line(w.text, 80) ? { lang: w.lang, key: clean.str(w.key, 120), text: line(w.text, 80), missed: clean.int(w.missed, 0, 999), hits: clean.int(w.hits, 0, 9), from: line(w.from, 160), sound: line(w.sound, 160), mean: line(w.mean, 160) } : null),
    lists: clean.list(d.lists, 200, l => listOf(l)),
    draft: d.draft && LANG_IDS.includes(d.draft.lang) ? { id: clean.str(d.draft.id, 24), lang: d.draft.lang, title: clean.str(d.draft.title, 80), items: clean.list(d.draft.items, MAX_ITEMS, i => ({ t: clean.str(i?.t, 160), m: clean.str(i?.m, 160), r: clean.str(i?.r, 160) })) } : null,
    daily: byLang(d.daily, v => isDay(v.date) ? { date: v.date, at: clean.int(v.at, 0, 20), topic: clean.one(v.topic, ['', ...SITUATIONS.map(s => s.id)]), ids: ids(v.ids), done: map(v.done, x => clean.one(x, ['ok', 'shaky', 'skip'])) } : null),
    at: map(d.at, v => clean.int(v, 0, 100)),
  };
}
/** What goes into a shared link: the language, title and phrases. Nothing about the sender unless a name is given. */
export const toLink = (list, from = '') => ({ l: list.lang, n: list.title, p: list.items.filter(i => i.t.trim()).map(i => [i.t, i.m, i.r]), ...(line(from, 40) ? { f: line(from, 40) } : {}) });
export function fromLink(kind, p) {
  if (kind !== 'list' || !p || !LANG_IDS.includes(p.l)) return null;
  const list = listOf({ lang: p.l, title: p.n, items: Array.isArray(p.p) ? p.p.map(x => Array.isArray(x) ? { t: x[0], m: x[1], r: x[2] } : null) : [] }, 'shared');
  return list?.items.length ? { ...list, from: line(p.f, 40) } : null;
}
