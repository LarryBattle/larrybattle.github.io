// Turning text into paragraphs, sentences and words. No page access here, so it can be tested in Node.
const ABBR = /(?:^|[\s("“‘])(?:Mr|Mrs|Ms|Dr|Prof|St|Sr|Jr|Mt|vs|e\.g|i\.e|approx|Capt|Gen|Rev|[A-Z])\.$/;
const SAID = /^(?:[\p{L}’'.-]+\s+){1,3}?(?:said|asked|replied|whispered|called|cried|shouted|screamed|yelled|answered|added|muttered|laughed)\b/u;
const END = /([.!?…]+(?=["'”’)\]»」』*]*(?:\s|$))|[。！？]+)(["'”’)\]»」』*]*(?=\s|$)|[」』”’]*)(\s+|$|)/gu;
const MAX = 320;

/** Sentences of one paragraph, as [start, end] places in the text. */
export function sentenceSpans(text) {
  const out = []; let from = 0, m; END.lastIndex = 0;
  const cut = to => { let a = from, b = to; while (a < b && /\s/.test(text[a])) a++; while (b > a && /\s/.test(text[b - 1])) b--; if (b > a) out.push(...pieces(text, a, b)); from = to; };
  while ((m = END.exec(text))) {
    const stop = m.index + m[1].length + m[2].length, rest = text.slice(m.index + m[0].length), head = text.slice(from, m.index + m[1].length);
    if (!m[0].length) { END.lastIndex++; continue; }
    if (rest) {
      if (m[1] === '.' && ABBR.test(head)) continue;
      if (/^["'“‘([]*\p{Ll}/u.test(rest)) continue;              // "Stop!" he said.
      if (/["”’']/.test(m[2]) && SAID.test(rest)) continue;      // "Stop!" Pria said.
      if (!/[\p{L}\p{N}]/u.test(head)) continue;
    }
    cut(stop);
  }
  cut(text.length); return out;
}
// Text with no full stops would be one endless line, so it breaks at a comma or a space.
function pieces(text, a, b) {
  const out = [];
  while (b - a > MAX) { const part = text.slice(a, a + MAX); let k = Math.max(part.lastIndexOf(', '), part.lastIndexOf('; '), part.lastIndexOf('，')); k = k > 80 ? k + 1 : part.lastIndexOf(' '); if (k < 40) { k = MAX; if (/[\ud800-\udbff]/.test(text[a + k - 1])) k--; } out.push([a, a + k]); a += k; while (/\s/.test(text[a] ?? '')) a++; }
  if (b > a) out.push([a, b]); return out;
}

const WORD = /[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*/gu;
/** [{ t, at, word }] covering the whole text in order. */
export function tokens(text, lang = 'en') {
  const out = []; let last = 0; const add = (t, at) => { if (at > last) out.push({ t: text.slice(last, at), at: last, word: false }); out.push({ t, at, word: /\p{L}/u.test(t) }); last = at + t.length; };
  if (/^(zh|ja)/.test(lang) && typeof Intl.Segmenter === 'function') { for (const s of new Intl.Segmenter(lang, { granularity: 'word' }).segment(text)) if (s.isWordLike) add(s.segment, s.index); }
  else for (const m of text.matchAll(WORD)) add(m[0], m.index);
  if (last < text.length) out.push({ t: text.slice(last), at: last, word: false }); return out;
}

/** Paragraphs of pasted text. Lines cut short by an email or a PDF are joined again. */
export function pastedParagraphs(raw) {
  const out = [];
  for (const block of raw.replace(/\r\n?/g, '\n').split(/\n[ \t]*\n+/)) {
    let row = '';
    for (const line of block.split('\n').map(l => l.trim()).filter(Boolean)) { row += (row ? ' ' : '') + line; if (line.length < 45 || /[.!?…。！？]["'”’)」』]*$/.test(line)) { out.push(row); row = ''; } }
    if (row) out.push(row);
  }
  return out.map(p => p.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

/**
 * One shape for every text the reader can open.
 * paras: [{ text, em:[[from,to]], pic }]  ->  { lines:[{ n, para, text, tokens }], paras:[{ first, lines, pic }], scenes:[{ first, pic }] }
 */
export function buildText({ paras, lang = 'en-US' }) {
  const lines = [], out = [], scenes = [];
  paras.forEach((p, i) => {
    const first = lines.length;
    for (const [a, b] of sentenceSpans(p.text)) {
      const text = p.text.slice(a, b), list = tokens(text, lang);
      for (const t of list) if (p.em?.some(([x, y]) => t.at + a >= x && t.at + a < y)) t.em = true;
      lines.push({ n: lines.length, para: i, text, tokens: list });
    }
    if (p.pic) scenes.push({ first: scenes.length ? first : 0, pic: p.pic });
    out.push({ first, lines: lines.slice(first), pic: p.pic ?? null });
  });
  if (!scenes.length && out.length > 1) { const k = Math.min(6, out.length); for (let i = 0; i < k; i++) scenes.push({ first: out[Math.floor(i * out.length / k)].first, pic: null }); }
  const words = paras.reduce((n, p) => n + (/^(zh|ja)/.test(lang) ? p.text.length / 2 : p.text.split(/\s+/).length), 0);
  return { lines, paras: out, scenes, minutes: Math.max(1, Math.round(words / 130)) };
}
export const sceneOf = (text, n) => { let k = 0; text.scenes.forEach((s, i) => { if (s.first <= n) k = i; }); return k; };
