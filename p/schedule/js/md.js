// Joins the saved data to a template and gives text.
import { D } from './state.js';
import { range, daysInMonth } from '../../shared/dates.js';
import { itemsOn } from './state.js';
import { showTime } from './logic/rules.js';
import { BUILT_IN } from './logic/templates.js';
import { readTemplate, render } from './logic/template.js';
export const context = month => {
  const end = `${month}-${String(daysInMonth(+month.slice(0, 4), +month.slice(5) - 1)).padStart(2, '0')}`;
  return {
    month, first: D.settings.first, format: D.md.format, daily: D.md.daily, categories: [...D.categories],
    dates: range(month + '-01', end).flatMap(d => itemsOn(d).map(i => ({ name: i.name, day: d, time: showTime(i.time) }))),
    tasks: D.tasks.filter(t => t.month === month).map(t => ({ text: t.text, day: t.day, category: t.cat, done: t.done })),
  };
};
export const templateText = use => BUILT_IN.find(b => b.id === use)?.template ?? D.md.mine.find(m => m.id === use)?.text;
/** { text } or { errors } */
export function fillIn(source, month) { const r = readTemplate(source); if (!r.ok) return { errors: r.errors }; const o = render(r, context(month)); return { text: o.text, cut: o.cut, name: r.name }; }
export const nameOf = m => { try { const n = JSON.parse(m.text).name; return typeof n === 'string' && n.trim() ? n.trim().slice(0, 60) : 'Unnamed template'; } catch { return 'Unfinished template'; } };
export const scriptLines = () => D.categories.map(c => `- [ ] ${c.toUpperCase()}:`);
