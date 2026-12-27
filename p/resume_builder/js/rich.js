// Safe basic formatting. Text is split into pieces and shown as text; nothing here ever becomes raw HTML.

/** An address that is safe to put in href, or '' when it is not one. Only http, https, mailto and tel are allowed. */
export function safeUrl(text) {
  let s = String(text ?? '').replace(/[\u0000-\u0020\u007f]/g, '');
  if (/^[\w-]+(\.[\w-]+)*\.[a-z]{2,}(:\d+)?([/?#]|$)/i.test(s)) s = 'https://' + s;
  try { const u = new URL(s); return ['http:', 'https:', 'mailto:', 'tel:'].includes(u.protocol) ? u.href : ''; } catch { return ''; }
}
/** How an address is printed: without the parts nobody types. */
export const showUrl = s => String(s ?? '').trim().replace(/^https?:\/\/(www\.)?/i, '').replace(/^mailto:|^tel:/i, '').replace(/\/$/, '');

const MARK = /\*\*(?=\S)([^\n]*?\S)\*\*(?![\w*])|\*(?=[^\s*])([^*\n]*?[^\s*])\*(?![\w*])|\[([^\]\n]+)\]\(([^()\s]+)\)/g;
/** 'Cut **40%** of waste' becomes [{t:'Cut '},{t:'40%',b:true},{t:' of waste'}]. */
export function pieces(text) {
  const out = []; let at = 0; const s = String(text ?? '');
  MARK.lastIndex = 0;
  for (let m; (m = MARK.exec(s));) {
    if (m[2] !== undefined && /[\w*]/.test(s[m.index - 1] ?? '')) { MARK.lastIndex = m.index + 1; continue; } // 2*3*4 is not italic
    if (m.index > at) out.push({ t: s.slice(at, m.index) });
    if (m[1] !== undefined) out.push({ t: m[1], b: true });
    else if (m[2] !== undefined) out.push({ t: m[2], i: true });
    else { const href = safeUrl(m[4]); out.push(href ? { t: m[3], href } : { t: m[0] }); }
    at = m.index + m[0].length;
  }
  if (at < s.length) out.push({ t: s.slice(at) });
  return out;
}
/** Without the marks. A link keeps its address so that it still works on paper. */
export const flat = text => pieces(text).map(p => p.href && showUrl(p.href) !== showUrl(p.t) ? `${p.t} (${showUrl(p.href)})` : p.t).join('');

/** The old app put descriptions into the page as HTML. The common tags become marks; everything else stays as typed. */
export function fromHtml(s) {
  if (!/[<&]/.test(s)) return s;
  return s.replace(/<a\s[^>]*?href\s*=\s*["']?([^"'\s>]+)["']?[^>]*>(.*?)<\/a>/gis, (_, u, t) => safeUrl(u) ? `[${t}](${u})` : t)
    .replace(/<\/?(b|strong)>/gi, '**').replace(/<\/?(i|em)>/gi, '*')
    .replace(/<li[^>]*>/gi, '\n- ').replace(/<br\s*\/?>|<\/p>|<\/div>/gi, '\n').replace(/<\/?(p|div|span|ul|ol|li|u|small|font)(\s[^>]*)?>/gi, '')
    .replace(/&(nbsp|lt|gt|quot|#39|apos|ndash|mdash|bull|amp);/g, (_, n) => ({ nbsp: ' ', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", ndash: '–', mdash: '—', bull: '•', amp: '&' })[n])
    .replace(/\n{2,}/g, '\n').trim();
}
