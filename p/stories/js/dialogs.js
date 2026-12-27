// Reading settings, and sharing a story or a line.
import { ref, computed, watch } from '../../shared/vue.js';
import { data, ui, store, LANGS, THEMES, SPEEDS } from './state.js';
import { sayAloud, talk } from './voice.js';
import { ModalBox, ShareBox, DataBox } from '../../shared/ui.js';
import { sendPicture } from '../../shared/share-image.js';
import { voices } from '../../shared/speech.js';
import { linePicture } from './linepic.js';
export const SettingsBox = {
  components: { ModalBox, DataBox },
  setup() {
    const list = ref([]), others = ref([]);
    // Other languages are only read from a person's own texts, so only voices that run on this device are offered.
    watch(() => ui.settings, async on => {
      talk.error = ''; if (!on) return; list.value = await voices('en-US');
      const used = LANGS.slice(1).filter(([lang]) => [...data.texts, ...data.words].some(x => x.lang === lang));
      others.value = await Promise.all(used.map(async ([lang, name]) => ({ lang, name, list: (await voices(lang)).filter(v => v.localService) })));
    });
    return { ui, data, store, THEMES, SPEEDS, list, others, talk, sizes: ['Small', 'Medium', 'Large', 'Larger', 'Very large', 'Biggest'], tryIt: () => sayAloud('The little lantern lit the way home.') };
  },
  template: `<modal-box v-model:open="ui.settings" title="Reading settings" class="setbox"><p class="sample" :class="['f-'+data.set.font,'g'+data.set.gap]" :style="{'--size':[1,1.120,1.250,1.450,1.700,2.050][data.set.size]+'rem'}"><span class="line on">The little lantern lit the way home.</span></p>
    <label class="field">Text size: {{sizes[data.set.size]}}<input type="range" min="0" max="5" v-model.number="data.set.size" :aria-valuetext="sizes[data.set.size]"></label>
    <fieldset><legend>Letters</legend><label><input type="radio" value="book" v-model="data.set.font"> Storybook</label><label><input type="radio" value="clear" v-model="data.set.font"> Clear letters <small>Shapes that are hard to mix up, with more space. Some readers with dyslexia prefer this.</small></label></fieldset>
    <fieldset class="line-up"><legend>Space between lines</legend><label v-for="(g,i) in ['Snug','Roomy','Extra roomy']" :key="g"><input type="radio" :value="i" v-model="data.set.gap"> {{g}}</label></fieldset>
    <fieldset class="line-up"><legend>Page color</legend><label v-for="t in THEMES" :key="t[0]"><input type="radio" :value="t[0]" v-model="data.set.theme"> {{t[1]}}</label></fieldset>
    <label class="tick"><input type="checkbox" v-model="data.set.dim"> Fade the lines I am not reading</label>
    <label class="field">Reading speed<select v-model.number="data.set.rate"><option v-for="s in SPEEDS" :key="s[0]" :value="s[0]">{{s[1]}}</option></select></label>
    <label v-if="list.length" class="field">English voice<select v-model="data.set.voice"><option value="">Best on this device</option><option v-for="v in list" :key="v.voiceURI" :value="v.voiceURI">{{v.name}}{{v.localService?'':' (needs internet)'}}</option></select></label>
    <label v-for="o in others" :key="o.lang" class="field">{{o.name}} voice<select :value="o.list.some(v=>v.voiceURI===data.set.voices[o.lang])?data.set.voices[o.lang]:''" :disabled="!o.list.length" @change="data.set.voices[o.lang]=$event.target.value"><option value="">{{o.list.length?'Best on this device':'No '+o.name+' voice on this device'}}</option><option v-for="v in o.list" :key="v.voiceURI" :value="v.voiceURI">{{v.name}}</option></select></label>
    <div class="lb-row"><button type="button" @click="tryIt">Try the voice</button></div><p v-if="talk.error" class="lb-bad" role="alert">{{talk.error}}</p>
    <h3>Your data</h3><data-box :store="store"/></modal-box>`,
};
export const StoryShare = {
  components: { ShareBox },
  setup() {
    const what = ref('line'), note = ref(''), busy = ref(false), s = computed(() => ui.share?.story), n = computed(() => ui.share?.n ?? 0);
    watch(() => ui.share, () => { note.value = ''; what.value = ui.share?.n > 0 ? 'line' : 'story'; });
    async function draw() { busy.value = true; note.value = ''; try { const r = await sendPicture(await linePicture(s.value, n.value), 'lantern-stories-line.png'); note.value = { saved: 'Picture saved.', shared: 'Shared.', cancelled: '' }[r]; } catch { note.value = 'The picture could not be made.'; } busy.value = false; }
    return { ui, what, note, busy, s, n, draw, close: () => { ui.share = null; } };
  },
  template: `<share-box :open="!!s" title="Share" :kind="what" :payload="s?(what==='line'?{id:s.id,n}:{id:s.id}):null" :includes="s?['the story “'+s.title+'”'+(what==='line'?', open at the line below':', from the start')]:[]" :leaves-out="['your place','your words','your own texts']" :text="s?s.title:''" @update:open="close"><template v-if="s"><fieldset class="line-up"><legend class="lb-sr">What to share</legend><label><input type="radio" value="line" v-model="what"> This line</label><label><input type="radio" value="story" v-model="what"> The whole story</label></fieldset>
    <template v-if="what==='line'"><blockquote>{{s.lines[n].text}}</blockquote><div class="lb-row"><button type="button" :disabled="busy" @click="draw">Make a picture of this line</button></div><p role="status">{{note}}</p></template></template></share-box>`,
};
