// What is saved on this device, and the checks that anything from a file or a link must pass.
import { reactive } from '../../shared/vue.js';
import { createStore } from '../../shared/store.js';
import { clean } from '../../shared/share.js';
import { review, seeded, isStrong } from '../../shared/srs.js';
import { today, isDay } from '../../shared/dates.js';
import { SETS, SET_IDS, piece, defaultOn, ordered, sum, fewest } from './money.js';
import { LEVELS, ART, PER_DAY, customers, question, again, readSkill, weakIds, goal } from './questions.js';

export const MAX_PRICE = 20000, MAX_ITEMS = 24, MAX_BASKET = 10, MAX_PLACED = 60;
const perSet = make => Object.fromEntries(SET_IDS.map(s => [s, make(s)]));
const START = [['Lollipop', 25, 'lolly'], ['Toffee', 10, 'candy'], ['Chocolate bar', 85, 'choc'], ['Cookie', 40, 'cookie'], ['Ice cream', 150, 'cone'], ['Soda', 120, 'soda'], ['Cupcake', 225, 'cake'], ['Jar of jam', 340, 'jam'], ['Apple', 55, 'apple'], ['Pencil', 35, 'pencil'], ['Ball', 275, 'ball'], ['Story book', 495, 'book']];
export const newShop = () => ({ name: 'Our sweet shop', items: START.map(([n, p, a], i) => ({ id: i + 1, n, p, a })), basket: [], stage: 'shelves', placed: [] });
const newTable = set => ({ set, goal: 'make', amount: 67, on: defaultOn(set).filter(id => id[0] === 'c'), placed: [] });
const defaults = {
  settings: { set: 'usd', on: perSet(defaultOn), labels: true, running: true, typed: false, voice: true },
  level: perSet(() => 1), recent: perSet(() => ({})), progress: {}, finished: perSet(() => false),
  today: perSet(() => ({ day: '', at: 0, list: [] })), served: 0, practice: { from: 0, q: null }, shop: perSet(newShop), table: newTable('usd'), guest: { key: '', table: null, shop: null, set: 'usd' },
};

