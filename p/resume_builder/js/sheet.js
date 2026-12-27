// The résumé itself. One component draws both the preview and the printed copy, so they cannot drift apart.
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from '../../shared/vue.js';
import { blocks, contact, COLORS, PAPERS, MARGINS, SIDE } from './model.js';
import { Rich, Address } from './richview.js';
import { showUrl } from './rich.js';

const Block = {
  components: { Rich, Address }, props: { b: Object, level: Number }, setup: p => ({ showUrl, small: computed(() => ['certifications', 'awards'].includes(p.b.key)) }),
  template: `<div class="r-sec" :class="'r-'+b.key"><div class="r-h u keep" role="heading" :aria-level="level">{{b.heading}}</div>
  <p v-for="l in b.lines" :key="l.id" class="r-line u"><strong v-if="l.label">{{l.label}}: </strong><rich :text="l.text"/></p>
  <div v-for="e in b.items" :key="e.id" class="r-e">
    <div v-if="e.title||e.sub||e.date||e.url" class="r-head u" :class="{keep:e.parts.length||e.bullets.length}"><div class="r-l1"><span><span class="r-t">{{e.title||e.sub}}</span><template v-if="e.title&&e.sub&&small">, {{e.sub}}</template></span> <span v-if="e.date" class="r-d">{{e.date}}</span></div><div v-if="e.title&&e.sub&&!small" class="r-s">{{e.sub}}</div><div v-if="e.url" class="r-s"><Address :href="e.url" :text="showUrl(e.url)"/></div></div>
    <template v-for="(p,i) in e.parts" :key="i"><ul v-if="p.ul"><li v-for="x in p.ul" :key="x.id" class="u"><rich :text="x.text"/></li></ul><p v-else class="r-p u" :class="{keep:i===e.parts.length-1&&e.bullets.length}"><rich :text="p.p"/></p></template>
    <ul v-if="e.bullets.length"><li v-for="x in e.bullets" :key="x.id" class="u"><rich :text="x.text"/></li></ul>
  </div></div>`,
};
/** base: heading level of the name. */
export const Sheet = {
  components: { Block, Address }, props: { resume: Object, layout: Object, base: { type: Number, default: 3 } },
  setup(p) { const all = computed(() => blocks(p.resume, p.layout)), two = computed(() => p.layout.template === 'side'); return { contact: computed(() => contact(p.resume)), two, main: computed(() => two.value ? all.value.filter(b => !SIDE.includes(b.key)) : all.value), side: computed(() => two.value ? all.value.filter(b => SIDE.includes(b.key)) : []), vars: computed(() => ({ '--rc': COLORS[p.layout.color][1], '--rs': p.layout.size / 100 })) }; },
  template: `<div class="r" :class="'r--'+layout.template" :style="vars">
  <div class="r-top u"><div><div v-if="resume.name.trim()" class="r-name" role="heading" :aria-level="base">{{resume.name}}</div><p v-if="resume.title.trim()" class="r-title">{{resume.title}}</p></div>
  <p v-if="contact.length" class="r-contact"><template v-for="(c,i) in contact" :key="i"><span class="r-c"><Address :href="c.href" :text="c.text"/><span v-if="i<contact.length-1" aria-hidden="true" class="r-dot"> |</span></span>{{' '}}</template></p></div>
  <div class="r-cols" :class="{two:two&&side.length}"><div class="r-main"><block v-for="b in main" :key="b.id" :b="b" :level="base+1"/></div><div v-if="side.length" class="r-side"><block v-for="b in side" :key="b.id" :b="b" :level="base+1"/></div></div></div>`,
};

const IN = 96, GAP = 28;
export const size = l => { const [, w, h] = PAPERS[l.paper], m = MARGINS[l.margin][1]; return { w: w * IN, h: h * IN, m: m * IN, ih: (h - 2 * m) * IN }; };
/**
 * Finds where pages end, using the same rules as the print styles: pieces marked .u stay whole, .keep stays with the
 * next piece, and the last of three or more bullets never sits alone. Returns { pages, last } and pushes pieces down past page gaps.
 */
