// Money facts and sums. Every amount in this app is a whole number of cents (or pence).
// Sizes: coins by diameter in mm, bills by width and height in mm.
const coin = (v, name, mm, metal, art, extra = {}) => ({ id: 'c' + v, v, name, many: extra.many ?? name + 's', kind: 'coin', mm, metal, art, on: true, ...extra });
const bill = (v, name, w, h, tint, on, extra = {}) => ({ id: 'b' + v, v, name, many: extra.many ?? name + 's', kind: 'bill', w, h, tint, on, ...extra });
export const SETS = {
  usd: {
    id: 'usd', label: 'US dollars', sign: '$', small: '¢', unit: ['dollar', 'dollars'], sub: ['cent', 'cents'], paper: 'bill',
    pieces: [
      coin(1, 'Penny', 19.05, 'copper', 'acorn', { many: 'Pennies', back: ['ONE', 'CENT'] }),
      coin(5, 'Nickel', 21.21, 'nickel', 'teapot', { back: ['FIVE', 'CENTS'] }),
      coin(10, 'Dime', 17.91, 'silver', 'lantern', { ridges: 1, back: ['ONE', 'DIME'] }),
      coin(25, 'Quarter', 24.26, 'silver', 'bird', { ridges: 1, back: ['QUARTER', 'DOLLAR'] }),
      coin(50, 'Half dollar', 30.61, 'silver', 'ship', { ridges: 1, on: false, back: ['HALF', 'DOLLAR'] }),
      coin(100, 'Dollar coin', 26.49, 'gold', 'sun', { on: false, back: ['ONE', 'DOLLAR'] }),
      bill(100, '$1 bill', 156, 66, '#7f9a78', true), bill(500, '$5 bill', 156, 66, '#9a86ab', true), bill(1000, '$10 bill', 156, 66, '#cf9a55', true),
      bill(2000, '$20 bill', 156, 66, '#6fa383', true), bill(5000, '$50 bill', 156, 66, '#7f9cc0', false), bill(10000, '$100 bill', 156, 66, '#5fa3a8', false),
    ],
  },
  eur: {
    id: 'eur', label: 'Euros', sign: '€', small: 'c', unit: ['euro', 'euros'], sub: ['cent', 'cents'], paper: 'note',
    pieces: [
      coin(1, '1 cent', 16.25, 'copper', 'leaf', { many: '1 cent coins' }), coin(2, '2 cent', 18.75, 'copper', 'mushroom', { many: '2 cent coins' }),
      coin(5, '5 cent', 21.25, 'copper', 'fish', { many: '5 cent coins' }), coin(10, '10 cent', 19.75, 'gold', 'bridge', { ridges: 1, many: '10 cent coins' }),
      coin(20, '20 cent', 22.25, 'gold', 'windmill', { shape: 'notch', many: '20 cent coins' }), coin(50, '50 cent', 24.25, 'gold', 'tower', { ridges: 1, many: '50 cent coins' }),
      coin(100, '1 euro', 23.25, 'gold', 'balloon', { core: 'silver', many: '1 euro coins' }), coin(200, '2 euro', 25.75, 'silver', 'whale', { core: 'gold', many: '2 euro coins' }),
      bill(500, '5 euro note', 120, 62, '#a3a8a6', true), bill(1000, '10 euro note', 127, 67, '#d17d72', true), bill(2000, '20 euro note', 133, 72, '#7d9fcf', true),
      bill(5000, '50 euro note', 140, 77, '#dd9a55', false), bill(10000, '100 euro note', 147, 77, '#7fae72', false),
    ],
  },
  gbp: {
    id: 'gbp', label: 'British pounds', sign: '£', small: 'p', unit: ['pound', 'pounds'], sub: ['penny', 'pence'], paper: 'note',
    pieces: [
      coin(1, '1p', 20.3, 'copper', 'button', { many: '1p coins' }), coin(2, '2p', 25.9, 'copper', 'umbrella', { many: '2p coins' }),
      coin(5, '5p', 18, 'silver', 'boot', { ridges: 1, many: '5p coins' }), coin(10, '10p', 24.5, 'silver', 'lighthouse', { ridges: 1, many: '10p coins' }),
      coin(20, '20p', 21.4, 'silver', 'bell', { shape: 'seven', many: '20p coins' }), coin(50, '50p', 27.3, 'silver', 'kite', { shape: 'seven', many: '50p coins' }),
      coin(100, '£1', 23.43, 'gold', 'key', { core: 'silver', shape: 'twelve', many: '£1 coins' }), coin(200, '£2', 28.4, 'gold', 'wheel', { core: 'silver', many: '£2 coins' }),
      bill(500, '£5 note', 125, 65, '#6fb0b0', true), bill(1000, '£10 note', 132, 69, '#d3945c', true), bill(2000, '£20 note', 139, 73, '#a48cbb', true), bill(5000, '£50 note', 146, 77, '#cc7b78', false),
    ],
  },
};
export const SET_IDS = Object.keys(SETS);
export const piece = (set, id) => SETS[set].pieces.find(p => p.id === id);
export const value = (set, id) => piece(set, id)?.v ?? 0;
export const sum = (set, ids) => ids.reduce((n, id) => n + value(set, id), 0);
export const defaultOn = set => SETS[set].pieces.filter(p => p.on).map(p => p.id);
/** Biggest first. A bill goes before a coin of the same value. */
export const bigFirst = set => (a, b) => value(set, b) - value(set, a) || (a < b ? -1 : a > b ? 1 : 0);
export const ordered = (set, ids) => SETS[set].pieces.map(p => p.id).filter(id => ids.includes(id));

