// Choosing what to practice and running a round. Plain functions on plain data, so they can be tested.
import { session, review, isDue, isStrong, level, weak, seeded, shuffle } from '../../shared/srs.js';
import { FAMILIES, VERB, VERBS, inFamily, itemsOf, isItem, accepted, tidy } from './verbs.js';

export const ROUND = 10;
const FIRST = ['solo', 'pair'];
const parts = id => { const [v, t] = id.split(':'); return { v: VERB.get(v), t }; };
export { parts };

/** A family has settled when five of its verbs (or all, if fewer) were right on two separate days. */
export function settled(progress, family) {
  const verbs = inFamily(family), need = Math.min(5, verbs.length);
  const have = verbs.filter(v => itemsOf(v).some(id => progress[id]?.box >= 2)).length;
  return { have, need, done: have >= need };
}
export function openCount(progress, atLeast = 0) {
  let open = Math.max(FIRST.length, Math.min(FAMILIES.length, atLeast));
  for (;;) { const next = Math.min(FAMILIES.length, FIRST.length + FAMILIES.slice(0, open).filter(f => settled(progress, f.id).done).length); if (next <= open) return open; open = next; }
}
/** Items in the order they should first be met: tenses are mixed so that the last answer never gives away the next. */
const ORDER = [['D', 'H', 'D', 'P', 'H', 'G', 'W'], ['H', 'D', 'P', 'G', 'W', 'D', 'H'], ['P', 'G', 'H', 'D', 'D', 'H', 'P'], ['G', 'P', 'W', 'H', 'P', 'P', 'G'], ['W', 'W', 'G', 'W', 'G', 'W', 'D']];
export function ordered(verbs, tenses) {
  const out = new Set();
  for (const row of ORDER) verbs.forEach((v, i) => { const t = row[i % 7]; if (tenses.includes(t) && v.q[t].length) out.add(`${v.id}:${t}`); });
  verbs.forEach(v => itemsOf(v, tenses).forEach(id => out.add(id)));
  return [...out];
}
export const mixVerbs = (progress, atLeast) => FAMILIES.slice(0, openCount(progress, atLeast)).flatMap(f => inFamily(f.id));
export const allSeen = progress => Object.keys(progress).filter(id => isItem(id) && progress[id].seen);
export const dueItems = (progress, today) => allSeen(progress).filter(id => isDue(progress[id], today));
export const weakItems = (progress, n = 999) => weak(progress, allSeen(progress), n);
export const weakVerbs = progress => [...new Set(weakItems(progress).map(id => id.split(':')[0]))];

/** Sentence number to use next for an item. Each answer moves on to the other sentence. */
export const nextSentence = (used, id) => { const { v, t } = parts(id); return (used[id] ?? 0) % v.q[t].length; };

/**
 * Makes a round.
 * @param source { kind:'mix' } | { kind:'verbs', verbs:[ids] } | { kind:'weak' } | { kind:'verb', verb:id }
 */
export function makeRound({ key, name, source, tenses, data, today, seed }) {
  const random = seed ? seeded(seed) : Math.random; let ids;
  if (source.kind === 'verb') ids = itemsOf(VERB.get(source.verb)).flatMap(id => [id, id]);
  else if (source.kind === 'weak') { ids = weakItems(data.progress, ROUND); }
  else {
    const verbs = source.kind === 'mix' ? mixVerbs(data.progress, data.opened) : source.verbs.map(id => VERB.get(id)).filter(Boolean);
    let pool = ordered(seed || source.kind !== 'mix' ? shuffle(verbs, random) : verbs, tenses);
    if (source.kind === 'mix') pool = [...new Set([...pool, ...allSeen(data.progress).filter(id => tenses.includes(id.split(':')[1]))])];
    ids = session(data.progress, pool, { size: ROUND, fresh: 4, today, random });
  }
  if (source.kind === 'verb') ids = shuffle(ids, random);
  if (source.kind === 'mix' && !Object.keys(data.progress).length && tenses.includes('D')) ids = ['go:D', ...ids.filter(id => id !== 'go:D')].slice(0, ROUND);
  const shown = { ...data.used };
  const items = ids.map(id => { const q = nextSentence(shown, id); shown[id] = (shown[id] ?? 0) + 1; return { id, q }; });
  return { key, name, source, tenses, items, first: items.length, at: 0, draft: '', done: !items.length, touched: Date.now() };
}

export const question = item => { const { v, t } = parts(item.id); return { v, t, q: v.q[t][item.q] ?? v.q[t][0] }; };
/** Reads a typed answer: '' when empty, repeated helper words are dropped ("has gone" after "has"). */
export function readAnswer(text, q) {
  const words = tidy(text).split(' ').filter(Boolean), before = tidy(q.before).split(' ').filter(Boolean);
  while (words.length > 1 && before.includes(words[0])) words.shift();
  return words.join(' ');
}
export function isRight(item, given) { const { v, t, q } = question(item); return accepted(v, t, q).includes(given); }

/** Up to four different real forms of the verb with exactly one correct. */
export function options(item) {
  const { v, t, q } = question(item), ok = accepted(v, t, q), random = seeded(item.id + item.q);
  const forms = v.id === 'be' ? ['am', 'are', 'is', 'was', 'were', 'been', 'being', 'be'] : [v.base, v.third, v.past[0], v.part.find(p => !v.past.includes(p)) ?? v.part[0], v.ing];
  const others = shuffle([...new Set(forms)].filter(f => !ok.includes(f)), random).slice(0, 3);
  return shuffle([q.answer, ...others], random);
}

/** Records an answer. The first try counts for review dates; a missed item comes back once, in its other sentence. */
export function answer(run, given, data, today) {
  const item = run.items[run.at]; if (!item || item.given !== undefined) return item;
  item.given = given; item.ok = isRight(item, given); run.draft = ''; run.touched = Date.now();
  if (!item.retry) review(data.progress, item.id, item.ok, today);
  data.used[item.id] = item.q + 1;
  if (!item.ok && !item.retry && !run.items.slice(run.at + 1).some(x => x.id === item.id)) run.items.push({ id: item.id, q: nextSentence(data.used, item.id), retry: true });
  return item;
}
export function next(run) { run.at++; run.touched = Date.now(); if (run.at >= run.items.length) run.done = true; }
export const score = run => { const firsts = run.items.filter(i => !i.retry); return { right: firsts.filter(i => i.ok).length, of: firsts.length, missed: [...new Set(firsts.filter(i => i.ok === false).map(i => i.id))] }; };
export const strongCount = progress => allSeen(progress).filter(id => isStrong(progress[id])).length;
/** 'new', 'weak' (missed and not yet settled), 'learning' or 'strong'. */
export const stateOf = c => { const l = level(c); return l === 'weak' && !c.missed ? 'learning' : l; };
export const total = VERBS.reduce((n, v) => n + itemsOf(v).length, 0);
