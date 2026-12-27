// Choosing questions. A set is a list of refs: [skill id, key]. The same key always makes the same question.
import { session as srsSession, due, isStrong, level, review, seeded, shuffle, card } from '../../../shared/srs.js';
import { addDays, isDay } from '../../../shared/dates.js';
import { SKILLS, byId, ofGrade, make, factRef, factOf, isRef } from './skills.js';
import { isRight } from './numbers.js';

const token = random => Math.floor(random() * 2 ** 32).toString(36);
export const newSeed = () => token(Math.random);
const factId = (s, key) => make([s.id, key]).fact;
const turned = (s, key, random) => s.space === 'sub' || random() < .5 ? key : key.split(/([x+])/).reverse().join('');
const looks = q => JSON.stringify([q.ask, q.big, q.fig ?? 0, q.labels || q.skill === 'coords' ? 0 : q.choices ?? 0]);

/** Adds refs for one skill, never the same question twice in a set. */
function grow(out, seen, id, n, random, { keys = null, progress = {}, today } = {}) {
  const s = byId[id]; let list = keys;
  if (s.facts && !list) { const map = new Map(s.facts.map(k => [factId(s, k), k])); list = srsSession(progress, [...map.keys()], { size: n * 2, fresh: n, today, random }).map(f => map.get(f)); }
  const more = list ? list.map(k => turned(s, k, random)) : Array.from({ length: n * 12 }, () => token(random)); let added = 0;
  for (const key of more) { if (added >= n) break; const look = looks(make([id, key])); if (seen.has(look)) continue; seen.add(look); out.push([id, key]); added++; }
  return added;
}
export const TABLED = ['mul', 'factor', 'div'];
const tableKeys = (tables, top = 10) => [...new Set(tables.flatMap(t => Array.from({ length: Math.max(top, t > 10 ? 12 : 10) - 1 }, (_, i) => factOf(t, i + 2))))];
/** The same choices and seed always give the same questions, on any device. */
export function buildSet({ skills, tables = [], n, seed }) {
  const random = seeded('set|' + seed), out = [], seen = new Set(), ids = tables.length && !skills.some(s => TABLED.includes(s)) ? [...skills, 'mul'] : skills;
  const queues = ids.map(id => { const list = []; grow(list, seen, id, n, random, { keys: tables.length && TABLED.includes(id) ? shuffle(tableKeys(tables), random) : null }); return list; });
  for (let i = 0; out.length < n && queues.some(q => q.length); i++) { const next = queues[i % queues.length].shift(); if (next) out.push(next); }
  return shuffle(out, random);
}
export function practice(id, n, progress, today, random = Math.random) { const out = []; grow(out, new Set(), id, n, random, { progress, today }); return out; }
/** One table in a mixed order, or in counting order. */
export const oneTable = (t, id = 'mul', top = 10, inOrder = false, random = Math.random) => { const list = Array.from({ length: top }, (_, i) => [id, `${t}x${i + 1}`]); return inOrder ? list : shuffle(list, random); };
/** A square on the map, from both sides, with its closest neighbors. */
export function around(a, b) { return [['mul', `${a}x${b}`], a === b ? ['mul', `${a}x${Math.max(1, b - 1)}`] : ['mul', `${b}x${a}`], ['factor', `${a}x${b}`], ['mul', `${a}x${b < 15 ? b + 1 : b - 1}`], ['div', `${a}x${b}`]].map(([s, k]) => [s, k]); }
const FIRST = { 1: ['add10', 'compare1', 'sub10', 'add20', 'count1'], 2: ['add20', 'add2', 'rows2', 'sub2', 'skip2'], 3: ['mul', 'add3', 'mul', 'perim', 'div'], 4: ['mul', 'mul1', 'divrem', 'eqfrac', 'round4'], 5: ['mul', 'order', 'addfrac', 'volume', 'long'] };
export function firstFive(grade, random = Math.random) { const out = [], seen = new Set(); for (const id of FIRST[grade]) grow(out, seen, id, 1, random); return out; }

