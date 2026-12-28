import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from '../../../shared/vue.js';
import { D, ui, addSet, addTask, toggleSkip, tick, itemsOn, tasksOn, nextColor, say, addDays, shownSets } from '../state.js';
import { addMonths, range } from '../../../shared/dates.js';
import { animate } from '../../../shared/motion.js';
import { copy } from '../../../shared/share.js';
import { parseQuick } from '../logic/quick.js';
import { describe, nextDays, countDays, show, showLong, showYear, showMonth, showTime, LOCALE } from '../logic/rules.js';
import { cleanSet } from '../logic/share-data.js';
import { MonthGrid, ShapeMark, COLOR_NAMES, focusDay } from '../parts.js';
import { openEditor } from '../dialogs.js';
import { CheckDates } from './check-dates.js';

const dmy = new Intl.DateTimeFormat(LOCALE).formatToParts(new Date(2026, 0, 2)).findIndex(p => p.type === 'day') === 0;
const EXAMPLES = ['Soccer every Tuesday at 4pm until June', 'First Monday of every month: pay bills', 'Work 4 on 4 off starting tomorrow', 'Trip next Friday'];

const QuickEntry = {
  components: { ShapeMark },
  setup() {
    const example = ref(null), skipped = ref([]), skipDay = ref('');
    const text = computed({ get: () => example.value ?? D.draft.quick, set: v => {
      skipped.value = []; skipDay.value = '';
      if (example.value !== null) example.value = v; else D.draft.quick = v;
    } }), got = ref({ empty: true }), named = ref(''); let timer = 0;
    const read = () => { const r = parseQuick(text.value, { now: ui.today, dmy, wkst: D.settings.first === 1 ? 1 : 0 }); if (r.set && skipped.value.length) r.set.skip = [...(r.set.skip || []), ...skipped.value]; if (r.set) r.clean = cleanSet({ ...r.set, color: nextColor() }); got.value = r; ui.preview = r.clean ? nextDays(r.clean, addDays(ui.month + '-01', -31), 200, addMonths(ui.month + '-01', D.settings.months + 1)) : null; };
    onBeforeUnmount(() => { clearTimeout(timer); ui.preview = null; });
    watch(text, () => { clearTimeout(timer); timer = setTimeout(read, 200); }); watch(() => [ui.month, ui.today], read); onMounted(() => {
      if (ui.soccer) { ui.soccer = false; use(EXAMPLES[0]); } else read();
    });
    const dates = computed(() => got.value.clean ? nextDays(got.value.clean, [got.value.clean.rule?.start, ...got.value.clean.extra].filter(Boolean).sort()[0], 4) : []);
    const count = computed(() => got.value.clean ? countDays(got.value.clean) : 0);
    const last = computed(() => count.value && dates.value.length ? nextDays(got.value.clean, dates.value[0], count.value).at(-1) : null);
    async function use(e) {
      example.value = e; skipped.value = []; read();
      if (dates.value.length) ui.month = dates.value[0].slice(0, 7);
      await nextTick();
      document.getElementById('quick')?.focus();
      const cells = [...document.querySelectorAll('.board .day.preview')];
      const column = cells[0]?.closest('td')?.cellIndex;
      animate(document.querySelectorAll('.board th')[column], [{ backgroundColor: 'var(--accent)' }, { backgroundColor: 'transparent' }], 300);
      cells.forEach((cell, i) => animate(cell, [{opacity:.2}, {opacity:1}], { duration:220, delay:140 + Math.min(i,12)*50, fill:'backwards' }));
    }
    const finish = () => { text.value = ''; example.value = null; named.value = ''; clearTimeout(timer); got.value = { empty: true }; ui.preview = null; if (text.value) read(); };
    return {
      text, got, dates, named, EXAMPLES, describe, show, showYear, count, last, use, example, finish, skipped, skipDay,
      skip(d) {
        if (skipped.value.includes(d)) skipped.value = skipped.value.filter(x => x !== d);
        else if (dates.value.length > 1 && d && nextDays(got.value.clean, d, 1)[0] === d) skipped.value.push(d);
        else return say('Pick a matching date and leave at least one occurrence.');
        skipDay.value = ''; read();
      },
      jump() { ui.month = dates.value[0].slice(0, 7); },
      save() {
        clearTimeout(timer); read(); const r = got.value; if (r.empty) return document.getElementById('quick').focus();
        if (r.task) { const t = addTask(r.task); finish(); return say(`Task added${t.day ? ' for ' + show(t.day) : ''}.`, () => D.tasks.splice(D.tasks.findIndex(x => x.id === t.id), 1)); }
        if (!r.clean || !dates.value.length) return; const name = r.set.name || named.value.trim(); if (!name) return document.getElementById('quick-name')?.focus();
        const s = addSet({ ...r.set, name }), first = dates.value[0]; finish(); ui.month = first.slice(0, 7); ui.active = first; say(`${s.name} saved.`, () => D.sets.splice(D.sets.findIndex(x => x.id === s.id), 1));
      },
      change() { const r = got.value; openEditor({ ...r.clean, id: '', name: r.set.name || named.value }); finish(); },
    };
  },
  template: `<form class="quick" @submit.prevent="save"><label for="quick">Type dates the way you would say them</label>
    <div class="say"><input id="quick" v-model="text" maxlength="300" autocomplete="off" enterkeyhint="done" placeholder="Soccer every Tuesday at 4pm until June" aria-describedby="quick-out"><button class="main" :disabled="!text.trim()">Save</button></div>
    <button v-if="example!==null" type="button" class="text" @click="finish">Close example and return to my draft</button>
    <div id="quick-out" aria-live="polite">
      <div v-if="got.set&&got.clean" class="heard"><p><shape-mark :c="got.clean.color"/> Preview only · <b>{{got.set.name||'No name yet'}}.</b> {{describe(got.clean)}}. {{count===null?'No end date.':count+(count===1?' date.':' dates.')}} <button type="button" class="text" v-if="dates.length" @click="jump">Starts {{showYear(dates[0])}}</button> <span v-if="last && count>1">through {{showYear(last)}}</span></p>
        <p>{{dates.map(d=>showYear(d)).join(' · ')}}</p>
        <details v-if="got.clean.rule && (dates.length>1 || skipped.length)"><summary>Skip a date</summary>
          <label>Holiday or other exception <input type="date" v-model="skipDay"/></label>
          <button type="button" :disabled="!skipDay" @click="skip(skipDay)">Exclude</button>
          <button type="button" v-for="d in skipped" :key="d" @click="skip(d)">Restore {{showYear(d)}}</button>
        </details>
        <p v-for="n in got.notes" :key="n" class="note">{{n}}</p>
        <label v-if="!got.set.name" class="field" for="quick-name">What is it?<input id="quick-name" v-model="named" maxlength="80" placeholder="Give it a name to save it"></label>
        <button type="button" class="text" @click="change">Change details before saving</button></div>
      <p v-else-if="got.task" class="heard"><b>Task:</b> {{got.task.text}}{{got.task.day?', for '+showYear(got.task.day):', this month'}}.</p>
      <p v-else-if="got.error" class="heard note">{{got.error}}</p>
    </div>
    <p v-if="got.empty" class="examples"><span>Preview dates before saving. Try</span> <button v-for="e in EXAMPLES" :key="e" type="button" @click="use(e)">{{e}}</button></p></form>`,
};

