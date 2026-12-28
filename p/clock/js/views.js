import { ref, reactive, computed, watch, nextTick, onMounted, onBeforeUnmount } from '../../shared/vue.js';
import { today as now, addMonths, fmt } from '../../shared/dates.js';
import { ModalBox, ShareBox, DataBox, say } from '../../shared/ui.js';
import { level as strength, isStrong } from '../../shared/srs.js';
import { saveCalendar } from '../../shared/remind.js';
import { burst } from '../../shared/motion.js';
import { store, newWork, cleanSheet } from './state.js';
import { LEVELS, KINDS, ASKS, DATE_TOPICS, DATE_IDS, idsAt } from './levels.js';
import { build, answerText, newSeed, worksheet } from './questions.js';
import { daily, checkup, fluent, nextCheck, suggest, record, pickIds, refsFor, makeRef, PER_DAY } from './plan.js';
import { digital, dayTime, words, spoken, face, partOfDay, inputValue, fromInput, length, between, mod, HALF } from './time.js';
import { ClockFace, ClockSetter } from './clock.js';
import { QuestionCard } from './card.js';
import { TockCat, TrainTrack } from './art.js';
import { aloud } from './voice.js';
const D = store.data;
const longDay = d => fmt(d, { weekday: 'long', month: 'long', day: 'numeric' });
const makeToday = check => { D.today = { date: now(), check, refs: check ? checkup() : daily(D.progress, { level: D.level, set: D.settings.set, dates: D.settings.dates }), results: [], work: newWork() }; D.today.work = newWork(D.today.refs[0]); };

const SchoolTrip = {
  components: { ClockFace, ClockSetter },
  setup() {
    const goal = D.level >= 2 ? 510 : 480;
    const time = ref(420), step = ref('set'), tip = ref(''), replay = ref(480);
    function check(answer) {
      if (answer !== goal) {
        tip.value = answer % 60 !== goal % 60
          ? 'Follow the long minute hand to the outer marks. Each number adds five minutes.'
          : 'Follow the short hour hand. If it is between numbers, use the one it passed.';
        return;
      }
      tip.value = '';
      step.value = step.value === 'set' ? 'read' : 'done';
    }
    return { goal, time, step, tip, check, digital, replay };
  },
  template: `<details class="plate" style="margin-bottom:12px"><summary style="padding:8px;cursor:pointer">Try one departure · no score</summary>
    <div style="max-width:360px;margin:auto;text-align:center;padding:8px">
      <h3><svg viewBox="0 0 48 48" width="40" style="vertical-align:middle" aria-hidden="true" stroke="#174a3f" stroke-width="3"><path fill="none" d="M18 10V7Q24 0 30 7V10"/><rect x="8" y="10" width="32" height="34" rx="10" fill="#dda844"/><rect x="14" y="26" width="20" height="13" rx="3" fill="#fff6d8"/><path d="M18 19h12"/></svg> School train · {{step==='read'?'— : —':digital(goal)}}</h3>
      <template v-if="step==='set'">
        <p>Drag the hands or use the buttons to set the school train’s departure time.</p>
        <clock-setter v-model:t="time" colors names :labels="!!tip"/>
        <button type="button" class="go" @click="check(time)">Check my clock</button>
      </template>
      <template v-else-if="step==='read'">
        <p>Read the station clock. When does the train leave?</p>
        <clock-face :t="goal" :labels="!!tip" :names="!!tip"/>
        <div class="lb-row"><button type="button" v-for="t in [420,480,510]" :key="t" @click="check(t)">{{digital(t)}}</button></div>
      </template>
      <template v-else>
        <p>Right! Watch how far the short hand travels in half an hour.</p>
        <clock-face :t="replay" trace/>
        <p role="status">{{digital(replay)}} · {{replay===480?'The short hand starts at eight.':replay===495?'A quarter of the way to nine.':'Halfway to nine.'}}</p>
        <button type="button" @click="replay=replay===510?480:replay+15">{{replay===510?'Replay from eight':'Move 15 minutes'}}</button>
      </template>
      <p role="status">{{tip}}</p>
    </div>
  </details>`,
};

