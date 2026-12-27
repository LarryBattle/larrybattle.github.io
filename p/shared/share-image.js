// Draws a picture on this device. Nothing is uploaded.
import { saveFile } from './files.js';
/** draw(ctx, w, h) paints the picture. Resolves to a PNG Blob. */
export async function picture(draw, { w = 1200, h = 630 } = {}) {
  await Promise.race([document.fonts?.ready, new Promise(r => setTimeout(r, 2000))]); const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); await draw(c.getContext('2d'), w, h);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('The picture could not be made.')), 'image/png'));
}
/** Wraps text and returns the y position after the last line. */
export function wrap(ctx, text, x, y, width, line, max = 6) {
  const rows = []; let row = '';
  for (const word of String(text).match(/[\u3040-\u30ff\u4e00-\u9fff][^\s\u3040-\u30ff\u4e00-\u9fff]*\s?|[^\s\u3040-\u30ff\u4e00-\u9fff]+\s?|\s/g) ?? []) { if (row && ctx.measureText(row + word.trimEnd()).width > width) { rows.push(row.trim()); row = word; } else row += word; }
  if (row.trim()) rows.push(row.trim());
  rows.slice(0, max).forEach((r, i) => ctx.fillText(i === max - 1 && rows.length > max ? r + '…' : r, x, y + i * line)); return y + Math.min(rows.length, max) * line;
}
/** Phone share sheet when it accepts files, otherwise a download. */
export async function sendPicture(blob, name, text = '') {
  const file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) try { await navigator.share({ files: [file], text }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'cancelled'; }
  saveFile(name, blob, 'image/png'); return 'saved';
}
