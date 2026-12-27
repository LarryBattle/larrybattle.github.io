// Together: nobody does it alone. Kids race a grown-up doing the grown-up's own list. Adults hand steps over.
import { D, open, tasksFor, isOpen, updateTask, S, toast } from '../store.js';
const { computed } = Vue;
export default {
  id: 'team', icon: 'hand',
  kids: { name: 'Race a grown-up', trouble: 'Why do only I have to?', how: 'Put the phone flat between you. First to finish wins.' },
  adult: { name: 'Share the load', trouble: 'It all lands on me.', how: 'Hand over anything that doesn’t have to be you.' },
  css: `
.duel{min-height:100%;display:grid;grid-template-rows:1fr 1fr}
.half{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:14px 16px;text-align:center}
.half.top{transform:rotate(180deg);background:var(--kit)}.half.low{background:var(--bath)}
.half .ic{width:min(20vw,11vh);aspect-ratio:1}.half h1{font-size:clamp(24px,7vw,34px)}.half .go{width:100%}
.dots{display:flex;gap:5px;flex-wrap:wrap;justify-content:center}.dots i{width:16px;height:16px;border-radius:9px;border:3px solid var(--ink)}.dots .on{background:var(--ink)}
.scale{display:flex;min-height:84px;font-weight:800}.scale div{padding:12px 16px;background:var(--accent);color:var(--on);transition:flex .4s;overflow:hidden;min-width:124px;white-space:nowrap}.scale div+div{background:var(--hi);color:var(--hi-ink)}.scale b{font-size:26px;display:block}`,
  template: `
<section v-if="kids" class="duel"><div v-for="s in sides" class="half" :class="s.aud==='adult'?'top':'low'"><div class="dots"><i v-for="t in s.all" :class="{on:!isOpen(t,s.aud)}"></i></div>
  <template v-if="s.next"><span class="ic" v-html="icon(s.next.icon)"></span><h1>{{s.next.name}}</h1><button class="go" @click="done(s.next,s.aud)">{{s.aud==='adult'?'Grown-up did it':(D.name||'Kid')+' did it'}}</button></template><h1 v-else>{{s.all.length?'Finished!':'Nothing to do'}}</h1></div></section>
<section v-else><div class="scale"><div :style="{flex:mins(mine)+8}">You<b class="num">{{mins(mine)}} min</b></div><div :style="{flex:mins(theirs)+8}">{{who}}<b class="num">{{mins(theirs)}} min</b></div></div>
  <div class="pad gap"><label for="partner">Who’s helping?<input id="partner" v-model="D.partner" maxlength="20" placeholder="Their name" autocomplete="off"></label>
    <h2>Yours</h2><p v-if="!mine.length">Nothing left for you. Send {{who}} the list below, or take something back.</p><few :items="mine" v-slot="{items}"><ul class="list"><li v-for="t in items" :key="t.id"><span style="grid-column:1/3">{{t.name}}</span><button class="txt" @click="hand(t,true)">Hand over</button><button @click="done(t)">Done</button></li></ul></few>
    <template v-if="theirs.length"><h2>{{who}}’s</h2><ul class="list"><li v-for="t in theirs" :key="t.id"><span style="grid-column:1/3">{{t.name}}</span><button class="txt" @click="hand(t,false)">Take back</button><button @click="done(t)">Done</button></li></ul><button class="go" @click="send">Copy a message for {{who}}</button></template></div></section>`,
  setup() {
    const mine = computed(() => open.value.filter(t => !t.theirs)), theirs = computed(() => open.value.filter(t => t.theirs)), who = computed(() => D.partner.trim() || 'Partner');
    return { mine, theirs, who, mins: l => l.reduce((n, t) => n + t.min, 0), hand: (t, yes) => updateTask(t.id, { theirs: yes }),
      sides: computed(() => ['adult', 'kids'].map(aud => { const all = tasksFor(aud, S.part), l = all.filter(t => isOpen(t, aud)); return { aud, all, next: l.find(t => !t.last) ?? l[0] }; })),
      async send() { const text = `Could you take these today?\n${theirs.value.map(t => `- ${t.name} (${t.min} min)`).join('\n')}`; try { await navigator.clipboard.writeText(text); toast('Message copied'); } catch { toast('This browser blocked copying'); } } };
  },
};
