// node p/meals/tools/build-static.mjs : after changing a recipe, rewrites the recipe text and structured
// data inside index.html and all of recipes.html, so that crawlers and people without scripts see the same recipes as the app.
import fs from 'node:fs';
import { RECIPES, BY_ID, KINDS, lineText, minutesText, goodFor, slug } from '../js/recipes.js';
import { DIETS, ALLERGENS, CONTAINS } from '../js/foods.js';
const dir = new URL('../', import.meta.url), url = 'https://larrybattle.me/p/meals/', author = { '@type': 'Person', name: 'Larry Battle', url: 'https://larrybattle.me' };
export const FEATURED = ['easy-beef-and-broccoli', 'red-lentil-dal-with-rice', 'overnight-oats-with-berries-and-nuts', 'homemade-popcorn-with-nutritional-yeast'];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const show = ['vegan', 'vegetarian', 'dairy', 'gluten', 'nut', 'egg'], tags = r => goodFor(r).filter(d => show.includes(d) && !(d === 'vegetarian' && goodFor(r).includes('vegan'))).map(d => DIETS[d].name);
const html = (r, img, tag = 'h3') => `<article id="${r.id}">${img ? `<img src="img/${r.id}.png" width="480" height="372" alt="Drawing of ${esc(r.name)}" loading="lazy">` : ''}<${tag}>${esc(r.name)}</${tag}>
<p>Serves ${r.serves}. ${minutesText(r)}. ${r.slots.map(k => KINDS[k]).join(' or ')}.${tags(r).length ? ` ${tags(r).join(', ')} by its ingredients.` : ''}${ALLERGENS.some(a => r.has.has(a)) ? ` Contains ${ALLERGENS.filter(a => r.has.has(a)).map(a => CONTAINS[a]).join(', ')}.` : ''}</p>
<h4>Ingredients</h4><ul>${r.items.map(i => `<li>${esc(lineText(i))}</li>`).join('')}</ul>
<h4>Steps</h4>${r.ahead ? `<p>The day before: ${esc(r.ahead)}</p>` : ''}<ol>${r.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol><p><a href="./#recipe/${r.id}">Open ${esc(r.name)} in the planner</a></p></article>`;
const time = m => `PT${Math.floor(m / 60) ? Math.floor(m / 60) + 'H' : ''}${m % 60 ? m % 60 + 'M' : ''}`;
const ld = (r, page, img) => ({ '@type': 'Recipe', name: r.name, url: `${url}${page}#${r.id}`, ...(img ? { image: `${url}img/${r.id}.png` } : {}), author, description: `${r.name}: serves ${r.serves}, ${minutesText(r)}.`, recipeYield: `${r.serves} servings`, totalTime: time(r.minutes + r.wait), recipeCategory: r.slots.map(k => KINDS[k]).join(', '), recipeIngredient: r.items.map(i => lineText(i)), recipeInstructions: r.steps.map((text, i) => ({ '@type': 'HowToStep', position: i + 1, text })), ...(tags(r).some(t => /Veg/.test(t)) ? { suitableForDiet: tags(r).includes('Vegan') ? ['https://schema.org/VeganDiet', 'https://schema.org/VegetarianDiet'] : ['https://schema.org/VegetarianDiet'] } : {}) });
const json = x => JSON.stringify(x, null, 1).replace(/</g, '\\u003c');
export function build() {
  const old = fs.readFileSync(new URL('index.html', dir), 'utf8'), put = (s, name, text) => { const re = new RegExp(`(<!-- ${name} -->)[\\s\\S]*?(<!-- /${name} -->)`); if (!re.test(s)) throw Error('No place for ' + name); return s.replace(re, (_, a, b) => `${a}\n${text}\n${b}`); };
  const app = { '@type': 'WebApplication', name: 'Full Bowl', url, applicationCategory: 'LifestyleApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', description: 'A weekly meal planner with 100 recipes and a combined shopping list.', image: url + 'og.png', offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' }, author };
  let index = put(old, 'recipes', `<div class="four">${FEATURED.map(id => html(BY_ID[id], true)).join('\n')}</div>`);
  index = put(index, 'data', `<script type="application/ld+json">${json({ '@context': 'https://schema.org', '@graph': [app, ...FEATURED.map(id => ld(BY_ID[id], '', true))] })}</script>`);
  const head = index.match(/<link rel="icon"[^>]*>/)[0], groups = Object.entries({ b: 'Breakfasts', l: 'Lunches', d: 'Dinners', s: 'Snacks' }).map(([k, name]) => [slug(name), name, RECIPES.filter(r => r.slots[0] === k)]);
  const all = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>All 100 recipes with amounts and steps | Full Bowl</title>
<meta name="description" content="100 plain recipes for breakfasts, lunches, dinners and snacks, with amounts, servings, times, steps and allergens. Free to read and print."><link rel="canonical" href="${url}recipes.html"><meta name="robots" content="index,follow"><meta name="theme-color" content="#11292a">
<meta property="og:type" content="website"><meta property="og:title" content="All 100 Full Bowl recipes"><meta property="og:description" content="Breakfasts, lunches, dinners and snacks with amounts, times and steps."><meta property="og:url" content="${url}recipes.html"><meta property="og:image" content="${url}og.png"><meta property="og:image:alt" content="Bao the bun-shaped cook beside bowls of food"><meta name="twitter:card" content="summary_large_image">
${head}<link rel="stylesheet" href="../shared/base.css"><link rel="stylesheet" href="css/style.css"><script defer src="js/fonts.js"></script>
<!-- Written by tools/build-static.mjs. Change js/recipe-text.js and run it again. -->
<script type="application/ld+json">${json({ '@context': 'https://schema.org', '@graph': RECIPES.map(r => ld(r, 'recipes.html', FEATURED.includes(r.id))) })}</script><link rel="stylesheet" href="../shared/projects.css">
<script defer src="../../js/ads/consent.js"></script>
</head>
<body>
<div class="lb-projects" role="navigation" aria-label="Portfolio"><a href="../"><span aria-hidden="true">←</span> All projects</a></div>
<a class="lb-skip" href="#main">Skip to recipes</a><header class="sign"><div class="wrap"><h1>All 100 recipes</h1><p><a href="./">Plan a week with these in Full Bowl</a></p></div></header>
<main id="main" class="read" tabindex="-1"><div class="wrap"><p class="prose">Tags go by the ingredients. Brands differ, so check every label if you have an allergy. Cook chicken and reheated food to 165°F (74°C), ground beef and pork to 160°F (71°C), and fish to 145°F (63°C). Honey is not safe for babies under 12 months.</p>
<nav aria-label="Meals"><p>${groups.map(g => `<a href="#${g[0]}">${g[1]} (${g[2].length})</a>`).join(' · ')}</p></nav>
${groups.map(([id, name, list]) => `<section><h2 id="${id}">${name}</h2><div class="four">${list.map(r => html(r, FEATURED.includes(r.id))).join('\n')}</div></section>`).join('\n')}</div></main>
<footer class="foot"><div class="wrap"><p class="lb-creator">Made by <a href="https://larrybattle.me">Larry Battle, Software Engineer</a>. Get in touch there for more information. <a href="../../privacy.html">Privacy</a></p></div></footer></body></html>
`;
  return { index, all };
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').at(-1))) { const { index, all } = build(); fs.writeFileSync(new URL('index.html', dir), index); fs.writeFileSync(new URL('recipes.html', dir), all); console.log('index.html and recipes.html updated'); }
