// Comparing what was typed with the word, and hiding the word inside its sentence. Pure functions.
export const straight = s => s.normalize('NFC').replace(/[\u2018\u2019\u02bc\u0060\u00b4]/g, "'").replace(/[\u2010\u2011]/g, '-').replace(/[\u200b-\u200d\u2060\ufeff\u00ad]/g, '');
const base = ch => ch.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const plainText = s => straight(s).trim().replace(/\s+/g, ' ');

/**
 * Lines the two up letter by letter.
 * missed: places in the word that went wrong. typed: what was written, each letter marked ok or not.
 * steps: what happened, for the explanation.
 */
export function align(typed, word) {
  const a = [...typed], b = [...word], x = a.map(base), y = b.map(base), n = a.length, m = b.length;
  // Costs are in hundredths. A changed letter costs a little more, so "agane" for "again" reads as a missing i and an extra e.
  const GAP = 100, SUB = 102, SWAP = 101, d = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => i ? j ? 0 : i * GAP : j * GAP));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    d[i][j] = Math.min(d[i - 1][j - 1] + (x[i - 1] !== y[j - 1] ? SUB : 0), d[i - 1][j] + GAP, d[i][j - 1] + GAP);
    if (i > 1 && j > 1 && x[i - 1] === y[j - 2] && x[i - 2] === y[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + SWAP);
  }
  const missed = new Set(), marks = a.map(ch => ({ ch, ok: true })), steps = []; let i = n, j = m;
  while (i || j) {
    if (i && j && x[i - 1] === y[j - 1] && d[i][j] === d[i - 1][j - 1]) { i--; j--; continue; }
    if (i > 1 && j > 1 && x[i - 1] === y[j - 2] && x[i - 2] === y[j - 1] && d[i][j] === d[i - 2][j - 2] + SWAP) { steps.push({ type: 'swap', right: b[j - 2] + b[j - 1], wrong: a[i - 2] + a[i - 1] }); missed.add(j - 1).add(j - 2); marks[i - 1].ok = marks[i - 2].ok = false; i -= 2; j -= 2; continue; }
    if (i && j && d[i][j] === d[i - 1][j - 1] + SUB) { steps.push({ type: 'change', right: b[j - 1], wrong: a[i - 1] }); missed.add(j - 1); marks[i - 1].ok = false; i--; j--; continue; }
    if (j && d[i][j] === d[i][j - 1] + GAP) {
      const k = j - 1, twin = y[k - 1] === y[k] ? k - 1 : y[k + 1] === y[k] ? k + 1 : -1;
      missed.add(k); if (twin >= 0) missed.add(twin);
      steps.push({ type: 'missing', index: k, right: b[k], double: twin >= 0 }); j--; continue;
    }
    steps.push({ type: 'extra', wrong: a[i - 1], double: x[i - 1] === x[i - 2] || x[i - 1] === x[i] }); marks[i - 1].ok = false;
    // An extra letter has no place of its own in the word, so point at the letter it doubled, or the one before it.
    missed.add(j < m && x[i - 1] === y[j] ? j : Math.max(0, j - 1)); i--;
  }
  return { missed: [...missed].sort((p, q) => p - q), typed: marks, steps: steps.reverse(), distance: Math.round(d[n][m] / 100) };
}
const name = ch => ch === "'" ? 'an apostrophe' : ch === '-' ? 'a hyphen' : ch === ' ' ? 'a space' : `\u201c${ch}\u201d`;
export function explain({ steps, distance }, word, typed) {
  if (!typed) return ''; if (distance > Math.max(2, [...word].length / 2)) return 'Take it one part at a time.';
  return steps.slice(0, 3).map(s => s.type === 'swap' ? `Swap two letters: \u201c${s.right}\u201d, not \u201c${s.wrong}\u201d.`
    : s.type === 'change' ? `It needs ${name(s.right)}, not ${name(s.wrong)}.`
      : s.type === 'missing' ? s.double ? `The \u201c${s.right}\u201d is doubled: ${s.right}${s.right}.` : `Missing: ${name(s.right)}.`
        : s.double ? `There is one \u201c${s.wrong}\u201d too many.` : `Extra: ${name(s.wrong)}.`).join(' ');
}
/** Capitals and accents are pointed out but do not make an answer wrong; apostrophes and hyphens do. */
export function mark(typedRaw, wordRaw, alike = []) {
  const typed = plainText(typedRaw), word = plainText(wordRaw), r = align(typed, word), right = r.distance === 0;
  let note = '';
  if (right && typed !== word) {
    const accents = typed.toLowerCase() !== word.toLowerCase(), capitals = [...typed].some((ch, i) => { const w = [...word][i]; return w !== w?.toLowerCase() && ch === ch.toLowerCase(); });
    note = [accents && 'This word is written with an accent.', capitals && 'This word needs a capital letter.'].filter(Boolean).join(' ');
  }
  const other = !right && alike.find(w => plainText(w).toLowerCase() === typed.toLowerCase());
  return { right, note, ...r, why: other ? `\u201c${other}\u201d sounds the same, but it is a different word.` : right ? '' : explain(r, word, typed) };
}
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const BLANK = '_____';
/** The sentence with the word taken out, including longer forms such as "cats" for "cat". */
export function mask(sentence, word) {
  const s = straight(sentence), w = esc(plainText(word)); if (!w) return s;
  const letters = "[\\p{L}\\p{M}]", whole = new RegExp(`(^|[^\\p{L}\\p{M}])${w}(?!${letters})`, 'giu'); let out = s.replace(whole, '$1' + BLANK);
  if ([...word].length > 2) out = out.replace(new RegExp(`[\\p{L}\\p{M}'-]*${w}[\\p{L}\\p{M}'-]*`, 'giu'), BLANK);
  return out;
}
