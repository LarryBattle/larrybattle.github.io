// Cues, music, and the person's own files.
import { ref, reactive, watch } from '../../../shared/vue.js';
import { ModalBox, say } from '../../../shared/ui.js';
import { data, chosenTrack, experience } from '../state.js';
import { TRACKS } from '../data/tracks.js';
import { uploads, add, rename, remove, MAX_MB } from '../core/library.js';
import { playMusic, stopMusic, unlock, unhush, cue } from '../core/audio.js';
import { active, session } from '../core/session.js';
export const SoundPanel = {
  components: { ModalBox }, props: { open: Boolean }, emits: ['update:open'],
  setup(props) {
    const error = ref(''), busy = ref(false), editing = ref(''), name = ref(''), hearing = ref(false), found = reactive({}), canBuzz = 'vibrate' in navigator && matchMedia('(pointer: coarse)').matches;
    // Which of the app's own tracks have a file yet.
    watch(() => props.open, on => { if (!on) { if (hearing.value && !active()) stopMusic(.4); hearing.value = false; editing.value = ''; error.value = ''; return; } for (const t of TRACKS) if (!found[t.id]) fetch(t.file, { method: 'HEAD' }).then(r => { found[t.id] = r.ok; }, () => { found[t.id] = false; }); });
    const play = () => { unlock(); if (session.status !== 'paused') unhush(); playMusic(chosenTrack()); };
    function pick(id) { data.music.id = id; if (active() || hearing.value) play(); }
    function listen() { hearing.value = !hearing.value; hearing.value ? play() : stopMusic(.4); }
    async function take(files) { error.value = ''; busy.value = true; for (const f of files) { const bad = await add(f); if (bad) error.value = bad; else pick(uploads.at(-1).id); } busy.value = false; }
    async function drop(u) { const was = data.music.id; try { const back = await remove(u.id); if (was === u.id) pick('match'); say(`“${u.name}” deleted`, async () => { await back(); data.music.id = was; }); } catch { error.value = 'That track could not be deleted. Try again.'; } }
    const tryCue = k => { data.cue = k; if (session.status === 'run') return; unlock(); cue(k, 'in', 2); };
    return { data, TRACKS, uploads, found, experience, error, busy, editing, name, hearing, canBuzz, MAX_MB, active, pick, listen, take, drop, tryCue, mb: n => (n / 1e6).toFixed(1) + ' MB', startEdit(u) { editing.value = u.id; name.value = u.name; }, async endEdit(u) { await rename(u.id, name.value); editing.value = ''; } };
  },
  template: `<modal-box :open="open" title="Sound" @update:open="v=>$emit('update:open',v)"><div @dragover.prevent @drop.prevent="take($event.dataTransfer.files)">
  <fieldset><legend>Cues</legend><div class="seg"><label v-for="[k,n] in [['tone','Chimes'],['voice','Voice'],['off','Off']]" :key="k"><input type="radio" name="cue" :checked="data.cue===k" @change="tryCue(k)"><span>{{n}}</span></label></div>
    <p v-if="experience.sound&&data.cue==='off'" class="lb-small">{{experience.name}} is for closed eyes, so it still plays chimes.</p>
    <label v-if="canBuzz" class="check"><input type="checkbox" v-model="data.vibrate"> Vibrate at each change</label></fieldset>
  <fieldset><legend>Music</legend>
    <ul class="list"><li><label><input type="radio" name="music" :checked="data.music.id==='match'" @change="pick('match')"><span><b>Match the experience</b></span></label></li>
      <li><label><input type="radio" name="music" :checked="data.music.id==='synth'" @change="pick('synth')"><span><b>Built-in surf and chord</b></span></label></li>
      <li v-for="t in TRACKS" :key="t.id"><label><input type="radio" name="music" :checked="data.music.id===t.id" :disabled="!found[t.id]" @change="pick(t.id)"><span><b>{{t.name}}</b><small v-if="found[t.id]===false">Coming soon</small></span></label></li>
      <li v-for="u in uploads" :key="u.id"><form v-if="editing===u.id" class="edit" @submit.prevent="endEdit(u)"><input v-model="name" aria-label="Track name" maxlength="80"><button type="submit">Save</button></form>
        <template v-else><label><input type="radio" name="music" :checked="data.music.id===u.id" @change="pick(u.id)"><span><b>{{u.name}}</b><small>Yours, {{mb(u.size)}}</small></span></label><span class="row-acts"><button type="button" @click="startEdit(u)" :aria-label="'Rename '+u.name">Rename</button><button type="button" @click="drop(u)" :aria-label="'Delete '+u.name">Delete</button></span></template></li>
      <li><label><input type="radio" name="music" :checked="data.music.id==='none'" @change="pick('none')"><span><b>No music</b></span></label></li></ul>
    <div class="lb-row"><label class="lb-file"><input type="file" accept="audio/*,.mp3,.m4a,.ogg,.wav,.flac" multiple @change="take([...$event.target.files]);$event.target.value=''"><span>{{busy?'Adding…':'Add your own music'}}</span></label><button v-if="!active()" type="button" @click="listen">{{hearing?'Stop':'Listen'}}</button></div>
    <p v-if="error" class="lb-bad" role="alert">{{error}}</p><p class="lb-small">Up to {{MAX_MB}} MB each. Files stay in this browser and are not sent anywhere.</p>
    <label class="slide">Music volume<input type="range" min="0" max="1" step=".01" v-model.number="data.music.volume"></label>
    <label class="check"><input type="checkbox" v-model="data.music.breathes"> Music swells with your breath</label></fieldset>
  <div class="lb-row"><button type="button" class="lb-main" @click="$emit('update:open',false)">Done</button></div></div></modal-box>`,
};