export const TodayView = {
  components: { QuestionCard, TrainTrack, TockCat, SchoolTrip },
  setup() {
    const T = computed(() => D.today), finish = ref(null), calm = ref(fluent(D.progress) && D.today.date !== now());
    const stale = () => D.today.date !== now();
    const checkDue = computed(() => fluent(D.progress) && D.check.next && D.check.next <= now());
    if (fluent(D.progress) && !D.check.next) D.check.next = nextCheck();
    if (stale() && !calm.value) makeToday(false);
    const over = computed(() => T.value.results.length >= T.value.refs.length && !T.value.work.ref);
    const index = computed(() => Math.min(PER_DAY, T.value.results.length + (T.value.work.done ? 0 : 1)));
    function settle(ok) { record(D, T.value.work.ref.id, ok); T.value.results.push(ok ? 1 : 0); }
    function next() {
      // A new day may have begun while the page was open.
      if (stale()) { if (T.value.results.length >= PER_DAY) finishCheck(); makeToday(false); return; }
      const ref = T.value.refs[T.value.results.length]; T.value.work = newWork(ref ?? null);
      if (!ref) { finishCheck(); nextTick(() => { finish.value?.focus({ preventScroll: true }); burst(finish.value, { colors: ['#c8963e', '#b8321f', '#174a3f'] }); }); }
    }
    function finishCheck() { if (T.value.check) { D.check.last = now(); D.check.next = right.value >= 7 ? nextCheck() : ''; } else if (fluent(D.progress) && !D.check.next) D.check.next = nextCheck(); }
    const right = computed(() => T.value.results.filter(Boolean).length);
    const rows = computed(() => T.value.refs.map((r, i) => { const q = build(r, { past: D.settings.past }); return { town: q.town, answer: answerText(q), kind: q.kind in KINDS ? KINDS[q.kind].name : 'calendar', ok: T.value.results[i] }; }));
    const advice = computed(() => T.value.check ? '' : suggest(D.recent, D.level)), names = n => LEVELS[n - 1].name;
    const shift = by => { D.level += by; D.practice.level = D.level; say(`Tomorrow’s departures use level ${D.level}: ${names(D.level)}.`); };
    const start = check => { makeToday(check); calm.value = false; };
    const remind = () => saveCalendar('Clock check', [{ uid: 'clock-check', title: 'Clocktower Station: clock check', date: D.check.next, rrule: 'FREQ=MONTHLY', notes: 'https://larrybattle.me/p/clock/' }]);
    return { D, T, over, index, settle, next, right, rows, advice, names, shift, finish, calm, checkDue, start, remind, longDay, fluent: computed(() => fluent(D.progress)), first: computed(() => !Object.keys(D.progress).length), PER_DAY };
  },
  template: `<div>
  <template v-if="calm"><section class="plate solo"><tock-cat mood="happy"/><h2 tabindex="-1">You can read a clock.</h2><p>Every kind of time went well again after a week or more, so there is no need to practice each day.</p>
    <p v-if="checkDue">It has been a month. Eight questions will show if it has stuck.</p><p v-else>Next check: {{longDay(D.check.next)}}. Eight questions, about three minutes.</p>
    <div class="lb-row"><button type="button" class="lb-main" @click="start(true)">{{checkDue?'Do the monthly check':'Do the check now'}}</button><button type="button" @click="start(false)">Practice eight anyway</button><button v-if="!checkDue" type="button" @click="remind">Add it to my calendar</button></div></section></template>
  <template v-else><div class="bar"><h2 tabindex="-1">{{T.check?'Monthly check':'Today’s departures'}}</h2><p>{{first?'Eight trains leave today. Read the clock to send each one off.':over?'All eight have left.':'Level '+D.level+': '+names(D.level)}}</p></div>
  <school-trip v-if="!over && !T.check"/>
  <question-card v-if="!over" tower :work="T.work" :where="'Departure '+index+' of '+PER_DAY" :next="T.results.length>=PER_DAY?'See today’s board':'Next train'" @settle="settle" @next="next"/>
  <section v-else class="plate solo"><tock-cat mood="happy"/><h3 ref="finish" tabindex="-1">All eight trains are on their way.</h3><p>{{right}} of 8 were right on the first try.<template v-if="right<8"> The others will come back first next time.</template></p>
    <p v-if="fluent&&D.check.next">You read every kind of time easily now. One check a month is enough. The next is {{longDay(D.check.next)}}.</p>
    <div v-if="advice==='up'" class="offer"><p><b>{{names(D.level)}}</b> looks easy for you.</p><button type="button" class="go" @click="shift(1)">Move up to {{names(D.level+1)}}</button></div>
    <div v-if="advice==='down'" class="offer"><p><b>{{names(D.level)}}</b> is hard right now. {{names(D.level-1)}} is a good place to build up.</p><button type="button" class="go" @click="shift(-1)">Go to {{names(D.level-1)}}</button></div>
    <div class="scroll" tabindex="0" role="region" aria-label="Today’s board"><table class="board"><thead><tr><th scope="col">To</th><th scope="col">Answer</th><th scope="col">Kind</th><th scope="col">First try</th></tr></thead><tbody><tr v-for="(r,i) in rows" :key="i"><td>{{r.town}}</td><td>{{r.answer}}</td><td>{{r.kind}}</td><td>{{r.ok?'Right':'Practice'}}</td></tr></tbody></table></div>
    <div class="lb-row"><a class="btn" href="#practice">Practice more</a><a class="btn" href="#day">Read my day</a><button type="button" @click="start(false)">Eight more trains</button></div></section>
  <train-track :at="T.results.length" :stops="PER_DAY" :results="T.results"/></template></div>`,
};

