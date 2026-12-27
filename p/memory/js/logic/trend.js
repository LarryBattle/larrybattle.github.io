// Comparisons with the person's own earlier games. Nothing here compares people or estimates ability.
import { addDays, startOfWeek, day as toDate, fmt } from '../../../shared/dates.js';
import { SETS, SIZES } from './board.js';
export const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
/** Only first tries at a board, alone, and finished, say anything about a trend. */
export const counts = r => r.t === 'd' || !r.again && r.players !== 2 && r.found === r.pairs && r.pairs > 0;
export const groupOf = r => r.t === 'd' ? `digits-${r.dir}-${r.how}` : r.kind === 'old' ? `old-${r.pairs}` : `${r.set}-${r.pairs}`;
export function groupName(key) {
  const [a, b, c] = key.split('-');
  return a === 'digits' ? `Digits ${b === 'back' ? 'backward' : 'forward'}, ${c === 'hear' ? 'by ear' : 'by sight'}` : a === 'old' ? `Earlier version, ${b} pairs` : `${SETS[a]?.name ?? 'Pairs'}, ${b} pairs`;
}
export const groups = results => { const n = {}; for (const r of results) if (counts(r)) { const k = groupOf(r); n[k] = (n[k] ?? 0) + 1; } return Object.entries(n).sort((a, b) => a[0].startsWith('old') - b[0].startsWith('old') || b[1] - a[1]).map(([key, count]) => ({ key, count, name: groupName(key) })); };
export const MEASURES = {
  turns: { name: 'Turns', unit: 'turns', get: r => r.turns, less: true, show: n => n.toFixed(1) },
  time: { name: 'Time', unit: '', get: r => r.ms / 1000, less: true, show: n => clock(n * 1000) },
  span: { name: 'Longest list', unit: 'digits', get: r => r.span, less: false, show: n => n.toFixed(1) },
};
export const measuresFor = key => key.startsWith('digits') ? ['span'] : key.startsWith('old') ? ['time'] : ['turns', 'time'];
/** Averages for the last `weeks` weeks, Monday first. Weeks with no games are left out, not scored as zero. */
export function weekly(results, key, measure, today, weeks = 10) {
  const get = MEASURES[measure].get, start = startOfWeek(today, 1), out = [];
  for (let i = weeks - 1; i >= 0; i--) { const from = addDays(start, -7 * i), to = addDays(from, 6), v = results.filter(r => counts(r) && groupOf(r) === key && r.day >= from && r.day <= to).map(get); if (v.length) out.push({ from, slot: weeks - 1 - i, n: v.length, value: mean(v), now: i === 0 }); }
  return out;
}
/** One plain sentence comparing this week with the four before it. */
export function sentence(points, measure, today) {
  const m = MEASURES[measure], now = points.find(p => p.now), since = addDays(startOfWeek(today, 1), -28), was = points.filter(p => !p.now && p.from >= since), unit = m.unit && ' ' + m.unit;
  if (!now) return 'Nothing in this group yet this week.'; if (!was.length) return `This week you average ${m.show(now.value)}${unit}. After a second week there will be something to compare.`;
  const n = was.reduce((s, p) => s + p.n, 0), old = was.reduce((s, p) => s + p.value * p.n, 0) / n;
  return `This week you average ${m.show(now.value)}${unit}. Over the four weeks before, it was ${m.show(old)}.`;
}
/** Best and usual for one kind of game, from earlier results only. */
export function usual(results, r) {
  const past = results.filter(x => x.id !== r.id && counts(x) && groupOf(x) === groupOf(r)).slice(-10); if (!past.length || !counts(r)) return null;
  const get = r.t === 'd' ? x => x.span : x => x.turns, sorted = past.map(get).sort((a, b) => a - b), all = results.filter(x => x.id !== r.id && counts(x) && groupOf(x) === groupOf(r)).map(get);
  return { typical: sorted.length % 2 ? sorted[sorted.length >> 1] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2, best: r.t === 'd' ? get(r) > Math.max(...all) : get(r) < Math.min(...all), n: past.length };
}
export function bests(results) { const out = {}; for (const r of results) { if (!counts(r)) continue; const k = groupOf(r), b = out[k] ??= { key: k, name: groupName(k), n: 0 }; b.n++; if (r.t === 'd') b.span = Math.max(b.span ?? 0, r.span); else { if (r.kind !== 'old') b.turns = Math.min(b.turns ?? Infinity, r.turns); b.ms = Math.min(b.ms ?? Infinity, r.ms); } } return Object.values(out).sort((a, b) => b.n - a.n); }
/** Picks the next board size from the last two finished boards of the same kind. */
export function suggest(results, set) {
  const mine = results.filter(r => r.t === 'b' && r.kind !== 'old' && r.set === set && counts(r)).reverse(); if (!mine.length) return { pairs: set === 'spirits' ? 6 : 4, why: 'a gentle first size' };
  const size = SIZES.findLast(s => s <= mine[0].pairs) ?? 4, at = SIZES.indexOf(size), two = mine.slice(0, 2).filter(r => r.pairs === mine[0].pairs), rate = mean(two.map(r => r.turns / r.pairs)), much = two.length > 1 ? 'your last two boards' : 'your last board';
  if (rate <= 1.9 && at < SIZES.length - 1) return { pairs: SIZES[at + 1], why: `one step up, because ${much} took few turns` };
  if (rate >= 2.7 && at > 0) return { pairs: SIZES[at - 1], why: `one step smaller, because ${much} took a lot of turns` };
  return { pairs: size, why: `the same size as ${much}` };
}
export const clock = ms => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const when = (d, long) => fmt(d, long ? { weekday: 'long', month: 'long', day: 'numeric' } : { month: 'short', day: 'numeric', ...(toDate(d).getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) });
