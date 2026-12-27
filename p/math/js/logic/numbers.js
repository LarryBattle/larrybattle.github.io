// Reading and comparing answers. Equal values count as equal: 7/3 and 2 1/3, 1.5 and 1.50.
export const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
export const words = n => n < 20 ? ONES[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '') : n < 1000 ? `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ' ' + words(n % 100) : ''}` : `${words(Math.floor(n / 1000))} thousand${n % 1000 ? ' ' + words(n % 1000) : ''}`;
export const big = n => n >= 10000 || n <= -10000 ? n.toLocaleString('en-US') : String(n);
/** A fraction in simplest form as text: 17/12 becomes '1 5/12'. */
export function mixed(n, d) { const g = gcd(n, d) || 1; n /= g; d /= g; const w = Math.floor(n / d), r = n % d; return !r ? String(w) : w ? `${w} ${r}/${d}` : `${r}/${d}`; }
/** Whole thousandths avoid 0.1 + 0.2 trouble: dec(1368, 3) is '1.368'. */
export function dec(n, places) { const s = String(n).padStart(places + 1, '0'), out = places ? s.slice(0, -places) + '.' + s.slice(-places) : s; return places ? out.replace(/\.?0+$/, '') : out; }
/** Text to { n, d } in whole numbers, or null when it is not a number. */
export function value(text) {
  const s = String(text).trim().replace(/−/g, '-').replace(/,(?=\d{3}(\D|$))/g, '');
  let m = /^(-?)(\d+)(?:\s+(\d+))?\s*\/\s*(\d+)$/.exec(s);
  if (m) { const d = +m[4]; if (!d) return null; const n = m[3] === undefined ? +m[2] : +m[2] * d + +m[3]; return { n: m[1] ? -n : n, d }; }
  m = /^(-?)(\d*)(?:\.(\d*))?$/.exec(s); if (!m || !(m[2] || m[3])) return null;
  const f = m[3] ?? '', n = +(m[2] + f || 0); return { n: m[1] ? -n : n, d: 10 ** f.length };
}
export const equal = (a, b) => { const x = value(a), y = value(b); return !!x && !!y && x.n * y.d === y.n * x.d; };
/** Is this response right for this question? */
export function isRight(q, text) {
  if (!text) return false;
  if (q.kind === 'pick') return text === q.ans;
  if (q.kind === 'rem') { const [a, b] = [text, q.ans].map(t => t.split(' r ').map(Number)); return a.length === 2 && a[0] === b[0] && a[1] === b[1]; }
  return equal(text, q.ans);
}
