import { ref, computed, onUnmounted } from '../../../shared/vue.js';
import { data, now, current, find, entryName, like, dislike, nextStart, cookFor } from '../state.js';
import { SLOTS, minutesText, thaws } from '../recipes.js';
import { DAYS, dayEstimate, prepFor, shopping } from '../planner.js';
import { diffDays, fmt, addDays } from '../../../shared/dates.js';
import { DishArt, BaoArt, nextSlot } from '../parts.js';
export const TodayView = {
  components: { DishArt, BaoArt }, emits: ['go'],
  setup() {
    const hour = ref(new Date().getHours() + new Date().getMinutes() / 60), t = setInterval(() => { hour.value = new Date().getHours() + new Date().getMinutes() / 60; }, 60000); onUnmounted(() => clearInterval(t));
    const d = computed(() => current.value ? diffDays(current.value.start, now.value) : -1), day = computed(() => current.value?.days[d.value]), tomorrow = computed(() => current.value ? current.value.days[d.value + 1] ?? data.plans.find(p => p.start === addDays(now.value, 1))?.days[0] : null);
    return {
      data, now, current, fmt, minutesText, entryName, like, dislike, nextStart, day, up: computed(() => day.value ? nextSlot(day.value, hour.value) : ''),
      meals: computed(() => SLOTS.filter(s => s.key in (day.value ?? {})).map(s => { const e = day.value[s.key], n = current.value && cookFor(current.value, d.value, s.key); return { ...s, e, r: e?.id && find(e.id), n, more: n > (e?.n || current.value.people * (current.value.size || 1)) }; })),
      prep: computed(() => prepFor(tomorrow.value, find, thaws)), last: computed(() => d.value >= DAYS - 2 && !data.plans.some(p => p.start > now.value)), later: computed(() => data.plans.find(p => p.start > now.value)),
      est: computed(() => { const e = day.value && dayEstimate(day.value, find), z = current.value?.size || 1; return e && { kcal: Math.round(e.kcal * z / 50) * 50, p: Math.round(e.p * z / 5) * 5, full: e.full }; }), hide() { data.set.est = false; },
      left: computed(() => { const p = current.value; return p ? shopping(p, find, data.set.units, d.value).filter(x => !data.home[x.key] && !((p.got[x.key] ?? 0) >= x.need * .99)).length : 0; }),
    };
  },
  template: `<div class="today"><h2 tabindex="-1">{{fmt(now,{weekday:'long',month:'long',day:'numeric'})}}</h2>
    <template v-if="day"><ol class="plates"><li v-for="m in meals" :key="m.key" :class="{up:m.key===up}"><p class="when">{{m.name}}<b v-if="m.key===up"> Next</b></p>
      <template v-if="m.r"><a class="hero" :href="'#recipe/'+m.r.id+'/'+now+'/'+m.key"><dish-art :r="m.r"/><b>{{m.r.name}}</b></a><p>{{m.e.left?'Leftovers from yesterday. Reheat until steaming hot.':minutesText(m.r)+(m.more?'. Cook double, for lunch tomorrow':'')}}</p>
      <div class="acts"><a v-if="!m.e.left&&m.r.steps.length" class="btn" :class="{main:m.key===up}" :href="'#cook/'+m.r.id+'/'+m.n">Cook</a><button type="button" class="btn heart" :aria-pressed="data.fav.includes(m.r.id)" @click="like(m.r.id)" :aria-label="'Like '+m.r.name"><svg viewBox="0 0 20 18" width="20" aria-hidden="true"><path d="M10 17C2 11 1 8 1 5.5C1 2 7 0 10 4.5C13 0 19 2 19 5.5C19 8 18 11 10 17Z" :fill="data.fav.includes(m.r.id)?'currentColor':'none'" stroke="currentColor" stroke-width="1.8"/></svg></button></div></template>
      <p v-else class="plain">{{entryName(m.e)}}</p></li></ol>
      <p v-if="data.set.est&&est" class="onnight">Today is about {{est.kcal.toLocaleString()}} calories and {{est.p}} g of protein for each person{{est.full?'':', not counting some meals'}}. These are estimates. <button type="button" class="text" @click="hide">Hide them</button></p>
      <div class="pair"><section class="card"><h3>Get ready for tomorrow</h3><ul v-if="prep.length" class="prep"><li v-for="x in prep"><b>{{x.meal}}</b> {{x.text}}</li></ul><p v-else>Nothing to do ahead.</p></section>
      <section class="card"><h3>Shopping</h3><p>{{left?left+(left===1?' thing':' things')+' still to get for the rest of this plan.':'You have everything for the rest of this plan.'}}</p><a class="btn" href="#shop">Open the list</a></section></div>
      <section v-if="last" class="card next"><bao-art pose="ladle"/><div><h3>This plan is almost done</h3><p>Next week starts from the meals you liked.</p><a class="btn main" href="#setup">Plan the next 7 days</a></div></section></template>
    <section v-else class="card next"><bao-art pose="ladle"/><div><h3>Nothing is planned for today</h3><p v-if="later">Your next plan starts {{fmt(later.start)}}.</p><p v-else>{{data.plans.length?'Your last plan is finished. A new one starts from the meals you liked.':'Fill a week in one tap, then swap what you like.'}}</p><a class="btn main" href="#setup">Plan 7 days</a></div></section></div>`,
};
