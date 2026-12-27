// The set editor, the calendar file dialog and the share dialog. They open from ui.editing, ui.calendarFor and ui.sharing.
import { ref, reactive, computed, watch, nextTick } from '../../shared/vue.js';
import { ModalBox, ShareBox, say } from '../../shared/ui.js';
import { saveCalendar } from '../../shared/remind.js';
import { isDay } from '../../shared/dates.js';
import { ALERTS, SHIFTS, NTH, DAY_NAMES, toEvents, describe, describePattern, nextDays, countDays, show, showYear, showMonth, skipsMonths, cleanRule } from './logic/rules.js';
import { cleanSet, packDates, COLORS } from './logic/share-data.js';
import { D, ui, addSet, removeSet, nextColor } from './state.js';
import { ShapeMark, COLOR_NAMES, weekHeads } from './parts.js';

const PATTERNS = [['WWWW----', '4 on, 4 off'], ['WWWWW--', '5 on, 2 off'], ['WWWWWWW-------', '7 on, 7 off'], ['WW--WWW--WW---', '2-2-3 (a two-week cycle)'], ['DDNN----', '2 days, 2 nights, 4 off'], ['DDDDNNNN--------', '4 days, 4 nights, 8 off'], ['DDEENN---', '2 days, 2 evenings, 2 nights, 3 off']];
/** The editor works on a flat form, saved as a draft so a refresh loses nothing. */
export function openEditor(set) {
  const r = set?.rule, base = r?.start ?? ui.active;
  D.draft.edit = {
    id: set?.id && D.sets.some(s => s.id === set.id) ? set.id : '', name: set?.name ?? '', color: set?.color ?? nextColor(), kind: r ? r.type === 'monthly' ? r.by === 'nth' ? 'nth' : 'date' : r.type : 'dates',
    every: r?.every ?? 1, days: [...(r?.days ?? [new Date(+base.slice(0, 4), +base.slice(5, 7) - 1, +base.slice(8), 12).getDay()])], nth: [...(r?.nth ?? [1])], dates: [...(r?.dates ?? [+base.slice(8)])], pattern: r?.pattern ?? 'WWWW----', times: Object.fromEntries(Object.entries(r?.times ?? {}).map(([k, v]) => [k, { ...v }])),
    start: base, end: r?.end ?? '', wkst: r?.wkst ?? (D.settings.first === 1 ? 1 : 0), extra: [...(set?.extra ?? [])], skip: [...(set?.skip ?? [])], time: set?.time ?? '', minutes: set?.minutes ?? 60, alert: set?.alert ?? '', notes: set?.notes ?? '',
  };
}
export function setFrom(f) {
  const type = { nth: 'monthly', date: 'monthly' }[f.kind] ?? f.kind;
  const rule = f.kind === 'dates' ? null : cleanRule({ type, by: f.kind, every: Math.round(+f.every) || 1, wkst: f.wkst, days: f.days, nth: f.nth, dates: f.dates, pattern: f.pattern, times: f.times, start: f.start, end: f.end });
  if (f.kind !== 'dates' && !rule) return null;
  return cleanSet({ id: f.id || undefined, name: f.name.trim() || 'Dates', color: f.color, rule, extra: f.extra, skip: f.skip, time: f.time, minutes: +f.minutes || 60, alert: f.alert, notes: f.notes, hidden: D.sets.find(s => s.id === f.id)?.hidden });
}
export const SetEditor = {
  components: { ModalBox, ShapeMark },
  setup() {
    const f = computed(() => D.draft.edit), add = reactive({ extra: '', skip: '' }), note = ref('');
    const made = computed(() => f.value && setFrom(f.value));
    const problem = computed(() => { const x = f.value; if (!x) return ''; if (!x.name.trim()) return 'Give these dates a name.'; if (x.kind === 'dates' && !x.extra.length) return 'Add at least one date.'; if (x.kind !== 'dates' && !isDay(x.start)) return 'Choose a start date.'; if (x.kind !== 'dates' && x.end && x.end < x.start) return 'The end is before the start.'; if (['weekly', 'nth'].includes(x.kind) && !x.days.length) return 'Choose at least one weekday.'; if (x.kind === 'nth' && !x.nth.length) return 'Choose which one in the month.'; if (x.kind === 'date' && !x.dates.length) return 'Choose a day of the month.'; if (x.kind === 'shift' && !/[WDEN]/.test(x.pattern)) return 'The pattern needs at least one working day.'; return made.value && nextDays(made.value, '1900-01-01', 1).length || made.value && nextDays(made.value, x.start, 1).length ? '' : 'No dates match these settings.'; });
    const next = computed(() => made.value ? nextDays(made.value, x0(), 5) : []), x0 = () => { const s = made.value, a = [s.rule?.start, ...s.extra].filter(Boolean).sort()[0]; return a > ui.today ? a : ui.today; };
    const flip = (list, v) => { const i = list.indexOf(v); i < 0 ? list.push(v) : list.splice(i, 1); };
    const shut = () => { D.draft.edit = null; note.value = ''; };
    return {
      f, add, note, made, problem, next, flip, shut, ALERTS, SHIFTS, NTH, PATTERNS, COLOR_NAMES, COLORS, DAY_NAMES, describe, describePattern, show, showYear, skipsMonths, countDays,
      heads: computed(() => weekHeads(f.value?.wkst ?? 0).map(n => [DAY_NAMES.indexOf(n), n])), codes: computed(() => [...new Set(f.value.pattern)].filter(c => c !== '-')),
      title: computed(() => f.value?.id ? 'Edit dates' : 'New dates'),
      cycle(i) { const p = [...f.value.pattern], o = '-WDEN'; p[i] = o[(o.indexOf(p[i]) + 1) % 5]; f.value.pattern = p.join(''); },
      size(n) { const p = f.value.pattern; if (n > 0 && p.length < 28) f.value.pattern = p + '-'; if (n < 0 && p.length > 2) f.value.pattern = p.slice(0, -1); },
      setTime(c, k, v) {
        const all = f.value.times; if (k === 'time' && !v) { delete all[c]; return; }
        if (!all[c]) all[c] = { time: { D: '07:00', E: '15:00', N: '23:00', W: '09:00' }[c], minutes: 480 };
        all[c][k] = k === 'time' ? v : Math.min(1440, Math.max(5, Math.round(v * 60) || 480));
      },
      put(k) { const d = add[k]; if (!isDay(d)) return; if (!f.value[k].includes(d)) { f.value[k].push(d); f.value[k].sort(); } add[k] = ''; },
      save() {
        if (problem.value) { note.value = problem.value; return; } const s = made.value, i = D.sets.findIndex(x => x.id === f.value.id), old = i >= 0 ? JSON.parse(JSON.stringify(D.sets[i])) : null;
        if (old) { D.sets[i] = s; say(`${s.name} saved.`, () => { D.sets[i] = old; }); } else { addSet(s); say(`${s.name} saved.`); } if (next.value[0]) ui.month = next.value[0].slice(0, 7); shut();
      },
      kill() { const s = D.sets.find(x => x.id === f.value.id); shut(); if (s) removeSet(s); },
    };
  },
  template: `<modal-box :open="!!f" :title="title" @update:open="shut"><form v-if="f" class="editor" novalidate @submit.prevent="save">
    <label>Name<input v-model="f.name" maxlength="80" autocomplete="off" placeholder="Soccer practice"></label>
    <fieldset class="colors"><legend>Color and shape</legend><label v-for="(n,i) in COLOR_NAMES" :key="i" :title="n"><input type="radio" name="color" :value="i" v-model="f.color"><shape-mark :c="i"/><span class="lb-sr">{{n}}</span></label></fieldset>
    <label>When<select v-model="f.kind"><option value="dates">Only the dates I pick</option><option value="weekly">Every week, or every few weeks</option><option value="nth">Monthly, such as the first Monday</option><option value="date">Monthly, on a day such as the 15th</option><option value="shift">Shift pattern, such as 4 on, 4 off</option><option value="daily">Every few days</option><option value="yearly">Every year</option></select></label>
    <div v-if="!['dates','shift'].includes(f.kind)" class="inline"><label>Repeat every <input class="num" type="number" min="1" max="99" inputmode="numeric" v-model="f.every"></label><span>{{ {weekly:'week',nth:'month',date:'month',daily:'day',yearly:'year'}[f.kind] }}{{+f.every===1?'':'s'}}</span></div>
    <fieldset v-if="f.kind==='nth'" class="chips"><legend>Which one in the month</legend><button v-for="n in NTH" :key="n[0]" type="button" :aria-pressed="f.nth.includes(n[0])" @click="flip(f.nth,n[0])">{{n[1][0].toUpperCase()+n[1].slice(1)}}</button></fieldset>
    <fieldset v-if="['weekly','nth'].includes(f.kind)" class="chips"><legend>Weekdays</legend><button v-for="[i,n] in heads" :key="i" type="button" :aria-pressed="f.days.includes(i)" :aria-label="n" @click="flip(f.days,i)">{{n.slice(0,3)}}</button></fieldset>
    <fieldset v-if="f.kind==='date'" class="chips days31"><legend>Days of the month</legend><button v-for="i in 31" :key="i" type="button" :aria-pressed="f.dates.includes(i)" @click="flip(f.dates,i)">{{i}}</button><button type="button" class="wide" :aria-pressed="f.dates.includes(-1)" @click="flip(f.dates,-1)">Last day</button></fieldset>
    <template v-if="f.kind==='shift'"><label>Start from a common pattern<select @change="$event.target.value&&(f.pattern=$event.target.value)"><option value="">Choose…</option><option v-for="p in PATTERNS" :key="p[0]" :value="p[0]" :selected="p[0]===f.pattern">{{p[1]}}</option></select></label>
      <fieldset class="cycle"><legend>One full cycle: {{describePattern(f.pattern)}}</legend><p class="lb-small">Tap a day to change it. The first box is the start date.</p><button v-for="(c,i) in f.pattern" :key="i" type="button" :class="'s'+(c==='-'?'O':c)" :aria-label="'Day '+(i+1)+' of '+f.pattern.length+': '+(SHIFTS[c]||'Off')" @click="cycle(i)"><small>{{i+1}}</small>{{SHIFTS[c]||'Off'}}</button><span class="lb-row"><button type="button" @click="size(1)">Add a day</button><button type="button" @click="size(-1)">Remove a day</button></span></fieldset>
      <div v-for="c in codes" :key="c" class="two"><label>{{SHIFTS[c]}} starts<input type="time" :value="f.times[c]?.time||''" @input="setTime(c,'time',$event.target.value)"></label><label v-if="f.times[c]">Hours long<input type="number" min="0.5" max="24" step="0.5" :value="f.times[c].minutes/60" @input="setTime(c,'minutes',+$event.target.value)"></label></div></template>
    <div v-if="f.kind!=='dates'" class="two"><label>Start<input type="date" v-model="f.start"></label><label>End <small>(optional)</small><input type="date" v-model="f.end" :min="f.start"></label></div>
    <p v-if="made?.rule&&skipsMonths(made.rule)" class="lb-small">Months without that day are skipped, the same as in your calendar app.</p>
    <div v-if="f.kind!=='shift'" class="two"><label>Time <small>(optional)</small><input type="time" v-model="f.time"></label><label v-if="f.time">Minutes long<input type="number" min="5" max="1440" step="5" v-model="f.minutes"></label></div>
    <fieldset class="dates"><legend>{{f.kind==='dates'?'Dates':'Extra dates'}}</legend><div class="add"><label class="lb-sr" for="ed-extra">Add a date</label><input id="ed-extra" type="date" v-model="add.extra" @keydown.enter.prevent="put('extra')"><button type="button" @click="put('extra')">Add</button></div><ul v-if="f.extra.length"><li v-for="(d,i) in f.extra" :key="d">{{showYear(d)}}<button type="button" :aria-label="'Remove '+showYear(d)" @click="f.extra.splice(i,1)">×</button></li></ul></fieldset>
    <fieldset v-if="f.kind!=='dates'" class="dates"><legend>Skip these dates</legend><div class="add"><label class="lb-sr" for="ed-skip">Skip a date</label><input id="ed-skip" type="date" v-model="add.skip" @keydown.enter.prevent="put('skip')"><button type="button" @click="put('skip')">Skip</button></div><ul v-if="f.skip.length"><li v-for="(d,i) in f.skip" :key="d">{{showYear(d)}}<button type="button" :aria-label="'Do not skip '+showYear(d)" @click="f.skip.splice(i,1)">×</button></li></ul></fieldset>
    <label>Alert in your calendar app<select v-model="f.alert"><option v-for="a in ALERTS" :key="a[0]" :value="a[0]">{{a[1]}}</option></select></label>
    <label>Notes <small>(private unless you choose to share them)</small><textarea v-model="f.notes" rows="2" maxlength="1000"></textarea></label>
    <p class="summary" v-if="made&&!problem"><b>{{describe(made)}}.</b> Next: {{next.map(d=>show(d)).join('; ')||'none left'}}.</p>
    <p class="lb-bad" role="alert">{{note&&problem?problem:''}}</p>
    <div class="lb-row"><button class="lb-main">Save</button><button type="button" @click="shut">Cancel</button><button v-if="f.id" type="button" class="lb-quiet" @click="kill">Delete</button></div></form></modal-box>`,
};

