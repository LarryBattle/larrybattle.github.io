// Saved data and the settings every view reads from it.
import { ref, computed, watch } from '../../shared/vue.js';
import { createStore } from '../../shared/store.js';
import { voices, canListen, localSpeech } from '../../shared/speech.js';
import { DEFAULTS, checkData } from './saved.js';
import { langOf, tagOf } from './langs.js';
import { stopAll } from './studio.js';
// The two old apps never saved anything, so there is nothing to bring over.
export const store = createStore({ key: 'lb.speak', app: 'speak', defaults: DEFAULTS, check: checkData });
export const data = store.data;
/** A shared list may be in another language. It is used while that list is open and does not change the saved choice. */
export const guestLang = ref('');
export const lang = computed(() => guestLang.value || data.lang || 'es');
export const language = computed(() => langOf(lang.value));
export const tag = computed(() => tagOf(lang.value, data.region[lang.value]));
export const setLang = id => { stopAll(); guestLang.value = ''; data.lang = id; };
export const mode = computed(() => data.mode || (canListen() ? 'check' : 'ear'));
/** Voices for the current language, or null while they load. */
export const voiceList = ref(null);
/** True when the browser says it can recognize this language on the device right now. */
export const onDevice = ref(false);
let asked = Promise.resolve();
const refresh = () => { const t = tag.value; voiceList.value = null; onDevice.value = false; voices(t).then(v => { if (t === tag.value) voiceList.value = v; }); asked = localSpeech(t).then(r => { if (t === tag.value) onDevice.value = r === 'available'; }); };
watch(tag, refresh, { immediate: true });
globalThis.speechSynthesis?.addEventListener?.('voiceschanged', () => { const t = tag.value; voices(t).then(v => { if (t === tag.value) voiceList.value = v; }); });
export const deviceKnown = () => asked;
export const recheckDevice = () => { onDevice.value = false; };
export const voiceOptions = (rate = 1) => ({ lang: tag.value, voice: data.voice[lang.value] || '', rate });
export const maker = /Edg\//.test(navigator.userAgent) ? 'Microsoft' : /Chrome\//.test(navigator.userAgent) ? 'Google' : /Safari\//.test(navigator.userAgent) && /Apple/.test(navigator.vendor) ? 'Apple' : '';
