// Who it's for, which of the ten views to use, and saved data.
import { D, S, plan, PARTS, isValid, complete, setAudience, setView, toast, canSpeak, setPart, partNow } from '../store.js';
import { taskText } from '../parse.js';
import { VIEWS } from '../views/index.js';
const { ref, computed } = Vue;
export default {
  template: `
<div class="pad gap settings"><h1>Settings</h1>
  <div class="seg full" role="group" aria-label="Who it’s for"><button v-for="(n,a) in {kids:'Kids',adult:'Adult'}" :key="a" :aria-pressed="D.aud===a" @click="setAudience(a)">{{n}}</button></div>
  <h2>What’s the trouble?</h2>
  <ul class="views"><li v-for="v in VIEWS" :key="v.id"><button :aria-pressed="D.view[D.aud]===v.id" @click="choose(v)"><span class="ic" v-html="icon(v.icon)"></span><span><q>{{v[D.aud].trouble}}</q><b>{{v[D.aud].name}}</b><span>{{v[D.aud].how}}</span></span></button></li></ul>
  <label for="name"><h2>Name</h2><input id="name" v-model="D.name" maxlength="20" autocomplete="off" placeholder="Optional"></label>
  <label v-if="canSpeak" class="tick"><input id="voice" type="checkbox" v-model="D.voice">Read each new step aloud</label>
  <voice-picker/>
  <div class="row"><button @click="S.tab='welcome'">Run setup again</button><button @click="S.tab='builder'">Build a routine</button><button @click="S.tab='reset'">Reset data</button></div>
  <details><summary>Move to another device</summary><div class="gap"><p class="mute">Your plan is saved only in this browser. Copy it here, then paste it there.</p>
  <div class="row"><button @click="copy(JSON.stringify(D))">Copy backup</button><button @click="copy(asText())">Copy as a list</button><button v-if="canPrint" @click="print">Print</button></div>
  <label for="restore">Paste a backup<textarea id="restore" v-model="pasted" rows="2"></textarea></label><p v-if="error" role="alert"><b>{{error}}</b></p>
  <button :disabled="!pasted.trim()" @click="restore">{{sure==='r'?'Tap again to replace everything':'Restore backup'}}</button></div></details>
  <p class="mute"><a href="guide.html" style="color:inherit">Sample routines and chores by age</a> · <a href="../../privacy.html" style="color:inherit">Privacy</a></p>
</div>`,
  setup() {
    const sure = ref(''), pasted = ref(''), error = ref(''); let timer;
    const twice = (k, go) => { clearTimeout(timer); if (sure.value === k) { sure.value = ''; go(); } else { sure.value = k; timer = setTimeout(() => { sure.value = ''; }, 4000); } };
    return {
      VIEWS, sure, pasted, error, canPrint: window.top === window, print: () => window.print(),
      choose(v) { setView(v.id); S.tab = 'today'; toast('Now using ' + v[D.aud].name); },
      asText: () => Object.entries(PARTS).map(([p, n]) => n + '\n' + plan.value.tasks.filter(t => t.part === p).map(t => '- ' + taskText(t)).join('\n')).join('\n\n'),
      async copy(text) { try { await navigator.clipboard.writeText(text); toast('Copied'); } catch { pasted.value = text; toast('Copying was blocked. Select it in the box below.'); } },
      restore() { let d; try { d = JSON.parse(pasted.value); } catch {} if (!isValid(d)) { error.value = 'That isn’t a backup from this app. Paste all of the text from Copy backup.'; return; } error.value = ''; twice('r', () => { Object.assign(D, complete(d)); pasted.value = ''; setPart(partNow()); S.tab = 'today'; toast('Restored'); }); },
    };
  },
};