/** Skills a grade draws on: its own, then earlier facts that are still shaky. */
export function buildMix({ grade, progress, misses, today, n = 10, random = Math.random }) {
  const refs = [], why = [], seen = new Set(), count = {};
  const take = (id, k, label, keys = null) => { if (refs.length >= n) return; const before = refs.length; grow(refs, seen, id, Math.min(k, n - before), random, { keys, progress, today }); for (let i = before; i < refs.length; i++) { why[i] = label; count[id] = (count[id] ?? 0) + 1; } };
  // 1. The exact questions missed on an earlier day.
  for (const m of misses.filter(m => m.due <= today && byId[m.s]).slice(0, Math.ceil(n * .3))) { const look = looks(make([m.s, m.k])); if (!seen.has(look)) { seen.add(look); refs.push([m.s, m.k]); why.push('back'); count[m.s] = (count[m.s] ?? 0) + 1; } }
  // 2. Facts that are due.
  const factIds = Object.keys(progress).filter(id => id.includes(':') && byId[factRef(id)[0]].grade <= grade);
  let left = Math.ceil(n * .3); for (const id of due(progress, factIds, today)) { if (!left) break; const [s, k] = factRef(id), was = refs.length; if ((count[s] ?? 0) < 4) take(s, 1, 'due', [k]); if (refs.length > was) left--; }
  // 3. Skills that are due, most missed first.
  const open = SKILLS.filter(s => s.grade <= grade), dueSkills = due(progress, open.map(s => s.id), today).sort((a, b) => progress[b].missed / progress[b].seen - progress[a].missed / progress[a].seen);
  for (const id of dueSkills.slice(0, 3)) if (!count[id]) take(id, 1, progress[id].missed && !isStrong(progress[id]) ? 'weak' : 'due');
  // 4. One new skill, twice.
  const fresh = ofGrade(grade).find(s => !progress[s.id]?.seen); if (fresh) take(fresh.id, refs.length + 2 <= n ? 2 : 1, 'new');
  // 5. The rest of the grade, least practiced first.
  const rest = shuffle(ofGrade(grade), random).filter(s => progress[s.id]?.seen || !fresh).sort((a, b) => progress[a.id]?.last < progress[b.id]?.last ? -1 : 1), known = rest.length > 2 ? rest : [...rest, ...shuffle(ofGrade(grade), random).filter(s => !rest.includes(s) && s !== fresh)];
  for (let round = 0; refs.length < n && round < 6; round++) for (const s of known) take(s.id, 1, 'mix');
  // Open with something familiar and keep the new skill together.
  const order = shuffle(refs.map((_, i) => i), random), rank = i => why[i] === 'new' ? 1 : 0, usual = order.filter(i => !rank(i)), news = order.filter(rank), cut = Math.min(3, usual.length), final = [...usual.slice(0, cut), ...news, ...usual.slice(cut)];
  return { refs: final.map(i => refs[i]), why: final.map(i => why[i]) };
}

export const CHECKS = {
  1: ['add10', 'sub10', 'add20', 'sub20', 'three1', 'count1', 'compare1', 'words1', 'same1', 'balance1'],
  2: ['add2', 'sub2', 'place2', 'skip2', 'rows2', 'miss2', 'most2', 'words2', 'three2', 'twice2'],
  3: ['mul', 'factor', 'div', 'add3', 'sub3', 'round3', 'perim', 'area', 'machine', 'pattern3'],
  // The ten "before 5th grade" skills and the ten "end of 5th grade" skills of the old check-up.
  4: ['add3', 'mul', 'perim', 'eqfrac', 'round4', 'sub3', 'multiples', 'area', 'long', 'cmpfrac'],
  5: ['addfrac', 'muldec', 'order', 'volume', 'mulfrac', 'convert', 'coords', 'divdec', 'pow10', 'submixed'],
};
export const REPEAT_DAYS = 28;
export function checkup(grade, random = Math.random) { const out = [], seen = new Set(); for (const id of CHECKS[grade]) { const s = byId[id]; grow(out, seen, id, 1, random, s.facts ? { keys: shuffle(s.facts.filter(k => Math.min(...k.split('x').map(Number)) > (grade > 3 ? 5 : 2) || s.space !== 'mul'), random) } : {}); } return out; }

/** Saves one answer: the skill, the fact, and the exact question when it was missed. */
export function record(data, ref, text, today) {
  const q = make(ref), ok = isRight(q, text); review(data.progress, ref[0], ok, today); if (q.fact) review(data.progress, q.fact, ok, today);
  const i = data.misses.findIndex(m => m.s === ref[0] && m.k === ref[1]);
  if (ok) { if (i >= 0 && data.misses[i].due <= today) data.misses.splice(i, 1); }
  else { if (i >= 0) data.misses.splice(i, 1); data.misses.push({ s: ref[0], k: ref[1], due: addDays(today, 1) }); if (data.misses.length > 60) data.misses.shift(); }
  return ok;
}
export const LEVELS = { new: 'New', weak: 'Shaky', learning: 'Getting there', strong: 'Solid' };
export const status = (progress, id) => level(progress[id]);

