// One question from start to finish: ask, hint, try again, explain. Works on a `work` object so a refresh loses nothing.
import { ref, computed, watch, nextTick, onBeforeUnmount } from '../../shared/vue.js';
import { monthGrid, weekday, day as dateOf, fmt, addDays, iso } from '../../shared/dates.js';
import { reveal } from '../../shared/motion.js';
import { canListen, listen, localSpeech } from '../../shared/speech.js';
import { ClockFace, ClockSetter } from './clock.js';
import { TockCat, TowerArt } from './art.js';
import { build, judge, read, teach, sayQuestion, answerText, answerOf, FULL } from './questions.js';
import { dayTime, digital, words, spoken, length, face, mod, period, HALF } from './time.js';
import { store } from './state.js';
import { aloud, hush } from './voice.js';

/** One month as a table. With `pick`, each day is a button and arrow keys move between them. */
export const MonthPage = {
  props: { page: Array, mark: String, pick: Boolean, off: { type: Array, default: () => [] }, right: String, done: Boolean }, emits: ['choose'],
  setup(props, { emit }) {
    const first = computed(() => store.data.settings.weekStart), root = ref(null), spot = ref('');
    const rows = computed(() => monthGrid(props.page[0], props.page[1], first.value)), start = computed(() => iso(new Date(props.page[0], props.page[1], 1, 12)));
    watch(start, v => { spot.value = v; }, { immediate: true });
    const mine = d => d.slice(0, 7) === start.value.slice(0, 7);
    function key(e, d) { const by = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key]; if (!by) return; e.preventDefault(); const n = addDays(d, by); if (!mine(n)) return; spot.value = n; nextTick(() => root.value.querySelector(`[data-d="${n}"]`)?.focus()); }
    return { root, rows, spot, mine, key, heads: computed(() => rows.value[0].map(d => [fmt(d, { weekday: 'short' }, 'en-US'), fmt(d, { weekday: 'long' }, 'en-US')])), title: computed(() => fmt(start.value, { month: 'long', year: 'numeric' }, 'en-US')), num: d => dateOf(d).getDate(), full: d => fmt(d, FULL, 'en-US'), emit };
  },
  template: `<table class="month" ref="root"><caption>{{title}}</caption><thead><tr><th v-for="h in heads" :key="h[0]" scope="col"><abbr :title="h[1]">{{h[0]}}</abbr></th></tr></thead><tbody><tr v-for="r in rows" :key="r[0]"><td v-for="d in r" :key="d"><template v-if="mine(d)"><button v-if="pick" type="button" :data-d="d" :tabindex="d===spot?0:-1" :aria-label="full(d)" :disabled="done&&d!==right" :class="{wrong:off.includes(d),right:done&&d===right}" @focus="spot=d" @keydown="key($event,d)" @click="done||emit('choose',d)">{{num(d)}}</button><span v-else :class="{ring:d===mark}">{{num(d)}}<span v-if="d===mark" class="lb-sr"> (ringed)</span></span></template></td></tr></tbody></table>`,
};

