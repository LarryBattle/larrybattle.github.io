import { seeded } from '../../../shared/srs.js';
import { clean } from '../../../shared/share.js';
import { isDay } from '../../../shared/dates.js';
export const LONGEST = 14;
export const startAt = dir => dir === 'back' ? 2 : 3;
/** Digits with no repeat among the last three and no counting runs such as 4 5 6, which are too easy to group. */
export function digits(seed, length) {
  const random = seeded(seed), out = [];
  while (out.length < length) { const d = Math.floor(random() * 10), n = out.length; if (out.slice(-3).includes(d)) continue; if (n > 1 && d - out[n - 1] === out[n - 1] - out[n - 2] && Math.abs(d - out[n - 1]) === 1) continue; out.push(d); }
  return out;
}
/** kind 'daily' uses the date, so everyone gets the same digits. */
export const newRound = ({ kind, day, dir, how, seed }) => ({ kind, day, dir, how, seed, len: startAt(dir), miss: 0, span: 0, shown: 0, log: [], over: false });
/** Each showing uses new digits, including after a refresh, so a list is never seen twice. */
export const nextDigits = r => digits(`${r.kind === 'daily' ? 'digits-' + r.day : r.seed}|${r.dir}|${r.len}|${r.shown++}`, r.len);
export const expected = (r, list) => (r.dir === 'back' ? [...list].reverse() : list).join('');
/** One longer after a right answer. Two misses at one length end the round. */
export function mark(r, right) {
  r.log.push([r.len, right ? 1 : 0]);
  if (right) { r.span = r.len; r.miss = 0; if (r.len >= LONGEST) r.over = true; else r.len++; } else if (++r.miss === 2) r.over = true;
  return r;
}
export function cleanRound(r) {
  if (!r || typeof r !== 'object' || !isDay(r.day)) return null; const dir = clean.one(r.dir, ['back', 'forward']), out = newRound({ kind: clean.one(r.kind, ['free', 'daily']), day: r.day, dir, how: clean.one(r.how, ['see', 'hear']), seed: clean.str(r.seed, 40) });
  for (const x of clean.list(r.log, 40, x => Array.isArray(x) ? x[1] === 1 : null)) if (!out.over) mark(out, x);
  out.shown = clean.int(r.shown, 0, 1000); return out.over ? null : out;
}
