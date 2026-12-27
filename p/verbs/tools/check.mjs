// Checks every verb and every sentence. Run: node p/verbs/tools/check.mjs
import { VERBS, FAMILIES, slots, accepted, lookup, falseRegular, isIrregular } from '../js/verbs.js';
import { signals, reason } from '../js/explain.js';
const bad = [], no = (ok, m) => ok || bad.push(m), seen = new Map(); let count = 0;
no(new Set(VERBS.map(v => v.id)).size === VERBS.length, 'two verbs share an id');
for (const v of VERBS) {
  no(/^[a-z]+(-[a-z]+)?$/.test(v.id), v.id + ': id'); no(FAMILIES.some(f => f.id === v.family), v.id + ': unknown family'); no(v.meaning.length > 5, v.id + ': meaning');
  no(v.ing.endsWith('ing'), v.id + ': -ing form'); no(v.third.endsWith('s'), v.id + ': he/she/it form');
  for (const s of slots(v)) no(/^[a-z]+$/.test(s.form), `${v.id}: odd form "${s.form}"`);
  if (v.family === 'ed') no(v.past.length === 1 && v.past[0] === v.part[0] && v.past[0].endsWith('ed'), v.id + ': not regular');
  if (v.family === 'same') no(v.past[0] === v.base && v.part[0] === v.base, v.id + ': changes');
  for (const [t, list] of Object.entries(v.q)) {
    no(list.length === 2 || (t === 'G' && !list.length), `${v.id} ${t}: ${list.length} sentences`);
    for (const q of list) {
      count++; const full = q.before + q.answer + q.after, where = `${v.id} ${t}: ${full}`, rest = (q.before + '____' + q.after).toLowerCase();
      const right = v.id === 'be' ? { P: ['am', 'are', 'is'], D: v.past, H: v.part, G: [v.ing], W: [v.base] }[t] : { P: [v.base, v.third], D: v.past, H: v.part, G: [v.ing], W: [v.base] }[t];
      no(right.includes(q.answer), 'wrong form. ' + where);
      no(!/[\[\]_|]/.test(q.before + q.after), 'more than one gap. ' + where);
      no(/[.!?]"?$/.test(full.trim()) && /^["A-Z]/.test(full) && !/ {2}/.test(full), 'punctuation. ' + where);
      for (const s of slots(v)) no(!new RegExp(`(^|[^a-z])${s.form}([^a-z]|$)`).test(rest) || v.id === 'be' && !accepted(v, t, q).includes(s.form) || v.id === 'have' && s.form !== q.answer || v.id === 'do' && s.form !== q.answer, `contains "${s.form}". ` + where);
      no(!seen.has(full), 'repeated. ' + where); seen.set(full, 1);
      const s = signals(t, q); if ('HGW'.includes(t)) no(s.help, 'no helper verb before the gap. ' + where); if ('PDG'.includes(t)) no(s.time, 'no time signal. ' + where);
      no(!/null|undefined|“”/.test(reason(v, t, q)), 'bad reason. ' + where);
      // Subject check for the present simple: -s after one person or thing, plain form otherwise.
      if (t === 'P' && v.id !== 'be') { const tag = /, (doesn't|does|don't|do) (he|she|it|they|we)\?$/.exec(q.after); if (tag) no(/^does/.test(tag[1]) === (q.answer === v.third), 'tag does not match. ' + where); }
      if (t === 'P') no(!/\b(team|family|class|crowd|police) $/i.test(q.before), 'group noun. ' + where);
    }
  }
  for (const s of slots(v)) no(lookup(s.form).verbs.includes(v), `lookup of ${s.form} misses ${v.id}`);
  if (isIrregular(v)) for (const f of falseRegular(v)) no(lookup(f).verbs.length, `lookup of ${f} is empty`);
}
for (const f of FAMILIES) no(VERBS.some(v => v.family === f.id), 'empty family ' + f.id);
console.log(`${VERBS.length} verbs, ${VERBS.filter(isIrregular).length} irregular, ${count} sentences`); console.log(bad.length ? bad.length + ' problems\n' + bad.join('\n') : 'All good'); process.exitCode = bad.length ? 1 : 0;
// Stories: known verbs, real forms, no repeats.
const { STORIES, storyParts } = await import('../js/stories.js'); const { VERB } = await import('../js/verbs.js'); const wrongStories = [];
for (const s of STORIES) { const v = VERB.get(s.id); if (!v || !isIrregular(v)) { wrongStories.push(s.id + ': not an irregular verb here'); continue; } const f = storyParts(s.text).filter(p => p.form); if (f.length < 2) wrongStories.push(s.id + ': too few forms'); for (const p of f) if (!slots(v).some(x => x.form === p.text)) wrongStories.push(`${s.id}: "${p.text}" is not a form`); }
if (new Set(STORIES.map(s => s.id)).size !== STORIES.length) wrongStories.push('a story verb repeats');
console.log(`${STORIES.length} stories`, wrongStories.length ? wrongStories : 'all good'); if (wrongStories.length) process.exitCode = 1;
