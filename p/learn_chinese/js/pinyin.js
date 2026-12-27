// Splits pinyin into syllables and finds their tones.
const MARKS = { ā: 'a1', á: 'a2', ǎ: 'a3', à: 'a4', ē: 'e1', é: 'e2', ě: 'e3', è: 'e4', ī: 'i1', í: 'i2', ǐ: 'i3', ì: 'i4', ō: 'o1', ó: 'o2', ǒ: 'o3', ò: 'o4', ū: 'u1', ú: 'u2', ǔ: 'u3', ù: 'u4', ǖ: 'ü1', ǘ: 'ü2', ǚ: 'ü3', ǜ: 'ü4' };
export const plain = s => [...s].map(c => { const m = MARKS[c.toLowerCase()]; return m ? (c === c.toLowerCase() ? m[0] : m[0].toUpperCase()) : c; }).join('');
export const toneOf = s => { for (const c of s.toLowerCase()) if (MARKS[c]) return +MARKS[c][1]; return 5; };
const START = '(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])', END = '(?:iang|iong|uang|ueng|ang|eng|ing|ong|iao|ian|uai|uan|üan|ai|ei|ao|ou|an|en|in|un|ün|ia|ie|iu|ua|uo|ui|üe|ue|er|a|o|e|i|u|ü)';
const HEAD = new RegExp(`^${START}?${END}r?$`), REST = new RegExp(`^${START}${END}r?$`);
/** 'yìdiǎnr' to ['yì', 'diǎnr']. A syllable inside a word can only start with a vowel after an apostrophe. Null when it isn't pinyin. */
export function syllables(text) {
  const out = [];
  for (const part of text.split(/[\s'’]+/).filter(Boolean)) {
    const chars = [...part], bare = plain(part).toLowerCase(), found = cut(bare, 0, true); if (!found) return null;
    let at = 0; for (const n of found) { out.push(chars.slice(at, at + n).join('')); at += n; }
  }
  return out;
}
function cut(s, at, first) {
  if (at === s.length) return [];
  for (let n = Math.min(7, s.length - at); n > 0; n--) if ((first ? HEAD : REST).test(s.slice(at, at + n))) { const rest = cut(s, at + n, false); if (rest) return [n, ...rest]; }
  return null;
}
/** Pinyin as pieces with a tone, keeping spaces and apostrophes: [{ t, tone }] */
export function toned(text) {
  const list = syllables(text); if (!list) return [{ t: text, tone: 0 }];
  const out = []; let at = 0;
  for (const s of list) { const i = text.indexOf(s, at); if (i > at) out.push({ t: text.slice(at, i), tone: 0 }); out.push({ t: s, tone: toneOf(s) }); at = i + s.length; }
  if (at < text.length) out.push({ t: text.slice(at), tone: 0 }); return out;
}
