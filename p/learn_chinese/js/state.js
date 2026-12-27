// Saved data, the current page and the things every view needs.
import { reactive, computed } from '../../shared/vue.js';
import { createStore } from '../../shared/store.js';
import { today } from '../../shared/dates.js';
import { checkData, dueIds } from './logic.js';
export const store = createStore({
  key: 'lb.learn_chinese', app: 'learn_chinese', check: checkData,
  defaults: { cards: {}, lessons: {}, sessions: {}, draft: {}, level: 1, welcomed: false, tones: { right: 0, seen: 0 }, set: { py: 'always', color: true, voice: '', slow: false } },
});
export const data = store.data;
export const clock = reactive({ today: today() });
// A page left open past midnight should count the new day.
const tick = () => { const t = today(); if (t !== clock.today) clock.today = t; };
document.addEventListener('visibilitychange', tick); setInterval(tick, 60_000);
export const dueCount = computed(() => dueIds(data, clock.today).length);
export const route = reactive({ name: 'today', arg: '', shared: null, error: '' });
/** Hash to page. Null for hashes that belong to the static part of the page. */
export function parseHash(hash) {
  const h = hash.replace(/^#/, ''); let m;
  if (!h || h === 'today') return { name: 'today', arg: '' };
  if ((m = /^level-([12])$/.exec(h))) return { name: 'level', arg: m[1] };
  if ((m = /^lesson-(\d{1,2})(-practice)?$/.exec(h)) && +m[1] >= 1 && +m[1] <= 20) return { name: m[2] ? 'practice' : 'lesson', arg: String(+m[1]) };
  if ((m = /^weak-(\d{1,2})$/.exec(h)) && +m[1] >= 1 && +m[1] <= 20) return { name: 'weak', arg: String(+m[1]) };
  if ((m = /^contrasts(?:-([a-z-]+))?$/.exec(h))) return { name: 'contrasts', arg: m[1] ?? '' };
  if (h === 'tones' || h === 'settings') return { name: h, arg: '' };
  if ((m = /^trace-(.{1,30})$/.exec(h))) { try { return { name: 'tones', arg: decodeURIComponent(m[1]) }; } catch { return null; } }
  return null;
}
export const share = reactive({ open: false, title: '', kind: '', payload: null, includes: [], leavesOut: [], text: '' });
export const sharePuzzle = q => Object.assign(share, { open: true, title: 'Share this puzzle', kind: 'puzzle', payload: { i: q.id }, includes: ['one sentence puzzle, with pinyin and audio'], leavesOut: ['your answers', 'your progress'], text: 'Can you put this Chinese sentence in order?' });
export const shareCard = l => Object.assign(share, { open: true, title: 'Share this pattern card', kind: 'card', payload: { l: l.id }, includes: [`the pattern card “${l.name}”`], leavesOut: ['your answers', 'your progress'], text: `Chinese pattern: ${l.title}` });
/** A session is a queue of ids, the current step and the results so far. It survives a refresh. */
export function start(key, queue) { data.sessions[key] = { queue, step: 0, res: {}, day: clock.today }; delete data.draft[key]; }
