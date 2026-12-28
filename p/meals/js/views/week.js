// The 7 days as order tickets on a rail.
import { ref, computed, nextTick } from '../../../shared/vue.js';
import { data, now, find, swap, put, entryName, current, nextStart, all } from '../state.js';
import { SLOTS, slotName, minutesText, fits } from '../recipes.js';
import { shopping, DAYS, dayEstimate } from '../planner.js';
import { addDays, fmt, diffDays } from '../../../shared/dates.js';
import { ShareBox } from '../../../shared/ui.js';
import { animate } from '../../../shared/motion.js';
import { DishArt, PickMeal } from '../parts.js';
import { planPayload } from '../sharing.js';
export const WeekView = {
  components: { DishArt, PickMeal, ShareBox }, props: { start: String }, emits: ['go'],
  setup(p, { emit }) {
    const plan = computed(() => data.plans.find(x => x.start === p.start) ?? current.value ?? data.plans.find(x => x.start > now.value) ?? data.plans.at(-1));
    const at = computed(() => data.plans.indexOf(plan.value)), picking = ref(null), open = ref(false), share = ref(false), el = ref(null), size = computed(() => plan.value.size || 1);
    const before = ref(null);
    const list = () => new Map(shopping(plan.value,find,data.set.units).map(x=>[x.key,x]));
    const changes = computed(() => {
      const b = before.value;
      if (!b || b.start !== plan.value.start) return [];
      const after = list();
      return [...new Set([...after.keys(), ...b.items.keys()])].flatMap(key => {
        const old = b.items.get(key), now = after.get(key);
        return old?.text === now?.text ? [] : [{key, name:(now||old).name, was:old?.text||'none', next:now?.text||'none'}];
      });
    });
    function highlight(event) {
      if (event.target.open) animate(event.target.querySelector('ul'), [{boxShadow:'0 0 0 2px currentColor'}, {boxShadow:'0 0 0 2px transparent'}], 500);
    }
    const flip = async (d, k) => { await nextTick(); const n = el.value?.querySelector(`[data-at="${d}-${k}"]`); animate(n, [{opacity:.35}, {opacity:1}], 220); };
    const bad = e => { const r = e?.id && find(e.id); return r && !fits(r, data.set.diets); };
    return {
      data, now, plan, at, SLOTS, slotName, minutesText, find, entryName, addDays, fmt, picking, open, share, el, bad,
      days: computed(() => plan.value.days.map((d, i) => { const date = addDays(plan.value.start, i), e = dayEstimate(d, find); return { date, slots: SLOTS.filter(s => s.key in d).map(s => ({ ...s, e: d[s.key], r: d[s.key]?.id && find(d[s.key].id) })), est: e && { kcal: Math.round(e.kcal * size.value / 50) * 50, p: Math.round(e.p * size.value / 5) * 5, full: e.full } }; })),
      status: computed(() => { const n = diffDays(plan.value.start, now.value); return n < 0 ? `Starts ${n === -1 ? 'tomorrow' : 'in ' + -n + ' days'}` : n >= DAYS ? 'Finished' : 'This plan is on now'; }),
      changes, before, highlight,
      doSwap(d, k) {
        const items = list();
        if (swap(plan.value, d, k)) { before.value = {start:plan.value.start, d, k, items}; flip(d, k); }
      }, choose(d, k) { picking.value = { d, k }; open.value = true; }, picked(e) { const { d, k } = picking.value; before.value = null; put(plan.value, d, k, e); flip(d, k); },
      payload: computed(() => share.value ? planPayload(plan.value) : null), nextStart, print: () => window.print(), turn: n => emit('go', 'week/' + data.plans[at.value + n].start), aim: computed(() => data.set),
      hide() { data.set.est = false; },
    };
  },
  template: `<div ref="el" class="week"><div class="top"><div><h2 tabindex="-1">{{fmt(plan.start,{month:'long',day:'numeric'})}} to {{fmt(addDays(plan.start,6),{month:'long',day:'numeric'})}}</h2><p>{{status}}. Cooking for {{plan.people}}.</p></div>
    <div class="acts lb-noprint"><button v-if="at>0" type="button" class="btn" @click="turn(-1)">Earlier plan</button><button v-if="at<data.plans.length-1" type="button" class="btn" @click="turn(1)">Later plan</button><button type="button" class="btn" @click="share=true">Share</button><button type="button" class="btn" @click="print">Print</button><a class="btn main" href="#shop" @click.prevent="$emit('go','shop/'+plan.start)">Shopping list</a></div></div>
    <ol class="rail"><li v-for="(d,i) in days" :key="d.date" class="ticket" :class="{on:d.date===now,past:d.date<now}"><h3><span>{{fmt(d.date,{weekday:'long'})}}</span><small>{{fmt(d.date,{month:'short',day:'numeric'})}}<b v-if="d.date===now"> Today</b></small></h3>
      <div v-for="s in d.slots" :key="s.key" class="meal" :data-at="i+'-'+s.key"><p class="when">{{s.name}}<em v-if="s.e?.left"> leftovers</em></p>
        <a v-if="s.r" class="what" :href="'#recipe/'+s.r.id+'/'+d.date+'/'+s.key"><dish-art :r="s.r"/><span>{{s.r.name}}<small>{{s.e.left?'Reheat until steaming hot':minutesText(s.r)}}</small><small v-if="bad(s.e)" class="warn">Does not fit your limits now</small></span></a>
        <p v-else class="what plain">{{entryName(s.e)}}</p>
        <div class="tools lb-noprint"><button type="button" @click="doSwap(i,s.key)" :aria-label="(s.e?'Swap ':'Fill ')+s.name.toLowerCase()+' on '+fmt(d.date,{weekday:'long'})">{{s.e?'Swap':'Fill'}}</button><button type="button" @click="choose(i,s.key)" :aria-label="'Choose '+s.name.toLowerCase()+' on '+fmt(d.date,{weekday:'long'})">Choose</button></div>
        <details v-if="before?.d===i && before.k===s.key && changes.length" @toggle="highlight" class="lb-noprint">
          <summary style="cursor:pointer">See shopping changes</summary>
          <ul style="padding:.5rem 1rem"><li v-for="x in changes" :key="x.key">{{x.name}} · {{x.was}} → <b>{{x.next}}</b></li></ul>
        </details></div>
      <p v-if="data.set.est&&d.est" class="sum">About {{d.est.kcal.toLocaleString()}} calories and {{d.est.p}} g protein each<template v-if="aim.aimKcal||aim.aimP">, aim {{[aim.aimKcal?aim.aimKcal.toLocaleString()+' cal':'',aim.aimP?aim.aimP+' g':''].filter(Boolean).join(' and ')}}</template><template v-if="!d.est.full"> (some meals not counted)</template></p></li></ol>
    <div class="after lb-noprint"><p><a class="btn" href="#setup">Plan the next 7 days, from {{fmt(nextStart)}}</a></p><p v-if="data.set.est" class="lb-small">Calorie and protein numbers are estimates. <button type="button" class="text" @click="hide">Hide them</button> <a href="#about-estimates">How they are worked out</a></p></div>
    <pick-meal v-model:open="open" :slot-key="picking?.k||'d'" @pick="picked"/>
    <share-box v-model:open="share" title="Share this week" kind="plan" :payload="payload" text="Our meals for the week" :includes="['the dates and meals','how many portions to cook','your own recipes that are in this plan']" :leaves-out="['food limits and allergies','calorie and protein numbers','likes and dislikes']"/></div>`,
};
