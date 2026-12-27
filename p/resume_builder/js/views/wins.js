import { computed, ref, reactive, nextTick } from '../../../shared/vue.js';
import { D, cur, title } from '../state.js';
import { SECTIONS, KEYS, bullet, entryName, uid } from '../model.js';
import { Sato } from '../sato.js';
import { FieldBox } from '../parts.js';
import { say } from '../../../shared/ui.js';
import { today, fmt, addMonths, weekday, addDays } from '../../../shared/dates.js';
import { saveCalendar } from '../../../shared/remind.js';
export default {
  components: { Sato, FieldBox },
  setup() {
    const date = ref(today()), to = reactive({}), targets = computed(() => KEYS.filter(k => SECTIONS[k].bullets).flatMap(k => cur.value.resume[k].map(e => ({ id: e.id, e, name: entryName(k, e) }))));
    let first = addMonths(today(), 6); while ([0, 6].includes(weekday(first))) first = addDays(first, 1);
    return {
      D, cur, title, fmt, date, to, targets, first, list: computed(() => [...D.wins].sort((a, b) => b.date.localeCompare(a.date))),
      add() { const text = D.winDraft.trim(); if (!text) return; D.wins.push({ id: uid(), text, date: date.value || today(), used: [] }); D.winDraft = ''; date.value = today(); say('Saved to your log.'); nextTick(() => document.querySelector('#win textarea')?.focus()); },
      use(w) { const t = targets.value.find(t => t.id === to[w.id]) ?? targets.value[0]; if (!t) return; const b = bullet(w.text), id = cur.value.id; t.e.bullets.push(b); const added = !w.used.includes(id); if (added) w.used.push(id); say(`Added to ${t.name}.`, () => { t.e.bullets.splice(t.e.bullets.findIndex(x => x.id === b.id), 1); if (added) w.used.splice(w.used.indexOf(id), 1); }); },
      remove(w) { const i = D.wins.indexOf(w); D.wins.splice(i, 1); say('Removed.', () => D.wins.splice(i, 0, w)); },
      remind() { saveCalendar('Résumé review', [{ uid: 'cleancopy-review', title: 'Look over my résumé', date: first, rrule: 'FREQ=MONTHLY;INTERVAL=6', notes: 'Add what you finished since last time: https://larrybattle.me/p/resume_builder/#wins' }]); say('Calendar file saved. Open it to add the reminder.'); },
    };
  },
  template: `<section aria-labelledby="t-wins"><h2 id="t-wins" class="plate" tabindex="-1">Wins</h2>
  <div v-if="!D.wins.length" class="sato"><Sato mood="note"/><div class="say"><p><b>Write it down while you remember the number.</b> When you next need a résumé, pull it in from here.</p></div></div>
  <form id="win" class="panel plainp" @submit.prevent="add"><h3>Log something you did</h3><label class="f"><span>What happened</span><textarea rows="2" v-model="D.winDraft" placeholder="Moved 400 orders to the new system in one weekend"></textarea></label><div class="lb-row end"><field-box v-model="date" type="date" label="When"/><button type="submit" class="btn red" :disabled="!D.winDraft.trim()">Save it</button></div></form>
  <div v-if="D.wins.length" class="panel plainp"><h3>Your log</h3><p class="lb-small">Adding a win puts it on the résumé that is open now: {{title(cur)}}.</p><ul class="wins"><li v-for="w in list" :key="w.id"><p>{{w.text}}</p><small>{{fmt(w.date,{month:'short',day:'numeric',year:'numeric'})}}<template v-if="w.used.includes(cur.id)">, on this résumé</template></small>
    <div class="lb-row"><template v-if="targets.length"><label><span class="lb-sr">Add “{{w.text.slice(0,40)}}” to</span><select v-model="to[w.id]"><option :value="undefined">{{targets[0].name}}</option><option v-for="t in targets.slice(1)" :key="t.id" :value="t.id">{{t.name}}</option></select></label><button type="button" @click="use(w)">Add as a bullet</button></template><span v-else class="lb-small">Add a role under Write to use this.</span><button type="button" class="lb-quiet" :aria-label="'Remove win: '+w.text.slice(0,40)" @click="remove(w)">Remove</button></div></li></ul></div>
  <div class="panel plainp"><h3>A nudge from your own calendar</h3><p>A calendar file with one all-day event every six months, starting {{fmt(first,{month:'long',day:'numeric',year:'numeric'})}}. Delete it from your calendar whenever you like.</p><button type="button" class="btn" @click="remind">Save calendar file</button></div></section>`,
};
