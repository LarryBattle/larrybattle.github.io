// What is saved, and the few actions that change it.
import { ref, computed, watch, nextTick } from '../../shared/vue.js';
import { createStore } from '../../shared/store.js';
import { today as now } from '../../shared/dates.js';
import { clean, readLink, clearLink } from '../../shared/share.js';
import { say } from '../../shared/ui.js';
import { byId, isRef, SET_VERSION } from './logic/skills.js';
import { tidy, tidySession, buildSet, record, newSeed } from './logic/sets.js';
import { OLD_KEY, fromOld } from './logic/legacy.js';

export const store = createStore({
  key: 'lb.math', app: 'math', check: tidy,
  defaults: { grade: 0, start: '', moved: '', mixDay: '', progress: {}, misses: [], log: [], checks: [], session: null, guest: null, settings: { n: 10, limit: 0 }, lab: { op: '-', a: 503, b: 278, step: 0, ask: false }, map: { size: 10, hide: false }, maker: { skills: [], tables: [7, 8], n: 12, seed: 'dojo' }, walk: { shape: 'rect', l: 8, w: 5 } },
  legacy() { try { return fromOld(localStorage.getItem(OLD_KEY)); } catch { return null; } },
});
export const data = store.data;
data.session = tidySession(data.session); data.guest = tidySession(data.guest);

export const today = ref(now());
const tick = () => { if (now() !== today.value) today.value = now(); };
setInterval(tick, 30000); document.addEventListener('visibilitychange', tick);

// ---------- Places ----------
export const place = ref({ view: 'today', arg: '' }), linkError = ref('');
const VIEWS = { today: 'today', go: 'go', skills: 'skills', tables: 'tables', division: 'division', lab: 'lab', borrowing: 'lab', shapes: 'shapes', checkup: 'checkup', make: 'make', parent: 'parent' };
export async function route() {
  const hash = location.hash; linkError.value = '';
  if (hash.startsWith('#s=')) {
    const link = await readLink(hash); if (location.hash !== hash) return;
    if (link?.error) { linkError.value = link.error; place.value = { view: 'today', arg: '' }; return; }
    if (data.guest?.hash !== hash) { const s = fromLink(link, hash); if (!s) { linkError.value = 'This link does not hold a practice set. Ask for it again.'; place.value = { view: 'today', arg: '' }; return; } data.guest = s; }
    place.value = { view: 'go', arg: 'guest' }; return;
  }
  const m = /^#(checkup|grade)-([1-5])$/.exec(hash); if (m) { place.value = { view: m[1] === 'grade' ? 'skills' : 'checkup', arg: m[2] }; return; }
  const word = hash.slice(1); if (word && !Object.hasOwn(VIEWS, word)) return; // the skip link, for one
  place.value = { view: VIEWS[word] ?? 'today', arg: word === 'borrowing' ? word : '' };
}
export function go(word) { if (location.hash === '#' + word) route(); else location.hash = word; }

// ---------- Sets of questions ----------
export function setTitle(skills, tables) {
  const list = tables.length > 1 ? tables.slice(0, -1).join(', ') + ' and ' + tables.at(-1) : tables.join(), names = skills.filter(id => !(tables.length && id === 'mul')).map(id => byId[id].name);
  const all = [...(tables.length ? [`${list} times ${tables.length > 1 ? 'tables' : 'table'}`] : []), ...names]; return all.length > 3 ? `${all.slice(0, 2).join(', ')} and ${all.length - 2} more` : all.join(', ') || 'Practice';
}
function fromLink({ kind, payload: p }, hash) {
  if (!p || typeof p !== 'object') return null; const by = clean.str(p.by, 24).trim(); let refs, title, score = null;
  if (kind === 'set') { const skills = clean.list(p.s, 12, id => typeof id === 'string' && Object.hasOwn(byId, id) ? id : null), tables = clean.list(p.t, 14, t => Number.isInteger(t) && t >= 2 && t <= 15 ? t : null), seed = clean.str(p.seed, 12); if (!skills.length && !tables.length || !seed) return null; refs = buildSet({ skills, tables, n: clean.int(p.n, 1, 30, 10), seed }); title = setTitle(skills, tables); }
  else if (kind === 'again') { if (!Array.isArray(p.r) || !p.r.length || p.r.length > 40 || !p.r.every(isRef)) return null; refs = p.r.map(r => [...r]); const ids = [...new Set(refs.map(r => r[0]))]; title = setTitle(ids.slice(0, 12), []); if (Array.isArray(p.score) && p.score.length === 2) { const n = clean.int(p.score[1], 1, 40, 0); score = n === refs.length ? [clean.int(p.score[0], 0, n), n] : null; } }
  else return null;
  return refs.length ? blank({ title, refs, mode: 'shared', hash, from: { by, score } }) : null;
}
export { SET_VERSION };
const blank = o => ({ id: newSeed(), title: 'Practice', mode: 'set', why: [], at: 0, ans: [], draft: [], ms: 0, limit: 0, grade: data.grade, day: today.value, logged: false, hash: '', from: null, ...o });
export function begin(o) {
  const old = data.session, busy = old && !old.logged && old.ans.length;
  data.session = blank({ limit: o.mode === 'check' ? 0 : data.settings.limit, ...o });
  if (busy) say('Your unfinished set was put away.', () => { data.session = old; go('today'); });
  go('go');
}
export const answer = (s, text) => { const ok = record(data, s.refs[s.at], text, today.value); s.ans.push({ r: text, ok }); s.draft = []; return ok; };
export function finish(s) {
  if (s.logged) return; const right = s.ans.filter(a => a.ok).length; s.logged = true;
  if (!s.refs.length) return;
  data.log.push({ d: today.value, title: s.title, n: s.refs.length, right, mode: s.mode }); if (data.log.length > 300) data.log.shift();
  if (s.mode === 'mix') data.mixDay = today.value;
  if (s.mode === 'check') { data.checks.push({ d: today.value, grade: s.grade, res: s.refs.map((r, i) => [r[0], s.ans[i].ok]) }); if (data.checks.length > 40) data.checks.shift(); }
}
export const leaveLink = () => { clearLink(); route(); };
/** Moves focus to the new view's heading so keyboard and screen reader users land in the right place. */
export async function focusHead() { await nextTick(); const h = document.querySelector('#app [data-head]'); h?.focus({ preventScroll: true }); }
