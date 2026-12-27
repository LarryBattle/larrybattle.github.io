import { ref, reactive, computed } from '../../../shared/vue.js';
import { D, ui, GOALS, addTask, removeTask, tick, say } from '../state.js';
import { addMonths, isDay } from '../../../shared/dates.js';
import { show, showMonth } from '../logic/rules.js';
export const TasksView = {
  setup() {
    const text = reactive({}), editing = ref(''), newCat = ref('');
    const list = computed(() => D.tasks.filter(t => t.month === ui.month)), cats = computed(() => { const other = list.value.some(t => !D.categories.includes(t.cat)); return [...D.categories, ...(other || !D.categories.length ? [''] : [])]; });
    const inCat = c => list.value.filter(t => c ? t.cat === c : !D.categories.includes(t.cat)).sort((a, b) => (a.day || '9').localeCompare(b.day || '9'));
    const older = computed(() => D.tasks.filter(t => !t.done && t.month < ui.month && !(t.day >= ui.today)));
    const putCats = (next, msg) => { const old = [...D.categories]; D.categories = next; say(msg, () => { D.categories = old; }); };
    return {
      D, ui, GOALS, text, editing, newCat, list, cats, inCat, older, tick, removeTask, show, showMonth, move: n => { ui.month = addMonths(ui.month + '-01', n).slice(0, 7); },
      add(c) { if (addTask({ text: text[c] ?? '', cat: c, month: ui.month })) text[c] = ''; }, setDay(t, d) { t.day = isDay(d) ? d : ''; if (t.day) t.month = t.day.slice(0, 7); }, later(t) { const old = [t.month, t.day]; t.month = addMonths(t.month + '-01', 1).slice(0, 7); t.day = ''; editing.value = ''; say(`Moved to ${showMonth(t.month)}.`, () => { [t.month, t.day] = old; }); },
      bring() { const moved = older.value.map(t => [t, t.month, t.day]); for (const [t] of moved) { t.month = ui.month; t.day = ''; } say(`${moved.length} brought over.`, () => { for (const [t, m, d] of moved) { t.month = m; t.day = d; } }); },
      preset(k) { if (k) putCats([...GOALS[k][1]], 'Categories changed.'); }, addCat() { const n = newCat.value.trim(); if (n && !D.categories.includes(n)) D.categories.push(n); newCat.value = ''; }, drop: c => putCats(D.categories.filter(x => x !== c), `${c} removed. Its tasks are kept under Other.`),
      rename(c, e) { const n = e.target.value.trim(); if (!n || D.categories.includes(n)) { e.target.value = c; return; } D.categories[D.categories.indexOf(c)] = n; for (const t of D.tasks) if (t.cat === c) t.cat = n; },
    };
  },
  template: `<div class="page"><div class="bar"><button type="button" class="round" aria-label="Previous month" @click="move(-1)">‹</button><h2 tabindex="-1" aria-live="polite">Tasks for {{showMonth(ui.month)}}</h2><button type="button" class="round" aria-label="Next month" @click="move(1)">›</button></div>
    <p>{{list.length?list.filter(t=>t.done).length+' of '+list.length+' done.':'What would make this a good month? Add a goal or two under each heading.'}}</p>
    <p v-if="older.length&&ui.month>=ui.today.slice(0,7)" class="banner">{{older.length}} unfinished from earlier months. <button type="button" class="text" @click="bring">Bring {{older.length>1?'them':'it'}} into this month</button></p>
    <div class="catgrid"><section v-for="c in cats" :key="c" class="card"><h3>{{c||'Other'}}</h3><ul class="plain checks"><li v-for="t in inCat(c)" :key="t.id"><label><input type="checkbox" :checked="t.done" @change="tick(t)"><span :class="{done:t.done}">{{t.text}} <small v-if="t.day">{{show(t.day)}}</small></span></label><button type="button" class="text" :aria-expanded="editing===t.id" @click="editing=editing===t.id?'':t.id">Edit<span class="lb-sr"> {{t.text}}</span></button>
        <div v-if="editing===t.id" class="edit"><label class="field">Task<input :value="t.text" maxlength="300" @change="$event.target.value.trim()?t.text=$event.target.value.trim():$event.target.value=t.text"></label><div class="two"><label class="field">Day <small>(optional)</small><input type="date" :value="t.day" @change="setDay(t,$event.target.value)"></label><label class="field">Category<select v-model="t.cat"><option v-for="k in D.categories" :key="k">{{k}}</option><option value="">Other</option></select></label></div><div class="acts"><button type="button" @click="editing=''">Close</button><button type="button" @click="later(t)">Next month</button><button type="button" @click="removeTask(t)">Delete</button></div></div></li></ul>
      <form class="add" @submit.prevent="add(c)"><label class="lb-sr" :for="'t-'+c">Add a task to {{c||'Other'}}</label><input :id="'t-'+c" v-model="text[c]" maxlength="300" placeholder="Add a task" autocomplete="off"><button>Add</button></form></section></div>
    <details class="card"><summary>Change the categories</summary><label class="field">Start from a set<select @change="preset($event.target.value);$event.target.value=''"><option value="">Choose…</option><option v-for="(g,k) in GOALS" :key="k" :value="k">{{g[0]}}: {{g[1].join(', ')}}</option></select></label>
      <ul class="cats"><li v-for="c in D.categories" :key="c"><input :value="c" :aria-label="'Rename '+c" maxlength="40" @change="rename(c,$event)"><button type="button" class="text" @click="drop(c)">Remove<span class="lb-sr"> {{c}}</span></button></li></ul><form class="add" @submit.prevent="addCat"><label class="lb-sr" for="newcat">New category</label><input id="newcat" v-model="newCat" maxlength="40" placeholder="New category"><button>Add</button></form></details></div>`,
};
