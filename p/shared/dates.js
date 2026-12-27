// Calendar days as local 'YYYY-MM-DD' text. Never use new Date('2026-12-01'): that is UTC and
// lands on the day before in the Americas.
const pad = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const isDay = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(day(s)) === s;
/** 'YYYY-MM-DD' to a Date at local noon, which daylight saving cannot push to another day. */
export const day = s => { const [y, m, d] = s.split('-').map(Number); const x = new Date(y, m - 1, d, 12); if (y < 100) x.setFullYear(y); return x; };
export const today = () => iso(new Date());
export const addDays = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
/** Keeps the day of month where possible: Jan 31 + 1 month is Feb 28 or 29. */
export const addMonths = (s, n) => {
  const d = day(s), keep = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(keep, daysInMonth(d.getFullYear(), d.getMonth()))); return iso(d);
};
export const daysInMonth = (year, month0) => new Date(year, month0 + 1, 0).getDate();
/** 0 = Sunday. */
export const weekday = s => day(s).getDay();
export const diffDays = (from, to) => Math.round((day(to) - day(from)) / 864e5);
export const startOfWeek = (s, first = 0) => addDays(s, -((weekday(s) - first + 7) % 7));
/** Every day from a to b, both included, in either order. */
export const range = (a, b) => { if (a > b) [a, b] = [b, a]; const out = []; for (let d = a; d <= b; d = addDays(d, 1)) out.push(d); return out; };
/** Weeks of a month as rows of 7; days outside the month are included. */
export const monthGrid = (year, month0, first = 0) => {
  const start = startOfWeek(iso(new Date(year, month0, 1, 12)), first), rows = [];
  for (let i = 0; i < 42; i += 7) {
    const row = Array.from({ length: 7 }, (_, j) => addDays(start, i + j));
    if (i && day(row[0]).getMonth() !== month0) break;
    rows.push(row);
  }
  return rows;
};
export const fmt = (s, options = { weekday: 'short', month: 'short', day: 'numeric' }, locale) => new Intl.DateTimeFormat(locale, options).format(day(s));
