// What someone sees when they open a link. Nothing is saved until they choose to.
import { ref, computed } from '../../../shared/vue.js';
import { D, ui, addSet, addTask, say, newId } from '../state.js';
import { clearLink } from '../../../shared/share.js';
import { addMonths } from '../../../shared/dates.js';
import { ShareBox } from '../../../shared/ui.js';
import { describe, nextDays, show, showLong, showMonth, showTime, showYear, detail } from '../logic/rules.js';
import { packReply } from '../logic/share-data.js';
import { pretty } from '../logic/templates.js';
import { fillIn } from '../md.js';
import { MonthGrid, ShapeMark, focusDay } from '../parts.js';
import { AnswerPicker, answerFor } from './free.js';
const leave = to => { ui.shared = null; clearLink(); location.hash = to; };
const SharedDates = {
  components: { MonthGrid, ShapeMark }, props: { x: Object },
  setup(props) {
    const list = computed(() => props.x.sets.flatMap(s => { const f = nextDays(s, ui.today, 10); return (f.length ? f : nextDays(s, '1900-01-01', 10)).map(d => ({ d, s, ...detail(s, d) })); }).sort((a, b) => a.d.localeCompare(b.d)).slice(0, 10)), month = ref((list.value[0]?.d ?? ui.today).slice(0, 7)), active = ref('');
    return {
      list, month, active, describe, show, showYear, showMonth, showTime, ui, move: n => { month.value = addMonths(month.value + '-01', n).slice(0, 7); }, go(d) { active.value = d; month.value = d.slice(0, 7); setTimeout(() => focusDay(d)); }, leave,
      keep() { const ids = props.x.sets.map(s => addSet({ ...s, hidden: false }).id), tasks = props.x.tasks.map(t => addTask(t).id); ui.month = month.value; leave('#month'); say('Added to your Month Board.', () => { D.sets.splice(0, D.sets.length, ...D.sets.filter(s => !ids.includes(s.id))); D.tasks.splice(0, D.tasks.length, ...D.tasks.filter(t => !tasks.includes(t.id))); }); },
    };
  },
  template: `<p class="from">{{x.from?x.from+' shared this':'Someone shared this'}}</p><h2 tabindex="-1">{{x.title}}</h2>
    <div class="acts"><button type="button" class="strong" @click="ui.calendarFor=x.sets">Add to my calendar</button><button type="button" @click="keep">Keep on my Month Board</button><button type="button" @click="leave('#month')">Close</button></div>
    <div class="freeg"><section class="card"><ul class="plain"><li v-for="s in x.sets" :key="s.id"><shape-mark :c="s.color"/><span><b>{{s.name}}</b> {{describe(s)}}<small v-if="s.notes">{{s.notes}}</small></span></li></ul><h3>Next dates</h3><ol class="nextd"><li v-for="i in list" :key="i.d+i.s.id"><b>{{show(i.d)}}</b> {{x.sets.length>1||i.code?i.name:''}} {{showTime(i.time)}}</li></ol><template v-if="x.tasks.length"><h3>To do</h3><ul><li v-for="t in x.tasks" :key="t.text+t.day">{{t.text}} <small v-if="t.day">{{show(t.day)}}</small></li></ul></template></section>
    <section class="card"><div class="bar small"><button type="button" class="round" aria-label="Previous month" @click="move(-1)">‹</button><h3 aria-live="polite">{{showMonth(month)}}</h3><button type="button" class="round" aria-label="Next month" @click="move(1)">›</button></div><month-grid class="mini" :month="month" :title="false" :sets="x.sets" :active="active" @pick="d=>active=d" @go="go"/></section></div>`,
};
const SharedAsk = {
  components: { AnswerPicker, ShareBox }, props: { x: Object },
  setup(props) {
    const a = computed(() => answerFor(props.x.id)), open = ref(false), own = computed(() => D.polls.some(p => p.id === props.x.id)), left = computed(() => props.x.days.filter(d => !a.value.marks[d]).length);
    const payload = computed(() => packReply(props.x, { ...a.value, name: a.value.useName ? a.value.name.trim() : '' })), yes = computed(() => props.x.days.filter(d => a.value.marks[d] === 'yes').length);
    return { a, open, own, left, payload, yes, leave };
  },
  template: `<p class="from">{{x.answer?.name?x.answer.name+' shared this':'Someone shared this'}}</p><h2 tabindex="-1">{{x.title}}</h2><p v-if="own">This is your own question. Answers are on <a href="#free">Free days</a>.</p>
    <p>Mark the days you can do, then send your answer back. {{x.answer?'Their own answer is shown next to each day.':''}}</p><section class="card"><answer-picker :days="x.days" :answer="a" :other="x.answer"/>
    <div class="ticks"><label><input type="checkbox" v-model="a.useName">Put my name on the answer</label><label v-if="a.useName" class="field">Your name<input v-model="a.name" maxlength="40" autocomplete="given-name"></label></div><p role="status">{{left?left+' day'+(left>1?'s':'')+' not marked yet. They count as no.':yes+' day'+(yes===1?'':'s')+' work for you.'}}</p>
    <div class="acts"><button type="button" class="strong" :disabled="left===x.days.length" @click="open=true">Send my answer back</button><button type="button" @click="leave('#month')">Close</button></div></section>
    <share-box v-model:open="open" title="Send your answer back" kind="reply" :payload="payload" :includes="['your answer for '+x.days.length+' days',...(a.useName&&a.name.trim()?['your name']:[])]" :leaves-out="['your calendar','your tasks']" :text="x.title"><p>Send this link to the person who asked you.</p></share-box>`,
};
const SharedReply = {
  props: { x: Object },
  setup(props) {
    const poll = computed(() => D.polls.find(p => p.id === props.x.id)), before = computed(() => poll.value?.replies.find(r => r.id === props.x.answer.id));
    return {
      poll, before, showLong, leave, WORDS: { yes: 'Yes', maybe: 'Maybe', no: 'No' },
      add() { let p = poll.value; if (!p) { D.polls.push({ id: props.x.id, title: props.x.title, days: [...props.x.days], replies: [] }); p = D.polls.at(-1); } const a = JSON.parse(JSON.stringify(props.x.answer)), marks = Object.fromEntries(p.days.map(d => [d, a.marks[d] ?? 'no'])), i = p.replies.findIndex(r => r.id === a.id); if (i >= 0) p.replies[i] = { ...a, marks }; else p.replies.push({ ...a, marks }); leave('#free'); say('Answer added.'); },
    };
  },
  template: `<p class="from">Someone shared this</p><h2 tabindex="-1">{{x.answer.name?x.answer.name+"'s":'An'}} answer for “{{x.title}}”</h2><p v-if="!poll">This question is not on this device. You can still add the answer, and it will start a new list.</p><p v-else-if="before">You already have an answer from this person. Adding this one replaces it.</p>
    <section class="card"><ul class="plain">
      <li v-for="d in x.days" :key="d"><span>{{showLong(d)}}</span><b :class="'w-'+x.answer.marks[d]">{{WORDS[x.answer.marks[d]]}}</b></li></ul><div class="acts"><button type="button" class="strong" @click="add">{{before?'Replace the answer':'Add this answer'}}</button><button type="button" @click="leave('#month')">Close</button></div></section>`,
};
const SharedTemplate = {
  props: { x: Object },
  setup(props) {
    const made = computed(() => fillIn(props.x.template, ui.month));
    return { made, leave, ui, showMonth, keep() { const id = newId(); D.md.mine.push({ id, text: pretty(props.x.template) }); D.md.use = id; leave('#markdown'); say('Saved with your templates.', () => { D.md.mine.splice(D.md.mine.findIndex(m => m.id === id), 1); D.md.use = 'month'; }); } };
  },
  template: `<p class="from">Someone shared this</p><h2 tabindex="-1">Template: {{x.name}}</h2><p>This is a layout for a month of notes. It holds text and rules only, with no code in it. Below is how it looks with {{showMonth(ui.month)}} and your own dates.</p><section class="card"><label class="lb-sr" for="st-out">Preview</label><textarea id="st-out" class="code" readonly rows="16" :value="made.text"></textarea><div class="acts"><button type="button" class="strong" @click="keep">Keep this template</button><button type="button" @click="leave('#month')">Close</button></div></section>`,
};
export const SharedView = { components: { SharedDates, SharedAsk, SharedReply, SharedTemplate }, setup: () => ({ ui }), template: `<div class="page wide sharedv"><component :is="'shared-'+ui.shared.kind" :x="ui.shared.data" :key="ui.shared.key"/></div>` };
