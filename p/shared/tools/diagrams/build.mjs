// Draws every guide picture and puts it in its page:  node p/shared/tools/diagrams/build.mjs [app ...]
// Each picture is [file name, words that find its paragraph, alt text, height, drawing, options].
// Options: before (goes above the block found), side / stack (beside the text on wide screens, or under it).
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { render, reset } from './kit.mjs';

const P = new URL('../../../', import.meta.url), here = new URL('./', import.meta.url);
const only = process.argv.slice(2), apps = readdirSync(here).map(f => f.replace('.mjs', '')).filter(a => !['kit', 'build'].includes(a) && (!only.length || only.includes(a)));
const attr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
let count = 0;
for (const app of apps) {
  const { page, colors, side, figs } = (await import(`./${app}.mjs`)).default, url = new URL(page, P), dir = new URL(`${app}/figures/`, P);
  const old = readFileSync(url, 'utf8'), nl = old.includes('\r\n') ? '\r\n' : '\n';
  // Take out what the last build put in, so that running it twice changes nothing.
  let html = old.replaceAll('\r\n', '\n').replaceAll('<div class="lb-show">', '').replace(/\n?<figure class="lb-fig lb-side".*?<\/figure><\/div>/g, '').replace(/\n?<figure class="lb-fig".*?<\/figure>/g, '').replace(/<script type="module" src="[^"]*shared\/figures\.js"><\/script>\n/, '');
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  for (const [name, find, alt, h, draw, o = {}] of figs) {
    const at = html.indexOf(find); if (at < 0) throw Error(`${app}/${name}: no "${find}" in ${page}`);
    if (html.indexOf(find, at + 1) > 0) throw Error(`${app}/${name}: "${find}" is there twice`);
    reset(); const { svg, moves } = render(colors, h, draw); writeFileSync(new URL(name + '.svg', dir), svg); count++;
    const beside = !o.before && !o.stack && (o.side ?? side), fig = `<figure class="lb-fig${beside ? ' lb-side' : ''}"${moves ? ' data-moves' : ''}><img src="figures/${name}.svg" width="400" height="${h}" loading="lazy" decoding="async" alt="${attr(alt)}"></figure>`;
    if (o.before) { const end = html.indexOf('</h', at) + 5; html = html.slice(0, end) + '\n' + fig + html.slice(end); continue; }
    const [close, tag] = html.slice(at).match(/<\/(p|ol|ul|table)>/), end = at + html.slice(at).indexOf(close) + close.length, start = html.slice(0, at + find.length).lastIndexOf(`<${tag}`);
    html = html.slice(0, start) + (beside ? '<div class="lb-show">' : '') + html.slice(start, end) + '\n' + fig + (beside ? '</div>' : '') + html.slice(end);
  }
  html = html.replace(/(<link rel="stylesheet" href="([^"]*)shared\/base\.css">[^\n]*\n)/, '$1<script type="module" src="$2shared/figures.js"></script>\n');
  if (!html.includes('shared/figures.js')) throw Error(`${page} does not use base.css`);
  writeFileSync(url, html.replaceAll('\n', nl));
}
console.log(`${count} pictures in ${apps.length} pages`);
