import { computed, ref, watch } from '../../../shared/vue.js';
import { data, today, begin } from '../state.js';
import { byId } from '../logic/skills.js';
import { practice, buildSet, newSeed, status, LEVELS } from '../logic/sets.js';
import { PerryAnt } from '../parts.js';
export default {
  components: { PerryAnt },
  setup() {
    const walk = data.walk, at = ref(0);
    const shape = computed(() => {
      const { shape, l, w } = data.walk, W = shape === 'square' ? l : w; if (shape !== 'ell') return { pts: [[0, 0], [l, 0], [l, W], [0, W]], given: [1, 1, 0, 0] };
      const L = Math.max(4, l), H = Math.max(4, w), a = Math.ceil(L / 2), b = Math.floor(H / 2); return { pts: [[0, 0], [a, 0], [a, b], [L, b], [L, H], [0, H]], given: [1, 1, 0, 0, 1, 1] };
    });
    const g = computed(() => {
      const { pts, given } = shape.value, X = Math.max(...pts.map(p => p[0])), Y = Math.max(...pts.map(p => p[1])), s = Math.min(280 / X, 190 / Y, 44), ox = (400 - X * s) / 2, oy = (290 - Y * s) / 2, P = pts.map(p => [p[0] * s + ox, p[1] * s + oy]);
      const sides = P.map((p, i) => { const n = P[(i + 1) % P.length], q = pts[i], r = pts[(i + 1) % pts.length], dx = Math.sign(n[0] - p[0]), dy = Math.sign(n[1] - p[1]); return { d: `M${p}L${n}`, len: Math.abs(q[0] - r[0]) + Math.abs(q[1] - r[1]), x: (p[0] + n[0]) / 2 + dy * 26, y: (p[1] + n[1]) / 2 - dx * 26 + 7, given: given[i] }; });
      const stop = P[at.value % P.length], from = P[Math.max(0, at.value - 1)], to = P[at.value % P.length], left = to[0] < from[0]; return { d: 'M' + P.join('L') + 'Z', sides, stop, left, tiles: [...Array.from({ length: X - 1 }, (_, i) => `M${(i + 1) * s + ox} ${oy}v${Y * s}`), ...Array.from({ length: Y - 1 }, (_, i) => `M${ox} ${(i + 1) * s + oy}h${X * s}`)].join('') };
    });
    const total = computed(() => g.value.sides.slice(0, at.value).reduce((n, s) => n + s.len, 0)), home = computed(() => at.value === g.value.sides.length);
    const area = computed(() => { const p = shape.value.pts; return Math.abs(p.reduce((n, q, i) => { const r = p[(i + 1) % p.length]; return n + q[0] * r[1] - r[0] * q[1]; }, 0)) / 2; });
    watch(() => [data.walk.shape, data.walk.l, data.walk.w], () => { at.value = 0; });
    return {
      data, at, g, total, home, area, byId, status: id => status(data.progress, id), LEVELS, kinds: [['rect', 'Rectangle'], ['square', 'Square'], ['ell', 'L shape']],
      sums: computed(() => g.value.sides.slice(0, at.value).map(s => s.len).join(' + ')), short: computed(() => { const { shape, l, w } = data.walk; return shape === 'rect' ? `2 × (${l} + ${w}) = ${2 * (l + w)}` : shape === 'square' ? `4 × ${l} = ${4 * l}` : ''; }),
      sizes: (key) => key, drill: id => begin({ title: byId[id].name, refs: practice(id, 6, data.progress, today.value) }), all() { begin({ title: 'Perry’s shapes', refs: buildSet({ skills: ['perim', 'around', 'area', 'sides', 'perim'], n: 8, seed: newSeed() }) }); },
    };
  },
  template: `<section class="view"><h2 data-head tabindex="-1">Perry’s shapes</h2><p>Perry the ant is a guard. She walks all the way around the edge and never cuts through the middle. The length of her walk is the <b>perimeter</b>.</p>
<div class="walk"><svg class="yard" viewBox="0 0 400 290" role="img" :aria-label="'A shape with '+g.sides.length+' sides. Perry has walked '+at+' of them, '+total+' steps so far.'"><path class="y-fill" :d="g.d"/><path v-if="data.walk.shape!=='ell'&&home" class="y-tiles" :d="g.tiles"/><path v-for="(s,i) in g.sides" :key="i" class="y-side" :class="{walked:i<at}" :d="s.d"/><text v-for="(s,i) in g.sides" :key="'t'+i" :x="s.x" :y="s.y" text-anchor="middle" class="y-len" :class="{found:!s.given}">{{s.given||i<at?s.len:'?'}}</text><g class="perry" :style="{transform:'translate('+g.stop[0]+'px,'+g.stop[1]+'px)'}"><g :transform="g.left?'scale(-1 1) translate(-36 -44)':'translate(-36 -44)'"><perry-ant/></g></g></svg>
<div class="walk-side"><div class="tally" aria-live="polite"><p v-if="!at">Perry is at the first corner. Two sides show a ? because nobody wrote them down.</p><p v-else class="sum">{{sums}}{{at>1?' = '+total:''}}</p><template v-if="home"><p><b>Home again. The perimeter is {{total}}.</b></p><p v-if="short">Sides match, so there is a short way that is just as right: <b>{{short}}</b></p><p v-else>The hidden sides come from the ones across from them.</p><p>The area, the inside, is {{area}} squares. That is a different question.</p></template><p v-else-if="at===2&&data.walk.shape!=='ell'">Halfway. The side across from this one is a twin, so the ? is {{g.sides[2].len}}.</p></div>
<div class="acts"><button type="button" class="btn main" @click="at=home?0:at+1">{{home?'Walk again':'Walk one side'}}</button></div><fieldset class="ops"><legend class="lb-sr">Shape</legend><label v-for="[k,n] in kinds" :key="k"><input type="radio" name="shape" :value="k" v-model="data.walk.shape"><span>{{n}}</span></label></fieldset><label class="slide">{{data.walk.shape==='square'?'Side':'Across'}}: {{data.walk.l}}<input type="range" min="2" max="15" v-model.number="data.walk.l"></label><label v-if="data.walk.shape!=='square'" class="slide">Down: {{data.walk.w}}<input type="range" min="2" max="15" v-model.number="data.walk.w"></label></div></div>
<h3>Now you try</h3><div class="acts"><button type="button" class="btn main" @click="all">Practice shapes</button></div><div class="plaques"><button v-for="id in ['around','perim','area','sides','volume']" :key="id" type="button" class="plaque" :data-s="status(id)" @click="drill(id)"><b>{{byId[id].name}}</b><span>{{byId[id].tip}}</span><em>{{LEVELS[status(id)]}}</em></button></div></section>`,
};