export const SetList = {
  components: { ShapeMark },
  setup: () => ({ D, ui, describe, show, openEditor, next: s => nextDays(s, ui.today, 1)[0], add: () => openEditor(null),
    async copyDates(s) { const d = nextDays(s, s.rule ? ui.today : '1900-01-01', 100); say(await copy(d.join(', ')) === 'copied' ? `${d.length} date${d.length === 1 ? '' : 's'} copied${s.rule && !s.rule.end && d.length === 100 ? ' (the next 100)' : ''}.` : 'Copying was blocked by the browser.'); } }),
  template: `<section class="sets" aria-labelledby="sets-h"><div class="head"><h3 id="sets-h">Your dates</h3><button type="button" @click="add">New</button></div>
    <p v-if="!D.sets.length" class="soft">Nothing saved yet. Type a phrase above, or tap days on the calendar and name them.</p>
    <ul><li v-for="s in D.sets" :key="s.id" :class="{fresh:s.id===ui.justSaved,dim:s.hidden}"><div class="top"><shape-mark :c="s.color"/><b>{{s.name}}</b><label class="show"><input type="checkbox" :checked="!s.hidden" @change="s.hidden=!s.hidden"><span>Show</span></label></div>
      <p>{{describe(s)}}. <template v-if="next(s)">Next: {{show(next(s))}}.</template><template v-else>All in the past.</template></p>
      <div class="acts"><button type="button" :class="{strong:s.id===ui.justSaved}" @click="ui.calendarFor=[s]">Add to calendar</button><button type="button" @click="ui.sharing=[s.id]">Share</button><button type="button" @click="openEditor(s)">Edit<span class="lb-sr"> {{s.name}}</span></button><button type="button" @click="copyDates(s)">Copy</button></div></li></ul></section>`,
};

