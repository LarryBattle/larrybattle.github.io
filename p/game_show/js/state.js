// Saved data, the address bar, and the actions that several views share.
import { ref } from '../../shared/vue.js';
import { createStore } from '../../shared/store.js';
import { today } from '../../shared/dates.js';
import { LEVELS, TOPICS, pool } from './logic/bank.js';
import { ready } from './logic/packs.js';
import { cleanData } from './logic/share.js';
import * as G from './logic/game.js';
export const store = createStore({ key: 'lb.game_show', app: 'game_show', check: cleanData, defaults: {
  prefs: { level: 'family', topics: [], len: 10, sound: true }, hostPrefs: { src: 'family', len: 10, penalty: 5 },
  teams: [{ name: 'Team Comet', key: 'Q' }, { name: 'Team Thunder', key: 'P' }],
  packs: [], results: [], solo: null, host: null, seen: {}, seenN: 0, paste: '', editing: '', name: '',
} });
export const D = store.data;
const VIEWS = ['home', 'play', 'host', 'packs', 'edit', 'results', 'screen'];
export const view = ref('home'), shared = ref(null), linkError = ref('');
export const go = name => { if (location.hash === '#' + name) view.value = name; else location.hash = name; };
/** The view named in the address, or null for ordinary page anchors. */
export const viewFrom = hash => hash.length < 2 ? 'home' : VIEWS.includes(hash.slice(1)) ? hash.slice(1) : null;
export const markSeen = id => { D.seen[id] = ++D.seenN; };
export const levelTitle = (level, topics) => `${LEVELS[level].name}: ${topics.length ? topics.map(t => TOPICS[t]).join(', ') : 'all topics'}`;
const src = o => ({ type: 'level', level: 'family', topics: [], pack: '', len: 10, ...o });
export const findPack = id => D.packs.find(p => p.id === id);
/** Questions for a solo or hosted game, new ones first. Built-in questions get harder; packs keep their own order. */
function pick(source) {
  const list = source.type === 'pack' ? ready(findPack(source.pack) ?? { qs: [] }) : pool(source.level, source.topics), got = G.choose(list, D.seen, source.len);
  return source.type === 'pack' ? got.sort((a, b) => list.indexOf(a) - list.indexOf(b)) : got.sort((a, b) => a.d - b.d);
}
export function playLevel(level = D.prefs.level, topics = [...D.prefs.topics], len = D.prefs.len) { const source = src({ level, topics, len }); D.solo = G.newGame({ title: levelTitle(level, topics), source, questions: pick(source) }); go('play'); }
export function playPack(id, len = D.prefs.len) { const p = findPack(id), source = src({ type: 'pack', pack: id, len }), questions = pick(source); if (!questions.length) return false; D.solo = G.newGame({ title: p.title || 'My pack', source, questions }); go('play'); return true; }
export function playChallenge(c) { D.solo = G.newGame({ title: c.title, source: src({ type: 'challenge', len: c.qs.length }), questions: c.qs, by: c.by }); go('play'); }
export function again(g) {
  if (g.source.type === 'level') return playLevel(g.source.level, [...g.source.topics], g.source.len);
  if (g.source.type === 'pack' && playPack(g.source.pack, g.source.len)) return;
  sameAgain(g);
}
/** The same questions with the answers mixed again. */
export function sameAgain(g) { D.solo = G.newGame({ title: g.title, source: { ...g.source }, by: g.by, questions: g.qs.map(q => ({ id: q.id, d: q.d, q: q.q, o: [q.o[q.a], ...q.o.filter((_, i) => i !== q.a)], w: q.w, h: q.h })) }); go('play'); }
export function spare(g) {
  if (g.source.type === 'challenge') return null; const used = new Set(g.qs.map(q => q.id)), s = g.source, now = g.qs[g.i].d;
  const free = list => list.filter(q => !used.has(q.id)), list = s.type === 'pack' ? free(ready(findPack(s.pack) ?? { qs: [] })) : free(pool(s.level, s.topics));
  const all = list.length || s.type === 'pack' ? list : free(pool(s.level));
  return G.choose(all, D.seen, all.length).sort((a, b) => Math.abs((a.d || 1) - now) - Math.abs((b.d || 1) - now))[0] ?? null;
}
const lesson = q => ({ q: q.q, a: q.o[q.a], w: q.w, yours: q.pick >= 0 ? q.o[q.pick] : '' });
const record = r => { D.results.unshift({ id: G.newId(), day: today(), right: 0, coins: 0, prize: '', teams: [], ...r }); D.results.length = Math.min(D.results.length, 40); };
export const soloLessons = g => G.missed(g).map(lesson), hostLessons = h => G.hostMissed(h).map(q => ({ ...lesson(q), yours: '' }));
export function finishSolo(g) { g.done = true; if (g.saved) return; g.saved = true; const n = g.qs.filter(q => q.pick >= 0).length; if (n) record({ kind: 'solo', title: g.title, n, right: G.right(g), coins: G.coins(g), prize: G.prize(g), missed: soloLessons(g) }); }
export function finishHost(h) { h.done = true; h.buzz = -1; if (h.saved) return; h.saved = true; record({ kind: 'host', title: h.title, n: h.qs.length, teams: h.teams.map((t, i) => ({ name: t.name, score: G.score(h, i) })), missed: hostLessons(h) }); }
export function startHost() {
  const p = D.hostPrefs, isLevel = p.src in LEVELS, source = src(isLevel ? { level: p.src, len: p.len } : { type: 'pack', pack: p.src, len: p.len }), questions = pick(source); if (!questions.length) return false;
  D.host = G.newHost({ title: isLevel ? levelTitle(p.src, []) : findPack(p.src).title || 'My pack', source, questions, teams: D.teams, penalty: p.penalty }); markSeen(questions[0].id); return true;
}
