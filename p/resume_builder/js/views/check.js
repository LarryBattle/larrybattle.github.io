import { computed, ref } from '../../../shared/vue.js';
import { review } from '../review.js';
import { toText } from '../convert.js';
import { cur, fit } from '../state.js';
import { EXAMPLE } from '../example.js';
import { copy } from '../../../shared/share.js';
import { say } from '../../../shared/ui.js';
export default {
  setup() {
    // Rows stay while they are being fixed, so a tip never vanishes from under the cursor.
    const held = ref(null), out = computed(() => review(cur.value.resume, { exampleName: EXAMPLE.name })), rows = computed(() => { const h = held.value, l = out.value.bullets; return h && !l.some(r => r.id === h.id) ? [...l.slice(0, h.at), { ...h.row, tips: [] }, ...l.slice(h.at)] : l; });
    const text = computed(() => toText(cur.value.resume, cur.value.layout));
    return { out, rows, text, fit, side: computed(() => cur.value.layout.template === 'side'), hold: (row, at) => held.value = { id: row.id, row, at }, drop: () => held.value = null, async copyText() { say(await copy(text.value) === 'copied' ? 'Copied.' : 'Select the text and copy it instead.'); } };
  },
  template: `<section aria-labelledby="t-check"><h2 id="t-check" class="plate" tabindex="-1">Check</h2>
  <div class="panel plainp"><h3>The page</h3><p v-if="!out.page.length">Nothing missing: name, contact details and dates are all there.</p><ul v-else class="marks"><li v-for="t in out.page" :key="t">{{t}}</li></ul><p v-if="fit.pages">Estimated length: {{fit.pages}} {{fit.pages===1?'page':'pages'}}. {{fit.pages>2?'Two is usually the most a reader will take in. Academic CVs are the exception.':''}}</p></div>
  <div class="panel plainp"><h3>Your bullets</h3><p class="lb-small">These come from simple rules, such as "has no number". You know your work, so ignore any that do not fit. Never add a number you cannot back up.</p>
    <p v-if="!out.total">There are no bullets yet. <a href="#write">Write one</a></p><p v-else-if="!rows.length">All {{out.total}} bullets pass every rule.</p><p v-else>{{out.bullets.length}} of {{out.total}} have a suggestion.</p>
    <ul class="fixes"><li v-for="(b,i) in rows" :key="b.id"><label class="f"><span>{{b.where||'Bullet'}}</span><textarea rows="2" v-model="b.bullet.text" @focus="hold(b,i)" @blur="drop"></textarea></label><ul v-if="b.tips.length" class="marks"><li v-for="t in b.tips" :key="t.kind">{{t.text}}</li></ul><p v-else class="done">✓ That passes now.</p></li></ul></div>
  <div class="panel plainp"><h3>What hiring software reads</h3><p>This is your résumé as plain text, in the order a program should copy it from the PDF. If it makes sense here, it should survive most application forms.</p><p v-if="side" class="note">You are using the side column. Some software mixes two columns together. One-column templates avoid that.</p><pre class="plain" tabindex="0" aria-label="Plain text version">{{text}}</pre><button type="button" class="btn" @click="copyText">Copy as text</button></div></section>`,
};
