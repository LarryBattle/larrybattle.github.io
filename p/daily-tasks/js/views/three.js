// Just three: shrink the day first, then do it. The choice lasts for this part of today.
import { D, S, open, today, tasks, isOpen, skip } from '../store.js';
const { ref, computed, watch } = Vue;
export default {
  id: 'three', icon: 'bag',
  kids: { name: 'Pick 3', trouble: 'I’m too tired today!', how: 'Choose three jobs. Do just those.' },
  adult: { name: 'Bad-day mode', trouble: 'Today is going badly.', how: 'Choose the three that matter. Let the rest go.' },
  css: `
.slots{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.slot{aspect-ratio:.82;border:3px dashed var(--ink);border-radius:var(--r);display:grid;place-items:center;align-content:center;gap:6px;padding:6px;font-size:15px;line-height:1.15;text-align:center;overflow:hidden}
.slot:disabled{opacity:1;font-size:26px;color:var(--mute)}.adult .slot:disabled{font-size:18px}.slot.full{border-style:solid;background:var(--soft)}.slot.did{background:var(--accent);color:var(--on)}.slot .ic{width:62%;aspect-ratio:1}
.adult .slots{grid-template-columns:1fr}.adult .slot{aspect-ratio:auto;min-height:68px;font-size:20px;font-weight:700;place-items:center start;padding:10px 16px;text-align:left}`,
  template: `
<section class="pad gap"><h1>{{!locked?(kids?'Pick 3 jobs':'What are the three?'):doneNow===mine.length?(kids?'You did all 3!':'That’s enough for today.'):(kids?'Now do your 3':'Just these')}}</h1>
  <div class="slots"><button v-for="i in 3" :key="i" class="slot" :class="{full:mine[i-1],did:locked&&mine[i-1]&&!isOpen(mine[i-1])}" :disabled="!mine[i-1]" @click="locked?toggle(mine[i-1]):flip(mine[i-1])"><template v-if="mine[i-1]"><span v-if="kids" class="ic" v-html="icon(mine[i-1].icon)"></span>{{kids?label(mine[i-1]):mine[i-1].name}}</template><template v-else>{{kids?'?':'Pick one below'}}</template></button></div>
  <template v-if="!locked"><button class="go xl" :disabled="!mine.length" @click="lock">{{mine.length===3||!mine.length?'These are my three':'Go with '+mine.length}}</button>
    <few v-if="kids" :items="rest" :n="6" v-slot="{items}"><div class="tiles"><button v-for="t in items" :key="t.id" class="tile" :disabled="mine.length>2" @click="flip(t)"><span class="ic" v-html="icon(t.icon)"></span>{{label(t)}}</button></div></few>
    <div v-else class="chips"><button v-for="t in rest" :key="t.id" :disabled="mine.length>2" @click="flip(t)">{{t.name}}</button></div></template>
  <template v-else><p v-if="doneNow<mine.length">Tap each one when it’s done.</p>
    <p v-if="must.length" class="note"><b>Still needed: {{must.map(label).join(', ')}}</b><button v-for="t in must" @click="done(t)">{{label(t)}} done</button></p>
    <button v-if="doneNow===mine.length&&restSoft.length" class="go xl" @click="skip(restSoft)">Let the other {{restSoft.length}} go today</button><button @click="again">{{doneNow===mine.length?'Pick 3 more':'Choose again'}}</button></template>
</section>`,
  setup() {
    const slot = () => today.value + D.aud + S.part;
    const pick = Vue.computed(() => D.three?.key === slot() ? D.three : { ids: [], locked: false });
    const save = (ids, locked) => { D.three = { key: slot(), ids, locked }; };
    const mine = computed(() => pick.value.ids.map(id => tasks.value.find(t => t.id === id)).filter(Boolean));
    const rest = computed(() => open.value.filter(t => !pick.value.ids.includes(t.id)));
    return { mine, rest, locked: computed(() => pick.value.locked && mine.value.length > 0), doneNow: computed(() => mine.value.filter(t => !isOpen(t)).length),
      must: computed(() => rest.value.filter(t => t.must)), restSoft: computed(() => rest.value.filter(t => !t.must)),
      flip(t) { const ids = mine.value.map(x => x.id); save(ids.includes(t.id) ? ids.filter(x => x !== t.id) : [...ids, t.id].slice(0, 3), false); },
      lock: () => save(mine.value.map(t => t.id), true), again: () => save([], false) };
  },
};
