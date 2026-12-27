import { speak, hush, canSpeak } from '../../shared/speech.js';
import { say } from '../../shared/ui.js';
import { store } from './state.js';
export async function aloud(text) {
  if (!canSpeak()) return say('This browser cannot read aloud.');
  const r = await speak(text, { lang: 'en-US', rate: store.data.settings.rate });
  if (r === 'no-voice') say('This device has no English voice installed.'); if (r === 'failed') say('Reading aloud did not work. Try again.');
}
export { hush };
