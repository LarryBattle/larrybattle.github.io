import { ref, computed, watch, nextTick } from '../../../shared/vue.js';
import { data, today, place, begin, go } from '../state.js';
import { factOf, byId } from '../logic/skills.js';
import { status, LEVELS, around, oneTable, practice } from '../logic/sets.js';
export default {
  setup() {
    const op = computed(() => place.value.view === 'division' ? 'div' : 'mul'), at = ref([7, 8]), on = ref(null), grid = ref(null);
    const n = computed(() => data.map.size), nums = computed(() => Array.from({ length: n.value }, (_, i) => i + 1)), lv = (a, b) => status(data.progress, `${op.value}:${factOf(a, b)}`);
    const counts = computed(() => { const c = { strong: 0, learning: 0, weak: 0, new: 0 }; for (const a of nums.value) for (const b of nums.value) if (a <= b) c[lv(a, b)]++; return c; });
    const face = (a, b) => op.value === 'div' ? `${a * b} ÷ ${a} = ${b}` : `${a} × ${b} = ${a * b}`;
    watch(n, s => { at.value = at.value.map(x => Math.min(x, s)); });
    return {
      data, op, on, at, grid, nums, lv, counts, LEVELS, go, byId, face, hot: (a, b) => on.value && (on.value[0] === a || on.value[1] === b),
      open(a, b) { const refs = around(a, b); begin({ title: face(a, b).split(' =')[0], refs: op.value === 'div' ? [['div', `${a}x${b}`], ['div', `${b}x${a}`], ['mul', `${a}x${b}`], ['div', `${a}x${b < 15 ? b + 1 : b - 1}`], ['factor', `${a}x${b}`]].filter((r, i, l) => l.findIndex(x => x.join() === r.join()) === i) : refs }); },
      row(t) { begin({ title: op.value === 'div' ? `Dividing by ${t}` : `${t} times table`, refs: oneTable(t, op.value, n.value) }); },
      drill: id => begin({ title: byId[id].name, refs: practice(id, 10, data.progress, today.value) }),
      move(e) { const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); at.value = at.value.map((x, i) => Math.min(n.value, Math.max(1, x + d[i]))); nextTick(() => grid.value.querySelector('[tabindex="0"]')?.focus()); },
    };
  },
  template: `<section class="view"><h2 data-head tabindex="-1">{{op==='div'?'Division':'Times tables'}}</h2>
<div class="bar"><nav class="switch" aria-label="Kind of fact"><a href="#tables" :aria-current="op==='mul'?'page':null">× Times</a><a href="#division" :aria-current="op==='div'?'page':null">÷ Division</a></nav><label class="pick">Size <select v-model.number="data.map.size"><option :value="10">to 10 × 10</option><option :value="12">to 12 × 12</option><option :value="15">to 15 × 15</option></select></label><label class="tickline"><input type="checkbox" v-model="data.map.hide"> Hide the {{op==='div'?'numbers':'answers'}}</label></div>
<div v-if="op==='div'" class="acts"><button type="button" class="btn main" @click="drill('div')">Division facts</button><button type="button" class="btn" @click="drill('divrem')">With leftovers</button><button type="button" class="btn" @click="drill('long')">Long division</button><button type="button" class="btn quiet" @click="data.lab={op:'÷',a:612,b:6,step:0,ask:false};go('lab')">Watch long division step by step</button></div>
<p>{{op==='div'?'Each square is a sharing fact. Row 7, column 8 is 56 ÷ 7 = 8.':'Tap a square to practice that fact and its neighbors.'}} Tap a red number at the start of a row for the whole table.</p>
<div class="map-area"><div class="map-wrap"><div class="map" ref="grid" :class="{hide:data.map.hide}" :style="{'--n':nums.length+1}" role="group" :aria-label="(op==='div'?'Division':'Times table')+' map. Use the arrow keys to move.'" @keydown="move" @mouseleave="on=null">
<span class="m-corner" aria-hidden="true">{{op==='div'?'÷':'×'}}</span><span v-for="b in nums" :key="'h'+b" class="m-top" :class="{hot:on&&on[1]===b}" aria-hidden="true">{{b}}</span>
<template v-for="a in nums" :key="a"><button type="button" class="m-row" :class="{hot:on&&on[0]===a}" @click="row(a)" :aria-label="op==='div'?'Practice dividing by '+a:'Practice the '+a+' times table'">{{a}}</button><button v-for="b in nums" :key="b" type="button" class="m-cell" :data-s="lv(a,b)" :class="{hot:hot(a,b)}" :tabindex="at[0]===a&&at[1]===b?0:-1" :aria-label="(data.map.hide?face(a,b).split(' =')[0]:face(a,b))+'. '+LEVELS[lv(a,b)]" @mouseenter="on=[a,b]" @focus="on=at=[a,b]" @click="open(a,b)"><span>{{a*b}}</span></button></template></div></div><div>
<ul class="legend"><li v-for="k in ['strong','learning','weak','new']" :key="k"><span class="m-cell" :data-s="k" aria-hidden="true"></span>{{LEVELS[k]}}: {{counts[k]}}</li></ul><p class="lb-small">6 × 8 and 8 × 6 count as one fact. A fact is solid after right answers spread over several weeks.</p>
<div class="acts"><a class="btn" href="#make">Send or print a tables set</a></div></div></div></section>`,
};
