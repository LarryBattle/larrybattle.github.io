// First, then: keeps the reward in sight. The reward itself is edited in place.
import { S, open, plan, work, clock, tasks, isOpen } from '../store.js';
const { computed, ref } = Vue;
export default {
  id: 'earn', icon: 'apple',
  kids: { name: 'First, then', trouble: 'But I want to play now!', how: 'Do the First. Get the Then.' },
  adult: { name: 'When am I free?', trouble: 'The work never seems to end.', how: 'Every step you finish or drop gets you there sooner.' },
  css: `
.ft{min-height:100%;display:grid;grid-template-rows:auto auto 1fr}
.ft>div{padding:16px;display:grid;justify-items:center;align-content:center;gap:10px;text-align:center}.ft .ic{width:min(34vw,19vh);aspect-ratio:1}
.ft .first{background:var(--bed)}.ft .jar{background:var(--ink);padding:10px 16px;display:flex;flex-wrap:wrap;justify-content:center;gap:4px}.jar .ic{width:26px!important;height:26px}.jar .off{opacity:.25;filter:grayscale(1)}
.ft .then{background:var(--desk)}
.free{background:var(--hi);color:var(--hi-ink);padding:24px 16px;display:grid;gap:8px}.free h1{font-size:clamp(44px,15vw,72px)}.free button{border-color:currentColor;justify-self:start}`,
  template: `
<section v-if="kids" class="ft"><div class="first"><h2>First</h2><span class="ic" v-html="icon(t.icon)"></span><h1>{{t.name}}</h1><button class="go xl" @click="done(t)">I did it!</button></div>
  <div class="jar" role="img" :aria-label="(tasks.length-open.length)+' of '+tasks.length+' stars'"><span v-for="x in tasks" class="ic" :class="{off:isOpen(x)}" v-html="icon('star')"></span></div>
  <div class="then"><h2>{{open.length===1?'Then':'Then '+(open.length-1)+' more, then'}}</h2><form v-if="edit" class="row mid" @submit.prevent="edit=false"><input id="reward" v-model="plan.reward" maxlength="40" aria-label="Reward"><button class="go">Save</button></form><template v-else><h1>{{plan.reward||'Pick a treat'}}</h1><button class="txt" @click="edit=true">Change the treat</button></template></div></section>
<section v-else><div class="free"><p>If you keep going, you’re free at</p><h1 class="num">{{fmt(clock+work)}}</h1>
    <form v-if="edit" class="row" @submit.prevent="edit=false"><input id="reward" v-model="plan.reward" maxlength="40" aria-label="What it’s for"><button class="go">Save</button></form><template v-else><p>For {{plan.reward||'whatever you like'}}</p><button @click="edit=true">Change what it’s for</button></template></div>
  <div class="pad"><few :items="open" v-slot="{items}"><ul class="list"><li v-for="t in items" :key="t.id"><b class="num">{{t.min}} min</b><span>{{t.name}}</span><button v-if="!t.must&&!t.last" class="txt" @click="skip(t)">Drop</button><button @click="done(t)">Done</button></li></ul></few></div></section>`,
  setup: () => ({ t: computed(() => open.value[0]), edit: ref(false) }),
};
