// Exact fraction arithmetic. Every value is { n, d } with whole numbers, never a decimal.
export const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a || 1; };
export const lcm = (a, b) => a / gcd(a, b) * b;
export const F = (n, d = 1) => ({ n, d });
export const low = ({ n, d }) => { const g = gcd(n, d); return { n: n / g, d: d / g }; };
export const cmp = (a, b) => Math.sign(a.n * b.d - b.n * a.d);
export const eq = (a, b) => cmp(a, b) === 0;
export const same = (a, b) => a.n === b.n && a.d === b.d;
export const add = (a, b) => { const d = lcm(a.d, b.d); return { n: a.n * (d / a.d) + b.n * (d / b.d), d }; };
export const sub = (a, b) => { const d = lcm(a.d, b.d); return { n: a.n * (d / a.d) - b.n * (d / b.d), d }; };
export const mul = (a, b) => low({ n: a.n * b.n, d: a.d * b.d });
export const recut = (a, k) => ({ n: a.n * k, d: a.d * k });

/** '7/3' */
export const top = ({ n, d }) => d === 1 ? String(n) : `${n}/${d}`;
/** '2 1/3', '2' or '1/3'. Keeps the size of the pieces. */
export const mixed = ({ n, d }) => { const w = Math.floor(n / d), r = n % d; return !r ? String(w) : w ? `${w} ${r}/${d}` : `${r}/${d}`; };

const ONE = { 2: 'half', 3: 'third', 4: 'fourth', 5: 'fifth', 6: 'sixth', 7: 'seventh', 8: 'eighth', 9: 'ninth', 10: 'tenth', 11: 'eleventh', 12: 'twelfth', 14: 'fourteenth', 15: 'fifteenth', 16: 'sixteenth', 18: 'eighteenth', 20: 'twentieth', 24: 'twenty-fourth' };
export const piece = d => ONE[d] ?? `piece of 1/${d}`;
export const pieces = d => d === 2 ? 'halves' : ONE[d] ? ONE[d] + 's' : `pieces of 1/${d}`;
export const count = (n, d) => `${n} ${n === 1 ? piece(d) : pieces(d)}`;
/** Words for screen readers, from text such as '2 1/3'. */
export function spoken(text) {
  const m = /^(?:(\d+) )?(\d+)\/(\d+)$/.exec(text); if (!m) return text;
  const part = ONE[m[3]] ? count(+m[2], +m[3]) : `${m[2]} over ${m[3]}`; return m[1] ? `${m[1]} and ${part}` : part;
}

const SIGNS = { '½': '1/2', '⅓': '1/3', '⅔': '2/3', '¼': '1/4', '¾': '3/4', '⅕': '1/5', '⅖': '2/5', '⅗': '3/5', '⅘': '4/5', '⅙': '1/6', '⅚': '5/6', '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8' };
/**
 * Reads what a child typed: 7/3, 2 1/3, 14/6, 2½ or 3.
 * Returns { n, d, form: 'mixed'|'top'|'whole' } or { error } with a kind explanation.
 */
export function parse(input) {
  let s = String(input ?? '').replace(/[½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/g, c => ' ' + SIGNS[c]).replace(/[⁄∕]/g, '/').replace(/\band\b|&|\+/gi, ' ').replace(/\s+/g, ' ').replace(/ ?\/ ?/g, '/').trim();
  s = s.replace(/^(\d+)-(?=\d+\/\d+$)/, '$1 ');
  if (!s) return { error: 'Type a fraction first. 3/4 and 2 1/3 both work.', why: 'blank' };
  if (/^-/.test(s)) return { error: 'There is no less-than-nothing in the bakery. Leave out the minus sign.', why: 'minus' };
  if (/\d[.,]\d/.test(s)) return { error: 'Use a fraction such as 1/2 here, not a decimal point.', why: 'decimal' };
  if (/\d{5}/.test(s)) return { error: 'That number is too big for this kitchen. Use smaller numbers.', why: 'big' };
  if (/^(\d+ )?\d+\/$/.test(s)) return { error: 'The bottom number is missing. It goes after the slash.', why: 'half' };
  if (/^\/\d+$/.test(s)) return { error: 'The top number is missing. It goes before the slash.', why: 'half' };
  if (/^\d+ \d+$/.test(s)) return { error: 'Put a slash between the top and bottom numbers, like 2 1/3.', why: 'half' };
  const m = /^(?:(\d+) )?(\d+)\/(\d+)$/.exec(s);
  if (!m) return /^\d+$/.test(s) ? { n: +s, d: 1, form: 'whole' } : { error: 'I cannot read that as a fraction yet. Try 7/3 or 2 1/3.', why: 'shape' };
  const [w, n, d] = [+(m[1] ?? 0), +m[2], +m[3]];
  if (!d) return { error: 'The bottom number cannot be 0. It says how many equal pieces make one whole, and nobody can cut a bar into 0 pieces.', why: 'zero' };
  return { n: w * d + n, d, form: m[1] ? 'mixed' : 'top' };
}

/** One sentence on why two equal amounts match. {…} marks a fraction to draw. */
export function whySame(a, b) {
  if (a.d === b.d) {
    const w = Math.floor(b.n / b.d), r = b.n % b.d; if (!w) return '';
    return r ? `Each whole is ${count(b.d, b.d)}. So ${w} ${w === 1 ? 'whole' : 'wholes'} and ${count(r, b.d)} make ${count(b.n, b.d)}.` : `${count(b.n, b.d)} fill ${w} ${w === 1 ? 'whole' : 'wholes'} exactly.`;
  }
  if (a.d === 1 || b.d === 1) { const x = a.d === 1 ? b : a, w = x.n / x.d; return `${count(x.n, x.d)} fill ${w} ${w === 1 ? 'whole' : 'wholes'} exactly.`; }
  if (a.d % b.d === 0) return `Cut every ${piece(b.d)} into ${a.d / b.d} and you get ${pieces(a.d)}. There are more pieces, and the amount stays the same.`;
  if (b.d % a.d === 0) return `Join ${pieces(b.d)} in groups of ${b.d / a.d} and you get ${pieces(a.d)}. There are fewer pieces, and the amount stays the same.`;
  const s = low(a); return `Both can be written as {${top(s)}}.`;
}
/** A few different ways to write the same amount, starting with the two given. */
export function names(...list) {
  const out = []; const put = t => out.includes(t) || out.push(t);
  for (const f of list) put(f.text ?? top(f));
  const f = list[list.length - 1], l = low(f); if (f.n > f.d) { put(top(f)); put(mixed(f)); } put(top(l)); if (out.length < 3) put(top(recut(l, 2)));
  return out.slice(0, 4);
}
