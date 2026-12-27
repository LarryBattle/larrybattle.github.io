// Everything the views share: saved data, today's date, the voice, and actions on lists.
import { reactive, computed, ref } from '../../shared/vue.js';
import { createStore } from '../../shared/store.js';
import { today as now } from '../../shared/dates.js';
import { voices, speak, hush } from '../../shared/speech.js';
import { say } from '../../shared/ui.js';
import { DEFAULTS, sanitize, fromLegacy, newId, cleanWords } from './data.js';
import { idOf, plan, returning, sitting } from './plan.js';
import { sentenceFor } from './words.js';
import { straight, mask } from './check.js';

export const store = createStore({ key: 'lb.spell', app: 'spell', defaults: DEFAULTS, check: sanitize, legacy: () => { let old = null; try { old = localStorage.getItem('spelling-drill'); } catch { } return fromLegacy(old, now()); } });
export const d = store.data;
export const today = ref(now());
const tick = () => { today.value = now(); }; setInterval(tick, 20000); document.addEventListener('visibilitychange', tick); addEventListener('focus', tick);

export const list = computed(() => d.lists.find(l => l.id === d.active) ?? d.lists[0] ?? null);
export const idsOf = l => l.words.map(x => idOf(x.w));
export const planOf = l => l && plan({ ids: idsOf(l), progress: d.progress, test: l.test, today: today.value, done: l.done });
export const sittingOf = l => sitting({ ids: idsOf(l), progress: d.progress, test: l.test, today: today.value, done: l.done });
export const comingBack = not => returning(d.progress, d.lists.flatMap(idsOf), today.value, not);
/** The word as written in the list, with its own sentence or a built-in one. */
export function lookUp(id, listId = '') {
  const first = d.lists.find(l => l.id === listId), all = first ? [first, ...d.lists] : d.lists;
  let x; for (const l of all) { x = l.words.find(x => idOf(x.w) === id); if (x) break; }
  const w = x?.w ?? id.slice(2); return { id, w, s: x?.s || sentenceFor(w) };
}
export const tricky = id => Object.entries(d.progress[id]?.spots ?? {}).filter(([, n]) => n > 0).map(([i]) => +i);
export const pages = computed(() => Object.entries(d.progress).filter(([, c]) => c.page).map(([id, c]) => ({ ...lookUp(id), page: c.page, due: c.due, box: c.box })).sort((a, b) => a.page < b.page ? 1 : a.page > b.page ? -1 : a.w.localeCompare(b.w)));

const freeName = name => { let out = name, i = 2; while (d.lists.some(l => l.name === out)) out = `${name} (${i++})`; return out; };
export function addList(name, words) { const l = { id: newId(), name: freeName((name || 'My spelling list').trim().slice(0, 60)), words: cleanWords(words), test: '', done: [], results: [] }; d.lists.push(l); d.active = l.id; return d.lists.find(x => x.id === l.id); }
const sameWords = (a, b) => a.length === b.length && a.every((x, i) => x.w === b[i].w && (x.s ?? '') === (b[i].s ?? ''));
/** Opens the same list if it is already here, otherwise adds it. Never changes an existing list. */
export function addOnce(name, words) { const old = d.lists.find(l => sameWords(l.words, words) && l.name.replace(/ \(\d+\)$/, '') === name); if (old) { d.active = old.id; return old; } return addList(name, words); }
/** Saves an import, keeping what is needed to take it back. how: 'new', 'add' or 'replace'. */
export function importWords(how, name, words, announce = true) {
  if (how === 'new' || !list.value) { const before = d.active, l = addList(name, words); d.undo = { type: 'new', id: l.id, before, label: `\u201c${l.name}\u201d was added.` }; }
  else {
    const l = list.value, old = JSON.parse(JSON.stringify(l.words)); d.active = l.id;
    if (how === 'replace') l.words = cleanWords(words);
    else { const have = new Set(idsOf(l)); l.words = cleanWords([...l.words, ...words.filter(x => !have.has(idOf(x.w)))]); }
    d.undo = { type: 'words', id: l.id, words: old, label: how === 'replace' ? `The words in \u201c${l.name}\u201d were replaced.` : `Words were added to \u201c${l.name}\u201d.` };
  }
  d.draft = { text: '', name: '' }; d.notice = ''; if (announce) say(d.undo.label, undoImport); return list.value;
}
export function undoImport() {
  const u = d.undo; if (!u) return; const i = d.lists.findIndex(l => l.id === u.id);
  if (i >= 0) { if (u.type === 'new') { d.lists.splice(i, 1); if (d.run?.listId === u.id) d.run = null; d.active = d.lists.some(l => l.id === u.before) ? u.before : d.lists[0]?.id ?? ''; } else d.lists[i].words = u.words; }
  d.undo = null; say('The import was undone.');
}
export function removeList(l) {
  const i = d.lists.findIndex(x => x.id === l.id), copy = JSON.parse(JSON.stringify(l)), active = d.active; if (i < 0) return;
  d.lists.splice(i, 1); if (d.active === l.id) d.active = d.lists[0]?.id ?? ''; if (d.undo?.id === l.id) d.undo = null;
  say(`\u201c${l.name}\u201d was deleted.`, () => { d.lists.splice(i, 0, copy); d.active = active; });
}

