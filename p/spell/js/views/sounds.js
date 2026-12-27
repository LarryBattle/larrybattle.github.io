import { ref, computed, nextTick, onBeforeUnmount } from '../../../shared/vue.js';
import { d, voice, ready, tell, quiet, route } from '../state.js';
import { round, LETTER_SETS, VOWEL_SETS } from '../phonics.js';
import { Letters } from './bits.js';

const GAMES = [
  { id: 'vowels', name: 'Short or long vowel?', about: 'Is the a in \u201ccake\u201d short or long?', sets: VOWEL_SETS, pick: 'Vowel' },
  { id: 'letters', name: 'Capital and small letters', about: 'Hear a letter, then find it.', sets: LETTER_SETS, pick: 'Letters' },
  { id: 'near', name: 'Which word did you hear?', about: 'Bat, bet, bit or but? Listen closely.', sets: { all: 'All' }, voiceOnly: true },
];
export const SoundsView = {
  components: { Letters },
  setup() {
    const root = ref(null), pick = ref({ vowels: 'all', letters: 'all', near: 'all' }), s = computed(() => d.sound), q = computed(() => s.value && s.value.at < s.value.qs.length ? s.value.qs[s.value.at] : null);
    const focus = sel => nextTick(() => root.value?.querySelector(sel)?.focus()), hear = slow => q.value?.say && voice.state === 'yes' && tell(q.value.say, slow);
    async function begin(g) { await ready; d.sound = { game: g.id, set: pick.value[g.id], qs: round(g.id, pick.value[g.id], voice.state === 'yes'), at: 0, right: 0, picked: '' }; hear(); focus('.sq'); }
    function choose(c) { if (s.value.picked) return; quiet(); s.value.picked = c; if (c === q.value.answer) s.value.right++; focus('.sn'); }
    function next() { s.value.picked = ''; s.value.at++; if (q.value) { hear(); focus('.sq'); } else { const k = `${s.value.game}-${s.value.set}`; d.soundStats[k] = Math.max(d.soundStats[k] ?? 0, s.value.right); focus('.sq'); } }
    onBeforeUnmount(quiet);
    return { root, d, s, q, pick, voice, hear, begin, choose, next, games: computed(() => route.id ? [...GAMES].sort((a, b) => (b.id === route.id) - (a.id === route.id)) : GAMES), game: computed(() => GAMES.find(g => g.id === s.value?.game)), close: () => { d.sound = null; focus('[data-focus]'); } };
  },
  template: `<div ref="root" class="spread one"><section class="leaf wide"><template v-if="!s"><h2 tabindex="-1" data-focus>Letters and sounds</h2><p>Three short games for new readers. Ten questions each.</p>
<ul class="cards"><li v-for="g in games" :key="g.id"><h3>{{g.name}}</h3><p>{{g.about}}</p><template v-if="g.voiceOnly&&voice.state==='no'"><p class="lb-small">This one needs a reading voice, and this device has none.</p></template><template v-else><label v-if="g.pick" class="inline">{{g.pick}} <select v-model="pick[g.id]"><option v-for="(name,k) in g.sets" :value="k">{{name}}</option></select></label><p v-if="d.soundStats[g.id+'-'+pick[g.id]]!=null" class="lb-small">Best: {{d.soundStats[g.id+'-'+pick[g.id]]}} of 10</p><div class="lb-row"><button type="button" class="lb-main" @click="begin(g)">Play<span class="lb-sr"> {{g.name}}</span></button></div></template></li></ul></template>
<div v-else-if="q" class="run game"><header class="runhead"><p><b>{{game.name}}</b><span>{{s.at+1}} of {{s.qs.length}}</span></p><button type="button" class="link" @click="close">Stop</button></header><progress :value="s.at" :max="s.qs.length" aria-label="Progress"></progress>
<h2 class="sq" tabindex="-1">{{q.ask}}</h2><p v-if="q.show" class="shown">{{q.show}}</p><div v-if="q.say&&voice.state==='yes'" class="hear"><button type="button" class="hearbtn" @click="hear(false)">{{q.show?'Hear it':'Hear it again'}}</button><button type="button" class="btn" @click="hear(true)">Slower</button></div>
<div class="choices"><button v-for="c in q.choices" :key="c" type="button" :disabled="!!s.picked" :class="{yes:s.picked&&c===q.answer,no:s.picked===c&&c!==q.answer}" @click="choose(c)">{{c}}<span v-if="s.picked&&c===q.answer" class="tag">answer</span><span v-else-if="s.picked===c" class="tag">you chose</span></button></div>
<div v-if="s.picked" class="center"><p role="status" class="why"><b>{{s.picked===q.answer?'Yes.':'Not this time.'}}</b> {{q.why}}</p><div class="lb-row center"><button type="button" class="lb-main big sn" @click="next">{{s.at+1<s.qs.length?'Next':'Finish'}}</button></div></div></div>
<template v-else><h2 class="sq" tabindex="-1">{{s.right}} of {{s.qs.length}}</h2><p>{{s.right===s.qs.length?'Every one right.':'Play again to try different ones.'}}</p><div class="lb-row"><button type="button" class="lb-main" @click="begin(game)">Play again</button><button type="button" @click="close">Other games</button></div></template></section></div>`,
};
