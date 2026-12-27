// Small pieces used by several views.
import { h, computed } from '../../shared/vue.js';
import { monthGrid, day } from '../../shared/dates.js';
import { DAY_NAMES, show, showLong, showMonth, showTime } from './logic/rules.js';
import { D, ui, itemsOn, tasksOn } from './state.js';

// A color always comes with its own shape, so nothing depends on color alone.
const SHAPES = [
  ['Red circle', { r: 6, t: 'c' }], ['Blue square', 'M2 2h12v12H2z'], ['Green triangle', 'M8 1.500l7 12.500H1z'], ['Gold diamond', 'M8 .8l7.200 7.200L8 15.200.8 8z'],
  ['Purple ring', { r: 4.6, t: 'o' }], ['Teal cross', 'M5.500 1.500h5v4h4v5h-4v4h-5v-4h-4v-5h4z'], ['Pink half', 'M1.500 11.500a6.500 6.500 0 0 1 13 0z'], ['Gray bar', 'M1 5h14v6H1z'],
];
export const COLOR_NAMES = SHAPES.map(s => s[0]);
export const ShapeMark = props => { const s = SHAPES[props.c][1]; return h('svg', { class: ['shape', 'c' + props.c], viewBox: '0 0 16 16', 'aria-hidden': 'true' }, [typeof s === 'string' ? h('path', { d: s, fill: 'currentColor' }) : h('circle', { cx: 8, cy: 8, r: s.r, fill: s.t === 'o' ? 'none' : 'currentColor', stroke: s.t === 'o' ? 'currentColor' : 'none', 'stroke-width': 3.6 })]); };
ShapeMark.props = ['c'];

const ICONS = {
  month: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M8 14h2M14 14h2M8 17h2', today: 'M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2', tasks: 'M4 5h5v5H4zM4 15h5v5H4zM13 7.500h7M13 17.500h7M5 7.500l1.500 1.500L10.500 4',
  free: 'M8.500 11a3.500 3.500 0 1 0 0-7a3.500 3.500 0 0 0 0 7M2 20c0-4 2.500-6 6.500-6s6.500 2 6.500 6M16 4.500a3 3 0 0 1 0 6M18 14.500c2.500.6 4 2.500 4 5.500', markdown: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6', settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5',
};
export const NavIcon = props => h('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', class: 'icon' }, [h('path', { d: ICONS[props.name], fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })]);
NavIcon.props = ['name'];

export const weekHeads = first => Array.from({ length: 7 }, (_, i) => DAY_NAMES[(i + first) % 7]);
/**
 * One month as a grid of buttons. Emits pick(day, event). Arrow keys move by day, Page Up and Down by month;
 * the parent changes the month when `go` names a day outside it.
 */
export const MonthGrid = {
  components: { ShapeMark }, props: { month: String, picked: Array, preview: Array, sets: Array, active: String, tasks: Boolean, title: { type: Boolean, default: true }, only: Array, tabDay: String }, emits: ['pick', 'go'],
  setup(props, { emit }) {
    const rows = computed(() => monthGrid(+props.month.slice(0, 4), +props.month.slice(5) - 1, D.settings.first).map(w => w.map(d => {
      if (d.slice(0, 7) !== props.month) return { d, out: true };
      const items = itemsOn(d, props.sets), tasks = props.tasks ? tasksOn(d) : [], picked = props.picked?.includes(d) ?? false, pre = props.preview ? props.preview.indexOf(d) : -1, off = props.only ? !props.only.includes(d) : false;
      return { d, items, tasks, picked, pre, off, label: [showLong(d) + (d.slice(0, 4) !== ui.today.slice(0, 4) ? ', ' + d.slice(0, 4) : ''), d === ui.today && 'today', picked && 'picked', ...items.map(i => i.name + (i.time ? ' at ' + showTime(i.time) : '')), tasks.length && `${tasks.length} task${tasks.length > 1 ? 's' : ''}`].filter(Boolean).join(', ') };
    })));
    const tab = computed(() => { const t = props.tabDay || props.active; return t?.startsWith(props.month) ? t : ui.today.startsWith(props.month) && !props.only ? ui.today : props.only?.find(d => d.startsWith(props.month)) ?? props.month + '-01'; });
    const key = (e, d) => {
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; let to = '';
      const move = n => { const x = day(d); x.setDate(x.getDate() + n); return x; }, text = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
      if (step) to = text(move(step)); else if (e.key === 'Home') to = text(move(-((day(d).getDay() - D.settings.first + 7) % 7))); else if (e.key === 'End') to = text(move(6 - (day(d).getDay() - D.settings.first + 7) % 7));
      else if (e.key === 'PageUp' || e.key === 'PageDown') { const x = day(d), k = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + (e.key === 'PageUp' ? -1 : 1)); x.setDate(Math.min(k, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); to = text(x); } else return;
      e.preventDefault(); emit('go', to);
    };
    return { rows, tab, key, ui, heads: computed(() => weekHeads(D.settings.first)), showMonth, showTime, num: d => +d.slice(8), weekend: d => [0, 6].includes(day(d).getDay()) };
  },
  template: `<table class="grid" role="grid" :aria-label="showMonth(month)"><caption v-if="title">{{showMonth(month)}}</caption>
  <thead><tr><th v-for="n in heads" :key="n" scope="col"><abbr :title="n"><span class="w1">{{n[0]}}</span><span class="w3">{{n.slice(1,3)}}</span></abbr></th></tr></thead>
  <tbody><tr v-for="w in rows" :key="w[0].d"><td v-for="c in w" :key="c.d" role="gridcell" :aria-selected="c.out?null:c.picked">
    <button v-if="!c.out" type="button" class="day" :data-day="c.d" :class="{today:c.d===ui.today,picked:c.picked,preview:c.pre>=0,active:c.d===active,weekend:weekend(c.d),off:c.off}" :style="c.pre>=0?{'--i':Math.min(c.pre,30)}:null" :tabindex="c.d===tab?0:-1" :aria-label="c.label" :aria-current="c.d===ui.today?'date':null" @click="$emit('pick',c.d,$event)" @keydown="key($event,c.d)">
      <span class="n">{{num(c.d)}}</span>
      <span class="marks"><span v-for="i in c.items.slice(0,c.items.length>4?3:4)" :key="i.set.id" class="mark" :class="'c'+i.set.color"><shape-mark :c="i.set.color"/><span class="t"><span>{{i.name}} <small v-if="i.time">{{showTime(i.time)}}</small></span></span></span><span v-if="c.items.length>4" class="more">+{{c.items.length-3}}</span></span>
      <span v-if="c.tasks.length" class="todo" :class="{all:c.tasks.every(t=>t.done)}">{{c.tasks.filter(t=>t.done).length}}/{{c.tasks.length}}<span class="t"> done</span></span>
    </button></td></tr></tbody></table>`,
};
/** Moves focus to a day button after the month on screen has changed. */
export const focusDay = d => document.querySelector(`main [data-day="${d}"]`)?.focus();