export const CalendarDialog = {
  components: { ModalBox, ShapeMark },
  setup() {
    const alert = ref('own'), sets = computed(() => ui.calendarFor ?? []), done = ref(false);
    watch(sets, () => { alert.value = sets.value.length === 1 ? sets.value[0].alert ?? '' : 'own'; done.value = false; });
    return {
      ui, alert, sets, done, ALERTS, describe, shut: () => { ui.calendarFor = null; }, endless: computed(() => sets.value.some(s => s.rule && !s.rule.end)),
      go() {
        const ev = sets.value.flatMap(s => toEvents(s, alert.value === 'own' ? {} : { alert: alert.value })); if (!ev.length) return say('There are no dates to save.');
        if (sets.value.length === 1 && alert.value !== 'own') { const mine = D.sets.find(s => s.id === sets.value[0].id); if (mine) mine.alert = alert.value; }
        saveCalendar(sets.value.length === 1 ? sets.value[0].name : 'Month Board', ev); done.value = true;
      },
    };
  },
  template: `<modal-box :open="!!ui.calendarFor" title="Add to your calendar" @update:open="shut"><ul class="plain"><li v-for="s in sets" :key="s.id"><shape-mark :c="s.color"/> <b>{{s.name}}</b>. {{describe(s)}}.</li></ul>
    <label class="field">Alert<select v-model="alert"><option v-if="sets.length>1" value="own">As set for each one</option><option v-for="a in ALERTS" :key="a[0]" :value="a[0]">{{a[1]}}</option></select></label>
    <div class="lb-row"><button type="button" class="lb-main" @click="go">Save calendar file</button></div><p role="status">{{done?'The file is in your downloads. Open it to add the dates.':''}}</p>
    <h3>Then open the file</h3><ul class="how"><li><b>iPhone, iPad, Mac:</b> open the file and choose Add All.</li><li><b>Google Calendar:</b> on a computer, go to Settings, Import &amp; export, and choose the file. The dates then show on your phone too.</li><li><b>Outlook:</b> open the file, or use Add calendar, Upload from file.</li></ul>
    <p class="lb-small">{{endless?'Repeats without an end keep going in your calendar. ':''}}Your calendar app does the reminding. Changes made here later are not sent to it, so save a new file after a change.</p></modal-box>`,
};

