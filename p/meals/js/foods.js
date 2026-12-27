// Every ingredient the built-in recipes use, in one table. Diet tags, allergens, estimates and the
// shopping list are all worked out from here, so nothing is tagged by hand on a recipe.
//
// Nutrition is per 100 g: calories, protein, carbohydrate, fat. The values are rounded, typical figures
// of the kind published in USDA FoodData Central. They were entered by hand from general knowledge, not downloaded, and brands differ.
//
// has:   what the food contains. When products vary a lot (oats, chocolate, soy sauce, rice crackers) the
//        cautious answer is used, so a filter may leave out a meal that your brand would allow.
// check: what some brands add. Shown as "check the label" when it matters for the chosen limits.
export const SECTIONS = ['Fruit and vegetables', 'Meat and fish', 'Dairy, eggs and tofu', 'Bakery', 'Cupboard', 'Herbs, spices and sauces', 'Frozen', 'Other'];
const [VEG, MEAT, DAIRY, BREAD, DRY, SPICE, COLD] = SECTIONS;
export const FOODS = {};
/** name, section, grams in a cup, grams in one, how it is bought (wt, vol, liq, ea), [kcal, protein, carbs, fat], has, more */
const f = (name, section, cup, one, buy, n, has = '', more = {}) => {
  FOODS[name] = { name, section, cup, one, buy, kcal: n[0], p: n[1], c: n[2], f: n[3], has: has ? has.split(' ') : [], check: [], alias: [], pl: name + 's', ...more, ...(more.check ? { check: more.check.split(' ') } : {}) };
};
// Fruit and vegetables
f('banana', VEG, 150, 118, 'ea', [89, 1.1, 22.8, .3]);
f('apple', VEG, 110, 182, 'ea', [52, .3, 13.8, .2]);
f('mixed berries', VEG, 145, 0, 'vol', [50, .8, 12, .3], '', { alias: ['berries', 'blueberries', 'raspberries', 'fresh berries'] });
f('strawberries', VEG, 152, 0, 'vol', [32, .7, 7.7, .3], '', { alias: ['strawberry'] });
f('grapes', VEG, 151, 0, 'vol', [69, .7, 18, .2], '', { alias: ['grape'] });
f('mango', VEG, 165, 207, 'ea', [60, .8, 15, .4], '', { pl: 'mangoes' });
f('lemon', VEG, 0, 60, 'ea', [29, 1.1, 9, .3], '', { alias: ['lemon juice'] });
f('lime', VEG, 0, 60, 'ea', [30, .7, 7.5, .2], '', { alias: ['lime juice'] });
f('avocado', VEG, 150, 150, 'ea', [160, 2, 8.5, 14.7]);
f('spinach', VEG, 30, 0, 'wt', [23, 2.9, 3.6, .4], '', { alias: ['baby spinach'] });
f('lettuce', VEG, 47, 0, 'vol', [17, 1.2, 3.3, .3], '', { alias: ['romaine'] });
f('tomato', VEG, 180, 123, 'ea', [18, .9, 3.9, .2], '', { pl: 'tomatoes' });
f('cherry tomatoes', VEG, 149, 0, 'vol', [18, .9, 3.9, .2]);
f('carrot', VEG, 128, 61, 'ea', [41, .9, 9.6, .2]);
f('cucumber', VEG, 119, 300, 'ea', [15, .7, 3.6, .1]);
f('bell pepper', VEG, 149, 150, 'ea', [26, 1, 6, .3]);
f('celery', VEG, 101, 40, 'ea', [14, .7, 3, .2], '', { u: 'stalk' });
f('broccoli', VEG, 91, 0, 'wt', [34, 2.8, 6.6, .4]);
f('green beans', VEG, 110, 0, 'wt', [31, 1.8, 7, .2]);
f('mixed vegetables', VEG, 110, 0, 'wt', [40, 2.2, 8, .3], '', { alias: ['stir-fry vegetables', 'vegetables'] });
f('coleslaw mix', VEG, 75, 0, 'wt', [27, 1.2, 6, .1], '', { alias: ['shredded cabbage', 'cabbage'] });
f('sweet potato', VEG, 133, 220, 'ea', [86, 1.6, 20, .1], '', { pl: 'sweet potatoes' });
f('potato', VEG, 150, 250, 'ea', [77, 2, 17.5, .1], '', { pl: 'potatoes' });
f('onion', VEG, 160, 130, 'ea', [40, 1.1, 9.3, .1]);
f('green onion', VEG, 100, 15, 'ea', [32, 1.8, 7.3, .2], '', { alias: ['scallion', 'scallions', 'spring onion'] });
f('garlic', VEG, 136, 3, 'ea', [149, 6.4, 33, .5], '', { u: 'clove' });
f('ginger', VEG, 96, 0, 'vol', [80, 1.8, 17.8, .8], '', { alias: ['fresh ginger'] });
f('chives', VEG, 48, 0, 'vol', [30, 3.3, 4.4, .7]);
// Meat and fish
f('chicken breast', MEAT, 0, 200, 'wt', [120, 22.5, 0, 2.6], 'meat', { alias: ['chicken', 'chicken breasts', 'chicken thigh', 'chicken thighs'], thaw: true });
f('ground chicken', MEAT, 0, 0, 'wt', [143, 17.4, 0, 8.1], 'meat', { thaw: true });
f('beef strips', MEAT, 0, 0, 'wt', [147, 21.5, 0, 6.5], 'meat', { alias: ['beef', 'steak', 'sirloin'], thaw: true });
f('ground beef', MEAT, 0, 0, 'wt', [176, 20, 0, 10], 'meat', { alias: ['minced beef', 'beef mince'], thaw: true });
f('pork shoulder', MEAT, 0, 0, 'wt', [236, 17, 0, 18], 'meat pork', { alias: ['pork'], thaw: true });
f('bacon bits', MEAT, 112, 0, 'vol', [475, 36, 2, 35], 'meat pork', { alias: ['bacon'], check: 'gluten soy' });
f('turkey slices', MEAT, 0, 0, 'wt', [104, 17, 4, 2], 'meat', { alias: ['turkey', 'sliced turkey', 'deli turkey'], check: 'gluten dairy soy' });
f('white fish', MEAT, 0, 0, 'wt', [90, 19, 0, 1.3], 'fish', { alias: ['cod', 'tilapia', 'haddock', 'fish'], thaw: true });
f('salmon', MEAT, 0, 0, 'wt', [208, 20, 0, 13], 'fish', { thaw: true });
f('cooked shrimp', MEAT, 0, 0, 'wt', [99, 24, .2, .3], 'shellfish', { alias: ['shrimp', 'prawns'] });
// Dairy, eggs and tofu
f('milk', DAIRY, 244, 0, 'liq', [61, 3.2, 4.8, 3.3], 'dairy', { alias: ['whole milk'] });
f('butter', DAIRY, 227, 0, 'vol', [717, .9, .1, 81], 'dairy');
f('yogurt', DAIRY, 245, 0, 'vol', [61, 3.5, 4.7, 3.3], 'dairy', { alias: ['plain yogurt'], check: 'meat' });
f('Greek yogurt', DAIRY, 245, 0, 'vol', [97, 9, 4, 5], 'dairy', { check: 'meat' });
f('sour cream', DAIRY, 230, 0, 'vol', [198, 2.4, 4.6, 19.4], 'dairy', { check: 'meat' });
f('cottage cheese', DAIRY, 225, 0, 'vol', [98, 11, 3.4, 4.3], 'dairy', { check: 'meat' });
f('ricotta', DAIRY, 246, 0, 'vol', [174, 11.3, 3, 13], 'dairy', { alias: ['ricotta cheese'], check: 'meat' });
f('cheddar', DAIRY, 113, 0, 'wt', [403, 23, 3.1, 33.3], 'dairy', { alias: ['cheese', 'cheddar cheese'], check: 'meat' });
f('mozzarella', DAIRY, 112, 0, 'wt', [300, 22, 2.2, 22], 'dairy', { alias: ['mozzarella cheese'], check: 'meat' });
f('string cheese', DAIRY, 0, 28, 'ea', [295, 24, 3, 21], 'dairy', { u: 'stick', check: 'meat' });
f('egg', DAIRY, 243, 50, 'ea', [143, 12.6, .7, 9.5], 'egg');
f('soft tofu', DAIRY, 248, 0, 'wt', [61, 6.9, 1.8, 3.7], 'soy', { alias: ['silken tofu'] });
f('firm tofu', DAIRY, 252, 0, 'wt', [144, 17.3, 2.8, 8.7], 'soy', { alias: ['tofu'] });
f('soy milk', DAIRY, 243, 0, 'liq', [35, 2.9, 1.8, 1.8], 'soy', { check: 'gluten' });
f('hummus', DAIRY, 246, 0, 'vol', [237, 7.4, 15, 17.8], 'sesame', { check: 'gluten soy' });
// Bakery
const breadNote = 'dairy honey egg nuts soy sesame';
f('whole grain bread', BREAD, 0, 40, 'ea', [252, 12.5, 43, 3.5], 'gluten', { u: 'slice', alias: ['bread', 'whole wheat bread'], check: breadNote });
f('whole wheat tortilla', BREAD, 0, 60, 'ea', [310, 8.2, 50, 8], 'gluten', { alias: ['tortilla', 'flour tortilla', 'whole grain tortilla'], check: 'meat dairy soy honey' });
f('corn tortilla', BREAD, 0, 26, 'ea', [218, 5.7, 44.6, 2.9], '', { check: 'gluten' });
// Cupboard
f('oats', DRY, 85, 0, 'vol', [379, 13.2, 67.7, 6.5], 'gluten', { alias: ['rolled oats', 'oatmeal'] });
f('granola', DRY, 110, 0, 'vol', [471, 11, 64, 19], 'gluten nuts honey', { check: 'dairy soy sesame' });
f('whole grain cereal', DRY, 45, 0, 'vol', [370, 10, 78, 3], 'gluten honey', { alias: ['cereal'], check: 'nuts dairy soy' });
f('white rice', DRY, 185, 0, 'vol', [365, 7.1, 80, .7], '', { alias: ['rice'] });
f('brown rice', DRY, 185, 0, 'vol', [367, 7.5, 76, 3.2]);
f('sushi rice', DRY, 200, 0, 'vol', [358, 6.5, 79, .5]);
f('quinoa', DRY, 170, 0, 'vol', [368, 14, 64, 6]);
f('whole wheat pasta', DRY, 105, 0, 'wt', [352, 13.9, 72, 2.7], 'gluten', { alias: ['pasta'], check: 'egg' });
f('whole wheat spaghetti', DRY, 0, 0, 'wt', [352, 13.9, 72, 2.7], 'gluten', { alias: ['spaghetti'], check: 'egg' });
f('whole wheat noodles', DRY, 0, 0, 'wt', [350, 14, 71, 2], 'gluten', { alias: ['noodles'], check: 'egg' });
f('ziti', DRY, 0, 0, 'wt', [371, 13, 75, 1.5], 'gluten', { alias: ['ziti pasta', 'penne'], check: 'egg' });
f('whole wheat flour', DRY, 120, 0, 'vol', [340, 13, 71, 2.5], 'gluten');
f('flour', DRY, 125, 0, 'vol', [364, 10, 76, 1], 'gluten', { alias: ['all-purpose flour', 'plain flour'] });
f('whole grain pancake mix', DRY, 130, 0, 'vol', [350, 11, 72, 2.5], 'gluten dairy', { alias: ['pancake mix'], check: 'egg soy' });
f('breadcrumbs', DRY, 108, 0, 'vol', [395, 13, 72, 5], 'gluten', { check: 'dairy egg soy sesame honey' });
f('panko breadcrumbs', DRY, 55, 0, 'vol', [370, 11, 76, 3], 'gluten', { alias: ['panko'], check: 'dairy soy' });
f('baking powder', DRY, 221, 0, 'vol', [53, 0, 28, 0], '', { check: 'gluten', minor: true });
f('cornstarch', DRY, 128, 0, 'vol', [381, .3, 91, .1], '', { alias: ['cornflour'] });
f('sugar', DRY, 200, 0, 'vol', [387, 0, 100, 0]);
f('brown sugar', DRY, 213, 0, 'vol', [380, 0, 98, 0]);
f('honey', DRY, 339, 0, 'vol', [304, .3, 82, 0], 'honey');
f('maple syrup', DRY, 315, 0, 'liq', [260, 0, 67, .1]);
f('chocolate syrup', DRY, 300, 0, 'vol', [279, 2.1, 65, 1.1], '', { check: 'dairy soy' });
f('dark chocolate chips', DRY, 170, 0, 'vol', [500, 5, 62, 28], 'dairy soy', { alias: ['chocolate chips', 'chocolate'], check: 'nuts gluten' });
f('strawberry jam', DRY, 320, 0, 'vol', [278, .4, 69, .1], '', { alias: ['jam', 'jelly'] });
f('peanut butter', DRY, 258, 0, 'vol', [598, 22, 22, 51], 'peanut', { check: 'honey nuts' });
f('almond butter', DRY, 256, 0, 'vol', [614, 21, 19, 56], 'nuts', { check: 'peanut honey' });
f('sunflower seed butter', DRY, 256, 0, 'vol', [617, 17, 23, 55], '', { check: 'nuts peanut honey soy' });
f('tahini', DRY, 240, 0, 'vol', [595, 17, 21, 54], 'sesame', { check: 'nuts peanut' });
f('mixed nuts', DRY, 137, 0, 'vol', [607, 20, 21, 54], 'nuts peanut', { alias: ['nuts', 'walnuts', 'almonds', 'cashews'] });
f('dried fruit', DRY, 150, 0, 'vol', [290, 2.4, 74, .5], '', { alias: ['dried fruits', 'dried cranberries', 'dried apricots'], check: 'nuts' });
f('raisins', DRY, 145, 0, 'vol', [299, 3.1, 79, .5]);
f('date', DRY, 150, 24, 'ea', [277, 1.8, 75, .2], '', { alias: ['medjool date'], check: 'nuts' });
f('chia seeds', DRY, 170, 0, 'vol', [486, 17, 42, 31]);
f('sesame seeds', DRY, 144, 0, 'vol', [573, 18, 23, 50], 'sesame');
f('popcorn kernels', DRY, 200, 0, 'vol', [375, 11, 74, 4.3], '', { alias: ['popcorn'] });
f('whole grain crackers', DRY, 0, 4, 'wt', [430, 9, 70, 14], 'gluten', { alias: ['crackers'], check: 'dairy honey soy sesame nuts' });
f('rice crackers', DRY, 0, 2, 'wt', [390, 7, 82, 3], 'gluten soy', { check: 'sesame fish shellfish dairy honey' });
f('tortilla chips', DRY, 0, 0, 'wt', [490, 7, 65, 22], '', { alias: ['corn chips'], check: 'gluten dairy' });
f('rice paper wrapper', DRY, 0, 9, 'ea', [340, 1, 83, .2], '', { alias: ['rice paper'] });
f('nori', DRY, 0, 2.5, 'ea', [320, 40, 40, 3], '', { u: 'sheet', alias: ['nori sheets', 'nori seaweed'], check: 'shellfish sesame soy gluten' });
f('dried wakame', DRY, 40, 0, 'vol', [230, 14, 40, 3], '', { alias: ['seaweed', 'wakame'], check: 'shellfish', minor: true });
f('canned tuna', DRY, 154, 113, 'ea', [116, 25.5, 0, .8], 'fish', { u: 'can', size: '5 oz / 142 g', alias: ['tuna'], check: 'soy' });
f('canned black beans', DRY, 172, 255, 'ea', [114, 7.5, 20.4, .5], '', { u: 'can', size: '15 oz / 425 g', alias: ['black beans'] });
f('canned chickpeas', DRY, 160, 250, 'ea', [139, 7, 22.5, 2.6], '', { u: 'can', size: '15 oz / 425 g', alias: ['chickpeas', 'garbanzo beans'] });
f('red lentils', DRY, 192, 0, 'vol', [358, 24, 62, 2.2], '', { check: 'gluten' });
f('brown lentils', DRY, 192, 0, 'vol', [352, 24.6, 62, 1.1], '', { alias: ['green lentils', 'lentils'], check: 'gluten' });
f('canned diced tomatoes', DRY, 240, 411, 'ea', [20, .9, 4.3, .2], '', { u: 'can', size: '14.5 oz / 411 g', alias: ['diced tomatoes', 'chopped tomatoes', 'canned tomatoes'] });
f('canned tomato soup', DRY, 250, 305, 'ea', [74, 1.6, 16, .6], 'gluten', { u: 'can', size: '10.75 oz / 305 g, condensed', alias: ['tomato soup'], check: 'dairy' });
f('canned pineapple chunks', DRY, 181, 0, 'vol', [60, .4, 15.7, .1], '', { alias: ['pineapple', 'pineapple chunks'] });
f('pineapple juice', DRY, 250, 0, 'liq', [53, .4, 12.9, .1]);
f('chicken broth', DRY, 240, 0, 'liq', [6, .8, .4, .2], 'meat', { alias: ['chicken stock'], check: 'gluten soy', minor: true });
f('vegetable broth', DRY, 240, 0, 'liq', [5, .2, 1, 0], '', { alias: ['vegetable stock', 'veggie broth'], check: 'gluten soy', minor: true });
f('olive oil', DRY, 216, 0, 'liq', [884, 0, 0, 100]);
f('vegetable oil', DRY, 218, 0, 'liq', [884, 0, 0, 100], '', { alias: ['oil', 'canola oil', 'neutral oil'] });
f('sesame oil', DRY, 218, 0, 'liq', [884, 0, 0, 100], 'sesame', { alias: ['toasted sesame oil'] });
// Herbs, spices and sauces
f('salt', SPICE, 292, 0, 'vol', [0, 0, 0, 0], '', { alias: ['sea salt'], minor: true });
f('black pepper', SPICE, 110, 0, 'vol', [251, 10, 64, 3.3], '', { alias: ['pepper'], minor: true });
f('dried herbs', SPICE, 48, 0, 'vol', [265, 9, 60, 4], '', { alias: ['herbs', 'oregano', 'italian seasoning', 'mixed herbs'], minor: true });
f('cinnamon', SPICE, 125, 0, 'vol', [247, 4, 81, 1.2], '', { minor: true });
f('curry powder', SPICE, 100, 0, 'vol', [325, 14, 56, 14], '', { check: 'gluten', minor: true });
f('chili powder', SPICE, 128, 0, 'vol', [282, 13, 50, 14], '', { check: 'gluten', minor: true });
f('cumin', SPICE, 96, 0, 'vol', [375, 18, 44, 22], '', { alias: ['ground cumin'], minor: true });
f('paprika', SPICE, 109, 0, 'vol', [282, 14, 54, 13], '', { minor: true });
f('matcha powder', SPICE, 96, 0, 'vol', [324, 30, 39, 5], '', { alias: ['matcha'], minor: true });
f('nutritional yeast', SPICE, 75, 0, 'vol', [380, 50, 36, 5], '', { check: 'gluten' });
f('soy sauce', SPICE, 255, 0, 'liq', [53, 8, 4.9, .6], 'soy gluten');
f('tamari', SPICE, 272, 0, 'liq', [60, 10.5, 5.6, .1], 'soy', { alias: ['gluten-free soy sauce', 'gluten-free tamari'], check: 'gluten', label: 'gluten-free tamari' });
f('teriyaki sauce', SPICE, 288, 0, 'liq', [89, 6, 16, 0], 'soy gluten', { check: 'honey sesame fish' });
f('tonkatsu sauce', SPICE, 280, 0, 'liq', [130, 1, 31, 0], 'soy gluten fish');
f('worcestershire sauce', SPICE, 275, 0, 'liq', [78, 0, 19.5, 0], 'fish gluten', { alias: ['worcestershire'] });
f('gochujang', SPICE, 320, 0, 'vol', [220, 5, 45, 2], 'soy gluten', { alias: ['gochujang sauce'] });
f('miso paste', SPICE, 275, 0, 'vol', [198, 12.8, 25.4, 6], 'soy gluten', { alias: ['miso'], check: 'fish' });
f('tomato sauce', SPICE, 250, 0, 'vol', [50, 1.5, 8, 1.5], '', { alias: ['marinara', 'marinara sauce', 'pasta sauce'], check: 'dairy gluten' });
f('salsa', SPICE, 259, 0, 'vol', [32, 1.5, 6.5, .2]);
f('ketchup', SPICE, 272, 0, 'vol', [101, 1, 25, .1], '', { check: 'gluten' });
f('mayonnaise', SPICE, 220, 0, 'vol', [680, 1, .6, 75], 'egg', { alias: ['mayo'], check: 'soy gluten' });
f('rice vinegar', SPICE, 239, 0, 'liq', [18, 0, .1, 0], '', { alias: ['vinegar'], minor: true, check: 'gluten' });
// Frozen
f('frozen peas', COLD, 134, 0, 'vol', [77, 5.2, 13.6, .4], '', { alias: ['peas'] });
f('frozen corn', COLD, 136, 0, 'vol', [88, 3, 19.5, .8], '', { alias: ['corn', 'sweetcorn'] });
f('frozen peas and carrots', COLD, 140, 0, 'vol', [53, 3.4, 10.5, .5], '', { alias: ['peas and carrots'] });
f('frozen shelled edamame', COLD, 155, 0, 'vol', [121, 12, 9, 5], 'soy', { alias: ['shelled edamame', 'edamame'] });
f('frozen edamame in pods', COLD, 118, 0, 'wt', [62, 6, 4.5, 2.6], 'soy', { alias: ['edamame pods'] });
f('frozen whole grain waffle', COLD, 0, 35, 'ea', [272, 6.5, 43, 8], 'gluten dairy egg', { alias: ['waffle', 'whole grain waffles'], check: 'soy nuts' });
f('green tea ice cream', COLD, 132, 0, 'vol', [215, 3.8, 24, 11.5], 'dairy egg', { alias: ['ice cream'], check: 'gluten nuts' });
f('mochi ice cream', COLD, 0, 43, 'ea', [227, 3, 38, 7], 'dairy', { u: 'piece', check: 'egg gluten nuts soy' });
// Cooked at home first. The shopping list asks for the raw food instead.
f('cooked rice', DRY, 158, 0, 'vol', [130, 2.7, 28.2, .3], '', { shop: ['white rice', .36], alias: ['leftover rice'], label: 'cooked, chilled rice' });
f('cooked chicken', MEAT, 140, 0, 'wt', [165, 31, 0, 3.6], 'meat', { shop: ['chicken breast', 1.35] });
// From the tap
f('water', DRY, 237, 0, 'liq', [0, 0, 0, 0], '', { free: true });
f('ice', DRY, 140, 0, 'vol', [0, 0, 0, 0], '', { free: true, alias: ['ice cubes'] });

