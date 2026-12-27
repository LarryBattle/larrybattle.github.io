// Reading aloud. A person's own text is only given to voices that run on this device.
import { reactive } from '../../shared/vue.js';
import { speak, hush, voices, canSpeak } from '../../shared/speech.js';
import { data, LANGS } from './state.js';
export { hush };
export const talk = reactive({ error: '' });
export async function sayAloud(text, { lang = 'en-US', own = false, rate = data.set.rate, onWord } = {}) {
  talk.error = ''; let voice = lang.startsWith('en') ? data.set.voice : data.set.voices[lang] ?? ''; const name = LANGS.find(l => l[0] === lang)?.[1] ?? 'this language';
  if (!canSpeak()) { talk.error = 'This browser cannot read aloud. You can still read one line at a time.'; return 'no-voice'; }
  if (own) {
    const list = await voices(lang), local = list.filter(v => v.localService);
    if (list.length && !local.length) { talk.error = `The only ${name} voices here work online. Your own text stays on this device, so it was not read aloud.`; return 'no-voice'; }
    if (local.length && !local.some(v => v.voiceURI === voice)) voice = local[0].voiceURI;
  }
  const r = await speak(text, { lang, rate, voice, onWord });
  if (r === 'no-voice') talk.error = `This device has no ${name} voice. You can still read one line at a time.`;
  if (r === 'failed') talk.error = 'The voice stopped. Press “Read to me” to try again.';
  return r;
}
