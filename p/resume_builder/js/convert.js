// Files in and out: JSON Resume (jsonresume.org), plain text and a page Word can open.
import { SECTIONS, KEYS, blank, entry, bullet, contact, reading, hasText, showDate, showRange, joinDegree, fromAny } from './model.js';
import { flat, pieces, safeUrl } from './rich.js';

const M = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const ONE = String.raw`(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+)?(?:19|20)\d\d`, NOW = 'present|current|now|today';
const RANGE = new RegExp(`^(${ONE})\\s*(?:[-–—]|to)\\s*(${ONE}|${NOW})$`, 'i'), SINGLE = new RegExp(`^${ONE}$`, 'i');
const iso = s => { const m = /^(?:([a-z]{3})[a-z]*\.?\s+)?(\d{4})$/i.exec(s.trim()); return m ? m[2] + (m[1] ? '-' + String(M[m[1].toLowerCase()]).padStart(2, '0') : '') : ''; };
/** 'Aug 2020 – Present' to { start:'2020-08', end:'' }; nothing when the text is not a plain date. */
export function readDates(text) { const t = text.trim(), m = RANGE.exec(t); return m ? { start: iso(m[1]), end: iso(m[2]) } : SINGLE.test(t) ? { start: '', end: iso(t) } : null; }

const tidy = o => { const out = {}; for (const [k, v] of Object.entries(o)) if (v !== '' && v !== undefined && !(Array.isArray(v) && !v.length)) out[k] = v; return out; };
const extra = x => Object.fromEntries(Object.entries(x ?? {}).filter(([k]) => k[0] !== '_'));
/** Splits on commas that are not inside brackets. */
export const words = s => String(s).split(/[,\n;](?![^()]*\))/).map(t => t.trim()).filter(Boolean);
function split(text, joiner, re) { const m = re.exec(text); return m && joiner(m[1], m[2]) === text ? [m[1], m[2]] : null; }