export const ShareDates = {
  components: { ShareBox, ShapeMark },
  setup() {
    const s = reactive({ ids: [], title: '', named: false, from: '', notes: [], tasks: [] });
    watch(() => ui.sharing, ids => { if (!ids) return; Object.assign(s, { ids: [...ids], title: D.sets.find(x => x.id === ids[0])?.name ?? '', named: false, from: '', notes: [], tasks: [] }); }, { immediate: true });
    const sets = computed(() => D.sets.filter(x => s.ids.includes(x.id))), tasks = computed(() => D.tasks.filter(t => !t.done && (t.day ? t.day >= ui.today : t.month >= ui.today.slice(0, 7))).sort((a, b) => (a.day || a.month).localeCompare(b.day || b.month)).slice(0, 60));
    const chosenTasks = computed(() => tasks.value.filter(t => s.tasks.includes(t.id))), noted = computed(() => sets.value.filter(x => x.notes));
    const payload = computed(() => packDates({ title: s.title.trim() || sets.value[0]?.name || 'Dates', from: s.named ? s.from.trim() : '', sets: sets.value, noteIds: s.notes, tasks: chosenTasks.value }));
    const includes = computed(() => [...sets.value.map(x => `${x.name} (${describe(x)})`), ...noted.value.filter(x => s.notes.includes(x.id)).map(x => `notes for ${x.name}`), ...(chosenTasks.value.length ? [`${chosenTasks.value.length} task${chosenTasks.value.length > 1 ? 's' : ''}`] : []), ...(s.named && s.from.trim() ? ['your name'] : [])]);
    const leaves = computed(() => [noted.value.some(x => !s.notes.includes(x.id)) && 'notes', !chosenTasks.value.length && 'tasks', D.sets.length > sets.value.length && 'your other dates', 'alerts'].filter(Boolean));
    return { s, D, ui, sets, tasks, noted, payload, includes, leaves, showMonth, show, shut: () => { ui.sharing = null; } };
  },
  template: `<share-box :open="!!ui.sharing&&sets.length>0" title="Share dates" kind="dates" :payload="payload" :includes="includes" :leaves-out="leaves" :text="payload.t" @update:open="shut">
    <label class="field">Title people will see<input v-model="s.title" maxlength="80"></label>
    <fieldset v-if="D.sets.length>1" class="ticks"><legend>Dates to share</legend><label v-for="x in D.sets" :key="x.id"><input type="checkbox" :value="x.id" v-model="s.ids" :disabled="s.ids.length===1&&s.ids[0]===x.id"><shape-mark :c="x.color"/>{{x.name}}</label></fieldset>
    <fieldset v-if="noted.length" class="ticks"><legend>Private notes, only if you tick them</legend><label v-for="x in noted" :key="x.id"><input type="checkbox" :value="x.id" v-model="s.notes"><span>{{x.name}}: “{{x.notes.slice(0,80)}}”</span></label></fieldset>
    <details v-if="tasks.length" class="ticks"><summary>Tasks, only if you tick them ({{s.tasks.length}} ticked)</summary><label v-for="t in tasks" :key="t.id"><input type="checkbox" :value="t.id" v-model="s.tasks"><span>{{t.text}} <small>{{t.day?show(t.day):showMonth(t.month)}}</small></span></label></details>
    <div class="ticks"><label><input type="checkbox" v-model="s.named">Put my name in the link</label><label v-if="s.named" class="field">Your name<input v-model="s.from" maxlength="40" autocomplete="given-name"></label></div></share-box>`,
};
