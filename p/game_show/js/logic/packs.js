// Question packs people write themselves: checking, and reading cells pasted from a spreadsheet.
export const MAX = { q: 300, o: 120, h: 160, w: 300, title: 60, pack: 200 };
export const COLUMNS = ['Question', 'Right answer', 'Wrong answer', 'Wrong answer', 'Wrong answer', 'Explanation', 'Hint'];
const names = ['Right answer', 'Wrong answer 1', 'Wrong answer 2', 'Wrong answer 3'];
export const same = s => String(s ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
/** Everything that stops a question from being played, in plain words. Empty when it is fine. */
export function problems({ q, o = [], w = '', h = '' }) {
  const out = [];
  if (!same(q)) out.push('The question is empty.'); else if (q.length > MAX.q) out.push(`The question is longer than ${MAX.q} characters.`);
  const seen = new Map();
  names.forEach((name, i) => {
    const key = same(o[i]); if (!key) return out.push(`${name} is empty.`);
    if (o[i].length > MAX.o) out.push(`${name} is longer than ${MAX.o} characters.`);
    if (seen.has(key)) out.push(`${name} is the same as ${seen.get(key).toLowerCase()} ("${o[i].trim().slice(0, 40)}").`); else seen.set(key, name);
  });
  if (w.length > MAX.w) out.push(`The explanation is longer than ${MAX.w} characters.`);
  if (h.length > MAX.h) out.push(`The hint is longer than ${MAX.h} characters.`);
  return out;
}
/** Splits spreadsheet text into rows of cells. Handles quoted cells that hold tabs, line breaks or "" quotes. */
export function cells(text) {
  const s = String(text).replace(/\r\n?/g, '\n'), rows = [], quoted = /"((?:[^"]|"")*)"(?=\t|\n|$)/y; let row = [], i = 0, line = 1, start = 1;
  while (i <= s.length) {
    let cell; quoted.lastIndex = i; const m = s[i] === '"' ? quoted.exec(s) : null;
    if (m) { cell = m[1].replace(/""/g, '"'); line += (m[0].match(/\n/g) ?? []).length; i += m[0].length; }
    else { let j = i; while (j < s.length && s[j] !== '\t' && s[j] !== '\n') j++; cell = s.slice(i, j); i = j; }
    row.push(cell.replace(/\s+/g, ' ').trim());
    if (s[i] === '\t') { i++; continue; }
    if (row.some(Boolean)) rows.push({ line: start, cells: row });
    row = []; i++; line++; start = line;
  }
  return rows;
}
/** { good: [question], bad: [{ line, text, why: [..] }] }. `have` holds questions already in the pack. */
export function readPaste(text, have = []) {
  const good = [], bad = [], known = new Map(have.map(q => [same(q.q), 'one already in this pack']));
  cells(text).forEach(({ line, cells: c }, n) => {
    if (!n && /^questions?$/i.test(c[0])) return; // a heading row
    const fail = (...why) => bad.push({ line, text: c.filter(Boolean).join(' / ').slice(0, 80), why });
    if (c.length === 1) return fail('There is only one cell. Copy cells from a spreadsheet, or put a Tab between the parts.');
    while (c.length > 7 && !c.at(-1)) c.pop();
    if (c.length > 7) return fail(`There are ${c.length} cells, but the most is 7.`);
    const q = { q: c[0], o: [1, 2, 3, 4].map(i => c[i] ?? ''), w: c[5] ?? '', h: c[6] ?? '' }, why = problems(q), key = same(q.q);
    if (key && known.has(key)) why.push(`This question is the same as ${known.get(key)}.`);
    if (key && !known.has(key)) known.set(key, `the one on line ${line}`);
    why.length ? fail(...why) : good.push(q);
  });
  return { good, bad };
}
const safe = s => /["\t\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
/** The same columns the paste box reads, so a pack can go back into a spreadsheet. */
export const toSheet = pack => [COLUMNS, ...pack.qs.map(q => [q.q, ...q.o, q.w, q.h])].map(r => r.map(safe).join('\t')).join('\n');
export const ready = pack => pack.qs.filter(q => !problems(q).length);