export const QuestionCard = {
  components: { ClockFace, ClockSetter, MonthPage, TockCat, TowerArt },
  props: { work: Object, where: String, next: { type: String, default: 'Next' }, tower: Boolean },
  emits: ['settle', 'next'],
  setup(props, { emit }) {
    const s = store.data.settings, q = computed(() => props.work.ref && build(props.work.ref, { past: s.past })), hint = ref(''), note = ref(''), title = ref(null), nextBtn = ref(null), field = ref(null);
    const hearing = ref(false), privacy = ref(''); let mic = null;
    const typed = computed(() => s.answer === 'type' && ['time', 'day', 'length'].includes(q.value.type) && !['words', 'pick', 'set'].includes(q.value.ask));
    const canType = computed(() => ['time', 'day', 'length'].includes(q.value.type) && !['words', 'pick', 'set'].includes(q.value.ask));
    const hands = computed({ get: () => props.work.hands < 0 ? q.value.start ?? 0 : props.work.hands, set: v => { props.work.hands = v; } });
    const last = () => props.work.given.at(-1);
    // After a refresh, show the hint for the last wrong try again.
    watch(() => props.work.ref, () => { hint.value = ''; note.value = ''; mic?.stop(); hearing.value = false; hush(); if (props.work.ref && props.work.tries && !props.work.done && last() !== undefined) hint.value = judge(q.value, { v: last() }).hint ?? ''; }, { immediate: true });
    onBeforeUnmount(() => { mic?.stop(); hush(); });
    function settle(ok) { const w = props.work; w.done = true; w.ok = ok && w.tries === 0; hint.value = ''; if (q.value.ask === 'set') w.hands = q.value.t; emit('settle', w.ok); nextTick(() => { nextBtn.value?.focus({ preventScroll: true }); reveal(nextBtn.value, 'nearest'); }); }
    function give(answer) {
      const w = props.work; if (w.done) return; note.value = ''; const r = judge(q.value, answer), v = typeof answer === 'object' ? answer.v : answer;
      if (r.ok) { w.given.push(v); return settle(true); }
      if (w.given.includes(v) && !answer.half) { hint.value = 'You already tried that one. ' + r.hint; return; }
      w.given.push(v); w.tries++; if (w.tries >= 2) return settle(false); hint.value = r.hint; if (answer.typed || q.value.type === 'length') nextTick(() => field.value?.select());
    }
    const submit = (text = props.work.draft, heard = false) => { const r = read(q.value, text, heard); if (r.error) { note.value = r.error; hint.value = ''; field.value?.focus(); return; } give(r); };
    async function talk() {
      if (hearing.value) return mic?.stop(); note.value = ''; hearing.value = true; const local = await localSpeech('en-US') === 'available';
      mic = listen({ lang: 'en-US', local, seconds: 8 }); const { heard, error } = await mic.result; hearing.value = false; if (error || props.work.done) { note.value = error; return; }
      // Of the guesses the browser offers, take the first that is a time at all. Picking the right answer for them would be cheating.
      const good = heard.find(h => !read(q.value, h, true).error); if (!good) { note.value = `I heard “${heard[0]}”. Try saying it like “three forty-five”.`; props.work.draft = heard[0].slice(0, 60); return; }
      props.work.draft = good.slice(0, 60); submit(good, true);
    }
    localSpeech('en-US').then(x => { privacy.value = x === 'available' ? 'Your voice stays on this device.' : 'To hear you, this browser may send the sound to its maker’s speech service.'; });
    const lesson = computed(() => props.work.done ? teach(q.value, s.past) : null);
    const verdict = computed(() => { const w = props.work, right = w.ok || (w.done && judge(q.value, { v: last() }).ok) || (w.tries < 2 && w.done); return w.ok ? 'Right!' : right ? 'Right, on the second try.' : `The answer is ${answerText(q.value)}.`; });
    const mood = computed(() => props.work.done ? (/^Right/.test(verdict.value) ? 'happy' : 'think') : hint.value ? 'think' : 'calm');
    const read2 = () => aloud(props.work.done ? `${verdict.value.replace(/\d{1,2}:\d\d/g, x => { const [h, m] = x.split(':'); return spoken((h % 12) * 60 + +m); })} ${q.value.type === 'time' ? words(q.value.t, s.past) : ''}` : [sayQuestion(q.value), q.value.ask === 'words' || !q.value.options || q.value.options.some(o => !o.text) || typed.value ? '' : q.value.options.map(o => q.value.type === 'time' ? spoken(o.v) : o.text).join(', or, '), hint.value].join(' '));
    const next = () => { emit('next'); nextTick(() => { title.value?.focus({ preventScroll: true }); const box = title.value?.closest('.card'); if (box?.getBoundingClientRect().top < 0) reveal(box, 'start'); }); };
    const board = computed(() => { const x = q.value; return x.id === 'cal.part' ? [fmt(x.date, { month: 'long', day: 'numeric', year: 'numeric' }, 'en-US')] : x.id === 'cal.days' ? [fmt(iso(new Date(x.year, x.month, 1, 12)), { month: 'long', year: 'numeric' }, 'en-US')] : x.id === 'ampm.later' ? x.options.map(o => o.text) : x.at !== undefined ? [`${digital(x.at)} ${period(x.at)}`] : null; });
    const legs = computed(() => { const x = q.value, done = props.work.done; return [{ name: 'Leaves', day: x.from, show: x.kind !== 'left' || done }, { name: 'Arrives', day: x.to, show: x.kind !== 'arrive' || done }]; });
    return { s, q, hint, note, title, nextBtn, field, typed, canType, hands, give, submit, talk, hearing, privacy, canListen: canListen(), lesson, verdict, mood, read2, next, board, legs, dayTime, digital, words, length, face, answerOf, letters: 'ABC', flip: () => { s.answer = s.answer === 'type' ? 'choose' : 'type'; note.value = ''; nextTick(() => typed.value && field.value?.focus()); } };
  },
  template: `<section v-if="q" class="card" :class="['ask-'+q.ask,{done:work.done,tall:tower}]">
  <div class="see"><tower-art v-if="tower&&['read','words','set','pick'].includes(q.ask)"/>
    <clock-setter v-if="q.ask==='set'&&!work.done" v-model:t="hands" :grain="q.grain" :colors="s.colors" :labels="s.labels"/>
    <clock-face v-else-if="q.t!==undefined&&(q.ask!=='pick'||work.done)" :t="q.t" :colors="s.colors||work.done" :labels="s.labels||(work.done&&q.t%60!==0)" :names="work.done"/>
    <div v-else-if="q.ask==='pick'" class="see-pick"><clock-face blank :t="0"/></div>
    <div v-else-if="q.ask==='sum'" class="legs"><figure v-for="l in legs" :key="l.name"><clock-face :t="face(l.day)" :blank="!l.show" :colors="s.colors"/><figcaption><b>{{l.name}}</b> <span>{{l.show?dayTime(l.day):'?'}}</span></figcaption></figure></div>
    <month-page v-else-if="q.page" :page="q.page" :mark="q.mark" :pick="q.ask==='date'" :right="q.answer+''" :done="work.done" :off="work.given" @choose="give"/>
    <p v-else-if="board" class="flap" aria-hidden="true"><span v-for="b in board" :key="b">{{b}}</span></p>
  </div>
  <div class="ask"><tock-cat :mood="mood"/><div class="plate">
    <p class="where"><span>{{where}}</span><span v-if="q.label&&q.label!==q.prompt">{{q.label}}</span></p>
    <div class="prompt"><h3 ref="title" tabindex="-1">{{q.prompt}}</h3><button type="button" class="round" :aria-label="work.done?'Read the answer aloud':'Read the question aloud'" @click="read2"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9Z" fill="currentColor"/><path d="M16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>
    <template v-if="!work.done||q.ask==='pick'||!typed">
    <form v-if="typed" class="type" novalidate @submit.prevent="submit()"><label for="answer">{{q.type==='length'?'How long?':'Your answer'}}</label><div><input id="answer" ref="field" v-model="work.draft" maxlength="60" autocomplete="off" autocapitalize="none" spellcheck="false" :placeholder="q.type==='length'?'1 hour 25 minutes':'3:45 or quarter to four'"><button type="submit" class="go">Check</button></div>
      <template v-if="canListen&&q.type!=='length'"><button type="button" class="plain mic" :aria-pressed="hearing" @click="talk"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>{{hearing?'Listening… tap to stop':'Say the time'}}</button><small>{{privacy}}</small></template></form>
    <button v-else-if="q.ask==='set'&&!work.done" type="button" class="go wide" @click="give({v:hands})">Check my clock</button>
    <p v-else-if="q.ask==='date'&&!work.done" class="soft">Tap the day on the calendar.</p>
    <div v-else-if="q.options" class="tickets" :class="{clocks:q.ask==='pick',long:q.options.some(o=>(o.text||'').length>8),four:q.options.length===4,mid:q.options.some(o=>(o.text||'').length>5)}" role="group" aria-label="Answers"><button v-for="(o,i) in q.options" :key="o.v" type="button" class="ticket" :disabled="work.done||work.given.includes(o.v)" :class="{right:work.done&&o.v===answerOf(q),wrong:work.given.includes(o.v)&&o.v!==answerOf(q)}" @click="give({v:o.v})"><template v-if="q.ask==='pick'"><b>{{letters[i]}}</b><clock-face still :t="o.clock" :colors="s.colors"/></template><span v-else>{{o.text}}</span><svg v-if="work.done&&o.v===answerOf(q)" class="mark" viewBox="0 0 20 20" role="img" aria-label="Right answer"><path d="M4 10l4 5 8-10"/></svg><svg v-else-if="work.given.includes(o.v)" class="mark" viewBox="0 0 20 20" role="img" aria-label="Not this one"><path d="M5 5l10 10M15 5L5 15"/></svg></button></div>
    <button v-if="canType&&!work.done" type="button" class="plain flip" @click="flip">{{typed?'Show me answers to choose from':canListen?'Type or say it instead':'Type it instead'}}</button>
    </template>
    <div class="tell" role="status"><p v-if="note" class="note">{{note}}</p><p v-else-if="hint" class="note"><b>Not yet.</b> {{hint}}</p>
      <template v-if="lesson"><p class="verdict">{{verdict}}</p>
      <dl v-if="lesson.hands" class="hands"><div class="hour"><dt>Short hand</dt><dd>{{lesson.hour}}</dd></div><div class="minute"><dt>Long hand</dt><dd>{{lesson.minute}}</dd></div></dl>
      <ol v-if="lesson.jumps" class="jumps"><li><b>{{dayTime(lesson.from)}}</b></li><li v-for="j in lesson.jumps" :key="j.at"><i>+{{length(j.add)}}</i><b>{{dayTime(j.at)}}</b></li></ol>
      <p>{{lesson.text}}</p></template></div>
    <div v-if="work.done" class="after"><button ref="nextBtn" type="button" class="go" @click="next">{{$props.next}}</button><slot></slot></div>
  </div></div></section>`,
};
