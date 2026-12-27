// Makes the customers' questions. A question is plain data, so it can be saved half finished.
import { SETS, piece, value, sum, fewest, bigFirst, ordered } from './money.js';
import { shuffle, isDue, weak } from '../../shared/srs.js';
export const LEVELS = [
  { n: 1, type: 'count', name: 'One kind of coin', tip: 'Count on by the same amount each time.' },
  { n: 2, type: 'count', name: 'Two kinds of coin', tip: 'Start with the coin that is worth more.' },
  { n: 3, type: 'count', name: 'Mixed coins', tip: 'Put the coins in groups first, then count.' },
  { n: 4, type: 'count', name: 'Bills and coins', tip: 'Count the bills, then the coins.' },
  { n: 5, type: 'make', name: 'Make an amount', tip: 'Start with the biggest one that fits.' },
  { n: 6, type: 'change', name: 'Give change', tip: 'Start at the price and count up to what was paid.' },
];
/** The same levels, saying 'notes' where people don't say 'bills'. */
export const levels = set => SETS[set].paper === 'bill' ? LEVELS : LEVELS.map(l => ({ ...l, name: l.name.replace('Bills', 'Notes'), tip: l.tip.replace('bills', 'notes') }));
export const PER_DAY = 6;
const int = (r, a, b) => a + Math.floor(r() * (b - a + 1)), pick = (r, list) => list[Math.floor(r() * list.length)];
const some = (r, list, n) => shuffle(list, r).slice(0, n);
const split = (set, on) => ({ coins: ordered(set, on).filter(id => id[0] === 'c'), bills: ordered(set, on).filter(id => id[0] === 'b') });
export const skillOf = (set, type, ids) => `${set}.${type}.${ordered(set, ids).join('-')}`;
/** { set, type, kinds } or null for anything that is not a real skill. */
export function readSkill(id) {
  const [set, type, kinds = ''] = String(id).split('.'); if (!Object.hasOwn(SETS, set) || !['count', 'make', 'change'].includes(type)) return null;
  const list = kinds.split('-'); return list[0] && skillOf(set, type, list) === id ? { set, type, kinds: list } : null;
}
/** One of each kind, then extra ones up to n. Pennies and other tiny coins stay under five in a mix. */
function pileOf(set, kinds, n, r) {
  const out = [...kinds]; let guard = 0;
  while (out.length < n && guard++ < 50) { const id = pick(r, kinds); if (kinds.length > 1 && value(set, id) <= 2 && out.filter(x => x === id).length >= 4) continue; out.push(id); }
  return shuffle(out, r);
}
const oneKind = v => v <= 2 ? [3, 9] : v <= 10 ? [2, 8] : v <= 25 ? [2, 5] : [2, 4];

/** Three wrong totals that come from real slips: a coin missed, counted twice or taken for another. */
export function choices(set, items, on, r) {
  const right = sum(set, items), near = new Set(), coins = split(set, on).coins;
  for (const id of new Set(items)) { near.add(right - value(set, id)); near.add(right + value(set, id)); for (const other of coins) if (id[0] === 'c') near.add(right - value(set, id) + value(set, other)); }
  if (new Set(items).size === 1) near.add(items.length);
  const step = Math.min(...items.map(id => value(set, id))), ok = [...near].filter(n => n > 0 && n !== right && n < right * 3 + 10);
  const out = some(r, ok, 3);
  for (let k = 1; out.length < 3; k++) for (const n of [right + step * k, right - step * k, right + k]) if (out.length < 3 && n > 0 && n !== right && !out.includes(n)) out.push(n);
  return [right, ...out].sort((a, b) => a - b);
}
const blank = (set, level, type) => ({ set, level, type, skill: '', items: [], price: 0, target: 0, options: [], placed: [], wrong: [], missed: false, shown: false, done: false, who: 0, art: 'candy' });

function count(set, on, level, kinds, r, n) {
  const q = blank(set, level, 'count'); q.items = pileOf(set, kinds, n, r); q.options = choices(set, q.items, on, r);
  q.target = sum(set, q.items); q.skill = skillOf(set, 'count', q.items); return q;
}
function make(set, on, level, kinds, r, n) {
  const q = blank(set, level, 'make'); q.target = sum(set, pileOf(set, kinds, n, r)); q.skill = skillOf(set, 'make', fewest(set, on, q.target)); return q;
}
function change(set, on, level, kinds, r, n) {
  const q = blank(set, level, 'change'), back = sum(set, pileOf(set, kinds, n, r)), all = [...on].sort(bigFirst(set)).reverse();
  // Paid with one bigger piece when there is one, otherwise with several of the biggest.
  const one = all.filter(id => value(set, id) > back && value(set, id) >= 100 && value(set, id) <= 2000);
  if (one.length) q.items = [one[r() < .7 ? 0 : Math.min(1, one.length - 1)]];
  else { const top = all.at(-1); q.items = Array(Math.floor(back / value(set, top)) + 1).fill(top); }
  q.target = sum(set, q.items); q.price = q.target - back; q.skill = skillOf(set, 'change', fewest(set, on, back)); return q;
}

