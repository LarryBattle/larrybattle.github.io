import { computed } from '../../../shared/vue.js';
import { data, store, today, begin, go } from '../state.js';
import { byId, SKILLS, GRADES } from '../logic/skills.js';
import { status, LEVELS, practice, newSeed } from '../logic/sets.js';
import { weak } from '../../../shared/srs.js';
import { addDays, fmt } from '../../../shared/dates.js';
import { DataBox } from '../../../shared/ui.js';
export default {
  components: { DataBox },
  setup() {
    const since = computed(() => addDays(today.value, -27)), recent = computed(() => data.log.filter(l => l.d >= since.value)), sum = (l, k) => l.reduce((n, x) => n + x[k], 0);
    const seen = computed(() => SKILLS.filter(s => data.progress[s.id]?.seen)), shaky = computed(() => weak(data.progress, seen.value.map(s => s.id), 5));
    const facts = computed(() => { const c = { strong: 0, learning: 0, weak: 0, new: 0 }; for (let a = 2; a <= 10; a++) for (let b = a; b <= 10; b++) c[status(data.progress, `mul:${a}x${b}`)]++; return c; });
    const missed = computed(() => Object.keys(data.progress).filter(id => id.startsWith('mul:') && data.progress[id].missed && status(data.progress, id) !== 'strong').sort((a, b) => data.progress[b].missed - data.progress[a].missed).slice(0, 8).map(id => id.slice(4).replace('x', ' × ')));
    return {
      data, store, byId, GRADES, LEVELS, fmt, recent, shaky, facts, missed, seen, go, days: computed(() => new Set(recent.value.map(l => l.d)).size), count: computed(() => sum(recent.value, 'n')), right: computed(() => sum(recent.value, 'right')), checks: computed(() => data.checks.slice(-4).reverse()), status: id => status(data.progress, id), rate: id => `${data.progress[id].right} of ${data.progress[id].seen}`,
      drill: id => begin({ title: byId[id].name, refs: practice(id, 10, data.progress, today.value) }), sheet(ids) { Object.assign(data.maker, { skills: [...ids], tables: [], n: 20, seed: newSeed() }); go('make'); }, print: () => window.print(),
    };
  },
  template: `<section class="view parent"><h2 data-head tabindex="-1">For grown-ups</h2>
<template v-if="recent.length"><p class="lead">In the last four weeks: practiced on <b>{{days}} {{days===1?'day':'days'}}</b>, answered <b>{{count}} questions</b>, and got <b>{{right}}</b> right.</p>
<div class="two"><div><h3>Needs work</h3><p v-if="!shaky.length">Nothing stands out right now.</p><table v-else class="skills-table"><thead><tr><th>Skill</th><th>Right</th><th><span class="lb-sr">Practice</span></th></tr></thead><tbody><tr v-for="id in shaky" :key="id"><th scope="row">{{byId[id].name}} <small>grade {{byId[id].grade}}</small></th><td>{{rate(id)}}</td><td class="lb-noprint"><button type="button" class="btn" @click="drill(id)">Practice<span class="lb-sr"> {{byId[id].name}}</span></button></td></tr></tbody></table><button v-if="shaky.length" type="button" class="btn lb-noprint" @click="sheet(shaky)">Make a worksheet from these</button></div>
<div><h3>Times tables to 10</h3><p>{{facts.strong}} solid, {{facts.learning}} getting there, {{facts.weak}} shaky, {{facts.new}} not tried, out of 45.</p><p v-if="missed.length">Most missed: {{missed.join(', ')}}.</p><a class="lb-noprint" href="#tables">See the map</a><h3>Check-ups</h3><p v-if="!checks.length">None yet. <a href="#checkup">Take one</a></p><ul v-else><li v-for="(c,i) in checks" :key="i">{{fmt(c.d)}}: grade {{c.grade}}, {{c.res.filter(r=>r[1]).length}} of {{c.res.length}}</li></ul></div></div>
<h3>Recent practice</h3><ul class="recent"><li v-for="(l,i) in recent.slice(-6).reverse()" :key="i">{{fmt(l.d)}}: {{l.title}}, {{l.right}} of {{l.n}}</li></ul><button type="button" class="btn lb-noprint" @click="print">Print this summary</button></template>
<p v-else class="lead">Nothing practiced yet on this device. After the first set, this page shows weak areas, times tables and check-up results.</p>
<div class="lb-noprint"><h3>Settings</h3><voice-picker/><div class="bar"><label class="pick">Daily mix <select v-model.number="data.settings.n"><option v-for="n in [5,10,15,20]" :key="n" :value="n">{{n}} questions</option></select></label><label class="pick">Timer <select v-model.number="data.settings.limit"><option :value="0">Off</option><option v-for="n in [1,2,3,5,10]" :key="n" :value="n">{{n}} minute{{n>1?'s':''}}</option></select></label><label class="pick">Grade <select v-model.number="data.grade"><option v-if="!data.grade" :value="0">Not chosen</option><option v-for="g in GRADES" :key="g" :value="g">{{g}}</option></select></label></div><p class="lb-small">The timer only tells you when time is up. It never ends a set or marks anything wrong.</p>
<h3>Make something</h3><div class="acts"><a class="btn main" href="#make">Make, send or print a set</a></div>
<h3>How practice is chosen</h3><p>A right answer moves a skill or fact further into the future: 1 day, then 3, 7, 16 and 35 days. A miss brings it back the next day, and the same question returns too. Missing a day of practice changes nothing else.</p>
<h3>Saved data</h3><data-box :store="store"/></div></section>`,
};
