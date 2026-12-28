import { computed } from '../../../shared/vue.js';
import { d, list, today, planOf, sittingOf, comingBack, idsOf, voice, go } from '../state.js';
import { start, word } from '../run.js';
import { dayText, when, events, MAX_AHEAD, seen } from '../plan.js';
import { addDays, isDay } from '../../../shared/dates.js';
import { saveCalendar } from '../../../shared/remind.js';
import { say } from '../../../shared/ui.js';
import { Importer } from './importer.js';
import { ReadyPicks } from './ready.js';
import { addList } from '../state.js';
import { starterWords } from '../data.js';

const near = n => `${n} word${n === 1 ? '' : 's'}`;
export const TodayView = {
  components: { Importer, ReadyPicks }, emits: ['share'],
  setup() {
    const p = computed(() => planOf(list.value)), sit = computed(() => list.value ? sittingOf(list.value) : []), fresh = computed(() => sit.value.filter(id => !seen(d.progress, id)).length);
    const back = computed(() => comingBack(sit.value)), doneToday = computed(() => list.value?.done.includes(today.value)), rehearse = computed(() => p.value?.days[0].kind === 'rehearse' && !p.value.days[0].done);
    const past = computed(() => !!list.value?.test && list.value.test < today.value), last = computed(() => list.value?.results.at(-1));
    const setTest = v => { if (!v) list.value.test = ''; else if (isDay(v) && v >= today.value && v <= addDays(today.value, MAX_AHEAD)) list.value.test = v; else say('Choose a day from today to about six months ahead.'); };
    const headline = computed(() => rehearse.value ? 'Practice test today' : p.value?.left === 0 ? 'It’s test day' : doneToday.value ? 'Today’s words are done' : fresh.value ? `${near(fresh.value)} to learn today` : 'Time to go over your words');
    return {
      d, list, today, p, sit, fresh, back, doneToday, rehearse, past, last, setTest, headline, voice, start, go, dayText, when, near, max: computed(() => addDays(today.value, MAX_AHEAD)), total: computed(() => list.value ? idsOf(list.value).length : 0),
      carry: computed(() => d.run && d.run.phase !== 'done' ? d.run : null), minutes: computed(() => Math.max(1, Math.round(sit.value.length * .5))),
      ics: () => { saveCalendar(`Spelling ${list.value.name}`, events(list.value, p.value, { time: d.settings.remindAt })); say('Calendar file saved. Open it to add the days.'); },
      starter: () => { d.notice = ''; start('practice', addList('Often misspelled words', starterWords())); }, dismiss: () => { d.notice = ''; },
    };
  },
  template: `<div>
<div v-if="d.notice==='damaged'" class="note big" role="status"><b>Your old list was damaged.</b> An earlier version of this page cut imported lists into single letters. That is fixed. Paste your list again, or use ten often misspelled words. <div class="lb-row"><button type="button" @click="starter">Use the ten words</button><button v-if="list" type="button" @click="go('new')">Paste my list</button><button type="button" class="lb-quiet" @click="dismiss">Hide this</button></div></div>
<importer v-if="!list" first><template #empty><h2 id="sample-lists" tabindex="-1">No list to hand?</h2><p>Start with one of these. You can change the words later.</p><ready-picks short></ready-picks></template></importer>
<div v-else class="spread">
<section class="leaf" aria-labelledby="t-h">
<div class="pick"><label v-if="d.lists.length>1">List<select v-model="d.active"><option v-for="l in d.lists" :value="l.id">{{l.name}}</option></select></label><p v-else class="listname">{{list.name}}</p></div>
<h2 id="t-h" tabindex="-1" data-focus>{{headline}}</h2>
<div v-if="carry" class="note big"><b>{{carry.name}}</b>: you stopped at word {{carry.at+1}} of {{carry.q.length}}. <div class="lb-row"><button type="button" class="lb-main" @click="go('practice')">Carry on</button></div></div>
<p v-if="rehearse">Write all {{near(total)}} with no help, then see your score.</p>
<p v-else>{{near(sit.length)}}<template v-if="fresh&&fresh<sit.length">: {{fresh}} new and {{sit.length-fresh}} to go over</template>. About {{minutes}} minute{{minutes===1?'':'s'}}.</p>
<div class="lb-row go"><button v-if="rehearse" type="button" class="lb-main big" @click="start('test',list)">Start the practice test</button><template v-else><button type="button" :class="[carry?'':'lb-main','big']" @click="start('practice',list)">{{doneToday?'Practice some more':'Start'}}</button><button type="button" @click="start('test',list)">Practice test</button></template></div>
<p v-if="last" class="lb-small">Last practice test: {{last.right}} of {{last.total}} ({{when(last.date,today)}}).</p>
<p v-if="voice.state==='no'" class="lb-small">This device has no English reading voice, so you will look at each word, cover it, then write it.</p>
<div v-if="back.length" class="back"><h3>Old words are back</h3><p>{{near(back.length)}} you learned before. A quick check helps them stick.</p><div class="lb-row"><button type="button" @click="start('review',null,back.slice(0,12))">Check {{near(Math.min(12,back.length))}}</button></div></div>
<div class="lb-row foot"><button type="button" @click="$emit('share',list)">Share this list</button><button type="button" @click="go('list-'+list.id)">See or edit words</button><button type="button" @click="go('new')">Add a new list</button></div>
</section>
<section class="leaf" aria-labelledby="p-h"><h2 id="p-h">Test-day plan</h2>
<label class="field">When is the test?<input type="date" :value="list.test" :min="today" :max="max" @change="setTest($event.target.value)"></label>
<p v-if="past">That test day has passed. These words will still come back now and then so you remember them. <button type="button" class="link" @click="setTest('')">Clear the date</button></p>
<p v-else-if="!p">Pick a date to split the words into short daily sessions. The last day is a practice test.</p>
<template v-else><ol class="days"><li v-for="x in p.days.slice(0,p.days.length>9?7:9)" :key="x.date" :class="[x.kind,{done:x.done,now:x.date===today}]"><b>{{when(x.date,today)}}</b><span>{{dayText(x)}}</span></li><li v-if="p.days.length>9" class="more"><b>Then</b><span>{{p.days.length-8}} more short days</span></li><li v-if="p.days.length>9" class="test"><b>{{when(list.test,today)}}</b><span>Test day</span></li></ol>
<p class="lb-small">If you miss a day, the plan spreads the words again.</p>
<div class="lb-row"><label class="inline">Remind me at <input type="time" v-model="d.settings.remindAt"></label><button type="button" @click="ics">Add to my calendar</button></div><p class="lb-small">Saves a calendar file. Leave the time empty for all-day notes.</p></template>
</section></div></div>`,
};
