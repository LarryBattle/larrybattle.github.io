// The quick setup: what the app is, then a few short questions. Every answer takes effect at once.
import { D, S, plan, setAudience, setPart, partNow, setView, setStyle, PARTS, minutesOf, saveRoutine } from '../store.js';
import { guess } from '../parse.js';
import { animate } from '../../../shared/motion.js';
import { PEOPLE, person, presetsFor } from '../presets.js';
import { VIEWS } from '../views/index.js';
import { STYLES } from '../styles/index.js';
const { ref, computed } = Vue;
const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
export default {
  template: `
<section class="setup"><div class="top pad" style="padding-bottom:0"><button v-if="step" class="txt" @click="step--">Back</button><div v-if="step" class="pips" :aria-label="'Step '+step+' of 6'"><i v-for="i in 6" :class="{on:i<=step}"></i></div><span v-else></span><button class="txt" @click="finish">Skip</button></div>
  <transition name="swap" mode="out-in"><div :key="step" class="pad gap">
    <template v-if="step===0"><div class="hello"><div v-html="kidFig({neat:true,bag:true})"></div></div><h1>Get through the day without being reminded</h1><p>Daily Tasks holds what has to happen every morning, daytime and evening. It shows you the next thing, you do it, you get a star.</p><button class="go xl" @click="step=1">Set it up</button>
      <template v-if="first">
        <div class="gap"><button v-for="sample in samples" :key="sample.id" class="choice" :aria-pressed="trial?.id===sample.id" @click="trial=sample; progress=0">Try {{sample.title}}</button></div>
        <section v-if="trial" class="gap">
          <p>Practice only. Choose how to see the steps. List adds a timer in your routine. Change the view later in Settings.</p>
          <div class="seg full"><button :aria-pressed="!single" @click="single=false">List</button><button :aria-pressed="single" @click="single=true">One at a time</button></div>
          <div style="display:flex;justify-content:space-around" aria-hidden="true"><span class="ic" v-for="(task,i) in trial.tasks" :key="task.name" :style="{opacity:i < progress ? .35 : 1}" v-html="icon(task.icon)"></span></div>
          <div ref="demo" class="gap" aria-live="polite">
            <template v-for="(task,i) in trial.tasks" :key="task.name"><button class="choice" v-if="!single || progress===i" :disabled="i!==progress" @click="complete">
              <span class="ic" v-html="icon(task.icon)"></span>{{i<progress?'✓ ':''}}{{task.name}}{{i===progress?' · Done':''}}
            </button></template>
            <b v-if="progress===3">All three done!</b>
          </div>
          <button class="txt" :disabled="!progress" @click="progress--">Undo</button>
          <template v-if="progress"><p>This replaces your starter {{trial.part}} steps. Practice ticks won’t carry over.</p>
            <button class="go" @click="adopt">Use this routine</button><button class="txt" @click="step=1">Make my own</button></template>
        </section>
      </template></template>
    <template v-else-if="step===1"><h1>Who’s it for?</h1><div class="people"><button v-for="p in PEOPLE" :key="p.id" :aria-pressed="D.persona[D.aud]===p.id" class="choice" @click="choose(p)"><span class="ic" v-html="icon(p.icon)"></span><span><b>{{p.name}}</b>{{p.who}}</span></button></div><label for="w-name">First name<input id="w-name" v-model="D.name" maxlength="20" autocomplete="off" placeholder="Optional"></label><button class="go xl" @click="step=2">Next</button></template>
    <template v-else-if="step===2"><h1>Pick a routine for each</h1><p>These are starting points. You can change every step later.</p><div class="seg full" role="group" aria-label="Part of the day"><button v-for="(n,p) in PARTS" :key="p" :aria-pressed="part===p" @click="part=p">{{n}}</button></div>
      <preset-cards :person="D.persona[D.aud]" :part="part" :chosen="picks[part]" @pick="r=>{picks[part]=r.name;moveOn()}"></preset-cards><button class="choice" :aria-pressed="!picks[part]" @click="picks[part]='';moveOn()">{{first?'Use the starter list':'Keep what I have'}}</button>
      <button class="go xl foot" @click="part==='evening'?apply():moveOn()">{{part==='evening'?'Next':'Next: '+PARTS[part==='morning'?'day':'evening'].toLowerCase()}}</button></template>
    <template v-else-if="step===3"><h1>What goes wrong most?</h1><p>This picks how steps are shown.</p><few :items="VIEWS" :n="4" v-slot="{items}"><div class="gap"><button v-for="v in items" :key="v.id" class="choice left" :aria-pressed="D.view[D.aud]===v.id" @click="setView(v.id)"><b>{{v[D.aud].trouble}}</b><span>{{v[D.aud].how}}</span></button></div></few><button class="go xl" @click="step=4">Next</button></template>
    <template v-else-if="step===4"><h1>When does it have to be done?</h1><label for="w-out">Out the door by<input id="w-out" type="time" :value="hhmm(plan.times.morning.end)" @change="e=>by('morning',e)"></label><label for="w-bed">In bed by<input id="w-bed" type="time" :value="hhmm(plan.times.evening.end)" @change="e=>by('evening',e)"></label><p v-if="problem" role="alert"><b>{{problem}}</b></p><button class="go xl" @click="step=5">Next</button></template>
    <template v-else-if="step===5"><h1>Pick a look</h1><p>Tap one and this page changes. You can compare them properly later.</p><ul class="looks small"><li v-for="s in STYLES" :key="s.id"><button :aria-pressed="D.style[D.aud]===s.id" :style="{background:s.sample.bg,color:s.sample.ink,fontFamily:s.sample.font+',sans-serif'}" @click="setStyle(s.id)"><b>{{s.name}}</b><i :style="{background:s.sample.accent}"></i><em v-if="D.style[D.aud]===s.id">Picked</em></button></li></ul><button class="go xl foot" @click="step=6">Next</button></template>
    <template v-else><h1>You’re set{{D.name?', '+D.name:''}}</h1><ol class="steps"><li><span class="ic" v-html="icon('sun')"></span><div><h2>Today</h2><p>Open this first. It shows what to do next<template v-if="open[0]">: {{label(open[0]).toLowerCase()}}</template>.</p></div></li><li><span class="ic" v-html="icon('pencil')"></span><div><h2>Plan</h2><p>Your steps are in there. Change them by typing, like “Piano at 4 for 20 min.”</p></div></li><li><span class="ic" v-html="icon('star')"></span><div><h2>Done</h2><p>What you finished, and the treats your stars can buy.</p></div></li><li><span class="ic" v-html="icon('shirt')"></span><div><h2>Style</h2><p>Seven versions of this app. Try them until one feels right.</p></div></li></ol><button class="go xl" @click="finish">Go to today</button></template>
  </div></transition>
</section>`,
  setup() {
    const samples = [
      { id: 'elementary', title: 'a school morning', part: 'morning', tasks: [
        {name:'Brush teeth', icon:'brush', min:3}, {name:'Get dressed', icon:'shirt', min:6}, {name:'Pack school bag', icon:'bag', min:5}] },
      { id: 'busy', title: 'an adult evening', part: 'evening', tasks: [
        {name:'Pack tomorrow’s bag', icon:'bag', min:5}, {name:'Lay out clothes', icon:'shirt', min:3}, {name:'Brush teeth', icon:'brush', min:3}] }
    ];
    const trial = Vue.shallowRef(null), progress = ref(0), single = ref(false), demo = ref(null);
    async function complete() {
      progress.value++;
      await Vue.nextTick();
      const next = demo.value?.querySelector('button:enabled, b');
      next?.focus({preventScroll:true});
      animate(next, [{opacity:.4, transform:'translateY(5px)'}, {opacity:1, transform:'none'}], 180);
    }
    function adopt() {
      const { id, part, tasks } = trial.value, who = person(id);
      setAudience(who.aud); D.persona[D.aud] = id;
      const end = minutesOf(who.ends[part === 'morning' ? 0 : 2]);
      saveRoutine(part, {goal:plan.value.goals[part], start:end-tasks.reduce((n,t)=>n+t.min,0), end, list:tasks.map(t=>({...guess(t.name),...t}))});
      setView(single.value?'one':'clock'); D.seen = true; setPart(part,true); S.tab = 'today';
    }
    const step = ref(0), problem = ref(''), part = ref('morning'), first = !D.seen, picks = Vue.reactive({ morning: '', day: '', evening: '' });
    // What was there before setup began, so going back and choosing again never builds on a half-finished answer.
    const original = JSON.stringify(D.plans);
    const suggest = () => { for (const p of Object.keys(PARTS)) picks[p] = first && D.persona[D.aud] !== 'elementary' ? presetsFor(D.persona[D.aud], p)[p === 'morning' ? 1 : 0].name : ''; };
    suggest();
    const top = () => Vue.nextTick(() => document.querySelector('main')?.scrollTo(0, 0));
    Vue.watch(step, top);
    return { samples, trial, progress, single, complete, adopt, demo, step, problem, part, picks, first, PEOPLE,
      choose(p) { setAudience(p.aud); D.persona[p.aud] = p.id; part.value = 'morning'; suggest(); },
      moveOn() { const o = Object.keys(PARTS), n = o[o.indexOf(part.value) + 1]; if (n) { part.value = n; top(); } },
      apply() {
        const who = person(D.persona[D.aud]); D.plans[D.aud] = JSON.parse(original)[D.aud];
        Object.keys(PARTS).forEach((p, i) => {
          const r = presetsFor(who.id, p).find(x => x.name === picks[p]); if (!r) return;
          const old = plan.value.tasks.filter(t => t.part === p), end = first ? minutesOf(who.ends[i]) : plan.value.times[p].end;
          const list = r.steps.map(s => { const o = old.find(t => t.name.toLowerCase() === s.name.toLowerCase()); return o ? { ...o, min: s.min } : s; });
          saveRoutine(p, { goal: plan.value.goals[p], end, start: p === 'day' ? Math.min(plan.value.times.day.start, end - r.min) : end - r.min, list });
        });
        step.value = 3;
      }, VIEWS, STYLES, hhmm,
      // Moves the whole window, so its length stays the same.
      by(p, e) { const [h, m] = e.target.value.split(':').map(Number), w = plan.value.times[p], v = h * 60 + m, len = w.end - w.start; problem.value = '';
        if (!Number.isFinite(v) || v - len < 0) { e.target.value = hhmm(w.end); problem.value = 'That’s too early for the steps in it. Pick a later time, before midnight.'; return; } w.end = v; w.start = v - len; },
      finish() { D.seen = true; setPart(partNow(), true); S.tab = 'today'; } };
  },
};
