// Charlie, a young baker, and the small food drawings. Original artwork drawn for this app.
import { h } from '../../../shared/vue.js';
const EYES = {
  happy: `<g fill="#43261f"><ellipse cx="82" cy="113" rx="7" ry="9"/><ellipse cx="122" cy="113" rx="7" ry="9"/></g><g fill="#fff"><circle cx="84.5" cy="109" r="2.8"/><circle cx="124.5" cy="109" r="2.8"/><circle cx="80" cy="117" r="1.4"/><circle cx="120" cy="117" r="1.4"/></g><path d="M73 98q8-6 16-2M115 96q8-4 16 2" class="ln"/><path d="M93 128q9 9 18 0" class="ln"/>`,
  think: `<g fill="#43261f"><ellipse cx="85" cy="111" rx="6.5" ry="8.5"/><ellipse cx="125" cy="111" rx="6.5" ry="8.5"/></g><g fill="#fff"><circle cx="87.5" cy="106.5" r="2.7"/><circle cx="127.5" cy="106.5" r="2.7"/></g><path d="M75 97q8-3 15 1M116 92q9-5 16 0" class="ln"/><path d="M96 130q6-3 12 1" class="ln"/>`,
  cheer: `<path d="M74 114q8-11 16 0M114 114q8-11 16 0" class="ln" style="stroke-width:4.2"/><path d="M73 97q8-7 16-3M115 94q8-4 16 3" class="ln"/><path d="M90 124h24q-1 14-12 14t-12-14z" fill="#8c2f3f" stroke="#43261f" stroke-width="2.6" stroke-linejoin="round"/><path d="M95 134q7-5 14 0-3 4-7 4t-7-4z" fill="#f0a3a0"/>`,
};
const ARMS = {
  happy: `<path d="M50 176q-22 10-20 34M154 176q22 10 20 34" class="slv"/><path d="M50 176q-22 10-20 34M154 176q22 10 20 34" class="slv in"/><g transform="rotate(-8 102 207)"><rect x="50" y="199" width="104" height="17" rx="8.5" fill="#e6b980" class="ol"/><path d="M50 203h-14a4.5 4.5 0 0 0 0 9h14M154 203h14a4.5 4.5 0 0 1 0 9h-14" fill="#c98f58" class="ol"/><path d="M62 204h70" stroke="#f6d9ae" stroke-width="3" stroke-linecap="round"/></g><g class="hand"><ellipse cx="60" cy="211" rx="11" ry="10"/><ellipse cx="144" cy="199" rx="11" ry="10"/></g>`,
  think: `<path d="M50 176q-22 12-16 40M154 178q24 4 14 26-10 16-34-30" class="slv"/><path d="M50 176q-22 12-16 40M154 178q24 4 14 26-10 16-34-30" class="slv in"/><g class="hand"><ellipse cx="42" cy="219" rx="11" ry="10"/><path d="M121 157q-3-10 5-13 4 0 4 7 9 1 9 10-1 9-10 9-8-2-8-13z"/></g>`,
  cheer: `<path d="M50 180q-32-8-32-44M154 180q32-8 32-44" class="slv"/><path d="M50 180q-32-8-32-44M154 180q32-8 32-44" class="slv in"/><g class="hand"><circle cx="18" cy="129" r="11"/><circle cx="186" cy="129" r="11"/></g><g fill="#f3c24f" stroke="#43261f" stroke-width="2" stroke-linejoin="round"><path d="M28 78l4 9 9 1-7 7 2 9-8-5-8 5 2-9-7-7 9-1z"/><path d="M178 74l3 7 8 1-6 6 2 8-7-4-7 4 2-8-6-6 8-1z"/></g>`,
};
export const Charlie = {
  props: { mood: { default: 'happy' } }, setup: () => ({ EYES, ARMS }),
  render() {
    // Static drawing made of fixed strings from this file only.
    return h('svg', { viewBox: '0 0 204 232', class: 'charlie', 'aria-hidden': 'true', focusable: 'false' }, paint(BODY + (ARMS[this.mood] ?? ARMS.happy) + HEAD + (EYES[this.mood] ?? EYES.happy)));
  },
};
const BODY = `<path d="M34 232q0-52 40-62h56q40 10 40 62z" fill="#fffdf6" class="ol"/><path d="M66 232q-3-36 8-50h56q11 14 8 50z" fill="#e58f8d" class="ol"/><path d="M78 206h48v26H78z" fill="#f6c6bf" class="ol"/><path d="M93 217a9 9 0 1 0 14 7 11 11 0 0 1-14-7z" fill="#f3c24f" stroke="#43261f" stroke-width="2"/><path d="M76 166q26 20 52 0l2 14q-28 18-56 0z" fill="#8fbfa2" class="ol"/><path d="M98 180l-8 18 13-5 8 6-3-19z" fill="#8fbfa2" class="ol"/>`;
const HEAD = `<path d="M52 104q-10 26 6 42M152 104q10 26-6 42" fill="none" stroke="#7b4326" stroke-width="14" stroke-linecap="round"/><path d="M54 108c0-34 20-48 48-48s48 14 48 48c0 34-20 56-48 56s-48-22-48-56z" fill="#f7cfa8" class="ol"/><path d="M46 116c-6-6-4-17 4-17v26c-2-1-3-4-4-9zM158 116c6-6 4-17-4-17v26c2-1 3-4 4-9z" fill="#f7cfa8" class="ol"/><path d="M50 104c-2-22 8-38 20-42h64c12 4 22 20 20 42-7-3-10-9-12-17-6 8-16 9-22 1-6 9-17 9-23 1-6 9-17 8-22 0-6 1-12 8-25 15z" fill="#93522d" class="ol"/><path d="M66 80q5-8 13-9M96 82q3-6 8-7M124 80q3-5 8-5" fill="none" stroke="#c07a45" stroke-width="3" stroke-linecap="round"/><g fill="#f19a92" opacity=".75"><ellipse cx="69" cy="127" rx="9" ry="5.5"/><ellipse cx="135" cy="127" rx="9" ry="5.5"/></g><path d="M131 132q7-3 12 1-2 6-9 6-4-3-3-7z" fill="#fffdf6"/><path d="M100 119q2 3 4 0" class="ln" style="stroke-width:2.2"/><path d="M61 66C36 60 34 30 58 28 62 8 90 2 104 14c16-12 42-4 42 16 22 2 22 32-2 37z" fill="#fffdf6" class="ol"/><path d="M82 50q-8-10-6-20M122 50q8-10 6-20M102 50V32" fill="none" stroke="#e2cfbb" stroke-width="3" stroke-linecap="round"/><path d="M60 62q42-14 86 0l-2 14q-41-13-82 0z" fill="#a32c4c" class="ol"/><g fill="#f8dc92"><circle cx="78" cy="65" r="2.6"/><circle cx="94" cy="62.5" r="2.6"/><circle cx="111" cy="62.5" r="2.6"/><circle cx="127" cy="65" r="2.6"/></g>`;
const FOOD = {
  shortbread: `<path d="M50 14l10 20 23 2-17 15 6 23-22-13-22 13 6-23-17-15 23-2z" fill="#f2cf86" class="ol"/><g fill="#a8702f"><circle cx="43" cy="42" r="2.5"/><circle cx="57" cy="42" r="2.5"/><circle cx="50" cy="54" r="2.5"/></g>`,
  brownies: `<path d="M16 42l34-16 34 16v18L50 78 16 60z" fill="#6a3a29" class="ol"/><path d="M16 42l34 16 34-16-34-16z" fill="#8d543c" class="ol"/><path d="M50 58v20" class="ln"/><g fill="#c98a63"><circle cx="42" cy="40" r="2.5"/><circle cx="58" cy="46" r="2.5"/><circle cx="55" cy="35" r="2"/></g>`,
  muffins: `<path d="M27 48h46l-7 32H34z" fill="#a9bfe6" class="ol"/><path d="M40 50l3 28M50 50v28M60 50l-3 28" class="ln" style="stroke-width:2"/><path d="M22 48c-6-12 5-18 9-17 3-13 34-14 38 0 6-1 14 7 9 17-10 5-46 5-56 0z" fill="#efc27c" class="ol"/><g fill="#4a5aa8"><circle cx="40" cy="36" r="4"/><circle cx="56" cy="30" r="4"/><circle cx="62" cy="42" r="4"/><circle cx="47" cy="44" r="3"/></g>`,
  banana: `<path d="M14 46q0-14 18-14h38q18 0 16 14v26H16z" fill="#e2a95c" class="ol"/><path d="M14 46q0-14 18-14h8q14 2 12 14v26H16z" fill="#f8e2ae" class="ol"/><g fill="#b98a45"><circle cx="28" cy="50" r="2"/><circle cx="38" cy="58" r="2"/><circle cx="29" cy="62" r="2"/></g><path d="M62 42q4 10 14 10" class="ln"/>`,
  cookies: `<circle cx="50" cy="48" r="31" fill="#dba465" class="ol"/><path d="M72 22a10 10 0 0 0 10 17q-2-10-10-17z" fill="#fffdf6"/><g fill="#5a2f20"><circle cx="38" cy="38" r="5"/><circle cx="58" cy="44" r="5"/><circle cx="42" cy="58" r="5"/><circle cx="60" cy="64" r="4"/><circle cx="52" cy="28" r="3.5"/></g>`,
  pizza: `<path d="M50 84L18 28q32-16 64 0z" fill="#f4c95e" class="ol"/><path d="M14 30q36-22 72 0l-5 10q-31-16-62 0z" fill="#d9964e" class="ol"/><g fill="#c4473a" class="ol"><circle cx="42" cy="46" r="6"/><circle cx="59" cy="50" r="6"/><circle cx="50" cy="65" r="5"/></g>`,
  pancakes: `<ellipse cx="50" cy="74" rx="38" ry="8" fill="#cfe4dc" class="ol"/><path d="M20 62q0-9 30-9t30 9-30 10-30-10z" fill="#dc9a4e" class="ol"/><path d="M20 52q0-9 30-9t30 9-30 10-30-10z" fill="#e8ae62" class="ol"/><path d="M20 42q0-9 30-9t30 9q0 6-10 8l1 12q-4 4-6 0l-1-10q-44 4-44-10z" fill="#f0c078" class="ol"/><rect x="42" y="30" width="16" height="10" rx="2" fill="#fbe79b" class="ol"/>`,
};
export const Food = { props: { id: String }, render() { return h('svg', { viewBox: '0 0 100 92', class: 'food', 'aria-hidden': 'true', focusable: 'false' }, paint(FOOD[this.id] ?? FOOD.cookies)); } };

// Turns the fixed drawing text above into Vue nodes, so nothing is ever inserted as raw HTML.
const cache = new Map();
function tree(text) {
  if (cache.has(text)) return cache.get(text); const root = [], open = [root];
  for (const [, end, tag, attrs, self] of text.matchAll(/<(\/?)([a-z]+)([^>]*?)(\/?)>/g)) {
    if (end) { open.pop(); continue; } const node = { tag, at: Object.fromEntries([...attrs.matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]])), kids: [] };
    open.at(-1).push(node); if (!self) open.push(node.kids);
  }
  cache.set(text, root); return root;
}
const paint = text => tree(text).map(function draw(n) { return h(n.tag, n.at, n.kids.map(draw)); });
