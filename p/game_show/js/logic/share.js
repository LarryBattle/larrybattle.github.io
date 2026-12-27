// What goes into links, and how anything coming in from a link or a backup is checked.
import { clean } from '../../../shared/share.js';
import { isDay, today } from '../../../shared/dates.js';
import { byId, LEVELS, TOPICS } from './bank.js';
import { problems, MAX, same } from './packs.js';
import { newId, KEYS, ALL_PRIZES } from './game.js';
const line = (v, max) => clean.str(v, max).replace(/\s+/g, ' ').trim();
const row = q => [q.q, ...q.o, q.w || '', q.h || ''];
const unrow = r => { if (!Array.isArray(r)) return null; const q = { id: newId(), q: line(r[0], MAX.q), o: [1, 2, 3, 4].map(i => line(r[i], MAX.o)), w: line(r[5], MAX.w), h: line(r[6], MAX.h) }; return problems(q).length ? null : q; };
export const packPayload = pack => ({ t: pack.title, q: pack.qs.filter(q => !problems(q).length).map(row) });
/** Built-in questions travel as ids. Others travel in full, right answer first. */
export const challengePayload = (title, qs, by) => ({ t: title, q: qs.map(q => byId.has(q.id) ? q.id : row({ ...q, o: [q.o[q.a], ...q.o.filter((_, i) => i !== q.a)] })), ...(by ? { by } : {}) });
export function readPack(p) {
  const qs = clean.list(p?.q, MAX.pack, unrow); if (!qs.length) return null;
  return { title: line(p.t, MAX.title) || 'Shared pack', qs };
}
export function readChallenge(p) {
  const seen = new Set(), qs = clean.list(p?.q, 20, r => { const q = typeof r === 'string' ? byId.get(r) : unrow(r); const k = q && same(q.q); if (!q || seen.has(k)) return null; seen.add(k); return q; }); if (!qs.length) return null;
  const b = p.by, by = b && typeof b === 'object' ? { name: line(b.name, 24) || 'A friend', right: clean.int(b.right, 0, qs.length), coins: clean.int(b.coins, 0, 9999) } : null;
  return { title: line(p.t, MAX.title) || 'Quiz challenge', qs, by };
}
// ---- backups ----
const obj = v => v && typeof v === 'object' && !Array.isArray(v);
const id = v => /^[\w-]{1,40}$/.test(v) ? v : newId();
const cleanQ = q => obj(q) ? { id: id(q.id), q: clean.str(q.q, 1000), o: [0, 1, 2, 3].map(i => clean.str(q.o?.[i], 500)), w: clean.str(q.w, 1000), h: clean.str(q.h, 500) } : null;
const played = q => { const c = cleanQ(q); return c && !problems(c).length && Number.isInteger(q.a) && q.a >= 0 && q.a < 4 ? { ...c, a: q.a, d: clean.int(q.d, 1, 3), pick: clean.int(q.pick, -1, 3, -1), hint: q.hint === true, cut: clean.list(q.cut, 2, n => Number.isInteger(n) && n >= 0 && n < 4 && n !== q.a ? n : null) } : null; };
const source = s => ({ type: clean.one(s?.type, ['level', 'pack', 'challenge']), level: clean.one(s?.level, Object.keys(LEVELS), 'family'), topics: clean.list(s?.topics, 8, t => t in TOPICS ? t : null), pack: clean.str(s?.pack, 40), len: clean.int(s?.len, 1, 200, 10) });
const teams = v => clean.list(v, 6, t => obj(t) ? { name: clean.str(t.name, 24), key: /^[A-Z]$/.test(t.key) ? t.key : '' } : null);
function solo(g) {
  if (!obj(g)) return null; const qs = clean.list(g.qs, 200, played); if (!qs.length || qs.length !== g.qs.length) return null;
  return { id: id(g.id), title: line(g.title, 80), source: source(g.source), by: obj(g.by) ? { name: line(g.by.name, 24), right: clean.int(g.by.right, 0, 200), coins: clean.int(g.by.coins, 0, 9999) } : null, qs, i: clean.int(g.i, 0, qs.length - 1), helps: { cut: g.helps?.cut === true, hint: g.helps?.hint === true, swap: g.helps?.swap === true }, done: g.done === true, saved: g.saved === true };
}
function host(h) {
  if (!obj(h)) return null; const qs = clean.list(h.qs, 200, played), t = teams(h.teams); if (!qs.length || qs.length !== h.qs.length || t.length < 2) return null;
  return { id: id(h.id), title: line(h.title, 80), source: source(h.source), penalty: clean.int(h.penalty, 0, 100, 5), teams: t, qs, i: clean.int(h.i, 0, qs.length - 1), buzz: clean.int(h.buzz, -1, t.length - 1, -1), shown: clean.list(h.shown, 200, n => Number.isInteger(n) ? n : null), done: h.done === true, saved: h.saved === true,
    ev: clean.list(h.ev, 2000, e => obj(e) && Number.isInteger(e.team) && e.team >= 0 && e.team < t.length && Number.isInteger(e.q) ? { id: id(e.id), q: e.q, team: e.team, kind: clean.one(e.kind, ['adjust', 'right', 'wrong']), delta: clean.int(e.delta, -1000, 1000, 0), pick: clean.int(e.pick, -1, 3, -1) } : null) };
}
export function cleanData(d) {
  if (!obj(d)) throw Error('That backup has nothing in it.');
  const t = teams(d.teams), seen = {}; if (obj(d.seen)) for (const [k, v] of Object.entries(d.seen).slice(0, 5000)) if (/^[\w-]{1,40}$/.test(k) && k !== '__proto__' && Number.isFinite(v)) seen[k] = v;
  return {
    prefs: { level: clean.one(d.prefs?.level, Object.keys(LEVELS), 'family'), topics: clean.list(d.prefs?.topics, 8, x => x in TOPICS ? x : null), len: clean.one(d.prefs?.len, [5, 10, 20], 10), sound: d.prefs?.sound !== false },
    hostPrefs: { src: clean.str(d.hostPrefs?.src, 60) || 'family', len: clean.one(d.hostPrefs?.len, [5, 10, 15, 20, 200], 10), penalty: clean.one(d.hostPrefs?.penalty, [0, 5, 10], 5) },
    teams: t.length >= 2 ? t : [{ name: 'Team Comet', key: KEYS[0] }, { name: 'Team Thunder', key: KEYS[1] }],
    packs: clean.list(d.packs, 200, p => obj(p) ? { id: id(p.id), title: clean.str(p.title, MAX.title), made: isDay(p.made) ? p.made : today(), qs: clean.list(p.qs, MAX.pack, cleanQ) } : null),
    results: clean.list(d.results, 40, r => obj(r) ? { id: id(r.id), day: isDay(r.day) ? r.day : today(), kind: clean.one(r.kind, ['solo', 'host']), title: line(r.title, 80), n: clean.int(r.n, 0, 200), right: clean.int(r.right, 0, 200), coins: clean.int(r.coins, 0, 9999), prize: ALL_PRIZES.includes(r.prize) ? r.prize : '', teams: clean.list(r.teams, 6, x => obj(x) ? { name: line(x.name, 24), score: clean.int(x.score, -99999, 99999, 0) } : null), missed: clean.list(r.missed, 200, m => obj(m) ? { q: line(m.q, MAX.q), a: line(m.a, MAX.o), w: line(m.w, MAX.w), yours: line(m.yours, MAX.o) } : null) } : null),
    solo: solo(d.solo), host: host(d.host), seen, seenN: clean.int(d.seenN, 0, 1e9), paste: clean.str(d.paste, 100000), editing: clean.str(d.editing, 40), name: clean.str(d.name, 24),
  };
}
