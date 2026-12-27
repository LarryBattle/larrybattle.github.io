import { computed } from '../../../shared/vue.js';
import { D, store, go, shared, playChallenge, playPack } from '../state.js';
import { newId } from '../logic/game.js';
import { ALL_PRIZES } from '../logic/game.js';
import { DataBox, say } from '../../../shared/ui.js';
import { today, fmt } from '../../../shared/dates.js';
import { Review } from './common.js';
export const ResultsView = {
  components: { DataBox, Review },
  setup: () => ({ D, store, fmt, shelf: computed(() => ALL_PRIZES.filter(p => D.results.some(r => r.prize === p))), all: ALL_PRIZES.length, drop(i) { const [old] = D.results.splice(i, 1); say('Result deleted.', () => D.results.splice(i, 0, old)); } }),
  template: `<div class="editor"><section class="card"><h2 data-focus tabindex="-1">Past results</h2><p v-if="!D.results.length">Finished games are listed here, with the questions you missed. The last 40 are kept.</p>
<ul class="past"><li v-for="(r,i) in D.results" :key="r.id"><details><summary><span><b>{{r.title}}</b><br>{{fmt(r.day)}}: <template v-if="r.kind==='solo'">{{r.right}} of {{r.n}} right, {{r.coins}} coins</template><template v-else>{{r.teams.map(t=>t.name+' '+t.score).join(', ')}}</template></span></summary><review :list="r.missed" :title="r.title" :label="r.kind==='solo'?'Questions you missed':'Questions no team got right'"/><button type="button" class="link lb-noprint" @click="drop(i)">Delete this result</button></details></li></ul></section>
<div class="lb-noprint"><section class="card"><h2>Prize shelf</h2><p v-if="!shelf.length">Empty. Finish a game and the Baron will find you something.</p><ul v-else class="shelf"><li v-for="p in shelf" :key="p"><mark-icon name="coin"/>{{p}}</li></ul><p class="fine">{{shelf.length}} of {{all}} kinds found.</p></section><section class="card"><h2>Your data</h2><data-box :store="store"/></section></div></div>` };
export const SharedView = {
  setup() {
    const s = computed(() => shared.value), first = computed(() => s.value.qs[0]), busy = computed(() => D.solo && !D.solo.done);
    const keep = () => { const p = { id: newId(), title: s.value.title, made: today(), qs: s.value.qs.map(q => ({ ...q, o: [...q.o], id: newId() })) }; D.packs.unshift(p); return p; };
    return { s, first, busy, start() { playChallenge(s.value); }, save() { keep(); say('Saved to my packs.'); go('packs'); }, host() { const p = keep(); D.hostPrefs.src = p.id; if (D.host?.done) D.host = null; say('Saved to my packs, ready to host.'); go('host'); } };
  },
  template: `<section class="card shared"><p class="tag">{{s.kind==='pack'?'Someone shared this pack':'Someone shared this challenge'}}</p><h2 data-focus tabindex="-1">{{s.title}}</h2><p>{{s.qs.length}} {{s.qs.length===1?'question':'questions'}}.<template v-if="s.by"> {{s.by.name}} got {{s.by.right}} right and {{s.by.coins}} coins.</template></p><div class="slab"><p class="tag">First question</p><p class="q">{{first.q}}</p></div>
<div class="lb-row"><button type="button" class="btn big" @click="start">{{s.kind==='pack'?'Play it':'Take the challenge'}}</button><template v-if="s.kind==='pack'"><button type="button" class="btn" @click="host">Host it with teams</button><button type="button" class="btn" @click="save">Save to my packs</button></template><a href="#home" class="btn small">Not now</a></div><p v-if="busy" class="fine">You have a solo game going. Starting this one replaces it.</p><p class="fine">Nothing is saved until you choose.</p></section>` };
