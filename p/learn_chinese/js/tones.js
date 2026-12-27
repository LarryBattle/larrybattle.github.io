// Tone shapes, the tone quiz and the tracing pad.
import { h, ref, computed, watch, onBeforeUnmount, nextTick } from '../../shared/vue.js';
import { data } from './state.js';
import { LESSONS } from './content.js';
import { syllables, toneOf, plain } from './pinyin.js';
import { animate, reduced } from '../../shared/motion.js';
import { Py, Han, Listen, Icon } from './parts.js';
const SHAPE = { 1: 'M6 10H42', 2: 'M6 32L42 8', 3: 'M6 20Q18 42 26 34T42 16', 4: 'M6 8L42 34', 5: 'M22 24h4' };
export const Contour = p => h('svg', { viewBox: '0 0 48 44', class: 'contour t' + p.n, 'aria-hidden': 'true' }, [h('path', { d: SHAPE[p.n] })]);
Contour.props = ['n'];
// Words where the written tone is also the spoken one: no 一, 不 or 儿, and no two tone 3s together.
const POOL = LESSONS.flatMap(l => l.words).filter(w => !/[一不儿]/.test(w.zh)).map(w => ({ ...w, syl: syllables(w.py) })).filter(w => w.syl && w.syl.length === w.zh.length && w.syl.length <= 3 && !w.syl.some((s, i) => toneOf(s) === 3 && i && toneOf(w.syl[i - 1]) === 3));
export const tonePool = POOL;
export const ToneQuiz = {
  components: { Contour, Py, Han, Listen },
  setup() {
    const pickQ = old => { let w; do w = POOL[Math.floor(Math.random() * POOL.length)]; while (w === old); return w; };
    const w = ref(pickQ()), at = ref(0), pick = ref(0), nextB = ref(null), roll = () => { w.value = pickQ(w.value); at.value = Math.floor(Math.random() * w.value.syl.length); pick.value = 0; };
    const right = computed(() => toneOf(w.value.syl[at.value])), names = { 1: 'level', 2: 'rising', 3: 'low', 4: 'falling', 5: 'neutral' };
    return { w, at, pick, right, names, plain, nextB, data, roll, choose(n) { if (pick.value) return; pick.value = n; data.tones.seen++; if (n === right.value) data.tones.right++; nextTick(() => nextB.value?.focus()); } };
  },
  template: `<div class="tq"><p class="tqw"><span class="zh" lang="zh-Hans"><template v-for="(c,i) in w.zh" :key="i"><u v-if="i===at">{{c}}</u><template v-else>{{c}}</template></template></span><span v-if="pick"><py :t="w.py"/> · {{w.en}}</span><span v-else lang="zh-Latn-pinyin">{{w.syl.map(plain).join(' ')}}</span><listen :text="w.zh"/></p><p>What tone is the underlined <span class="zh" lang="zh-Hans">{{w.zh[at]}}</span>?</p><div class="tonebtns"><button v-for="n in 5" :key="n" type="button" :disabled="!!pick" :class="{right:pick&&n===right,wrong:pick===n&&n!==right}" @click="choose(n)"><contour :n="n"/><span>{{n===5?'':n+' '}}{{names[n]}}</span></button></div><p role="status">{{pick?(pick===right?'Correct.':'It’s '+(right===5?'the neutral tone.':'tone '+right+', '+names[right]+'.')):''}}</p><p v-if="pick"><button ref="nextB" type="button" class="btn" @click="roll">Next word</button></p><p v-if="data.tones.seen" class="lb-small">{{data.tones.right}} of {{data.tones.seen}} right so far</p></div>`,
};
export const TRACE = [...new Set(LESSONS.flatMap(l => l.trace))];
let loaded = null; const load = () => loaded ??= fetch(new URL('../strokes/strokes.json', import.meta.url)).then(r => { if (!r.ok) throw Error(); return r.json(); }).catch(() => { loaded = null; return null; });
const flip = ([x, y]) => [x, 900 - y], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), len = l => l.slice(1).reduce((n, p, i) => n + dist(p, l[i]), 0);
/** n points spaced evenly along a line. */
export function even(line, n) { const total = len(line), out = [line[0]]; let i = 0, gone = 0; for (let k = 1; k < n - 1; k++) { const want = total * k / (n - 1); while (i < line.length - 2 && gone + dist(line[i], line[i + 1]) < want) gone += dist(line[i], line[i + 1]), i++; const d = dist(line[i], line[i + 1]) || 1, t = (want - gone) / d; out.push([line[i][0] + (line[i + 1][0] - line[i][0]) * t, line[i][1] + (line[i + 1][1] - line[i][1]) * t]); } out.push(line.at(-1)); return out; }
/** Does a drawn line follow the stroke? 'yes', 'backwards', 'short' or 'no'. All points are in the 1024 grid. */
export function follows(drawn, median) {
  if (drawn.length < 2) return 'short'; const target = median.map(flip), L = len(target); if (len(drawn) < L * .45) return 'short';
  const a = even(drawn, 12), b = even(target, 12), off = q => q.reduce((n, p, i) => n + dist(p, b[i]), 0) / 12, fwd = off(a), rev = off([...a].reverse()); if (rev < fwd * .7 && rev < 170) return 'backwards'; return fwd < 150 && dist(a[0], b[0]) < 260 ? 'yes' : 'no';
}
const way = m => { const a = flip(m[0]), b = flip(m.at(-1)), dx = b[0] - a[0], dy = b[1] - a[1]; const v = Math.abs(dy) > 130 ? (dy > 0 ? 'down' : 'up') : '', o = Math.abs(dx) > 130 ? (dx > 0 ? 'right' : 'left') : ''; return [v, o].filter(Boolean).join(' and to the ') .replace(/^(right|left)$/, 'to the $1') || 'down'; };
export const TracePad = {
  components: { Listen, Icon, Han }, props: { first: String },
  setup(p) {
    const char = ref(TRACE.includes(p.first) ? p.first : TRACE[0]), all = ref(null), failed = ref(false), done = ref(0), ink = ref([]), miss = ref(0), msg = ref(''), svg = ref(null), playing = ref(-1), uid = 'c' + Math.random().toString(36).slice(2, 7); let turn = 0, pen = null;
    const get = () => { failed.value = false; load().then(x => { all.value = x; failed.value = !x; }); }; get();
    const c = computed(() => all.value?.[char.value]), total = computed(() => c.value?.s.length ?? 0), over = computed(() => total.value > 0 && done.value >= total.value);
    const reset = () => { turn++; playing.value = -1; done.value = 0; miss.value = 0; ink.value = []; msg.value = ''; }; watch(() => p.first, f => { if (TRACE.includes(f)) char.value = f; }); watch(char, reset); onBeforeUnmount(() => turn++);
    const pt = e => { const r = svg.value.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1024, (e.clientY - r.top) / r.height * 1024]; };
    const finish = () => { done.value++; miss.value = 0; msg.value = over.value ? `${char.value} done, in ${total.value} strokes.` : `Good. Now stroke ${done.value + 1} of ${total.value}.`; };
    const down = e => { if (!c.value || over.value || playing.value >= 0 || e.button > 0) return; e.preventDefault(); try { svg.value.setPointerCapture(e.pointerId); } catch { } pen = e.pointerId; ink.value = [pt(e)]; }, drag = e => { if (e.pointerId === pen) ink.value = [...ink.value, pt(e)]; };
    const up = e => { if (e.pointerId !== pen) return; pen = null; const m = c.value.m[done.value], r = follows(ink.value, m); ink.value = []; if (r === 'yes') return finish(); miss.value++; msg.value = { short: 'Draw the whole stroke in one go.', backwards: 'That’s the right line, drawn the wrong way. ', no: 'Not quite. ' }[r] + (r === 'short' ? '' : `Start at the red dot and go ${way(m)}.`); };
    const cancel = () => { pen = null; ink.value = []; };
    async function watchAll() { reset(); const mine = turn; if (reduced()) { done.value = total.value; msg.value = `The numbers show where each of the ${total.value} strokes starts.`; return; } for (let i = 0; i < total.value; i++) { playing.value = i; await nextTick(); const line = svg.value?.querySelector('.playing'); if (!line || mine !== turn) return; const n = line.getTotalLength(); await animate(line, [{ strokeDasharray: `${n} ${n}`, strokeDashoffset: n }, { strokeDasharray: `${n} ${n}`, strokeDashoffset: 0 }], { duration: 250 + n * .6, easing: 'ease-in-out' }); if (mine !== turn) return; done.value = i + 1; playing.value = -1; await new Promise(r => setTimeout(r, 160)); if (mine !== turn) return; } msg.value = `The numbers show where each of the ${total.value} strokes starts. Now you try.`; }
    const line = m => m.map((q, i) => (i ? 'L' : 'M') + q.join(' ')).join(''), dot = i => flip(c.value.m[i][0]);
    return { char, TRACE, c, total, done, over, ink, msg, svg, playing, uid, failed, get, down, drag, up, cancel, reset, watchAll, help: finish, line, dot, data };
  },
  template: `<div class="trace"><fieldset class="chars pickc"><legend>Characters from the patterns</legend><label v-for="x in TRACE" :key="x"><input type="radio" name="tc" :value="x" v-model="char"><span class="zh" lang="zh-Hans">{{x}}</span></label></fieldset>
  <div class="padwrap"><p v-if="failed" class="note" role="alert">The stroke shapes couldn’t be loaded. <button type="button" class="btn" @click="get">Try again</button></p><svg v-else ref="svg" class="pad" viewBox="0 0 1024 1024" role="img" :aria-label="'Tracing pad for '+char+'. '+done+' of '+total+' strokes done.'" @pointerdown="down" @pointermove="drag" @pointerup="up" @pointercancel="cancel"><path class="grid" d="M512 0V1024M0 512H1024M0 0L1024 1024M1024 0L0 1024"/><g v-if="c" transform="translate(0 900) scale(1 -1)"><path v-for="(s,i) in c.s" :key="char+i" :d="s" :class="i<done?'inked':'ghost'"/><template v-if="playing>=0"><clipPath :id="uid"><path :d="c.s[playing]"/></clipPath><path class="playing" :d="line(c.m[playing])" :clip-path="'url(#'+uid+')'"/></template></g><template v-if="c&&!over&&playing<0"><circle class="startdot" :cx="dot(done)[0]" :cy="dot(done)[1]" r="26"/></template><g v-if="c&&over" class="nums"><text v-for="(m,i) in c.m" :key="i" :x="dot(i)[0]" :y="dot(i)[1]">{{i+1}}</text></g><polyline v-if="ink.length>1" class="ink" :points="ink.map(p=>p.join(',')).join(' ')"/></svg>
  <p role="status" class="verdict">{{msg||(total?'Draw over the pale character. Each stroke starts at the red dot.':'')}}</p><div class="lb-row"><button type="button" class="lb-main" @click="watchAll">Watch the strokes</button><button type="button" :disabled="over||playing>=0" @click="help">Do this stroke for me</button><button type="button" @click="reset">Start again</button><listen :text="char"/></div><p class="lb-small">Stroke shapes and order come from <a href="strokes/NOTICE.txt">Make Me a Hanzi</a> and follow mainland Chinese writing.</p></div></div>`,
};
