import { computed, ref, watch } from '../../../shared/vue.js';
import { data, today, place, begin } from '../state.js';
import { byId, GRADES } from '../logic/skills.js';
import { CHECKS, REPEAT_DAYS, checkup } from '../logic/sets.js';
import { addDays, fmt } from '../../../shared/dates.js';
const ABOUT = { 1: 'Adding and taking away to 20, and reading numbers', 2: 'Borrowing, place value and counting in groups', 3: 'Tables, sharing, rounding and shapes', 4: 'The skills to have ready before 5th grade', 5: 'The skills to have at the end of 5th grade' };
export default {
  setup() {
    const grade = ref(+place.value.arg || data.grade || 3); watch(place, p => { if (p.view === 'checkup' && p.arg) grade.value = +p.arg; });
    const past = computed(() => data.checks.filter(c => c.grade === grade.value)), last = computed(() => past.value.at(-1)), next = computed(() => last.value && addDays(last.value.d, REPEAT_DAYS));
    return { grade, GRADES, ABOUT, CHECKS, byId, past, last, next, today, fmt, score: c => c.res.filter(r => r[1]).length, got: (c, id) => c.res.find(r => r[0] === id)?.[1], start() { begin({ mode: 'check', title: `Grade ${grade.value} check-up`, grade: grade.value, refs: checkup(grade.value) }); } };
  },
  template: `<section class="view"><h2 data-head tabindex="-1">Check-up</h2><p>Ten questions, one for each skill, with new numbers every time. No timer. Answers are shown at the end, with what to practice next.</p>
<fieldset class="check-grades"><legend>Which grade?</legend><label v-for="g in GRADES" :key="g"><input type="radio" name="check-grade" :value="g" v-model="grade"><span><b>Grade {{g}}</b>{{ABOUT[g]}}</span></label></fieldset>
<div class="acts"><button type="button" class="btn main big-btn" @click="start">Start the grade {{grade}} check-up</button></div>
<template v-if="last"><p>{{next>today?'Best repeated from '+fmt(next,{month:'long',day:'numeric',year:'numeric'})+', four weeks after the last one. You can also take it now.':'It has been four weeks. A good day to see what changed.'}}</p>
<h3>What it showed</h3><div class="scroll" tabindex="0" role="region" aria-label="Past check-ups"><table class="skills-table"><thead><tr><th>Skill</th><th v-for="c in past.slice(-3)" :key="c.d">{{fmt(c.d,{month:'short',day:'numeric'})}}: {{score(c)}} of {{c.res.length}}</th></tr></thead><tbody><tr v-for="id in CHECKS[grade]" :key="id"><th scope="row">{{byId[id].name}}</th><td v-for="(c,i) in past.slice(-3)" :key="i" :class="got(c,id)?'yes':'not'">{{got(c,id)===undefined?'–':got(c,id)?'✓ Got it':'Not yet'}}</td></tr></tbody></table></div></template>
<template v-else><h3>Skills in this check-up</h3><ul class="chips"><li v-for="id in CHECKS[grade]" :key="id">{{byId[id].name}}</li></ul></template></section>`,
};
