import { ref, computed, watch } from '../../../shared/vue.js';
import { data, unit, save } from '../state.js';
import { load, warmups } from '../logic/plates.js';
import { parse } from '../logic/units.js';
/** Side view of one end of the bar: heavier plates are taller. */
export const BarEnd = {
  props: { side: Array, unit: String }, setup(p) { const max = () => p.unit === 'kg' ? 25 : 45; return { h: w => Math.round(34 + 62 * Math.min(1, Math.sqrt(w / max()))), t: w => Math.round(8 + 9 * Math.min(1, w / max())), x: i => 52 + p.side.slice(0, i).reduce((n, w) => n + Math.round(8 + 9 * Math.min(1, w / max())) + 2, 0) }; },
  template: `<svg class="bar-end" :viewBox="'0 0 '+Math.max(230,x(side.length)+60)+' 110'" aria-hidden="true"><path fill="var(--steel)" d="M0 51h40v8H0z"/><path fill="var(--steel)" :d="'M46 48h'+(x(side.length)-6)+'v14H46z'"/><rect x="38" y="42" width="10" height="26" rx="3" fill="var(--ink)"/><g v-for="(w,i) in side" :key="i"><rect :x="x(i)" :y="55-h(w)/2" :width="t(w)" :height="h(w)" rx="3" :fill="i%2?'var(--deep)':'var(--signal)'"/></g></svg>`,
};
export const PlateHelper = {
  components: { BarEnd }, props: { start: { type: [String, Number], default: '' } },
  setup(p) {
    const text = ref(String(p.start || '')); watch(() => p.start, v => { if (v) text.value = String(v); });
    const target = computed(() => parse(text.value) ?? null), bar = computed(() => data.settings.bar[unit.value]), plates = computed(() => data.settings.plates[unit.value]);
    const result = computed(() => target.value > 0 ? load(Math.min(target.value, 3000), bar.value, plates.value) : null), warm = computed(() => target.value > 0 ? warmups(Math.min(target.value, 3000), bar.value, plates.value) : []);
    const group = side => { const m = new Map(); side.forEach(w => m.set(w, (m.get(w) ?? 0) + 1)); return [...m].map(([w, n]) => (n > 1 ? n + ' × ' : '') + w).join(' + ') || 'empty bar'; };
    const setBar = e => { const v = parse(e.target.value, 200); if (v != null) { data.settings.bar[unit.value] = v; save(); } e.target.value = bar.value; };
    const setPlates = e => { const l = [...new Set(e.target.value.split(/[\s;,]+/).map(x => parse(x, 200)).filter(x => x > 0))].slice(0, 14).sort((a, b) => b - a); if (l.length) { data.settings.plates[unit.value] = l; save(); } e.target.value = plates.value.join(', '); };
    return { text, target, bar, plates, result, warm, group, unit, setBar, setPlates };
  },
  template: `<div class="plates"><label class="field">Weight to load, bar included ({{unit}})<input v-model="text" inputmode="decimal" autocomplete="off" maxlength="7"></label>
<div v-if="result" class="plate-out"><div style="display:flex;justify-content:center"><bar-end style="transform:scaleX(-1);width:50%;margin:0" :side="result.side" :unit="unit"/><bar-end style="width:50%;margin:0" :side="result.side" :unit="unit"/></div>
<p v-if="!result.under">{{bar}} bar + {{+((result.total-bar)/2).toFixed(4)}} left + {{+((result.total-bar)/2).toFixed(4)}} right = {{result.total}} {{unit}}</p><p v-if="result.under" role="status"><b>The bar alone is {{bar}} {{unit}}</b>, which is more than that.</p><p v-else role="status"><b>Each side: {{group(result.side)}}</b><br><span v-if="!result.exact">Nearest you can load without going over: {{result.total}} {{unit}}.</span><span v-else>Total {{result.total}} {{unit}}.</span></p>
<template v-if="warm.length"><h3>Warm-up sets</h3><table><thead><tr><th scope="col">Weight</th><th scope="col">Reps</th><th scope="col">Each side</th></tr></thead><tbody><tr v-for="s in warm" :key="s.w"><td>{{s.w}} {{unit}}</td><td>{{s.r}}</td><td>{{group(s.side)}}</td></tr></tbody></table><p class="hint">The bar for 10, then about 50% for 5, 70% for 3 and 85% for 2. Skip or repeat any of them.</p></template></div>
<details><summary>My bar and plates</summary><label class="field">Bar ({{unit}})<input :value="bar" inputmode="decimal" @change="setBar"></label><label class="field">Plates, as pairs ({{unit}}, separated by commas or spaces)<input :value="plates.join(', ')" @change="setPlates"></label><p class="hint">This assumes you have enough pairs of each.</p></details></div>`,
};
