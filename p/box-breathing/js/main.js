// Puts the parts together: which view is showing, and what happens when a session starts, changes and ends.
import { createApp, ref, computed, watch } from '../../shared/vue.js';
import { ToastBar } from '../../shared/ui.js';
import { data, pattern, experience, chosenTrack, store } from './state.js';
import { TRACKS } from './data/tracks.js';
import { session, now, hooks, start, pause, resume, stop, active } from './core/session.js';
import { label } from './core/breath.js';
import { onFrame, setQuality } from './core/painter.js';
import * as audio from './core/audio.js';
import { uploads, load } from './core/library.js';
import { Overview } from './views/overview.js';
import { Stage } from './views/stage.js';
import { PacePanel } from './views/pace.js';
import { SoundPanel } from './views/sound.js';
import { Steps } from './views/steps.js';
import { IntroPanel } from './views/intro.js';
import { SettingsPanel } from './views/settings.js';

const App = {
  components: { Overview, Steps, Stage, PacePanel, SoundPanel, SettingsPanel, IntroPanel, ToastBar },
  setup() {
    const known = () => data.started || data.history.length > 0;
    const view = ref(known() ? 'overview' : 'steps'), // newcomers are guided, everyone else can start with one tap
       panel = ref(''); let saved = null, lock = null, minutes = 0;
    const music = () => audio.playMusic(chosenTrack());
    const sound = computed(() => {
      const id = data.music.id; if (id === 'none') return data.cue === 'off' ? 'Off' : 'Cues only';
      return id === 'match' ? 'Matched' : id === 'synth' ? 'Built-in' : (TRACKS.find(t => t.id === id) ?? uploads.find(u => u.id === id))?.name ?? 'Built-in';
    });
    // Keep the screen on while breathing.
    async function awake(on) { try { if (on && !lock) { lock = await navigator.wakeLock?.request('screen') ?? null; lock?.addEventListener('release', () => { lock = null; }); if (!['run', 'settle'].includes(session.status)) lock?.release(); } else if (!on) lock?.release(); } catch { lock = null; } }
    function record() {
      if (!session.rounds) return; saved = { at: new Date().toISOString(), experience: experience.value.id, pace: label(session.pattern), seconds: session.seconds, rounds: session.rounds, felt: '' };
      data.history.push(saved); if (data.history.length > 500) data.history.shift(); saved = data.history.at(-1);
    }
    hooks.side = (side, seconds) => { audio.cue(data.cue === 'off' && experience.value.sound ? 'tone' : data.cue, side, seconds); if (data.vibrate) audio.buzz(side); };
    hooks.change = s => { awake(s === 'run' || s === 'settle'); if (s === 'paused') audio.hush(); else if (s === 'run' || s === 'settle') audio.unhush(); };
    hooks.done = () => { record(); audio.stopMusic(6); };
    onFrame(() => audio.follow(active() ? now.level : .7));
    watch(() => ({ ...data.music }), m => audio.setMusic(m), { immediate: true });
    watch(() => data.quality, setQuality, { immediate: true });
    watch(() => data.experience, () => { if (active() && data.music.id === 'match') { music(); if (session.status === 'paused') audio.hush(); } });
    watch(pattern, p => { if (active()) session.next = label(p) === label(session.pattern) ? null : { ...p }; });
    // Leaving the tab pauses: a hidden page is slowed down by the browser, so the timing would be wrong.
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    // The link in the page header works as a plain link without this script.
    document.getElementById('how-link')?.addEventListener('click', e => { e.preventDefault(); panel.value = 'intro'; });
    // The first session waits longer before it starts, so there is time to read what to do.
    function begin(m = data.minutes) { minutes = m; audio.unlock(); saved = null; panel.value = ''; start(pattern.value, m, known() ? undefined : 10); data.started = true; view.value = 'stage'; scrollTo(0, 0); music(); }
    load().catch(() => { });
    return {
      view, panel, sound, session,
      begin, again: () => begin(minutes),
      carryOn() { audio.unlock(); view.value = 'stage'; scrollTo(0, 0); resume(); },
      toOverview() { if (active()) pause(); else stop(); view.value = 'overview'; },
      end() { record(); stop(); audio.stopMusic(.3); },
      felt(f) { if (saved) saved.felt = f; store.save(); },
    };
  },
  template: `<steps v-if="view==='steps'" @start="begin()" @skip="view='overview'"></steps>
  <overview v-else-if="view==='overview'" :sound="sound" @start="begin()" @resume="carryOn" @end="end" @panel="p=>panel=p"></overview>
  <stage v-else :busy="!!panel" @overview="toOverview" @again="again" @felt="felt" @panel="p=>panel=p"></stage>
  <pace-panel :open="panel==='pace'" @update:open="panel=''"></pace-panel><sound-panel :open="panel==='sound'" @update:open="panel=''"></sound-panel><settings-panel :open="panel==='settings'" @update:open="panel=''"></settings-panel>
  <intro-panel :open="panel==='intro'" @update:open="panel=''" @guide="panel='';view='steps'"></intro-panel>
  <toast-bar></toast-bar>`,
};
createApp(App).mount('#app');
