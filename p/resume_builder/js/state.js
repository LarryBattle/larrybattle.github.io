// Saved data, the résumé being worked on, and what is being looked at.
import { reactive, computed, ref } from '../../shared/vue.js';
import { createStore } from '../../shared/store.js';
import { say } from '../../shared/ui.js';
import { clean } from '../../shared/share.js';
import { isDay, iso } from '../../shared/dates.js';
import { fromAny, cleanResume, cleanLayout, blank, isEmpty, uid } from './model.js';
import { EXAMPLE } from './example.js';
import { finger } from './finger.js';

const OLD_DEMO = '2enw9oosyxf'; // fingerprint of the old app's demo, which was never the visitor's own résumé
export const STATUS = { draft: 'Draft', sent: 'Sent', talking: 'In talks', offer: 'Offer', closed: 'Closed' };
const copy = o => JSON.parse(JSON.stringify(o)), plain = o => o && typeof o === 'object' && !Array.isArray(o);
export const cleanJob = j => ({ role: clean.str(j?.role, 200), company: clean.str(j?.company, 200), link: clean.str(j?.link, 2000), posting: clean.str(j?.posting, 60000), sent: isDay(j?.sent) ? j.sent : '', status: clean.one(j?.status, Object.keys(STATUS)), skip: clean.list(j?.skip, 300, k => clean.str(k, 100)) });
export const wrap = (resume, o = {}) => ({ id: uid(), name: o.name ?? '', master: !!o.master, resume, layout: cleanLayout(o.layout), job: cleanJob(o.job) });

function check(d) {
  const ids = new Set(), resumes = clean.list(d.resumes, 300, r => {
    if (!plain(r)) return null; const id = typeof r.id === 'string' && /^[\w-]{1,40}$/.test(r.id) && !ids.has(r.id) ? r.id : uid(); ids.add(id);
    return { id, name: clean.str(r.name, 200), master: r.master === true, resume: cleanResume(r.resume), layout: cleanLayout(r.layout), job: cleanJob(r.job) };
  });
  const lead = resumes.find(r => r.master) ?? resumes[0]; resumes.forEach(r => r.master = r === lead);
  return { resumes, current: ids.has(d.current) ? d.current : lead?.id ?? '', wins: clean.list(d.wins, 2000, w => plain(w) && typeof w.text === 'string' ? { id: typeof w.id === 'string' && /^[\w-]{1,40}$/.test(w.id) ? w.id : uid(), text: clean.str(w.text, 5000), date: isDay(w.date) ? w.date : iso(new Date()), used: clean.list(w.used, 300, x => clean.str(x, 40)) } : null),
    winDraft: clean.str(d.winDraft, 5000), json: clean.str(d.json, 2e6), jsonBroken: d.jsonBroken === true, paste: clean.str(d.paste, 2e5) };
}
function legacy() {
  let raw; try { raw = localStorage.getItem('resumeJson'); } catch { return null; }
  if (!raw?.trim()) return null;
  try { const o = JSON.parse(raw); if (finger(o) === OLD_DEMO) return null; const { resume } = fromAny(o); return isEmpty(resume) && !resume.x ? null : { resumes: [wrap(resume, { master: true })] }; } catch { return { json: raw, jsonBroken: true }; }
}
export const store = createStore({ key: 'lb.resume_builder', app: 'resume_builder', defaults: { resumes: [], current: '', wins: [], winDraft: '', json: '', jsonBroken: false, paste: '' }, legacy, check });
export const D = store.data;
try { Object.assign(D, check(D)); } catch (e) { console.warn('Saved data was repaired', e); }

const first = reactive(wrap(blank(), { master: true }));
/** There is always one résumé to type into. */
export function ensure() { if (!D.resumes.length) D.resumes.push({ ...copy(first), id: uid(), resume: blank() }); if (!D.resumes.some(r => r.id === D.current)) D.current = (D.resumes.find(r => r.master) ?? D.resumes[0]).id; }
ensure();
export const cur = computed(() => D.resumes.find(r => r.id === D.current) ?? D.resumes[0] ?? first);
export const master = computed(() => D.resumes.find(r => r.master) ?? cur.value);
export const title = r => r.master ? 'Master résumé' : r.name || [r.job.role, r.job.company].filter(Boolean).join(', ') || 'Untitled version';

/** Something being looked at that is not saved: the example, a shared layout or a shared résumé. */
export const viewer = ref(null);
export const example = () => fromAny(copy(EXAMPLE)).resume;
export const shown = computed(() => viewer.value ?? cur.value);

export function addVersion(from, o = {}) { const v = wrap(copy(from.resume), { layout: from.layout, ...o }); D.resumes.push(v); D.current = v.id; return D.resumes.at(-1); }
/** Puts a résumé that came from elsewhere into the app without replacing anything that has words in it. */
export function bringIn(resume, layout, name) {
  const before = D.current, here = cur.value;
  if (isEmpty(here.resume)) { const old = { resume: here.resume, layout: here.layout }; here.resume = resume; if (layout) here.layout = cleanLayout(layout); say('Opened.', () => Object.assign(here, old)); return; }
  const v = addVersion({ resume, layout: layout ?? here.layout }, { name }); say(`Added as "${name}". Your other résumés are unchanged.`, () => { D.resumes.splice(D.resumes.findIndex(r => r.id === v.id), 1); D.current = before; });
}
export function removeResume(r) {
  const at = D.resumes.indexOf(r), was = D.current, wasMaster = r.master; D.resumes.splice(at, 1); if (wasMaster && D.resumes[0]) D.resumes[0].master = true; ensure();
  say('Résumé removed.', () => { if (D.resumes.length === 1 && isEmpty(D.resumes[0].resume) && wasMaster) D.resumes.splice(0); if (wasMaster) D.resumes.forEach(x => x.master = false); D.resumes.splice(at, 0, r); D.current = was; });
}
export const setMaster = r => D.resumes.forEach(x => x.master = x === r);
export const fit = reactive({ pages: 0, last: 0 });
