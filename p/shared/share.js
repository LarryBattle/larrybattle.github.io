// Shared content travels inside the link, after the #, so it never reaches a server.
// Anything read from a link is untrusted: pass every field through the clean helpers, show it as text
// (never v-html), and never overwrite saved data without asking.
const LIMIT = 200_000, MAX_LINK = 16_000;
const to64 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const from64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function pump(bytes, stream) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader(), parts = []; let size = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; size += value.length; if (size > LIMIT) { reader.cancel().catch(() => { }); throw Error('too large'); } parts.push(value); }
  const out = new Uint8Array(size); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out;
}
export async function pack(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value)); if (bytes.length > LIMIT) throw Error('That is too much to fit in a link.');
  return typeof CompressionStream === 'function' ? 'z' + to64(await pump(bytes, new CompressionStream('deflate-raw'))) : 'j' + to64(bytes);
}
export async function unpack(text) {
  const bytes = from64(text.slice(1)); return JSON.parse(new TextDecoder().decode(text[0] === 'z' ? await pump(bytes, new DecompressionStream('deflate-raw')) : bytes));
}
/** Link to this page (or another path) that opens `payload`. kind is a short word such as 'list'. */
export async function makeLink(kind, payload, path = location.pathname.replace(/index\.html$/, '')) {
  const link = `${new URL(path, location.href).href.split('#')[0]}#s=${kind}.${await pack(payload)}`;
  if (link.length > MAX_LINK) throw Error('That is too much to fit in a link. Share less, or export a file instead.'); return link;
}
/** { kind, payload }, { error } for a broken link, or null when this is not a shared link. */
export async function readLink(hash = location.hash) {
  const m = /^#s=([a-z0-9-]{1,20})\.([zj][\w-]+)$/i.exec(hash); if (!m) return hash.startsWith('#s=') ? { error: 'This link is incomplete. Ask for it again.' } : null;
  try { return { kind: m[1], payload: await unpack(m[2]) }; } catch { return { error: 'This link is damaged. Ask for it again.' }; }
}
/** Removes the shared part of the address so a refresh returns to the person's own work. */
export const clearLink = () => history.replaceState(null, '', location.pathname + location.search);
export const clean = {
  str: (v, max = 200) => typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').slice(0, max) : '',
  int: (v, min, max, or = min) => Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : or,
  num: (v, min, max, or = min) => Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : or,
  one: (v, options, or = options[0]) => options.includes(v) ? v : or,
  list: (v, max, each) => Array.isArray(v) ? v.slice(0, max).map(each).filter(x => x !== null && x !== undefined && x !== '') : [],
  bool: v => v === true,
};
export const canShare = () => typeof navigator.share === 'function';
/** 'shared', 'copied', 'cancelled' or 'failed'. */
export async function send({ title, text, url }) { if (canShare()) try { await navigator.share({ title, text, url }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'cancelled'; } return copy(url || text); }
export async function copy(text) {
  try { await navigator.clipboard.writeText(text); return 'copied'; } catch { }
  const t = Object.assign(document.createElement('textarea'), { value: text }); t.style.cssText = 'position:fixed;opacity:0'; (document.querySelector('dialog[open]') ?? document.body).append(t); t.select();
  try { return document.execCommand('copy') ? 'copied' : 'failed'; } catch { return 'failed'; } finally { t.remove(); }
}
