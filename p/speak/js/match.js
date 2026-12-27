// Compares what the browser heard with the phrase, word by word.
// Spelling differences that sound the same are treated as equal. Differences that change the sound are not:
// Vietnamese má, mà and ma stay three different words.
import { numberForms } from './numbers.js';
import { simplify } from './trad.js';
export const byCharacter = lang => lang === 'zh' || lang === 'ja' || lang === 'ko';
const joiner = lang => lang === 'zh' || lang === 'ja' ? '' : ' ';

/* ---------- normalizing ---------- */
const JA = [[/有り?難う/g, 'ありがとう'], [/下さい/g, 'ください'], [/致しまして/g, 'いたしまして'], [/御座い/g, 'ござい'], [/済みません/g, 'すみません'], [/[分判解]か?り/g, 'わかり'], [/何処/g, 'どこ'], [/幾ら/g, 'いくら'], [/頂き/g, 'いただき'], [/美味し/g, 'おいし'], [/御免/g, 'ごめん'], [/子供/g, '子ども'], [/^今日[はわ]$/, 'こんにちは'], [/^こんにちわ$/, 'こんにちは']];
const KO = [[/예요/g, '에요'], [/아니오/g, '아니요'], [/되요/g, '돼요']];
const SHORT = { "i'm": 'i am', "can't": 'can not', cannot: 'can not', "won't": 'will not', "shan't": 'shall not', "let's": 'let us', okay: 'ok' };
const IS = /^(what|where|who|how|when|why|that|it|he|she|there|here)'s$/;
const expand = w => SHORT[w] ?? w.replace(IS, '$1 is').replace(/n't$/, ' not').replace(/'re$/, ' are').replace(/'ll$/, ' will').replace(/'ve$/, ' have').replace(/'d$/, ' would').replace(/'/g, '');
const SAME_EN = Object.fromEntries(['two to too', 'four for', 'one won', 'eight ate', 'hi high', 'no know', 'bye by buy', 'right write', 'here hear', 'their there', 'meet meat', 'see sea', 'anna ana'].flatMap(g => { const w = g.split(' '); return w.map(x => [x, w[0]]); }));
// Accents that only mark grammar in Spanish. Others change the stressed syllable, so they still count.
const SILENT_ES = Object.fromEntries('qué cómo dónde cuándo cuánto cuánta cuántos cuántas quién quiénes cuál cuáles sí tú él mí más té sé dé sólo'.split(' ').map(w => [w, w.normalize('NFD').replace(/\u0301/g, '')]));
const TONES = '\u0300\u0301\u0303\u0309\u0323';
/** A syllable with its tone moved to the end, so khỏe and khoẻ agree but ma and má do not. */
function viKey(w) {
  let tone = ''; const base = Array.from(w.normalize('NFD')).filter(c => { const i = TONES.indexOf(c); if (i < 0) return true; tone = i + 1; return false; }).join('').normalize('NFC');
  return base.replace(/^(h|k|l|m|s|t|qu)y$/, '$1i') + tone;
}
function wordKey(w, lang) {
  if (lang === 'vi') return viKey(w);
  if (lang === 'es') return SILENT_ES[w] ?? (w === 'ola' ? 'hola' : w);
  if (lang === 'en') return SAME_EN[w] ?? w;
  return w;
}
/** Case, width, punctuation and number format made uniform. Words stay separated by one space. */
export function normalize(text, lang) {
  let s = String(text).normalize('NFKC').toLowerCase().replace(/[’‘`´ʼ]/g, "'").replace(/(\d)[.,](?=\d{3}(?!\d))/g, '$1').replace(/(\d):00\b/g, '$1');
  if (lang !== 'en') s = s.replace(/'/g, ' ');
  s = s.replace(/[^\p{L}\p{M}\p{N}\s']/gu, ' ').replace(/\s+/g, ' ').trim();
  if (lang === 'zh') s = simplify(s).replace(/[她它]/g, '他').replace(/作/g, '做');
  if (lang === 'ja') { s = s.replace(/ /g, ''); for (const [a, b] of JA) s = s.replace(a, b); s = s.replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)); }
  if (lang === 'ko') { s = s.replace(/ /g, ''); for (const [a, b] of KO) s = s.replace(a, b); }
  return s;
}
/** The same text with digits spelled out in each common way. */
export function forms(text, lang) {
  let out = ['']; const s = normalize(text, lang);
  for (const part of s.split(/(\d+)/)) {
    if (!part) continue;
    const opts = /^\d+$/.test(part) && (part === '0' || part[0] !== '0') ? numberForms(+part, lang).map(w => byCharacter(lang) ? normalize(w, lang) : ` ${w} `) : [part];
    out = out.flatMap(a => opts.map(b => a + b)).slice(0, 24);
  }
  return [...new Set(out.map(x => x.replace(/\s+/g, ' ').trim()))];
}
/** Smallest pieces compared: characters for Chinese, Japanese and Korean, words elsewhere. k is compared, d is shown. */
export function units(form, lang) {
  if (byCharacter(lang)) return Array.from(form.replace(/[\s']/g, '')).map(c => ({ k: c, d: c }));
  return form.split(' ').flatMap(w => lang === 'en' ? expand(w).split(' ') : [w]).filter(Boolean).map(w => ({ k: wordKey(w, lang), d: w }));
}

/* ---------- splitting a phrase into words ---------- */
const segmenters = {};
function segment(text, lang) {
  try { const s = segmenters[lang] ??= new Intl.Segmenter(lang, { granularity: 'word' }); return Array.from(s.segment(text), x => x.segment); }
  catch { return lang === 'zh' ? Array.from(text) : text.match(/[\u3040-\u309f]+|[\u30a0-\u30ff]+|[\u3400-\u9fff々]+|\w+|./gu) ?? []; }
}
const spoken = s => /[\p{L}\p{N}]/u.test(s);
/** Splits plain text. Chinese and Japanese have no spaces, so the browser's word segmenter is used. */
export function split(text, lang) {
  const parts = String(text).normalize('NFC').trim().split(/\s+/).filter(Boolean);
  if (lang !== 'zh' && lang !== 'ja') { const out = []; for (const p of parts) if (spoken(p) || !out.length) out.push(p); else out[out.length - 1] += ' ' + p; return out; }
  const out = [];
  for (const part of parts) {
    let glue = '';
    for (const seg of segment(part, lang)) {
      if (!spoken(seg)) { if (out.length && !glue) out[out.length - 1] += seg; else glue += seg; }
      // One leftover kana, such as は or か, reads better with the word before it. お and ご belong to the next word.
      else if (lang === 'ja' && /^[おご]$/.test(seg)) glue += seg;
      else if (lang === 'ja' && !glue && out.length && /^[\u3041-\u309f]$/.test(seg)) out[out.length - 1] += seg;
      else { out.push(glue + seg); glue = ''; }
    }
    if (glue) { if (out.length) out[out.length - 1] += glue; else out.push(glue); }
  }
  return out;
}
/**
 * Reads the notation used in phrases.js: spaces separate words, {元気/げんき} lists accepted forms, first one shown.
 * Returns { text, tokens:[{ text, accept:[…] }] }.
 */
export function compile(src, lang) {
  const tokens = (src.match(/(?:\{[^}]*\}|[^\s{}])+/g) ?? []).map(chunk => {
    let all = ['']; for (const p of chunk.split(/(\{[^}]*\})/)) if (p) { const o = p[0] === '{' ? p.slice(1, -1).split('/') : [p]; all = all.flatMap(a => o.map(b => a + b)); }
    return { text: all[0], accept: all };
  });
  return { text: tokens.map(t => t.text).join(joiner(lang)), tokens };
}
/** Tokens for text a person typed. A Japanese reading typed as the pronunciation is accepted as a whole. */
export const compilePlain = (text, lang) => ({ text, tokens: split(text, lang).map(t => ({ text: t, accept: [t] })) });
export const bare = t => t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
export const tokenKey = (t, lang) => units(forms(t, lang)[0], lang).map(u => u.k).join('');

/* ---------- comparing ---------- */
const FILLER = { en: ['um', 'uh', 'er'], es: ['eh', 'em'], vi: ['ừm'], zh: ['嗯'], ja: [], ko: [] };
const NOT = { en: ['not', 'no'], es: ['no'], vi: ['không0', 'không'], zh: ['不', '没'], ko: ['안', '못'], ja: [] };
/** Cheapest way to turn a into b. Words written joined or apart (goodbye, good bye) count as equal. */
export function align(a, b, joins) {
  const n = a.length, m = b.length, d = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(Infinity)), from = d.map(r => r.map(() => null)); d[0][0] = 0;
  const put = (i, j, c, how) => { if (c < d[i][j]) { d[i][j] = c; from[i][j] = how; } };
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    if (i && j) { const same = a[i - 1].k === b[j - 1].k; put(i, j, d[i - 1][j - 1] + (same ? 0 : 1), [1, 1, same]); }
    if (joins) for (let p = 1; p <= 3 && p <= i; p++) for (let q = 1; q <= 3 && q <= j; q++) if (p + q > 2 && (p === 1 || q === 1) && a.slice(i - p, i).map(x => x.k).join('') === b.slice(j - q, j).map(x => x.k).join('')) put(i, j, d[i - p][j - q], [p, q, true]);
    if (i) put(i, j, d[i - 1][j] + 1, [1, 0, false]);
    if (j) put(i, j, d[i][j - 1] + 1, [0, 1, false]);
  }
  const hit = new Array(n).fill(false), got = Array.from({ length: n }, () => []), extra = [];
  for (let i = n, j = m; i || j;) { const [p, q, ok] = from[i][j]; if (!p) extra.unshift(b[j - 1]); for (let x = i - p; x < i; x++) { hit[x] = ok; got[x] = x === i - p ? b.slice(j - q, j).map(u => u.d) : []; } i -= p; j -= q; }
  return { cost: d[n][m], hit, got, extra };
}
function compare(choice, heard, lang) {
  const want = choice.flat(), r = align(want, heard, !byCharacter(lang)); let at = 0;
  const words = choice.map(u => { const s = at; at += u.length; const ok = r.hit.slice(s, at).every(Boolean); return { ok, got: ok ? '' : r.got.slice(s, at).flat().join(byCharacter(lang) ? '' : ' ') }; });
  let extra = r.extra;
  // Saying the whole phrase twice is still saying it.
  if (extra.length && want.length && heard.length % want.length === 0 && heard.every((u, i) => u.k === want[i % want.length].k)) extra = [];
  return { words, extra, missed: words.filter(w => !w.ok).length, cost: r.cost, size: want.length };
}
/**
 * tokens: from compile. heard: the recognizer's guesses, best first. whole: other complete spellings, such as a kana reading.
 * Returns { words:[{ text, ok, got }], said, extra, missed, pass }.
 */
export function check(tokens, heard, lang, whole = []) {
  const options = tokens.map(t => [...new Map(t.accept.flatMap(a => forms(a, lang)).map(f => [f, units(f, lang)])).values()]);
  const better = (a, b) => !b || a.missed < b.missed || (a.missed === b.missed && a.cost < b.cost);
  let best = null;
  for (const said of heard.slice(0, 10)) for (const form of forms(said, lang)) {
    let hu = units(form, lang); if (!tokens.some(t => FILLER[lang]?.includes(tokenKey(t.text, lang)))) hu = hu.filter(u => !FILLER[lang]?.includes(u.d)); if (!hu.length) continue;
    const pick = options.map(o => o[0]); let mine = compare(pick, hu, lang);
    for (let pass = 0; pass < 2; pass++) options.forEach((o, i) => { for (const alt of o) { if (alt === pick[i]) continue; const old = pick[i]; pick[i] = alt; const r = compare(pick, hu, lang); if (r.cost < mine.cost) mine = r; else pick[i] = old; } });
    for (const w of whole) for (const f of forms(w, lang)) { const u = units(f, lang); if (!u.length) continue; const r = compare([u], hu, lang); if (r.missed === 0 && mine.missed) mine = { ...r, words: tokens.map(() => ({ ok: true, got: '' })) }; }
    if (better(mine, best)) best = { ...mine, said };
  }
  if (!best) return { words: tokens.map(t => ({ text: t.text, ok: false, got: '' })), said: heard[0] ?? '', extra: '', missed: tokens.length, pass: false };
  const denies = best.extra.some(u => NOT[lang]?.includes(u.k));
  return { words: best.words.map((w, i) => ({ text: tokens[i].text, ...w })), said: best.said, extra: best.extra.map(u => u.d).join(byCharacter(lang) ? '' : ' '), missed: best.missed, pass: !best.missed && !denies && best.extra.length <= Math.floor(best.size / 3) };
}
