// Turns the lesson files into words, sentences and questions that can be looked up by id.
import level1 from './data/level1.js';
import level2 from './data/level2.js';
import drills from './data/drills.js';
const PUNCT = /[，。？！…：、（）]/g;
export const bare = s => s.replace(PUNCT, '').replace(/^\s+|\s+$/g, '');
/** 'hanzi|pinyin|gloss|role / …' to a list of words. A word written ___ is a gap. */
export const parse = text => text.split(' / ').map(w => { const [zh, py = '', gloss = '', role = ''] = w.split('|').map(x => x.trim()); return { zh, py, gloss, role, w: bare(zh), end: (zh.match(/[，。？！…：、]+$/) ?? [''])[0], gap: zh.includes('___') }; });
export const hanzi = words => words.map(w => w.zh).join('');
const STOP = { '，': ', ', '。': '.', '？': '?', '！': '!', '…': '…' };
export const pinyin = words => { const s = words.map(w => w.py + (STOP[w.end] ?? '')).join(' ').replace(/ +/g, ' ').trim(); return s.replace(/^\p{L}/u, c => c.toUpperCase()); };
const sentence = s => { const words = parse(s.zh); return { ...s, words, text: hanzi(words), alts: (s.alts ?? []).map(a => a.split(' ')) }; };
const isZh = s => /[\u4e00-\u9fff]/.test(s) && s.includes('|');
const option = ([text, right, why]) => ({ words: isZh(text) ? parse(text) : null, text: isZh(text) ? hanzi(parse(text)) : text, right: !!right, why });
function question(l, q, n) {
  const id = `q:${l.id}.${n}`;
  if (q.k === 'order') return { id, k: 'order', lesson: l.id, i: q.i, ...l.ex[q.i], q: '' };
  if (q.k === 'build') return { id, k: 'build', lesson: l.id, ...sentence(q), extras: q.x.map(([t, why]) => ({ ...parse(t)[0], why })) };
  return { id, k: q.k, lesson: l.id, q: q.q ?? '', en: q.en ?? '', words: q.zh && q.zh !== '___' ? parse(q.zh) : null, options: q.o.map(option) };
}
export const LESSONS = [...level1, ...level2].map((l, i) => {
  const out = { ...l, level: i < 10 ? 1 : 2, n: i % 10 + 1, ex: l.ex.map((e, k) => ({ ...sentence(e), id: `s:${l.id}.${k}`, lesson: l.id })), words: l.words.map(([zh, py, en, story = ''], k) => ({ zh, py, en, story, id: `w:${l.id}.${k}`, lesson: l.id })) };
  out.mistake = { ...l.mistake, bad: parse(l.mistake.bad), good: parse(l.mistake.good) };
  out.contrast = { ...l.contrast, a: { ...l.contrast.a, words: parse(l.contrast.a.zh) }, b: { ...l.contrast.b, words: parse(l.contrast.b.zh) } };
  out.questions = l.practice.map((q, n) => question(out, q, n)); return out;
});
export const DRILLS = drills.map(d => ({ ...d, items: d.items.map((x, n) => ({ id: `d:${d.id}.${n}`, k: 'pick', lesson: d.l, q: '', en: x.en, words: parse(x.zh), options: x.o.map(option) })) }));
export const lesson = id => LESSONS[id - 1];
export const level = n => LESSONS.filter(l => l.level === n);
const all = new Map();
for (const l of LESSONS) { all.set(`p:${l.id}`, { id: `p:${l.id}`, k: 'pattern', lesson: l.id }); for (const e of l.ex) all.set(e.id, { ...e, k: 'order' }); for (const w of l.words) all.set(w.id, { ...w, k: 'word' }); for (const q of l.questions) all.set(q.id, q); }
for (const d of DRILLS) for (const x of d.items) all.set(x.id, x);
/** Any question, sentence, word or pattern by id, or undefined. */
export const item = id => all.get(id);
/** The ids that can come back for review. */
export const CARDS = [...all.keys()].filter(id => /^[spw]:/.test(id));
export const PATTERNS = LESSONS.map(l => `p:${l.id}`);
/** The five-word puzzle on the first visit. */
export const FIRST = { 1: 's:1.0', 2: 's:11.0' };
