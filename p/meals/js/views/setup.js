// Limits, people and one button: the first screen, and the start of every new week.
import { ref, computed } from '../../../shared/vue.js';
import { data, now, nextStart, current, makePlan, overlapping, useUpFoods, all, options, like, find, SIZES, TIMES, own } from '../state.js';
import { DIETS } from '../foods.js';
import { SLOTS, fits } from '../recipes.js';
import { pool, DAYS, shopping } from '../planner.js';
import { addDays, fmt, isDay, range } from '../../../shared/dates.js';
import { BaoArt, DishArt } from '../parts.js';
const quick = [['none', 'No limits', []], ['vegetarian', 'Vegetarian', ['vegetarian']], ['dairy', 'Dairy-free', ['dairy']]];
export const SetupView = {
  components: { BaoArt, DishArt }, emits: ['go'],
  setup(_, { emit }) {
    const s = data.set, first = computed(() => !data.plans.length), start = ref(nextStart.value), busy = ref(false);
    const last = computed(() => data.plans.filter(p => p.start < start.value).at(-1)), again = computed(() => last.value ? [...new Set(last.value.days.flatMap(d => Object.values(d).map(e => e?.id)))].map(find).filter(Boolean) : []);
    const counts = computed(() => SLOTS.filter(x => s.slots.includes(x.key)).map(x => ({ name: x.name, n: pool(all.value, x.key, options()).length }))), thin = computed(() => counts.value.filter(x => !x.n));
    const sample = computed(() => {
      const slot = s.slots.includes('d') ? 'd' : s.slots[0];
      if (!slot || !s.people) return null;
      const choices = pool(all.value, slot, options()).slice(0,12);
      for (const second of choices.slice(1)) {
        const dishes = [choices[0], second], days = dishes.map(r => ({[slot]:{id:r.id}}));
        const shared = shopping({days, people:s.people, size:s.size},find,s.units).find(x => x.meals.length > 1);
        if (shared) return { dishes, shared };
      }
      return null;
    });
    const lost = computed(() => isDay(start.value) ? overlapping(start.value) : []);
    const missing = computed(() => useUpFoods.value.filter(f => !s.slots.some(k => pool(all.value, k, options()).some(r => r.items.some(i => i.food === f)))));
    const left = computed(() => own.value.filter(r => s.diets.length && !fits(r, s.diets)).length);
    return {
      sample, counts, s, data, DIETS, SLOTS, SIZES, TIMES, quick, first, start, now, busy, again, like, thin, lost, missing, left, fmt, addDays, useUpFoods, current, max: computed(() => addDays(now.value, 60)),
      isQuick: q => q[2].length === s.diets.length && q[2].every(d => s.diets.includes(d)), setQuick: q => { s.diets = [...q[2]]; },
      toggle(l, x) { const i = l.indexOf(x); if (i < 0) l.push(x); else l.splice(i, 1); },
      go() { if (!s.slots.length) return; if (!isDay(start.value) || start.value < addDays(now.value, -6)) start.value = now.value; makePlan(start.value); emit('go', 'week/' + start.value); }, days: DAYS, range,
    };
  },
  template: `<div class="setup"><div class="hello" v-if="first"><bao-art pose="wave"/><div><h2 tabindex="-1">What can you eat?</h2><p>Pick your limits and press the button. You get 7 days of meals and one shopping list, and you can swap anything.</p></div></div>
    <div v-else><h2 tabindex="-1">Plan 7 days</h2><p>Meals from your last few plans are mostly skipped. Meals you like come up more often.</p></div>
    <details class="card" v-if="first && sample">
      <summary style="cursor:pointer">See how two meals become one shopping list</summary>
      <div style="display:flex;gap:1rem;text-align:center">
        <div v-for="(r,i) in sample.dishes" :key="r.id" style="flex:1;min-width:0">
          <b>Day {{i+1}}</b><dish-art :r="r" style="display:block;width:100%;max-width:8rem;margin:auto"/>{{r.name}}
        </div>
      </div>
      <p>For both meals together, buy <b>{{sample.shared.text}} {{sample.shared.name}}</b>. This example changes with your choices.</p>
    </details>
    <form class="card form" @submit.prevent="go">
      <fieldset><legend>Food limits</legend><div class="chips big"><button v-for="q in quick" type="button" :aria-pressed="isQuick(q)" @click="setQuick(q)">{{q[1]}}</button></div>
        <details :open="s.diets.length>1||undefined"><summary>More limits and allergies</summary><div class="chips"><label v-for="(d,k) in DIETS" class="chip"><input type="checkbox" :checked="s.diets.includes(k)" @change="toggle(s.diets,k)"><span>{{d.name}}</span></label></div></details>
        <p v-if="s.diets.length" class="note">The filters go by ingredients. Brands differ, so check every label. If you have an allergy, do not rely on this app alone.</p></fieldset>
      <div class="two"><label class="field">People eating <input type="number" min="1" max="20" inputmode="numeric" v-model.number="s.people" @change="s.people=Math.min(20,Math.max(1,Math.round(+s.people||1)))"></label>
      <label class="field">Portion size <select v-model.number="s.size"><option v-for="x in SIZES" :value="x">{{x===1?'As written':x===1.25?'A quarter more':x===1.5?'Half more':'Double'}}</option></select></label></div>
      <p v-if="s.slots.length">{{s.people}} {{s.people===1?'person':'people'}} · 7 days of {{counts.map(x=>x.name.toLowerCase()).join(', ')}}</p>
      <button class="btn main" :disabled="!s.slots.length||thin.length===s.slots.length">{{first?'Fill my week':'Fill these 7 days'}}</button>
      <p v-if="lost.length" class="note">This replaces your plan that starts {{fmt(lost[0].start)}}. You can undo it.</p>
      <p v-if="!s.slots.length" class="lb-bad">Choose at least one meal of the day below.</p>
      <p v-else-if="thin.length" class="lb-bad" role="status">No recipe fits all of your choices for: {{thin.map(x=>x.name.toLowerCase()).join(', ')}}. Allow more time, or add your own meal.</p>
      <fieldset v-if="again.length"><legend>Would you eat these again?</legend><p class="lb-small">Tap the ones you liked in your last plan.</p><div class="chips"><button v-for="r in again" type="button" :aria-pressed="data.fav.includes(r.id)" @click="like(r.id)"><svg viewBox="0 0 20 18" width="16" aria-hidden="true"><path d="M10 17C2 11 1 8 1 5.5C1 2 7 0 10 4.5C13 0 19 2 19 5.5C19 8 18 11 10 17Z" :fill="data.fav.includes(r.id)?'currentColor':'none'" stroke="currentColor" stroke-width="1.8"/></svg>{{r.name}}</button></div></fieldset>
      <details class="more" :open="!first||undefined"><summary>More choices</summary>
        <fieldset><legend>Meals each day</legend><div class="chips"><label v-for="x in SLOTS" class="chip"><input type="checkbox" :checked="s.slots.includes(x.key)" @change="toggle(s.slots,x.key)"><span>{{x.name}}</span></label></div></fieldset>
        <div class="two"><label class="field">Longest cooking time <select v-model.number="s.maxTime"><option v-for="t in TIMES" :value="t">{{t?t+' minutes':'Any'}}</option></select></label>
        <label class="field">First day <input type="date" v-model="start" :min="now" :max="max"></label></div>
        <label class="field">Food to use up <input v-model="data.useUp" maxlength="200" placeholder="spinach, carrots"></label>
        <p v-if="data.useUp.trim()" class="lb-small" role="status">{{useUpFoods.length?'Will look for meals with: '+useUpFoods.join(', ')+'.':'None of the recipes use that.'}} <template v-if="missing.length">Nothing that fits your limits uses {{missing.join(' or ')}}.</template></p>
        <label class="tick"><input type="checkbox" v-model="s.leftovers"> Cook some dinners double, and eat the rest for lunch the next day</label>
        <p v-if="left" class="lb-small">{{left}} of your own recipes {{left===1?'is':'are'}} not marked as fitting these limits, so {{left===1?'it stays':'they stay'}} out of the plan.</p>
      </details></form></div>`,
};
