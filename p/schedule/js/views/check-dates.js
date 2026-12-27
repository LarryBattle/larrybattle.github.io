// Dates from the old Calendar Picker may be a day off. They are shown once and the person decides.
import { ref, computed } from '../../../shared/vue.js';
import { D, addSet, say } from '../state.js';
import { addDays, weekday } from '../../../shared/dates.js';
import { DAY_NAMES, showYear, listText, hits } from '../logic/rules.js';
export const CheckDates = {
  setup() {
    const shift = ref(null), name = ref('Saved dates'), later = ref(false), rep = ref(false), c = computed(() => D.check);
    const tally = n => { const k = Array(7).fill(0); for (const d of c.value.dates) k[weekday(addDays(d, n))]++; return listText(k.map((v, i) => v && `${v} ${DAY_NAMES[i]}${v > 1 ? 's' : ''}`).filter(Boolean)); };
    const move = n => c.value.dates.map(d => addDays(d, n));
    return {
      c, shift, name, later, rep, DAY_NAMES, showYear, listText, tally, move, options: [[0, 'Keep them as they are'], [1, 'Move all one day later'], [-1, 'Move all one day earlier']],
      save() {
        if (shift.value === null) return; const old = JSON.parse(JSON.stringify(D.check)), made = [addSet({ name: name.value.trim() || 'Saved dates', extra: move(shift.value) })];
        if (rep.value && old.days.length) { let start = move(shift.value)[0]; const rule = { type: 'weekly', every: 1, wkst: 0, days: old.days, start, end: '' }; made.push(addSet({ name: `Every ${listText(old.days.map(d => DAY_NAMES[d]))}`, rule, skip: old.skips.filter(d => hits(rule, d)) })); }
        D.check = null; say('Dates saved.', () => { for (const m of made) { const i = D.sets.findIndex(s => s.id === m?.id); if (i >= 0) D.sets.splice(i, 1); } D.check = old; });
      },
      drop() { const old = D.check; D.check = null; say('The old dates were left out.', () => { D.check = old; }); },
    };
  },
  template: `<section v-if="!later" class="checkd" aria-labelledby="ck-h"><h2 id="ck-h">Please check your {{c.dates.length}} saved date{{c.dates.length>1?'s':''}}</h2>
    <p>The old Calendar Picker could be one day off. In the Americas, a range was saved a day early, and “repeat every Monday” picked Tuesdays. Days you tapped one by one were right. Which of these matches what you meant?</p>
    <fieldset><legend class="lb-sr">Correction</legend><label v-for="[n,t] in options" :key="n" class="opt"><input type="radio" name="shift" :value="n" v-model="shift"><span><b>{{t}}</b><br>{{tally(n)}}</span></label></fieldset>
    <details><summary>See every date</summary><p>{{move(shift||0).map(d=>DAY_NAMES[new Date(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8),12).getDay()].slice(0,3)+' '+showYear(d)).join('; ')}}</p></details>
    <label class="field">Name for these dates<input v-model="name" maxlength="80"></label>
    <label v-if="c.days.length" class="tick"><input type="checkbox" v-model="rep">Also set up a real repeat: every {{listText(c.days.map(d=>DAY_NAMES[d]))}}</label>
    <div class="acts"><button type="button" class="strong" :disabled="shift===null" @click="save">Save these dates</button><button type="button" @click="later=true">Ask me next time</button><button type="button" @click="drop">Leave them out</button></div></section>`,
};
