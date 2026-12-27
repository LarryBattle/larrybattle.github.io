// Boards are built from a short text (the seed), so a date or a link always gives the same cards in the same places.
// Changing anything in makeBoard changes every past board and breaks links people have already sent.
import { seeded, shuffle } from '../../../shared/srs.js';
import { clean } from '../../../shared/share.js';
import { isDay } from '../../../shared/dates.js';
import { SPIRITS } from '../data/spirits.js';
import { WORDS } from '../data/words.js';
export const SIZES = [4, 6, 8, 10, 12, 15, 18];
export const DAILY_PAIRS = 6;
export const LIMITS = [0, 60, 90, 120, 180, 300];
export const SETS = {
  spirits: { name: 'Lantern spirits', hint: 'Two of the same picture' },
  words: { name: 'Words and meanings', hint: 'A word and what it means' },
  add: { name: 'Sums to 20', hint: 'A sum and its answer' },
  times: { name: 'Times tables', hint: 'A times fact and its answer' },
  custom: { name: 'Your own pairs', hint: 'Pairs that you typed in' },
};
const add = random => {
  const total = answer => { if (random() < .5) { const a = 1 + Math.floor(random() * (answer - 1)); return `${a} + ${answer - a}`; } const more = 1 + Math.floor(random() * (20 - answer)); return answer === 20 ? '13 + 7' : `${answer + more} − ${more}`; };
  return shuffle(Array.from({ length: 18 }, (_, i) => i + 3), random).map(n => [total(n), String(n)]);
};
const times = random => {
  const facts = [], used = new Set(); for (let a = 2; a <= 10; a++) for (let b = 2; b <= 10; b++) facts.push([a, b]);
  return shuffle(facts, random).filter(([a, b]) => !used.has(a * b) && used.add(a * b)).map(([a, b]) => [`${a} × ${b}`, String(a * b)]);
};
/** [{ pair, art, name } | { pair, text, name, side }], in board order. */
export function makeBoard({ seed, set, pairs, custom }) {
  const random = seeded(`lantern1|${set}|${pairs}|${seed}`);
  if (set === 'spirits') return shuffle(shuffle(SPIRITS, random).slice(0, pairs).flatMap((s, pair) => [0, 1].map(() => ({ pair, art: s.id, name: s.name }))), random);
  const list = set === 'words' ? shuffle(WORDS, random) : set === 'add' ? add(random) : set === 'times' ? times(random) : custom;
  return shuffle(list.slice(0, pairs).flatMap((two, pair) => two.map((text, side) => ({ pair, text, side, name: text }))), random);
}
export const dailySpec = day => ({ seed: `daily-${day}`, set: 'spirits', pairs: DAILY_PAIRS, limit: 0, players: 1, kind: 'daily', day });
export const newSeed = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), n => 'abcdefghjkmnpqrstuvwxyz23456789'[n % 31]).join('');

