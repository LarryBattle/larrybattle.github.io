// The shape of a résumé, and turning anything that looks like one into that shape.
import { clean } from '../../shared/share.js';
import { fromHtml, safeUrl } from './rich.js';

let n = 0;
export const uid = () => Date.now().toString(36) + (n++).toString(36) + Math.random().toString(36).slice(2, 6);

export const BASICS = {
  name: 'Full name', title: 'Job title or headline', email: 'Email', phone: 'Phone', location: 'City and state', address: 'Street address',
  linkedin: 'LinkedIn', website: 'Website', summary: 'Summary',
};
/** Every section. `fields` drives the form; `head`, `sub` and `body` say how an entry is printed. */
export const SECTIONS = {
  experience: { name: 'Experience', one: 'role', head: 'title', sub: ['company', 'location'], body: 'intro', bullets: true,
    fields: { title: ['Job title', 'Shift Lead'], company: ['Employer', 'Harbor Lane Market'], location: ['City', 'Fairview, OH'], date: ['Dates', 'Mar 2022 – Present'] }, bodyLabel: 'One line about the job (optional)' },
  education: { name: 'Education', one: 'school or course', head: 'degree', sub: ['institution', 'location'], body: 'details',
    fields: { degree: ['Degree or course', 'A.A.S. Business'], institution: ['School', 'Lakeside Community College'], location: ['City (optional)', ''], date: ['Dates', '2020'] }, bodyLabel: 'Grades, honors or thesis (optional)' },
  skills: { name: 'Skills', one: 'group of skills', head: 'label', sub: [], body: 'text',
    fields: { label: ['Group name (optional)', 'Software'] }, bodyLabel: 'Skills, separated by commas' },
  projects: { name: 'Projects', one: 'project', head: 'name', sub: [], body: 'description', bullets: true,
    fields: { name: ['Project', ''], date: ['Dates', '2024'], url: ['Link (optional)', ''] }, bodyLabel: 'What it is' },
  certifications: { name: 'Certifications', one: 'certificate', head: 'name', sub: ['issuer'], body: '',
    fields: { name: ['Certificate', ''], issuer: ['Issued by', ''], date: ['Date', '2023'], url: ['Link (optional)', ''] } },
  languages: { name: 'Languages', one: 'language', head: 'language', sub: ['proficiency'], body: '',
    fields: { language: ['Language', 'Spanish'], proficiency: ['Level', 'Conversational'] } },
  volunteer: { name: 'Volunteering', one: 'volunteer role', head: 'title', sub: ['company', 'location'], body: 'intro', bullets: true,
    fields: { title: ['Role', ''], company: ['Organization', ''], location: ['City', ''], date: ['Dates', ''] }, bodyLabel: 'One line about it (optional)' },
  awards: { name: 'Awards', one: 'award', head: 'name', sub: ['issuer'], body: 'description',
    fields: { name: ['Award', ''], issuer: ['Given by', ''], date: ['Date', ''] }, bodyLabel: 'What it was for (optional)' },
  publications: { name: 'Publications', one: 'publication', head: 'title', sub: ['publisher'], body: 'description',
    fields: { title: ['Title', ''], publisher: ['Publisher', ''], date: ['Date', ''], url: ['Link (optional)', ''] }, bodyLabel: 'Description (optional)' },
  custom: { name: 'Other sections', one: 'section of your own', head: 'title', sub: [], body: 'content',
    fields: { title: ['Section heading', 'Interests'] }, bodyLabel: 'Text. Start a line with "- " for a bullet' },
  references: { name: 'References', one: 'reference', head: 'name', sub: ['title', 'company'], body: 'text',
    fields: { name: ['Name', ''], title: ['Their job title', ''], company: ['Company', ''] }, bodyLabel: 'What they said, or how to reach them' },
};
export const KEYS = Object.keys(SECTIONS);
export const textKeys = k => [...Object.keys(SECTIONS[k].fields), ...(SECTIONS[k].body ? [SECTIONS[k].body] : [])];
export const bullet = (text = '') => ({ id: uid(), text });
export function entry(key, values = {}) { const e = { id: uid() }; for (const k of textKeys(key)) e[k] = values[k] ?? ''; e.bullets = (values.bullets ?? []).map(b => bullet(b)); return e; }
export function blank() { const r = { links: [] }; for (const k in BASICS) r[k] = ''; for (const k of KEYS) r[k] = []; return r; }
export const entryName = (key, e) => { const s = SECTIONS[key], a = e[s.head], b = s.sub[0] && e[s.sub[0]]; return a && b ? `${a}, ${b}` : a || b || `New ${s.one}`; };
export const hasText = e => Object.entries(e).some(([k, v]) => k !== 'id' && typeof v === 'string' && v.trim()) || !!e.bullets?.some(b => b.text.trim());
export const isEmpty = r => Object.keys(BASICS).every(k => !r[k].trim()) && !r.links.some(l => l.url) && KEYS.every(k => !r[k].some(hasText));