const HOW = { mix: 'A mix', read: 'Read the clock', words: 'Say it in words', set: 'Set the hands' };
export const PracticeView = {
  components: { QuestionCard },
  setup() {
    const P = D.practice; let lastId = '';
    const deal = () => { const ids = idsAt(P.level, P.how === 'mix' ? ASKS : [P.how]), order = [...ids].sort((a, b) => (strength(D.progress[a]) === 'weak' ? 0 : 1) - (strength(D.progress[b]) === 'weak' ? 0 : 1) + (Math.random() - .5) * 1.6), id = order.find(x => x !== lastId) ?? order[0]; lastId = id; P.work = newWork(makeRef(id)); };
    if (!P.work.ref) deal();
    const change = (k, v) => { if (P[k] === v) return; P[k] = v; P.tried = P.right = 0; deal(); };
    return { P, LEVELS, HOW, change, deal, tip: computed(() => LEVELS[P.level - 1].tip), settle: ok => { record(D, P.work.ref.id, ok); P.tried++; if (ok) P.right++; } };
  },
  template: `<div><div class="bar"><h2 tabindex="-1">Practice</h2><p>Pick a level and keep going as long as you like.</p></div>
  <div class="levels nums" role="group" aria-label="Level"><button v-for="l in LEVELS" :key="l.n" type="button" :aria-pressed="P.level===l.n" :aria-label="l.n+'. '+l.name" @click="change('level',l.n)"><b>{{l.n}}<em>. {{l.name}}</em></b><span>{{l.eg}}</span></button></div>
  <div class="tools"><strong>{{LEVELS[P.level-1].name}}</strong><label v-if="P.level<6"><span>What to do</span> <select :value="P.how" @change="change('how',$event.target.value)"><option v-for="(n,k) in HOW" :key="k" :value="k">{{n}}</option></select></label></div>
  <question-card :work="P.work" :where="P.tried?P.right+' of '+P.tried+' right first try':'Practice'" @settle="settle" @next="deal"/><p class="tip"><b>Tip:</b> {{tip}}</p></div>`,
};

export const DatesView = {
  components: { QuestionCard },
  setup() {
    const P = D.dates; let lastId = '';
    const deal = () => { const ids = P.topic === 'all' ? DATE_IDS : DATE_TOPICS.find(t => t.id === P.topic).ids, id = pickIdsFor(ids); lastId = id; P.work = newWork(makeRef(id)); };
    const pickIdsFor = ids => { const list = ids.filter(x => x !== lastId), fresh = list.filter(x => !D.progress[x]?.seen); return fresh[0] ?? list[Math.floor(Math.random() * list.length)]; };
    if (!P.work.ref) deal();
    return { P, topics: [{ id: 'all', name: 'Everything' }, ...DATE_TOPICS], deal, change: v => { if (P.topic === v) return; P.topic = v; P.tried = P.right = 0; deal(); }, settle: ok => { record(D, P.work.ref.id, ok); P.tried++; if (ok) P.right++; } };
  },
  template: `<div><div class="bar"><h2 tabindex="-1">Dates</h2><p>Days, months, and the difference between am and pm.</p></div>
  <div class="levels few" role="group" aria-label="Topic"><button v-for="t in topics" :key="t.id" type="button" :aria-pressed="P.topic===t.id" @click="change(t.id)"><b>{{t.name}}</b></button></div>
  <question-card :work="P.work" :where="P.tried?P.right+' of '+P.tried+' right first try':'Calendar office'" @settle="settle" @next="deal"/></div>`,
};

