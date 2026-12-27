// What is saved on this device, and the checks for anything that comes from a file or a link.
import { reactive } from '../../shared/vue.js';
import { createStore } from '../../shared/store.js';
import { clean } from '../../shared/share.js';
import { isDay } from '../../shared/dates.js';
import { VERB, TENSES, isItem, FAMILIES } from './verbs.js';

const ALL = TENSES.map(t => t.id).join('');
const plain = x => x && typeof x === 'object' && !Array.isArray(x);
export const cleanTenses = t => { const s = clean.str(t, 20), out = [...ALL].filter(x => s.includes(x)).join(''); return out || ALL; };
export const cleanVerbs = (list, max = 158) => [...new Set(clean.list(list, 400, id => VERB.has(id) ? id : null))].slice(0, max);
const word = (v, max) => clean.str(v, max).replace(/\s+/g, ' ').trim();
/** A set from a file or link: { name, verbs, tenses }, or null when nothing usable is left. */
export function cleanSet(x) {
  if (!plain(x)) return null; const verbs = cleanVerbs(x.v, 80); if (!verbs.length) return null;
  return { name: word(x.n, 60) || 'Verb set', verbs, tenses: cleanTenses(x.t) };
}
const newId = () => Math.random().toString(36).slice(2, 10);
const item = x => plain(x) && isItem(x.id) ? { id: x.id, q: clean.int(x.q, 0, 1), ...(x.retry === true ? { retry: true } : {}), ...(typeof x.given === 'string' ? { given: clean.str(x.given, 40), ok: x.ok === true } : {}) } : null;
function source(s) {
  if (!plain(s)) return null; if (s.kind === 'mix' || s.kind === 'weak') return { kind: s.kind };
  if (s.kind === 'verb') return VERB.has(s.verb) ? { kind: 'verb', verb: s.verb } : null;
  if (s.kind === 'verbs') { const verbs = cleanVerbs(s.verbs); return verbs.length ? { kind: 'verbs', verbs } : null; } return null;
}
function run(r, key) {
  const src = plain(r) && source(r.source); if (!src) return null; const items = clean.list(r.items, 60, item); if (!items.length) return null;
  // Everything before `at` must have been answered, and nothing after it.
  const open = items.findIndex(i => i.given === undefined), last = open < 0 ? items.length : open; let at = clean.int(r.at, 0, items.length); if (at > last) at = last; if (at < last - 1) at = last;
  return { key, name: word(r.name, 60), source: src, tenses: cleanTenses(r.tenses), items, first: items.filter(i => !i.retry).length, at, draft: clean.str(r.draft, 40), done: at >= items.length, touched: clean.num(r.touched, 0, 9e15) };
}
export function check(d) {
  const progress = {}, used = {}, runs = {};
  for (const [id, c] of Object.entries(plain(d.progress) ? d.progress : {})) if (isItem(id) && plain(c)) { const n = k => clean.int(c[k], 0, 1e6); progress[id] = { box: clean.int(c.box, 0, 6), due: isDay(c.due) ? c.due : '', seen: n('seen'), right: n('right'), missed: n('missed'), last: isDay(c.last) ? c.last : '' }; }
  for (const [id, n] of Object.entries(plain(d.used) ? d.used : {})) if (isItem(id)) used[id] = clean.int(n, 0, 1e6);
  for (const [k, r] of Object.entries(plain(d.runs) ? d.runs : {}).slice(0, 12)) if (/^[\w:-]{1,80}$/.test(k)) { const x = run(r, k); if (x) runs[k] = x; }
  const sets = clean.list(d.sets, 60, s => { const x = plain(s) && cleanSet({ n: s.name, v: s.verbs, t: s.tenses }); return x ? { id: /^\w{4,12}$/.test(s.id) ? s.id : newId(), ...x } : null; });
  const dr = plain(d.draft) ? d.draft : {}, st = plain(d.settings) ? d.settings : {};
  return {
    progress, used, runs, sets, list: cleanVerbs(d.list), opened: clean.int(d.opened, 0, FAMILIES.length), current: typeof d.current === 'string' && Object.hasOwn(runs, d.current) ? d.current : 'mix',
    draft: { id: sets.some(s => s.id === dr.id) ? dr.id : '', name: clean.str(dr.name, 60), verbs: cleanVerbs(dr.verbs, 80), tenses: cleanTenses(dr.tenses) },
    settings: { mode: clean.one(st.mode, ['choose', 'type']), tenses: cleanTenses(st.tenses) },
  };
}
const defaults = { progress: {}, used: {}, runs: {}, sets: [], list: [], opened: 2, current: 'mix', draft: { id: '', name: '', verbs: [], tenses: ALL }, settings: { mode: 'choose', tenses: ALL } };
export const store = createStore({ key: 'lb.verbs', app: 'verbs', defaults, check });
export const data = store.data;
Object.assign(data, check(JSON.parse(JSON.stringify(data)))); // A hand-edited or partly broken save cannot stop the app.

export const ui = reactive({ view: 'practice', verb: '', shared: null, linkError: '', query: '', missing: '' });
export const filter = reactive({ q: '', family: '', who: 'all', blank: false, short: false });
export const newSetId = newId;
export function toggleMine(id) { const i = data.list.indexOf(id); if (i < 0) data.list.push(id); else data.list.splice(i, 1); return i < 0; }
/** Keeps the newest few unfinished rounds. */
export function keepRun(r) { data.runs[r.key] = r; const old = Object.values(data.runs).filter(x => x.key !== 'mix' && x.key !== r.key).sort((a, b) => b.touched - a.touched).slice(7); for (const x of old) delete data.runs[x.key]; }
