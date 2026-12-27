// What differs between the master résumé and a version of it. Copies keep the ids of the original, so entries can be matched.
import { BASICS, SECTIONS, KEYS, textKeys, entryName, hasText } from './model.js';
const copy = o => JSON.parse(JSON.stringify(o)), sig = (key, e) => { const s = SECTIONS[key]; return [e[s.head], ...s.sub.map(k => e[k])].join('|').toLowerCase().trim(); };
/** Rows of { where, master, here, back }. back() makes this version match the master for that row. */
export function diff(master, mine) {
  const rows = [];
  for (const k in BASICS) if (master[k].trim() !== mine[k].trim()) rows.push({ id: k, where: BASICS[k], master: master[k], here: mine[k], back: () => mine[k] = master[k] });
  const ls = r => r.links.filter(l => l.url || l.label).map(l => [l.label, l.url].filter(Boolean).join(': ')).join(', '); if (ls(master) !== ls(mine)) rows.push({ id: 'links', where: 'Other links', master: ls(master), here: ls(mine), back: () => mine.links = copy(master.links) });
  for (const key of KEYS) {
    const s = SECTIONS[key], A = master[key].filter(hasText), B = mine[key].filter(hasText), used = new Set(), pairs = [];
    for (const a of A) { const b = B.find(b => b.id === a.id && !used.has(b)) ?? B.find(b => !used.has(b) && !A.some(o => o.id === b.id) && sig(key, a) === sig(key, b)); if (b) used.add(b); pairs.push([a, b]); }
    for (const [a, b] of pairs) {
      if (!b) { rows.push({ id: key + a.id, where: s.name, master: entryName(key, a), here: '', back: () => mine[key].splice(Math.min(master[key].indexOf(a), mine[key].length), 0, copy(a)) }); continue; }
      const at = `${s.name}: ${entryName(key, a)}`;
      for (const k of textKeys(key)) if (a[k].trim() !== b[k].trim()) rows.push({ id: b.id + k, where: at, master: a[k], here: b[k], back: () => b[k] = a[k] });
      const ab = a.bullets.filter(x => x.text.trim()), bb = b.bullets.filter(x => x.text.trim()), hit = new Set();
      for (const x of ab) { const y = bb.find(y => y.id === x.id) ?? bb.find(y => !hit.has(y) && y.text.trim() === x.text.trim()); if (y) hit.add(y); if (!y) rows.push({ id: b.id + x.id, where: at, master: x.text, here: '', back: () => b.bullets.splice(Math.min(a.bullets.indexOf(x), b.bullets.length), 0, copy(x)) }); else if (y.text.trim() !== x.text.trim()) rows.push({ id: b.id + x.id, where: at, master: x.text, here: y.text, back: () => y.text = x.text }); }
      for (const y of bb) if (!hit.has(y)) rows.push({ id: b.id + y.id, where: at, master: '', here: y.text, back: () => b.bullets.splice(b.bullets.indexOf(y), 1) });
    }
    for (const b of B) if (!used.has(b)) rows.push({ id: key + b.id, where: s.name, master: '', here: entryName(key, b), back: () => mine[key].splice(mine[key].indexOf(b), 1) });
    const both = pairs.filter(p => p[1]), want = both.map(p => p[1].id).join(), have = B.filter(b => used.has(b)).map(b => b.id).join();
    if (want !== have) rows.push({ id: key + 'order', where: s.name, master: 'In the master order', here: 'In a different order', back: () => { const rank = new Map(both.map((p, i) => [p[1].id, i])); mine[key].sort((x, y) => (rank.get(x.id) ?? 99) - (rank.get(y.id) ?? 99)); } });
  }
  return rows;
}
