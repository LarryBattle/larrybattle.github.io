// Signal words: the parts of a sentence that decide the tense. Used to point them out after an
// answer, and by tools/check.mjs to prove that every sentence really has them.
const TIME = {
  P: [
    /, (?:doesn't|don't|isn't|aren't|does|do) (?:he|she|it|they|we|you|I)\?$/,
    /\bbut (?:I|we|they|his|her|its) ?(?:\w+ )?(?:don't|doesn't|do|does)\b/,
    /\b[Tt]hese days\b/, /\bright now\b/, /\b(?:If|When)\b(?=.*\bwill\b)/,
  ],
  D: [/\byesterday\b/i, /\blast (?:night|week|weekend|month|year|summer|winter|spring|fall|Friday)\b/, /\b(?:(?:an?|two|three|five|ten|twenty|forty|fifty|sixty|seventy|eighty|hundred|hundreds|millions of|long|two hundred|a hundred) )*(?:minutes?|moment|hours?|days|weeks|years|century|long) ago\b/, /\blong ago\b/, /\bin 1\d\d\d\b/, /\bwhen (?:he|she|I|they|we) (?:was|were)\b/],
  H: [/\bsince\b[^.!?,]*/, /\bfor (?:a|an|two|three|forty|two hundred) (?:century|hours?|weeks?|days|years|winters|hundred years)\b/, /\b(?:already|just|yet|ever|never|always|so far|before|again)\b/, /\b(?:once|twice|(?:two|three|four|six|ten) times)\b/],
  G: [/\bright now\b/, /\bat the moment\b/i, /^(?:Look|Listen|Shh|Stop|Hurry|Quick|Careful|Help|Hush|Ouch|Ow|Yes|Quiet)\b[^!.,?]*[!.,?]/, /\bfor (?:weeks|years)\b/, /\bsince [A-Z]?\w+(?: \w+)?/, /\bthese days\b/],
  W: [/\btomorrow(?: morning)?\b/, /\btonight\b/, /\bsoon\b/, /\bone day\b/i, /\bnext(?: \w+)?\b/, /\bin (?:a|one|two|five|ten) minutes?\b/, /\b(?:when|if|until|after|before|while)\b/i],
};
const HELP = { H: /\b(?:have|has|had)\b(?=(?: (?:I|you|she|he|it|we|they|the|a|an|your|anyone|doctor|mail|not|never|already|just|always|ever))*\s*$)/i, G: /\b(?:am|is|are|was|were|been)\b(?=(?: (?:I|you|she|he|it|we|they|the|a|little|boy|pilot|not|slowly))*\s*$)/i, W: /\b(?:will)\b(?=(?: (?:I|you|she|he|it|we|they|the|people|tickets|not|never|soon))*\s*$)/i };

/** Finds what decides the tense: { help, time } as [start, end] places in `before + GAP + after`. */
export function signals(tense, q) {
  const text = q.before + '____' + q.after, find = r => { const m = r.exec(text); return m && [m.index, m.index + m[0].length]; };
  const h = HELP[tense]?.exec(q.before), help = h ? [h.index, h.index + h[0].length] : null;
  let time = null; for (const r of TIME[tense]) if ((time = find(r))) break;
  if (time && help && time[0] < help[1] && help[0] < time[1]) time = null;
  if (time && time[0] < q.before.length + 4 && time[1] > q.before.length) time = null;
  return { text, help, time };
}
/** The sentence as pieces for display: [{ text, kind: '' | 'signal' | 'gap' }]. */
export function pieces(tense, q, show) {
  const { text, help, time } = signals(tense, q), at = q.before.length, cuts = [[at, at + 4, 'gap']];
  if (show) for (const s of [help, time]) if (s) cuts.push([...s, 'signal']);
  cuts.sort((a, b) => a[0] - b[0]); const out = []; let i = 0;
  for (const [s, e, kind] of cuts) { if (s > i) out.push({ text: text.slice(i, s), kind: '' }); out.push({ text: text.slice(s, e), kind }); i = e; }
  if (i < text.length) out.push({ text: text.slice(i), kind: '' }); return out;
}
/** Where the action sits: 'past', 'bridge', 'present' or 'future'. */
export const eraOf = tense => ({ P: 'present', D: 'past', H: 'bridge', G: 'present', W: 'future' })[tense];
/** One or two plain sentences on why the answer is right. */
export function reason(v, tense, q) {
  const { text, help, time } = signals(tense, q), cut = s => s && text.slice(...s).replace(/^, /, '').replace(/[,.!?]$/, '').trim(), t = cut(time), h = cut(help), a = q.answer;
  if (tense === 'D') return `“${t}” puts the action at a finished time in the past, so use the past form: ${a}.`;
  if (tense === 'H') return `“${h}” comes before the gap, so use the past participle: ${a}.` + (t ? ` “${t}” links the past to now.` : ' The result matters now.');
  if (tense === 'G') return h === 'been' ? `After “been”, use the -ing form: ${a}. The action started before now and has not stopped.` : `“${h}”${t ? ` and “${t}” show` : ' shows'} that this is in progress, so use the -ing form: ${a}.`;
  if (tense === 'W') return `After “will”, always use the base form: ${a}.` + (t ? ` “${t}” points to later.` : '');
  const third = a === v.third && a !== v.base;
  const why = /^(If|When)$/.test(t) ? `After “${t.toLowerCase()}”, English uses the present even for a later time.` : /n't (he|she|it|they|we|you|I)$|^(do|does) /.test(t) ? `“${t}?” at the end repeats a present verb.` : /^but/.test(t) ? `“${t}” is in the present, so the first half is too.` : `“${t}” means this is true now.`;
  return v.id === 'be' ? `${why} The form that goes with this subject is ${a}.` : `${why} ` + (third ? `The subject is one person or thing (he, she or it), so use the -s form: ${a}.` : `The subject is not he, she or it, so use the plain form: ${a}.`);
}
/** A short comment on a wrong answer. */
export function mistake(v, tense, q, given, helpers) {
  const { slots, falseRegular } = helpers, mine = [...new Set(slots(v).filter(s => s.form === given).map(s => s.slot))];
  if (falseRegular(v).includes(given)) return `“${given}” is not used. This verb is irregular.`;
  if (!mine.length) return `“${given}” is not a form of ${v.base}.`;
  if (v.id === 'be') return `“${given}” does not fit this subject or time.`;
  if (mine.includes('past participle') && !mine.includes('past') && tense !== 'H') return `“${given}” is the past participle. It needs have, has or had before it.`;
  if (mine.includes('past') && !mine.includes('past participle') && tense === 'H') return `“${given}” is the past form. It stands alone, without have or has.`;
  if (given === v.ing) return `“${given}” needs a form of be before it, such as is or are.`;
  return `“${given}” is the ${mine.join(' and ')} of ${v.base}.`;
}