/** 35 → 35¢, 135 → $1.35 */
export const money = (set, n) => n < 0 ? '-' + money(set, -n) : n < 100 ? n + SETS[set].small : SETS[set].sign + plainAmount(n);
export const plainAmount = n => `${Math.floor(n / 100)}.${String(n % 100).padStart(2, '0')}`;
/** For the reading voice. */
export function spoken(set, n) {
  const s = SETS[set], big = Math.floor(n / 100), rest = n % 100;
  if (!big) return `${rest} ${s.sub[rest === 1 ? 0 : 1]}`;
  return `${big} ${s.unit[big === 1 ? 0 : 1]}${rest ? ' ' + (rest < 10 ? 'and ' : '') + rest : ''}`;
}
/** Reads '0.35', '.35', '1', '$1.50', '35¢'. Returns whole cents, or null. No decimals are ever multiplied. */
export function readMoney(text) {
  const t = String(text).trim().replace(/^[$€£]\s*/, ''); let m;
  if ((m = /^(\d{1,3})\s*[¢cp]$/i.exec(t))) return +m[1];
  if (!(m = /^(\d{0,4})(?:[.,](\d{1,2}))?$/.exec(t)) || (!m[1] && !m[2])) return null;
  return Number(m[1] || 0) * 100 + Number((m[2] || '').padEnd(2, '0'));
}

const MOST = 500_000;
/** best[a] = fewest pieces that make a, or -1. Tries every coin for every amount, so it is right for any set. */
function table(values, top) {
  const best = new Int32Array(top + 1).fill(-1), last = new Int32Array(top + 1); best[0] = 0;
  for (let a = 1; a <= top; a++) for (const v of values) if (v <= a && best[a - v] >= 0 && (best[a] < 0 || best[a - v] + 1 < best[a])) { best[a] = best[a - v] + 1; last[a] = v; }
  return { best, last };
}
const valuesOf = (set, on) => [...new Set(on.map(id => value(set, id)))].filter(v => v > 0).sort((a, b) => b - a);
/** Fewest pieces for an amount using only what is switched on. Returns ids, biggest first, or null when it can't be made. */
export function fewest(set, on, amount) {
  if (!Number.isInteger(amount) || amount < 0 || amount > MOST) return null;
  const { best, last } = table(valuesOf(set, on), amount); if (best[amount] < 0) return null;
  const byValue = {}; for (const id of [...on].sort(bigFirst(set)).reverse()) byValue[value(set, id)] = id;
  const out = []; for (let a = amount; a > 0; a -= last[a]) out.push(byValue[last[a]]);
  return out.sort(bigFirst(set));
}
/** The closest amounts below and above that can be made. */
export function nearest(set, on, amount) {
  const values = valuesOf(set, on); if (!values.length) return { below: 0, above: 0 };
  const { best } = table(values, amount + values[0]); let below = amount, above = amount;
  while (below > 0 && best[below] < 0) below--; while (above < best.length && best[above] < 0) above++;
  return { below, above };
}
/** '2 quarters and 1 dime' */
export function describe(set, ids) {
  const n = {}; for (const id of [...ids].sort(bigFirst(set))) n[id] = (n[id] ?? 0) + 1;
  const parts = Object.entries(n).map(([id, k]) => { const p = piece(set, id); return `${k} ${low(k === 1 ? p.name : p.many)}`; });
  return parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts.at(-1) : parts[0] ?? 'nothing';
}
export const low = s => s.charAt(0).toLowerCase() + s.slice(1);
/** 'coin', 'bill' or 'piece', matching what is there. */
export const noun = (set, ids, n = ids.length) => { const k = new Set(ids.map(id => piece(set, id).kind)); const w = k.size > 1 ? 'piece' : k.has('bill') ? SETS[set].paper : 'coin'; return `${n} ${w}${n === 1 ? '' : 's'}`; };
