import { reactive } from '../../shared/vue.js';
import { speak, voices, canSpeak } from '../../shared/speech.js';
import { say as toast } from '../../shared/ui.js';
import { data } from './state.js';
export const audio = reactive({ list: null, busy: '' });
export const NO_VOICE = 'No Mandarin voice was found on this device. You can add one in the system’s language or text-to-speech settings. Everything else still works.';
// zh-HK and yue voices read characters in Cantonese, so they can’t be used here.
const mandarin = v => !/yue|hk|mo\b|hant-hk/i.test(v.lang.replace('_', '-'));
export async function loadVoices() { audio.list = canSpeak() ? (await voices('zh-CN')).filter(mandarin) : []; return audio.list; }
/** Reads Chinese aloud. slow is about half speed. */
export async function say(text, slow = data.set.slow) {
  const list = audio.list?.length ? audio.list : await loadVoices(); if (!list.length) { toast(NO_VOICE); return 'no-voice'; }
  const voice = (list.find(v => v.voiceURI === data.set.voice) ?? list[0]).voiceURI, key = text + slow; audio.busy = key;
  const r = await speak(text, { lang: 'zh-CN', voice, rate: slow ? 0.55 : 0.9 }); if (audio.busy === key) audio.busy = '';
  if (r === 'failed') toast('The voice didn’t start. Try again, or choose another voice in Settings.'); return r;
}