/** A question for a level from the money that is switched on. */
export function question(set, on, level, r = Math.random, { first = false } = {}) {
  const { coins, bills } = split(set, on), small = coins.length ? coins : bills, type = LEVELS[level - 1].type; let q;
  if (level === 1) { const id = first ? small.find(id => value(set, id) === 10) ?? pick(r, small) : pick(r, small); q = count(set, on, level, [id], r, first ? 3 : int(r, ...oneKind(value(set, id)))); }
  else if (level === 2) q = count(set, on, level, some(r, small, 2), r, int(r, 3, 5));
  else if (level === 3) q = count(set, on, level, some(r, small, int(r, 3, 4)), r, int(r, 4, 7));
  else if (level === 4) { const b = some(r, bills.filter(id => value(set, id) <= 2000).length ? bills.filter(id => value(set, id) <= 2000) : bills, int(r, 1, 2)), c = some(r, coins, int(r, 1, 2)); q = count(set, on, level, b.length || c.length ? [...b, ...c] : small, r, b.length + c.length + int(r, 0, 2)); }
  else for (let k = 0; k < 12; k++) {
    const extra = bills.filter(id => value(set, id) <= 500 && r() < .3), kinds = some(r, [...small, ...extra], int(r, 1, 3));
    q = type === 'make' ? make(set, on, level, kinds, r, int(r, 2, 5)) : change(set, on, level, kinds, r, int(r, 1, 4));
    if (type === 'change' || fewest(set, on, q.target).length > 1) break;
  }
  return dress(q, r);
}
/** A new question on a combination that was missed before, or null when its coins are switched off. */
export function again(id, on, r = Math.random) {
  const s = readSkill(id); if (!s || !s.kinds.every(k => on.includes(k))) return null; let q;
  const level = s.type === 'make' ? 5 : s.type === 'change' ? 6 : s.kinds.some(k => k[0] === 'b') ? 4 : Math.min(3, s.kinds.length);
  if (s.type === 'count') q = count(s.set, on, level, s.kinds, r, s.kinds.length === 1 ? int(r, ...oneKind(value(s.set, s.kinds[0]))) : s.kinds.length + int(r, 1, 3));
  else { for (let k = 0; k < 80; k++) { q = (s.type === 'make' ? make : change)(s.set, on, level, s.kinds, r, s.kinds.length + int(r, 0, 2)); if (q.skill === id) break; } if (q.skill !== id) return null; }
  return dress(q, r);
}
export const ART = ['lolly', 'candy', 'choc', 'cookie', 'cone', 'soda', 'cake', 'jam', 'apple', 'banana', 'bread', 'milk', 'pencil', 'ball', 'book', 'box'];
const dress = (q, r) => (q.who = int(r, 0, 5), q.art = pick(r, ART.slice(0, 9)), q);
/** Missed combinations that are not easy yet and whose coins are switched on. */
export const weakIds = (progress, set, on) => weak(progress, Object.keys(progress).filter(id => { const s = readSkill(id); return s && s.set === set && s.kinds.every(k => on.includes(k)); }), 99);
/** Six customers: up to two missed combinations that are due, one or two older skills, the rest at the child's level. */
export function customers(set, on, level, progress, day, r, first = false) {
  const due = weakIds(progress, set, on).filter(id => isDue(progress[id], day)).slice(0, 2).map(id => again(id, on, r)).filter(Boolean);
  const list = [...due], seen = new Set(due.map(sameAs)), old = level > 1 ? Math.max(1, 2 - due.length) : 0;
  const add = lv => { let q, k = 0; do q = question(set, on, lv, r, { first: first && !list.length }); while (seen.has(sameAs(q)) && k++ < 20); seen.add(sameAs(q)); list.push(q); };
  for (let i = 0; i < old; i++) add(int(r, 1, level - 1)); while (list.length < PER_DAY) add(level);
  const out = first ? list : shuffle(list, r), who = shuffle([0, 1, 2, 3, 4, 5], r); out.forEach((q, i) => { q.who = who[i]; }); return out;
}
const sameAs = q => `${q.type}${q.target}/${q.price}`;
/** The change a question asks for, or the amount to make. */
export const goal = q => q.type === 'change' ? q.target - q.price : q.target;
export const skillName = id => { const s = readSkill(id); return { how: { count: 'Counting', make: 'Making an amount with', change: 'Giving change with' }[s.type], kinds: s.kinds.map(k => piece(s.set, k)) }; };
