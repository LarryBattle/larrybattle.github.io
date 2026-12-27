// Bullet help. Each rule is simple enough to explain in one sentence, and none of them writes text for the person.
import { SECTIONS, KEYS, hasText } from './model.js';
import { flat } from './rich.js';
const WEAK = /^(responsible for|duties (included|include)|helped( to| with)?|assisted (with|in)|worked (on|with)|tasked with|involved in|participated in|in charge of)\b/i;
const RESULT = /\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|dozen|half|double|doubled|triple|tripled|hundreds?|thousands?|first|won|awarded|zero|every|daily|weekly|monthly)\b/i;
const LEFTOVER = /^(your (name|title)|job title|company name|achievement or responsibility \d|skill \d|degree name|institution name|start – end|city, state|your\.email@example\.com|\(555\) 000-0000)$|professional summary goes here/i;
export const LONG = 200;
export function review(r, { exampleName = '' } = {}) {
  const out = [], verbs = {}, seen = new Map(), all = [];
  for (const key of KEYS) if (SECTIONS[key].bullets) for (const e of r[key]) for (const b of e.bullets) if (b.text.trim()) all.push({ key, e, b, t: flat(b.text).trim() });
  for (const x of all) { const v = /^[\p{L}-]+/u.exec(x.t)?.[0].toLowerCase(); if (v && v.length > 2) (verbs[v] ??= []).push(x); }
  const jobs = all.filter(x => x.key === 'experience');
  for (const x of all) {
    const tips = [], v = /^[\p{L}-]+/u.exec(x.t)?.[0].toLowerCase(), w = WEAK.exec(x.t);
    if (!RESULT.test(x.t)) tips.push({ kind: 'result', text: 'No result shown. If you know it, say how many, how often, how much, or what changed.' });
    if (w) tips.push({ kind: 'weak', text: `Starts with "${w[0]}". Start with what you did instead.` });
    if (x.t.length > LONG) tips.push({ kind: 'long', text: `${x.t.length} characters long. Under ${LONG} is easier to scan. Cut it, or make two bullets.` });
    if (verbs[v]?.length > 2 && verbs[v].indexOf(x) > 0) tips.push({ kind: 'repeat', text: `"${v[0].toUpperCase() + v.slice(1)}" starts ${verbs[v].length} bullets. Vary a few of them.` });
    if (/\b(I|my|me)\b/.test(x.t)) tips.push({ kind: 'person', text: 'Uses "I" or "my". Bullets usually leave that out.' });
    if (seen.has(x.t.toLowerCase())) tips.push({ kind: 'twice', text: 'The same bullet appears twice.' }); seen.set(x.t.toLowerCase(), 1);
    if (tips.length) out.push({ id: x.b.id, bullet: x.b, where: [x.e.title || x.e.name, x.e.company].filter(Boolean).join(', '), tips });
  }
  const page = [];
  if (!r.name.trim()) page.push('Your name is missing.'); if (!r.email.trim() && !r.phone.trim()) page.push('There is no email or phone, so nobody can reply.');
  else if (r.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email.trim())) page.push(`"${r.email}" does not look like a complete email address.`);
  if (exampleName && r.name.trim() === exampleName) page.push(`This still has the name of the example person, ${exampleName}.`);
  const fields = [...Object.values(r).filter(v => typeof v === 'string'), ...KEYS.flatMap(k => r[k].flatMap(e => [...Object.values(e).filter(v => typeof v === 'string'), ...e.bullets.map(b => b.text)]))], left = fields.flatMap(f => f.split(', ').length > 2 && /^skill \d/i.test(f) ? ['Skill 1'] : [f]).filter(f => LEFTOVER.test(f.trim()));
  if (left.length) page.push(`Example wording is still there: ${[...new Set(left)].slice(0, 4).map(s => `"${s.slice(0, 40)}"`).join(', ')}.`);
  for (const e of r.experience.filter(hasText)) { if (!e.date.trim()) page.push(`${e.title || e.company || 'A role'} has no dates.`); if (!e.bullets.some(b => b.text.trim()) && !e.intro.trim()) page.push(`${e.title || e.company || 'A role'} does not say what you did.`); }
  const stops = jobs.filter(x => /[.]$/.test(x.t)).length; if (stops && stops < jobs.length) page.push(`${stops} of ${jobs.length} job bullets end with a full stop. Pick one way and use it throughout.`);
  return { bullets: out, page, total: all.length };
}
