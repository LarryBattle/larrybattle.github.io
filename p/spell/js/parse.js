// Turns pasted text into words. Accepts lines, commas, semicolons, tabs, numbered lists and "word - meaning".
import { straight } from './check.js';
export const MAX_WORDS = 200, MAX_LETTERS = 45, MAX_SENTENCE = 200;
const PART = "'?[\\p{L}\\p{M}]+(?:['-][\\p{L}\\p{M}]+)*'?", WORD = new RegExp(`^${PART}(?: ${PART}){0,4}$`, 'u');
export const isWord = w => typeof w === 'string' && w.length <= MAX_LETTERS && WORD.test(w);
const unquote = s => s.replace(/^["\u201c\u201d](.*)["\u201c\u201d]$/s, '$1').replace(/^'(.*)'$/s, '$1');
/** Trims, straightens quotes, and drops marks around the word but keeps apostrophes, hyphens and accents. */
export const tidy = s => unquote(straight(s).trim()).replace(/^[\s.,;:!?*\u2022"()[\]]+|[\s.,;:!?*"()[\]]+$/g, '').replace(/\s+/g, ' ');
const tidyNote = s => unquote(straight(s).replace(/\s+/g, ' ').trim()).slice(0, MAX_SENTENCE);
const count = s => s.trim() ? s.trim().split(/\s+/).length : 0;
const BULLET = /^\s*(?:\[[ x]?\]\s*|[-*\u2022\u25e6\u2013\u2014]\s+|#?\(?\d{1,3}\s*[.):\]]\s*|#?\d{1,3}\s+(?=\p{L})|\(?[a-z][.)]\s+(?=\p{L}))+/iu;
const DASH = /\s+[-\u2013\u2014]+\s+|\s*[\u2013\u2014]\s*|\s*:\s+|\s*=\s*/;

function cells(line, sep) { // splits on sep, but not inside "quotes"
  const out = ['']; let q = false;
  for (const ch of line) { if (ch === '"') { q = !q; out[out.length - 1] += ch; } else if (!q && sep.includes(ch)) out.push(''); else out[out.length - 1] += ch; }
  return out.map(x => x.trim()).filter(Boolean);
}
function entry(piece) { // "word", "word - meaning", "word (meaning)"
  const p = piece.replace(BULLET, '').trim(), paren = /^([^()]+?)\s*\((.+)\)\s*$/.exec(p);
  if (paren && isWord(tidy(paren[1]))) return [{ w: tidy(paren[1]), s: tidyNote(paren[2]) }];
  const m = DASH.exec(p);
  if (m && isWord(tidy(p.slice(0, m.index)))) {
    const all = p.split(/\s+[-\u2013\u2014]+\s+/); if (all.length > 2 && all.every(x => count(x) === 1)) return all.map(w => ({ w: tidy(w), s: '' }));
    return [{ w: tidy(p.slice(0, m.index)), s: tidyNote(p.slice(m.index + m[0].length)) }];
  }
  return [{ w: tidy(p), s: '' }];
}
/**
 * @param spaces 'auto' splits rows of four or more words, and a single row of three or more. 'yes' always splits, 'no' never.
 * @returns { words:[{w,s}], skipped:[text], repeats:number, title, tooMany:boolean }
 */
export function parse(text, { spaces = 'auto', lower = false } = {}) {
  let src = straight(String(text ?? '').slice(0, 60000)).replace(/\r\n?|[\u2028\u2029\v\f]/g, '\n').replace(/\u00a0/g, ' ');
  if (/^\s*\{/.test(src)) try { const o = JSON.parse(src); if (Array.isArray(o.words)) src = o.words.map(x => typeof x === 'string' ? x : x?.w ?? '').join('\n'); } catch { }
  const sourceLines = [];
  const lines = src.split('\n').flatMap((l, index) => {
    const pieces = /(?:^|\s)\(?\d{1,3}[.)]\s*\p{L}.*\s\(?\d{1,3}[.)]\s*\p{L}/u.test(l) ? l.split(/\s+(?=\(?\d{1,3}[.)]\s*\p{L})/u) : [l];
    return pieces.map(p => p.trim()).filter(p => {
      if (!p) return false;
      sourceLines.push(index);
      return true;
    });
  });
  const found = [], skipped = [], skippedLines = []; let title = '';
  for (const [n, raw] of lines.entries()) {
    const collect = (...items) => { for (const item of items) found.push({ ...item, line: sourceLines[n] }); };
    const numbered = BULLET.test(raw), line = raw.replace(BULLET, '').trim(); if (!line) continue;
    const heading = n === 0 && lines.length > 1 && !numbered && (/:$/.test(line) || (/\b(?:spelling|words|list|week|unit|lesson)\b/i.test(line) && count(line) > 1 && !/[,;\t]/.test(line) && !DASH.test(line)));
    if (heading) { title = line.replace(/[:\s]+$/, '').slice(0, 60); continue; }
    // "word<separator>a sentence of three or more words" is one entry, commas and all.
    const lead = /^("[^"]+"|[^,;\t]+?)\s*[,;\t]\s*(.+)$/s.exec(line), dash = DASH.exec(line);
    const several = /[,;\t]\s*[\p{L}\p{M}'-]+(?: [\p{L}\p{M}'-]+)?\s+[-\u2013\u2014:=]\s+/u.test(line);
    if (lead && !several && isWord(tidy(lead[1])) && !DASH.test(lead[1]) && count(lead[1]) < 4) {
      const next = cells(lead[2], ',;\t')[0] ?? '';
      if (count(next) >= 3 && !DASH.test(next)) { collect({ w: tidy(lead[1]), s: tidyNote(lead[2]) }); continue; }
    }
    const beforeDash = dash ? line.slice(0, dash.index) : '';
    if (dash && !several && !/[,;\t]/.test(beforeDash) && isWord(tidy(beforeDash))) { collect(...entry(line)); continue; }
    const sep = line.includes(';') && several ? ';\t' : ',;\t', parts = cells(line, sep);
    for (const p of parts) {
      const c = count(p), plain = !DASH.test(p) && !/[()]/.test(p) && !/^".*"$/.test(p);
      const split = plain && c > 1 && (spaces === 'yes' || (spaces === 'auto' && parts.length === 1 && !/[.!?]$/.test(p) && (c > 3 || (c > 2 && lines.length === 1))));
      if (split) collect(...p.split(/\s+/).map(w => ({ w: tidy(w), s: '' }))); else collect(...entry(p));
    }
  }
  const seen = new Map(); let repeats = 0;
  for (const x of found) {
    if (!x.w) continue; if (lower) x.w = x.w === 'I' || /^I'/.test(x.w) ? x.w : x.w.toLowerCase();
    if (!isWord(x.w)) { skippedLines.push(x.line); skipped.push(x.w.slice(0, 60)); continue; }
    delete x.line;
    const k = x.w.toLowerCase(), old = seen.get(k); if (old) { repeats++; if (!old.s) old.s = x.s; } else seen.set(k, x);
  }
  const words = [...seen.values()]; return { words: words.slice(0, MAX_WORDS), skipped, skippedLines, repeats, title, tooMany: words.length > MAX_WORDS };
}
export const allCaps = words => words.length > 1 && words.every(x => x.w === x.w.toUpperCase()) && words.some(x => x.w.length > 2);