export function paginate(root, l) {
  const { ih, m } = size(l), us = [...root.querySelectorAll('.u')]; us.forEach(u => u.style.removeProperty('margin-top'));
  const zoom = root.getBoundingClientRect().width / root.offsetWidth || 1, top0 = root.getBoundingClientRect().top, box = u => { const b = u.getBoundingClientRect(); return { top: (b.top - top0) / zoom, bottom: (b.bottom - top0) / zoom }; };
  const cols = [...root.querySelectorAll('.r-main,.r-side')], head = us.filter(u => !cols.some(c => c.contains(u))), pushes = []; let pages = 1, last = 0;
  for (const col of cols) {
    const list = [...head, ...us.filter(u => col.contains(u))].map(u => ({ u, ...box(u) })); let start = 0, from = 0, page = 1;
    for (let i = 0; i < list.length; i++) {
      if (list[i].bottom - start <= ih + .5) continue;
      let k = i; const tail = x => x.u.matches('li:last-child:not(:nth-child(-n+2))');
      while (k > from && (list[k - 1].u.matches('.keep') || tail(list[k]))) k--;
      if (k > from) { start = list[k].top; from = k; page++; if (!head.includes(list[k].u)) pushes.push([list[k].u, page]); i = k - 1; }
      else while (list[i].bottom - start > ih) { start += ih; page++; } // one piece longer than a page is cut by the browser
    }
    const used = list.length ? (list.at(-1).bottom - start) / ih : 0; if (page > pages) { pages = page; last = used; } else if (page === pages) last = Math.max(last, used);
  }
  // Margins may collapse into their neighbours, so set, look and correct.
  for (const [u, page] of pushes) { const want = (page - 1) * (ih + 2 * m + GAP); let own = parseFloat(getComputedStyle(u).marginTop) || 0; for (let i = 0; i < 4; i++) { const d = want - box(u).top; if (Math.abs(d) < .5) break; own += d; u.style.marginTop = own + 'px'; } }
  return { pages, last };
}

export const Preview = {
  components: { Sheet }, props: { resume: Object, layout: Object, big: Boolean, ghost: Boolean }, emits: ['fit'],
  setup(p, { emit }) {
    const wrap = ref(null), body = ref(null), pages = ref(1), scale = ref(1), s = computed(() => size(p.layout)); let ro, frame = 0;
    const run = () => { frame = 0; const w = wrap.value && wrap.value.clientWidth - 6; if (!w || !body.value) return; scale.value = p.big ? 1 : Math.min(1, w / s.value.w); nextTick(() => { if (!body.value) return; const f = paginate(body.value, p.layout); pages.value = f.pages; emit('fit', f); }); };
    const soon = () => { if (!frame) frame = requestAnimationFrame(run); };
    watch(() => [p.resume, p.layout, p.big], soon, { deep: true, flush: 'post' });
    onMounted(() => { ro = new ResizeObserver(soon); ro.observe(wrap.value); run(); document.fonts?.ready.then(soon); }); onBeforeUnmount(() => ro.disconnect());
    return { wrap, body, pages, s, GAP, zoom: computed(() => ({ width: s.value.w + 'px', height: pages.value * (s.value.h + GAP) - GAP + 'px', transform: `scale(${scale.value})` })), hold: computed(() => ({ height: (pages.value * (s.value.h + GAP) - GAP) * scale.value + 'px', width: p.big ? s.value.w + 'px' : null })) };
  },
  template: `<div ref="wrap" class="pv" :class="{big}" :tabindex="big?0:null"><div class="pv-hold" :style="hold"><div class="pv-in" :style="zoom">
    <div v-for="n in pages" :key="n" class="pv-page" aria-hidden="true" :style="{top:(n-1)*(s.h+GAP)+'px',height:s.h+'px'}"><i v-if="pages>1">{{n}}</i></div>
    <div v-if="ghost" class="pv-ghost" aria-hidden="true" :style="{inset:s.m+'px',bottom:'auto'}"><b>Your name</b><span style="width:34%"></span><em></em><span v-for="w in [92,96,71]" :style="{width:w+'%'}"></span><em></em><span v-for="w in [48,30,88,93,64]" :style="{width:w+'%'}"></span></div>
    <div ref="body" class="pv-body" :style="{left:s.m+'px',top:s.m+'px',width:s.w-2*s.m+'px'}"><sheet :resume="resume" :layout="layout"/></div></div></div></div>`,
};
