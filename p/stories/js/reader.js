// The reading page: one highlighted line, lanterns for the scenes, reading aloud and the ending.
import { h, ref, computed, watch, nextTick, onMounted, onUnmounted } from '../../shared/vue.js';
import { data, ui, today, savedWord } from './state.js';
import { sceneOf } from './text.js';
import { lookup } from './glossary.js';
import { openWord, wordKey } from './words.js';
import { sayAloud, hush, talk } from './voice.js';
import { LanternArt, StoryPic, MoreStories } from './art.js';
import { reveal, burst, animate } from '../../shared/motion.js';

/** One line of a story. Hard words are buttons; other words answer to a tap when their line is lit. */
const StoryLine = {
  props: { line: Object, on: Boolean, now: Number, own: Boolean, english: Boolean, saved: Object }, emits: ['pick', 'word'],
  setup(p, { emit }) {
    const tap = (e, t) => { if (String(getSelection() ?? '')) return; e.stopPropagation(); t.word && (p.on || (p.english && lookup(t.t))) ? emit('word', t) : emit('pick'); };
    return () => [h('span', { class: ['line', { on: p.on }], id: 'line-' + p.line.n, 'aria-current': p.on ? 'true' : null, onClick: () => { if (!String(getSelection() ?? '')) emit('pick'); } }, p.line.tokens.map(t => {
      if (!t.word) return t.em ? h('em', t.t) : t.t;
      const hard = p.english && lookup(t.t), kept = p.saved.has(wordKey(t.t, p.english)), cls = ['w', { hard, kept, now: p.on && p.now === t.at }], inner = t.em ? h('em', t.t) : t.t;
      return hard ? h('button', { type: 'button', class: cls, tabindex: p.on ? 0 : -1, 'aria-label': kept ? t.t + ', saved word' : null, onClick: e => tap(e, t) }, [inner]) : h('span', { class: cls, onClick: e => tap(e, t) }, [inner]);
    })), ' '];
  },
};

