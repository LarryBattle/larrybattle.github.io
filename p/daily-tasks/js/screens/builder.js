// Build a routine: pick a ready-made one, change anything, save. Two screens.
import { D, S, PARTS, plan, saveRoutine, setPart, toast } from '../store.js';
import { PEOPLE, libraryFor, presetsFor } from '../presets.js';
import { parseTask, guess, clockText } from '../parse.js';
const { ref, reactive, computed, watch, nextTick } = Vue;
const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
export default {
  template: `
<div class="pad gap build">
  <div class="top"><button class="txt" @click="back">Back</button><b v-if="stage==='edit'">{{PARTS[part]}}</b></div>
  <template v-if="stage==='pick'"><h1>Pick a routine</h1>
    <div class="seg full" role="group" aria-label="Part of the day"><button v-for="(n,p) in PARTS" :key="p" :aria-pressed="part===p" @click="part=p">{{n}}</button></div>
    <label for="b-who">Made for<select id="b-who" v-model="D.persona[D.aud]"><option v-for="p in PEOPLE" :key="p.id" :value="p.id">{{p.name}}: {{p.who}}</option></select></label>
    <preset-cards :person="D.persona[D.aud]" :part="part" @pick="use"></preset-cards>
    <div class="two2 small"><button :disabled="!mine.length" @click="use({steps:mine})">Change what I have</button><button @click="use({steps:[]},true)">Start empty</button></div></template>
  <template v-else><h1>{{title}}</h1>
    <div class="row aim"><label for="b-goal">Goal<input id="b-goal" v-model="goal" maxlength="40"></label><label v-if="part==='day'" for="b-start">From<input id="b-start" type="time" :value="hhmm(start)" @change="e=>time(e,v=>start=v,start)"></label><label for="b-end">Done by<input id="b-end" type="time" :value="hhmm(end)" @change="e=>time(e,v=>end=v,end)"></label></div>
    <transition-group name="shuffle" tag="ol" class="fit"><li v-for="(t,i) in timed" :key="t.c.name"><b class="num">{{fmt(t.at)}}</b><span class="ic" v-html="icon(t.c.icon)"></span><span>{{t.c.short||t.c.name}}</span>
      <div class="knobs"><span class="stepper"><button :aria-label="'Less time for '+t.c.name" @click="t.c.min=Math.max(1,t.c.min-(t.c.min>5?5:1))">−</button><span class="num">{{t.c.min}} min</span><button :aria-label="'More time for '+t.c.name" @click="t.c.min=Math.min(300,t.c.min<5?t.c.min+1:t.c.min+5)">+</button></span><button class="txt" :disabled="!i" :aria-label="'Do '+t.c.name+' earlier'" @click="up(i)">Earlier</button><button class="txt" :aria-label="'Take out '+t.c.name" @click="out(i)">Take out</button></div></li></transition-group>
    <section class="adder gap"><h2>Add steps</h2><p class="mute">Pick a kind, then tap what you want.</p>
      <div class="cats" role="group" aria-label="Kind of step"><button v-for="c in library" :key="c.name" :aria-pressed="cat===c.name" @click="cat=cat===c.name?'':c.name"><span class="ic" v-html="icon(c.steps[0].icon)"></span>{{c.name}}</button></div>
      <div v-if="open_" class="chips picks"><button v-for="s in open_.steps" :key="s.name" :aria-pressed="has(s)" @click="flip(s)"><span class="ic" v-html="icon(s.icon)"></span>{{s.name}}<small>{{has(s)?'Added':s.min+' min'}}</small></button></div>
      <form class="line" @submit.prevent="own"><input id="b-own" v-model="text" placeholder="Or type your own, 10 min" aria-label="Your own step" maxlength="80"><button :disabled="!text.trim()">Add</button></form></section>
    <button v-if="list.length" class="go xl foot" :disabled="early" @click="save">Save {{list.length}} {{list.length===1?'step':'steps'}}, {{total}} min</button></template>
</div>`,
  setup() {
    const stage = ref('pick'), part = ref(S.part), goal = ref(''), start = ref(0), end = ref(0), text = ref(''), list = ref([]), cat = ref('');
    const mine = computed(() => plan.value.tasks.filter(t => t.part === part.value));
    const total = computed(() => list.value.reduce((n, t) => n + t.min, 0));
    const has = c => list.value.some(x => x.name === c.name);
    // A step that is already in this part keeps its id, and with it its history.
    const card = s => { const old = mine.value.find(t => t.name.toLowerCase() === s.name.toLowerCase()); return reactive(old ? { ...old, min: s.min } : { ...s }); };
    const put = c => { const i = list.value.findIndex(x => x.last); list.value.splice(i < 0 || c.last ? list.value.length : i, 0, c); };
    const from = computed(() => part.value === 'day' ? start.value : end.value - total.value);
    const late = computed(() => from.value + total.value - end.value), early = computed(() => from.value < 0 || from.value + total.value > 1440);
    const show = s => { stage.value = s; nextTick(() => document.querySelector('main')?.scrollTo(0, 0)); };
    return {
      stage, part, goal, start, end, text, list, cat, mine, total, has, early, hhmm, PEOPLE,
      library: computed(() => libraryFor(D.persona[D.aud])), open_: computed(() => libraryFor(D.persona[D.aud]).find(c => c.name === cat.value)),
      title: computed(() => !list.value.length ? 'Add your first step' : early.value ? 'That’s more than fits' : part.value !== 'day' ? 'Start at ' + clockText(from.value) : late.value > 0 ? late.value + ' min too much' : 'Done by ' + clockText(from.value + total.value)),
      timed: computed(() => { let at = from.value; return list.value.map(c => { const r = { c, at }; at += c.min; return r; }); }),
      use(p, empty) { const w = plan.value.times[part.value]; list.value = p.steps.map(card); goal.value = plan.value.goals[part.value]; start.value = w.start; end.value = w.end; cat.value = empty ? libraryFor(D.persona[D.aud])[0].name : ''; show('edit'); },
      back() { stage.value === 'edit' ? show('pick') : S.tab = 'plan'; },
      flip(s) { if (has(s)) list.value = list.value.filter(x => x.name !== s.name); else put(card(s)); },
      out(i) { const [c] = list.value.splice(i, 1); toast('Took out ' + c.name, () => list.value.splice(i, 0, c)); },
      up(i) { const l = list.value;[l[i - 1], l[i]] = [l[i], l[i - 1]]; },
      own() { const { part: _, ...r } = parseTask(text.value, plan.value.times, new Date(S.now)); if (!r.name || has(r)) return toast(r.name ? 'That’s already in it' : 'Add a name for it'); put(card({ min: 10, ...guess(r.name), ...r })); text.value = ''; },
      time(e, set, old) { const [h, m] = e.target.value.split(':').map(Number); if (Number.isFinite(h)) set(h * 60 + m); else e.target.value = hhmm(old); },
      save() {
        if (part.value === 'day' && end.value <= start.value) return toast('The end has to be after the start');
        const undo = saveRoutine(part.value, { goal: goal.value.trim() || 'Finished', start: from.value, end: end.value, list: list.value });
        setPart(part.value); S.tab = 'today'; toast(PARTS[part.value] + ' saved', undo);
      },
    };
  },
};
