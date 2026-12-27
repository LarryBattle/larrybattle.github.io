// The whole day on one page, and one box that does all the editing.
//   Add      type a sentence, or tap an idea, or paste a list
//   Change   tap a task: its sentence opens in the box. Retype it, or use the controls
//   Move     drag the handle, or type "move math to morning"
//   Remove   Remove button, or type "remove math"
import { S, D, plan, PARTS, ROOMS, IDEAS, addTask, updateTask, removeTask, moveTask, toast, label, isToday } from '../store.js';
import { parseTask, parseEdit, parseCommand, parseList, taskText, whenText, clockText, guess, DAY_NAMES } from '../parse.js';
const { ref, reactive, computed, watch, nextTick, onUnmounted } = Vue;
const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
export default {
  template: `
<div class="plan">
  <div class="pad gap page">
    <div class="top"><h1>{{kids?'My day':'Your day'}}</h1><button @click="S.tab='builder'">Build a routine</button></div>
    <section v-for="(n,p) in PARTS" :key="p" class="part" :class="{target:drag.id&&drag.part===p&&shown!==p}" :data-part="p">
      <div class="parthead"><button class="fold" :aria-expanded="shown===p" @click="shown=shown===p?'':p"><h2>{{n}}</h2><span :class="{warn:fit[p].spare<0}">{{fit[p].text}}</span></button></div>
      <template v-if="shown===p"><button class="txt num" :aria-expanded="hours===p" @click="hours=hours===p?'':p">{{plan.goals[p]}}, {{fmt(plan.times[p].start)}} to {{fmt(plan.times[p].end)}}</button>
      <div v-if="hours===p" class="hours"><label :for="'g-'+p" class="wide">Goal<input :id="'g-'+p" v-model.lazy="plan.goals[p]" maxlength="40"></label><label :for="'s-'+p">Starts<input :id="'s-'+p" type="time" :value="hhmm(plan.times[p].start)" @change="e=>setHours(p,'start',e)"></label><label :for="'e-'+p">By<input :id="'e-'+p" type="time" :value="hhmm(plan.times[p].end)" @change="e=>setHours(p,'end',e)"></label></div>
      <ul><li v-for="t in byPart[p]" :key="t.id" :data-id="t.id" :class="{held:drag.id===t.id,over:drag.id&&drag.before===t.id,sel:editing===t.id}">
        <button class="taskrow" @click="edit(t)"><b class="num when" :class="{warn:fit[p].late[t.id]}">{{fit[p].at[t.id]!=null?fmt(fit[p].at[t.id]).replace(/ .m/,''):''}}</b><span class="ic" v-html="icon(t.icon)"></span><span>{{t.name}}<small class="mute">{{details(t)}}</small></span></button>
        <button class="grip" :aria-label="'Move '+t.name+'. Arrow keys also work.'" @pointerdown="grab($event,t)" @keydown.up.prevent="nudge(t,-1)" @keydown.down.prevent="nudge(t,1)"><i></i><i></i><i></i></button></li>
        <li class="dropend" :class="{over:drag.id&&drag.part===p&&!drag.before}">{{byPart[p].length?'':'Nothing here yet'}}</li></ul></template>
    </section>
  </div>
  <form class="box" @submit.prevent="save">
    <div v-if="!S.text&&!editing" class="ideas" aria-label="Ideas"><button v-for="i in ideas" type="button" :key="i.text" @click="use(i.text)"><span class="ic" v-html="icon(i.icon)"></span>{{i.name}}</button></div>
    <div v-else-if="command" class="reads"><b>{{command.do==='remove'?'Remove “'+label(command.task)+'” from '+PARTS[command.task.part].toLowerCase():'Move “'+label(command.task)+'” to '+PARTS[command.part].toLowerCase()}}</b></div>
    <div v-else-if="!editing&&!adjust" class="reads"><span>{{draft.name?PARTS[draft.part]+', '+details(draft):'Now say what it is'}}</span><button type="button" class="txt" @click="adjust=true;field.blur()">Adjust</button></div>
    <div v-else class="tune">
      <div class="seg full" role="group" aria-label="Part of the day"><button v-for="(n,p) in PARTS" type="button" :key="p" :aria-pressed="draft.part===p" @click="set({part:p})">{{n}}</button></div>
      <div class="row even"><span class="stepper"><button type="button" aria-label="Less time" @click="set({min:Math.max(1,draft.min-(draft.min>5?5:1))})">−</button><b class="num">{{draft.min}} min</b><button type="button" aria-label="More time" @click="set({min:Math.min(600,draft.min<5?draft.min+1:draft.min+5)})">+</button></span>
        <label class="at"><input id="at" type="time" aria-label="Fixed time, optional" :value="draft.at==null?'':hhmm(draft.at)" @change="e=>set({at:e.target.value?+e.target.value.slice(0,2)*60+ +e.target.value.slice(3):null})"></label></div>
      <div class="days" role="group" aria-label="Days"><button v-for="(d,i) in DAY_NAMES" type="button" :key="d" :aria-label="d" :aria-pressed="!draft.on&&(!draft.days||draft.days.includes(i))" @click="flipDay(i)">{{d.slice(0,2)}}</button></div>
      <details><summary>More</summary><div class="row even"><label for="room">Room<select id="room" v-model="draft.room" @change="own.room=1"><option v-for="(n,r) in ROOMS" :value="r">{{n}}</option></select></label><label class="tick"><input id="opt" type="checkbox" v-model="draft.opt" :disabled="draft.must">OK to skip</label><label class="tick"><input id="must" type="checkbox" v-model="draft.must" @change="draft.must&&(draft.opt=false)">Always ask, like medicine</label></div></details>
      <p v-if="draft.on" class="mute">Just once, {{whenText(draft).replace('once, ','')}}.</p>
    </div>
    <div class="line"><input id="say-it" ref="field" v-model="S.text" enterkeyhint="done" autocomplete="off" maxlength="160" :aria-label="editing?'Change this task':'Add a task'" placeholder="Piano at 4 for 20 min" @paste="paste"><button class="go" :disabled="!command&&!draft.name">{{command?(command.do==='remove'?'Remove':'Move'):editing?'Save':'Add'}}</button></div>
    <div v-if="S.text||editing" class="row under"><button v-if="editing" type="button" class="txt" @click="removeTask(editing);clear()">Remove this</button><button type="button" class="txt" @click="clear">Cancel</button></div>
  </form>
</div>`,
  setup() {
    const field = ref(null), editing = ref(''), adjust = ref(false), hours = ref(''), shown = ref(S.part), own = reactive({});
    const blank = () => ({ name: '', part: S.part, min: 10, at: null, days: null, on: null, room: 'bed', icon: 'star', opt: false, must: false });
    const draft = reactive(blank());
    const task = computed(() => plan.value.tasks.find(t => t.id === editing.value));
    const byPart = computed(() => Object.fromEntries(Object.keys(PARTS).map(p => [p, plan.value.tasks.filter(t => t.part === p)])));
    const command = computed(() => editing.value ? null : parseCommand(S.text, plan.value.tasks));

    // The planner: runs through today's steps in order to say when each one lands and whether it all fits.
    const fit = computed(() => Object.fromEntries(Object.keys(PARTS).map(p => {
      const w = plan.value.times[p], at = {}, late = {}; let now = w.start, n = 0;
      for (const t of byPart.value[p].filter(isToday)) { if (t.at != null) { if (t.at < now) late[t.id] = true; else now = t.at; } at[t.id] = now; now += t.min; n++; }
      const spare = w.end - now, c = byPart.value[p].length;
      return [p, { at, late, spare, text: !c ? 'Empty' : `${n} today, ` + (spare < 0 ? `${-spare} min too long` : spare >= 120 ? `${Math.floor(spare / 60)} h free` : `${spare} min free`) }];
    })));

    // Words win over controls only for what the words actually mention.
    const read = () => {
      const r = editing.value && task.value ? parseEdit(S.text, task.value, plan.value.times, new Date(S.now)) : parseTask(S.text, plan.value.times, new Date(S.now));
      draft.name = r.name;
      if (!editing.value) for (const k of ['part', 'min', 'at', 'days', 'on']) if (!own[k]) draft[k] = blank()[k];
      for (const k of ['part', 'min', 'at', 'days', 'on']) if (k in r) { draft[k] = r[k]; if (k === 'days') draft.on = null; if (k === 'on') draft.days = null; }
      const g = guess(r.name), same = task.value?.name === r.name;
      if (!same) { draft.icon = g.icon; if (!own.room) draft.room = g.room; if (g.icon === 'med' && !editing.value) draft.must = true; }
    };
    watch(() => S.text, read);
    // A control changes the draft, then rewrites the sentence to match, so both always agree.
    const set = fields => {
      Object.assign(draft, fields); Object.keys(fields).forEach(k => { own[k] = 1; });
      if (fields.part && draft.at != null) { const w = plan.value.times[fields.part]; if (draft.at < w.start - 60 || draft.at > w.end + 60) draft.at = null; }
      const keep = { ...draft }; S.text = taskText(draft); nextTick(() => Object.assign(draft, keep));
    };
    const flipDay = i => { const now = draft.days ?? (draft.on ? [] : [0, 1, 2, 3, 4, 5, 6]), next = now.includes(i) ? now.filter(d => d !== i) : [...now, i].sort(); if (next.length) set({ days: next.length === 7 ? null : next, on: null }); };
    const clear = () => { editing.value = ''; adjust.value = false; S.text = ''; Object.keys(own).forEach(k => delete own[k]); Object.assign(draft, blank()); field.value?.blur(); };
    const edit = t => { if (editing.value === t.id) return clear(); editing.value = t.id; Object.keys(own).forEach(k => delete own[k]); const keep = { ...blank(), ...t }; Object.assign(draft, keep); S.text = taskText(t); nextTick(() => { Object.assign(draft, keep); document.querySelector(`[data-id="${t.id}"]`)?.scrollIntoView({ block: 'nearest' }); }); };
    const save = () => {
      if (command.value) { const c = command.value; c.do === 'remove' ? removeTask(c.task.id) : moveTask(c.task.id, c.part); return clear(); }
      if (!draft.name) return;
      const fields = { ...draft };
      if (editing.value) toast('Saved ' + draft.name, updateTask(editing.value, fields));
      else { const t = addTask(fields); shown.value = t.part; toast(`Added to ${PARTS[t.part].toLowerCase()}`, () => { plan.value.tasks = plan.value.tasks.filter(x => x.id !== t.id); }); nextTick(() => document.querySelector(`[data-id="${t.id}"]`)?.scrollIntoView({ block: 'center' })); }
      clear();
    };
    const paste = e => {
      const text = e.clipboardData?.getData('text') ?? ''; if (!/\n./.test(text.trim())) return; e.preventDefault();
      const added = parseList(text, plan.value.times, new Date(S.now)).map(f => { const c = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined)); return addTask({ ...guess(c.name), ...c }); });
      toast(added.length + ' added', () => { const ids = added.map(t => t.id); plan.value.tasks = plan.value.tasks.filter(t => !ids.includes(t.id)); });
    };

    // Dragging: nothing moves until the finger lifts, so the list never jumps underneath it.
    const drag = reactive({ id: '', part: '', before: '' }); let y = 0, x = 0, frame;
    const aim = () => {
      const el = document.elementFromPoint(x, y), row = el?.closest?.('[data-id]'), part = el?.closest?.('[data-part]')?.dataset.part;
      if (part) { drag.part = part; drag.before = ''; if (row) { const b = row.getBoundingClientRect(), list = byPart.value[part], i = list.findIndex(t => t.id === row.dataset.id); drag.before = y < b.top + b.height / 2 ? row.dataset.id : list[i + 1]?.id ?? ''; } else if (el.closest('.parthead')) drag.before = shown.value === part ? byPart.value[part][0]?.id ?? '' : byPart.value[part].find(t => t.last)?.id ?? ''; }
      const box = document.querySelector('main'), edge = box.getBoundingClientRect(), low = document.querySelector('.box').getBoundingClientRect().top;
      if (y < edge.top + 60) box.scrollTop -= 9; else if (y > low - 50) box.scrollTop += 9;
      frame = requestAnimationFrame(aim);
    };
    const move = e => { x = Math.min(e.clientX, innerWidth - 60); y = e.clientY; };
    const drop = e => { stop(); if (e.type === 'pointerup' && drag.part) moveTask(drag.id, drag.part, drag.before); drag.id = drag.part = drag.before = ''; };
    const stop = () => { cancelAnimationFrame(frame); removeEventListener('pointermove', move); removeEventListener('pointerup', drop); removeEventListener('pointercancel', drop); };
    const grab = (e, t) => { if (e.button) return; clear(); S.toast = null; drag.id = t.id; move(e); addEventListener('pointermove', move); addEventListener('pointerup', drop); addEventListener('pointercancel', drop); aim(); };
    onUnmounted(() => { stop(); S.text = ''; });
    const nudge = (t, by) => { const l = byPart.value[t.part], i = l.indexOf(t), order = Object.keys(PARTS), p = order.indexOf(t.part);
      if (l[i + by]) moveTask(t.id, t.part, by < 0 ? l[i - 1].id : l[i + 2]?.id); else if (order[p + by]) moveTask(t.id, order[p + by], by > 0 ? byPart.value[order[p + 1]][0]?.id : undefined);
      nextTick(() => document.querySelector(`[data-id="${t.id}"] .grip`)?.focus()); };

    if (S.text) read();
    return {
      field, editing, adjust, hours, shown, fit, draft, own, byPart, command, drag, set, flipDay, clear, edit, save, paste, grab, nudge, removeTask, hhmm, DAY_NAMES, whenText,
      details: t => [t.at != null && clockText(t.at), t.min + ' min', whenText(t).replace(/^on /, ''), t.opt && 'OK to skip', t.must && 'always asks'].filter(Boolean).join(', '),
      ideas: computed(() => IDEAS[D.aud].map(text => { const r = parseTask(text, plan.value.times, new Date(S.now)); return { text, name: r.name, icon: guess(r.name).icon }; }).filter(i => !plan.value.tasks.some(t => t.name === i.name))),
      use: text => { S.text = text; },
      setHours(p, which, e) { const [h, m] = e.target.value.split(':').map(Number), v = h * 60 + m, w = plan.value.times[p]; if (!Number.isFinite(v) || (which === 'start' ? v >= w.end : v <= w.start)) { e.target.value = hhmm(w[which]); return toast('The end has to be after the start'); } w[which] = v; },
    };
  },
};
