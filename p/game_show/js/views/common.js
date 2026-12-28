// Pieces used by more than one view.
import { computed } from '../../../shared/vue.js';
import { D } from '../state.js';
import { MARKS, winners } from '../logic/game.js';
export const letters = ['1', '2', '3', '4'];
/** Missed questions with the right answer, also laid out for paper. */
export const Review = { props: { list: Array, title: String, label: { type: String, default: 'Questions to look at again' } }, setup: () => ({ print: () => window.print() }), template: `
<section class="card review"><div class="split"><h3>{{label}}</h3><button v-if="list.length" type="button" class="btn small lb-noprint" @click="print">Print this list</button></div>
<p class="print-only">{{title}}</p>
<p v-if="!list.length">Nothing was missed. The Baron has nothing to add, which is rare.</p>
<ol v-else><li v-for="(m,i) in list" :key="i"><b>{{m.q}}</b><p class="ans"><mark-icon name="yes"/> {{m.a}}</p><p v-if="m.yours" class="yours">You said: {{m.yours}}</p><p v-if="m.w">{{m.w}}</p></li></ol></section>` };
/** What the room sees: question, answers and scores. The host's window makes it clickable. */
export const Stage = { props: { v: Object, live: Boolean, secret: { type: Number, default: -1 } }, emits: ['team', 'pick'], setup: () => ({ letters, MARKS }), template: `
<div class="stage" :data-shown="v.a>=0||null"><div class="slab"><p class="tag">Question {{v.i+1}} of {{v.n}} <span>{{v.value}} points</span></p><h2 class="q" data-focus tabindex="-1">{{v.q}}</h2></div>
<ol class="answers"><li v-for="(o,i) in v.o" :key="v.i+'-'+i"><component :is="live?'button':'div'" :type="live?'button':null" class="answer" :data-state="v.a===i?'right':v.wrong.includes(i)?'wrong':v.a>=0?'dim':null" :disabled="live&&(v.a>=0||v.wrong.includes(i))||null" @click="live&&$emit('pick',i)"><span class="num">{{letters[i]}}</span><span class="txt">{{o}}</span><span v-if="v.a===i" class="flag"><mark-icon name="yes"/>Right answer</span><span v-else-if="v.wrong.includes(i)" class="flag"><mark-icon name="no"/>Not this one</span><span v-else-if="secret===i" class="flag secret">Answer, only here</span></component></li></ol>
<p v-if="v.a>=0&&v.w" class="why">{{v.w}}</p>
<ul class="plates" :data-n="v.teams.length"><li v-for="(t,i) in v.teams" :key="i"><component :is="live?'button':'div'" :type="live?'button':null" class="plate" :data-team="i" :data-on="t.buzz||null" :data-out="t.out||null" @click="live&&$emit('team',i)"><mark-icon :name="MARKS[i]"/><span class="who">{{t.name}}</span><span class="pts"><transition name="points"><span :key="t.score" style="display:inline-block">{{t.score}}</span></transition><span class="lb-sr"> points</span></span><span class="note"><template v-if="t.buzz">Buzzed in</template><template v-else-if="t.won">Got it</template><template v-else-if="t.out">Had a go</template><template v-else-if="t.key">Buzz: <kbd>{{t.key}}</kbd></template></span></component></li></ul></div>` };
export const Podium = { props: { teams: Array, title: String }, setup: p => ({ MARKS, order: computed(() => p.teams.map((t, i) => ({ ...t, i })).sort((a, b) => b.score - a.score)), top: computed(() => winners(p.teams)) }), template: `
<div class="podium"><baron-bling mood="win"/><div><p class="tag">Final scores</p><h2 data-focus tabindex="-1">{{top.length===1?top[0].name+' wins':'A tie: '+top.map(t=>t.name).join(' and ')}}</h2>
<ol class="finals"><li v-for="t in order" :key="t.i"><mark-icon :name="MARKS[t.i]" :data-team="t.i"/><span>{{t.name}}</span><b>{{t.score}}</b></li></ol><p class="say">{{top.length===1?'I would hand over my cape, but it is load-bearing.':'A tie, and only one cape. Nobody gets the cape.'}}</p></div></div>` };
let audio;
/** A short buzzer tone made on the device, one pitch per team. */
export function beep(team = 0) {
  if (!D.prefs.sound) return; try { audio ??= new AudioContext(); audio.resume?.(); const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime; o.type = 'square'; o.frequency.value = [330, 440, 262, 523, 392, 294][team] || 330; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .35); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .36); } catch { }
}
/** True when a key press belongs to a text box or an open dialog rather than to the game. */
export const typing = e => e.ctrlKey || e.metaKey || e.altKey || e.repeat || !!e.target.closest?.('input,textarea,select,[contenteditable]') || !!document.querySelector('dialog[open]');
