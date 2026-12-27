import { ref, reactive, computed, watch, onMounted, onBeforeUnmount } from '../../../shared/vue.js';
import { D, ui, shownSets, say, newId } from '../state.js';
import { addMonths } from '../../../shared/dates.js';
import { copy } from '../../../shared/share.js';
import { saveFile } from '../../../shared/files.js';
import { ShareBox } from '../../../shared/ui.js';
import { showMonth, describe } from '../logic/rules.js';
import { BUILT_IN, SNIPPETS, pretty } from '../logic/templates.js';
import { DATE_FORMATS, PLACEHOLDERS, readTemplate } from '../logic/template.js';
import { runScript, convert, DEFAULT_CODE, DEFAULT_TEMPLATE } from '../logic/own-script.js';
import { fillIn, templateText, nameOf, scriptLines } from '../md.js';
import { ShapeMark } from '../parts.js';
const CONDITIONS = [['"on": "monday"', 'A weekday. Also "weekday", "weekend", or a list'], ['"nth": 1, "on": "monday"', 'First Monday. Use -1 for the last'], ['"every": 2, "from": "2027-01-05"', 'Every two weeks from that date. Add "unit": "days" for days'], ['"week": 2', 'Second calendar row of the month'], ['"day": 15', 'Day of the month. Use -1 for the last'], ['"month": [6, 7]', 'Only in these months'], ['"has": "tasks"', 'Only when that list is not empty'], ['"setting": "daily"', 'Only when the daily checklist box is ticked'], ['"not": { … }', 'The opposite. "all" and "any" take lists']];
export const MarkdownView = {
  components: { ShareBox, ShapeMark },
  setup() {
    const out = reactive({ text: '', errors: [], cut: false, busy: false }), sharing = ref(false), seen = ref(false); let timer = 0, turn = 0, gone = false;
    const use = computed(() => D.md.use), mine = computed(() => D.md.mine.find(m => m.id === use.value)), code = computed(() => D.md.code);
    async function make() {
      const my = ++turn;
      if (use.value === 'script') {
        if (!code.value.on) { Object.assign(out, { text: '', errors: [], cut: false, busy: false }); return; }
        out.busy = true; const r = await runScript({ template: code.value.template, code: code.value.script, month: ui.month, format: D.md.format, daily: D.md.daily, lines: scriptLines() }); if (my !== turn || gone) return;
        Object.assign(out, { busy: false, text: r.text ?? '', cut: false, errors: r.error ? [{ where: 'your script', message: r.error }] : [] }); return;
      }
      const src = templateText(use.value); if (src === undefined) { D.md.use = 'month'; return; }
      const r = fillIn(src, ui.month); Object.assign(out, { busy: false, errors: r.errors ?? [], cut: !!r.cut }); if (r.text !== undefined) out.text = r.text;
    }
    watch(() => JSON.stringify([ui.month, D.md, D.categories, D.tasks, shownSets.value, D.settings.first]), () => { clearTimeout(timer); timer = setTimeout(make, use.value === 'script' ? 450 : 150); }); onMounted(make); onBeforeUnmount(() => { gone = true; clearTimeout(timer); });
    const save = ext => { saveFile(`${ui.month}-todo.${ext}`, out.text, ext === 'md' ? 'text/markdown' : 'text/plain'); say('Saved to your downloads.'); };
    const addMine = text => { const id = newId(); D.md.mine.push({ id, text }); D.md.use = id; };
    return {
      D, ui, out, use, mine, code, sharing, seen, BUILT_IN, SNIPPETS, DATE_FORMATS, PLACEHOLDERS, CONDITIONS, nameOf, showMonth, describe, shownSets, save, move: n => { ui.month = addMonths(ui.month + '-01', n).slice(0, 7); },
      about: computed(() => BUILT_IN.find(b => b.id === use.value)?.about ?? (use.value === 'script' ? 'Your own code, on this device only' : 'Your own template')), async copyOut() { say(await copy(out.text) === 'copied' ? 'Copied.' : 'Copying was blocked by the browser. Select the text instead.'); },
      edit() { const t = structuredClone(BUILT_IN.find(b => b.id === use.value).template); t.name = `My ${t.name.replace(/^My /, '').toLowerCase()}`; addMine(pretty(t)); },
      fresh() { addMine(pretty({ format: 'month-board-template', version: 1, name: 'My template', body: ['# {month}', '', { days: { on: 'weekday' }, do: ['## {date}', '- [ ] ', ''] }] })); },
      insert(s) {
        try { const t = JSON.parse(mine.value.text); if (!Array.isArray(t.body)) throw 0; t.body.push(JSON.parse(s)); mine.value.text = pretty(t); say('Added at the end.'); }
        catch { const el = document.getElementById('tpl'), a = el.selectionStart; mine.value.text = mine.value.text.slice(0, a) + s + mine.value.text.slice(a); say('Added where the cursor was.'); }
      },
      tidy() { try { mine.value.text = pretty(JSON.parse(mine.value.text)); } catch { say('Fix the error first.'); } },
      remove() { const i = D.md.mine.findIndex(m => m.id === use.value), [old] = D.md.mine.splice(i, 1); D.md.use = 'month'; say('Template deleted.', () => { D.md.mine.splice(i, 0, old); D.md.use = old.id; }); },
      openTpl(e) { const f = e.target.files[0]; e.target.value = ''; f?.text().then(t => { if (t.length > 20000) return say('That file is too large for a template.'); addMine(t); }); }, saveTpl() { saveFile('month-board-template.json', mine.value.text, 'application/json'); },
      tplPayload: computed(() => { if (!mine.value) return null; const r = readTemplate(mine.value.text); return r.ok ? { v: 1, template: r.template } : null; }),
      startScript() { D.md.code.saved = true; if (D.md.code.script === DEFAULT_CODE && D.md.code.template === DEFAULT_TEMPLATE) D.md.code.on = true; D.md.use = 'script'; }, turnOn() { D.md.code.on = true; seen.value = false; make(); }, turnOff() { D.md.code.on = false; },
      converted: computed(() => use.value === 'script' ? convert(code.value.template, code.value.script) : null), doConvert() { const t = convert(code.value.template, code.value.script); if (t) { addMine(t); say('Converted. The script is still there if you want it.'); } },
      resetScript() { const o = { ...D.md.code }; Object.assign(D.md.code, { template: DEFAULT_TEMPLATE, script: DEFAULT_CODE, saved: true, on: true }); say('Back to the original script.', () => Object.assign(D.md.code, o)); },
      print: () => print(), all: () => { ui.calendarFor = [...shownSets.value]; },
    };
  },
  template: `<div class="page wide"><div class="bar"><button type="button" class="round" aria-label="Previous month" @click="move(-1)">‹</button><h2 tabindex="-1" aria-live="polite">Export {{showMonth(ui.month)}}</h2><button type="button" class="round" aria-label="Next month" @click="move(1)">›</button></div>
    <div class="exportg"><section class="card" aria-labelledby="md-h"><h3 id="md-h">As Markdown</h3>
      <label class="field">Layout<select v-model="D.md.use"><optgroup label="Ready to use"><option v-for="b in BUILT_IN" :key="b.id" :value="b.id">{{b.template.name}}</option></optgroup><optgroup v-if="D.md.mine.length" label="Mine"><option v-for="m in D.md.mine" :key="m.id" :value="m.id">{{nameOf(m)}}</option></optgroup><optgroup v-if="code.saved" label="Advanced"><option value="script">Custom JavaScript (this device only)</option></optgroup></select></label><p class="soft">{{about}}.</p>
      <div class="two"><label class="field">Date format<select v-model="D.md.format"><option v-for="f in DATE_FORMATS" :key="f[0]" :value="f[0]">{{f[1]}}</option></select></label><label class="tick"><input type="checkbox" v-model="D.md.daily">Daily checklist under each day</label></div>
      <p class="soft">Checklist: {{D.categories.join(', ')||'no categories'}}. <a href="#tasks">Change the categories</a></p>
      <div v-if="!mine&&use!=='script'" class="acts"><button type="button" @click="edit">Make my own version</button><button type="button" @click="fresh">Start a new template</button><label class="filebtn"><input type="file" accept=".json,application/json" @change="openTpl"><span>Open a template file</span></label></div>

      <div v-if="mine" class="tpled"><label class="field" for="tpl">Template <small>(JSON, saved as you type)</small></label><textarea id="tpl" class="code" v-model="mine.text" rows="16" spellcheck="false" autocapitalize="off" maxlength="20000" :aria-invalid="out.errors.length>0" aria-describedby="tpl-err"></textarea>
        <div id="tpl-err" role="status"><p v-if="!out.errors.length" class="fine">This template works.</p><ul v-else class="errs"><li v-for="e in out.errors" :key="e.where+e.message"><b>In {{e.where}}:</b> {{e.message}}</li></ul></div>
        <fieldset class="snips"><legend>Add a piece</legend><button v-for="s in SNIPPETS" :key="s[0]" type="button" @click="insert(s[1])">{{s[0]}}</button></fieldset>
        <div class="acts"><button type="button" class="strong" :disabled="!tplPayload" @click="sharing=true">Share this template</button><button type="button" @click="saveTpl">Save as a file</button><button type="button" @click="tidy">Tidy up</button><button type="button" @click="remove">Delete</button></div>
        <details><summary>Placeholders and conditions</summary><table class="ref"><caption>Placeholders, used inside text</caption><tbody><tr v-for="(p,k) in PLACEHOLDERS" :key="k"><th scope="row"><code>{{'{'+k+'}'}}</code></th><td>{{p.help}}</td></tr><tr><th scope="row"><code>{categories}</code></th><td>Any list as one line. The lists are categories, dates, tasks, openTasks, monthTasks and your own</td></tr></tbody></table>
          <table class="ref"><caption>Conditions, for "days" and "if"</caption><tbody><tr v-for="c in CONDITIONS" :key="c[0]"><th scope="row"><code>{{c[0]}}</code></th><td>{{c[1]}}</td></tr></tbody></table><p>Date pieces: YYYY, MMMM, MMM, MM, D, Do, dddd, ddd. Put plain words in [brackets]. The layout "Household month" shows rules, lists and conditions together.</p></details></div>

      <div v-if="use==='script'" class="tpled"><p class="warn"><b>This is real code and it stays on this device.</b> It runs apart from the page with no access to your data, storage or the network, and is stopped after 2 seconds. It is never part of a shared link.</p>
        <p v-if="!code.on" class="lb-bad">The script is off. Read it below before you turn it on.</p>
        <label class="field" for="js-t">Text, with \${name} where the script fills in</label><textarea id="js-t" class="code" v-model="code.template" rows="9" spellcheck="false" autocapitalize="off"></textarea>
        <label class="field" for="js-c">Script <small>(a JavaScript object)</small></label><textarea id="js-c" class="code" v-model="code.script" rows="12" spellcheck="false" autocapitalize="off"></textarea>
        <template v-if="!code.on"><label class="tick"><input type="checkbox" v-model="seen">I have read this script and I trust it</label><div class="acts"><button type="button" class="strong" :disabled="!seen" @click="turnOn">Turn it on</button></div></template>
        <ul v-if="out.errors.length" class="errs" role="status"><li v-for="e in out.errors" :key="e.message"><b>In {{e.where}}:</b> {{e.message}}</li></ul>
        <p v-if="converted" class="banner">This script only does what the standard one does. <button type="button" class="text" @click="doConvert">Convert it to a template</button> to share it safely.</p>
        <div class="acts"><button v-if="code.on" type="button" @click="turnOff">Turn it off</button><button type="button" @click="resetScript">Restore the original</button></div></div>
      <p v-if="use!=='script'" class="soft"><button type="button" class="text" @click="startScript">Advanced: use custom JavaScript on this device</button></p></section>

      <section class="card result" aria-labelledby="out-h"><h3 id="out-h">Result</h3><label class="lb-sr" for="out">Markdown for {{showMonth(ui.month)}}</label><textarea id="out" class="code" readonly :value="out.text" rows="22" :class="{old:out.errors.length}"></textarea><p v-if="out.cut" class="lb-bad">The result was too long and was cut off.</p><p v-if="out.errors.length&&out.text" class="soft">This is the last version that worked.</p>
        <div class="acts"><button type="button" class="strong" :disabled="!out.text" @click="copyOut">Copy</button><button type="button" :disabled="!out.text" @click="save('md')">Save as .md</button><button type="button" :disabled="!out.text" @click="save('txt')">Save as .txt</button></div></section>
      <section class="card"><h3>As a calendar file</h3><p v-if="!D.sets.length">Save some dates first. <a href="#month">Go to the calendar</a></p><template v-else><ul class="plain"><li v-for="s in D.sets" :key="s.id"><shape-mark :c="s.color"/><span><b>{{s.name}}</b> <small>{{describe(s)}}</small></span><button type="button" class="text" @click="ui.calendarFor=[s]">Save<span class="lb-sr"> {{s.name}}</span></button></li></ul><div class="acts"><button v-if="shownSets.length>1" type="button" @click="all">Save all shown dates</button></div></template></section>
      <section class="card"><h3>On paper</h3><p>One page with {{showMonth(ui.month)}}, your dates and the tasks for the month. Sets that are hidden on the calendar are left out.</p><div class="acts"><button type="button" @click="print">Print this month</button></div></section></div>
    <share-box v-if="mine" v-model:open="sharing" title="Share this template" kind="tpl" :payload="tplPayload" :includes="['the template “'+nameOf(mine)+'”, with any lists typed in it']" :leaves-out="['your dates','your tasks','custom JavaScript']" text="A Month Board template"/></div>`,
};
