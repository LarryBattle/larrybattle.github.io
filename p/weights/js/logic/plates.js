import { floorTo, tidy } from './units.js';
const gcd = (a, b) => b ? gcd(b, a % b) : a;
/** Fewest plates for one side, for the heaviest load at or under the target. Assumes enough pairs of each. */
export function load(target, bar, plates) {
  const per = Math.round((target - bar) * 50), list = [...new Set(plates.map(p => Math.round(p * 100)))].filter(p => p > 0).sort((a, b) => b - a);
  if (per <= 0 || !list.length) return { side: [], total: bar, exact: Math.abs(target - bar) < 0.005, under: target < bar };
  const g = list.reduce(gcd), size = Math.floor(per / g), count = new Array(size + 1).fill(Infinity), used = []; count[0] = 0;
  for (let i = 1; i <= size; i++) for (const p of list) { const from = i - p / g; if (from >= 0 && count[from] + 1 < count[i]) { count[i] = count[from] + 1; used[i] = p; } }
  let i = size; while (count[i] === Infinity) i--; const reached = i * g, side = [];
  while (i > 0) { side.push(used[i] / 100); i -= used[i] / g; }
  return { side: side.sort((a, b) => b - a), total: tidy(bar + reached / 50), exact: reached === per, under: false };
}
/** Bar for 10, then about 50% for 5, 70% for 3, 85% for 2. Steps that add nothing are left out. */
export function warmups(target, bar, plates) {
  if (!(target > bar)) return []; const out = [{ w: bar, r: 10, side: [] }];
  for (const [part, r] of [[.5, 5], [.7, 3], [.85, 2]]) { const l = load(target * part, bar, plates); if (l.total > out.at(-1).w && l.total < target) out.push({ w: l.total, r, side: l.side }); }
  return out;
}
export { floorTo };