/** Anything read from a file or an old save is rebuilt field by field. */
const whole = (v, min, max, or = min) => Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : or, day = v => isDay(v) ? v : '';
const isFact = id => { const [s, k] = id.split(':'); return ['add', 'sub', 'mul', 'div'].includes(s) && /^\d{1,2}[+x-]\d{1,2}$/.test(k ?? '') && !!byId[factRef(id)[0]] && factRefOk(id); };
const factRefOk = id => { try { return make(factRef(id)).fact === id; } catch { return false; } };
export function tidySession(s) {
  if (!s || typeof s !== 'object' || !Array.isArray(s.refs)) return null; const refs = s.refs.filter(isRef).slice(0, 40).map(r => [...r]); if (!refs.length || refs.length !== s.refs.length) return null;
  const ans = (Array.isArray(s.ans) ? s.ans : []).slice(0, refs.length).map(a => ({ r: String(a?.r ?? '').slice(0, 24), ok: a?.ok === true })), at = whole(s.at, 0, refs.length); if (ans.length < at) return null;
  return { id: String(s.id ?? '').slice(0, 24), title: String(s.title ?? 'Practice').slice(0, 80), mode: ['mix', 'set', 'check', 'first', 'shared'].includes(s.mode) ? s.mode : 'set', refs, why: (Array.isArray(s.why) ? s.why : []).slice(0, 40).map(w => ['back', 'due', 'weak', 'new', 'mix'].includes(w) ? w : ''), at, ans, draft: Array.isArray(s.draft) ? s.draft.slice(0, 3).map(x => String(x ?? '').slice(0, 12)) : [], ms: whole(s.ms, 0, 864e5), limit: whole(s.limit, 0, 60), grade: whole(s.grade, 0, 5), day: day(s.day), logged: s.logged === true, hash: String(s.hash ?? '').slice(0, 20000), from: s.from && typeof s.from === 'object' ? { by: String(s.from.by ?? '').slice(0, 24), score: Array.isArray(s.from.score) && s.from.score.length === 2 ? s.from.score.map(x => whole(x, 0, 40)) : null } : null };
}
export function tidy(d) {
  const o = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, l = v => Array.isArray(v) ? v : [], known = l => l.filter(id => typeof id === 'string' && Object.hasOwn(byId, id)), progress = {};
  for (const [id, c] of Object.entries(o(d.progress)).slice(0, 1500)) if ((Object.hasOwn(byId, id) || isFact(id)) && c && typeof c === 'object') progress[id] = { ...card(), box: whole(c.box, 0, 6), due: day(c.due), seen: whole(c.seen, 0, 1e6), right: whole(c.right, 0, 1e6), missed: whole(c.missed, 0, 1e6), last: day(c.last) };
  return {
    ...d, grade: whole(d.grade, 0, 5), start: known([d.start])[0] ?? '', moved: ['spell', 'clock'].includes(d.moved) ? d.moved : '', mixDay: day(d.mixDay), progress,
    misses: l(d.misses).filter(m => m && isRef([m.s, m.k]) && isDay(m.due)).slice(-60).map(m => ({ s: m.s, k: m.k, due: m.due })),
    log: l(d.log).filter(x => x && isDay(x.d)).slice(-300).map(x => ({ d: x.d, title: String(x.title ?? '').slice(0, 80), n: whole(x.n, 0, 40), right: whole(x.right, 0, 40), mode: String(x.mode ?? 'set').slice(0, 8) })),
    checks: l(d.checks).filter(x => x && isDay(x.d) && CHECKS[x.grade]).slice(-40).map(x => ({ d: x.d, grade: x.grade, res: l(x.res).filter(r => Array.isArray(r) && byId[r[0]]).slice(0, 10).map(r => [r[0], r[1] === true]) })),
    session: tidySession(d.session), guest: tidySession(d.guest),
    settings: { n: whole(o(d.settings).n, 5, 20, 10), limit: whole(o(d.settings).limit, 0, 30, 0) },
    lab: { op: '+-×÷'.includes(o(d.lab).op) && o(d.lab).op ? d.lab.op : '-', a: whole(o(d.lab).a, 0, 999999, 503), b: whole(o(d.lab).b, 0, 999999, 278), step: whole(o(d.lab).step, 0, 99), ask: o(d.lab).ask === true },
    map: { size: [10, 12, 15].includes(o(d.map).size) ? d.map.size : 10, hide: o(d.map).hide === true },
    maker: { skills: known(l(o(d.maker).skills)).slice(0, 12), tables: l(o(d.maker).tables).filter(t => Number.isInteger(t) && t >= 2 && t <= 15).slice(0, 14), n: whole(o(d.maker).n, 5, 30, 12), seed: /^[a-z0-9]{1,12}$/.test(o(d.maker).seed) ? d.maker.seed : 'dojo' },
    walk: { shape: ['rect', 'square', 'ell'].includes(o(d.walk).shape) ? d.walk.shape : 'rect', l: whole(o(d.walk).l, 2, 15, 8), w: whole(o(d.walk).w, 2, 15, 5) },
  };
}
