import { ref, computed } from '../../../shared/vue.js';
import { data, today, begin, go } from '../state.js';
import { byId, GRADES } from '../logic/skills.js';
import { buildMix, firstFive, practice, status, LEVELS } from '../logic/sets.js';
import { weak } from '../../../shared/srs.js';
import { KazuFox, SpeedLines } from '../art.js';
import { MText } from '../parts.js';
const SAMPLE = { 1: '7 + 3', 2: '52 − 37', 3: '6 × 8', 4: '156 ÷ 4', 5: '3/4 + 2/3' };
const WHY = { back: ['question from before', 'questions from before'], due: ['fact to refresh', 'facts to refresh'], weak: ['shaky spot', 'shaky spots'], mix: ['from your grade', 'from your grade'] };
export default {
  components: { KazuFox, SpeedLines, MText },
  setup() {
    const mix = computed(() => data.grade ? buildMix({ grade: data.grade, progress: data.progress, misses: data.misses, today: today.value, n: data.settings.n }) : null);
    const plan = computed(() => { const c = {}; for (const w of mix.value.why) c[w] = (c[w] ?? 0) + 1; const out = ['back', 'due', 'weak', 'mix'].filter(w => c[w]).map(w => `${c[w]} ${WHY[w][c[w] > 1 ? 1 : 0]}`); const fresh = mix.value.refs[mix.value.why.indexOf('new')]; if (fresh) out.push(`something new: ${byId[fresh[0]].name}`); return out; });
    const busy = computed(() => data.session && !data.session.logged ? data.session : null), done = computed(() => data.mixDay === today.value), lastMix = computed(() => data.log.findLast(l => l.mode === 'mix' && l.d === today.value));
    const shaky = computed(() => weak(data.progress, Object.keys(data.progress).filter(id => byId[id]), 3));
    return {
      preview: ref(0), data, byId, GRADES, SAMPLE, mix, plan, busy, done, lastMix, shaky, go, status, LEVELS, start: computed(() => byId[data.start]),
      first(g) { data.grade = g; begin({ mode: 'first', title: `Grade ${g} first five`, refs: firstFive(g), grade: g, limit: 0 }); },
      startMix() { begin({ mode: 'mix', title: 'Daily mix', ...mix.value }); },
      drill(id) { begin({ title: byId[id].name, refs: practice(id, 10, data.progress, today.value) }); },
    };
  },
  template: `<section class="view home">
<div v-if="!data.grade" class="hero"><speed-lines/><div class="hero-text"><h2 data-head tabindex="-1">Five questions for my grade</h2><p>Pick a grade to see an example, or <a href="#skills">practice one skill</a>.</p><div v-if="!preview" class="grades"><button v-for="g in GRADES" :key="g" type="button" class="grade" @click="preview=g"><b>{{g}}</b><span class="lb-sr">Grade {{g}}, like </span><m-text :t="SAMPLE[g]"/></button></div><div v-else><p>Grade {{preview}} example · <m-text :t="SAMPLE[preview]"/></p><div class="acts"><button type="button" class="btn main" @click="first(preview)">Start five questions</button><button type="button" class="btn" @click="preview=0">Change grade</button></div></div></div><kazu-fox pose="ready"/></div>
<div v-else class="hero"><speed-lines/><div class="hero-text"><h2 data-head tabindex="-1">{{done?'Today’s mix is done':'Today’s mix'}}</h2>
<p v-if="done">{{lastMix?lastMix.right+' of '+lastMix.n+' right. ':''}}What you missed comes back tomorrow. Anything more today is extra.</p>
<template v-else><p>{{mix.refs.length}} questions, about {{Math.max(2,Math.round(mix.refs.length/2))}} minutes:</p><ul class="plan"><li v-for="p in plan" :key="p">{{p}}</li></ul></template>
<div class="acts"><button v-if="busy" type="button" class="btn main big-btn" @click="go('go')">Carry on: {{busy.title}} ({{busy.at}} of {{busy.refs.length}})</button><button type="button" class="btn" :class="busy||done?'':'main big-btn'" @click="startMix">{{done?'Another mix':busy?'Start today’s mix':'Start'}}</button></div>
<fieldset class="grade-row"><legend>Grade</legend><label v-for="g in GRADES" :key="g"><input type="radio" name="grade" :value="g" v-model="data.grade"><span>{{g}}</span></label></fieldset></div><kazu-fox :pose="done?'cheer':'ready'"/></div>

<p v-if="data.moved" class="note">Your last quiz has its own app now: <a v-if="data.moved==='clock'" href="../clock/#practice">Clocktower Station for time and dates</a><a v-else href="../spell/#sounds">Spellbound for letters, sounds and spelling</a>. <button type="button" class="btn quiet" @click="data.moved=''">Hide this</button></p>
<p v-if="start" class="note">Last time you practiced <b>{{start.name}}</b>. <button type="button" class="btn" @click="drill(start.id);data.start=''">Practice it again</button> <button type="button" class="btn quiet" @click="data.start=''">Hide this</button></p>
<div v-if="shaky.length" class="shaky"><h3>Worth another go</h3><div class="plaques"><button v-for="id in shaky" :key="id" type="button" class="plaque" :data-s="status(data.progress,id)" @click="drill(id)"><b>{{byId[id].name}}</b><span>{{byId[id].tip}}</span><em>{{LEVELS[status(data.progress,id)]}}</em></button></div></div>
<h3>Other ways to train</h3><ul class="doors"><li><a href="#tables"><b>Times tables</b><span>A map of every fact you know</span></a></li><li><a href="#lab"><b>Column lab</b><span>Borrowing, carrying and long division, step by step</span></a></li><li><a href="#shapes"><b>Perry’s shapes</b><span>Walk around a shape with an ant</span></a></li><li><a href="#checkup"><b>Check-up</b><span>Ten questions that show what to practice</span></a></li></ul></section>`,
};
