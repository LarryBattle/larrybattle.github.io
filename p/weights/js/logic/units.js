// Weights keep the unit they were typed in, forever. Converting is only ever for display.
const KG = 0.45359237;
export const UNITS = ['lb', 'kg'];
export const tidy = n => Math.round(n * 100) / 100;
export const toKg = (w, u) => u === 'kg' ? w : w * KG;
export const convert = (w, from, to) => from === to ? w : to === 'kg' ? w * KG : w / KG;
/** Text for a weight: exact in its own unit, one decimal when converted. */
export const show = (w, from, to = from) => w === null || w === undefined ? '' : String(from === to ? tidy(w) : Math.round(convert(w, from, to) * 10) / 10);
/** Reads a typed number. '' and blanks give null, anything unreadable gives undefined. Accepts a decimal comma. */
export function parse(v, max = 9999) {
  if (typeof v === 'number') return Number.isFinite(v) && v >= 0 && v <= max ? v : undefined;
  if (v === null || v === undefined) return null;
  if (typeof v !== 'string') return undefined;
  const s = v.trim().replace(',', '.'); if (!s) return null;
  if (!/^\+?(\d+\.?\d*|\.\d+)(e\+?\d+)?$/i.test(s)) return undefined;
  const n = Number(s); return Number.isFinite(n) && n <= max ? n : undefined;
}
export const parseReps = v => { const n = parse(v, 999); return n === undefined || (n !== null && !Number.isInteger(n)) ? undefined : n; };
export const floorTo = (v, grain) => tidy(Math.floor(v / grain + 1e-6) * grain);
export const big = n => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n);
