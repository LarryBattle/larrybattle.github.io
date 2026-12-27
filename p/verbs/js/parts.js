// Small pieces used by several views.
import { computed, ref } from '../../shared/vue.js';
import { data, toggleMine } from './state.js';
import { VERB, TENSES, TENSE, three, itemsOf } from './verbs.js';
import { pieces } from './explain.js';
import { stateOf } from './practice.js';
import { say } from '../../shared/ui.js';
import { speak, canSpeak } from '../../shared/speech.js';

export const LEVEL = { new: 'Not tried yet', weak: 'Needs work', learning: 'Settling in', strong: 'Strong' };
export const tenseNames = t => t.length === TENSES.length ? 'all tenses' : [...t].map(x => TENSE[x].name).join(', ');

/** A sentence with a gap, or with the form filled in and the signal words marked. */
export const SentenceLine = {
  props: { tense: String, q: Object, open: Boolean, signals: Boolean, fill: String },
  setup: p => ({ list: computed(() => pieces(p.tense, p.q, p.signals)) }),
  template: `<span class="sentence"><template v-for="(p,i) in list" :key="i"><span v-if="p.kind==='gap'&&open" class="gap"><span class="lb-sr">blank</span></span><strong v-else-if="p.kind==='gap'" class="form" :data-tense="tense">{{fill||q.answer}}</strong><mark v-else-if="p.kind==='signal'">{{p.text}}</mark><template v-else>{{p.text}}</template></template></span>`,
};
export const LevelTag = { props: { item: String }, setup: p => ({ l: computed(() => stateOf(data.progress[p.item])), LEVEL }), template: `<span class="level" :data-level="l">{{LEVEL[l]}}</span>` };
export const StarButton = {
  props: { id: String }, setup: p => ({ on: computed(() => data.list.includes(p.id)), flip() { const added = toggleMine(p.id); say(added ? `Added ${VERB.get(p.id).base} to your list.` : `Removed ${VERB.get(p.id).base} from your list.`); } }),
  template: `<button type="button" class="btn star" :aria-pressed="on" @click="flip"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3l2.8 5.8 6.2.8-4.5 4.4 1.1 6.3L12 17.2 6.4 20.3l1.1-6.3L3 9.6l6.2-.8z" :fill="on?'currentColor':'none'" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>{{on?'On my list':'Add to my list'}}</button>`,
};
export const HearButton = {
  props: { text: String, label: { default: 'Hear it' } }, setup: p => ({ can: canSpeak(), async go() { const r = await speak(p.text, { rate: .9 }); if (r === 'no-voice') say('This device has no English voice installed.'); if (r === 'failed') say('The voice did not start. Try again.'); } }),
  template: `<button v-if="can" type="button" class="btn" @click="go"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9v6h4l6 5V4L8 9z" fill="currentColor"/><path d="M17 8c2 2 2 6 0 8M19.5 5c4 4 4 10 0 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>{{label}}</button>`,
};
export const TensePicker = {
  props: { modelValue: String, legend: String }, emits: ['update:modelValue'],
  setup(p, { emit }) { return { TENSES, flip(id, box) { const has = p.modelValue.includes(id), next = TENSES.map(t => t.id).filter(t => t === id ? !has : p.modelValue.includes(t)).join(''); if (!next) { box.checked = true; say('Keep at least one tense.'); return; } emit('update:modelValue', next); } }; },
  template: `<fieldset class="tenses"><legend>{{legend}}</legend><label v-for="t in TENSES" :key="t.id" class="tick"><input type="checkbox" :checked="modelValue.includes(t.id)" @change="flip(t.id,$event.target)"><span>{{t.name}}</span></label></fieldset>`,
};
export const VerbCard = {
  components: { StarButton }, props: { v: Object, note: String }, setup: p => ({ f: computed(() => three(p.v)) }),
  template: `<article class="card verb-card"><h3><a :href="'#verb-'+v.id">{{v.base}}</a></h3><p v-if="note" class="found">{{note}}</p><dl class="forms"><div><dt>Base</dt><dd>{{f[0]}}</dd></div><div class="t-past"><dt>Past</dt><dd>{{f[1]}}</dd></div><div class="t-part"><dt>Participle</dt><dd>{{f[2]}}</dd></div></dl><p>{{v.meaning}}</p><div class="row"><a class="btn" :href="'#verb-'+v.id">Examples and practice<span class="lb-sr"> for {{v.base}}</span></a><star-button :id="v.id"/></div></article>`,
};
export { itemsOf };
