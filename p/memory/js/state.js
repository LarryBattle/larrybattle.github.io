import { ref } from '../../shared/vue.js';
import { createStore } from '../../shared/store.js';
import { clean } from '../../shared/share.js';
import { today, iso, isDay } from '../../shared/dates.js';
import { SETS, SIZES, LIMITS, cleanGame, cleanPairs, newGame, newSeed, dailySpec, settle } from './logic/board.js';
import { cleanRound } from './logic/digits.js';
import { suggest } from './logic/trend.js';

const MAX = 1500;
const defaults = {
  results: [], going: { daily: null, free: null, link: null }, round: null, sets: [], draft: null,
  prefs: { set: 'spirits', setId: '', size: 'auto', limit: 0, players: 1, names: ['', ''], stay: 1300, captions: true, dir: 'back', how: 'see' },
};
const id = () => Date.now().toString(36) + newSeed().slice(0, 4);
function cleanResult(r) {
  if (!r || typeof r !== 'object' || !isDay(r.day)) return null; const base = { id: clean.str(r.id, 40) || id(), t: r.t, day: r.day };
  if (r.t === 'd') return { ...base, kind: clean.one(r.kind, ['free', 'daily']), dir: clean.one(r.dir, ['back', 'forward']), how: clean.one(r.how, ['see', 'hear']), span: clean.int(r.span, 0, 14), tries: clean.int(r.tries, 0, 40) };
  if (r.t !== 'b') return null; const pairs = clean.int(r.pairs, 1, 40), out = { ...base, kind: clean.one(r.kind, ['free', 'daily', 'past', 'link', 'old']), set: Object.hasOwn(SETS, r.set) ? r.set : 'spirits', pairs, found: clean.int(r.found, 0, pairs), turns: clean.int(r.turns, 0, 2000), ms: clean.int(r.ms, 0, 864e5), log: String(r.log ?? '').replace(/[^01]/g, '').slice(0, 2000), limit: clean.int(r.limit, 0, 3600), players: r.players === 2 ? 2 : 1, score: [0, 1].map(i => clean.int(r.score?.[i], 0, 18)) };
  if (r.again === true) out.again = true; if (typeof r.title === 'string') out.title = clean.str(r.title, 40); if (out.kind === 'old') out.points = clean.int(r.points, 0, 1e6); return out;
}
const cleanSet = s => { const pairs = cleanPairs(s?.pairs), name = clean.str(s?.name, 40).trim(); return pairs && name ? { id: clean.str(s.id, 40) || id(), name, pairs } : null; };
function check(d) {
  const p = d.prefs ?? {}, out = { ...structuredClone(defaults), results: clean.list(d.results, MAX, cleanResult), sets: clean.list(d.sets, 100, cleanSet), round: cleanRound(d.round) };
  for (const k in out.going) { const g = d.going?.[k] && cleanGame(d.going[k]); out.going[k] = g && (k !== 'daily' || g.spec.kind === 'daily') ? g : null; }
  if (d.draft && typeof d.draft === 'object') out.draft = { id: clean.str(d.draft.id, 40), name: clean.str(d.draft.name, 40), text: clean.str(d.draft.text, 4000) };
  out.prefs = { set: Object.hasOwn(SETS, p.set) ? p.set : 'spirits', setId: clean.str(p.setId, 40), size: clean.one(p.size, ['auto', ...SIZES]), limit: clean.one(p.limit, LIMITS), players: p.players === 2 ? 2 : 1, names: [0, 1].map(i => clean.str(p.names?.[i], 16)), stay: clean.one(p.stay, [1300, 2500, 0]), captions: p.captions !== false, dir: clean.one(p.dir, ['back', 'forward']), how: clean.one(p.how, ['see', 'hear']) };
  return out;
}
const near = (list, n) => list.reduce((a, b) => Math.abs(b - n) < Math.abs(a - n) ? b : a);
/** Scores and settings from the first version. Its keys are read, never changed. */
function legacy() {
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, scores = get('memoryGameScores'), set = get('memoryGameSettings'); if (!Array.isArray(scores) && !set) return null;
  const theme = { animals: 'Animals', emojis: 'Faces', jobs: 'Professions', food: 'Food' }, out = {};
  out.results = clean.list(scores, 200, (s, i) => { const at = new Date(s?.date); return isNaN(at) ? null : cleanResult({ id: 'old-' + clean.str(String(s.id ?? i), 30), t: 'b', kind: 'old', set: 'spirits', day: iso(at), pairs: s.totalPairs, found: s.matchedPairs, turns: 0, ms: s.completionTime, limit: s.timerSetting, points: s.score, title: Object.hasOwn(theme, s.theme) ? theme[s.theme] : 'Pairs' }); }).sort((a, b) => a.day < b.day ? -1 : a.day > b.day ? 1 : 0);
  if (set && typeof set === 'object') out.prefs = { ...(Number.isFinite(set.pairs) && { size: near(SIZES, set.pairs) }), ...(Number.isFinite(set.timer) && { limit: set.timer > 0 ? near(LIMITS.slice(1), set.timer) : 0 }) };
  return out;
}
export const store = createStore({ key: 'lb.memory', app: 'memory', defaults, legacy, check });
export const data = store.data;
for (const g of Object.values(data.going)) if (g) settle(g);

