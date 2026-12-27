// Small pieces used by several screens.
import { h, ref, computed } from '../../shared/vue.js';
import { dish, bao } from './art.js';
import { SLOTS, KINDS, slotName, lineText, minutesText, labelChecks, notes, goodFor, fits } from './recipes.js';
import { DIETS, CONTAINS, ALLERGENS } from './foods.js';
import { data, find, all } from './state.js';
import { search } from './search.js';
import { ModalBox } from '../../shared/ui.js';
const toNode = ([t, a, k]) => h(t, a, k.map(toNode));
const cache = new Map();
export const DishArt = { props: { r: Object }, setup: p => () => { const r = p.r; if (!r) return h('svg', { viewBox: '0 0 160 120', class: 'fb-dish', 'aria-hidden': 'true' }); if (r.own) return toNode(dish(r)); if (!cache.has(r.id)) cache.set(r.id, dish(r)); return toNode(cache.get(r.id)); } };
export const BaoArt = { props: { pose: String }, setup: p => () => toNode(bao({ pose: p.pose })) };
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
/** Tags, warnings, ingredients and steps. Used on the recipe page and in shared links. */
export const RecipeBody = {
  props: { r: Object, n: Number, est: Boolean, diets: { type: Array, default: () => [] } }, emits: ['hide'],
  setup(p) {
    const scale = computed(() => p.n / p.r.serves);
    return {
      KINDS, minutesText, scale, list, lines: computed(() => p.r.items.map(i => lineText(i, scale.value, data.set.units))),
      good: computed(() => goodFor(p.r).filter(d => ['vegan', 'vegetarian', 'dairy', 'gluten', 'nut', 'egg'].includes(d) && !(d === 'vegetarian' && fits(p.r, ['vegan']))).map(d => DIETS[d].name)),
      contains: computed(() => ALLERGENS.filter(a => p.r.has.has(a)).map(a => CONTAINS[a])), warn: computed(() => labelChecks(p.r, p.diets).map(x => `${x.food} (some contain ${list(x.may.map(m => CONTAINS[m] ?? m))})`)), notes: computed(() => notes(p.r)),
    };
  },
  template: `<div class="body">
    <div class="facts"><p><b>{{minutesText(r)}}</b> · {{r.slots.map(k=>KINDS[k].toLowerCase()).join(' or ')}} · recipe serves {{r.serves}}</p>
      <p v-if="good.length" class="tags"><span v-for="g in good">{{g}}</span></p>
      <p v-if="contains.length"><b>Contains:</b> {{list(contains)}}.</p>
      <p v-if="r.own&&r.unknown.length"><b>Not checked by the app:</b> {{list(r.unknown)}}.</p>
      <p v-if="warn.length" class="warn"><b>Check the label:</b> {{warn.join('; ')}}.</p>
      <p v-if="est&&r.est" class="est"><b>One portion, estimated:</b> about {{r.est.kcal}} calories, {{r.est.p}} g protein, {{r.est.c}} g carbohydrate, {{r.est.f}} g fat. <button type="button" class="text" @click="$emit('hide')">Hide estimates</button></p></div>
    <div class="cols"><section><h3>Ingredients</h3><slot></slot><ul class="ing"><li v-for="l in lines">{{l}}</li></ul></section>
    <section><h3>Steps</h3><p v-if="r.ahead" class="ahead"><b>The day before:</b> {{r.ahead}}</p><ol class="steps"><li v-for="s in r.steps">{{s}}</li></ol><p v-if="!r.steps.length">No steps were written for this one.</p>
    <ul v-if="notes.length" class="lb-small care"><li v-for="x in notes">{{x}}</li></ul></section></div></div>`,
};
/** Choosing a meal by hand for one place in the plan. */
export const PickMeal = {
  components: { ModalBox, DishArt }, props: { open: Boolean, slotKey: String }, emits: ['update:open', 'pick'],
  setup(p, { emit }) {
    const q = ref(''), any = ref(false), text = ref('');
    const found = computed(() => p.open ? search(all.value, q.value, { kind: any.value ? '' : p.slotKey[0], diets: data.set.diets }, fits).found.slice(0, 60) : []);
    const done = e => { emit('pick', e); emit('update:open', false); q.value = text.value = ''; };
    return { q, any, text, found, slotName, minutesText, done, write: () => text.value.trim() && done({ text: text.value.trim().slice(0, 80) }), shut: v => emit('update:open', v) };
  },
  template: `<modal-box :open="open" :title="'Choose: '+slotName(slotKey).toLowerCase()" @update:open="shut">
    <label class="field">Search <input type="search" v-model="q" placeholder="spinach, chicken, 20 minutes"></label>
    <label class="tick"><input type="checkbox" v-model="any"> Show meals for any time of day</label>
    <ul class="picks"><li v-for="r in found" :key="r.id"><button type="button" @click="done({id:r.id})"><dish-art :r="r"/><span><b>{{r.name}}</b><small>{{minutesText(r)}}</small></span></button></li></ul>
    <p v-if="!found.length">Nothing fits that search and your limits.</p>
    <form class="writein" @submit.prevent="write"><label class="field">Or write something else <input v-model="text" maxlength="80" placeholder="Dinner at Sam's"></label><button class="btn">Use this</button></form>
    <button type="button" class="text" @click="done(null)">Leave this one empty</button></modal-box>`,
};
export const nextSlot = (day, hour) => { const ends = { b: 10, s1: 11.5, l: 14, s2: 17, d: 20.5, s3: 24 }; return SLOTS.map(s => s.key).find(k => k in day && hour < ends[k]) ?? ''; };
export { find };
