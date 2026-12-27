// Room by room: groups steps by place, so nobody walks back and forth.
import { tasks, isOpen, ROOMS } from '../store.js';
const { computed, ref, watch } = Vue;
const FLOOR = { bed: [3, 3, 200, 130], bath: [203, 3, 190, 130], kit: [3, 133, 200, 130], desk: [203, 133, 100, 130], door: [303, 133, 90, 130] };

// Fewest walks: clear every step you can in a room before moving on. `after` and `last` are respected.
export function routeOf(list) {
  const left = [...list], did = new Set(), stops = []; let room = left[0]?.room;
  const ready = t => (!t.last || left.length === 1) && (!t.after || did.has(t.after) || !list.some(x => x.id === t.after));
  while (left.length) {
    const here = []; let i;
    while ((i = left.findIndex(t => t.room === room && ready(t))) >= 0) { const [t] = left.splice(i, 1); did.add(t.id); here.push(t); }
    if (here.length) stops.push({ room, tasks: here });
    if (!left.length) break;
    const next = left.find(ready);
    if (next) room = next.room; else { const t = left.shift(); did.add(t.id); stops.push({ room: t.room, tasks: [t] }); room = t.room; }
  }
  return stops;
}
export default {
  id: 'rooms', icon: 'lamp',
  kids: { name: 'Lights off', trouble: 'I forget where I’m going!', how: 'Finish everything in a room to turn its light off.' },
  adult: { name: 'One trip', trouble: 'I wander from room to room.', how: 'Clear one room, leave it, go to the next.' },
  css: `
.roof{height:52px;background:var(--accent);clip-path:polygon(50% 0,100% 100%,0 100%);margin-inline:-6px}
.floors{display:grid;grid-template-columns:1fr 1fr;gap:6px;background:#0e1236;padding:6px;border-radius:0 0 12px 12px}
.room{border:0;border-radius:4px;min-height:62px;display:flex;justify-content:space-between;align-items:center;padding:8px 12px;transition:background .6s;text-align:left}.room:last-child:nth-child(odd){grid-column:1/-1}
.room[aria-pressed=true]{outline:4px solid var(--hi);outline-offset:-4px}.room.off{background:#26305c!important;color:#dfe4ff}
.stop{border-top:2px solid var(--ink);padding-block:12px}.stop.cur{background:var(--accent);color:var(--on);border:0;padding:16px;border-radius:var(--r)}
.stop.cur button{border-color:currentColor;margin-top:8px}`,
  template: `
<section v-if="kids" class="pad gap"><div><div class="roof"></div><div class="floors"><button v-for="r in house" :key="r.id" class="room" :class="{off:!r.open}" :style="{background:'var(--'+r.id+')'}" :aria-pressed="here&&here.id===r.id" @click="look_=r.id">{{ROOMS[r.id]}}<b>{{r.open||'Off'}}</b></button></div></div>
  <template v-if="here"><h1>{{ROOMS[here.id]}}</h1><div class="tiles"><button v-for="t in here.all" :key="t.id" class="tile" :class="{did:!isOpen(t)}" :aria-pressed="!isOpen(t)" @click="toggle(t)"><span class="ic" v-html="icon(t.icon)"></span>{{label(t)}}</button></div></template></section>
<section v-else class="pad gap">
  <h1>{{stops.length<listed?stops.length+' stops, not '+listed:stops.length+(stops.length===1?' stop':' stops')}}</h1>
  <svg viewBox="0 0 396 266" role="img" :aria-label="'Route: '+stops.map(s=>ROOMS[s.room]).join(', ')">
    <rect v-for="(b,id) in FLOOR" :x="b[0]" :y="b[1]" :width="b[2]" :height="b[3]" :fill="cur&&cur.room===id?'var(--hi)':'var(--soft)'" stroke="var(--ink)" stroke-width="4"/>
    <polyline :points="pts.map(p=>p.join()).join(' ')" fill="none" stroke="var(--accent)" stroke-width="5" stroke-linejoin="round"/>
    <g v-for="(p,i) in pts"><circle :cx="p[0]" :cy="p[1]" r="15" fill="var(--accent)"/><text :x="p[0]" :y="p[1]+6" text-anchor="middle" font-size="17" font-weight="800" fill="var(--on)">{{i+1}}</text></g>
    <text v-for="(b,id) in FLOOR" :x="b[0]+10" :y="b[1]+22" font-size="15" font-weight="700" paint-order="stroke" stroke-width="5" :stroke="cur&&cur.room===id?'var(--hi)':'var(--soft)'" :fill="cur&&cur.room===id?'var(--hi-ink)':'var(--ink)'">{{ROOMS[id]}}</text>
  </svg>
  <ol><li v-for="(s,i) in stops" v-show="s===cur||all" class="stop" :class="{cur:s===cur}"><h2>{{i+1}}. {{ROOMS[s.room]}}</h2>
    <label v-for="t in s.tasks" :key="t.id" class="tick"><input type="checkbox" :id="'r-'+t.id" :checked="!isOpen(t)" @change="toggle(t)"><span :class="{struck:!isOpen(t)}">{{t.name}}</span></label>
    <button v-if="s===cur&&bulk(s).length>1" @click="doneAll(bulk(s))">All done here</button></li></ol><button v-if="stops.length>1" class="txt" @click="all=!all">{{all?'Just this room':'Show every stop'}}</button>
</section>`,
  setup() {
    const stops = computed(() => routeOf(tasks.value)), cur = computed(() => stops.value.find(s => s.tasks.some(t => isOpen(t))));
    const look_ = ref(''), all = ref(false);
    const house = computed(() => Object.keys(ROOMS).map(id => { const all = tasks.value.filter(t => t.room === id); return { id, all, open: all.filter(t => isOpen(t)).length }; }).filter(r => r.all.length));
    watch(() => cur.value?.room, () => { look_.value = ''; });
    const here = computed(() => house.value.find(r => r.id === (look_.value || cur.value?.room)));
    return {
      look_, all, house, here, stops, cur, FLOOR, bulk: s => s.tasks.filter(t => isOpen(t) && !t.must),
      listed: computed(() => tasks.value.filter((t, i, a) => !i || a[i - 1].room !== t.room).length),
      pts: computed(() => { const n = {}; return stops.value.map(s => { const b = FLOOR[s.room], i = n[s.room] = (n[s.room] ?? -1) + 1; return [Math.min(b[0] + b[2] - 20, b[0] + b[2] * .35 + i * 42), b[1] + b[3] * .62]; }); }),
    };
  },
};