const LOCAL = { str: 20000, list: 500, x: true };
export const LINK = { str: 3000, list: 60, x: false };
const plain = v => v && typeof v === 'object' && !Array.isArray(v);
/** A résumé already in this app's shape, checked field by field. Used for backups and links. */
export function cleanResume(raw, lim = LOCAL) {
  if (!plain(raw)) raw = {};
  const seen = new Set(), id = v => { const ok = typeof v === 'string' && /^[\w-]{1,40}$/.test(v) && !seen.has(v) ? v : uid(); seen.add(ok); return ok; };
  const out = blank(), s = v => clean.str(v, lim.str);
  for (const k in BASICS) out[k] = s(raw[k]);
  out.links = clean.list(raw.links, 20, l => plain(l) ? { id: id(l.id), label: s(l.label), url: s(l.url) } : null);
  for (const key of KEYS) out[key] = clean.list(raw[key], lim.list, e => {
    if (!plain(e)) return null;
    const o = { id: id(e.id) }; for (const k of textKeys(key)) o[k] = s(e[k]);
    o.bullets = clean.list(e.bullets, lim.list, b => plain(b) ? { id: id(b.id), text: s(b.text) } : null);
    if (lim.x && plain(e.x)) o.x = e.x; return o;
  });
  if (lim.x && plain(raw.x)) out.x = raw.x;
  return out;
}

