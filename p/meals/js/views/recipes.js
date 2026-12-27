import { ref, computed, watch } from '../../../shared/vue.js';
import { data, all, find, like, dislike, removeOwn, saveOwn, now, current, swap, cookFor, put } from '../state.js';
import { DIETS, CONTAINS, FOODS } from '../foods.js';
import { KINDS, SLOTS, minutesText, fits, slotName, lineText } from '../recipes.js';
import { search } from '../search.js';
import { readRecipe, ownRecipe } from '../paste.js';
import { addDays, fmt, diffDays, isDay } from '../../../shared/dates.js';
import { ShareBox, say } from '../../../shared/ui.js';
import { DishArt, RecipeBody } from '../parts.js';
import { recipePayload } from '../sharing.js';
// Kept while moving between a recipe and the results.
const q = ref(''), kind = ref(''), maxTime = ref(0), mine = ref(''), limits = ref(true);
export const RecipesView = {
  components: { DishArt },
  setup() {
    const result = computed(() => search(all.value, q.value, { kind: kind.value, maxTime: maxTime.value, diets: limits.value ? data.set.diets : [], only: mine.value === 'fav' ? r => data.fav.includes(r.id) : mine.value === 'own' ? r => r.own : null }, fits));
    return { q, kind, maxTime, mine, limits, result, KINDS, data, minutesText, limitNames: computed(() => data.set.diets.map(d => DIETS[d].name).join(', ')), clear() { q.value = kind.value = mine.value = ''; maxTime.value = 0; } };
  },
  template: `<div class="recipes"><div class="top"><div><h2 tabindex="-1">Recipes</h2></div><div class="acts"><a class="btn" href="#add">Add your own</a></div></div>
    <form class="finder card" role="search" @submit.prevent><label class="field">Search by food, time or tag <input type="search" v-model="q" placeholder="use up the spinach, chicken 30 minutes, vegan"></label>
    <div class="two"><label class="field">Meal <select v-model="kind"><option value="">Any</option><option v-for="(n,k) in KINDS" :value="k">{{n}}</option></select></label><label class="field">Time <select v-model.number="maxTime"><option :value="0">Any</option><option v-for="t in [10,20,30,45]" :value="t">{{t}} minutes or less</option></select></label><label class="field">Show <select v-model="mine"><option value="">All recipes</option><option value="fav">Liked</option><option value="own">Your own</option></select></label></div>
    <label v-if="data.set.diets.length" class="tick"><input type="checkbox" v-model="limits"> Only meals that fit: {{limitNames}}</label></form>
    <p class="count" role="status">{{result.found.length}} {{result.found.length===1?'recipe':'recipes'}}<template v-if="result.fixed">. Showing results for “{{result.fixed}}”</template></p>
    <ul class="grid"><li v-for="r in result.found" :key="r.id"><a :href="'#recipe/'+r.id"><dish-art :r="r"/><b>{{r.name}}</b><small>{{minutesText(r)}}<template v-if="r.own"> · yours</template><template v-if="data.fav.includes(r.id)"> · liked</template><template v-if="data.no.includes(r.id)"> · not suggested</template></small></a></li></ul>
    <p v-if="!result.found.length" class="onnight">Nothing matches. Try one food at a time, or allow more time. <button type="button" class="text" @click="clear">Clear the search</button></p></div>`,
};
export const RecipeView = {
  components: { DishArt, RecipeBody, ShareBox }, props: { id: String, date: String, slotKey: String }, emits: ['go'],
  setup(p, { emit }) {
    const r = computed(() => find(p.id)), plan = computed(() => isDay(p.date ?? '') ? data.plans.find(x => p.date >= x.start && p.date <= addDays(x.start, 6)) : null), d = computed(() => plan.value ? diffDays(plan.value.start, p.date) : -1), entry = computed(() => plan.value?.days[d.value]?.[p.slotKey]);
    const inPlan = computed(() => entry.value?.id === p.id), planned = computed(() => inPlan.value ? cookFor(plan.value, d.value, p.slotKey) : 0), n = ref(2), share = ref(false), sure = ref(false);
    watch(() => [p.id, planned.value], () => { n.value = planned.value || r.value?.serves || 2; }, { immediate: true });
    const when = ref(''), slot = ref(''); const places = computed(() => data.plans.filter(x => addDays(x.start, 6) >= now.value).flatMap(x => x.days.map((_, i) => ({ plan: x, i, date: addDays(x.start, i) })).filter(x => x.date >= now.value)));
    return {
      r, n, data, inPlan, plan, d, planned, entry, share, sure, like, dislike, fmt, slotName, SLOTS, places, when, slot, payload: computed(() => r.value && share.value ? recipePayload(r.value, n.value) : null), hide() { data.set.est = false; },
      step(x) { n.value = Math.max(.5, Math.min(60, Math.round((n.value + x) * 2) / 2)); if (inPlan.value && !entry.value.left) { const extra = planned.value - (entry.value.n || plan.value.people * (plan.value.size || 1)); entry.value.n = Math.max(.5, n.value - extra); } },
      doSwap() { const x = swap(plan.value, d.value, p.slotKey); if (x) emit('go', `recipe/${x.id}/${p.date}/${p.slotKey}`, true); },
      addTo() { const x = places.value.find(v => v.date === when.value); if (x && slot.value) { put(x.plan, x.i, slot.value, { id: p.id }); when.value = slot.value = ''; } }, remove() { removeOwn(p.id); emit('go', 'recipes'); }, back: () => history.length > 1 ? history.back() : emit('go', 'recipes'),
    };
  },
  template: `<div class="recipe"><button type="button" class="btn lb-noprint" @click="back">Back</button><section v-if="!r" class="card"><h2 tabindex="-1">Recipe not found</h2><p>It may have been deleted. <a href="#recipes">See all recipes</a></p></section>
    <article v-else class="card"><div class="lead"><dish-art :r="r"/><div><p v-if="inPlan" class="when">{{fmt(date,{weekday:'long',month:'short',day:'numeric'})}}, {{slotName(slotKey).toLowerCase()}}<em v-if="entry.left"> (leftovers)</em></p><h2 tabindex="-1">{{r.name}}</h2>
      <div class="acts lb-noprint"><a v-if="r.steps.length" class="btn main" :href="'#cook/'+r.id+'/'+n">Cook this</a><button v-if="inPlan" type="button" class="btn" @click="doSwap">Swap it</button><button type="button" class="btn" :aria-pressed="data.fav.includes(r.id)" @click="like(r.id)">{{data.fav.includes(r.id)?'Liked':'Like'}}</button><button type="button" class="btn" @click="share=true">Share</button><button type="button" class="btn" :aria-pressed="data.no.includes(r.id)" @click="dislike(r.id)">{{data.no.includes(r.id)?'Suggest it again':'Do not suggest'}}</button></div></div></div>
    <recipe-body :r="r" :n="n" :est="data.set.est" :diets="data.set.diets" @hide="hide"><div class="stepper lb-noprint" role="group" aria-label="Portions"><button type="button" @click="step(-1)" aria-label="Fewer portions" :disabled="n<=.5">−</button><output aria-live="polite">{{n}} {{n===1?'portion':'portions'}}</output><button type="button" @click="step(1)" aria-label="More portions">+</button></div></recipe-body>
    <form v-if="places.length" class="addto lb-noprint" @submit.prevent="addTo"><label class="field">Put it in your plan <select v-model="when" required><option value="" disabled>Day</option><option v-for="x in places" :value="x.date">{{fmt(x.date)}}</option></select></label><label class="field">Meal <select v-model="slot" required><option value="" disabled>Meal</option><option v-for="s in SLOTS" :value="s.key">{{s.name}}</option></select></label><button class="btn">Add</button></form>
    <div v-if="r.own" class="acts lb-noprint"><a class="btn" :href="'#edit/'+r.id">Edit</a><button v-if="!sure" type="button" class="btn" @click="sure=true">Delete…</button><button v-else type="button" class="btn danger" @click="remove">Delete this recipe</button></div>
    <share-box v-model:open="share" title="Share this recipe" kind="recipe" :payload="payload" :text="r.name" :includes="r.own?['your recipe as you wrote it','the number of portions']:['the recipe','the number of portions']" :leaves-out="['your plan','food limits and allergies','calorie and protein numbers']"/></article></div>`,
};
const blank = () => ({ id: '', name: '', serves: 2, minutes: 30, slots: ['d'], ingredients: '', steps: '', suits: [] });
export const OwnForm = {
  props: { id: String }, emits: ['go'],
  setup(p, { emit }) {
    const old = p.id && find(p.id); if (old && data.ownDraft?.id !== p.id) data.ownDraft = { id: old.id, name: old.name, serves: old.serves, minutes: old.minutes, slots: [...old.slots], ingredients: old.lines.join('\n'), steps: old.steps.join('\n'), suits: [...old.suits] };
    if (!data.ownDraft || (!p.id && data.ownDraft.id)) data.ownDraft = blank(); const f = computed(() => data.ownDraft ?? blank()), paste = ref(''), error = ref('');
    const made = computed(() => ownRecipe({ id: f.value.id, name: f.value.name.trim() || 'Untitled', serves: +f.value.serves, minutes: +f.value.minutes, slots: f.value.slots, lines: f.value.ingredients.split('\n').filter(x => x.trim()), steps: f.value.steps.split('\n').filter(x => x.trim()), suits: f.value.suits }, { trustSuits: true }));
    const clash = d => (made.value?.items ?? []).filter(i => i.food && FOODS[i.food].has.some(x => DIETS[d].no.includes(x))).map(i => i.food);
    return {
      f, paste, error, DIETS, KINDS, made, clash, CONTAINS, lineText, data,
      read() { const x = readRecipe(paste.value); if (!x.name && !x.ingredients) return; Object.assign(data.ownDraft, { name: x.name || f.value.name, ingredients: x.ingredients || f.value.ingredients, steps: x.steps || f.value.steps, serves: x.serves || f.value.serves, minutes: x.minutes || f.value.minutes }); paste.value = ''; say('Filled in below. Check it before you save.'); },
      toggle(l, x) { const i = l.indexOf(x); if (i < 0) l.push(x); else l.splice(i, 1); },
      save() { error.value = !f.value.name.trim() ? 'Give the recipe a name.' : !f.value.ingredients.trim() ? 'Add at least one ingredient.' : !f.value.slots.length ? 'Choose at least one meal of the day.' : ''; if (error.value) return; const id = saveOwn({ ...made.value, editing: !!f.value.id }); data.ownDraft = null; say('Recipe saved.'); emit('go', 'recipe/' + id, true); },
      cancel() { data.ownDraft = null; emit('go', p.id ? 'recipe/' + p.id : 'recipes'); },
    };
  },
  template: `<div class="own"><h2 tabindex="-1">{{f.id?'Edit your recipe':'Add your own meal'}}</h2>
    <details v-if="!f.id" class="card" open><summary>Paste a recipe</summary><label class="field">The whole recipe as text <textarea v-model="paste" rows="5" placeholder="Name, then Ingredients, then Method"></textarea></label><button type="button" class="btn" :disabled="!paste.trim()" @click="read">Fill in the form</button></details>
    <form class="card form" novalidate @submit.prevent="save"><label class="field">Name <input v-model="f.name" maxlength="80"></label><div class="two"><label class="field">Serves <input type="number" min="1" max="50" v-model.number="f.serves"></label><label class="field">Minutes <input type="number" min="1" max="1440" v-model.number="f.minutes"></label></div>
      <fieldset><legend>Good for</legend><div class="chips"><label v-for="(n,k) in KINDS" class="chip"><input type="checkbox" :checked="f.slots.includes(k)" @change="toggle(f.slots,k)"><span>{{n}}</span></label></div></fieldset>
      <label class="field">Ingredients, one on each line <textarea v-model="f.ingredients" rows="7" placeholder="2 cups milk&#10;1 can black beans&#10;500 g ground beef"></textarea></label>
      <div v-if="made" class="reading"><p><b>How the app reads it</b></p><ul><li v-for="i in made.items">{{lineText(i,1,data.set.units)}} <small v-if="!i.food">(not in the food list, kept as you wrote it)</small></li></ul></div>
      <label class="field">Steps, one on each line <textarea v-model="f.steps" rows="6" placeholder="Chop the onion.&#10;Simmer for 20 minutes."></textarea></label><p class="lb-small">Times such as “20 minutes” turn into timers when you cook. Cook chicken, turkey and reheated food to 165°F (74°C), and ground meat to 160°F (71°C).</p>
      <fieldset><legend>I have checked that this is</legend><p class="lb-small">With a food limit on, a plan uses your recipe only if you tick it here.</p><div class="chips"><label v-for="(d,k) in DIETS" class="chip" :class="{off:clash(k).length}"><input type="checkbox" :checked="f.suits.includes(k)&&!clash(k).length" :disabled="clash(k).length>0" @change="toggle(f.suits,k)"><span>{{d.name}}<small v-if="clash(k).length"> (has {{clash(k)[0]}})</small></span></label></div></fieldset>
      <p v-if="error" class="lb-bad" role="alert">{{error}}</p><div class="acts"><button class="btn main">Save recipe</button><button type="button" class="btn" @click="cancel">Cancel</button></div></form></div>`,
};
