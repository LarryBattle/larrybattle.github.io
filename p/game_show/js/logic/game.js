// Rules for a solo game and for a hosted game. No screen code in here.
import { shuffle, seeded } from '../../../shared/srs.js';
export const WRONG = 5;
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const value = q => (q.d || 1) * 10;
/** Mixes the four answers and records which one is right. */
export function present(q, random = Math.random) { const o = shuffle(q.o, random); return { id: q.id, d: q.d || 1, q: q.q, o, a: o.indexOf(q.o[0]), w: q.w || '', h: q.h || '' }; }
/** Picks n questions: ones never seen first, then the ones seen longest ago. */
export function choose(list, seen, n, random = Math.random) { return shuffle(list, random).sort((a, b) => (seen[a.id] || 0) - (seen[b.id] || 0)).slice(0, n); }
export function newGame({ title, source, questions, by = null, keep = false }) {
  return { id: newId(), title, source, by, qs: questions.map(q => keep ? { ...q, cut: [], hint: false, pick: -1 } : { ...present(q), cut: [], hint: false, pick: -1 }), i: 0, helps: { cut: false, hint: false, swap: false }, done: false, saved: false };
}
export const right = g => g.qs.filter(q => q.pick === q.a).length;
/** Wrong answers cost coins, but the total never drops below zero. */
export const coins = g => g.qs.reduce((n, q) => q.pick < 0 ? n : q.pick === q.a ? n + value(q) : Math.max(0, n - WRONG), 0);
export const missed = g => g.qs.filter(q => q.pick >= 0 && q.pick !== q.a);
export function cutTwo(g, random = Math.random) { const q = g.qs[g.i]; if (g.helps.cut || q.pick >= 0) return; q.cut = shuffle([0, 1, 2, 3].filter(i => i !== q.a), random).slice(0, 2); g.helps.cut = true; }
const PRIZES = [
  ['A sock with no partner', 'One warm handshake', 'A very small round of applause', 'The lid of a lost lunchbox', 'A stick that looks a bit like a bigger stick'],
  ['A slightly bent spoon', 'Half a packet of confetti, used', 'A button from my second-best cape', 'An umbrella that works indoors', 'A pebble with a kind face'],
  ['A lifetime supply of one biscuit', 'A tiny trophy for a tiny shelf', 'The good chair, for one evening', 'A rubber duck with a serious job', 'A map to the nearest door'],
  ['A golden stapler, not gold', 'Permission to say "indeed" twice a day', 'A pineapple in a bow tie', 'A cushion once sat on by a champion', 'My autograph, spelled almost right'],
  ['The Grand Teapot of Knowing Things', 'A cape for your cat', 'A statue of you, made of toast', 'The Extremely Medium Cup', 'A parade as long as your hallway'],
];
export const ALL_PRIZES = PRIZES.flat();
export function prize(g) { const n = g.qs.length ? right(g) / g.qs.length : 0, tier = n >= .9 ? 4 : n >= .7 ? 3 : n >= .5 ? 2 : n >= .3 ? 1 : 0; return PRIZES[tier][Math.floor(seeded(g.id)() * 5)]; }

// Hosted game. The score is always the sum of the events, so removing an event undoes it completely.
export const MARKS = ['star', 'bolt', 'moon', 'ring', 'flag', 'drop'];
export const KEYS = ['Q', 'P', 'Z', 'M', 'T', 'V'];
export function newHost({ title, source, questions, teams, penalty }) {
  return { id: newId(), title, source, penalty, teams: teams.map(t => ({ name: t.name.trim(), key: t.key })), qs: questions.map(q => present(q)), i: 0, buzz: -1, shown: [], ev: [], done: false, saved: false };
}
export const score = (h, t) => h.ev.reduce((n, e) => e.team === t ? n + e.delta : n, 0);
export const locked = (h, t) => h.ev.some(e => e.q === h.i && e.team === t && e.kind === 'wrong');
export const solved = h => h.ev.find(e => e.q === h.i && e.kind === 'right');
export const isShown = h => h.shown.includes(h.i) || !!solved(h);
export function buzz(h, t) { if (h.done || h.buzz >= 0 || isShown(h) || locked(h, t) || !h.teams[t]) return false; h.buzz = t; return true; }
/** Marks the buzzing team right or wrong. pick is the answer they chose, or -1 when it was only spoken. */
export function judge(h, ok, pick = -1) {
  if (h.buzz < 0 || h.done || solved(h)) return null;
  const e = { id: newId(), q: h.i, team: h.buzz, kind: ok ? 'right' : 'wrong', delta: ok ? value(h.qs[h.i]) : -h.penalty, pick };
  h.ev.push(e); h.buzz = -1; if (ok && !h.shown.includes(h.i)) h.shown.push(h.i); return e;
}
export function adjust(h, t, delta) { h.ev.push({ id: newId(), q: h.i, team: t, kind: 'adjust', delta, pick: -1 }); }
/** Takes back one score change. If it was for this question, that team is up again. */
export function undo(h, id) { const n = h.ev.findIndex(e => e.id === id); if (n < 0) return null; const [e] = h.ev.splice(n, 1); if (e.q === h.i && e.kind !== 'adjust' && !h.done && !solved(h)) h.buzz = e.team; return e; }
export function show(h) { if (!h.shown.includes(h.i)) h.shown.push(h.i); }
export function next(h) { h.buzz = -1; if (h.i < h.qs.length - 1) h.i++; else h.done = true; }
/** What the audience may see. The right answer and explanation are left out until they are shown. */
export function publicView(h) {
  const q = h.qs[h.i], on = isShown(h);
  return { title: h.title, i: h.i, n: h.qs.length, q: q.q, o: [...q.o], value: value(q), a: on ? q.a : -1, w: on ? q.w : '', wrong: h.ev.filter(e => e.q === h.i && e.kind === 'wrong' && e.pick >= 0).map(e => e.pick), done: h.done,
    teams: h.teams.map((t, i) => ({ name: t.name, key: t.key, score: score(h, i), buzz: h.buzz === i, out: locked(h, i), won: solved(h)?.team === i })) };
}
export function winners(teams) { const top = Math.max(...teams.map(t => t.score)); return teams.filter(t => t.score === top); }
/** Questions no team got right, for the review at the end. */
export const hostMissed = h => h.qs.filter((_, i) => !h.ev.some(e => e.q === i && e.kind === 'right'));