const DayPanel = {
  components: { ShapeMark },
  setup() {
    const text = ref(''), items = computed(() => itemsOn(ui.active)), tasks = computed(() => tasksOn(ui.active)), skipped = computed(() => D.sets.filter(s => s.rule && s.skip.includes(ui.active) && !s.extra.includes(ui.active)));
    return { text, items, tasks, skipped, ui, showLong, showTime, tick, toggleSkip, openEditor, add() { if (addTask({ text: text.value, day: ui.active })) text.value = ''; } };
  },
  template: `<section class="dayp" aria-labelledby="dayp-h"><h3 id="dayp-h">{{showLong(ui.active)}}</h3>
    <ul v-if="items.length" class="plain"><li v-for="i in items" :key="i.set.id"><shape-mark :c="i.set.color"/><span><b>{{i.name}}</b> {{showTime(i.time)}}<small v-if="i.set.notes">{{i.set.notes}}</small></span><button type="button" class="text" @click="toggleSkip(i.set,ui.active)">{{i.set.extra.includes(ui.active)?'Remove':'Skip'}}<span class="lb-sr"> {{i.name}} on this day</span></button></li></ul>
    <p v-else class="soft">Nothing on.</p>
    <p v-for="s in skipped" :key="s.id" class="soft">{{s.name}} is skipped. <button type="button" class="text" @click="toggleSkip(s,ui.active)">Put it back</button></p>
    <ul v-if="tasks.length" class="plain checks"><li v-for="t in tasks" :key="t.id"><label><input type="checkbox" :checked="t.done" @change="tick(t)"><span :class="{done:t.done}">{{t.text}}</span></label></li></ul>
    <form class="add" @submit.prevent="add"><label class="lb-sr" for="day-task">Task for this day</label><input id="day-task" v-model="text" maxlength="300" placeholder="Add a task for this day" autocomplete="off"><button>Add</button></form></section>`,
};

