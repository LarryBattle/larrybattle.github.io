// Paste or type a list. The preview updates as you type; nothing is saved until a button is pressed.
import { ref, computed, watch, nextTick } from '../../../shared/vue.js';
import { d, list, importWords, go } from '../state.js';
import { parse, allCaps, MAX_WORDS } from '../parse.js';
import { soundsLike, sentenceFor } from '../words.js';
import { start } from '../run.js';
import { reveal } from '../../../shared/motion.js';

export const Importer = {
  props: { first: Boolean },
  setup() {
    const spaces = ref('auto'), lower = ref(null), out = ref(new Set()), head = ref(null);
    const raw = computed(() => parse(d.draft.text, { spaces: spaces.value })), caps = computed(() => allCaps(raw.value.words)), small = computed(() => lower.value ?? caps.value);
    const got = computed(() => small.value ? parse(d.draft.text, { spaces: spaces.value, lower: true }) : raw.value);
    const rows = computed(() => got.value.words.map(x => ({ ...x, key: x.w.toLowerCase(), like: soundsLike(x.w), help: x.s ? '' : sentenceFor(x.w) })));
    const keep = computed(() => rows.value.filter(x => !out.value.has(x.key)));
    const name = computed({ get: () => d.draft.name || got.value.title, set: v => { d.draft.name = v.slice(0, 60); } });
    watch(() => d.draft.text, t => { if (!t) { out.value = new Set(); spaces.value = 'auto'; lower.value = null; } });
    const flip = k => { const s = new Set(out.value); s.has(k) ? s.delete(k) : s.add(k); out.value = s; };
    const save = (how, begin) => { const words = keep.value.map(({ w, s }) => ({ w, s })); if (!words.length) return; const l = importWords(how, name.value, words, !begin); if (begin) start('practice', l); else go('list-' + l.id); };
    async function file(e) { const f = e.target.files[0]; e.target.value = ''; if (f && f.size < 2e6) d.draft.text = (await f.text()).slice(0, 60000); }
    return { d, list, spaces, small, setLower: v => { lower.value = v; }, got, rows, keep, name, out, flip, save, file, head, MAX_WORDS, look: () => nextTick(() => { reveal(head.value, 'start'); head.value.focus({ preventScroll: true }); }) };
  },
  template: `<div class="spread">
<section class="leaf"><h2 v-if="!first" tabindex="-1" data-focus>Add a list</h2><h2 v-else tabindex="-1" data-focus>What’s on your spelling list?</h2>
<p>Type or paste the words. One on each line is easiest, but commas and numbered lists work too.</p>
<label class="field">Words<textarea v-model="d.draft.text" rows="9" spellcheck="false" autocapitalize="off" autocomplete="off" :autocorrect.attr="'off'" placeholder="night&#10;friend&#10;because - We stayed in because it rained."></textarea></label>
<p class="lb-small">To add a sentence or meaning, put a dash after the word.</p>
<div class="lb-row"><button v-if="rows.length" type="button" class="lb-main only-narrow" @click="look">See the {{rows.length}} word{{rows.length===1?'':'s'}}</button><label class="lb-file"><input type="file" accept=".txt,.csv,.tsv,.json,text/plain" @change="file"><span>Open a text file</span></label><button v-if="d.draft.text" type="button" class="lb-quiet" @click="d.draft.text='';d.draft.name=''">Clear</button></div>
<slot></slot></section>
<section class="leaf" aria-label="Preview"><template v-if="rows.length||got.skipped.length">
<h2 ref="head" tabindex="-1">Check it first</h2>
<p role="status">{{keep.length}} word{{keep.length===1?'':'s'}} found.{{got.repeats?' '+got.repeats+(got.repeats===1?' repeat':' repeats')+' left out.':''}}</p>
<p v-if="got.tooMany" class="note">A list can hold {{MAX_WORDS}} words. The rest were left out.</p>
<p v-if="got.skipped.length" class="note"><b>Not used:</b> {{got.skipped.slice(0,8).join(', ')}}{{got.skipped.length>8?' and more':''}}. These don’t look like words.</p>
<ul class="preview"><li v-for="x in rows" :key="x.key" :class="{off:out.has(x.key)}"><label><input type="checkbox" :checked="!out.has(x.key)" @change="flip(x.key)"><b class="word">{{x.w}}</b></label><span v-if="x.s">{{x.s}}</span><span v-else-if="x.like.length">Sounds like {{x.like.join(', ')}}. We’ll use: “{{x.help}}”</span></li></ul>
<fieldset class="opts"><legend>Not quite right?</legend><label><input type="checkbox" :checked="spaces==='yes'" @change="spaces=$event.target.checked?'yes':'no'"> Every space starts a new word</label><label><input type="checkbox" :checked="small" @change="setLower($event.target.checked)"> Make capital letters small</label></fieldset>
<label class="field">List name<input v-model="name" maxlength="60" placeholder="My spelling list" autocomplete="off"></label>
<div class="lb-row"><button type="button" class="lb-main" :disabled="!keep.length" @click="save('new',true)">Save and start</button><button type="button" :disabled="!keep.length" @click="save('new')">Just save</button></div>
<div v-if="list" class="lb-row tight"><button type="button" class="lb-quiet" :disabled="!keep.length" @click="save('add')">Add to “{{list.name}}”</button><button type="button" class="lb-quiet" :disabled="!keep.length" @click="save('replace')">Replace the words in “{{list.name}}”</button></div>
</template><slot v-else name="empty"><h2>Check it first</h2><p>Your words will show up here before anything is saved.</p></slot></section></div>`,
};
