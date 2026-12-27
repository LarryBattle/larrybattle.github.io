// "Which days work?" Questions and answers both travel as links.
import { ref, computed } from '../../../shared/vue.js';
import { D, ui, itemsOn, addSet, say, newId } from '../state.js';
import { addMonths, range, daysInMonth } from '../../../shared/dates.js';
import { ShareBox } from '../../../shared/ui.js';
import { show, showLong, showMonth, showTime } from '../logic/rules.js';
import { packAsk, rank, MAX_DAYS } from '../logic/share-data.js';
import { MonthGrid, focusDay } from '../parts.js';
/** This person's own answer to a question. Read back from D so that changes to it are saved. */
export const answerFor = id => { if (!Object.hasOwn(D.answers, id)) D.answers[id] = { id: newId(), name: '', useName: false, marks: {} }; return D.answers[id]; };
export const AnswerPicker = {
  props: { days: Array, answer: Object, other: Object },
  setup: props => ({ showLong, show, showTime, itemsOn, WORDS: { yes: 'Yes', maybe: 'Maybe', no: 'No' }, all(v) { for (const d of props.days) props.answer.marks[d] = v; }, set(d, v) { props.answer.marks[d] = v; } }),
  template: `<div class="answers"><div class="acts"><button type="button" @click="all('yes')">Yes to all</button><button type="button" @click="all('no')">No to all</button></div>
    <fieldset v-for="d in days" :key="d"><legend>{{showLong(d)}}<small v-if="other"> {{other.name||'They'}}: {{WORDS[other.marks[d]].toLowerCase()}}</small><small v-if="itemsOn(d).length" class="clash"> You have {{itemsOn(d).map(i=>i.name+(i.time?' '+showTime(i.time):'')).join(', ')}}</small></legend><span class="tri"><label v-for="(w,k) in WORDS" :key="k" :class="k"><input type="radio" :name="'a'+d" :value="k" :checked="answer.marks[d]===k" @change="set(d,k)"><span>{{w}}</span></label></span></fieldset></div>`,
};
const PollCard = {
  components: { ShareBox, AnswerPicker }, props: { poll: Object },
  setup(props) {
    const open = ref(false), mine = ref(false), withMine = ref(false), a = computed(() => answerFor(props.poll.id)), marked = computed(() => props.poll.days.some(d => a.value.marks[d]));
    const everyone = computed(() => [...props.poll.replies.map((r, i) => ({ ...r, name: r.name || `Someone (${i + 1})` })), ...(marked.value ? [{ id: a.value.id, name: 'You', marks: a.value.marks }] : [])]), rows = computed(() => rank({ days: props.poll.days, replies: everyone.value }));
    const names = (d, v) => everyone.value.filter(r => r.marks[d] === v).map(r => r.name).join(', ');
    return {
      open, mine, withMine, a, marked, everyone, rows, names, show, showLong, payload: computed(() => packAsk(props.poll, withMine.value && marked.value ? { ...a.value, name: a.value.useName ? a.value.name.trim() : '' } : null)),
      use(d) { const s = addSet({ name: props.poll.title, extra: [d] }); say(`${show(d)} is on your calendar.`, () => D.sets.splice(D.sets.findIndex(x => x.id === s.id), 1)); },
      remove() { const i = D.polls.findIndex(p => p.id === props.poll.id), [p] = D.polls.splice(i, 1); say('Question deleted.', () => D.polls.splice(i, 0, p)); }, dropReply(r) { const i = props.poll.replies.findIndex(x => x.id === r.id), [x] = props.poll.replies.splice(i, 1); say('Answer removed.', () => props.poll.replies.splice(i, 0, x)); },
    };
  },
  template: `<section class="card poll"><h3>{{poll.title}}</h3><p>{{everyone.length?everyone.length+' answer'+(everyone.length>1?'s':'')+' so far.':'No answers yet. Share the link, then open each reply link you get back.'}}</p>
    <ol class="rank"><li v-for="r in rows" :key="r.day" :class="{best:everyone.length&&r.yes===rows[0].yes&&r.maybe===rows[0].maybe}"><div><b>{{show(r.day)}}</b><span v-if="everyone.length">{{r.yes}} yes<template v-if="r.maybe">, {{r.maybe}} maybe</template></span><span class="meter" aria-hidden="true"><i v-for="p in everyone" :key="p.id" :class="p.marks[r.day]||'none'"></i></span></div><small v-if="names(r.day,'yes')||names(r.day,'maybe')">{{names(r.day,'yes')}}<template v-if="names(r.day,'maybe')"> ({{names(r.day,'maybe')}} maybe)</template></small><button type="button" class="text" @click="use(r.day)">Put on my calendar<span class="lb-sr"> {{showLong(r.day)}}</span></button></li></ol>
    <div class="acts"><button type="button" class="strong" @click="open=true">Share the question</button><button type="button" :aria-expanded="mine" @click="mine=!mine">My own answer</button><button type="button" @click="remove">Delete</button></div>
    <answer-picker v-if="mine" :days="poll.days" :answer="a"/>
    <details v-if="poll.replies.length"><summary>People who answered</summary><ul class="plain"><li v-for="(r,i) in poll.replies" :key="r.id"><span>{{r.name||'Someone ('+(i+1)+')'}}</span><button type="button" class="text" @click="dropReply(r)">Remove</button></li></ul></details>
    <share-box v-model:open="open" title="Ask which days work" kind="ask" :payload="payload" :includes="['the question “'+poll.title+'”',poll.days.length+' days',...(withMine&&marked?['your answer']:[]),...(withMine&&marked&&a.useName&&a.name.trim()?['your name']:[])]" :leaves-out="['your calendar','your tasks',...(poll.replies.length?['other answers']:[])]" :text="poll.title"><div class="ticks"><label><input type="checkbox" v-model="withMine" :disabled="!marked">Include my own answer{{marked?'':' (fill it in first)'}}</label><label v-if="withMine&&marked"><input type="checkbox" v-model="a.useName">Put my name on it</label><label v-if="withMine&&marked&&a.useName" class="field">Your name<input v-model="a.name" maxlength="40"></label></div></share-box></section>`,
};
export const FreeView = {
  components: { MonthGrid, PollCard },
  setup() {
    const p = computed(() => D.draft.poll), note = ref('');
    const add = days => { const set = new Set([...p.value.days, ...days]); if (set.size > MAX_DAYS) { note.value = `Choose up to ${MAX_DAYS} days.`; return; } note.value = ''; p.value.days = [...set].sort(); };
    const month = () => range(ui.month + '-01', `${ui.month}-${String(daysInMonth(+ui.month.slice(0, 4), +ui.month.slice(5) - 1)).padStart(2, '0')}`).filter(d => d >= ui.today);
    return {
      D, ui, p, note, showMonth, show, polls: computed(() => [...D.polls].reverse()), move: n => { ui.month = addMonths(ui.month + '-01', n).slice(0, 7); }, pick(d) { ui.active = d; const i = p.value.days.indexOf(d); if (i >= 0) p.value.days.splice(i, 1); else add([d]); }, async go(d) { ui.active = d; ui.month = d.slice(0, 7); setTimeout(() => focusDay(d)); },
      free(w) { const days = month().filter(d => !itemsOn(d).length && (!w || [0, 6].includes(new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8), 12).getDay()))); if (!days.length) note.value = 'No free days left in this month. Try the next one.'; else add(days); },
      make(own) { const x = p.value; if (!x.days.length) { note.value = 'Pick at least one day.'; return; } const poll = { id: newId(), title: x.title.trim() || (own ? 'Days that work for me' : 'Which days work?'), days: [...x.days], replies: [] }; D.polls.push(poll); if (own) answerFor(poll.id).marks = Object.fromEntries(poll.days.map(d => [d, 'yes'])); D.draft.poll = { title: '', days: [] }; say('Ready to share below.'); setTimeout(() => document.querySelector('.poll .strong')?.focus()); },
    };
  },
  template: `<div class="page wide"><h2 tabindex="-1">Find a day that works</h2><p>Pick some days and send the link. Each person marks the days they can do and sends a link back. Open their links here and the answers add up.</p>
    <div class="freeg"><section class="card"><label class="field">What is it for?<input v-model="p.title" maxlength="80" placeholder="Team dinner" autocomplete="off"></label>
      <div class="bar small"><button type="button" class="round" aria-label="Previous month" @click="move(-1)">‹</button><h3 aria-live="polite">{{showMonth(ui.month)}}</h3><button type="button" class="round" aria-label="Next month" @click="move(1)">›</button></div>
      <month-grid class="mini" :month="ui.month" :title="false" :picked="p.days" :active="ui.active" @pick="pick" @go="go"/>
      <div class="acts"><button type="button" @click="free(false)">Add all my free days</button><button type="button" @click="free(true)">Add my free weekends</button><button v-if="p.days.length" type="button" @click="p.days=[]">Clear</button></div><p role="status">{{note||(p.days.length?p.days.length+' day'+(p.days.length>1?'s':'')+' picked.':'')}}</p>
      <div class="acts"><button type="button" class="strong" @click="make(false)">Ask which days work</button><button type="button" @click="make(true)">Say these work for me</button></div></section>
    <div><p v-if="!polls.length" class="card soft">Your questions and their answers will be kept here.</p><poll-card v-for="x in polls" :key="x.id" :poll="x"/></div></div></div>`,
};
