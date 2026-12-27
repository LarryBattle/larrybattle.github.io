import { computed } from '../../../shared/vue.js';
import { addOnce, go, tell, spoken, voice, d } from '../state.js';
import { start } from '../run.js';
import { clearLink } from '../../../shared/share.js';
import { sentenceFor } from '../words.js';
export const SharedView = {
  props: { list: Object }, emits: ['close'],
  setup(p, { emit }) {
    const done = () => { clearLink(); emit('close'); };
    return { voice, d, begin: () => { const l = addOnce(p.list.name, p.list.words); done(); start('practice', l, l.words.length <= 12 ? l.words.map(x => 'w:' + x.w.toLowerCase()) : undefined); }, keep: () => { const l = addOnce(p.list.name, p.list.words); done(); go('list-' + l.id); }, no: () => { done(); go('today'); }, withS: computed(() => p.list.words.filter(x => x.s).length) };
  },
  template: `<div class="spread"><section class="leaf"><p class="note">Someone shared this spelling list with you.</p><h2 tabindex="-1" data-focus>{{list.name}}</h2><p>{{list.words.length}} word{{list.words.length===1?'':'s'}}<template v-if="withS">, {{withS}} with a sentence</template>. You’ll {{voice.state==='no'?'look at each word, cover it and write it':'hear each word and write it'}}.</p>
<div class="lb-row go"><button type="button" class="lb-main big" @click="begin">{{voice.state==='no'?'Start with the first word':'Hear the first word'}}</button></div><p class="lb-small">This also adds the list to your lists. Nothing you already have is changed.</p><div class="lb-row"><button type="button" @click="keep">Just save it</button><button type="button" class="lb-quiet" @click="no">No thanks</button></div></section>
<section class="leaf"><h2>What’s in it</h2><details><summary>Show the words</summary><ul class="plainwords"><li v-for="x in list.words" :key="x.w"><b class="word">{{x.w}}</b><span v-if="x.s">{{x.s}}</span></li></ul></details><p class="lb-small">Keep them hidden if you want to test yourself first.</p></section></div>`,
};
