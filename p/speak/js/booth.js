// Practicing one phrase at a time: check the words, compare by ear, or shadow the voice.
import { ref, reactive, computed, watch, nextTick, onMounted, onBeforeUnmount } from '../../shared/vue.js';
import { canListen } from '../../shared/speech.js';
import { ModalBox } from '../../shared/ui.js';
import { reveal } from '../../shared/motion.js';
import { saveFile } from '../../shared/files.js';
import { check as compare, tokenKey, bare } from './match.js';
import { studio, stopAll, say, check, finishCheck, canRecord, record, finishRecording, play, loop } from './studio.js';
import { data, lang, tag, language, mode, voiceList, onDevice, deviceKnown, recheckDevice, voiceOptions, maker } from './state.js';
import { Wave } from './wave.js';
import { Mika } from './mika.js';
const ROUNDS = 3, SLOW = 0.6;
export const Booth = {
  components: { ModalBox, Wave, Mika },
  props: { items: Array, title: String, sub: String, done: Object, at: Number, slow: Boolean, mark: Function },
  emits: ['go', 'finish'],
  setup(props, { emit }) {
    const item = computed(() => props.items[Math.min(props.at, props.items.length - 1)]);
    const s = reactive({ partial: '', error: '', result: null, url: '', rating: false, round: 0, word: -1, shaky: [], rated: '', voiceNote: '' });
    const asking = ref(false), main = ref(null); let blob = null, undo = null;
    const drop = () => { if (s.url) URL.revokeObjectURL(s.url); blob = null; };
    const reset = () => { stopAll(); drop(); undo = null; Object.assign(s, { partial: '', error: '', result: null, url: '', rating: false, round: 0, word: -1, shaky: [], rated: '', voiceNote: '' }); };
    watch([() => item.value?.id, tag, mode], reset, { flush: 'sync' });
    const busy = computed(() => ['listen', 'record', 'asking'].includes(studio.phase));

    /* voice */
    const starts = computed(() => { let i = 0; const gap = lang.value === 'zh' || lang.value === 'ja' ? 0 : 1; return item.value.tokens.map(t => { const a = i; i += t.text.length + gap; return a; }); });
    const onWord = i => { s.word = starts.value.findLastIndex(a => a <= i); };
    const noVoice = r => { s.word = -1; s.voiceNote = r === 'failed' ? 'The voice did not play. Try again, or choose another voice in Settings.' : ''; };
    const hear = async rate => { const r = await say(item.value.text, { ...voiceOptions(rate), onWord }); noVoice(r); return r; };
    const hearWord = async (t, i) => { if (busy.value) return; s.word = i; await say(bare(t.text), voiceOptions(SLOW)); s.word = -1; };

    /* outcomes */
    const wordsOf = idx => idx.map(i => item.value.tokens[i]).map(t => ({ text: bare(t.text), key: tokenKey(t.text, lang.value) })).filter(w => w.key);
    const settle = (good, idx) => { undo = props.mark(item.value, good, wordsOf(idx)) ?? null; s.rated = good ? 'good' : 'shaky'; };

    /* check my words */
    async function startCheck() {
      await deviceKnown(); if (!onDevice.value && !data.service) { stopAll(); asking.value = true; return; }
      Object.assign(s, { partial: '', error: '', result: null, rated: '', word: -1 }); const p = item.value, local = onDevice.value;
      const r = await check({ lang: tag.value, local, seconds: 10, onPartial: t => { s.partial = t; } }); if (!r) return;
      s.partial = ''; if (r.error) { s.error = r.error; if (local && /cannot recognize/.test(r.error)) recheckDevice(); return; }
      const out = compare(p.tokens, r.heard, lang.value, p.whole); s.result = out;
      if (out.pass) settle(true, []); else if (out.missed) settle(false, out.words.flatMap((w, i) => w.ok ? [] : [i]));
    }
    const allow = () => { data.service = true; asking.value = false; nextTick(startCheck); };
    const without = () => { asking.value = false; data.mode = 'ear'; };
    const misheard = () => { undo?.(); settle(true, []); s.result = { ...s.result, words: s.result.words.map(w => ({ ...w, ok: true })), missed: 0, pass: true, own: true }; };

    /* by ear and shadowing */
    async function startRecord() {
      drop(); Object.assign(s, { error: '', url: '', rating: false, rated: '', shaky: [], word: -1 }); const r = await record(); if (!r) return; if (r.error) { s.error = r.error; return; }
      blob = r.blob; s.url = URL.createObjectURL(blob); s.rating = true;
    }
    const comparing = ref('');
    const both = async () => {
      if (comparing.value) return;
      const clip = s.url;
      comparing.value = 'voice';
      try {
        if (await say(item.value.text, voiceOptions()) !== 'done' || clip !== s.url) return;
        comparing.value = 'me';
        await play(clip);
      } finally { comparing.value = ''; }
    };
    const missedIndex = computed(() => s.result?.words?.findIndex(w => !w.ok) ?? -1);
    const keep = () => saveFile(`${bare(item.value.text).replace(/[\\/:*?"<>|.]+/g, '').slice(0, 40) || 'recording'}.${/mp4/.test(blob.type) ? 'm4a' : /ogg/.test(blob.type) ? 'ogg' : 'webm'}`, blob, blob.type);
    async function startShadow() {
      Object.assign(s, { error: '', rating: false, rated: '', shaky: [], round: 0 }); const r = await loop(item.value.text, { ...voiceOptions(data.shadowRate), onWord }, ROUNDS, i => { s.round = i; s.word = -1; });
      if (r === 'stopped') { return; } noVoice(r); s.round = 0; if (r === 'done') s.rating = true;
    }
    const stopShadow = () => { stopAll(); s.round = 0; s.word = -1; s.rating = true; };
    const rate = good => { settle(good, good ? [] : s.shaky); s.rating = false; };

    // On a small screen the outcome can land below the fold.
    watch(() => [s.rating, s.rated, s.result, s.error], () => { if (s.rating || s.rated || s.result || s.error) nextTick(() => reveal(document.querySelector('.step'), 'nearest')); });
    const press = () => {
      if (mode.value === 'check') return studio.phase === 'listen' ? finishCheck() : canListen() ? startCheck() : null;
      if (mode.value === 'ear') return studio.phase === 'record' ? finishRecording() : studio.phase === 'asking' ? stopAll() : canRecord() ? startRecord() : (s.rating = true);
      return s.round ? stopShadow() : startShadow();
    };
    const label = computed(() => mode.value === 'check' ? (studio.phase === 'listen' ? 'Listening. Press when done' : s.result || s.error ? 'Say it again' : 'Say it')
      : mode.value === 'ear' ? (studio.phase === 'record' ? 'Recording. Press to stop' : studio.phase === 'asking' ? 'Waiting for permission' : !canRecord() ? 'I said it' : s.url ? 'Record again' : 'Record yourself')
        : s.round ? `Round ${s.round} of ${ROUNDS}. Press to stop` : 'Start shadowing');
    const verdict = computed(() => {
      const r = s.result; if (s.error) return s.error; if (s.rated && !r) return s.rated === 'good' ? 'Marked as good.' : 'Marked as shaky. It will come back soon.'; if (!r) return '';
      if (r.own) return 'Counted as said right.'; if (r.pass) return r.words.length > 1 ? 'Every word was heard.' : 'It was heard.';
      if (!r.missed) return `Every word was heard, along with something extra: ${r.extra}. Try once more.`;
      const n = r.words.length; return n > 1 ? `${n - r.missed} of ${n} words heard.` : 'The word was not heard.';
    });
    const last = computed(() => props.at >= props.items.length - 1);
    const next = () => { stopAll(); if (last.value) emit('finish'); else emit('go', props.at + 1); };
    const go = i => { stopAll(); emit('go', i); };
    // The space bar works the big button and the arrow keys change phrase, unless another control has focus.
    const keys = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || document.querySelector('dialog[open]')) return; const el = e.target.closest?.('a,button,input,select,textarea,summary,[role=slider],canvas[tabindex]');
      if (e.code === 'Space' && !el) { e.preventDefault(); press(); } else if (!el || el.tagName === 'BUTTON') { if (e.key === 'ArrowRight' && !last.value) go(props.at + 1); if (e.key === 'ArrowLeft' && props.at) go(props.at - 1); }
    };
    const hide = () => { if (document.hidden && studio.phase !== 'off') { const open = busy.value; stopAll(); s.round = 0; s.partial = ''; if (open) s.error = 'The microphone was switched off because you left this tab.'; } };
    onMounted(() => { addEventListener('keydown', keys); document.addEventListener('visibilitychange', hide); addEventListener('pagehide', stopAll); });
    onBeforeUnmount(() => { reset(); removeEventListener('keydown', keys); document.removeEventListener('visibilitychange', hide); removeEventListener('pagehide', stopAll); });
    const state = (i) => { const w = s.result?.words[i]; return w ? (w.ok ? 'ok' : 'miss') : ''; };
    const mood = computed(() => s.rated === 'good' ? 'glad' : 'rest');
    const setMode = m => { data.mode = m; };
    return { comparing, missedIndex, s, item, studio, data, lang, tag, language, mode, voiceList, onDevice, maker, asking, main, busy, label, verdict, last, mood, state, hear, hearWord, press, allow, without, misheard, play, both, keep, rate, next, go, setMode, say, voiceOptions, bare, canListen: canListen(), canRecord: canRecord(), SLOW,
      dotName: id => ({ ok: 'said well', shaky: 'shaky', skip: 'skipped' })[props.done[id]] ?? 'not done yet' };
  },
  template: `<div class="booth">
  <mika :mood="mood"></mika>
  <section class="cue" aria-labelledby="cue-h">
    <header class="cue-head"><div><h2 id="cue-h" tabindex="-1">{{title}}</h2><p v-if="sub">{{sub}}</p></div><p class="count">{{at+1}} of {{items.length}}</p></header>
    <ol v-if="items.length<=10" class="dial" :class="{many:items.length>6}" aria-label="Phrases in this set"><li v-for="(p,i) in items" :key="p.id"><button type="button" :class="done[p.id]" :aria-current="i===at?'step':null" :aria-label="'Phrase '+(i+1)+', '+dotName(p.id)" @click="go(i)"><i aria-hidden="true"></i><svg v-if="done[p.id]==='ok'" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.500l3.500 3.500L13 4.500"/></svg><svg v-else-if="done[p.id]==='shaky'" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 9q2-5 4 0t4 0 4-1"/></svg><span v-else aria-hidden="true">{{i+1}}</span></button></li></ol>

    <fieldset class="modes"><legend>Way to practice</legend>
      <label v-if="canListen"><input type="radio" name="mode" :checked="mode==='check'" @change="setMode('check')"><span>Check my words<small>See what was heard</small></span></label>
      <label><input type="radio" name="mode" :checked="mode==='ear'" @change="setMode('ear')"><span>By ear<small>{{canRecord?'Record and compare':'Listen and repeat'}}</small></span></label>
      <label><input type="radio" name="mode" :checked="mode==='shadow'" @change="setMode('shadow')"><span>Shadow<small>Speak along, mic off</small></span></label></fieldset>
    <div class="phrase-box">
      <p class="mean">{{item.mean||'Say this aloud'}}</p>
      <p class="lb-sr" :lang="tag">{{item.text}}</p>
      <div class="phrase" :class="{spaced:lang!=='zh'&&lang!=='ja',long:item.text.length>(lang==='zh'||lang==='ja'||lang==='ko'?13:26)}" :lang="tag" role="group" aria-label="Words. Press one to hear it slowly."><button v-for="(t,i) in item.tokens" :key="item.id+i" type="button" class="tok" :class="[state(i),{now:s.word===i}]" @click="hearWord(t,i)"><span class="tok-t">{{t.text}}</span><span v-if="state(i)" class="tok-r" lang="en"><template v-if="state(i)==='ok'"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.500l3.500 3.500L13 4.500"/></svg><span class="lb-sr">heard</span></template><template v-else><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg><span v-if="s.result.words[i].got">heard “<span :lang="tag">{{s.result.words[i].got}}</span>”</span><template v-else>not heard</template></template></span></button></div>
      <p v-if="item.sound" class="sound" :lang="tag+'-Latn'">{{item.sound}}</p>
      <p v-if="item.note" class="note">{{item.note}}</p>
      <div class="lb-row hear"><button type="button" :disabled="busy||voiceList?.length===0" @click="hear(slow?SLOW:1)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L13 19V5L7.500 9.500zM16.500 9q2 3 0 6M19 6.500q4 5.500 0 11"/></svg>Hear it</button><button v-if="!slow" type="button" :disabled="busy||voiceList?.length===0" @click="hear(SLOW)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L13 19V5L7.500 9.500zM17 9v6"/></svg>Slowly</button></div>
      <p v-if="voiceList&&!voiceList.length" class="hint">This browser has no {{language.name}} voice. You can add one in your device’s language settings, or try another browser. Microsoft Edge offers many voices online. You can still practice speaking here.</p>
      <p v-if="s.voiceNote" class="hint">{{s.voiceNote}}</p>
    </div>

    <div class="deck">
      <wave v-if="mode!=='shadow'"></wave>
      <label v-else class="speed"><span class="speed-l">Speed</span><output>{{data.shadowRate.toFixed(1)}}×</output><input type="range" min="0.5" max="1.2" step="0.1" v-model.number="data.shadowRate" :disabled="!!s.round"></label>
      <button ref="main" type="button" class="mic" :class="{on:busy||s.round}" :disabled="(mode==='shadow'&&voiceList?.length===0)||(mode==='check'&&!canListen)" @click="press"><svg viewBox="0 0 48 48" aria-hidden="true"><template v-if="busy||s.round"><rect x="15" y="15" width="18" height="18" rx="3" class="fill"/></template><template v-else-if="mode==='shadow'"><path d="M8 24q4-14 8 0t8 0 8 0 8 0"/><path d="M12 33q4-8 8 0t8 0 8 0" opacity=".6"/></template><template v-else><rect x="18" y="8" width="12" height="20" rx="6" class="fill"/><path d="M12 23a12 12 0 0 0 24 0M24 35v6M17 41h14"/></template></svg><span>{{label}}</span></button>
      <p v-if="studio.quiet&&busy" class="hint">No sound is reaching the microphone. Check that it isn’t muted.</p>
      <p v-else-if="s.partial" class="partial" :lang="tag">{{s.partial}}</p>
      <p v-else-if="mode==='check'&&!busy&&!s.result" class="where"><template v-if="onDevice">Your browser checks {{language.name}} itself. Your voice stays on this device.</template><template v-else-if="data.service">Your voice may go to {{maker?maker+'’s':'your browser maker’s'}} speech service to be checked. <button type="button" class="link" @click="asking=true">Change</button></template><template v-else>You choose how your voice is handled before the microphone goes on.</template></p>
      <p v-else-if="mode==='ear'&&!busy&&!s.url" class="where"><template v-if="canRecord">Hear the phrase, record yourself, then play both. The recording stays in this tab and is gone when you move on.</template><template v-else>This browser cannot record. Hear the phrase, say it, then judge for yourself.</template><template v-if="!canListen"> This browser has no speech recognition, so words are not checked for you.</template></p>
      <p v-else-if="mode==='shadow'&&!s.round&&!s.rating&&!s.rated" class="where">The voice says the phrase three times. Speak along with it, just behind. The microphone stays off.</p>
    </div>

    <p class="verdict" :class="s.error?'bad':s.result?.pass||s.rated==='good'?'good':''" role="status">{{verdict}}</p>
    <p v-if="s.result&&!s.result.own&&!s.result.pass" class="heard">Heard: <b :lang="tag">{{s.result.said}}</b></p>
    <p v-if="missedIndex >= 0 && !s.result.own" class="hint">Recognition can miss clear speech.
      <button type="button" class="link" :disabled="busy || !voiceList?.length" @click="hearWord(item.tokens[missedIndex],missedIndex)">Hear “{{item.tokens[missedIndex].text}}” slowly</button>, then try the full phrase again.</p>
    <div v-if="s.url" class="compare" :data-playing="comparing" role="group" aria-label="Compare"><button type="button" :disabled="busy||!voiceList?.length" @click="say(item.text,voiceOptions())">Voice</button><button type="button" :disabled="busy" @click="play(s.url)">Me</button><button type="button" :disabled="busy||!voiceList?.length" @click="both">Both in a row</button><button type="button" class="link" @click="keep">Download my recording</button></div>
    <div v-if="s.rating" class="rate"><fieldset v-if="item.tokens.length>1"><legend>Which words felt shaky? Leave them all empty if none did.</legend><label v-for="(t,i) in item.tokens" :key="i"><input type="checkbox" :value="i" v-model="s.shaky"><span :lang="tag">{{bare(t.text)||t.text}}</span></label></fieldset><p v-else>How did it go?</p><div class="lb-row"><button type="button" @click="rate(true)" :disabled="!!s.shaky.length">Sounded good</button><button type="button" @click="rate(false)">Still shaky</button></div></div>
    <div class="lb-row step"><button v-if="s.error&&mode==='check'" type="button" @click="setMode('ear')">Practice by ear instead</button><button v-if="s.result&&s.result.missed&&!s.result.own" type="button" @click="misheard">I said it right</button><button type="button" :class="{'lb-main':s.rated==='good'}" class="next" @click="next">{{last?'Finish':s.rated?'Next phrase':'Skip'}}</button></div>
    <p class="keys">Space bar: {{mode==='shadow'?'start or stop':'microphone'}}. Arrow keys: other phrases.</p>
  </section>
  <modal-box v-model:open="asking" title="Before the microphone goes on"><p>To check your words, your browser may send the sound of your voice to {{maker?maker+'’s':'its maker’s'}} speech service. That company turns it into text under its own privacy policy. This page only gets the text and never stores your voice.</p><p>You can also practice without it. You record yourself and compare by ear, and your voice stays on this device.</p><div class="lb-row"><button type="button" class="lb-main" @click="allow">Check my words</button><button type="button" @click="without">Practice by ear</button></div><p class="lb-small">You can change this later in Settings.</p></modal-box>
</div>`,
};