export const MonthView = {
  components: { QuickEntry, SetList, DayPanel, MonthGrid, ShapeMark, CheckDates },
  setup() {
    const mode = ref('days'), from = ref(''), into = ref(''), picked = computed(() => D.draft.picked), last = ref('');
    const months = computed(() => Array.from({ length: D.settings.months }, (_, i) => addMonths(ui.month + '-01', i).slice(0, 7)));
    const sort = () => D.draft.picked.sort();
    function span(a, b) { const all = range(a, b), fresh = all.filter(d => !picked.value.includes(d)); if (all.length > 366) return say('Pick a range of up to a year.'); D.draft.picked.push(...fresh); sort(); say(`${all.length} days picked.`, () => { D.draft.picked = D.draft.picked.filter(d => !fresh.includes(d)); }); }
    function pick(d, e) {
      ui.active = d;
      if (mode.value === 'range') { if (!from.value) { from.value = d; return; } span(from.value, d); from.value = ''; return; }
      if (e?.shiftKey && last.value) { span(last.value, d); last.value = d; return; }
      const i = picked.value.indexOf(d); if (i >= 0) D.draft.picked.splice(i, 1); else { D.draft.picked.push(d); sort(); } last.value = d;
    }
    const move = n => { ui.month = addMonths(ui.month + '-01', n).slice(0, 7); };
    async function go(d) { ui.active = d; if (!months.value.includes(d.slice(0, 7))) ui.month = d.slice(0, 7); await nextTick(); focusDay(d); }
    function savePicks() {
      const days = [...picked.value], target = D.sets.find(s => s.id === into.value);
      if (target) { const before = [...target.extra], skips = [...target.skip]; target.extra = [...new Set([...target.extra, ...days])].sort(); target.skip = target.skip.filter(d => !days.includes(d)); ui.justSaved = target.id; D.draft.picked = []; into.value = ''; return say(`${days.length} added to ${target.name}.`, () => { target.extra = before; target.skip = skips; D.draft.picked = days; }); }
      const name = D.draft.name.trim(); if (!name) return document.getElementById('pick-name')?.focus();
      const s = addSet({ name, extra: days }); D.draft.picked = []; D.draft.name = ''; say(`${s.name} saved.`, () => { D.sets.splice(D.sets.findIndex(x => x.id === s.id), 1); D.draft.picked = days; D.draft.name = name; });
    }
    return {
      D, ui, mode, from, into, picked, months, pick, move, go, savePicks, show, showMonth, showYear, shownSets,
      clear() { const old = D.draft.picked; D.draft.picked = []; say('Picked days cleared.', () => { D.draft.picked = old; }); },
      setMode(m) { mode.value = m; from.value = ''; }, today() { ui.month = ui.today.slice(0, 7); ui.active = ui.today; nextTick(() => focusDay(ui.today)); },
      details() { openEditor({ name: D.draft.name, extra: [...picked.value], minutes: 60 }); D.draft.edit.kind = 'dates'; D.draft.picked = []; D.draft.name = ''; }, async copyPicks() { say(await copy(picked.value.join(', ')) === 'copied' ? 'Dates copied.' : 'Copying was blocked by the browser.'); },
      name() { document.getElementById('pick-name')?.scrollIntoView({ block: 'center' }); document.getElementById('pick-name')?.focus({ preventScroll: true }); },
    };
  },
  template: `<div class="board"><check-dates v-if="D.check"/><quick-entry/>
    <section class="cal" aria-label="Calendar"><div class="bar"><button type="button" class="round" aria-label="Previous month" @click="move(-1)">‹</button><h2 tabindex="-1" aria-live="polite">{{showMonth(ui.month)}}</h2><button type="button" class="round" aria-label="Next month" @click="move(1)">›</button><button type="button" class="now" @click="today">Today</button>
      <label class="howmany"><span class="lb-sr">Months shown</span><select v-model="D.settings.months"><option v-for="n in [1,2,3,6,12]" :key="n" :value="n">{{n}} month{{n>1?'s':''}}</option></select></label>
      <div class="seg" role="group" aria-label="How to pick days"><button type="button" :aria-pressed="mode==='days'" @click="setMode('days')">Single days</button><button type="button" :aria-pressed="mode==='range'" @click="setMode('range')">Range</button></div></div>
      <p v-if="mode==='range'" class="hint" role="status">{{from?'From '+show(from)+'. Now choose the last day.':'Choose the first day.'}}</p>
      <div class="grids" :class="'m'+D.settings.months"><month-grid v-for="m in months" :key="m" :month="m" :title="months.length>1" :picked="from?[...picked,from]:picked" :preview="ui.preview" :active="ui.active" tasks @pick="pick" @go="go"/></div>
      <p v-if="picked.length" class="stick"><span>{{picked.length}} day{{picked.length>1?'s':''}} picked</span><button type="button" @click="name">Name them</button></p></section>
    <div class="side">
      <form v-if="picked.length" class="picks" @submit.prevent="savePicks"><h3>{{picked.length}} day{{picked.length>1?'s':''}} picked</h3><p class="soft">{{picked.slice(0,8).map(d=>show(d)).join('; ')}}{{picked.length>8?'; and '+(picked.length-8)+' more':''}}</p>
        <label v-if="!into" class="field" for="pick-name">What are they for?<input id="pick-name" v-model="D.draft.name" maxlength="80" placeholder="Practice dates, spring" autocomplete="off"></label>
        <label v-if="D.sets.length" class="field">Save to<select v-model="into"><option value="">A new name</option><option v-for="s in D.sets" :key="s.id" :value="s.id">{{s.name}}</option></select></label>
        <div class="acts"><button class="strong">Save</button><button type="button" @click="details">Add a time or color</button><button type="button" @click="copyPicks">Copy</button><button type="button" @click="clear">Clear</button></div></form>
      <day-panel/><set-list/></div></div>`,
};