/* ---------- Reading other formats: the old app's JSON, JSON Resume, and close relatives ---------- */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const showDate = iso => { const m = /^(\d{4})(?:-(\d\d))?(?:-\d\d)?$/.exec(iso); return m ? (m[2] && MONTHS[m[2] - 1] ? MONTHS[m[2] - 1] + ' ' : '') + m[1] : iso; };
export const showRange = (a, b) => a ? `${showDate(a)} – ${b ? showDate(b) : 'Present'}` : b ? showDate(b) : '';
const str = v => typeof v === 'string' ? clean.str(v, LOCAL.str).trim() : typeof v === 'number' ? String(v) : Array.isArray(v) ? v.map(str).filter(Boolean).join(', ') : '';
const list = v => v === undefined || v === null || v === '' ? [] : Array.isArray(v) ? v.filter(x => x !== null && x !== undefined && x !== '') : [v];
const bare = u => u.replace(/^https:\/\//i, '');
export const joinDegree = (type, area) => type && area ? type + (/\.$|^(MBA|PhD|BSc|MSc|BA|BS|MA|MS|BEng|MEng)$/.test(type) ? ' ' : ', ') + area : type || area;

/** Reads named fields from an object and remembers which it used, so the rest can be kept. */
function reader(o) {
  const used = new Set();
  const raw = (...names) => { for (const k of names) if (o[k] !== undefined && o[k] !== null && o[k] !== '') { used.add(k); return o[k]; } names.forEach(k => k in o && used.add(k)); };
  return { raw, get: (...names) => str(raw(...names)), rest: () => { const x = {}; for (const k of Object.keys(o)) if (!used.has(k) && k !== '__proto__') x[k] = o[k]; return x; } };
}
/**
 * Turns parsed JSON into { resume, notes }. Accepts the old Clean Copy format, JSON Resume and partial or odd data.
 * Fields it does not know are kept in `x`, exported again, and named in `notes`.
 */
export function fromAny(o) {
  if (!plain(o)) throw Error('That is not a résumé. It should start with { and end with }.');
  const standard = plain(o.basics), html = standard ? s => s : fromHtml, out = blank(), hidden = new Set();
  const top = reader(o), b = reader(standard ? top.raw('basics') : o), get = (...k) => b.get(...k);
  const keep = (e, x, name) => { const keys = Object.keys(x).filter(k => k[0] !== '_'); keys.forEach(k => hidden.add(name + k)); if (Object.keys(x).length) e.x = x; };
  out.name = get('name', 'fullName'); out.title = get('title', 'label', 'headline'); out.email = get('email'); out.phone = get('phone', 'telephone');
  out.summary = html(get('summary', 'about', 'objective', 'profile')); out.linkedin = get('linkedin', 'linkedIn'); out.website = bare(get('website', 'url'));
  const loc = b.raw('location'), bx = {}; out.address = get('address');
  if (plain(loc)) {
    const s = k => str(loc[k]), t = [s('city'), s('region') || s('countryCode')].filter(Boolean).join(', ');
    out.location = t; out.address ||= [s('address').replace(/\n/g, ', '), s('postalCode')].filter(Boolean).join(', '); bx._loc = { t, a: out.address, o: loc };
  } else out.location = str(loc);
  for (const p of list(b.raw('profiles', 'links'))) {
    if (typeof p === 'string') { out.links.push({ id: uid(), label: '', url: p }); continue; }
    if (!plain(p)) continue;
    const net = str(p.network ?? p.label), url = bare(str(p.url) || str(p.username));
    if (/^linked ?in$/i.test(net) && !out.linkedin) out.linkedin = url; else if (url || net) out.links.push({ id: uid(), label: net, url });
  }
  const when = (r, x) => {
    const text = r.get('dateText'), one = r.get('date', 'dates', 'period', 'releaseDate', 'year'), a = r.get('startDate', 'start'), z = r.get('endDate', 'end');
    const t = text || (one ? showDate(one) : showRange(a, z)); const A = one ? '' : a, Z = one || z; if (t && (A || Z) && [A, Z].every(d => !d || /^\d{4}(-\d\d){0,2}$/.test(d))) x._iso = { t, a: A, z: Z }; return t;
  };
  const each = (key, names, make) => {
    for (const it of list(top.raw(key, ...names))) {
      const x = {}, e = entry(key);
      if (!plain(it)) { const t = html(str(it)); if (!t) continue; e[SECTIONS[key].head] = t; out[key].push(e); continue; }
      const r = reader(it); make(e, r, x); Object.assign(x, r.rest()); keep(e, x, SECTIONS[key].name + ': '); if (hasText(e) || e.x) out[key].push(e);
    }
  };
  const describe = (e, r, body) => {
    const d = r.raw('description', 'summary', 'details'), hs = r.raw('highlights', 'bullets', 'responsibilities', 'achievements');
    if (Array.isArray(d)) e.bullets.push(...d.map(v => plain(v) ? str(v.text) : str(v)).filter(Boolean).map(v => bullet(html(v)))); else if (body) e[body] = html(str(d));
    e.bullets.push(...list(hs).map(v => plain(v) ? str(v.text) : str(v)).filter(Boolean).map(v => bullet(html(v))));
  };
  const job = org => (e, r, x) => {
    e.title = r.get('title', 'position', 'role'); e.company = r.get(...org); e.location = r.get('location'); e.date = when(r, x);
    if (standard) { const d = r.raw('summary'); e.intro = str(d); e.bullets.push(...list(r.raw('highlights')).map(str).filter(Boolean).map(bullet)); } else describe(e, r, 'intro');
  };
  each('experience', ['work', 'employment', 'jobs'], job(['company', 'name', 'employer', 'organization']));
  each('volunteer', ['volunteering'], job(['organization', 'company', 'name']));
  each('education', [], (e, r, x) => {
    const type = r.get('studyType'), area = r.get('area', 'major'); e.degree = r.get('degree') || joinDegree(type, area); if (type || area) x._deg = { t: e.degree, type, area };
    e.institution = r.get('institution', 'school', 'university'); e.location = r.get('location'); e.date = when(r, x);
    const score = r.get('score', 'gpa'), courses = r.raw('courses'), d = r.raw('details', 'description', 'summary');
    e.details = html(str(d)) || [score && (/^[\d./ ]+$/.test(score) ? 'GPA: ' + score : score), courses && 'Courses: ' + str(courses)].filter(Boolean).join('\n'); x._edu = { t: e.details, score, courses };
  });
  each('projects', [], (e, r, x) => { e.name = r.get('name', 'title'); e.date = when(r, x); e.url = bare(r.get('url', 'link', 'website')); describe(e, r, 'description'); });
  each('certifications', ['certificates'], (e, r, x) => { e.name = r.get('name', 'title'); e.issuer = r.get('issuer', 'organization'); e.date = when(r, x); e.url = bare(r.get('url')); });
  each('awards', [], (e, r, x) => { e.name = r.get('title', 'name'); e.issuer = r.get('awarder', 'issuer'); e.date = when(r, x); describe(e, r, 'description'); });
  each('languages', [], (e, r) => { e.language = r.get('language', 'name'); e.proficiency = r.get('proficiency', 'fluency', 'level'); });
  each('publications', [], (e, r, x) => { e.title = r.get('title', 'name'); e.publisher = r.get('publisher', 'journal'); e.date = when(r, x); e.url = bare(r.get('url')); describe(e, r, 'description'); });
  each('references', [], (e, r) => { e.name = r.get('name'); e.title = r.get('title', 'position'); e.company = r.get('company'); e.text = r.get('reference', 'text', 'contact', 'quote'); });
  // Skills arrive as words, as { name, level, keywords } or as { Group: [words] }.
  const sk = top.raw('skills'), loose = [], group = (label, words) => out.skills.push(entry('skills', { label, text: words })), lvl = (t, l) => l ? `${t} (${l})` : t;
  if (plain(sk)) for (const [k, v] of Object.entries(sk)) group(k, str(v));
  else for (const v of list(sk)) if (plain(v)) { const name = str(v.name ?? v.label), words = str(v.keywords ?? v.items ?? v.text); words ? group(lvl(name, str(v.level)), words) : name && loose.push(lvl(name, str(v.level))); } else if (str(v)) loose.push(str(v));
  if (loose.length) out.skills.unshift(entry('skills', { text: loose.join(', ') }));
  each('custom', [], (e, r) => { const c = r.raw('content', 'text', 'description', 'items'); e.title = r.get('title', 'name', 'heading'); e.content = html(Array.isArray(c) ? c.map(v => '- ' + str(v)).join('\n') : str(c)); });
  const likes = list(top.raw('interests')).map(v => plain(v) ? str(v.name) + (list(v.keywords).length ? ` (${str(v.keywords)})` : '') : str(v)).filter(Boolean);
  if (likes.length) out.custom.push(entry('custom', { title: 'Interests', content: likes.join(', ') }));
  // Whatever is left is kept for the next export.
  const x = { ...bx };
  if (standard) { const rest = b.rest(); if (Object.keys(rest).length) { x._basics = rest; Object.keys(rest).forEach(k => hidden.add(k)); } }
  const known = standard ? [] : ['name', 'fullName', 'title', 'label', 'headline', 'email', 'phone', 'telephone', 'summary', 'about', 'objective', 'profile', 'linkedin', 'linkedIn', 'website', 'url', 'location', 'address', 'profiles', 'links'];
  for (const [k, v] of Object.entries(top.rest())) if (!known.includes(k)) { x[k] = v; if (!['$schema', 'meta'].includes(k) && list(v).length) hidden.add(k); }
  if (Object.keys(x).length) out.x = x;
  return { resume: out, notes: hidden.size ? `Kept in the file but not printed: ${[...hidden].slice(0, 12).join(', ')}.` : '' };
}

/* ---------- Layout ---------- */
export const TEMPLATES = {
  plain: ['Plain', 'One column, thin rules. A safe pick for any job.'], classic: ['Classic', 'Serif type and a centered name.'], bold: ['Bold', 'A big name and thick rules.'],
  compact: ['Compact', 'Tight spacing for a long history.'], side: ['Side column', 'Skills and extras sit on the right.'],
};
const OLD = { minimalist: 'plain', executive: 'plain', modern: 'bold', creative: 'bold', sidebar: 'side' };
export const COLORS = { black: ['Black', '#16161a'], blue: ['Ink blue', '#1f3f77'], green: ['Bottle green', '#1d5a43'], wine: ['Wine', '#7c2036'], slate: ['Slate', '#3e4a57'] };
export const PAPERS = { letter: ['US Letter', 8.5, 11], a4: ['A4', 8.2677, 11.6929] };
export const MARGINS = { narrow: ['Narrow', .5], normal: ['Normal', .7], wide: ['Wide', .9] };
const usPaper = () => { const m = /-([A-Z]{2})\b/.exec(globalThis.navigator?.language ?? 'en-US'); return !m || ['US', 'CA', 'MX', 'PH', 'CO', 'CL'].includes(m[1]); };
export function cleanLayout(o) {
  if (!plain(o)) o = {};
  const keys = clean.list(o.order, 40, k => KEYS.includes(k) ? k : null), order = [...new Set([...keys, ...KEYS])];
  return { template: clean.one(OLD[o.template] ?? o.template, Object.keys(TEMPLATES)), color: clean.one(o.color, Object.keys(COLORS)), size: clean.int(o.size, 90, 115, 100), paper: clean.one(o.paper, Object.keys(PAPERS), usPaper() ? 'letter' : 'a4'),
    margin: clean.one(o.margin, Object.keys(MARGINS), 'normal'), order, hide: [...new Set(clean.list(o.hide, 40, k => k === 'summary' || KEYS.includes(k) ? k : null))] };
}

/* ---------- What is on the page, in reading order. The page, the plain text and the Word file all use this. ---------- */
/** Lines of text; lines starting with a dash or dot become bullets. */
export function paragraphs(text) {
  const out = [];
  for (const line of String(text).split('\n')) {
    const t = line.trim(), m = /^[-•*]\s+(.*)/.exec(t); if (!t) continue;
    if (m) { if (out.at(-1)?.ul) out.at(-1).ul.push({ id: 'l' + out.length + out.at(-1).ul.length, text: m[1] }); else out.push({ ul: [{ id: 'l' + out.length, text: m[1] }] }); } else out.push({ p: t });
  }
  return out;
}
export function contact(r) {
  const out = [];
  if (r.email.trim()) out.push({ text: r.email.trim(), href: /^[^\s@:]+@[^\s@]+$/.test(r.email.trim()) ? 'mailto:' + r.email.trim() : '' });
  if (r.phone.trim()) out.push({ text: r.phone.trim(), href: /\d{3}/.test(r.phone) ? 'tel:' + r.phone.replace(/(?!^\+)[^\d]/g, '') : '' });
  if (r.address.trim()) out.push({ text: r.address.trim(), href: '' });
  if (r.location.trim()) out.push({ text: r.location.trim(), href: '' });
  for (const u of [r.linkedin, r.website]) if (u.trim()) out.push({ text: safeUrl(u) ? u.trim().replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '') : u.trim(), href: safeUrl(u) });
  for (const l of r.links) if (l.url.trim() || l.label.trim()) { const href = safeUrl(l.url); out.push({ text: href ? l.url.trim().replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '') : [l.label, l.url].filter(Boolean).join(': '), href }); }
  return out;
}
export function blocks(r, layout) {
  const out = [];
  if (r.summary.trim() && !layout.hide.includes('summary')) out.push({ key: 'summary', id: 'summary', heading: 'Summary', items: [{ id: 's', parts: paragraphs(r.summary), bullets: [] }] });
  for (const key of layout.order) {
    if (layout.hide.includes(key)) continue;
    const s = SECTIONS[key], es = r[key].filter(hasText); if (!es.length) continue;
    if (key === 'skills') out.push({ key, id: key, heading: s.name, lines: es.map(e => ({ id: e.id, label: e.label.trim(), text: e.text.trim().replace(/\s*\n\s*/g, ', ') })) });
    else if (key === 'languages') out.push({ key, id: key, heading: s.name, lines: [{ id: 'l', label: '', text: es.map(e => e.proficiency ? `${e.language} (${e.proficiency})` : e.language).join(', ') }] });
    else if (key === 'custom') for (const e of es) out.push({ key, id: e.id, heading: e.title.trim() || 'More', items: [{ id: e.id, parts: paragraphs(e.content), bullets: e.bullets.filter(b => b.text.trim()) }] });
    else out.push({ key, id: key, heading: s.name, items: es.map(e => ({ id: e.id, title: (e[s.head] ?? '').trim(), sub: s.sub.map(k => (e[k] ?? '').trim()).filter(Boolean).join(', '), date: (e.date ?? '').trim(), url: (e.url ?? '').trim(), parts: s.body ? paragraphs(e[s.body]) : [], bullets: e.bullets.filter(b => b.text.trim()) })) });
  }
  return out;
}
export const SIDE = ['skills', 'certifications', 'languages', 'awards', 'references'];
/** The side-column layout reads the main column first, then the side. */
export const reading = (r, layout) => { const b = blocks(r, layout); return layout.template === 'side' ? [...b.filter(x => !SIDE.includes(x.key)), ...b.filter(x => SIDE.includes(x.key))] : b; };
