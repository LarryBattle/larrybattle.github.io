// Turns the readable verb data into objects, and answers questions about forms. No page code here,
// so the checker in tools/ can use it too.
import a from './verb-data-1.js';
import b from './verb-data-2.js';
import c from './verb-data-3.js';
import d from './verb-data-4.js';

/** Families in the order the practice mix opens them. */
export const FAMILIES = [
  { id: 'solo', name: 'Rule breakers', pattern: 'go, went, gone', tip: 'Every form is different and there is no pattern, so learn these one by one. They are among the most used verbs in English.' },
  { id: 'pair', name: 'One change', pattern: 'make, made, made', tip: 'The past and the participle are the same word. Learn one new form and you know both.' },
  { id: 'same', name: 'No change', pattern: 'cut, cut, cut', tip: 'All three forms are spelled the same. The rest of the sentence shows the time. Only he/she/it adds an s: he cuts now, he cut it yesterday.' },
  { id: 'sing', name: 'I, A, U', pattern: 'sing, sang, sung', tip: 'The vowel steps from i to a to u. The a form stands alone (I sang). The u form needs have, has or had (I have sung).' },
  { id: 'ought', name: 'Ought and aught', pattern: 'think, thought, thought', tip: 'Both past forms end in the same sound. Verbs with an a in them, teach and catch, use -aught. The others use -ought.' },
  { id: 'ed', name: 'Regular', pattern: 'play, played, played', tip: 'Add -ed for both forms. After e add only d (danced). After a consonant and y, change y to i (tried).' },
  { id: 'kept', name: 'Short e, then t', pattern: 'keep, kept, kept', tip: 'The long ee or ea sound becomes a short e, and the word ends in a t sound.' },
  { id: 'taken', name: 'Ends in -en', pattern: 'take, took, taken', tip: 'The participle ends in -en or -n. If you hear that ending, the sentence needs have, has or had.' },
  { id: 'broke', name: 'O, then -en', pattern: 'break, broke, broken', tip: 'The past has an o, and the participle is usually the past plus -n or -en: broke, broken. Got and gotten work the same way.' },
  { id: 'grew', name: 'Ew, then -wn', pattern: 'grow, grew, grown', tip: 'The past ends in -ew and the participle ends in -wn: flew, flown. Never say "growed" or "knowed".' },
  { id: 'found', name: 'I to ou', pattern: 'find, found, found', tip: 'The long i becomes ou, and both past forms match.' },
  { id: 'sent', name: 'D to t', pattern: 'send, sent, sent', tip: 'The last d becomes a t. Both past forms match.' },
  { id: 'fed', name: 'Long e to short e', pattern: 'feed, fed, fed', tip: 'Only the vowel gets shorter. Both past forms match.' },
  { id: 'paid', name: 'Aid and old', pattern: 'pay, paid, paid', tip: 'Three verbs change to -aid (paid, laid, said) and two to -old (sold, told).' },
  { id: 'stuck', name: 'I to u', pattern: 'stick, stuck, stuck', tip: 'The vowel becomes u, or o in won, and both past forms match. There is no a form as in sang.' },
  { id: 'drove', name: 'I, O, I', pattern: 'drive, drove, driven', tip: 'The past takes an o. The participle goes back to i and adds -en, and it is said with a short i.' },
  { id: 'wore', name: 'Ore and orn', pattern: 'wear, wore, worn', tip: 'The past ends in -ore. The participle ends in -orn, or -orne in borne.' },
  { id: 'came', name: 'There and back', pattern: 'come, came, come', tip: 'The participle goes back to the first form: I came, I have come. This is why "I have came" and "I have ran" are mistakes.' },
  { id: 'twoway', name: 'Two correct pasts', pattern: 'learn, learned or learnt', tip: 'Two spellings are both correct, often one more American and one more British. Pick one and keep to it.' },
  { id: 'shown', name: 'Regular past, -n participle', pattern: 'show, showed, shown', tip: 'The past is regular. The participle often ends in -n, and the -ed form is also accepted.' },
];

export const TENSES = [
  { id: 'P', key: 'present', name: 'Present simple', form: 'base or -s form', use: 'habits and facts', era: 'present' },
  { id: 'D', key: 'past', name: 'Past simple', form: 'past form', use: 'finished at a known past time', era: 'past' },
  { id: 'H', key: 'perfect', name: 'Present perfect', form: 'past participle', use: 'the past, linked to now', era: 'bridge' },
  { id: 'G', key: 'continuous', name: 'Continuous', form: '-ing form', use: 'in progress', era: 'present' },
  { id: 'W', key: 'future', name: 'Future with will', form: 'base form', use: 'later', era: 'future' },
];
export const TENSE = Object.fromEntries(TENSES.map(t => [t.id, t]));

