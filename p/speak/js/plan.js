// What to practice today, and what to remember about each attempt. Works on the plain saved data.
import { review, due, weak, isDue } from '../../shared/srs.js';
import { today as now } from '../../shared/dates.js';
import { SITUATIONS, phrasesOf, phraseById, own, ownId } from './phrases.js';
export const SET = 6, TRICKY_AT = 2, TRICKY_DONE = 2;
/** Finds built-in phrases and phrases in the person's own lists. */
export function find(data, id) {
  const p = phraseById(id); if (p) return p;
  for (const l of data.lists) { if (!id.startsWith(`x:${l.lang}:`)) continue; const it = l.items.find(i => ownId(l.lang, i.t) === id); if (it) return own(it, l.lang); }
  return null;
}
const known = (data, lang) => [...new Set([...phrasesOf(lang).map(p => p.id), ...data.lists.filter(l => l.lang === lang).flatMap(l => l.items.map(i => ownId(lang, i.t)))])];
/** Six phrases: up to three that are due or shaky, the rest from the next situation with something new. */
export function pickSet(data, lang, today = now(), skip = []) {
  const p = data.progress, ids = known(data, lang).filter(id => !skip.includes(id)), out = [], add = (list, max) => { for (const id of list) if (out.length < max && !out.includes(id)) out.push(id); };
  const topic = SITUATIONS.find(s => phrasesOf(lang, s.id).some(x => !p[x.id]?.seen && !skip.includes(x.id)));
  const fresh = topic ? phrasesOf(lang, topic.id).map(x => x.id).filter(id => !p[id]?.seen && !skip.includes(id)) : [];
  const old = [...due(p, ids, today), ...weak(p, ids, SET).filter(id => p[id].last !== today)];
  add(old, Math.max(SET / 2, SET - fresh.length)); add(fresh, SET); add(old, SET);
  add(ids.filter(id => !p[id]?.seen), SET);
  add(ids.filter(id => p[id]?.seen).sort((a, b) => p[a].last < p[b].last ? -1 : 1), SET);
  return { ids: out, topic: topic && out.some(id => fresh.includes(id)) ? topic.id : '' };
}
/** Today's set for a language, kept until the date changes. */
export function todaySet(data, lang, today = now()) {
  const d = data.daily[lang]; if (d && d.date === today && d.ids.length && d.ids.every(id => find(data, id))) return d;
  data.daily[lang] = { date: today, at: 0, done: {}, ...pickSet(data, lang, today) }; return data.daily[lang];
}
export function moreToday(data, lang, today = now()) { const old = data.daily[lang]?.ids ?? []; data.daily[lang] = { date: today, at: 0, done: {}, ...pickSet(data, lang, today, old) }; return data.daily[lang]; }
export const reviewsWaiting = (data, lang, today = now()) => known(data, lang).filter(id => isDue(data.progress[id], today)).length;

const wordId = (lang, key) => `${lang}:${key}`;
export const tricky = (data, lang) => Object.values(data.words).filter(w => w.lang === lang && w.missed >= TRICKY_AT).sort((a, b) => b.missed - a.missed);
/**
 * Remembers one attempt. Only the first attempt of a day changes when a phrase comes back; later tries are free practice.
 * missed: [{ key, text }]. Returns a function that takes it all back.
 */
export function record(data, { phrase, good, missed = [], today = now() }) {
  const { lang, id } = phrase, card = data.progress[id], was = card ? { ...card } : null, words = missed.map(w => [wordId(lang, w.key), data.words[wordId(lang, w.key)] ? { ...data.words[wordId(lang, w.key)] } : null]);
  if (card?.last !== today) review(data.progress, id, good, today);
  for (const w of missed) { const k = wordId(lang, w.key); data.words[k] ??= { lang, key: w.key, text: w.text, missed: 0, hits: 0, from: phrase.text, sound: phrase.sound, mean: phrase.mean }; data.words[k].missed++; data.words[k].hits = 0; }
  return () => { if (was) data.progress[id] = was; else delete data.progress[id]; for (const [k, v] of words) if (v) data.words[k] = v; else delete data.words[k]; };
}
/** One try in the tricky-word drill. Two good tries retire the word. Returns true when it is retired. */
export function drill(data, word, good) {
  const k = wordId(word.lang, word.key), w = data.words[k]; if (!w) return false;
  if (!good) { w.hits = 0; return false; }
  if (++w.hits < TRICKY_DONE) return false; delete data.words[k]; return true;
}