const ids = (set, v, max) => clean.list(v, max, id => piece(set, id) ? id : null);
const onList = (set, v) => { const l = ordered(set, ids(set, v, 20)); return l.length ? l : defaultOn(set); };
/** A saved question, or null when anything in it doesn't add up. */
export function cleanQ(q) {
  if (!q || !Object.hasOwn(SETS, q.set)) return null; const level = clean.int(q.level, 1, 6), type = LEVELS[level - 1].type, items = ids(q.set, q.items, 40);
  const out = { set: q.set, level, type, skill: readSkill(q.skill) ? q.skill : '', items, price: clean.int(q.price, 0, MAX_PRICE), target: type === 'make' ? clean.int(q.target, 1, MAX_PRICE) : sum(q.set, items), options: clean.list(q.options, 4, n => Number.isInteger(n) && n > 0 && n < 1e6 ? n : null), placed: ids(q.set, q.placed, MAX_PLACED), wrong: clean.list(q.wrong, 9, n => Number.isInteger(n) ? n : null), missed: clean.bool(q.missed), shown: clean.bool(q.shown), done: clean.bool(q.done), who: clean.int(q.who, 0, 5), art: clean.one(q.art, ART) };
  if (!out.skill || out.target < 1 || (type !== 'make' && !items.length) || (type === 'count' && (out.options.length !== 4 || !out.options.includes(out.target))) || (type === 'change' && (out.price < 1 || out.price >= out.target))) return null;
  return out;
}
export function cleanItems(list) { let id = 0; return clean.list(list, MAX_ITEMS, x => { const n = clean.str(x?.n, 24).trim(); return n && Number.isInteger(x.p) && x.p >= 1 && x.p <= MAX_PRICE ? { id: ++id, n, p: x.p, a: clean.one(x.a, ART, 'box') } : null; }); }
function cleanShop(s, set) {
  const items = []; for (const x of clean.list(s?.items, MAX_ITEMS, x => x)) { const [ok] = cleanItems([x]); if (ok) items.push({ ...ok, id: Number.isInteger(x.id) && !items.some(i => i.id === x.id) ? x.id : 1000 + items.length }); }
  if (!items.length) return newShop(); const basket = clean.list(s.basket, MAX_BASKET, id => items.some(i => i.id === id) ? id : null);
  return { name: clean.str(s.name, 30).trim() || 'Our shop', items, basket, stage: basket.length ? clean.one(s.stage, ['shelves', 'pay', 'paid']) : 'shelves', placed: ids(set, s.placed, MAX_PLACED) };
}
const cleanTable = t => { const set = clean.one(t?.set, SET_IDS); return { set, goal: clean.one(t?.goal, ['make', 'free']), amount: clean.int(t?.amount, 1, MAX_PRICE, 67), on: onList(set, t?.on), placed: ids(set, t?.placed, MAX_PLACED) }; };
export function cleanAll(d) {
  const s = d.settings ?? {}, progress = {};
  for (const [id, c] of Object.entries(d.progress ?? {}).slice(0, 5000)) if (readSkill(id) && c) progress[id] = { box: clean.int(c.box, 0, 6), due: isDay(c.due) ? c.due : '', seen: clean.int(c.seen, 0, 1e6), right: clean.int(c.right, 0, 1e6), missed: clean.int(c.missed, 0, 1e6), last: isDay(c.last) ? c.last : '' };
  const g = d.guest ?? {}, gset = clean.one(g.set, SET_IDS);
  return {
    settings: { set: clean.one(s.set, SET_IDS), on: perSet(x => onList(x, s.on?.[x])), labels: s.labels !== false, running: s.running !== false, typed: s.typed === true, voice: s.voice !== false },
    level: perSet(x => clean.int(d.level?.[x], 1, 6)), finished: perSet(x => d.finished?.[x] === true), progress, served: clean.int(d.served, 0, 1e7),
    recent: perSet(x => Object.fromEntries(LEVELS.map(l => [l.n, clean.list(d.recent?.[x]?.[l.n], 6, b => b === true)]).filter(([, l]) => l.length))),
    today: perSet(x => { const t = d.today?.[x], list = clean.list(t?.list, PER_DAY, cleanQ).filter(q => q.set === x); return list.length === PER_DAY && isDay(t.day) ? { day: t.day, at: clean.int(t.at, 0, PER_DAY), list } : { day: '', at: 0, list: [] }; }),
    practice: { from: clean.int(d.practice?.from, 0, 7), q: cleanQ(d.practice?.q) },
    shop: perSet(x => cleanShop(d.shop?.[x], x)), table: cleanTable(d.table),
    guest: { key: clean.str(g.key, 20000), set: gset, table: g.table ? cleanTable(g.table) : null, shop: g.shop ? cleanShop(g.shop, gset) : null },
  };
}
export const store = createStore({ key: 'lb.cash', app: 'cash', defaults, check: cleanAll }); // The old app saved nothing, so there is no old data to read.
export const data = store.data;
Object.assign(data, cleanAll(data));
export const now = reactive({ day: today(), levelUp: 0 });