const SWITCHES = [['labels', 'Minute numbers'], ['colors', 'Hand colors'], ['names', 'Hand names'], ['halves', 'Past and to'], ['digital', 'Show 3:45'], ['words', 'Show words']];
export const TeachView = {
  components: { ClockSetter, ShareBox },
  setup() {
    const C = D.clock, stage = ref(null), big = ref(false), share = ref(false);
    const seen = () => { big.value = document.fullscreenElement === stage.value; }; document.addEventListener('fullscreenchange', seen); onBeforeUnmount(() => document.removeEventListener('fullscreenchange', seen));
    return {
      C, stage, big, share, SWITCHES, digital, words, S: D.settings, can: document.fullscreenEnabled,
      roll: () => { const g = C.fine ? 1 : 5; let t; do t = Math.floor(Math.random() * HALF / g) * g; while (t === C.t); C.t = t; },
      now: () => { const d = new Date(); C.t = (d.getHours() % 12) * 60 + d.getMinutes(); }, tell: () => aloud(`${spoken(C.t)}. ${words(C.t, D.settings.past)}.`),
      full: () => big.value ? document.exitFullscreen() : stage.value.requestFullscreen().catch(() => say('This browser does not allow full screen here.')),
      payload: computed(() => ({ t: C.t, q: C.question.trim() || 'What time is it?', labels: C.labels, colors: C.colors })),
    };
  },
  template: `<div><div class="bar"><h2 tabindex="-1">Teaching clock</h2><p>Drag a hand, or select one and use the arrow keys. The hour hand creeps along as the minutes pass.</p></div>
  <div class="teach"><div ref="stage" class="stage"><clock-setter v-model:t="C.t" :grain="C.fine?1:5" :labels="C.labels" :colors="C.colors" :names="C.names" :halves="C.halves"/>
    <p v-if="C.digital||C.words" class="flap"><span v-if="C.digital">{{digital(C.t)}}</span><span v-if="C.words" class="w">{{words(C.t,S.past)}}</span></p>
    <button v-if="big" type="button" class="shut" @click="full">Leave full screen</button></div>
  <div class="plate side"><h3>Show or hide</h3><div class="switches"><label v-for="[k,n] in SWITCHES" :key="k" class="switch"><input type="checkbox" v-model="C[k]"><i aria-hidden="true"></i><span>{{n}}</span></label><label class="switch"><input type="checkbox" v-model="C.fine"><i aria-hidden="true"></i><span>Move by single minutes</span></label></div>
    <div class="lb-row"><button type="button" @click="roll">Random time</button><button type="button" @click="now">Time now</button><button type="button" @click="tell">Read it aloud</button><button v-if="can" type="button" @click="full">Full screen</button></div>
    <h3>Send this clock</h3><label class="field">Your question<input v-model="C.question" maxlength="80" placeholder="What time is dinner?"></label><p class="soft">They see the clock and your question. The answer stays hidden until they try.</p>
    <button type="button" class="go" @click="share=true">Share this clock</button></div></div>
  <share-box v-model:open="share" title="Share this clock" kind="clock" :payload="payload" text="Can you read this clock?" :includes="['a clock with its hands set','the question “'+payload.q+'”']" :leaves-out="['your progress','your other settings']"><p class="soft">The page does not show the time as numbers or words until the person has answered.</p></share-box></div>`,
};

