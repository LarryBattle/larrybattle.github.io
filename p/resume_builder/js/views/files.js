import { ref, computed } from '../../../shared/vue.js';
import { D, cur, store, bringIn, title } from '../state.js';
import { readResume, toJsonResume, toText, toWord } from '../convert.js';
import { COLORS, PAPERS, MARGINS } from '../model.js';
import { saveFile } from '../../../shared/files.js';
import { say, DataBox } from '../../../shared/ui.js';
export default {
  components: { DataBox }, emits: ['print', 'share'],
  setup() {
    const note = ref(''), bad = ref(''), jbad = ref(''), now = () => JSON.stringify(toJsonResume(cur.value.resume), null, 2), opened = ref(!!D.json);
    const file = () => (cur.value.resume.name.trim() || 'my').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-resume';
    const take = (text, name) => { bad.value = note.value = ''; try { const { resume, notes } = readResume(text); bringIn(resume, null, name); note.value = `Opened${resume.name ? ' the résumé of ' + resume.name : ''}. ${notes}`; return true; } catch (e) { bad.value = e.message; return false; } };
    return {
      D, cur, store, title, note, bad, jbad, opened,
      async load(e) { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 3e6) return bad.value = 'That file is too large to be a résumé in text form.'; take(await f.text(), f.name.replace(/\.\w+$/, '')); },
      paste() { if (take(D.paste, 'Pasted résumé')) D.paste = ''; },
      text: () => saveFile(file() + '.txt', '\ufeff' + toText(cur.value.resume, cur.value.layout)), json: () => saveFile(file() + '.json', now(), 'application/json'),
      word: () => { const l = cur.value.layout, p = PAPERS[l.paper]; saveFile(file() + '.doc', toWord(cur.value.resume, l, COLORS[l.color][1], [p[1], p[2]], MARGINS[l.margin][1]), 'application/msword'); },
      toggle(e) { opened.value = e.target.open; if (e.target.open && !D.json) D.json = now(); if (!e.target.open && !D.jsonBroken && D.json === now()) D.json = ''; },
      apply() { jbad.value = ''; try { const { resume, notes } = readResume(D.json), c = cur.value, was = c.resume; c.resume = resume; D.jsonBroken = false; D.json = now(); note.value = ''; say('Changes applied. ' + notes, () => { c.resume = was; D.json = now(); }); } catch (e) { jbad.value = e.message; } },
      fresh() { D.json = now(); D.jsonBroken = false; jbad.value = ''; }, stale: computed(() => D.json && !D.jsonBroken && D.json !== now()),
    };
  },
  template: `<section aria-labelledby="t-files"><h2 id="t-files" class="plate" tabindex="-1">Files</h2>
  <div class="panel plainp"><h3>Save as PDF</h3><p>In the print window, choose <b>Save as PDF</b>. If it offers headers and footers, switch them off. The text in the PDF can be selected and searched.</p><button type="button" class="btn red" @click="$emit('print')">Print or save PDF</button></div>
  <div class="panel plainp"><h3>Save in another format</h3><div class="lb-row"><button type="button" @click="word">Word (.doc)</button><button type="button" @click="text">Plain text</button><button type="button" @click="json">JSON Resume</button></div><p class="lb-small">The Word file has one simple column so it stays easy to edit. JSON Resume is an open format that other résumé tools can read.</p></div>
  <div class="panel plainp"><h3>Open a résumé</h3><p>JSON Resume, a file from the older version of this app, or plain text with headings such as Experience and Education.</p><label class="lb-file btnfile"><input type="file" accept=".json,.txt,.md,application/json,text/plain" @change="load"><span>Choose a file</span></label>
    <label class="f"><span>Or paste the text</span><textarea rows="3" v-model="D.paste"></textarea></label><button type="button" class="btn" :disabled="!D.paste.trim()" @click="paste">Read pasted text</button><p v-if="bad" class="lb-bad" role="alert">{{bad}}</p><p role="status">{{note}}</p></div>
  <div class="panel plainp"><h3>Share</h3><p><b>Layout:</b> the look only, with none of your words.</p><button type="button" class="btn" @click="$emit('share','layout')">Share this layout</button><p><b>Résumé:</b> a copy anyone with the link can read. For a job application, send the PDF instead.</p><button type="button" class="btn" @click="$emit('share','resume')">Share this résumé…</button></div>
  <details class="panel plainp" :open="opened||D.jsonBroken" @toggle="toggle"><summary><h3>Advanced: edit as JSON</h3></summary><p v-if="D.jsonBroken" class="note">This is what the older version of the app had saved. It has a typo, so it could not be opened. Fix it and apply, or keep a copy.</p><p v-else class="lb-small">{{title(cur)}}, in the JSON Resume format.</p>
    <label class="f"><span class="lb-sr">Résumé as JSON</span><textarea class="code" rows="14" spellcheck="false" v-model="D.json"></textarea></label><p v-if="jbad" class="lb-bad" role="alert">{{jbad}}</p><div class="lb-row"><button type="button" class="lb-main" @click="apply">Apply changes</button><button type="button" @click="fresh">Reload from the form</button></div><p v-if="stale" class="lb-small">This text differs from the form. Apply it to use it.</p></details>
  <div class="panel plainp"><h3>All your data</h3><data-box :store="store"/></div></section>`,
};
