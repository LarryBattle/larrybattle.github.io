// What may go into a link. Personal contact details are left out unless the person ticks them.
import { cleanResume, cleanLayout, KEYS, LINK } from './model.js';
const MAIL = /(mailto:)?[^\s@<>()[\],;:"]+@[^\s@<>()[\],;:"]+\.[\p{L}]{2,}/giu, PHONE = /(?:tel:|(^|[^\w.]))\+?\(?\d[\d\s().-]{7,}\d(?!\w)/g;
const digits = s => s.replace(/\D/g, '');
/** Layout only: no words of the person's résumé, not even section headings they wrote. */
export const layoutPayload = layout => ({ v: 1, layout: cleanLayout(layout) });
export function resumePayload(resume, layout, { email = false, phone = false, address = false, references = false } = {}) {
  const r = cleanResume(resume, LINK), street = r.address.trim(), mail = r.email.trim().toLowerCase();
  if (!email) r.email = ''; if (!phone) r.phone = ''; if (!address) { r.address = ''; r.location = ''; } if (!references) r.references = [];
  const strip = s => {
    if (!email) { s = s.replace(MAIL, ''); if (mail) s = s.replaceAll(mail, ''); }
    if (!phone) s = s.replace(PHONE, (all, before = '') => { const m = all.slice(before.length), n = digits(m).length; return n >= 9 && n <= 15 && !/^\s*(19|20)\d\d\D+(19|20)\d\d\s*$/.test(m) ? before : all; });
    if (!address && street.length > 4) s = s.replaceAll(street, ''); return s;
  };
  for (const k in r) if (typeof r[k] === 'string') r[k] = strip(r[k]);
  r.links = r.links.map(l => ({ label: strip(l.label), url: strip(l.url) })).filter(l => l.url);
  // Ids mean nothing to the person who opens the link.
  for (const k of KEYS) r[k] = r[k].map(({ id, bullets, ...e }) => { const o = {}; for (const f in e) if (e[f]) o[f] = strip(e[f]); if (bullets.length) o.bullets = bullets.map(b => ({ text: strip(b.text) })).filter(b => b.text.trim()); return o; });
  for (const k in r) if (!r[k].length) delete r[k];
  return { v: 1, layout: cleanLayout(layout), resume: r };
}
export const readPayload = p => ({ layout: cleanLayout(p?.layout), resume: p?.resume ? cleanResume(p.resume, LINK) : null });
