// Writes the verb table and the family table into index.html, so both are plain HTML that needs no script.
// Run after changing the verb data: node p/verbs/tools/build.mjs
import fs from 'fs';
import { VERBS, FAMILIES, inFamily, isIrregular } from '../js/verbs.js';
const file = new URL('../index.html', import.meta.url), esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const rows = VERBS.map(v => `<tr id="verb-${v.id}" data-id="${v.id}"><th scope="row"><a href="#verb-${v.id}">${v.base}</a></th><td>${v.past.join(' / ')}</td><td>${v.part.join(' / ')}</td><td>${v.ing}</td><td>${v.third}</td><td>${esc(v.meaning)}</td></tr>`).join('\n');
const fams = FAMILIES.map(f => `<tr><th scope="row">${f.pattern}</th><td>${esc(f.tip)}</td><td>${inFamily(f.id).slice(0, 8).map(v => `<a href="#verb-${v.id}">${v.base}</a>`).join(', ')}</td></tr>`).join('\n');
let html = fs.readFileSync(file, 'utf8');
for (const [name, body] of [['verbs', rows], ['families', fams]]) html = html.replace(new RegExp(`(<!-- ${name}:start -->)[\\s\\S]*?(<!-- ${name}:end -->)`), (_, a, b) => `${a}\n${body}\n${b}`);
html = html.replace(/(<b data-count="all">)\d*/g, `$1${VERBS.length}`).replace(/(<b data-count="irregular">)\d*/g, `$1${VERBS.filter(isIrregular).length}`);
fs.writeFileSync(file, html); console.log(`Wrote ${VERBS.length} verbs and ${FAMILIES.length} families.`);