/** Each limit and the contents that break it. */
export const DIETS = {
  vegetarian: { name: 'Vegetarian', no: ['meat', 'fish', 'shellfish'] },
  vegan: { name: 'Vegan', no: ['meat', 'fish', 'shellfish', 'dairy', 'egg', 'honey'] },
  dairy: { name: 'Dairy-free', no: ['dairy'] },
  gluten: { name: 'Gluten-free', no: ['gluten'] },
  nut: { name: 'Nut-free', no: ['nuts', 'peanut'] },
  egg: { name: 'Egg-free', no: ['egg'] },
  soy: { name: 'Soy-free', no: ['soy'] },
  sesame: { name: 'Sesame-free', no: ['sesame'] },
  fish: { name: 'No fish or shellfish', no: ['fish', 'shellfish'] },
  pork: { name: 'No pork', no: ['pork'] },
};
export const CONTAINS = { gluten: 'gluten or wheat', dairy: 'milk', egg: 'egg', nuts: 'tree nuts', peanut: 'peanut', soy: 'soy', fish: 'fish', shellfish: 'shellfish', sesame: 'sesame', honey: 'honey', meat: 'animal gelatin, fat or rennet' };
export const ALLERGENS = ['gluten', 'dairy', 'egg', 'nuts', 'peanut', 'soy', 'fish', 'shellfish', 'sesame'];