export const setId = () => data.settings.set;
export const onNow = (set = setId()) => data.settings.on[set];
/** Makes today's six customers if there are none yet for this day. */
export function openShop() {
  now.day = today(); const set = setId(), t = data.today[set];
  if (t.day === now.day && t.list.length) return;
  const first = !Object.keys(data.progress).length, r = seeded(now.day + set + Math.random());
  data.today[set] = { day: now.day, at: 0, list: customers(set, onNow(), data.level[set], data.progress, now.day, r, first) };
}
/** After a change of level or coins: new customers for the sales that have not started. */
export function reopen() {
  const set = setId(), t = data.today[set]; if (!t.list.length) return openShop();
  const from = t.at + (t.list[t.at] && (t.list[t.at].missed || t.list[t.at].done) ? 1 : 0);
  const fresh = customers(set, onNow(), data.level[set], data.progress, now.day, seeded(String(Math.random())));
  t.list = t.list.map((q, i) => i < from ? q : { ...fresh[i], who: q.who });
  if (data.practice.q && !data.practice.q.done) data.practice.q = null;
}
/** The first answer to a question is the one that counts. */
export function record(q, right) {
  const set = q.set; review(data.progress, q.skill, right);
  const list = data.recent[set][q.level] = [...(data.recent[set][q.level] ?? []), right].slice(-6);
  if (q.level >= data.level[set] && list.length >= 6 && list.filter(Boolean).length >= 5) {
    if (q.level < 6) { data.level[set] = q.level + 1; now.levelUp = q.level + 1; } else if (!data.finished[set]) { data.finished[set] = true; now.levelUp = 7; }
  }
}
export function nextPractice() {
  const p = data.practice, set = setId(), before = p.q; let q = null;
  if (p.from === 7) { const list = weakIds(data.progress, set, onNow()), other = list.filter(id => id !== before?.skill), from = other.length ? other : list; q = from.length ? again(from[Math.floor(Math.random() * Math.min(5, from.length))], onNow()) : null; }
  else if (p.from) for (let k = 0; k < 10; k++) { q = question(set, onNow(), p.from); if (!before || q.target !== before.target || goal(q) !== goal(before)) break; }
  p.q = q; if (!q) p.from = 0;
}
export const missedList = () => weakIds(data.progress, setId(), onNow());
export const easyCount = () => Object.entries(data.progress).filter(([id, c]) => c.missed && isStrong(c) && id.startsWith(setId() + '.')).length;

/* Shared links. Everything is checked again here, whatever the sender's copy did. */
export const puzzlePayload = t => ({ v: 1, c: t.set, a: t.amount, on: [...t.on] });
export const shopPayload = (set, s, withName) => ({ v: 1, c: set, items: s.items.map(({ n, p, a }) => ({ n, p, a })), ...(withName ? { name: s.name } : {}) });
/** Puts a shared puzzle or shop in its own place, beside the person's own. Returns '' or a message. */
export function receive({ kind, payload: p }, hash) {
  const g = data.guest, damaged = 'This link is damaged. Ask for it again.';
  if (!p || typeof p !== 'object' || !Object.hasOwn(SETS, p.c) || typeof p.c !== 'string') return damaged;
  if (g.key === hash && (kind === 'puzzle' ? g.table : g.shop)) return ''; // Same link after a refresh: keep the coins already put down.
  if (kind === 'puzzle') { const on = ordered(p.c, ids(p.c, p.on, 20)); if (!on.length || !Number.isInteger(p.a) || p.a < 1 || p.a > MAX_PRICE) return damaged; Object.assign(g, { key: hash, set: p.c, shop: null, table: { set: p.c, goal: 'make', amount: p.a, on, placed: [] } }); return ''; }
  if (kind === 'shop') { const items = cleanItems(p.items); if (!items.length) return damaged; Object.assign(g, { key: hash, set: p.c, table: null, shop: { name: clean.str(p.name, 30).trim() || 'A shared shop', items, basket: [], stage: 'shelves', placed: [] } }); return ''; }
  return 'This link is for something this shop does not have. Ask for it again.';
}
/** Random amount that these coins can make. */
export function randomAmount(set, on) { for (let k = 0; k < 200; k++) { const top = Math.random() < .7 ? 99 : 500, a = 1 + Math.floor(Math.random() * top), f = fewest(set, on, a); if (f && f.length > 1 && f.length < 13) return a; } return sum(set, [on[0], on[0]]); }
