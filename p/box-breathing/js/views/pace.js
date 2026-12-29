// Choose, add, change and delete paces.
import { ref, computed } from '../../../shared/vue.js';
import { ModalBox, say } from '../../../shared/ui.js';
import { data, pattern, cleanPattern } from '../state.js';
import { PATTERNS, LIMITS } from '../data/patterns.js';
import { label, total, SIDES } from '../core/breath.js';
const NAMES = { in: 'In', hold: 'Hold', out: 'Out', rest: 'Hold' };
export const PacePanel = {
  components: { ModalBox }, props: { open: Boolean }, emits: ['update:open'],
  setup() {
    const draft = ref(null), rounds = computed(() => draft.value && total(draft.value));
    const edit = p => { draft.value = p ? { ...p } : { id: '', name: '', in: 4, hold: 4, out: 6, rest: 2 }; };
    const bump = (k, by) => { const [a, b] = LIMITS[k]; draft.value[k] = Math.min(b, Math.max(a, draft.value[k] + by)); };
    function save() {
      const p = cleanPattern({ ...draft.value, id: draft.value.id || 'my-' + Date.now() }), i = data.patterns.findIndex(x => x.id === p.id);
      i < 0 ? data.patterns.push(p) : data.patterns.splice(i, 1, p); data.pattern = p.id; draft.value = null;
    }
    function remove(p) {
      const i = data.patterns.findIndex(x => x.id === p.id), was = data.pattern; data.patterns.splice(i, 1); if (was === p.id) data.pattern = PATTERNS[0].id;
      say(`“${p.name}” deleted`, () => { data.patterns.splice(i, 0, p); data.pattern = was; });
    }
    return { data, pattern, PATTERNS, LIMITS, NAMES, SIDES, label, draft, rounds, edit, bump, save, remove };
  },
  template: `<modal-box :open="open" :title="draft ? (draft.id ? 'Change pace' : 'New pace') : 'Pace'" @update:open="v=>{draft=null;$emit('update:open',v)}">
  <template v-if="!draft">
    <p class="lb-small">Seconds to breathe in, hold, breathe out, hold.</p>
    <ul class="list"><li v-for="p in [...PATTERNS,...data.patterns]" :key="p.id"><label><input type="radio" name="pace" :value="p.id" v-model="data.pattern"><span><b>{{p.name}}</b> <span class="nums">{{label(p)}}</span><small v-if="p.note">{{p.note}}</small></span></label>
      <span v-if="data.patterns.includes(p)" class="row-acts"><button type="button" @click="edit(p)" :aria-label="'Change '+p.name">Change</button><button type="button" @click="remove(p)" :aria-label="'Delete '+p.name">Delete</button></span></li></ul>
    <div class="lb-row"><button type="button" @click="edit()">Add your own pace</button><button type="button" class="lb-main" @click="$emit('update:open',false)">Done</button></div>
  </template>
  <form v-else @submit.prevent="save">
    <label class="lb-link">Name<input v-model="draft.name" maxlength="40" placeholder="My pace"></label>
    <div class="square"><div v-for="k in SIDES" :key="k" :class="'sq sq-'+k" role="group" :aria-label="NAMES[k]+(k==='rest'?' after breathing out':'')"><span>{{NAMES[k]}}</span><div><button type="button" @click="bump(k,-1)" :disabled="draft[k]<=LIMITS[k][0]" aria-label="One second less">−</button><b aria-live="polite">{{draft[k]}}</b><button type="button" @click="bump(k,1)" :disabled="draft[k]>=LIMITS[k][1]" aria-label="One second more">+</button></div></div><p class="sq-mid"><b>{{rounds}} s</b> a round</p></div>
    <div class="lb-row"><button type="submit" class="lb-main">Save pace</button><button type="button" @click="draft=null">Cancel</button></div>
  </form></modal-box>`,
};
