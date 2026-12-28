import { ref, computed } from '../../../shared/vue.js';
import { D, ui, itemsOn, tasksOn, upcoming, nextFree, isWeekend, leftOver, tick, addTask, toggleSkip, reviewReady, addDays, diffDays } from '../state.js';
import { showLong, show, showTime, showMonth, DAY_NAMES } from '../logic/rules.js';
import { ShapeMark } from '../parts.js';
export const TodayView = {
  components: { ShapeMark },
  setup() {
    const text = ref(''), t = computed(() => ui.today), away = d => { const n = diffDays(t.value, d); return n === 1 ? 'tomorrow' : `in ${n} days`; };
    const week = computed(() => Array.from({ length: 7 }, (_, i) => { const d = addDays(t.value, i); return { d, items: itemsOn(d) }; }));
    return {
      D, ui, text, t, away, week, show, showLong, showTime, showMonth, tick, toggleSkip, reviewReady, leftOver, DAY_NAMES, items: computed(() => itemsOn(t.value)), tasks: computed(() => tasksOn(t.value)),
      month: computed(() => D.tasks.filter(x => !x.day && !x.done && x.month === t.value.slice(0, 7))), next: computed(() => upcoming(addDays(t.value, 1), 4)), free: computed(() => nextFree(addDays(t.value, 1))), freeWeekend: computed(() => nextFree(addDays(t.value, 1), isWeekend)),
      add() { if (addTask({ text: text.value, day: t.value })) text.value = ''; }, open(d) { ui.active = d; ui.month = d.slice(0, 7); location.hash = '#month'; },
    };
  },
  template: `<div class="page todayv"><h2 tabindex="-1">{{showLong(t)}}</h2>
    <a v-if="reviewReady" class="banner" href="#review"><b>Your weekly review is ready.</b> About two minutes, whenever it suits you.</a>
    <div class="cols"><div>
    <section class="card"><h3>On today</h3><ul v-if="items.length" class="plain big"><li v-for="i in items" :key="i.set.id"><shape-mark :c="i.set.color"/><span><b>{{i.name}}</b> {{showTime(i.time)}}<small v-if="i.set.notes">{{i.set.notes}}</small></span><button type="button" class="text" @click="toggleSkip(i.set,t)">Skip today<span class="lb-sr">: {{i.name}}</span></button></li></ul><p v-else>Nothing on today.</p></section>
    <section class="card"><h3>To do</h3><ul class="plain checks"><li v-for="x in tasks" :key="x.id"><label><input type="checkbox" :checked="x.done" @change="tick(x)"><span :class="{done:x.done}">{{x.text}}</span></label></li></ul>
      <form class="add" @submit.prevent="add"><label class="lb-sr" for="today-task">Task for today</label><input id="today-task" v-model="text" maxlength="300" placeholder="Add a task for today" autocomplete="off"><button>Add</button></form>
      <template v-if="leftOver.length"><h4>From earlier</h4><ul class="plain checks"><li v-for="x in leftOver.slice(0,6)" :key="x.id"><label><input type="checkbox" :checked="x.done" @change="tick(x)"><span>{{x.text}} <small>{{x.day?show(x.day):showMonth(x.month)}}</small></span></label></li></ul><p v-if="leftOver.length>6"><a href="#review">See all {{leftOver.length}}</a></p></template>
      <template v-if="month.length"><h4>Any time in {{showMonth(t.slice(0,7)).split(' ')[0]}}</h4><ul class="plain checks"><li v-for="x in month.slice(0,5)" :key="x.id"><label><input type="checkbox" :checked="x.done" @change="tick(x)"><span>{{x.text}} <small>{{x.cat}}</small></span></label></li></ul><p v-if="month.length>5"><a href="#tasks">See all {{month.length}}</a></p></template></section></div>
    <div><section class="card"><h3>Next up</h3><ul v-if="next.length" class="plain"><li v-for="n in next" :key="n.day+n.set.id"><shape-mark :c="n.set.color"/><span><b>{{n.name}}</b> {{show(n.day)}}{{n.time?', '+showTime(n.time):''}}</span><small>{{away(n.day)}}</small></li></ul><p v-else>Turn a repeating event into dates you can print or add to your calendar.
        <a href="#month" style="display:flex;align-items:center;gap:.6rem" @click="ui.soccer=true">
          <svg width="94" height="58" viewBox="0 0 104 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="40" y="6" width="60" height="52" rx="7"/><path d="M40 18h60M53 2v9m34-9v9"/>
            <g v-for="i in 4" :key="i"><circle v-for="j in 7" :key="j" :cx="38+8*j" :cy="19+8*i" r="2" :fill="j===3?'var(--accent)':'currentColor'" stroke="none" :opacity="j===3?1:.25"/></g>
            <path fill="var(--accent)" d="M3 53l4-19q2-6 13-6h16q8 0 10 7l5 18q0 7-8 7H10q-7 0-7-7Z"/><path d="M15 29q9-21 19 0M8 38h38"/>
            <circle cx="34" cy="46" r="13" fill="white"/><path d="M34 40l6 4-2 7h-8l-2-7Z" fill="#223045" stroke="#223045"/>
          </svg>Try soccer practice</a> <a href="#month">Add my own dates</a>.</p></section>
    <section class="card free"><h3>Next free day</h3><p v-if="free"><button type="button" class="text bigt" @click="open(free)">{{showLong(free)}}</button><br><small v-if="freeWeekend&&freeWeekend!==free">Next free weekend day: {{showLong(freeWeekend)}}</small></p><p v-else>No free day in the next year.</p></section>
    <section class="card"><h3>The next seven days</h3><ol class="week"><li v-for="w in week" :key="w.d"><button type="button" @click="open(w.d)" :aria-label="showLong(w.d)+': '+(w.items.map(i=>i.name).join(', ')||'free')"><span>{{show(w.d,{weekday:'short'})}}<b>{{+w.d.slice(8)}}</b></span><span class="dots"><shape-mark v-for="i in w.items.slice(0,3)" :key="i.set.id" :c="i.set.color"/><i v-if="!w.items.length">free</i></span></button></li></ol></section>
    <p class="soft">For steps you repeat every day, such as a morning routine, use <a href="../daily-tasks/">Daily Tasks</a>. <template v-if="!reviewReady">Your weekly review opens on {{DAY_NAMES[D.settings.reviewDay]}}s, or <a href="#review">start it now</a>.</template></p></div></div></div>`,
};
