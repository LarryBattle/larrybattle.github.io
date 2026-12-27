import { computed, ref, nextTick } from '../../../shared/vue.js';
import { BASICS, SECTIONS, KEYS, entry, bullet, entryName, isEmpty, uid } from '../model.js';
import { cur, viewer, example, D } from '../state.js';
import { SortList, FieldBox } from '../parts.js';
import { Sato } from '../sato.js';
const BASIC = { name: ['Rowan Ashdown', 'name'], title: ['Operations Coordinator', 'organization-title'], email: ['you@example.com', 'email', 'email'], phone: ['(216) 555-0142', 'tel', 'tel'], location: ['Fairview, OH', 'off'], linkedin: ['linkedin.com/in/you', 'url'], website: ['example.com', 'url'] };
export default {
  components: { SortList, FieldBox, Sato },
  setup() {
    const r = computed(() => cur.value.resume), opened = ref(new Set(['experience'])), fresh = ref(new Set()), more = ref(false), start = new Map();
    const keys = computed(() => cur.value.layout.order.filter(k => r.value[k].length || ['experience', 'education', 'skills'].includes(k) || opened.value.has(k)));
    const rest = computed(() => KEYS.filter(k => !keys.value.includes(k)));
    const put = key => { const e = entry(key); if (SECTIONS[key].bullets) e.bullets.push(bullet()); r.value[key].push(e); fresh.value.add(e.id); return e; };
    const focus = async sel => { await nextTick(); document.querySelector(sel)?.focus(); };
    if (!r.value.experience.length && isEmpty(r.value)) put('experience');
    return {
      r, keys, rest, BASICS, BASIC, S: SECTIONS, entryName, more, fresh, empty: computed(() => isEmpty(r.value)), hidden: k => cur.value.layout.hide.includes(k),
      add(key) { opened.value.add(key); const e = put(key); focus(`#e-${e.id} input`); },
      addBullet(e, i = e.bullets.length) { const b = bullet(); e.bullets.splice(i, 0, b); focus(`#b-${b.id} textarea`); },
      enter(e, i, ev) { if (ev.isComposing || ev.shiftKey) return; ev.preventDefault(); this.addBullet(e, i + 1); },
      pasteLines(e, i, ev) { const t = ev.clipboardData?.getData('text/plain') ?? '', ls = t.split(/\r?\n/).map(s => s.replace(/^\s*[-•*▪●]\s*/, '').trim()).filter(Boolean); if (ls.length < 2) return; ev.preventDefault(); const own = e.bullets[i]; if (own.text.trim()) e.bullets.splice(i + 1, 0, ...ls.map(l => bullet(l))); else { own.text = ls[0]; e.bullets.splice(i + 1, 0, ...ls.slice(1).map(l => bullet(l))); } },
      addLink() { r.value.links.push({ id: uid(), label: '', url: '' }); focus('.links li:last-child input'); },
      // Decided once per entry, so moving one never opens or closes it.
      isOpen(key, e, i) { if (!start.has(e.id)) start.set(e.id, fresh.value.has(e.id) || i === 0 && r.value[key].length < 4); return start.get(e.id); }, showExample() { viewer.value = { kind: 'example', resume: example(), layout: cur.value.layout }; scrollTo(0, 0); }, D,
    };
  },
  template: `<section aria-labelledby="t-write"><h2 id="t-write" class="plate" tabindex="-1">Write</h2>
  <div v-if="empty" class="sato"><Sato mood="hello"/><div class="say"><p><b>Your name, a job title and one role.</b> That is enough for a first page. It forms beside you as you type.</p><p class="lb-row"><button type="button" @click="showExample">See an example</button><a class="btn" href="#files">Open a file</a></p></div></div>
  <fieldset class="panel"><legend>You</legend><div class="grid"><field-box v-for="(b,k) in BASIC" :key="k" v-model="r[k]" :label="BASICS[k]" :eg="b[0]" :auto="b[1]" :type="b[2]"/></div>
    <details class="in" :open="more||!!r.address||!!r.links.length"><summary>Street address and more links</summary><field-box v-model="r.address" label="Street address (most résumés leave it out)"/>
      <sort-list :list="r.links" what="link" :name="l=>l.label" class="links"><template #default="{item:l}"><div class="grid"><field-box v-model="l.label" label="Name" eg="Portfolio"/><field-box v-model="l.url" label="Address" eg="example.com/work"/></div></template></sort-list><button type="button" class="add" @click="addLink">Add a link</button></details></fieldset>
  <fieldset class="panel"><legend>Summary</legend><field-box v-model="r.summary" area hide label="Summary" eg="Two or three lines: what you do, for how long, and what you want next."/><p class="lb-small">You can skip this if your last job title says it all.</p></fieldset>
  <fieldset v-for="key in keys" :key="key" class="panel" :class="'sec-'+key"><legend>{{S[key].name}}</legend><p v-if="hidden(key)" class="lb-small">Hidden from the page. Change that under Look.</p>
    <sort-list :list="r[key]" :what="S[key].one" :name="e=>entryName(key,e)"><template #default="{item:e,i}"><details class="entry" :id="'e-'+e.id" :open="isOpen(key,e,i)"><summary>{{entryName(key,e)}}</summary>
      <div class="grid"><field-box v-for="(f,k) in S[key].fields" :key="k" v-model="e[k]" :label="f[0]" :eg="f[1]"/></div>
      <field-box v-if="S[key].body" v-model="e[S[key].body]" area :label="S[key].bodyLabel" :eg="key==='skills'?'Inventory control, Excel, Food safety':''"/>
      <template v-if="S[key].bullets||e.bullets.length"><p class="lab" :id="'l-'+e.id">What you did</p><sort-list slim :list="e.bullets" what="bullet"><template #default="{item:b,i:n}"><div :id="'b-'+b.id"><label class="f"><span class="lb-sr">Bullet {{n+1}}</span><textarea rows="2" v-model="b.text" placeholder="Did what, for whom, with what result" @keydown.enter="enter(e,n,$event)" @paste="pasteLines(e,n,$event)"></textarea></label></div></template></sort-list>
      <button type="button" class="add" @click="addBullet(e)">Add a bullet</button></template></details></template></sort-list>
    <button type="button" class="add" @click="add(key)">Add a {{S[key].one}}</button></fieldset>
  <div class="panel plainp"><h3>Add a section</h3><div class="lb-row"><button v-for="k in rest" :key="k" type="button" @click="add(k)">{{S[k].name}}</button></div><p class="lb-small">In summaries and bullets, <code>**bold**</code>, <code>*italic*</code> and <code>[words](https://example.com)</code> work. Enter starts a new bullet.</p></div></section>`,
};
