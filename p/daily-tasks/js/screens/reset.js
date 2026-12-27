// Reset: four sizes, smallest first. Each asks twice, says what goes, and can be undone for a few seconds.
import { D, S, resetData, toast } from '../store.js';
const { ref, computed } = Vue;
export default {
  template: `
<div class="pad gap"><div class="top"><button class="txt" @click="S.tab='settings'">Back</button></div><h1>Reset</h1><p>Choose how much to clear. {{who}}’s version only, except the last one.</p>
  <ul class="resets"><li v-for="r in rows" :key="r.id"><h2>{{r.name}}</h2><p>{{r.goes}}</p><button :class="{go:sure===r.id}" @click="press(r)">{{sure===r.id?'Yes, '+r.yes:r.name}}</button></li></ul>
  <button @click="S.tab='settings'">Keep everything</button></div>`,
  setup() {
    const sure = ref(''); let timer; const who = computed(() => D.aud === 'kids' ? 'The Kids' : 'The Adult');
    const n = computed(() => Object.keys(D.log[D.aud]).length);
    return { sure, who,
      rows: computed(() => [
        { id: 'today', name: 'Untick today', yes: 'untick today', goes: 'Clears today’s ticks and the stars they earned. Older days stay.' },
        { id: 'history', name: 'Clear history and stars', yes: 'clear it', goes: `Clears ${n.value === 1 ? '1 day' : n.value + ' days'} of history, all stars and treats bought. Steps stay.` },
        { id: 'plan', name: 'Restore the starter steps', yes: 'replace my steps', goes: 'Replaces every step, goal and time with the starter list. History stays.' },
        { id: 'all', name: 'Erase everything', yes: 'erase it all', goes: 'Kids and Adult: steps, history, stars, treats, names and settings. The app starts again from setup.' }]),
      press(r) { clearTimeout(timer); if (sure.value !== r.id) { sure.value = r.id; timer = setTimeout(() => { sure.value = ''; }, 5000); return; } sure.value = ''; const undo = resetData(r.id); toast({ today: 'Today is unticked', history: 'History cleared', plan: 'Starter steps are back', all: 'Everything erased' }[r.id], undo); },
    };
  },
};