/** The JSON Resume format. Text that has no place in it is added under a plain name, which the format allows. */
export function toJsonResume(r) {
  const x = r.x ?? {}, uri = u => { const t = u.trim(); return safeUrl(t) && !/^(https?|mailto|tel):/i.test(t) ? 'https://' + t : t; };
  const range = e => { const t = e.date.trim(), o = e.x?._iso; if (o && o.t === t) return { startDate: o.a, endDate: o.z }; const d = readDates(t); return d ? { startDate: d.start, endDate: d.end, dateText: showRange(d.start, d.end) === t ? '' : t } : { dateText: t }; };
  const one = (e, name) => { const t = e.date.trim(), o = e.x?._iso; if (o && o.t === t) return { [name]: o.z || o.a }; const d = SINGLE.test(t) ? iso(t) : ''; return { [name]: d, dateText: d && showDate(d) === t ? '' : t }; };
  const lines = e => e.bullets.map(b => b.text).filter(t => t.trim()), some = k => r[k].filter(hasText);
  const place = x._loc?.t === r.location && x._loc?.a === r.address ? x._loc.o : (() => { const p = split(r.location, (a, b) => a + ', ' + b, /^(.+), (.+)$/); return tidy({ address: r.address, city: p ? p[0] : r.location, region: p ? p[1] : '' }); })();
  const user = u => u.trim().replace(/[/?#]+$/, '').split('/').pop();
  const profiles = [...(r.linkedin.trim() ? [{ network: 'LinkedIn', username: user(r.linkedin), url: uri(r.linkedin) }] : []), ...r.links.filter(l => l.url || l.label).map(l => tidy({ network: l.label, username: safeUrl(l.url) ? user(l.url) : l.url, url: safeUrl(l.url) ? uri(l.url) : '' }))];
  const job = org => e => tidy({ [org]: e.company, position: e.title, location: e.location, ...range(e), summary: e.intro, highlights: lines(e), ...extra(e.x) });
  const isLikes = e => /^interests$/i.test(e.title.trim()) && !/\n/.test(e.content) && !e.bullets.length;
  const level = t => { const m = /^(.*\S) \((beginner|basic|intermediate|advanced|master|expert|proficient)\)$/i.exec(t); return m ? { name: m[1], level: m[2] } : { name: t }; };
  return tidy({
    $schema: 'https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json', ...extra(x),
    basics: tidy({ ...(x._basics ?? {}), name: r.name, label: r.title, email: r.email, phone: r.phone, url: r.website.trim() ? uri(r.website) : '', summary: r.summary, location: Object.keys(place).length ? place : '', profiles }),
    work: some('experience').map(job('name')), volunteer: some('volunteer').map(job('organization')),
    education: some('education').map(e => {
      const o = e.x?._deg, d = o?.t === e.degree ? { studyType: o.type, area: o.area } : (() => { const p = split(e.degree, joinDegree, /^((?:[A-Z][A-Za-z]*\.)+|MBA|PhD|BSc|MSc|BA|BS|MA|MS|BEng|MEng|[^,]+)(?:,)? (.+)$/); return p ? { studyType: p[0], area: p[1] } : { studyType: e.degree }; })();
      const s = e.x?._edu, same = s?.t === e.details, g = /^GPA: ([\d./ ]+)$/.exec(e.details);
      return tidy({ institution: e.institution, ...d, location: e.location, ...range(e), ...(same ? { score: s.score, courses: s.courses, details: s.score || s.courses ? '' : e.details } : g ? { score: g[1] } : { details: e.details }), ...extra(e.x) });
    }),
    awards: some('awards').map(e => tidy({ title: e.name, awarder: e.issuer, ...one(e, 'date'), summary: e.description, ...extra(e.x) })),
    certificates: some('certifications').map(e => tidy({ name: e.name, issuer: e.issuer, ...one(e, 'date'), url: e.url && uri(e.url), ...extra(e.x) })),
    publications: some('publications').map(e => tidy({ name: e.title, publisher: e.publisher, ...one(e, 'releaseDate'), url: e.url && uri(e.url), summary: e.description, ...extra(e.x) })),
    skills: some('skills').flatMap(e => e.label.trim() ? [{ ...level(e.label), keywords: words(e.text) }] : words(e.text).map(level)),
    languages: some('languages').map(e => tidy({ language: e.language, fluency: e.proficiency, ...extra(e.x) })),
    interests: some('custom').filter(isLikes).flatMap(e => words(e.content).map(t => { const m = /^(.+?) \((.+)\)$/.exec(t); return m ? { name: m[1], keywords: words(m[2]) } : { name: t }; })),
    references: some('references').map(e => tidy({ name: e.name, title: e.title, company: e.company, reference: e.text, ...extra(e.x) })),
    projects: some('projects').map(e => tidy({ name: e.name, ...range(e), url: e.url && uri(e.url), description: e.description, highlights: lines(e), ...extra(e.x) })),
    custom: some('custom').filter(e => !isLikes(e)).map(e => ({ title: e.title, content: e.content })),
  });
}

const partsText = ps => ps.flatMap(p => p.ul ? p.ul.map(b => '- ' + flat(b.text)) : [flat(p.p)]);
/** Plain text in reading order: what software gets when it copies the text out of the PDF. */
export function toText(r, layout) {
  const out = [r.name.trim(), r.title.trim(), ...contact(r).map(c => c.text)].filter(Boolean);
  for (const b of reading(r, layout)) {
    out.push('', b.heading.toUpperCase());
    for (const l of b.lines ?? []) out.push((l.label ? l.label + ': ' : '') + flat(l.text));
    (b.items ?? []).forEach((e, i) => { if (i) out.push(''); out.push(...[e.title, e.sub, e.date, e.url].filter(Boolean), ...partsText(e.parts), ...e.bullets.map(x => '- ' + flat(x.text))); });
  }
  return out.join('\n') + '\n';
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rich = s => pieces(s).map(p => p.b ? `<b>${esc(p.t)}</b>` : p.i ? `<i>${esc(p.t)}</i>` : p.href ? `<a href="${esc(p.href)}">${esc(p.t)}</a>` : esc(p.t)).join('');
/** One column of plain headings, paragraphs and lists, so it stays easy to edit in Word. Every value is escaped. */
export function toWord(r, layout, color = '#16161a', paper = [8.5, 11], margin = .7) {
  const ul = bs => bs.length ? `<ul>${bs.map(b => `<li>${rich(b.text)}</li>`).join('')}</ul>` : '', body = [];
  if (r.name.trim()) body.push(`<h1>${esc(r.name)}</h1>`); if (r.title.trim()) body.push(`<p class="t">${esc(r.title)}</p>`);
  const c = contact(r).map(x => x.href ? `<a href="${esc(x.href)}">${esc(x.text)}</a>` : esc(x.text)); if (c.length) body.push(`<p>${c.join(' | ')}</p>`);
  for (const b of reading(r, layout)) {
    body.push(`<h2>${esc(b.heading)}</h2>`); for (const l of b.lines ?? []) body.push(`<p>${l.label ? `<b>${esc(l.label)}:</b> ` : ''}${rich(l.text)}</p>`);
    for (const e of b.items ?? []) {
      if (e.title) body.push(`<h3>${esc(e.title)}</h3>`); const sub = [e.sub, e.date].filter(Boolean).map(esc).join(' | '); if (sub) body.push(`<p class="s">${sub}</p>`);
      if (e.url) { const u = safeUrl(e.url); body.push(`<p>${u ? `<a href="${esc(u)}">${esc(e.url)}</a>` : esc(e.url)}</p>`); }
      for (const p of e.parts) body.push(p.ul ? ul(p.ul) : `<p>${rich(p.p)}</p>`); body.push(ul(e.bullets));
    }
  }
  return `\ufeff<!DOCTYPE html><html lang="en" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${esc(r.name || 'Résumé')}</title><style>@page{size:${paper[0]}in ${paper[1]}in;margin:${margin}in}body{font:10.5pt/1.35 Calibri,Arial,sans-serif;color:#111}h1{font-size:22pt;margin:0}h2{font-size:12pt;color:${color};border-bottom:1pt solid ${color};margin:12pt 0 4pt;page-break-after:avoid}h3{font-size:10.5pt;margin:6pt 0 0;page-break-after:avoid}p{margin:0 0 3pt}.t{font-size:12pt}.s{color:#444;page-break-after:avoid}ul{margin:2pt 0 4pt 18pt;padding:0}a{color:#111}</style></head><body>${body.filter(Boolean).join('\n')}</body></html>`;
}

/* ---------- Plain text in ---------- */
const HEADS = {
  summary: /^(professional |career )?(summary|profile|objective|about( me)?)$/i, experience: /^((work|professional|relevant) )?(experience|employment( history)?|work history)$/i, education: /^education( and training)?$/i,
  skills: /^((technical|key|core) )?(skills|competencies)( and tools)?$/i, projects: /^((personal|selected) )?projects$/i, certifications: /^(certifications?|certificates|licen[sc]es( and certifications)?)$/i, languages: /^languages$/i,
  volunteer: /^(volunteer(ing)?( experience| work)?|community service)$/i, awards: /^(awards|honou?rs)( and (awards|honou?rs))?$/i, publications: /^publications$/i, references: /^references$/i, custom: /^(interests|hobbies|activities|memberships|additional information)$/i,
};
const DATE = new RegExp(`\\(?((?:${ONE})(?:\\s*(?:[-–—]|to)\\s*(?:${ONE}|${NOW}))?)\\)?`, 'i'), MARKER = /^\s*[-•*▪●–]\s+/;
/** Sorts pasted text into sections by its headings. It is a guess, and the person checks it afterwards. */
export function fromText(text) {
  const r = blank(), rows = String(text).replace(/\r/g, '').replace(/\t/g, '  ').split('\n').map(s => s.trimEnd()), parts = [{ key: 'top', rows: [] }];
  for (const row of rows) { const t = row.trim().replace(/:$/, ''), key = t.length < 45 && !MARKER.test(row) && Object.keys(HEADS).find(k => HEADS[k].test(t)); if (key) parts.push({ key, title: t, rows: [] }); else parts.at(-1).rows.push(row); }
  const top = parts[0].rows.map(s => s.trim()).filter(Boolean), rest = []; r.name = top.shift() ?? '';
  for (const line of top) for (const bit of line.split(/\s+[|•·]\s+|\s{3,}/)) {
    const t = bit.trim(); if (!t) continue;
    if (!r.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) r.email = t; else if (!r.phone && /^[+()\d][\d\s().+-]{6,}$/.test(t)) r.phone = t; else if (!r.linkedin && /linkedin\.com/i.test(t)) r.linkedin = t;
    else if (safeUrl(t) && !/\s/.test(t)) { if (!r.website) r.website = t; else r.links.push({ id: 'k' + r.links.length, label: '', url: t }); }
    else if (!r.title && !r.email && !r.phone && t.length < 80) r.title = t; else if (!r.location && t.length < 50 && /,/.test(t)) r.location = t; else rest.push(t);
  }
  if (rest.length) r.summary = rest.join('\n');
  for (const { key, title, rows } of parts.slice(1)) {
    const all = rows.map(s => s.trim()).filter(Boolean); if (!all.length) continue;
    if (key === 'summary') r.summary = [r.summary, ...all].filter(Boolean).join('\n');
    else if (key === 'skills') { const loose = []; for (const l of all) { const m = /^([^:,]{2,40}):\s+(.+)$/.exec(l); m ? r.skills.push(entry(key, { label: m[1], text: m[2] })) : loose.push(l.replace(MARKER, '')); } if (loose.length) r.skills.unshift(entry(key, { text: loose.join(', ') })); }
    else if (key === 'languages') for (const w of all.flatMap(words)) { const m = /^(.+?)\s*\((.+)\)$/.exec(w); r.languages.push(entry(key, { language: (m ? m[1] : w).replace(MARKER, ''), proficiency: m ? m[2] : '' })); }
    else if (key === 'custom') r.custom.push(entry(key, { title: title[0] + (title === title.toUpperCase() ? title.slice(1).toLowerCase() : title.slice(1)), content: all.join('\n') }));
    else {
      const s = SECTIONS[key], groups = []; let g = null, gap = true;
      for (const row of rows) {
        if (!row.trim()) { gap = true; continue; }
        if (MARKER.test(row)) { g ??= groups[groups.push({ head: [], bullets: [] }) - 1]; g.bullets.push(row.replace(MARKER, '').trim()); }
        else { if (!g || (gap && (g.head.length || g.bullets.length)) || g.bullets.length) groups.push(g = { head: [], bullets: [] }); g.head.push(row.trim()); }
        gap = false;
      }
      for (const { head, bullets } of groups) {
        const v = {}, left = [];
        for (let l of head) { const m = s.fields.date && !v.date && DATE.exec(l); if (m && l.length - m[0].length < 90) { v.date = m[1]; l = l.replace(m[0], '').replace(/[\s|,·•–—-]+$/, '').replace(/^[\s|,·•–—-]+/, ''); } if (l) left.push(...l.split(/\s+[|·•]\s+|\s{3,}/)); }
        v[s.head] = left.shift() ?? '';
        if (s.fields.url) { const i = left.findIndex(l => !/\s/.test(l) && safeUrl(l)); if (i >= 0) v.url = left.splice(i, 1)[0]; }
        if (s.sub.length && left.length) { const [a, b] = s.sub, l = left.shift(), m = b && /^(.+?), (.+)$/.exec(l); v[a] = m ? m[1] : l; if (m) v[b] = m[2]; }
        const e = entry(key, v); if (s.body) e[s.body] = [...left, ...(s.bullets ? [] : bullets.map(b => '- ' + b))].join('\n'); if (s.bullets) e.bullets = bullets.map(b => bullet(b)); r[key].push(e);
      }
    }
  }
  return r;
}
/** Any file or pasted text: { resume, notes }. Throws a message a person can act on. */
export function readResume(text) {
  const t = text.trim().replace(/^\ufeff/, ''); if (!t) throw Error('There is nothing to read yet.');
  if (/^[{[]/.test(t)) {
    let o; try { o = JSON.parse(t); } catch (e) { throw Error('This JSON has a typo: ' + e.message + '.'); }
    if (o?.app === 'resume_builder' && o.data) throw Error('That is a full backup of this app. Load it with "Import data" at the bottom of the Files tab.');
    const got = fromAny(o); if (!got.resume.name && !KEYS.some(k => got.resume[k].length) && !got.resume.summary) throw Error('No résumé was found in that file. It needs at least a name, a summary or one job.'); return got;
  }
  if (/^<|^PK|^%PDF|\u0000/.test(t)) throw Error('That kind of file cannot be read here. Copy the text out of it and paste it instead.');
  return { resume: fromText(t), notes: 'The text was sorted by its headings. Please check each section.' };
}
