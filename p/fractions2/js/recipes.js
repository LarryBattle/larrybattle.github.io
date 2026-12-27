// Real home-baking recipes in US cup measures. Amounts are fractions so they can be halved, doubled or tripled exactly.
import { F, mul, mixed, top, low } from './frac.js';
const cup = (n, d, what) => ({ a: F(n, d), unit: 'cup', what }), tbsp = (n, d, what) => ({ a: F(n, d), unit: 'tbsp', what }), tsp = (n, d, what) => ({ a: F(n, d), unit: 'tsp', what }), of = (n, what, many) => ({ a: F(n, 1), unit: '', what, many });
export const RECIPES = [
  { id: 'shortbread', name: 'Shortbread', makes: 24, thing: 'small cookies', opens: null, tint: '#f4d58d', items: [cup(1, 1, 'soft butter'), cup(1, 2, 'sugar'), cup(2, 1, 'plain flour'), tsp(1, 4, 'salt')],
    steps: ['Mix the butter and sugar until smooth. Stir in the flour and salt until you have a soft dough.', 'Roll it about 1/2 inch (1 cm) thick, cut out shapes and prick them with a fork.', 'Bake at 325°F (165°C) for 20 to 25 minutes, until the edges just turn gold.'], note: 'Contains milk and wheat.' },
  { id: 'brownies', name: 'Cocoa brownies', makes: 16, thing: 'squares', opens: 'parts', tint: '#9a6249', items: [cup(1, 2, 'melted butter'), cup(1, 1, 'sugar'), of(2, 'egg', 'eggs'), tsp(1, 1, 'vanilla'), cup(1, 3, 'cocoa powder'), cup(1, 2, 'plain flour'), tsp(1, 4, 'salt'), tsp(1, 4, 'baking powder')],
    steps: ['Stir the butter and sugar together, then beat in the eggs and vanilla.', 'Stir in the cocoa, flour, salt and baking powder until just mixed.', 'Bake in a greased 8 inch (20 cm) square pan at 350°F (175°C) for 20 to 25 minutes.'], note: 'Contains milk, egg and wheat.', pan: 'Half fits a small loaf pan. For double, use a 9 by 13 inch pan. For triple, use that and the 8 inch square one.' },
  { id: 'muffins', name: 'Blueberry muffins', makes: 12, thing: 'muffins', opens: 'build', tint: '#8fa6d6', items: [cup(2, 1, 'plain flour'), cup(3, 4, 'sugar'), tsp(5, 2, 'baking powder'), tsp(1, 2, 'salt'), of(2, 'egg', 'eggs'), cup(3, 4, 'milk'), cup(1, 2, 'melted butter'), cup(3, 2, 'blueberries')],
    steps: ['Mix the flour, sugar, baking powder and salt in a big bowl.', 'Whisk the eggs, milk and butter. Pour into the bowl and stir only until no dry flour is left. Fold in the berries.', 'Spoon into a lined 12-hole tin. Bake at 375°F (190°C) for 20 to 25 minutes.'], note: 'Contains milk, egg and wheat.' },
  { id: 'banana', name: 'Banana bread', makes: 1, thing: 'loaves', one: 'loaf', opens: 'equal', tint: '#ecc65c', items: [of(3, 'ripe banana, mashed', 'ripe bananas, mashed'), cup(1, 2, 'melted butter'), cup(3, 4, 'sugar'), of(2, 'egg', 'eggs'), cup(7, 4, 'plain flour'), tsp(1, 1, 'baking soda'), tsp(1, 2, 'salt')],
    steps: ['Mash the bananas, then stir in the butter, sugar and eggs.', 'Add the flour, baking soda and salt. Stir until just mixed.', 'Bake in a greased 9 by 5 inch loaf pan at 350°F (175°C) for 55 to 65 minutes, until a skewer comes out clean.'], note: 'Contains milk, egg and wheat.', pan: 'Half makes a small loaf that bakes faster, so check it after 30 minutes. For double or triple, use a pan for each loaf.' },
  { id: 'cookies', name: 'Chocolate chip cookies', makes: 48, thing: 'cookies', opens: 'compare', tint: '#d9a066', items: [cup(9, 4, 'plain flour'), tsp(1, 1, 'baking soda'), tsp(1, 1, 'salt'), cup(1, 1, 'soft butter'), cup(3, 4, 'white sugar'), cup(3, 4, 'packed brown sugar'), tsp(1, 1, 'vanilla'), of(2, 'egg', 'eggs'), cup(2, 1, 'chocolate chips')],
    steps: ['Mix the flour, baking soda and salt. In another bowl beat the butter with both sugars and the vanilla, then the eggs.', 'Stir the two together and fold in the chocolate chips.', 'Drop spoonfuls onto a tray. Bake at 375°F (190°C) for 9 to 11 minutes.'], note: 'Contains milk, egg and wheat. Check the chocolate for soy and nuts.' },
  { id: 'pizza', name: 'Pizza dough', makes: 2, thing: 'pizzas, 12 inches wide', one: 'pizza, 12 inches wide', opens: 'mixed', tint: '#e48d6f', items: [cup(7, 2, 'bread flour'), tsp(9, 4, 'instant yeast'), tsp(3, 2, 'salt'), tsp(1, 1, 'sugar'), cup(5, 4, 'warm water'), tbsp(2, 1, 'olive oil')],
    steps: ['Mix everything into a rough dough, then knead for 8 to 10 minutes until stretchy.', 'Cover and leave somewhere warm for about 1 hour, until doubled.', 'Stretch into rounds and add toppings. Bake at 475°F (245°C) for 10 to 14 minutes.'], note: 'Contains wheat.' },
  { id: 'pancakes', name: 'Fluffy pancakes', makes: 12, thing: 'pancakes', opens: 'add', tint: '#f2c078', items: [cup(2, 1, 'plain flour'), tbsp(2, 1, 'sugar'), tbsp(1, 1, 'baking powder'), tsp(1, 2, 'salt'), of(2, 'egg', 'eggs'), cup(7, 4, 'milk'), cup(1, 4, 'melted butter')],
    steps: ['Mix the flour, sugar, baking powder and salt.', 'Whisk the eggs, milk and butter, then stir them into the bowl. A few lumps are fine.', 'Cook spoonfuls in a greased pan over medium heat. Flip when bubbles pop on top.'], note: 'Contains milk, egg and wheat.' },
];
export const SCALES = [{ id: 'half', by: F(1, 2), name: 'Half' }, { id: 'once', by: F(1, 1), name: 'As written' }, { id: 'double', by: F(2, 1), name: 'Double' }, { id: 'triple', by: F(3, 1), name: 'Triple' }];
export const scaled = (item, scale) => mul(item.a, scale.by);
export function makes(r, scale) { const m = mul(F(r.makes), scale.by); return m.n < m.d ? `${mixed(m)} of a full ${r.one}` : `${mixed(m)} ${m.n === m.d ? r.one : r.thing}`; }
const plural = (a, one, many) => a.n > a.d ? many : one;
export const unitName = (item, a) => item.unit === 'cup' ? plural(a, 'cup', 'cups') : item.unit;
export const whatName = (item, a) => item.many ? plural(a, item.what, item.many) : item.what;
/** How to measure an amount no cup or spoon is made for. '' when a normal set covers it. */
export function measure(item, a) {
  if (item.what === 'egg' && a.d > 1) return `${mixed(a)}: beat an egg and use half of it, about 2 tablespoons`;
  if (!item.unit) return '';
  const f = low(a), r = F(f.n % f.d, f.d);
  if (item.unit === 'cup') {
    if (!r.n || [2, 3, 4].includes(r.d)) return ''; const t = r.n * 48 / r.d; if (!Number.isInteger(t)) return ''; const w = Math.floor(f.n / f.d), tb = Math.floor(t / 3), ts = t % 3;
    return [w ? `${w} ${w === 1 ? 'cup' : 'cups'}` : '', tb ? `${tb} tablespoons` : '', ts ? `${ts} ${ts === 1 ? 'teaspoon' : 'teaspoons'}` : ''].filter(Boolean).join(' + ');
  }
  if (item.unit === 'tsp') {
    if (f.d === 8) { const w = Math.floor(f.n / 8), q = Math.floor((f.n % 8) / 2), parts = [w ? `${w}` : '', q ? { 1: '1/4', 2: '1/2', 3: '3/4' }[q] : ''].filter(Boolean); return `${parts.length ? parts.join(' + ') + ' tsp + ' : ''}a small pinch (1/8 tsp)`; }
    if (f.n >= 3 * f.d && f.n % (3 * f.d) === 0) return `${f.n / (3 * f.d)} tablespoon${f.n > 3 * f.d ? 's' : ''}`;
  }
  return '';
}
export { mixed, top };