/** The calendar day on this device, kept current while the page stays open. */
export const now = ref(today());
const look = () => { if (!document.hidden && now.value !== today()) now.value = today(); };
setInterval(look, 5000); document.addEventListener('visibilitychange', look); addEventListener('focus', look);

const HOURS = 3 * 36e5;
export const touched = g => !!g && (g.log !== '' || g.up.length > 0);
export const dailyResult = (day, t = 'b') => data.results.find(r => r.t === t && r.kind === 'daily' && r.day === day);
/**
 * Midnight rule: a daily board belongs to the day it was started. It is never taken away mid-game, and a refresh keeps it
 * for three hours after the last move. After that, today's board opens. Older boards stay playable from the calendar.
 */
export function openDaily(force = false) {
  const g = data.going.daily, t = today(); if (g?.spec.day === t) return g;
  if (!force && touched(g) && !g.over && Date.now() - g.at < HOURS) return g;
  const spec = dailySpec(t); if (dailyResult(t)) spec.again = true; return data.going.daily = newGame(spec);
}
const undoable = slot => { const old = data.going[slot]; return touched(old) && !old.over ? () => { data.going[slot] = old; } : null; };
/** Start in a slot. Returns a way back when an unfinished board was replaced. */
export function begin(slot, spec, vs = null) { const back = undoable(slot); data.going[slot] = { ...newGame(JSON.parse(JSON.stringify(spec))), vs }; return back; }
export const chosenSet = () => data.sets.find(s => s.id === data.prefs.setId);
/** The one place that turns the chosen settings into rules, whichever button starts the game. */
export function rules() {
  const p = data.prefs, mine = p.set === 'custom' ? chosenSet() : null, set = p.set === 'custom' && !mine ? 'spirits' : p.set, spec = { seed: newSeed(), set, pairs: p.size === 'auto' ? suggest(data.results, set).pairs : p.size, limit: p.limit, players: p.players, kind: 'free' };
  return mine ? { ...spec, custom: mine.pairs.map(x => [...x]), title: mine.name, pairs: mine.pairs.length } : spec;
}
export function keep(result) { const r = { id: id(), ...result }; data.results.push(r); if (data.results.length > MAX) data.results.splice(0, data.results.length - MAX); return r; }
export const drop = rid => { const i = data.results.findIndex(r => r.id === rid); if (i < 0) return null; const [r] = data.results.splice(i, 1); return () => data.results.splice(Math.min(i, data.results.length), 0, r); };
export const makeId = id;
