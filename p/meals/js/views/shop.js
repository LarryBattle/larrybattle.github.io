import { ref, computed, nextTick } from '../../../shared/vue.js';
import { data, now, current, find } from '../state.js';
import { SECTIONS } from '../foods.js';
import { shopping, DAYS } from '../planner.js';
import { labelChecks, describe } from '../recipes.js';
import { addDays, diffDays, fmt } from '../../../shared/dates.js';
import { ShareBox, say } from '../../../shared/ui.js';
import { animate } from '../../../shared/motion.js';
import { BaoArt } from '../parts.js';
import { listPayload } from '../sharing.js';
const BASICS = ['salt', 'black pepper', 'olive oil', 'vegetable oil', 'sugar', 'brown sugar', 'flour', 'cornstarch', 'dried herbs', 'cinnamon'];
export const ShopView = {
  components: { ShareBox, BaoArt }, props: { start: String }, emits: ['go'],
  setup(p, { emit }) {
    const upcoming = computed(() => data.plans.filter(x => addDays(x.start, DAYS) > now.value)), plan = computed(() => data.plans.find(x => x.start === p.start) ?? current.value ?? upcoming.value[0] ?? data.plans.at(-1));
    const passed = computed(() => plan.value ? Math.max(0, Math.min(DAYS, diffDays(plan.value.start, now.value))) : 0), whole = ref(false), share = ref(false), withHome = ref(false), extra = ref(''), el = ref(null);
    const from = computed(() => whole.value || passed.value >= DAYS ? 0 : passed.value);
    const items = computed(() => plan.value ? shopping(plan.value, find, data.set.units, from.value).map(x => { const got = plan.value.got[x.key] ?? 0; return { ...x, got: got === true || got >= x.need * .99, more: got !== true && got > 0 && got < x.need * .99, home: !!data.home[x.key], check: labelChecks(describe({ items: [{ food: x.key, q: 1, u: 'g', text: x.name }], serves: 1 }), data.set.diets)[0]?.may } }) : []);
    const live = computed(() => items.value.filter(x => !x.home)), groups = computed(() => SECTIONS.map(s => ({ s, list: live.value.filter(x => x.section === s && !x.got) })).filter(g => g.list.length));
    const slide = key => nextTick(() => animate(el.value?.querySelector(`[data-k="${CSS.escape(key)}"]`), [{ transform: 'translateY(-26px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 280));
    return {
      data, plan, upcoming, passed, whole, share, withHome, extra, el, groups, fmt, addDays, items, live, got: computed(() => live.value.filter(x => x.got)), home: computed(() => items.value.filter(x => x.home)),
      total: computed(() => live.value.length + (plan.value?.extra.length ?? 0)), done: computed(() => live.value.filter(x => x.got).length + (plan.value?.extra.filter(x => x.got).length ?? 0)),
      tick(x) { if (x.got) delete plan.value.got[x.key]; else plan.value.got[x.key] = x.need; slide(x.key); }, atHome(x) { if (x.home) delete data.home[x.key]; else data.home[x.key] = true; say(x.home ? `${x.name} is back on the list.` : `${x.name} moved to “Already have it”.`, () => { if (x.home) data.home[x.key] = true; else delete data.home[x.key]; }); slide(x.key); },
      add() { const t = extra.value.trim(); if (t) { plan.value.extra.push({ text: t.slice(0, 80), got: false }); extra.value = ''; } }, drop(i) { const x = plan.value.extra.splice(i, 1)[0]; say('Removed.', () => plan.value.extra.splice(i, 0, x)); },
      payload: computed(() => share.value ? listPayload(`Shopping for ${fmt(addDays(plan.value.start, from.value), { month: 'short', day: 'numeric' })} to ${fmt(addDays(plan.value.start, 6), { month: 'short', day: 'numeric' })}`, [...live.value, ...(withHome.value ? items.value.filter(x => x.home).map(x => ({ ...x, got: true })) : []), ...plan.value.extra.map(x => ({ name: x.text, text: '', section: 'Other', got: x.got }))]) : null),
      basics: computed(() => live.value.filter(x => BASICS.includes(x.key) && !x.got)), haveBasics() { const keys = live.value.filter(x => BASICS.includes(x.key) && !x.got).map(x => x.key); keys.forEach(k => { data.home[k] = true; }); say('Moved to “Already have it”.', () => keys.forEach(k => delete data.home[k])); },
      print: () => window.print(), pick: e => emit('go', 'shop/' + e.target.value),
    };
  },
  template: `<div ref="el" class="shop"><section v-if="!plan" class="card next"><h2 tabindex="-1" class="lb-sr">Shopping list</h2><bao-art pose="wave"/><div><h3>No list yet</h3><p>Fill a week of meals and the list writes itself.</p><a class="btn main" href="#setup">Plan 7 days</a></div></section>
    <template v-else><div class="top"><div><h2 tabindex="-1">Shopping list</h2><p role="status">{{done}} of {{total}} in the basket</p></div><div class="acts lb-noprint"><button type="button" class="btn main" @click="share=true">Send to the shopper</button><button type="button" class="btn" @click="print">Print</button></div></div>
    <div class="shopset lb-noprint"><label v-if="upcoming.length>1" class="field">Plan <select :value="plan.start" @change="pick"><option v-for="p in upcoming" :value="p.start">{{fmt(p.start)}} to {{fmt(addDays(p.start,6))}}</option></select></label><label v-if="passed>0&&passed<7" class="tick"><input type="checkbox" v-model="whole"> Include days that have passed</label><button v-if="basics.length>2" type="button" class="btn" @click="haveBasics">We have {{basics.slice(0,3).map(x=>x.name).join(', ')}}{{basics.length>3?' and other basics':''}}</button></div>
    <div class="aisles"><section v-for="g in groups" :key="g.s" class="card aisle"><h3>{{g.s}}</h3><ul class="list"><li v-for="x in g.list" :key="x.key" :data-k="x.key"><label class="item"><input type="checkbox" :checked="false" @change="tick(x)"><span><b>{{x.name}}</b> <span class="amt">{{x.text}}</span><small v-if="x.more">You ticked this before, but the plan now needs more.</small><small v-if="x.check" class="warn">Check the label for your limits.</small><small class="for">{{x.meals.slice(0,2).join(', ')}}{{x.meals.length>2?' and '+(x.meals.length-2)+' more':''}}</small></span></label><button type="button" class="have lb-noprint" @click="atHome(x)" :aria-label="'Already have '+x.name">Have it</button></li></ul></section>
      <section class="card aisle"><h3>Your own items</h3><ul class="list"><li v-for="(x,i) in plan.extra" :class="{got:x.got}"><label class="item"><input type="checkbox" v-model="x.got"><span><b>{{x.text}}</b></span></label><button type="button" class="have lb-noprint" @click="drop(i)" :aria-label="'Remove '+x.text">Remove</button></li></ul><form class="writein lb-noprint" @submit.prevent="add"><label class="field">Add something <input v-model="extra" maxlength="80" placeholder="Paper towels"></label><button class="btn">Add</button></form></section></div>
    <p v-if="!groups.length&&live.length" class="onnight">Everything from the recipes is in the basket.</p>
    <section v-if="got.length" class="card aisle done"><h3>In the basket</h3><ul class="list"><li v-for="x in got" :key="x.key" :data-k="x.key" class="got"><label class="item"><input type="checkbox" :checked="true" @change="tick(x)"><span><b>{{x.name}}</b> <span class="amt">{{x.text}}</span></span></label></li></ul></section>
    <section v-if="home.length" class="card aisle lb-noprint"><h3>Already have it</h3><p class="lb-small">These stay off your lists until you put them back. Check that you have enough.</p><ul class="list"><li v-for="x in home" :key="x.key" :data-k="x.key"><span class="item"><span><b>{{x.name}}</b> <span class="amt">{{x.text}}</span></span></span><button type="button" class="have" @click="atHome(x)" :aria-label="'Put '+x.name+' back on the list'">Put back</button></li></ul></section>
    <share-box v-model:open="share" title="Share the list" kind="list" :payload="payload" text="Shopping list" :includes="[total+' things to buy, with amounts','what is ticked so far']" :leaves-out="['your meals','food limits and allergies','calorie and protein numbers'].concat(withHome?[]:['what you already have'])"><label v-if="home.length" class="tick"><input type="checkbox" v-model="withHome"> Also list what we already have, ticked off</label></share-box></template></div>`,
};