/** state: 'checking', 'yes' or 'no'. */
export const voice = reactive({ state: 'checking', all: [], busy: false, problem: '' });
async function findVoices() { const all = await voices(), en = v => /^en/i.test(v.lang) ? 0 : 1; voice.all = all.sort((a, b) => en(a) - en(b) || a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name)); const mine = all.some(v => v.voiceURI === d.settings.voice); voice.state = mine || all.some(v => /^en/i.test(v.lang)) ? 'yes' : 'no'; }
export const ready = findVoices(); globalThis.speechSynthesis?.addEventListener?.('voiceschanged', findVoices);
let turn = 0;
export async function tell(text, slow = false) {
  const me = ++turn, s = d.settings, v = voice.all.find(v => v.voiceURI === s.voice); voice.busy = true; voice.problem = '';
  const r = await speak(text, { lang: v?.lang.replace('_', '-') ?? 'en-US', voice: s.voice, rate: slow ? Math.max(.4, s.rate * .6) : s.rate });
  if (me === turn) { voice.busy = false; if (r === 'no-voice') voice.state = 'no'; else if (r === 'failed') voice.problem = 'The voice did not play. Press \u201cHear the word\u201d again, or use look, cover, write.'; }
  return r;
}
export const quiet = () => { turn++; voice.busy = false; hush(); };
const stop = s => /[.!?]["\u201d]?$/.test(s) ? s : s + '.';
export const spoken = (x, withSentence) => withSentence && x.s ? `${x.w}. ${stop(straight(x.s))} ${x.w}.` : `${x.w}.`;
export const masked = x => x.s ? mask(x.s, x.w) : '';

// Which page is open. Other hashes, such as links inside the guide, are left to the browser.
export const VIEWS = ['today', 'lists', 'new', 'ready', 'sounds', 'book', 'options', 'practice'];
export const route = reactive({ view: 'today', id: '' });
export function readRoute() {
  const h = location.hash.slice(1), m = /^list-(l[a-z0-9]+)$/.exec(h), g = /^sounds-(letters|vowels|near)$/.exec(h);
  if (m) { Object.assign(route, d.lists.some(l => l.id === m[1]) ? { view: 'list', id: m[1] } : { view: 'lists', id: '' }); return true; }
  if (g) { Object.assign(route, { view: 'sounds', id: g[1] }); return true; }
  if (!h || VIEWS.includes(h)) { Object.assign(route, { view: h || 'today', id: '' }); return true; } return false;
}
export const go = h => { if (location.hash === '#' + h) readRoute(); else location.hash = h; };