export const SharedClock = {
  components: { QuestionCard }, props: { clock: Object },
  setup: props => { const work = reactive(newWork({ id: 'own', seed: props.clock.t, day: props.clock.t, name: props.clock.q, key: '', face: true })); return { work, keep: () => { Object.assign(D.clock, { t: props.clock.t, question: props.clock.q, labels: props.clock.labels, colors: props.clock.colors, digital: false, words: false }); location.hash = '#clock'; } }; },
  template: `<div><p class="from">Someone shared this clock with you.</p><h2 tabindex="-1" class="lb-sr">A shared clock</h2>
  <question-card :work="work" tower where="Shared clock" next="Make a clock to send back" @next="keep"><a class="btn" href="#today">Practice telling time</a></question-card></div>`,
};

export const DayView = {
  components: { ClockFace, QuestionCard },
  setup() {
    const Y = D.day, edit = ref(false), clock = ref(new Date()), told = ref(false), name = ref(''), at = ref('16:00'), card = ref(null);
    const timer = setInterval(() => { clock.value = new Date(); }, 15000); onBeforeUnmount(() => clearInterval(timer));
    if (Y.readOn !== now()) { Y.readOn = now(); Y.read = []; }
    const list = computed(() => [...Y.items].sort((a, b) => a.at - b.at)), done = x => Y.read.includes(x.id), here = computed(() => clock.value.getHours() * 60 + clock.value.getMinutes());
    const upNext = computed(() => [...Y.items].sort((a, b) => between(here.value, a.at) - between(here.value, b.at)).find(x => between(here.value, x.at) > 0));
    const open = x => { Y.work = newWork({ id: 'own', seed: newSeed(), day: x.at, name: `When is “${x.name}”?`, key: x.id, face: false }); nextTick(() => { card.value?.scrollIntoView({ block: 'nearest' }); card.value?.querySelector('h3')?.focus({ preventScroll: true }); }); };
    const next = () => { const x = list.value.find(x => !done(x)); if (x) open(x); else { Y.work = newWork(); say('That is your whole day.'); nextTick(() => document.querySelector('.view h2')?.focus()); } };
    const touch = () => { Y.example = false; };
    const setTime = (x, e) => { const v = fromInput(e.target.value); if (v === null) { e.target.value = inputValue(x.at); return; } x.at = v; Y.read = Y.read.filter(i => i !== x.id); if (Y.work.ref?.key === x.id) Y.work = newWork(); touch(); };
    const rename = (x, e) => { const v = e.target.value.trim().slice(0, 30); if (v) { x.name = v; touch(); if (Y.work.ref?.key === x.id) Y.work = newWork(); } else e.target.value = x.name; };
    const drop = x => { const i = Y.items.indexOf(x), copy = { ...x }; Y.items.splice(i, 1); touch(); if (Y.work.ref?.key === x.id) Y.work = newWork(); say(`${copy.name} removed.`, () => Y.items.splice(i, 0, copy)); };
    const add = () => { const v = fromInput(at.value), n = name.value.trim(); if (!n || v === null || Y.items.length >= 12) return say(Y.items.length >= 12 ? 'Twelve is the most a day can hold.' : 'Give it a name and a time.'); Y.items.push({ id: 'd' + newSeed(), name: n.slice(0, 30), at: v }); name.value = ''; touch(); };
    return { Y, D, edit, list, done, here, upNext, open, next, setTime, rename, drop, add, name, at, card, told, face, digital, dayTime, partOfDay, inputValue, length, between, left: computed(() => list.value.filter(x => !done(x)).length), settle: () => { const k = Y.work.ref.key; if (!Y.read.includes(k)) Y.read.push(k); } };
  },
  template: `<div><div class="bar"><h2 tabindex="-1">My day</h2><p>{{Y.example?'These are example times. A grown-up can change them to yours.':'Read the clocks to find out when things happen.'}}</p><button type="button" class="btn" :aria-expanded="edit" @click="edit=!edit">{{edit?'Done':'Change the times'}}</button></div>
  <section v-if="edit" class="plate edit" aria-label="Change the times"><ul><li v-for="x in list" :key="x.id"><label><span class="lb-sr">Name</span><input :value="x.name" maxlength="30" @change="rename(x,$event)"></label><label><span class="lb-sr">Time for {{x.name}}</span><input type="time" :value="inputValue(x.at)" @change="setTime(x,$event)"></label><button type="button" class="plain" :aria-label="'Remove '+x.name" @click="drop(x)">Remove</button></li></ul>
    <form v-if="Y.items.length<12" @submit.prevent="add"><label class="field">Something else<input v-model="name" maxlength="30" placeholder="Swimming"></label><label class="field">Time<input type="time" v-model="at"></label><button type="submit" class="go">Add</button></form></section>
  <div ref="card" v-if="Y.work.ref"><question-card :work="Y.work" where="My day" :next="left?'Next clock':'Finish'" @settle="settle" @next="next"/></div>
  <div class="daygrid"><section class="now"><clock-face :t="face(here)" :colors="D.settings.colors"/><div><h3>Right now</h3><p v-if="upNext">Next is <b>{{upNext.name}}</b>. How long until then?</p><p v-if="upNext"><button type="button" class="plain" :aria-expanded="told" @click="told=!told">{{told?'Hide':'Check'}}</button> <b v-if="told">{{length(between(here,upNext.at))}}</b></p></div></section>
  <ol class="events"><li v-for="x in list" :key="x.id" :class="{read:done(x)}"><clock-face still :t="face(x.at)" :colors="D.settings.colors"/><h3>{{x.name}}</h3><p>{{done(x)?dayTime(x.at):partOfDay(x.at)}}</p><button type="button" class="btn" :aria-label="(done(x)?'Read again: ':'Read the clock: ')+x.name" @click="open(x)">{{done(x)?'Read again':'Read it'}}</button></li></ol></div></div>`,
};

