// What we did (by day, with times) and Treats (what stars can buy).
import { D, S, PARTS, plan, today, stars, treats, toast, updateTask, label, tasksFor } from '../store.js';
import { dateKey, clockText } from '../parse.js';
const { ref, computed } = Vue;
export default {
  template: `
<div class="pad gap">
  <div class="top"><div class="seg" role="group" aria-label="Show"><button :aria-pressed="S.doneTab!=='treats'" @click="S.doneTab='did'">What we did</button><button :aria-pressed="S.doneTab==='treats'" @click="S.doneTab='treats'">Treats</button></div><star-count></star-count></div>
  <template v-if="S.doneTab!=='treats'">
    <div class="week"><button v-for="d in week" :key="d.key" :aria-pressed="day===d.key" :aria-label="d.long+', '+d.n+' done'" @click="day=d.key"><span class="col"><i :style="{height:d.n/most*100+'%'}"></i></span><b class="num">{{d.n}}</b>{{d.short}}</button></div>
    <div class="row between"><button class="txt" @click="shift(-7)">Earlier</button><button v-if="back" class="txt" @click="shift(7)">Later</button></div>
    <h1>{{title}}</h1>
    <p v-if="!did.length" class="mute">{{day===today?'Nothing ticked yet. The first step you finish shows up here with its time.':'Nothing was ticked this day.'}}</p>
    <ol class="did-list"><li v-for="x in did" :key="x.id"><b class="num">{{fmt(x.at)}}</b><span class="ic" v-html="icon(x.icon)"></span><span>{{x.name}}</span></li></ol>
    <p v-if="skips.length" class="mute">Skipped: {{skips.join(', ')}}</p>
    <div v-if="slip" class="note"><b>“{{label(slip.t)}}” was missed {{slip.n}} of the last {{slip.of}} days.</b><button v-if="slip.t.part!=='evening'" @click="toEvening(slip.t)">Move it to evening</button><button v-else @click="S.tab='plan'">Change the plan</button></div>
  </template>
  <template v-else>
    <h1>{{stars}} {{stars===1?'star':'stars'}}</h1><p class="mute">Every finished step earns one. Trade them for a treat.</p>
    <ul class="treats"><li v-for="t in treats" :key="t.id"><template v-if="edit===t.id"><input :id="'tn-'+t.id" v-model="t.name" aria-label="Treat" maxlength="40"><input :id="'tc-'+t.id" type="number" min="1" max="999" :value="t.cost" @change="e=>{t.cost=Math.min(999,Math.max(1,Math.round(+e.target.value)||1));e.target.value=t.cost}" aria-label="Stars it costs"><button class="go" @click="t.name=t.name.trim()||'A treat';edit=''">Save</button><button class="txt" @click="drop(t)">Remove</button></template>
      <template v-else><button class="txt name" @click="edit=t.id" :aria-label="'Change '+t.name">{{t.name}}</button><span class="track"><i :style="{width:Math.min(100,stars/t.cost*100)+'%'}"></i></span><button :class="{go:stars>=t.cost}" :disabled="stars<t.cost" @click="buy(t)">{{sure===t.id?'Yes, spend '+t.cost:stars>=t.cost?'Get it for '+t.cost:(t.cost-stars)+' to go'}}</button></template></li></ul>
    <button @click="add">Add a treat</button>
    <template v-if="bought.length"><h2>Treats you’ve had</h2><p v-for="b in bought">{{b.name}}, {{b.when}}</p></template>
  </template>
</div>`,
  setup() {
    const day = ref(today.value), back = ref(0), edit = ref(''), sure = ref(''); let timer;
    const logs = computed(() => D.log[D.aud]);
    const key = i => { const d = new Date(S.now); d.setHours(12); d.setDate(d.getDate() - i); return d; };
    const week = computed(() => Array.from({ length: 7 }, (_, i) => { const d = key(back.value + 6 - i), k = dateKey(d); return { key: k, n: Object.keys(logs.value[k]?.d ?? {}).length, short: d.toLocaleDateString(undefined, { weekday: 'short' }), long: d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }) }; }));
    const find = id => plan.value.tasks.find(t => t.id === id), name = (l, id) => l.n?.[id] ?? find(id)?.name ?? 'A step since removed';
    const rewards = computed(() => D.rewards[D.aud]);
    return {
      day, back, edit, sure, week, most: computed(() => Math.max(5, ...week.value.map(d => d.n))),
      shift(n) { back.value = Math.max(0, back.value - n); day.value = dateKey(key(back.value)); },
      title: computed(() => day.value === today.value ? 'Today' : new Date(day.value + 'T12:00').toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })),
      did: computed(() => { const l = logs.value[day.value]; return l ? Object.entries(l.d).map(([id, at]) => ({ id, at, name: name(l, id), icon: find(id)?.icon ?? 'star' })).sort((a, b) => a.at - b.at) : []; }),
      skips: computed(() => { const l = logs.value[day.value]; return l ? Object.keys(l.s).map(id => name(l, id)) : []; }),
      // The step missed most over the last 14 logged days, once there is enough to go on.
      slip: computed(() => {
        const rows = [];
        for (const p of Object.keys(PARTS)) { const l = plan.value.tasks.filter(t => t.part === p && !t.days && !t.on), days = Object.entries(logs.value).filter(([d, x]) => d < today.value && l.some(t => x.d[t.id] != null)).sort((a, b) => a[0] < b[0] ? 1 : -1).slice(0, 14);
          if (days.length > 2) l.filter(t => !t.must && !t.last && !t.id.startsWith('c-')).forEach(t => rows.push({ t, of: days.length, n: days.filter(([, x]) => x.d[t.id] == null).length })); }
        const top = rows.sort((a, b) => b.n / b.of - a.n / a.of)[0]; return top && top.n > 1 && top.n / top.of >= .5 ? top : null;
      }),
      toEvening(t) { toast(label(t) + ' moved to evening', updateTask(t.id, { part: 'evening' })); },
      buy(t) { if (sure.value !== t.id) { sure.value = t.id; clearTimeout(timer); timer = setTimeout(() => { sure.value = ''; }, 4000); return; } sure.value = ''; const b = { name: t.name, cost: t.cost, at: Date.now() }; rewards.value.spent.push(b); toast('Enjoy: ' + t.name, () => { rewards.value.spent = rewards.value.spent.filter(x => x.at !== b.at); }); },
      add() { const id = 't-' + Date.now(); rewards.value.treats.push({ id, name: '', cost: 20 }); edit.value = id; Vue.nextTick(() => document.getElementById('tn-' + id)?.focus()); },
      drop(t) { const l = rewards.value.treats, i = l.findIndex(x => x.id === t.id), [o] = l.splice(i, 1); edit.value = ''; toast('Treat removed', () => l.splice(i, 0, o)); },
      bought: computed(() => [...rewards.value.spent].reverse().slice(0, 8).map(b => ({ name: b.name, when: new Date(b.at).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }) }))),
    };
  },
};
