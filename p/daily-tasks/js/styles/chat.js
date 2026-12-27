// Chat: the app texts you the next step and you answer.
import { useHome } from '../home.js';
import { S, tasks, open, logFor, done, later, label, doneCount } from '../store.js';
import { clockText } from '../parse.js';
const { computed, ref, watch, nextTick, onMounted } = Vue;
const NICE = ['Nice.', 'Good one.', 'Got it.', 'That’s another one.', 'Lovely.'];
export default {
  id: 'chat', name: 'Chat', feel: 'Like texting. It tells you what’s next, you reply.',
  sample: { bg: '#e8ecf4', ink: '#12151c', accent: '#0a5fdc', font: '"Figtree"' },
  css: `
.app.app.app.s-chat{--font:"Figtree",system-ui,sans-serif;--r:20px}
.app.app.app.s-chat:not(.evening){--bg:#e8ecf4;--ink:#12151c;--mute:#525968;--soft:#fff;--line:#c3cad8;--accent:#0a5fdc;--on:#fff;--hi:#d3e2fd;--hi-ink:#12151c;--bed:#ffe08a;--bath:#a8def2;--kit:#ffc2a8;--desk:#cfe8a6;--door:#f6c4da}
.app.app.app.s-chat.evening{--bg:#0f1218;--ink:#eef1f7;--mute:#a4adbd;--soft:#232833;--line:#3b4352;--accent:#6aabff;--on:#07101f;--hi:#22385c;--hi-ink:#fff}
.thread{display:flex;flex-direction:column;gap:7px;padding:12px 16px;min-height:calc(100dvh - 330px);justify-content:flex-end}
.thread p{max-width:82%;padding:10px 15px;border-radius:20px;background:var(--soft);align-self:flex-start;border-bottom-left-radius:5px;animation:pop .25s both}.thread .me{background:var(--accent);color:var(--on);align-self:flex-end;border-radius:20px 20px 5px 20px}
.thread .day{background:none;align-self:center;color:var(--mute);font-size:15px;padding:0}.thread .big{font-size:22px;font-weight:700;line-height:1.2}@keyframes pop{from{opacity:0;transform:translateY(8px) scale(.96)}}
.replies{position:sticky;bottom:0;background:var(--bg);border-top:1px solid var(--line);padding:10px 16px;display:flex;flex-wrap:wrap;gap:8px;z-index:1}.replies .go{flex:1 1 100%;min-height:58px;font-size:20px}.replies button{flex:1 1 auto}`,
  template: `
<div><div class="top pad" style="padding-block:10px 0"><b>{{goalText}}</b><star-count></star-count></div>
  <section class="thread" aria-live="polite"><p class="day">{{dateText}}</p><p>{{greeting}}. {{tasks.length?'The goal is: '+goalText.toLowerCase()+'.':'There’s nothing planned here yet.'}}</p>
    <template v-for="(d,i) in log" :key="d.t.id"><p class="me">{{label(d.t)}}, done {{d.at}}</p></template>
    <p v-if="log.length">{{NICE[log.length%5]}} {{doneCount}} of {{tasks.length}}.</p>
    <p v-if="next" :key="next.id" class="big">{{kids?'Now: ':'Next: '}}{{next.name}}. {{next.min}} min.</p><p v-else>{{status}}</p>
    <p v-for="(m,i) in extra" :key="'x'+i" :class="{me:m.me}">{{m.text}}</p></section>
  <div class="replies"><template v-if="next"><button class="go" @click="done(next)">{{kids?'I did it!':'Done'}}</button><button @click="ask('How do I start?',next.tiny||'Go to where it happens. That’s the first step.')">How do I start?</button><button @click="ask('What’s left?',left)">What’s left?</button><button v-if="open.length>1&&!next.last" @click="later(next)">Later</button></template>
    <button v-else class="go" @click="goOnward">{{onward}}</button></div>
  <section class="pad gap"><home-more></home-more></section></div>`,
  setup() {
    const home = useHome(), extra = ref([]);
    const bottom = () => nextTick(() => document.querySelector('.replies')?.scrollIntoView({ block: 'end' }));
    watch(() => home.next.value?.id, () => { extra.value = []; bottom(); }); onMounted(bottom);
    return { ...home, extra, NICE,
      log: computed(() => { const l = logFor(); return tasks.value.filter(t => l.d[t.id] != null).sort((a, b) => l.d[a.id] - l.d[b.id]).slice(-4).map(t => ({ t, at: clockText(l.d[t.id]) })); }),
      left: computed(() => open.value.map(label).join(', ') + '.'),
      ask(q, a) { extra.value = [...extra.value.slice(-2), { me: true, text: q }, { text: a }]; bottom(); } };
  },
};