export const SheetView = {
  components: { ClockFace, ShareBox }, props: { shared: Object },
  setup(props) {
    const mine = !props.shared, S = mine ? D.sheet : reactive({ ...props.shared }), share = ref(false), withKey = ref(false);
    return { S, mine, share, withKey, LEVELS, list: computed(() => worksheet(S)), fresh: () => { S.seed = newSeed(); }, print: () => window.print(), digital, words, past: D.settings.past, answerText,
      payload: computed(() => ({ ...cleanSheet(S), key: withKey.value })), keep() { Object.assign(D.sheet, cleanSheet(S)); say('Saved as your worksheet.'); location.hash = '#print'; } };
  },
  template: `<div><p v-if="!mine" class="from lb-noprint">Someone shared this worksheet with you. <button type="button" class="plain" @click="keep">Use it as mine</button> <span>That replaces your own worksheet settings.</span></p>
  <div class="bar lb-noprint"><h2 tabindex="-1">Worksheets</h2><p>Make a page, print it, and practice with a pencil.</p></div>
  <div class="sheetwrap"><div class="plate side lb-noprint"><label class="field">Title<input v-model="S.title" maxlength="60"></label><label class="field">Level<select v-model.number="S.level"><option v-for="l in LEVELS" :key="l.n" :value="l.n">{{l.n}}. {{l.name}}</option></select></label><label v-if="S.level<6" class="field">Task<select v-model="S.kind"><option value="read">Write the time</option><option value="draw">Draw the hands</option><option value="mix">Some of each</option></select></label><label class="field">Questions<select v-model.number="S.count"><option :value="6">6</option><option :value="9">9</option><option :value="12">12</option></select></label>
    <label class="switch"><input type="checkbox" v-model="S.key"><i aria-hidden="true"></i><span>Answer key on its own page</span></label><div class="lb-row"><button type="button" class="lb-main" @click="print">Print</button><button type="button" @click="fresh">New questions</button><button type="button" @click="share=true">Share</button></div></div>
  <div class="paper"><section class="page" aria-label="Worksheet"><header><h3>{{S.title||'What time is it?'}}</h3><p>Name <u></u> Date <u></u></p></header>
    <ol v-if="S.level<6" class="faces"><li v-for="(q,i) in list" :key="i"><clock-face still :t="q.t" :blank="q.draw" :colors="false"/><p v-if="q.draw">Draw {{digital(q.t)}}</p><p v-else class="line"><span class="lb-sr">Write the time</span></p></li></ol>
    <ol v-else class="sums"><li v-for="(q,i) in list" :key="i">{{q.prompt}}<p class="line"></p></li></ol><footer>larrybattle.me/p/clock</footer></section>
  <section v-if="S.key" class="page key" aria-label="Answer key"><header><h3>Answer key</h3></header><ol v-if="S.level<6" class="faces small"><li v-for="(q,i) in list" :key="i"><clock-face still :t="q.t" :colors="false"/><p>{{digital(q.t)}}<small>{{words(q.t,past)}}</small></p></li></ol><ol v-else class="sums"><li v-for="(q,i) in list" :key="i"><b>{{answerText(q)}}</b></li></ol></section></div></div>
  <share-box v-model:open="share" title="Share this worksheet" kind="sheet" :payload="payload" text="A clock worksheet to print" :includes="['the title','level '+S.level+', '+S.count+' questions',withKey?'the answer key':'the questions']" :leaves-out="withKey?['your progress']:['the answer key','your progress']"><label class="switch"><input type="checkbox" v-model="withKey"><i aria-hidden="true"></i><span>Include the answer key</span></label></share-box></div>`,
};