const split = s => s.trim().split('/').map(x => x.trim()).filter(Boolean);
export function parse(text) {
  const out = []; let v;
  for (const raw of text.split('\n')) {
    const line = raw.trim(); if (!line) continue;
    if (line[0] === '#') {
      const [id, base, third, past, part, ing, family, meaning, note = '', also = ''] = line.slice(1).split('|').map(s => s.trim());
      v = { id, base, third, past: split(past), part: split(part), ing, family, meaning, note, also: also ? also.split(';').map(x => x.split('=').map(y => y.trim())) : [], q: { P: [], D: [], H: [], G: [], W: [] } };
      out.push(v);
    } else {
      const m = /^([PDHGW]) (.*)\[([^\]]+)\](.*)$/.exec(line); if (!m) throw Error('Bad line: ' + line);
      v.q[m[1]].push({ before: m[2], answer: m[3], after: m[4] });
    }
  }
  return out;
}
export const VERBS = [a, b, c, d].flatMap(parse).sort((x, y) => x.base < y.base ? -1 : x.base > y.base ? 1 : x.id < y.id ? -1 : 1);
export const VERB = new Map(VERBS.map(v => [v.id, v]));
export const inFamily = id => VERBS.filter(v => v.family === id);
export const familyOf = v => FAMILIES.find(f => f.id === v.family);
export const isIrregular = v => v.family !== 'ed';
/** Item ids look like "go:D": one verb in one tense. */
export const itemsOf = (v, tenses = 'PDHGW') => TENSES.filter(t => tenses.includes(t.id) && v.q[t.id].length).map(t => `${v.id}:${t.id}`);
export const isItem = id => { const [v, t] = String(id).split(':'); return Object.hasOwn(TENSE, t) && !!VERB.get(v)?.q[t].length; };

/** Every answer that is right for this question. */
export function accepted(v, tense, q) {
  if (v.id === 'be') return [q.answer];
  return tense === 'D' ? v.past : tense === 'H' ? v.part : [q.answer];
}
/** What each form of a verb is, for lookup and for explaining a wrong choice. */
export function slots(v) {
  const out = [], add = (form, slot) => out.push({ form, slot });
  add(v.base, 'base form'); add(v.third, 'he/she/it form'); v.past.forEach(f => add(f, 'past')); v.part.forEach(f => add(f, 'past participle')); add(v.ing, '-ing form');
  v.also.forEach(([f, why]) => add(f, why)); return out;
}
/** A false regular form such as "goed", so lookup and feedback can name the mistake. */
export const falseRegular = v => {
  const x = v.base, y = /e$/.test(x) ? x + 'd' : /[^aeiou]y$/.test(x) ? x.slice(0, -1) + 'ied' : x + 'ed', dbl = /[^aeiou][aeiou][bdgmnprt]$/.test(x) ? x + x.at(-1) + 'ed' : '';
  const real = new Set(slots(v).map(s => s.form)); return [y, dbl].filter(f => f && !real.has(f));
};
export const tidy = s => String(s).toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z' -]/g, ' ').replace(/\s+/g, ' ').trim();

const index = new Map(), wrong = new Map();
const put = (map, k, v) => map.has(k) ? map.get(k).add(v) : map.set(k, new Set([v]));
for (const v of VERBS) { for (const s of slots(v)) put(index, s.form, v.id); if (isIrregular(v)) for (const f of falseRegular(v)) put(wrong, f, v.id); }
for (const [k, id] of [['brang', 'bring'], ['brung', 'bring'], ['thunk', 'think'], ['layed', 'lay'], ['payed', 'pay'], ['tooken', 'take'], ['boughten', 'buy'], ['snuk', 'sneak']]) put(wrong, k, id);
/**
 * Finds verbs from any form. "went", "have gone" and "to go" all find go.
 * kind: 'exact', 'mistake' (goed), 'start' (first letters) or 'none'.
 */
export function lookup(text, max = 12) {
  let q = tidy(text); if (!q) return { q: '', kind: 'empty', verbs: [] };
  const words = q.split(' '); if (!index.has(q) && words.length > 1) q = [...words].reverse().find(w => index.has(w) || wrong.has(w)) ?? words.at(-1);
  if (index.has(q)) return { q, kind: 'exact', verbs: [...index.get(q)].map(id => VERB.get(id)).sort((x, y) => (y.base === q) - (x.base === q)) };
  if (wrong.has(q)) return { q, kind: 'mistake', verbs: [...wrong.get(q)].map(id => VERB.get(id)) };
  const near = VERBS.filter(v => slots(v).some(s => s.form.startsWith(q)));
  return { q, kind: near.length ? 'start' : 'none', verbs: near.sort((x, y) => y.base.startsWith(q) - x.base.startsWith(q)).slice(0, max) };
}
/** "past and past participle" for one form of one verb. */
export const roles = (v, form) => {
  const list = [...new Set(slots(v).filter(s => s.form === form).map(s => s.slot))];
  return list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' and ' + list.at(-1);
};
export const three = v => [v.base, v.past.join(' or '), v.part.join(' or ')];
