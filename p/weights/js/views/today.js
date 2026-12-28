import { ref, computed, watch, nextTick } from '../../../shared/vue.js';
import * as S from '../state.js';
import { cards as cardsOf, rows as rowsOf, offer, has, filled, started, bad } from '../logic/draft.js';
import { stepFor, cleanRule } from '../logic/suggest.js';
import { setText, setCount, measure, isBody, metric, chartKind } from '../logic/history.js';
import { parse, parseReps, tidy } from '../logic/units.js';
import { reps, norm } from '../data/program.js';
import { fmt, addDays } from '../../../shared/dates.js';
import { animate, reveal } from '../../../shared/motion.js';
import { say, ModalBox } from '../../../shared/ui.js';
import { PlateHelper } from './plates.js';
import { Unit03 } from './unit03.js';
export const when = (d, today) => !d ? 'no date' : d === today ? 'today' : d === addDays(today, -1) ? 'yesterday' : fmt(d, { weekday: 'short', month: 'short', day: 'numeric', ...(d.slice(0, 4) !== today.slice(0, 4) ? { year: 'numeric' } : {}) });
/** Set counter drawn as a loaded bar: one plate per finished set. */
const SetBar = { props: { done: Number, of: Number }, template: `<svg class="setbar" :viewBox="'0 0 '+(of*9+26)+' 26'" :style="{width:(of*9+26)+'px'}" aria-hidden="true"><path :d="'M0 11h12v-4h4v4h'+(of*9+8)+'v4H16v4h-4v-4H0z'" fill="var(--steel)"/><rect v-for="i in of" :key="i" :x="10+i*9" y="2" width="7" height="22" rx="2" :class="i<=done?'on':'off'"/></svg>` };
export const TodayView = {
  components: { SetBar, ModalBox, PlateHelper, Unit03 }, emits: ['share'],
  setup() {
    const { data, unit, todayDay, history } = S, id = S.currentId, draft = computed(() => data.drafts[id.value] ?? null), day = computed(() => S.dayOf(id.value));
    const cards = computed(() => cardsOf(day.value, draft.value).map(c => { const r = rowsOf(c, unit.value), t = S.target(c.ex), past = S.sessionsOf(c.ex.name)[0]; return { ...c, rows: r, t, past, done: r.filter(s => s.d).length, any: r.some(has) }; }));
    const isOn = computed(() => started(draft.value)), late = computed(() => isOn.value && draft.value.day !== todayDay.value), doneToday = computed(() => history.value.filter(w => w.day === todayDay.value && setCount(w)));
    const last = computed(() => history.value.find(w => w.day && setCount(w)));
    const total = computed(() => cards.value.reduce((n, c) => n + c.rows.filter(has).length, 0));
    // Which exercise and set are open. Kept in the draft too, so a refresh comes back to the same place.
    const at = ref({ key: null, i: 0 }), firstOpen = c => { const i = c.rows.findIndex(s => !s.d); return i < 0 ? c.rows.length - 1 : i; };
    const place = () => { const a = draft.value?.at, c = cards.value.find(x => x.key === a?.key) ?? cards.value.find(x => x.done < x.rows.length) ?? cards.value[0]; at.value = c ? { key: c.key, i: a?.key === c.key && a.i < c.rows.length ? a.i : Math.max(0, firstOpen(c)) } : { key: null, i: 0 }; };
    watch(id, place, { immediate: true }); watch(() => cards.value.map(c => c.key).join('|'), () => { if (at.value.key && !cards.value.some(c => c.key === at.value.key)) place(); });
    const go = (key, i) => { at.value = { key, i }; const d = data.drafts[id.value]; if (d) { d.at = { key, i }; S.save(); } };
    const toggle = c => at.value.key === c.key ? go(null, 0) : go(c.key, Math.max(0, firstOpen(c)));
    const type = (c, i, f, e) => S.type(id.value, c, i, f, e.target.value, f === 'w' ? setUnit(c, i) : '');
    const hint = (c, i) => offer(c.rows, i, c.t).w;
    const hasWeight = (c, s) => c.ex.kind !== 'body' || s.w !== '' || c.t.w > 0, setUnit = (c, i) => c.rows[i].w !== '' ? c.rows[i].u : unit.value;
    function bump(c, i, f, dir) {
      const s = c.rows[i], cur = f === 'w' ? parse(s.w) : parseReps(s.r); if (cur === undefined) return;
      const step = f === 'w' ? stepFor(c.ex, cleanRule(data.settings.rule), setUnit(c, i)) : 1, base = f === 'w' ? parse(offer(c.rows, i, c.t).w) : c.t.r;
      const v = cur === null ? (base ?? (c.ex.kind === 'bar' ? data.settings.bar[unit.value] : step)) : Math.max(0, tidy(cur + dir * step)); const u = f === 'w' ? setUnit(c, i) : ''; S.type(id.value, c, i, f, String(Math.min(f === 'w' ? 9999 : 999, v)), u);
    }
    const live = ref('');
    const demo = ref({weight:20, reps:8, unit:unit.value}), sample = ref(null);
    const review = computed(() => cards.value.flatMap(c => c.rows.flatMap((s,i) => filled(s) ? [{key:c.key, name:c.ex.name, i}] : [])));
    async function inspect(row) {
      go(row.key,row.i); await nextTick();
      const button = document.getElementById('set-done'); button?.focus({preventScroll:true}); if (button) reveal(button);
    }
    async function tickSet(c, i) {
      const on = !c.rows[i].d; S.wakeAudio(); S.setDone(id.value, c, i, on); const now = cards.value.find(x => x.key === c.key); await nextTick();
      if (!on) {
        animate(document.querySelectorAll(`[data-card="${CSS.escape(c.key)}"] .setbar rect`)[now.done], [{opacity:.1}, {opacity:1}], 180);
        live.value = `Set ${i + 1} is no longer ticked.`; return; }
      if (data.settings.rest.auto) S.startRest(c.ex.rest, c.ex.name);
      animate(document.querySelectorAll(`[data-card="${CSS.escape(c.key)}"] .setbar .on`)[now.done - 1], [{ transform: 'translateX(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260);
      const s = now.rows[i], next = now.rows.findIndex(x => !x.d), nc = next >= 0 ? now : cards.value.find(x => x.rows.some(y => !y.d)); live.value = `Set ${i + 1} saved: ${say1(now, s)}. ${nc ? (nc === now ? '' : 'Next: ' + nc.ex.name) : 'Every set is ticked.'}`;
      if (!nc) return; go(nc.key, nc === now ? next : firstOpen(nc)); await nextTick(); const b = document.getElementById('set-done'); b?.focus({ preventScroll: true });
      animate(b?.closest('li'), [{boxShadow:'inset 0 0 0 2px var(--signal)'}, {boxShadow:'inset 0 0 0 2px transparent'}], 650);
      const r = b?.getBoundingClientRect(); if (r && (r.bottom > innerHeight - 150 || r.top < 60)) reveal(b);
    }
    const say1 = (c, s) => `${s.w !== '' ? s.w + ' ' + s.u + ' × ' : ''}${s.r !== '' ? s.r + ' reps' : 'done'}`;
    const useTarget = c => { S.fillFrom(id.value, c, c.rows.map(() => ({ w: c.t.w || c.ex.kind === 'added' ? c.t.w : null, r: c.t.r, u: c.t.u }))); live.value = 'Targets filled in. Tick each set as you do it.'; };
    const useLast = c => { S.fillFrom(id.value, c, c.past.sets.filter(s => !s.raw)); live.value = 'Filled in from last time. Tick each set as you do it.'; };
    const pick = d => { S.picked.value = d; }, plates = ref(null);
    const summary = ref(null), doneBox = ref(null);
    async function finish() {
      const before = S.sessions.value, skipped = S.leftOut(id.value), r = S.finish(id.value); if (!r) { say('Nothing is recorded yet. Tick or type a set first.'); return; }
      const best = r.w.ex.map(e => { const all = S.sessions.value.get(norm(e.name))?.sessions ?? [], k = chartKind(all, e.k || S.kindOf(e.name)), m = measure({ id: r.w.id, day: r.w.day, sets: e.sets }, k, unit.value), old = before.get(norm(e.name))?.sessions; if (!old || m.best === null) return null; const top = Math.max(-1, ...old.map(s => measure(s, k, unit.value).best ?? -1)); return top > 0 && m.best > top + .05 ? { name: e.name, text: `${metric(k, unit.value).best.toLowerCase()}, ${Math.round(m.best * 10) / 10} ${metric(k, unit.value).bu}` } : null; }).filter(Boolean);
      summary.value = { id: r.w.id, title: r.w.title, sets: setCount(r.w), best, skipped }; say('Workout saved', () => { r.undo(); summary.value = null; }); await nextTick(); doneBox.value?.focus();
    }
    const drop = () => { const back = S.discard(id.value); S.picked.value = ''; place(); say('Workout discarded', () => { back(); place(); }); };
    watch(todayDay, () => { summary.value = null; }); // Yesterday's summary has had its moment.
    watch(history, h => { if (summary.value && !h.some(w => w.id === summary.value.id)) summary.value = null; });
    return { demo, sample, review, inspect, S, data, unit, todayDay, id, day, draft, cards, isOn, late, doneToday, last, total, at, go, toggle, type, hint, hasWeight, setUnit, bump, tickSet, useTarget, useLast, pick, plates, summary, doneBox, finish, drop, live, when, reps, setText, filled, has, bad, isBody, say1, addSet: c => { S.moreSets(id.value, c, c.rows.length + 1); go(c.key, c.rows.length); } };
  },
  template: `<div>
<section v-if="summary" ref="doneBox" class="done-box" tabindex="-1" aria-labelledby="done-h"><unit03 crop :scene="false" :level="S.unitArmor.value.level"/><div><h2 id="done-h">{{summary.title}} is saved</h2><p>{{summary.sets}} {{summary.sets===1?'set':'sets'}} recorded.<template v-if="summary.skipped">{{' '+summary.skipped}} filled in but never ticked {{summary.skipped===1?'was':'were'}} left out.</template></p><ul v-if="summary.best.length"><li v-for="b in summary.best"><b>New best on {{b.name}}:</b> {{b.text}}</li></ul><p><a href="#progress">See your progress</a></p></div></section>
<header class="day-head"><p class="kicker">{{late?'Started '+when(draft.day,todayDay):isOn?'In progress':summary||doneToday.length?'Next, whenever you are ready':'Next workout'}}</p><h2 tabindex="-1" data-focus>{{day?.name||draft?.title||'No workout yet'}}</h2>
<p v-if="late">This one is still open and will be saved under {{when(draft.day,todayDay)}}. Finish it, or carry on.</p><p v-else-if="!isOn&&last">Last recorded: {{last.title}}, {{when(last.day,todayDay)}}.</p><p v-else-if="!isOn&&S.vaultState.ready">Log each set and compare it with your last workout. Tap a set to enter what you lifted.</p></header>
<details v-if="!last&&!isOn&&S.vaultState.ready" class="lift"><summary style="padding:.8rem;cursor:pointer">Compare workouts or try a practice set</summary>
  <div style="padding:0 1rem 1rem">
    <p v-for="d in data.program.days" :key="d.id"><b>{{d.name}}</b> · {{d.ex.map(e=>e.name).join(', ')}}</p>
    <form @submit.prevent="sample={...demo}">
      <p>Practice bench press · nothing goes into your workout log.</p>
      <label>Weight <input style="width:6em" required type="number" min="0" max="9999" step="any" v-model.number="demo.weight"></label>
      <select v-model="demo.unit" aria-label="Practice unit"><option>kg</option><option>lb</option></select>
      <label> Reps <input style="width:5em" required type="number" min="1" max="999" v-model.number="demo.reps"></label>
      <button type="submit">Try logging</button>
      <p role="status" v-if="sample"><b>History preview</b> · Bench press · {{sample.weight}} {{sample.unit}} × {{sample.reps}} reps</p>
    </form>
  </div>
</details>
<nav class="days" aria-label="Choose a workout"><button v-for="d in data.program.days" :key="d.id" type="button" :aria-pressed="d.id===id" @click="pick(d.id)">{{d.name}}<span v-if="S.started(data.drafts[d.id])" class="open-tag">open</span></button><button v-for="d in S.strays.value" :key="d.id" type="button" :aria-pressed="d.id===id" @click="pick(d.id)">{{d.name}}<span class="open-tag">open</span></button></nav>
<p v-if="!cards.length" class="empty">This day has no exercises. <a href="#program">Add some in the program</a>.</p>
<ol class="lifts"><li v-for="c in cards" :key="c.key" class="lift" :class="{open:at.key===c.key}" :data-card="c.key">
<h3><button type="button" class="lift-top" :aria-expanded="at.key===c.key" @click="toggle(c)"><span class="lift-name">{{c.ex.name}}</span><span class="lift-goal">{{c.extra?'not in the program now':c.ex.sets+' × '+reps(c.ex)}}</span><set-bar :done="c.done" :of="c.rows.length"/><span class="lift-n">{{c.done}} of {{c.rows.length}}<span class="lb-sr"> sets done</span></span></button></h3>
<div v-if="at.key===c.key" class="lift-in"><div class="advice"><p class="aim"><span>Target</span> <b v-if="c.t.w===null">{{c.t.r}} reps</b><b v-else-if="isBody(c.ex.kind)">{{c.t.w?'+'+c.t.w+' '+c.t.u+' × ':''}}{{c.t.r}} reps</b><b v-else>{{c.t.w}} {{c.t.u}} × {{c.t.r}}</b></p><p>{{c.t.why}}</p>
<p v-if="c.past" class="past">{{when(c.past.day,todayDay).replace(/^./,x=>x.toUpperCase())}}: <span v-for="(s,i) in c.past.sets" :key="i">{{setText(s,unit,c.ex.kind)}}{{i<c.past.sets.length-1?', ':''}}</span></p></div>
 <div v-if="c.past||c.t.w!==null" class="tools"><button v-if="c.past" type="button" @click="useLast(c)">Fill from last time</button><button v-if="c.t.w!==null" type="button" @click="useTarget(c)">Fill with target</button></div>
<ol class="sets"><li v-for="(s,i) in c.rows" :key="i" :class="{now:at.i===i,did:s.d}">
<button v-if="at.i!==i" type="button" class="set-row" @click="go(c.key,i)"><span class="set-n">Set {{i+1}}</span><span class="set-v" :class="{ghost:!has(s)}">{{has(s)||filled(s)?say1(c,s):'tap to enter'}}</span><span class="set-s">{{s.d?'✓ Done':filled(s)?'Draft · tick to count':has(s)?'Logged':''}}</span></button>
<div v-else class="set-edit" role="group" :aria-label="'Set '+(i+1)"><p class="set-n">Set {{i+1}} <span v-if="s.d">✓ Done</span><span v-else-if="has(s)">saved</span></p><div class="dials">
<div v-if="hasWeight(c,s)" class="dial"><label :for="'w'+i">{{isBody(c.ex.kind)?'Added weight':'Weight'}}, {{setUnit(c,i)}}</label><div><button type="button" :aria-label="'Less weight, set '+(i+1)" @click="bump(c,i,'w',-1)">−</button><input :id="'w'+i" :value="s.w" :placeholder="hint(c,i)" inputmode="decimal" autocomplete="off" maxlength="8" :aria-invalid="bad(s).w||null" :class="{pre:s.f}" @input="type(c,i,'w',$event)" @focus="$event.target.select()"><button type="button" :aria-label="'More weight, set '+(i+1)" @click="bump(c,i,'w',1)">+</button></div></div>
<div class="dial"><label :for="'r'+i">Reps{{c.ex.each?', each side':''}}</label><div><button type="button" :aria-label="'Fewer reps, set '+(i+1)" @click="bump(c,i,'r',-1)">−</button><input :id="'r'+i" :value="s.r" :placeholder="c.t.r" inputmode="numeric" autocomplete="off" maxlength="4" :aria-invalid="bad(s).r||null" :class="{pre:s.f}" @input="type(c,i,'r',$event)" @focus="$event.target.select()"><button type="button" :aria-label="'More reps, set '+(i+1)" @click="bump(c,i,'r',1)">+</button></div></div></div>
<p v-if="bad(s).w||bad(s).r" class="lb-bad">{{bad(s).w?'That weight':'Those reps'}} can’t be read as a number. It will be kept as typed.</p>
<p v-if="filled(s)">Draft · tick or edit this set to count it.</p>
<button id="set-done" type="button" class="big" :class="{undo:s.d}" @click="tickSet(c,i)">{{s.d?'Untick set '+(i+1):'Set '+(i+1)+' done'}}</button></div></li></ol>
<div class="tools"><button type="button" @click="addSet(c)">Add a set</button><button v-if="c.ex.kind==='bar'" type="button" @click="plates={w:c.rows[at.i]?.w||c.t.w||'',name:c.ex.name}">Plates and warm-up</button></div></div></li></ol>
<details v-if="review.length" class="lift" style="padding:1rem"><summary>{{review.length}} draft sets will be left out · review</summary>
  <button type="button" v-for="row in review" :key="row.key+':'+row.i" @click="inspect(row)">{{row.name}} · set {{row.i+1}}</button>
</details>
<div v-if="cards.length||isOn" class="finish"><button type="button" class="big dark" @click="finish">Finish workout</button><p v-if="isOn">{{total}} {{total===1?'set':'sets'}} saved so far. Nothing is lost if you close this page.</p><button v-if="isOn" type="button" class="link" @click="drop">Discard this workout</button></div>
<p class="lb-sr" role="status">{{live}}</p>
<modal-box :open="!!plates" title="Plates and warm-up" @update:open="plates=null"><p v-if="plates?.name">{{plates.name}}</p><plate-helper :start="plates?.w"/></modal-box></div>`,
};