/** Reads "front = back" lines. Returns { pairs, problems }. */
export function parsePairs(text) {
  const pairs = [], problems = [], seen = new Map();
  String(text).split(/\r?\n/).forEach((row, i) => {
    if (!row.trim()) return; const n = i + 1, cut = row.search(/[=\t]/); if (cut < 0) return problems.push(`Line ${n} needs an = between the two sides.`);
    const two = [row.slice(0, cut).trim(), row.slice(cut + 1).trim()]; if (!two[0] || !two[1]) return problems.push(`Line ${n} has an empty side.`);
    if (two.some(t => t.length > 40)) return problems.push(`Line ${n} is too long for a card. Use up to 40 letters a side.`);
    const again = two.map(t => t.toLowerCase()).find(t => seen.has(t)); if (again) return problems.push(`“${two.find(t => t.toLowerCase() === again)}” is on lines ${seen.get(again)} and ${n}. Each card text can belong to one pair only.`);
    two.forEach(t => seen.set(t.toLowerCase(), n)); pairs.push(two);
  });
  if (pairs.length > 18) problems.push(`That is ${pairs.length} pairs. A board holds up to 18.`);
  if (!problems.length && pairs.length < 3) problems.push('Add at least 3 pairs.');
  return { pairs, problems };
}
/** Checks a custom list from a file or link. null when it cannot be used. */
export function cleanPairs(v) {
  if (!Array.isArray(v) || v.length > 18 || !v.every(p => Array.isArray(p) && p.length === 2 && p.every(t => typeof t === 'string'))) return null;
  const got = parsePairs(v.map(p => p.map(t => clean.str(t, 80).replace(/[\r\n\t]/g, ' ').replace(/=/g, '\uE000')).join('=')).join('\n'));
  return got.problems.length ? null : got.pairs.map(p => p.map(t => t.replace(/\uE000/g, '=')));
}
/** Rules from a link or backup: every field checked, or null. */
export function cleanSpec(v) {
  if (!v || typeof v !== 'object' || typeof v.seed !== 'string' || !/^[a-z0-9-]{1,40}$/.test(v.seed) || !Object.hasOwn(SETS, v.set)) return null;
  const out = { seed: v.seed, set: v.set, pairs: v.pairs, limit: clean.one(v.limit, LIMITS), players: v.players === 2 ? 2 : 1, kind: clean.one(v.kind, ['link', 'daily', 'past', 'free']) };
  if (v.set === 'custom') { out.custom = cleanPairs(v.custom); if (!out.custom) return null; out.pairs = out.custom.length; out.title = clean.str(v.title, 40).trim() || 'Shared pairs'; }
  else if (!SIZES.includes(v.pairs)) return null;
  if (isDay(v.day)) out.day = v.day; else if (out.kind === 'daily' || out.kind === 'past') return null;
  if ((out.kind === 'daily' || out.kind === 'past') && out.seed !== `daily-${out.day}`) return null;
  if (v.again === true) out.again = true;
  return out;
}

// The rules of play, with no screen attached.
export const newGame = spec => ({ spec, up: [], won: [], log: '', who: 0, score: [0, 0], ms: 0, over: '', rid: '', vs: null, at: Date.now() });
/** Turn card i. 'first', 'match', 'miss', 'done' or '' when nothing happens. */
export function turn(game, board, i) {
  if (game.over || !board[i] || game.won.includes(board[i].pair)) return '';
  if (game.up.length === 2) settle(game);
  if (game.up.includes(i)) return '';
  game.up.push(i); game.at = Date.now(); if (game.up.length < 2) return 'first';
  const [a, b] = game.up.map(n => board[n].pair), hit = a === b; game.log += hit ? '1' : '0'; if (!hit) return 'miss';
  game.won.push(a); game.up = []; game.score[game.who]++; return game.won.length === game.spec.pairs ? 'done' : 'match';
}
/** Turns an unmatched pair back down and passes the turn. */
export function settle(game) { if (game.up.length !== 2) return; game.up = []; if (game.spec.players === 2) game.who = 1 - game.who; }
export function cleanGame(g) {
  const spec = cleanSpec(g?.spec); if (!spec) return null;
  const won = [...new Set(clean.list(g.won, 18, n => Number.isInteger(n) && n >= 0 && n < spec.pairs ? n : null))], score = Array.isArray(g.score) ? g.score : [];
  const over = clean.one(g.over, ['', 'done', 'time']);
  return { spec, up: [], won, log: String(g.log ?? '').replace(/[^01]/g, '').slice(0, 2000), who: g.who === 1 ? 1 : 0, score: [0, 1].map(i => clean.int(score[i], 0, 18)), ms: clean.int(g.ms, 0, 864e5), over: won.length === spec.pairs ? 'done' : over === 'done' ? '' : over, rid: clean.str(g.rid, 40), vs: cleanVs(g.vs), at: clean.int(g.at, 0, 4e12) };
}
/** A sender's result, only present when they chose to add it. */
export function cleanVs(v) {
  if (!v || typeof v !== 'object') return null; const by = clean.str(v.by, 24).trim(), log = typeof v.log === 'string' && /^[01]{1,400}$/.test(v.log) ? v.log : '';
  return by || log ? { by, log, ms: log ? clean.int(v.ms, 0, 864e5) : 0 } : null;
}
