// What a person sees after opening a link. Nothing here changes saved data until they choose to.
import { ref, computed, watch } from '../../../shared/vue.js';
import { data, find, now, addPlan, overlapping, saveOwn, own } from '../state.js';
import { SECTIONS } from '../foods.js';
import { SLOTS, minutesText } from '../recipes.js';
import { shopping, DAYS } from '../planner.js';
import { addDays, fmt } from '../../../shared/dates.js';
import { ModalBox, ShareBox, say } from '../../../shared/ui.js';
import { DishArt, RecipeBody } from '../parts.js';
import { listPayload } from '../sharing.js';
const hash = s => { let a = 7; for (const c of s) a = (a * 31 + c.charCodeAt(0)) >>> 0; return 'k' + a.toString(36) + s.length.toString(36); };
export const SharedView = {
  components: { DishArt, RecipeBody, ModalBox, ShareBox }, props: { it: Object, mark: String }, emits: ['go', 'close'],
  setup(p, { emit }) {
    const key = computed(() => hash(p.mark)), peek = ref(null), openPeek = ref(false), share = ref(false), ask = ref(false), n = ref(p.it.n ?? 2);
    watch(() => p.it, () => { n.value = p.it.n ?? 2; ask.value = false; });
    const from = id => p.it.find?.(id) ?? find(id);
    // Ticks on a shared list are kept on this device, for the last few lists only.
    const items = computed(() => p.it.kind === 'list' ? p.it.items : p.it.kind === 'plan' ? shopping(p.it.plan, from, data.set.units).map(x => ({ ...x, got: false })) : []);
    const ticks = computed(() => data.shared[key.value]?.t ?? {}), got = i => ticks.value[i] ?? items.value[i].got;
    function tick(i) { const v = !got(i); if (!data.shared[key.value]) { const old = Object.entries(data.shared).sort((a, b) => b[1].at - a[1].at).slice(0, 7); data.shared = { ...Object.fromEntries(old), [key.value]: { at: Date.now(), t: {} } }; } data.shared[key.value].t[i] = v; }
    const groups = computed(() => SECTIONS.map(s => ({ s, list: items.value.map((x, i) => ({ ...x, i, got: got(i) })).filter(x => x.section === s).sort((a, b) => a.got - b.got) })).filter(g => g.list.length));
    const start = computed(() => p.it.kind === 'plan' && addDays(p.it.plan.start, DAYS - 1) >= now.value ? p.it.plan.start : now.value), lost = computed(() => p.it.kind === 'plan' ? overlapping(start.value) : []);
    function savePlan() {
      if (lost.value.length && !ask.value) { ask.value = true; return; } const map = {};
      for (const r of p.it.own) map[r.id] = keep(r);
      const plan = JSON.parse(JSON.stringify(p.it.plan)); plan.start = start.value; for (const d of plan.days) for (const e of Object.values(d)) if (e?.id && map[e.id]) e.id = map[e.id];
      addPlan(plan, 'Saved as your plan.'); emit('go', 'week/' + plan.start);
    }
    const keep = r => own.value.find(o => o.name === r.name && o.lines.join() === r.lines.join())?.id ?? saveOwn({ ...r, suits: [] });
    return {
      data, SLOTS, fmt, addDays, minutesText, from, peek, openPeek, share, ask, n, groups, tick, lost, start, savePlan, items, done: computed(() => items.value.filter((_, i) => got(i)).length), show(id) { peek.value = from(id); openPeek.value = true; },
      saveRecipe() { if (!p.it.r.own) emit('go', 'recipe/' + p.it.r.id); else { const id = keep(p.it.r); say('Saved to your recipes.'); emit('go', 'recipe/' + id); } }, payload: computed(() => share.value ? listPayload(p.it.title ?? 'Shopping list', items.value.map((x, i) => ({ ...x, got: got(i) }))) : null), print: () => window.print(),
    };
  },
  template: `<div class="shared"><p class="someone">Someone shared this with you. <button type="button" class="text" @click="$emit('close')">Close it and open your own Full Bowl</button></p>
    <article v-if="it.kind==='recipe'" class="card"><div class="lead"><dish-art :r="it.r"/><div><h2 tabindex="-1">{{it.r.name}}</h2><p v-if="it.r.own" class="note">A recipe written by the person who sent it. The app has not checked it.</p><button type="button" class="btn main" @click="saveRecipe">{{it.r.own?'Save to my recipes':'Open the recipe'}}</button></div></div><recipe-body :r="it.r" :n="n" :est="false" :diets="data.set.diets"><p>For {{n}} {{n===1?'portion':'portions'}}</p></recipe-body></article>
    <template v-if="it.kind==='plan'"><div class="top"><div><h2 tabindex="-1">Meals for {{fmt(it.plan.start,{month:'long',day:'numeric'})}} to {{fmt(addDays(it.plan.start,6),{month:'long',day:'numeric'})}}</h2><p>{{it.plan.people}} portions of each meal</p></div><div class="acts"><button type="button" class="btn main" @click="savePlan">{{ask?'Yes, replace my plan':'Use as my plan'}}</button><button v-if="ask" type="button" class="btn" @click="ask=false">Keep mine</button><button type="button" class="btn" @click="print">Print</button></div></div><p v-if="ask" class="onnight" role="alert">You already have a plan for some of these days. Saving this one replaces it. You can undo that.</p>
      <ol class="rail"><li v-for="(d,i) in it.plan.days" class="ticket"><h3><span>{{fmt(addDays(it.plan.start,i),{weekday:'long'})}}</span><small>{{fmt(addDays(it.plan.start,i),{month:'short',day:'numeric'})}}</small></h3><div v-for="s in SLOTS.filter(s=>d[s.key])" class="meal"><p class="when">{{s.name}}<em v-if="d[s.key].left"> leftovers</em></p><button v-if="d[s.key].id" type="button" class="what" @click="show(d[s.key].id)"><dish-art :r="from(d[s.key].id)"/><span>{{from(d[s.key].id).name}}</span></button><p v-else class="what plain">{{d[s.key].text}}</p></div></li></ol></template>
    <template v-if="it.kind!=='recipe'&&items.length"><div class="top"><div><component :is="it.kind==='list'?'h2':'h3'" tabindex="-1" class="listname">{{it.kind==='list'?it.title:'Shopping list'}}</component><p role="status">{{done}} of {{items.length}} in the basket. Your ticks are saved on this device.</p></div><div class="acts lb-noprint"><button type="button" class="btn" @click="share=true">Send back with ticks</button></div></div>
      <div class="aisles"><section v-for="g in groups" :key="g.s" class="card aisle"><h3>{{g.s}}</h3><ul class="list"><li v-for="x in g.list" :key="x.i" :class="{got:x.got}"><label class="item"><input type="checkbox" :checked="x.got" @change="tick(x.i)"><span><b>{{x.name}}</b> <span class="amt">{{x.text}}</span></span></label></li></ul></section></div></template>
    <modal-box v-model:open="openPeek" :title="peek?.name||''"><recipe-body v-if="peek" :r="peek" :n="it.plan?.people||peek.serves" :est="false" :diets="data.set.diets"/></modal-box>
    <share-box v-model:open="share" title="Share the list" kind="list" :payload="payload" text="Shopping list" :includes="[items.length+' things to buy','what is ticked so far']" :leaves-out="['anything else saved on this device']"/></div>`,
};
