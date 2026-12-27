import { computed, reactive, watch } from '../../../shared/vue.js';
import { data, isOpen } from '../state.js';
import { RECIPES, SCALES, scaled, makes, unitName, whatName, measure } from '../recipes.js';
import { topicById } from '../skills.js';
import { Food } from '../parts/art.js';
import { Rich, Frac, FracField } from '../parts/bits.js';
import { parse, eq, mixed, same, whySame } from '../frac.js';
export const Recipes = {
  components: { Food, Rich, Frac, FracField }, props: { id: { default: '' } },
  setup(p) {
    const r = computed(() => { const x = RECIPES.find(x => x.id === p.id); return x && isOpen(x) ? x : null; }), shut = computed(() => { const x = RECIPES.find(x => x.id === p.id); return x && !isOpen(x) ? x : null; });
    // Make the saved entry before anything is drawn from it. Computed values below only read.
    // The whole entry is assigned at once: parts added later to the plain object would not be saved.
    const ready = () => { if (!r.value) return; const old = data.recipe[r.value.id]; data.recipe[r.value.id] = { scale: SCALES.some(s => s.id === old?.scale) ? old.scale : 'half', text: Object.fromEntries(SCALES.map(s => [s.id, [...old?.text?.[s.id] ?? []]])) }; };
    watch(r, ready, { immediate: true }); const mine = computed(() => data.recipe[r.value.id]);
    const scale = computed(() => SCALES.find(s => s.id === mine.value.scale)), texts = computed(() => mine.value.text[scale.value.id]);
    const looked = reactive({}), k = i => r.value.id + scale.value.id + i;
    const rows = computed(() => r.value.items.map((it, i) => { const want = scaled(it, scale.value), t = parse(texts.value[i] ?? ''), typed = !!(texts.value[i] ?? '').trim(); const ok = !t.error && eq(t, want); return { it, i, want, typed, ok, once: scale.value.id === 'once', error: typed && looked[k(i)] ? (t.error ?? (ok ? '' : hint(it, want, t))) : '', tip: ok || scale.value.id === 'once' ? measure(it, want) : '', why: ok && !same(t, want) && !(t.form === 'mixed') && t.form !== 'whole' ? whySame(t, want) : '' }; }));
    function hint(it, want, t) { const s = scale.value.id; if (s === 'half') return eq(t, { n: it.a.n * 2, d: it.a.d }) ? 'That is double. This time we need half.' : it.a.n % 2 ? `Cut each piece in 2. The bottom number becomes ${it.a.d * 2}.` : `Half of ${it.a.n} pieces is ${it.a.n / 2}. The bottom number stays the same.`; const by = s === 'double' ? 2 : 3; return eq(t, { n: it.a.n * by, d: it.a.d * by }) ? `That is the same amount as before. Only multiply the top number by ${by}.` : `Take ${it.a.n} × ${by} of the same size pieces. The bottom number does not change.`; }
    const set = (i, v) => { while (texts.value.length < i) texts.value.push(''); texts.value[i] = v; delete looked[k(i)]; };
    return { RECIPES, SCALES, isOpen, topicById, data, r, shut, mine, scale, rows, texts, set, looked, k, makes, unitName, whatName, mixed, show: () => rows.value.forEach(x => { texts.value[x.i] = mixed(x.want); }), clear: () => { texts.value.splice(0); }, print: () => window.print(), all: computed(() => rows.value.every(x => x.ok || x.once)) };
  },
  template: `<div class="view"><template v-if="!r"><h2 class="view-h" tabindex="-1">Recipe book</h2><p class="lead">Real recipes with real fractions. Halve, double or triple one, then bake it with a grown-up.</p><p v-if="shut" class="strip">{{shut.name}} is still closed. It opens after two right answers in each skill of <a :href="'#practice/'+shut.opens">{{topicById(shut.opens).name}}</a>.</p>
      <ul class="shelf"><li v-for="x in RECIPES" :key="x.id" :class="{shut:!isOpen(x)}" :style="{'--tint':x.tint}"><food :id="x.id"/><div><h3>{{x.name}}</h3><a v-if="isOpen(x)" class="btn" :href="'#recipes/'+x.id">Open<span class="lb-sr"> {{x.name}}</span></a><p v-else class="soft">Opens with <a :href="'#practice/'+x.opens">{{topicById(x.opens).name}}</a></p></div></li></ul>
      <label class="check"><input v-model="data.openAll" type="checkbox"> Open every recipe now (for teachers and grown-ups)</label></template>
    <template v-else><p class="up lb-noprint"><a href="#recipes">All recipes</a></p><section class="recipe" :style="{'--tint':r.tint}"><header><food :id="r.id"/><div><h2 class="view-h" tabindex="-1">{{r.name}}</h2><p>Makes about <rich :t="makes(r,scale).replace(/(\\d+ )?\\d+\\/\\d+/,'{$&}')"/></p></div></header>
      <fieldset class="scales lb-noprint"><legend>How much are we baking?</legend><label v-for="s in SCALES" :key="s.id"><input v-model="mine.scale" type="radio" name="scale" :value="s.id"><span>{{s.name}}</span></label></fieldset>
      <p v-if="scale.id!=='once'" class="lb-noprint">Work out each new amount. Anything equal counts, so <frac t="2/4"/> is as good as <frac t="1/2"/>.</p>
      <ul class="amounts"><li v-for="x in rows" :key="r.id+scale.id+x.i" :class="{ok:x.ok}"><span class="was"><frac :t="mixed(x.it.a)"/> {{unitName(x.it,x.it.a)}} {{whatName(x.it,x.it.a)}}</span>
        <template v-if="!x.once"><frac-field class="lb-noprint" :model-value="texts[x.i]??''" :label="'New amount: '+whatName(x.it,x.want)" :bad="!!x.error" :describedby="'tip'+x.i" @update:model-value="set(x.i,$event)" @focusout="looked[k(x.i)]=true" @enter="looked[k(x.i)]=true"/><span class="new" :class="{onlyprint:!x.ok}"><b class="tick" aria-hidden="true"></b><frac :t="mixed(x.want)"/> {{unitName(x.it,x.want)}} {{whatName(x.it,x.want)}}</span></template>
        <span :id="'tip'+x.i" class="tip" role="status"><rich v-if="x.error" class="lb-bad" :t="x.error"/><template v-else><rich v-if="x.why" class="lb-noprint" :t="x.why"/> <span v-if="x.tip">To measure: {{x.tip}}.</span></template></span></li></ul>
      <p v-if="all&&scale.id!=='once'" class="after lb-noprint" role="status">Every amount is right. Print it and bake.</p>
      <div class="lb-row lb-noprint"><button type="button" :class="all||scale.id==='once'?'go':'btn'" @click="print">Print this recipe</button><button v-if="scale.id!=='once'&&!all" type="button" class="btn" @click="show">Show the amounts</button><button v-if="texts.length&&scale.id!=='once'" type="button" class="link" @click="clear">Clear my answers</button></div>
      <h3>How to make it</h3><ol><li v-for="s in r.steps" :key="s">{{s}}</li></ol><p v-if="scale.id!=='once'">{{r.pan??'Bake in batches if it does not fit. The oven temperature stays the same.'}}</p><p class="soft">{{r.note}} Ask a grown-up to handle the oven{{r.id==='pancakes'?' and the hot pan':''}}.</p></section></template></div>`,
};
