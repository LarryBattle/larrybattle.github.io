// Final check: no list to follow. Looks for what got missed.
import { S, open, doneAll, say } from '../store.js';
const { computed, watch } = Vue;
export default {
  id: 'check', icon: 'paper',
  kids: { name: 'Mirror check', trouble: 'I think I’m done… am I?', how: 'Look at yourself, then answer the question.' },
  adult: { name: 'Only what I missed', trouble: 'I stopped reading the list.', how: 'Do it all from habit. Tap only what didn’t happen.' },
  css: `
.glass{background:var(--bath);border:9px solid var(--hi);border-radius:46% 46% 26px 26px/34% 34% 26px 26px;overflow:hidden;width:min(58vw,230px);margin:auto;padding-top:14px}
.glass svg{height:min(31vh,260px);width:100%}
.words{display:flex;flex-wrap:wrap;gap:8px}.words button{background:var(--soft);border-color:transparent;font-weight:500}
.words button[aria-pressed=true]{background:var(--ink);color:var(--bg);font-weight:700;text-decoration:line-through}`,
  template: `
<section v-if="kids" class="pad gap"><div class="glass" v-html="kidFig(look)"></div>
  <template v-if="q"><h1 aria-live="polite" class="mid-text">{{q.check||'Did you do this? '+q.name}}</h1><div class="two2"><button class="go" @click="done(q)">Yes!</button><button @click="S.no[q.id]=1">Not yet</button></div><p class="mid-text">{{ask.length>1?ask.length-1+' more to check':'Last one'}}</p></template>
  <template v-else><h1 class="mid-text">{{open.length===1?'Just one thing to fix':'Go fix these '+open.length}}</h1><div class="tiles"><button v-for="t in open" :key="t.id" class="tile" @click="done(t)"><span class="ic" v-html="icon(t.icon)"></span>{{label(t)}}</button></div></template>
</section>
<section v-else class="pad gap">
  <template v-if="!S.closed[S.part]"><h1>What did you miss?</h1>
    <div v-for="t in open.filter(t=>t.must)" :key="t.id" class="note"><b>{{t.name}}: did you, today?</b><button @click="done(t)">Yes</button></div>
    <div class="words"><button v-for="t in soft" :key="t.id" :aria-pressed="!!S.no[t.id]" @click="S.no[t.id]=!S.no[t.id]">{{t.name}}</button></div>
    <button class="go" @click="close">{{missed.length?'Close out, '+missed.length+' missed':'Nothing missed, close out'}}</button></template>
  <template v-else><h1>{{open.length}} still open</h1><ul class="list"><li v-for="t in open" :key="t.id"><span style="grid-column:1/3">{{t.name}}</span><button @click="done(t)">Done</button></li></ul><button @click="S.closed[S.part]=false">Back to the check</button></template>
</section>`,
  setup() {
    const ask = computed(() => open.value.filter(t => !S.no[t.id])), q = computed(() => ask.value[0]);
    watch(q, t => t && say(t.check || t.name));
    const soft = computed(() => open.value.filter(t => !t.must)), missed = computed(() => soft.value.filter(t => S.no[t.id]));
    return { ask, q, soft, missed,
      close() { doneAll(soft.value.filter(t => !S.no[t.id])); S.closed[S.part] = true; } };
  },
};
