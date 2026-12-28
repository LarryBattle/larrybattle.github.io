import { ref, computed, watch, nextTick, onMounted, onUnmounted } from '../../../shared/vue.js';
import { D, go, startHost, finishHost, hostLessons, markSeen } from '../state.js';
import { LEVELS, pool } from '../logic/bank.js';
import { ready } from '../logic/packs.js';
import * as G from '../logic/game.js';
import { say } from '../../../shared/ui.js';
import { Stage, Podium, Review, beep, typing } from './common.js';
export const CHANNEL = 'lb.game_show.screen';
const Setup = {
  setup() {
    const error = ref(''), p = D.hostPrefs, packs = computed(() => D.packs.map(k => ({ id: k.id, title: k.title || 'Untitled pack', n: ready(k).length }))), have = computed(() => p.src in LEVELS ? pool(p.src).length : packs.value.find(k => k.id === p.src)?.n ?? 0);
    if (!(p.src in LEVELS) && !D.packs.some(k => k.id === p.src)) p.src = 'family';
    return { team: ref(""), revealed: ref(false), D, p, LEVELS, packs, have, error, MARKS: G.MARKS,
      add() { const free = G.KEYS.find(k => !D.teams.some(t => t.key === k)) ?? ''; D.teams.push({ name: `Team ${D.teams.length + 1}`, key: free }); },
      key(t, e) { t.key = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(-1); e.target.value = t.key; },
      start() {
        const names = D.teams.map(t => t.name.trim().toLowerCase()), keys = D.teams.map(t => t.key).filter(Boolean);
        error.value = names.some(n => !n) ? 'Give every team a name.' : new Set(names).size < names.length ? 'Two teams have the same name.' : new Set(keys).size < keys.length ? 'Two teams have the same buzz key.' : !have.value ? 'That pack has no finished questions yet.' : '';
        if (!error.value) { startHost(); nextTick(() => document.querySelector('.stage [data-focus]')?.focus({ preventScroll: true })); scrollTo(0, 0); }
      } };
  },
  template: `<form class="card host-setup" @submit.prevent="start"><div class="split"><h2 data-focus tabindex="-1">Host a game</h2><button type="submit" class="btn big">Start the game</button></div><p v-if="error" class="lb-bad" role="alert">{{error}}</p>
<details class="rehearsal"><summary>Rehearse one question · no scores saved</summary>
<p>With a second screen, you see the answer and teams see the question. Keep the host window private.</p>
<div class="two"><div v-for="side in ['Host','Teams']" :key="side">
<svg width="96" height="56" viewBox="0 0 96 56" aria-hidden="true"><rect x="8" y="4" width="80" height="42" rx="5" fill="#fff8de" stroke="currentColor" stroke-width="3"/><path d="M28 52h40" stroke="currentColor" stroke-width="4"/><path d="M35 25l10 9 16-19" v-if="side==='Host'||revealed" fill="none" stroke="#007052" stroke-width="5"/><circle v-else cx="48" cy="25" r="12" fill="#e07610"/></svg>
<p><b>{{side}}</b> · How many sides has a triangle?</p><p>{{side==='Host'||revealed?'3 sides':'2, 3 or 4 sides?'}}</p></div></div>
<div class="lb-row"><button v-for="name in ['Foxes','Owls']" :key="name" type="button" class="btn small" :disabled="!!team" @click="team=name">{{name}} buzz</button>
<button type="button" class="btn small" :disabled="!team||revealed" @click="revealed=true">Show answer</button><button type="button" class="link" @click="team='';revealed=false">Reset rehearsal</button></div>
<p role="status">{{revealed?'The answer is now visible on both screens.':team?team+' buzzed. Ask for their answer, then reveal it.':'Tap a team to buzz in.'}}</p></details>
<div class="two"><fieldset><legend>Teams</legend><ul class="teams"><li v-for="(t,i) in D.teams" :key="i"><mark-icon :name="MARKS[i]" :data-team="i"/><label><span class="lb-sr">Team {{i+1}} name</span><input v-model="t.name" maxlength="24" autocomplete="off"></label><label class="keybox"><span>Key</span><input :value="t.key" @input="key(t,$event)" @focus="$event.target.select()" maxlength="2" autocomplete="off" autocapitalize="characters" :aria-label="'Buzz key for '+(t.name||'team '+(i+1))"></label><button v-if="D.teams.length>2" type="button" class="x" :aria-label="'Remove '+(t.name||'team '+(i+1))" @click="D.teams.splice(i,1)">×</button></li></ul><button v-if="D.teams.length<6" type="button" class="btn small" @click="add">Add a team</button><p class="fine">Teams share one keyboard to buzz in, or the host taps the team's name.</p></fieldset>
<div class="fields"><label>Questions<select v-model="p.src"><optgroup label="Ready to play"><option v-for="(l,k) in LEVELS" :key="k" :value="k">{{l.name}}, all topics</option></optgroup><optgroup v-if="packs.length" label="My packs"><option v-for="k in packs" :key="k.id" :value="k.id" :disabled="!k.n">{{k.title}} ({{k.n}})</option></optgroup></select></label>
<label>How many<select v-model.number="p.len"><option v-for="n in [5,10,15,20]" :key="n" :value="n">{{n}}</option><option :value="200">All {{have}}</option></select></label>
<label>A wrong answer costs<select v-model.number="p.penalty"><option :value="0">Nothing</option><option :value="5">5 points</option><option :value="10">10 points</option></select></label>
<label class="tick"><input type="checkbox" v-model="D.prefs.sound"> Buzzer sound</label></div></div></form>` };
export const HostView = {
  components: { Setup, Stage, Podium, Review },
  setup() {
    const h = computed(() => D.host), v = computed(() => h.value && G.publicView(h.value)), linked = ref(false), blocked = ref(false), privately = ref(false), log = ref(''); let ch = null;
    const up = computed(() => h.value?.buzz ?? -1), shown = computed(() => h.value && G.isShown(h.value)), allOut = computed(() => v.value?.teams.every(t => t.out)), last = computed(() => h.value.i === h.value.qs.length - 1);
    const status = computed(() => { if (!h.value) return ''; const t = v.value.teams; if (up.value >= 0) return `${t[up.value].name} buzzed. Tap the answer they give, or press Right or Wrong.`; if (shown.value) { const w = t.find(x => x.won); return w ? `${w.name} got it.` : 'No points this time.'; } return allOut.value ? 'Every team has had a go. Show the answer.' : t.some(x => x.out) ? 'Not that one. The other teams can buzz.' : 'Buzzers are open.'; });
    const post = () => { if (ch && v.value) ch.postMessage(JSON.stringify({ type: 'state', v: v.value })); };
    const buzz = i => { if (G.buzz(h.value, i)) beep(i); };
    const judge = (ok, pick = -1) => { const e = G.judge(h.value, ok, pick); if (e) log.value = `${h.value.teams[e.team].name}: ${ok ? 'right' : 'wrong'}, ${e.delta} points`; };
    const pick = i => { if (up.value < 0) return say('First tap the team that is answering.'); judge(i === h.value.qs[h.value.i].a, i); };
    const undo = id => { const e = G.undo(h.value, id ?? h.value.ev.at(-1)?.id); if (e) log.value = `Took back ${e.delta} points for ${h.value.teams[e.team].name}.`; };
    const next = async () => { if (last.value) finishHost(h.value); else { G.next(h.value); markSeen(h.value.qs[h.value.i].id); } await nextTick(); if (h.value.done) document.querySelector('.podium [data-focus]')?.focus(); };
    const show = () => { G.show(h.value); h.value.buzz = -1; };
    function press(k) { const g = h.value; if (!g || g.done) return false; const t = g.teams.findIndex(x => x.key && x.key === k.toUpperCase()); if (t >= 0) buzz(t); else if (k.length === 1 && '1234'.includes(k)) { if (up.value >= 0 && !v.value.wrong.includes(+k - 1)) pick(+k - 1); } else if (k === '0') shown.value || show(); else if (k === 'ArrowRight') shown.value && next(); else if (k === 'Backspace') undo(); else return false; return true; }
    const key = e => { if (!typing(e) && press(e.key)) e.preventDefault(); };
    onMounted(() => {
      addEventListener('keydown', key);
      if ('BroadcastChannel' in window) { ch = new BroadcastChannel(CHANNEL); ch.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.type === 'hello') { linked.value = true; privately.value = true; blocked.value = false; post(); } else if (m.type === 'bye') { linked.value = false; privately.value = false; } else if (m.type === 'key' && typeof m.key === 'string') press(m.key); }; ch.postMessage(JSON.stringify({ type: 'ping' })); }
    });
    onUnmounted(() => { removeEventListener('keydown', key); ch?.close(); });
    watch(v, post, { deep: true });
    return { D, h, v, G, linked, blocked, privately, up, shown, allOut, last, status, log, buzz, judge, pick, undo, next, show, go, lessons: computed(() => hostLessons(h.value)), can: 'BroadcastChannel' in window,
      kinds: { right: 'right', wrong: 'wrong', adjust: 'changed by hand' },
      big() { const w = window.open(location.pathname + location.search + '#screen', 'slightly-richer-screen', 'popup,width=1280,height=760'); blocked.value = !w; },
      end() { finishHost(h.value); nextTick(() => document.querySelector('.podium [data-focus]')?.focus()); }, rematch() { if (!startHost()) { D.host = null; } }, fresh() { D.host = null; nextTick(() => document.querySelector('.host-setup [data-focus]')?.focus()); } };
  },
  template: `<setup v-if="!h"/><section v-else-if="h.done" class="over"><div class="card"><podium :teams="v.teams" :title="h.title"/><div class="lb-row"><button type="button" class="btn big" @click="rematch">{{h.source.type==='pack'?'Rematch':'Rematch, new questions'}}</button><button type="button" class="btn" @click="fresh">Change teams or pack</button></div></div><review :list="lessons" :title="h.title" label="Questions no team got right"/></section>
<section v-else class="hosting"><stage :v="v" live :secret="privately&&!shown?h.qs[h.i].a:-1" @team="buzz" @pick="pick"/>
<div class="desk card"><p class="status" role="status">{{status}}</p><div class="desk-row"><button type="button" class="btn yes" :disabled="up<0" @click="judge(true)">Right</button><button type="button" class="btn no" :disabled="up<0" @click="judge(false)">Wrong</button><button type="button" class="btn" :disabled="shown" @click="show">Show answer</button><button type="button" class="btn main" @click="next">{{last?'Finish':shown?'Next question':'Skip question'}}</button><button type="button" class="btn small" :disabled="!h.ev.length" @click="undo()">Undo last score</button></div>
<div class="desk-more"><details><summary>Change scores</summary><ul class="adjust"><li v-for="(t,i) in v.teams" :key="i"><span>{{t.name}}: {{t.score}}</span><button type="button" class="btn small" :aria-label="'Take 5 points from '+t.name" @click="G.adjust(h,i,-5)">−5</button><button type="button" class="btn small" :aria-label="'Give 5 points to '+t.name" @click="G.adjust(h,i,5)">+5</button></li></ul><ol v-if="h.ev.length" class="log"><li v-for="e in [...h.ev].reverse().slice(0,30)" :key="e.id"><span>Question {{e.q+1}}, {{h.teams[e.team].name}}: {{e.delta>0?'+':''}}{{e.delta}} ({{kinds[e.kind]}})</span><button type="button" class="link" :aria-label="'Undo '+e.delta+' for '+h.teams[e.team].name+' on question '+(e.q+1)" @click="undo(e.id)">Undo</button></li></ol></details>
<details><summary>Big screen</summary><p v-if="linked"><b>The big screen is connected.</b> Drag that window to the projector. The answer is marked in this window only.</p><template v-else-if="can"><p>Opens a second window without the answers. Move it to the projector and keep this one to yourself.</p><p v-if="blocked" class="lb-bad" role="alert">The browser blocked the new window. Allow pop-ups for this page, or carry on with this window alone.</p></template><p v-else>This browser cannot link two windows, so show this one. The answer stays hidden until you show it.</p><button v-if="can" type="button" class="btn small" @click="big">{{linked?'Bring it back to the front':'Open the big screen'}}</button><label class="tick"><input type="checkbox" v-model="privately"> Mark the answer in this window</label><p v-if="privately&&!linked" class="lb-bad">Anyone who can see this window can see the answer.</p></details>
<details><summary>Keys</summary><p>Team keys buzz in. <kbd>1</kbd> to <kbd>4</kbd> pick the team's answer, <kbd>0</kbd> shows the answer, <kbd>→</kbd> goes on after that, and <kbd>Backspace</kbd> undoes the last score.</p><label class="tick"><input type="checkbox" v-model="D.prefs.sound"> Buzzer sound</label></details>
<button type="button" class="link" @click="end">End the game here</button></div><p class="lb-sr" role="status">{{log}}</p></div></section>` };
/** The projector window. It only ever receives what the audience may see. */
export const ScreenView = {
  components: { Stage, Podium },
  setup() {
    const v = ref(null); let ch = null; const send = m => ch?.postMessage(JSON.stringify(m));
    const key = e => { if (typing(e)) return; if (e.key.length === 1 || ['ArrowRight', 'Backspace'].includes(e.key)) send({ type: 'key', key: e.key }); }, bye = () => send({ type: 'bye' }), hello = e => e.persisted && send({ type: 'hello' });
    onMounted(() => { if ('BroadcastChannel' in window) { ch = new BroadcastChannel(CHANNEL); ch.onmessage = e => { try { const m = JSON.parse(e.data); if (m.type === 'state') v.value = m.v; if (m.type === 'ping') send({ type: 'hello' }); } catch { } }; send({ type: 'hello' }); } addEventListener('keydown', key); addEventListener('pagehide', bye); addEventListener('pageshow', hello); });
    onUnmounted(() => { bye(); ch?.close(); removeEventListener('keydown', key); removeEventListener('pagehide', bye); removeEventListener('pageshow', hello); });
    return { v };
  },
  template: `<div class="screen"><podium v-if="v&&v.done" class="card" :teams="v.teams" :title="v.title"/><stage v-else-if="v" :v="v"/><section v-else class="card narrow"><h2 data-focus tabindex="-1">Waiting for the host</h2><p>This is the big screen. Start a hosted game in another window of this browser and it will show up here.</p><a class="btn" href="#host">Host a game in this window</a></section></div>` };