export const ReaderView = {
  components: { StoryLine, LanternArt, StoryPic, MoreStories },
  props: { story: Object, shared: Object }, emits: ['settle'],
  setup(props, { emit }) {
    const s = props.story, last = s.lines.length - 1, place = data.places[s.id];
    const fit = n => Math.min(last, Math.max(0, n | 0)), mine = place ? fit(place.n) : null;
    const n = ref(props.shared ? fit(props.shared.n) : mine ?? 0), playing = ref(false), now = ref(-1), quiet = ref(false), ended = ref(false), spoken = ref('');
    // A shared line never moves the reader's own place until they choose.
    const hold = ref(!!props.shared && mine !== null && mine !== n.value), banner = ref(!!props.shared);
    const scene = ref(sceneOf(s, n.value)), pic = computed(() => s.scenes[scene.value]?.pic), saved = computed(() => new Set(data.words.map(w => w.w)));
    const english = s.lang.startsWith('en'), wide = matchMedia('(min-width:1000px)'), isWide = ref(wide.matches), onWide = e => { isWide.value = e.matches; };
    let run = 0;
    if (!props.shared) data.last = s.id;
    const keep = () => { if (hold.value) return; data.last = s.id; if (n.value > 0) data.places[s.id] = { n: n.value, day: today() }; else delete data.places[s.id]; emit('settle'); };
    const show = (block = 'center') => nextTick(() => reveal(document.getElementById('line-' + n.value), block));
    function go(to, { voice = false } = {}) {
      to = fit(to); const moved = to !== n.value; n.value = to; now.value = -1; ended.value = false; scene.value = sceneOf(s, to); if (moved) { keep(); quiet.value = true; } show();
      if (!voice) { if (playing.value) play(); else spoken.value = s.lines[to].text; }
    }
    async function play() {
      const mineRun = ++run; playing.value = true; spoken.value = '';
      while (mineRun === run) {
        const r = await sayAloud(s.lines[n.value].text, { lang: s.lang, own: s.own, onWord: at => { if (mineRun === run) now.value = (s.lines[n.value].tokens.findLast(t => t.word && t.at <= at) ?? {}).at ?? -1; } });
        if (mineRun !== run) return; now.value = -1;
        if (r !== 'done') { playing.value = false; return; }
        if (n.value === last) { playing.value = false; return finish(); }
        go(n.value + 1, { voice: true });
      }
    }
    function stop() { run++; playing.value = false; now.value = -1; hush(); }
    const toggle = () => { if (playing.value) stop(); else { show(); play(); } };
    async function finish() {
      if (playing.value) stop();
      if (!hold.value) { const d = data.done[s.id]; data.done[s.id] = { times: (d?.times ?? 0) + 1, day: today() }; delete data.places[s.id]; data.last = ''; emit('settle'); }
      ended.value = true; quiet.value = false; await nextTick(); const box = document.getElementById('end-h'); box.focus({ preventScroll: true }); reveal(box.parentElement, 'start'); burst(document.querySelector('.end .lantern'), { colors: ['#ffcf6b', '#ffe6a8', '#f2a541'], count: 12 });
    }
    const again = () => { n.value = 0; scene.value = 0; ended.value = false; keep(); scrollTo(0, 0); document.getElementById('view-h').focus({ preventScroll: true }); };
    const next = () => n.value === last ? finish() : go(n.value + 1), back = () => go(n.value - 1);
    const toMine = () => { hold.value = false; banner.value = false; emit('settle'); go(mine); keep(); }, stay = () => { hold.value = false; banner.value = false; keep(); emit('settle'); };
    let origin;
    watch(() => ui.word, card => {
      if (card || !origin) return;
      const el = origin;
      origin = null;
      nextTick(() => {
        if (!el.isConnected) return;
        el.focus({ preventScroll: true });
        animate(el, [{ outline: '3px solid currentColor' }, { outline: '0px solid transparent' }], 650);
      });
    }, { flush: 'post' });
    const onWord = (line, t) => {
      origin = document.getElementById('line-' + line.n)?.querySelectorAll('.w')[line.tokens.filter(x => x.word && x.at < t.at).length];
      stop(); if (line.n !== n.value) go(line.n); openWord({ t: t.t, first: line.tokens.find(x => x.word) === t, s: line.text, story: s }); };
    const allWords = () => { stop(); ui.list = { line: s.lines[n.value], story: s }; };
    const share = () => { stop(); ui.share = { story: s, n: n.value }; };
    const key = e => { if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || document.querySelector('dialog[open]') || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return; if (e.key === 'ArrowRight') { e.preventDefault(); if (!ended.value) next(); } if (e.key === 'ArrowLeft') { e.preventDefault(); ended.value ? go(last) : back(); } };
    // The top bar comes back as soon as the reader reaches for it.
    let y = scrollY, tick = 0; const wake = () => { quiet.value = false; };
    const onScroll = () => {
      if (tick) return; tick = requestAnimationFrame(() => {
        tick = 0; if (scrollY < y - 40) wake(); y = scrollY; const el = document.getElementById('line-' + n.value)?.getBoundingClientRect(); if (!el) return;
        // On wide screens the picture follows what is in view when the lit line is not.
        if (el.bottom < 0 || el.top > innerHeight) { let k = 0; s.scenes.forEach((c, i) => { const r = document.getElementById('line-' + c.first)?.getBoundingClientRect(); if (r && r.top < innerHeight * .5) k = i; }); scene.value = k; } else scene.value = sceneOf(s, n.value);
      });
    };
    watch(() => [data.set.rate, data.set.voice, data.set.voices[s.lang]], () => { if (playing.value) play(); });
    watch(() => ui.settings, on => { if (on) stop(); });
    onMounted(() => { addEventListener('keydown', key); addEventListener('scroll', onScroll, { passive: true }); addEventListener('pointermove', wake); wide.addEventListener('change', onWide); document.fonts?.ready.then(() => { if (n.value > 0) show(); }); });
    onUnmounted(() => { stop(); talk.error = ''; removeEventListener('keydown', key); removeEventListener('scroll', onScroll); removeEventListener('pointermove', wake); wide.removeEventListener('change', onWide); });
    watch(quiet, q => { document.body.classList.toggle('quiet', q); }); onUnmounted(() => document.body.classList.remove('quiet'));
    const kept = computed(() => data.words.filter(w => w.from === s.id));
    return { s, n, last, playing, now, ended, spoken, hold, banner, scene, pic, saved, english, isWide, talk, data, ui, go, next, back, toggle, finish, again, toMine, stay, onWord, allWords, share, wake, kept, lit: computed(() => ended.value ? s.scenes.length : scene.value + 1), sceneName: i => s.lines[s.scenes[i].first].text.split(/\s+/).slice(0, 7).join(' ') };
  },
  template: `<article class="reader" :class="{own:s.own}" :lang="s.own?s.lang:null">
    <div v-if="banner" class="banner" lang="en"><p><b v-if="shared.savedWord">Here’s the sentence you saved.</b><b v-else>Someone shared this {{shared.line?'line':'story'}}.</b> <template v-if="hold">Your own place is saved.</template></p><div v-if="hold" class="lb-row"><button type="button" @click="toMine">Go to my place</button><button type="button" @click="stay">Read on from here</button></div><button v-else type="button" class="textbtn" @click="banner=false">OK</button></div>
    <header class="r-head"><h1 id="view-h" tabindex="-1">{{s.title}}</h1><p class="by">{{s.by}}</p><p v-if="english&&!s.own&&!data.words.length" class="lb-small" lang="en">Tap a word with dots under it to see what it means.</p></header>
    <aside class="stage" lang="en" aria-label="Scenes">
      <figure v-if="pic&&isWide" class="now-pic"><transition name="wash"><story-pic :key="pic.src" :pic="pic" eager/></transition></figure>
      <nav v-if="s.scenes.length>1" class="string" aria-label="Go to a scene"><button v-for="(c,i) in s.scenes" :key="i" type="button" :class="{here:i===scene}" :aria-current="i===scene?'true':null" :aria-label="'Scene '+(i+1)+' of '+s.scenes.length+': '+sceneName(i)" @click="go(c.first)"><lantern-art :lit="i<lit"/></button></nav>
      <p v-if="!ended && !s.own && !data.words.length && !n" class="lb-small">Tap a dotted word for its meaning. Find it again in Your words.</p><p v-if="!ended" class="count">Line {{n+1}} of {{last+1}}</p>
    </aside>
    <div class="book" :class="['f-'+data.set.font,'g'+data.set.gap,{dim:data.set.dim&&!ended}]" :style="{'--size':[1,1.120,1.250,1.450,1.700,2.050][data.set.size]+'rem'}">
      <template v-for="(p,i) in s.paras" :key="i"><figure v-if="p.pic&&!isWide"><story-pic :pic="p.pic" :eager="i<3"/></figure><p><story-line v-for="l in p.lines" :key="l.n" :line="l" :on="l.n===n&&!ended" :now="l.n===n?now:-1" :own="s.own" :english="english" :saved="saved" @pick="go(l.n)" @word="t=>onWord(l,t)"/></p></template>
      <p v-if="!ended" class="fin" lang="en"><button type="button" class="btn quietbtn" @click="finish">I have finished it</button></p>
    </div>
    <section v-if="ended" class="end" lang="en" aria-labelledby="end-h"><lantern-art lit big/><h2 id="end-h" tabindex="-1">The end</h2>
      <div v-if="s.talk" class="talk"><h3>Talk about it</h3><p>Three things to chat about with someone. There are no wrong answers.</p><ol><li v-for="q in s.talk" :key="q">{{q}}</li></ol></div>
      <div class="mywords"><h3>Your words from here</h3><p v-if="!kept.length">You have not saved any. Tap a word with dots under it to see what it means and keep it.</p><template v-else><ul class="chips"><li v-for="w in kept" :key="w.w">{{w.w}}</li></ul><p><a class="btn" href="#words">Go over your words</a></p></template></div>
      <div class="lb-row"><button type="button" @click="again">Read it again</button><button v-if="!s.own" type="button" @click="share">Share this story</button><a class="btn quietbtn" href="#home">All stories</a></div>
      <more-stories v-if="!s.own"/>
    </section>
    <p class="lb-sr" role="status" :lang="s.lang">{{spoken}}</p>
    <div v-if="!ended" class="bar" lang="en" role="group" aria-label="Reading controls"><p v-if="talk.error" class="talkerr" role="alert">{{talk.error}}</p>
      <button type="button" class="b" :disabled="n===0" @click="back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg><span>Back</span></button>
      <button type="button" class="b" @click="toggle"><svg viewBox="0 0 24 24" aria-hidden="true"><path v-if="playing" d="M8 5v14M16 5v14"/><path v-else d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 010 6M18 6.500a8 8 0 010 11"/></svg><span>{{playing?'Pause':'Read to me'}}</span></button>
      <button type="button" class="b" @click="allWords"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.500h11a2 2 0 012 2v13H7a2 2 0 01-2-2zM8.500 9h6M8.500 12.500h4"/></svg><span>Words</span></button>
      <button v-if="!s.own" type="button" class="b" @click="share"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 7.500L12 3.500l4 4M5 12v7.500h14V12"/></svg><span>Share</span></button>
      <button type="button" class="b go" @click="next"><span>{{n===last?'Finish':'Next'}}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
    </div></article>`,
};