export const GrownView = {
  components: { DataBox },
  setup() {
    const word = { new: 'Not tried', weak: 'Starting', learning: 'Getting there', strong: 'Knows it' };
    const rows = computed(() => Object.entries(KINDS).map(([k, v]) => { const cells = (v.m ? ASKS : ['sum']).map(a => { const c = D.progress[`${k}.${a}`]; return { a, s: word[strength(c)], n: c ? `${c.right} of ${c.seen}` : '' }; }); return { k, name: v.name, level: v.level, cells: v.m ? cells : [cells[0]] }; }));
    return { D, S: computed(() => D.settings), LEVELS, rows, store, isStrong, setLevel: e => { D.level = +e.target.value; D.practice.level = D.level; if (D.today.date === now() && !D.today.results.length && !D.today.work.tries) makeToday(false); say('Level changed.'); } };
  },
  template: `<div><div class="bar"><h2 tabindex="-1">For grown-ups</h2><p>Choose what comes up, and see what needs work.</p></div>
  <div class="grown"><section class="plate"><h3>Questions</h3><label class="field">Level for each day<select :value="D.level" @change="setLevel"><option v-for="l in LEVELS" :key="l.n" :value="l.n">{{l.n}}. {{l.name}} ({{l.eg}})</option></select></label><label class="field">How to answer<select v-model="S.answer"><option value="choose">Choose from three</option><option value="type">Type or say it</option></select></label><label class="field">Which word do you use?<select v-model="S.past"><option value="past">ten past four</option><option value="after">ten after four</option></select></label><label class="field">Week starts on<select v-model.number="S.weekStart"><option :value="0">Sunday</option><option :value="1">Monday</option></select></label><voice-picker/><label class="field">Reading speed<select v-model.number="S.rate"><option :value="0.7">Slow</option><option :value="0.9">Normal</option><option :value="1.1">Quick</option></select></label>
    <div class="switches"><label class="switch"><input type="checkbox" v-model="S.set"><i aria-hidden="true"></i><span>Include setting the hands</span></label><label class="switch"><input type="checkbox" v-model="S.dates"><i aria-hidden="true"></i><span>Mix in calendar questions</span></label><label class="switch"><input type="checkbox" v-model="S.colors"><i aria-hidden="true"></i><span>Color the hands</span></label><label class="switch"><input type="checkbox" v-model="S.labels"><i aria-hidden="true"></i><span>Show minute numbers</span></label></div><p class="soft">The level and the kinds of question change with the next set of eight. When reading a colored clock is easy, turn the colors off.</p></section>
  <section class="plate"><h3>How it is going</h3><p class="soft">Right on the first try, out of all tries. A kind counts as known once it is right again after a week.</p><div class="scroll" tabindex="0" role="region" aria-label="Progress by kind of time"><table class="board"><thead><tr><th scope="col">Kind of time</th><th scope="col">Read</th><th scope="col">In words</th><th scope="col">Set hands</th></tr></thead><tbody><tr v-for="r in rows" :key="r.k"><th scope="row">{{r.name}}</th><td v-for="c in r.cells" :key="c.a" :colspan="r.cells.length===1?3:null">{{c.s}}<small v-if="c.n">{{c.n}}</small></td></tr></tbody></table></div></section>
  <section class="plate"><h3>Your data</h3><data-box :store="store"/></section></div></div>`,
};
