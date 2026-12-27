import { ref, reactive, computed } from '../../../shared/vue.js';
import { D, ui, leftOver, tick, removeTask, addTask, itemsOn, tasksOn, addDays, say } from '../state.js';
import { addMonths, isDay } from '../../../shared/dates.js';
import { show, showLong, showMonth, showTime, showYear } from '../logic/rules.js';
import { ShapeMark } from '../parts.js';
export const ReviewView = {
  components: { ShapeMark },
  setup() {
    // Counts come from the tasks themselves plus what was moved in this sitting.
    const n = reactive({ moved: 0, dropped: 0 }), finished = ref(false), text = ref('');
    const since = computed(() => D.reviews.at(-1)?.date ?? addDays(ui.today, -7)), done = computed(() => D.tasks.filter(t => t.done && t.doneOn > since.value && t.doneOn <= ui.today));
    const put = (t, day, month) => { const old = [t.day, t.month]; t.day = day; t.month = month; n.moved++; say(day ? `Moved to ${show(day)}.` : `Moved to ${showMonth(month)}.`, () => { [t.day, t.month] = old; n.moved--; }); };
    return {
      D, ui, n, finished, text, done, leftOver, show, showLong, showMonth, showTime, showYear, tick, since,
      week: computed(() => Array.from({ length: 7 }, (_, i) => { const d = addDays(ui.today, i); return { d, items: itemsOn(d), tasks: tasksOn(d).filter(t => !t.done) }; })),
      thisWeek: t => put(t, addDays(ui.today, 1), addDays(ui.today, 1).slice(0, 7)), nextMonth: t => { const m = addMonths(ui.today.slice(0, 7) + '-01', 1).slice(0, 7); put(t, '', m); }, onDay: (t, d) => { if (isDay(d) && d >= ui.today) put(t, d, d.slice(0, 7)); },
      drop(t) { n.dropped++; removeTask(t); }, add() { if (addTask({ text: text.value })) text.value = ''; },
      finish() { D.reviews.push({ date: ui.today, note: D.draft.review.trim(), done: done.value.length, moved: n.moved, dropped: n.dropped }); D.draft.review = ''; Object.assign(n, { moved: 0, dropped: 0 }); finished.value = true; },
    };
  },
  template: `<div class="page"><h2 tabindex="-1">Weekly review</h2>
    <section v-if="finished" class="card" role="status"><h3>That's the week looked after.</h3><p>The next one will be waiting from your review day. Nothing is lost if you skip a week.</p><p><a href="#today">Go to Today</a></p></section>
    <template v-else><section class="card"><h3>1. Look back</h3><p>{{done.length?done.length+' task'+(done.length>1?'s':'')+' finished since '+show(since)+': '+done.slice(0,8).map(t=>t.text).join(', ')+(done.length>8?' and more':'')+'.':'No tasks were ticked off since '+show(since)+'.'}}</p>
      <template v-if="leftOver.length"><p>Still open from earlier. Move each one, or let it go.</p><ul class="review"><li v-for="t in leftOver" :key="t.id"><p><b>{{t.text}}</b> <small>{{t.day?show(t.day):showMonth(t.month)}}</small></p><div class="acts"><button type="button" @click="tick(t,true)">It's done</button><button type="button" @click="thisWeek(t)">Tomorrow</button><label class="lb-file2">Pick a day<input type="date" :min="ui.today" @change="onDay(t,$event.target.value)"></label><button type="button" @click="nextMonth(t)">Next month</button><button type="button" @click="drop(t)">Drop it</button></div></li></ul></template><p v-else>Nothing is left over.</p></section>
    <section class="card"><h3>2. Look ahead</h3><ol class="ahead"><li v-for="w in week" :key="w.d"><b>{{show(w.d)}}</b><span v-if="!w.items.length&&!w.tasks.length" class="soft">Free</span><span v-for="i in w.items" :key="i.set.id"><shape-mark :c="i.set.color"/> {{i.name}} {{showTime(i.time)}}</span><span v-for="t in w.tasks" :key="t.id">To do: {{t.text}}</span></li></ol>
      <form class="add" @submit.prevent="add"><label class="lb-sr" for="rev-task">Task for this month</label><input id="rev-task" v-model="text" maxlength="300" placeholder="Add a task for this month" autocomplete="off"><button>Add</button></form></section>
    <section class="card"><h3>3. A note to yourself</h3><label class="field">Anything to remember? <small>(optional, saved as you type)</small><textarea v-model="D.draft.review" rows="3" maxlength="2000"></textarea></label><div class="acts"><button type="button" class="strong" @click="finish">Finish the review</button></div></section></template>
    <section v-if="D.reviews.length" class="card"><h3>Past reviews</h3><ul class="past"><li v-for="r in [...D.reviews].reverse().slice(0,30)" :key="r.date+r.note"><b>{{showYear(r.date)}}</b> {{r.done}} finished, {{r.moved}} moved, {{r.dropped}} dropped.<p v-if="r.note">{{r.note}}</p></li></ul></section></div>`,
};
