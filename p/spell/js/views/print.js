import { ref, watch, nextTick } from '../../../shared/vue.js';
import { ModalBox } from '../../../shared/ui.js';
import { sentenceFor } from '../words.js';
/** Chooses a sheet, then prints only that sheet. */
export const PrintBox = {
  components: { ModalBox }, props: { list: Object }, emits: ['close'],
  setup(p) {
    const kind = ref('practice'); async function print() { await nextTick(); document.body.classList.add('printing'); addEventListener('afterprint', () => document.body.classList.remove('printing'), { once: true }); window.print(); }
    return { kind, print, sentenceFor };
  },
  template: `<modal-box :open="!!list" title="Print a sheet" @update:open="$emit('close')"><fieldset class="opts"><legend>Which sheet?</legend><label><input type="radio" value="practice" v-model="kind"> Practice sheet: look, cover, write three times</label><label><input type="radio" value="test" v-model="kind"> Blank test sheet with numbered lines</label><label><input type="radio" value="key" v-model="kind"> Reading list for the grown-up giving the test</label></fieldset><div class="lb-row"><button type="button" class="lb-main" @click="print">Print</button></div></modal-box>
<teleport to="body"><section v-if="list" class="sheet" aria-hidden="true"><h2>{{list.name}}</h2><p v-if="kind!=='key'" class="who">Name <i></i> Date <i></i></p>
<table v-if="kind==='practice'"><thead><tr><th>Look and say</th><th>Cover and write</th><th>Write again</th><th>Once more</th></tr></thead><tbody><tr v-for="x in list.words"><td>{{x.w}}</td><td></td><td></td><td></td></tr></tbody></table>
<ol v-else-if="kind==='test'" class="blanks"><li v-for="x in list.words"><i></i></li></ol>
<ol v-else class="key"><li v-for="x in list.words"><b>{{x.w}}</b> {{x.s||sentenceFor(x.w)}}</li></ol><p class="src">larrybattle.me/p/spell</p></section></teleport>`,
};
