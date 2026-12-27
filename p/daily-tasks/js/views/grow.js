// Keep it going: today matters because of the days before it.
import { D, S, tasksFor, isOpen, today, logFor } from '../store.js';
import { dateKey } from '../parse.js';
const { computed } = Vue;
const NEED = 3; // steps that make a day count
const PETALS = ['#f0533f', '#ffc21a', '#9b6be0', '#3f8cf0', '#ff8fa6'];
export default {
  id: 'grow', icon: 'sun', always: true,
  kids: { name: 'Grow a garden', trouble: 'It’s boring every day!', how: 'Every job grows today’s flower. Each good day plants one.' },
  adult: { name: 'Don’t break the chain', trouble: 'I start well, then stop.', how: `Any ${NEED} steps keep the chain. A bad day still counts.` },
  css: `
.garden path{transition:d .6s}
.garden{height:min(38vh,300px);width:100%}
.chain{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}
.chain div{aspect-ratio:1;border-radius:6px;background:var(--soft);display:grid;place-items:center;font-weight:700}
.chain .on{background:var(--accent);color:var(--on)}.chain .now{outline:3px solid var(--ink);outline-offset:-3px}.chain .fut{opacity:.35}.chain span{text-align:center;font-size:14px}
`,
  template: `
<section v-if="kids"><svg class="garden" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" role="img" :aria-label="'Garden with '+past+' flowers and today’s flower'">
    <rect width="400" height="300" :fill="S.part==='evening'?'#262d78':'#8fd3ff'"/><path d="M0 190Q110 150 220 185T400 175V300H0Z" fill="#a5d977"/><path d="M0 232Q200 205 400 232V300H0Z" fill="#8a5a34"/>
    <g v-for="i in Math.min(past,12)" :transform="'translate('+spot(i)+') scale(.42)'"><path d="M0 0V-70" stroke="#3f8f45" stroke-width="9"/><g :fill="PETALS[i%5]"><circle v-for="a in 5" :cx="24*Math.sin(a*1.257)" :cy="-90-24*Math.cos(a*1.257)" r="19"/></g><circle cy="-90" r="15" fill="#fff3c4"/></g>
    <g transform="translate(200 256)"><path :d="'M0 0V'+(-42-128*grown)" stroke="#2f7d38" stroke-width="10" stroke-linecap="round"/><path v-if="grown>.2" d="M0 -34Q-40 -74 -52 -36Q-26 -20 0 -34Z" fill="#5dbb63"/><path v-if="grown>.45" d="M0 -62Q42 -100 54 -62Q26 -44 0 -62Z" fill="#5dbb63"/>
      <g v-if="grown>.65" :transform="'translate(0 '+(-42-128*grown)+') scale('+(grown*1.1-.3)+')'"><g fill="#f0533f"><circle v-for="a in 8" :cx="38*Math.sin(a*.785)" :cy="-38*Math.cos(a*.785)" r="21"/></g><circle r="26" fill="#ffc21a"/></g></g></svg>
  <div class="pad gap"><h1>{{grown===1?'It bloomed!':past?past+(past===1?' flower':' flowers')+' so far':'Grow your first flower'}}</h1>
    <few :items="open" v-slot="{items}"><div class="tiles"><button v-for="t in items" :key="t.id" class="tile" :class="{did:!isOpen(t)}" :aria-pressed="!isOpen(t)" @click="toggle(t)"><span class="ic" v-html="icon(t.icon)"></span>{{label(t)}}</button></div></few></div></section>
<section v-else class="pad gap"><h1>{{streak?streak+(streak===1?' day':' days')+' in a row':'Start a chain today'}}</h1>
  <p>{{count>=NEED?'Today counts. Anything else is extra.':NEED-count+' more '+(NEED-count===1?'step':'steps')+' and today counts.'}}</p>
  <div class="chain"><span v-for="d in 'SMTWTFS'">{{d}}</span><div v-for="c in cells" :class="{on:c.n>=NEED,now:c.now,fut:c.future}" :aria-label="c.key+', '+c.n+' steps'">{{c.date}}</div></div>
  <few :items="open" v-slot="{items}"><div class="chips"><button v-for="t in items" :key="t.id" :aria-pressed="!isOpen(t)" @click="toggle(t)"><span class="ic" v-html="icon(t.icon)"></span>{{t.name}}</button></div></few></section>`,
  setup() {
    const n = key => Object.keys(D.log[D.aud][key]?.d ?? {}).length;
    const back = (from, i) => { const d = new Date(from); d.setHours(12); d.setDate(d.getDate() - i); return d; };
    const all = computed(() => ['morning', 'day', 'evening'].flatMap(p => tasksFor(D.aud, p)));
    return {
      NEED, PETALS, count: computed(() => n(today.value)),
      past: computed(() => Object.keys(D.log[D.aud]).filter(k => k < today.value && n(k) >= NEED).length),
      grown: computed(() => all.value.length ? all.value.filter(t => !isOpen(t)).length / all.value.length : 0),
      spot: i => { const x = [40, 350, 90, 300, 130, 262, 20, 380, 66, 326, 112, 284][i - 1]; return x + ' ' + (i > 6 ? 282 : 258); },
      streak: computed(() => { let s = n(today.value) >= NEED ? 1 : 0; for (let i = 1; n(dateKey(back(S.now, i))) >= NEED; i++) s++; return s; }),
      cells: computed(() => { const first = new Date(S.now).getDay() + 21; return Array.from({ length: 28 }, (_, i) => { const d = back(S.now, first - i), key = dateKey(d); return { key, date: d.getDate(), n: n(key), now: key === today.value, future: key > today.value }; }); }),
    };
  },
};
