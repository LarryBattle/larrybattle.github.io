import { ref, computed } from '../../../shared/vue.js';
import * as S from '../state.js';
import { setText, setCount, csv, readSet, counts } from '../logic/history.js';
import { norm } from '../data/program.js';
import { show } from '../logic/units.js';
import { saveFile } from '../../../shared/files.js';
import { say } from '../../../shared/ui.js';
import { when } from './today.js';
export const HistoryView = {
  setup() {
    const n = ref(20), q = ref(''), edit = ref(null), names = computed(() => [...S.sessions.value.values()].map(x => x.name).sort((a, b) => a.localeCompare(b)));
    const list = computed(() => q.value ? S.history.value.filter(w => w.ex.some(e => norm(e.name) === norm(q.value))) : S.history.value);
    const del = w => { const copy = JSON.parse(JSON.stringify(w)); S.deleteWorkout(w.id); edit.value = null; say(`${w.title} deleted`, () => S.saveWorkout(copy)); };
    const begin = w => { edit.value = { id: w.id, ex: w.ex.map(e => ({ ...e, sets: e.sets.map(s => ({ ...s, tw: s.w === null ? '' : show(s.w, s.u), tr: s.r === null ? '' : String(s.r) })) })) }; };
    const keep = w => { const ex = edit.value.ex.map(e => ({ name: e.name, k: e.k, sets: e.sets.map(s => s.raw && !s.tw && !s.tr ? { w: s.w, r: s.r, u: s.u, d: s.d, raw: s.raw } : readSet(String(s.tw), String(s.tr), s.u, s.d)).filter(counts) })).filter(e => e.sets.length); if (!ex.length) { say('Every set is blank. Delete the workout instead.'); return; } const before = JSON.parse(JSON.stringify(w)); S.saveWorkout({ ...before, ex }); edit.value = null; say('Changes saved', () => S.saveWorkout(before)); };
    return { S, n, q, names, list, edit, del, begin, keep, when, setText, setCount, unit: S.unit, day: S.todayDay, kindOf: S.kindOf, toCsv: () => saveFile(`weights-${S.todayDay.value}.csv`, csv(S.history.value), 'text/csv') };
  },
  template: `<div><header class="day-head"><h2 tabindex="-1" data-focus>History</h2><p v-if="!S.vaultState.ready">Reading your workouts…</p><p v-else>{{S.history.value.length}} {{S.history.value.length===1?'workout':'workouts'}} on this device.</p><p v-if="S.vaultState.oldProblem" class="lb-bad">Some workouts from the old tracker could not be read this time. They are untouched, and this page will try again on your next visit.</p></header>
<div v-if="list.length||q" class="tools"><label class="inline">Show <select v-model="q"><option value="">all workouts</option><option v-for="x in names">{{x}}</option></select></label><button type="button" @click="toCsv">Save as CSV</button></div>
<p v-if="S.vaultState.ready&&!list.length" class="empty">Finished workouts appear here. <a href="#today">Go to today’s workout</a>.</p>
<ol class="log"><li v-for="w in list.slice(0,n)" :key="w.id"><header><h3>{{w.title}}</h3><p>{{when(w.day,day)}}, {{setCount(w)?setCount(w)+(setCount(w)===1?' set':' sets'):'no sets recorded'}}</p><div class="log-act"><button v-if="edit?.id!==w.id&&setCount(w)" type="button" :aria-label="'Edit '+w.title+', '+when(w.day,day)" @click="begin(w)">Edit</button><button type="button" :aria-label="'Delete '+w.title+', '+when(w.day,day)" @click="del(w)">Delete</button></div></header>
<dl v-if="edit?.id!==w.id"><template v-for="(e,i) in w.ex" :key="i"><template v-if="e.sets.some(s=>setText(s,unit)!=='done'||s.d)"><dt>{{e.name}}</dt><dd><span v-for="(s,j) in e.sets.filter(s=>s.d||s.w!==null||s.r!==null||s.raw)" :key="j">{{setText(s,unit,e.k||kindOf(e.name))}}</span></dd></template></template></dl>
<form v-else class="log-edit" @submit.prevent="keep(w)"><fieldset v-for="(e,i) in edit.ex" :key="i"><legend>{{e.name}}</legend><div v-for="(s,j) in e.sets" :key="j" class="log-set"><span>Set {{j+1}}</span><label>{{s.u}} <input v-model="s.tw" inputmode="decimal" maxlength="8" :aria-label="e.name+', set '+(j+1)+', weight in '+s.u"></label><label>reps <input v-model="s.tr" inputmode="numeric" maxlength="4" :aria-label="e.name+', set '+(j+1)+', reps'"></label></div></fieldset><p class="hint">Each set stays in the unit it was lifted in. A set left blank is removed.</p><div class="tools"><button class="solid">Save changes</button><button type="button" @click="edit=null">Cancel</button></div></form></li></ol>
<button v-if="list.length>n" type="button" class="more" @click="n+=30">Show older workouts</button></div>`,
};
