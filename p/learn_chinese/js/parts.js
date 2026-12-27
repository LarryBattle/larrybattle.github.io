// Small pieces of the page.
import { h, ref, computed, watch } from '../../shared/vue.js';
import { toned } from './pinyin.js';
import { data } from './state.js';
import { say } from './audio.js';
/** Pinyin with a color for each tone. The marks above the vowels carry the same information. */
export const Py = (p) => h('span', { class: ['py', data.set.color && 'color'], lang: 'zh-Latn-pinyin' }, toned(p.t).map(s => s.tone ? h('span', { class: 't' + s.tone }, s.t) : s.t));
Py.props = ['t'];
/** English prose with Chinese in it: the Chinese gets its language tag. */
export const Rich = (p) => String(p.t).split(/([\u4e00-\u9fff](?:[\u4e00-\u9fff…，。？]*[\u4e00-\u9fff])?…?)/).map((s, i) => i % 2 ? h('span', { lang: 'zh-Hans', class: 'zh' }, s) : s);
Rich.props = ['t'];
/** Hanzi with the pattern words marked. */
export const Han = (p) => h('span', { lang: 'zh-Hans', class: 'zh' }, p.hl ? String(p.t).split(new RegExp(`(${p.hl})`)).map((s, i) => i % 2 ? h('em', s) : s) : p.t);
Han.props = ['t', 'hl'];
export const Icon = (p) => h('svg', { viewBox: '0 0 24 24', class: 'icon', 'aria-hidden': 'true' }, ({
  play: ['M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z', 'M15 9c1.6 1.6 1.6 4.4 0 6M17.6 6.6c3 3 3 7.8 0 10.8'],
  slow: ['M4 15c0-5 4-8 8-8s7 3 7 8Z', 'M3 15h18M7 15v3M16 15v3M8 12h7'],
  yes: ['M5 13l4.5 4.5L19 7.5'], no: ['M7 7l10 10M17 7L7 17'], share: ['M12 15V4M8 7.5L12 3.5l4 4', 'M6 11H5v9h14v-9h-1'], print: ['M7 9V4h10v5M7 17H4v-7h16v7h-3', 'M7 14h10v6H7Z'], next: ['M5 12h14M13 6l6 6-6 6'],
})[p.n].map(d => h('path', { d })));
Icon.props = ['n'];
/** Play and slow buttons for a sentence or word. */
export const Listen = { components: { Icon }, props: { text: String, big: Boolean }, setup: () => ({ say }), template: `<span class="listen"><button type="button" :class="{big}" @click="say(text,false)" :aria-label="'Listen: '+text"><icon n="play"/><span v-if="big">Listen</span></button><button type="button" @click="say(text,true)" :aria-label="'Listen slowly: '+text"><icon n="slow"/><span>Slow</span></button></span>` };
/** A sentence word by word. Each word is a button that reads it aloud and, when pinyin is on tap, shows it. */
export const Words = {
  components: { Py, Han }, props: { words: Array, hl: String, gloss: { type: Boolean, default: true } },
  setup(p) {
    const at = ref(0), open = ref(new Set()), box = ref(null); watch(() => [p.words, data.set.py], () => open.value = new Set());
    const tap = i => { at.value = i; say(p.words[i].w); if (data.set.py === 'tap') { const s = new Set(open.value); s.has(i) ? s.delete(i) : s.add(i); open.value = s; } };
    const move = (e, i) => { const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: p.words.length - 1 }[e.key]; if (n === undefined || n < 0 || n >= p.words.length) return; e.preventDefault(); at.value = n; box.value.children[n].focus(); };
    return { at, box, tap, move, mode: computed(() => data.set.py), shown: i => data.set.py === 'always' || open.value.has(i) };
  },
  template: `<div class="words" ref="box" role="group" aria-label="Sentence, word by word. Arrow keys move between words."><button v-for="(w,i) in words" :key="i" type="button" :tabindex="i===at?0:-1" @click="tap(i)" @keydown="move($event,i)" @focus="at=i"><span v-if="mode!=='hidden'" class="row1"><py v-if="shown(i)" :t="w.py"/><span v-else class="dots" aria-hidden="true">···</span></span><han :t="w.zh" :hl="hl"/><span v-if="gloss&&w.gloss" class="gloss">{{w.gloss}}</span></button></div>`,
};
/** A sentence that isn't interactive, for use inside an answer button. A gap can be filled in. */
export const Still = {
  components: { Py, Han }, props: { words: Array, fill: Object, py: Boolean, gloss: Boolean },
  setup: p => ({ list: computed(() => p.words.map(w => !w.gap ? w : { ...w, before: w.zh.split('___')[0], after: w.zh.split('___')[1] })), show: computed(() => data.set.py === 'always' || p.py) }),
  template: `<span class="still"><template v-for="(w,i) in list" :key="i"><span v-if="w.gap" class="w gapw"><span v-if="show" class="row1"><py v-if="w.py" :t="w.py+' '"/><py v-if="fill" :t="fill.words.map(x=>x.py).join(' ')"/></span><span class="zh" lang="zh-Hans">{{w.before}}<b v-if="fill">{{fill.text}}</b><span v-else class="gap" role="img" aria-label="blank"></span>{{w.after}}</span></span><span v-else class="w"><span v-if="show" class="row1"><py :t="w.py"/></span><han :t="w.zh"/><span v-if="gloss&&w.gloss&&w.gloss!=='?'" class="gloss">{{w.gloss}}</span></span></template></span>`,
};
export const Yun = () => h('svg', { viewBox: '0 0 240 260', class: 'yun', 'aria-hidden': 'true' }, [h('use', { href: '#yun' })]);
/** Yun walks along a handscroll, one step for each finished pattern. */
export const Scroll = {
  components: { Yun }, props: { lessons: Array, label: String },
  setup: p => { const done = computed(() => p.lessons.filter(l => data.lessons[l.id]?.done).length); return { done, isDone: l => !!data.lessons[l.id]?.done, x: computed(() => 5 + Math.min(done.value, 9) * 10) }; },
  template: `<div class="scroll"><div class="painting" aria-hidden="true"><span class="walk" :style="{left:x+'%'}"><yun/></span><ol><li v-for="l in lessons" :key="l.id" :class="{done:isDone(l)}"></li></ol></div><p>{{label}}: {{done}} of {{lessons.length}} patterns done</p></div>`,
};
/** Pinyin shown always, on tap or never. */
export const PinyinSwitch = { setup: () => ({ data, modes: [['always', 'Always'], ['tap', 'On tap'], ['hidden', 'Hidden']] }), template: `<fieldset class="switch"><legend>Pinyin</legend><label v-for="[v,t] in modes" :key="v"><input type="radio" name="py" :value="v" v-model="data.set.py"><span>{{t}}</span></label></fieldset>` };
