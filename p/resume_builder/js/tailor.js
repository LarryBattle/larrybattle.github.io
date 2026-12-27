// Compares the words of a job posting with a résumé. Plain counting rules: no model, no score, nothing invented.
const STOP = new Set(`a about above across after again all along also am an and any anyone are as at based be because been before being below best better between both but by can cannot come could day days did do does doing done down due during each either else etc even ever every few first five for four from full further get give given go good great had has have he help her here high highly him his how i if in including include includes into is it its join just keep kind know least less let like ll looking made make makes many may me more most much must my need needed needs never new next no not now of off often on once one only or order other our out over own part per plus please possible provide provided re related right s same see several shall she should since so some someone something such take than that the their them then there these they thing things this those three through throughout time to together too two under until up us use used using various ve very via want was way we well were what when where whether which while who whose why will with within without would year years yes yet you your yourself
ability able applicant applicants application applications apply candidate candidates career careers company comfortable compensation competitive culture degree description desired duties employee employees employer employment environment equivalent equal essential excellent exciting experience experienced familiar familiarity fast-paced field focus following hire hiring ideal individual individuals insurance interview job jobs join knowledge level location looking minimum mission motivated office opportunity opportunities paid pay people person position positions preferred prior proven qualification qualifications qualified range relevant remote require required requirement requirements requires responsibilities responsibility responsible role roles salary seeking similar skill skills solid someone strong success successful successfully support team teams understanding vacation value values willing willingness work worked working world
age applicable background benefits bonus color consideration dental disability discrimination diverse diversity gender genetic health inclusion inclusive law marital medical national origin orientation protected race regard religion religious sex sexual status veteran vision hybrid monday tuesday wednesday thursday friday saturday sunday january february march april june july august september october november december hour hours week weekly weekend weekends month monthly daily annual annually`.split(/\s+/));
const NOUN = new Set('management analysis analytics service services planning development design software system systems control reporting marketing engineering operations research accounting training safety sales scheduling relations testing modeling modelling data learning entry strategy compliance support administration security architecture care writing editing communication communications resources processing assurance maintenance inventory budgeting forecasting payable receivable leadership certification certificate license licence orders control negotiation negotiations payroll'.split(' '));
// Too general to mean anything alone; they still count as part of a longer phrase.
const VAGUE = new Set('management operations service services systems system support data development process processes project projects customer customers client clients product products business communication quality ensure manage develop maintain create provide assist perform lead drive advanced handle build strong excellent weekly various rely basic proficient bachelor bachelors master masters diploma including'.split(' '));
const WANT = /require|qualif|must|you have|you.ll need|you bring|responsib|what you.ll do|duties|skills|experience (with|in)|proficien|knowledge of|preferred|nice to have/i;
const WORD = /[\p{L}\p{N}][\p{L}\p{N}+#.&'’/-]*/gu;
/** 'planning', 'planned' and 'plans' become the same stem. Deliberately simple. */
export function stem(w) {
  w = w.toLowerCase().replace(/[’']s?$/, '').replace(/[’']/g, ''); if (/[^a-zà-ÿ-]/.test(w) || w.length < 5) return w.replace(/([a-z]{3})s$/, '$1');
  let s = w.replace(/ies$/, 'y').replace(/^(.{4,}?)(ements?|ments?|ations?|ators?|ating|ated|ates?|ings?|ers?|ed|es|s|e)$/, '$1'); s = s.replace(/([bdgklmnprt])\1$/, '$1'); return s.replace(/^(.{4,})y$/, '$1i').replace(/i$/, '');
}
const tokens = s => [...s.matchAll(WORD)].map(m => ({ w: m[0].replace(/[.'’/&-]+$/, ''), at: m.index })).filter(t => t.w)
  .flatMap(t => /^[a-z]{4,}(\/[a-z]{4,})+$/.test(t.w) ? t.w.split('/').map(w => ({ w, at: t.at, cut: true })) : [t]);
const stop = w => STOP.has(w.toLowerCase()) || /[’'](ll|re|ve|d|t|s)$/i.test(w) || /^[\d.,/-]+\+?$/.test(w) || (w.length < 2 && !/^[CR]$/.test(w));
const VERB = /^(manage|handle|build|develop|maintain|create|provide|assist|perform|lead|drive|ensure|support|improve|own|run|write|prepare|review|oversee|coordinate|conduct|advanced|strong|basic)$/i;
const odd = w => /[+#]|\d|\w\.\w|[a-z][A-Z]/.test(w) || /^[A-Z][A-Z&/]+$/.test(w);
/** [{ term, count, wanted, line }], most telling first. */
export function terms(posting, { skip = '', max = 30 } = {}) {
  const found = new Map(), ignore = new Set(tokens(skip).map(t => t.w.toLowerCase())); let wanted = false;
  const add = (term, line, kind) => { const key = term.split(' ').map(stem).join(' '), f = found.get(key) ?? { term, key, count: 0, kind: 0, wanted: false, line: line.trim() }; f.count++; f.kind = Math.max(f.kind, kind); f.wanted ||= wanted; if (/^[A-Z]/.test(f.term) && !odd(f.term) && /^[a-z]/.test(term)) f.term = term; found.set(key, f); };
  for (const line of posting.slice(0, 60000).split(/\n/)) {
    if (!line.trim()) continue; if (line.trim().length < 60 && !/^\s*[-•*]/.test(line)) wanted = WANT.test(line); else if (WANT.test(line)) wanted = true;
    const item = /^\s*[-•*▪●]/.test(line);
    for (const part of line.split(/[.!?](?=\s|$)|[,;:()•|–—]|\s-\s/)) {
      const ts = tokens(part); if (!ts.length) continue; const title = !item && ts.length > 1 && ts.filter(t => /^[A-Z]/.test(t.w)).length / ts.length > .7;
      ts.forEach((t, i) => {
        if (stop(t.w) || ignore.has(t.w.toLowerCase())) return; const cap = /^\p{Lu}/u.test(t.w) && (i > 0 || ts.length === 1) && !title, kind = odd(t.w) ? 3 : cap ? 2 : 0; add(t.w, line, kind);
        const n = ts[i + 1]; if (n && !n.cut && !VERB.test(t.w) && !stop(n.w) && !ignore.has(n.w.toLowerCase())) add(t.w + ' ' + n.w, line, cap && /^\p{Lu}/u.test(n.w) ? 2 : NOUN.has(n.w.toLowerCase()) ? 1 : 0);
      });
    }
  }
  const good = [...found.values()].filter(f => { const two = f.term.includes(' '); return f.kind >= 2 || f.count >= (two ? 2 : f.wanted ? 2 : 3) || (two && f.kind === 1); }).filter(f => !VAGUE.has(f.term.toLowerCase()));
  const pairs = good.filter(f => f.term.includes(' ') && (f.kind >= 2 || !f.term.split(' ').some(odd)));
  const list = good.filter(f => f.term.includes(' ') ? pairs.includes(f) : !pairs.some(p => p.key.split(' ').includes(f.key) && p.count >= f.count));
  const score = f => Math.min(f.count, 5) + f.kind + (f.wanted ? 2 : 0) + (f.term.includes(' ') ? 1 : 0);
  const ranked = list.sort((a, b) => score(b) - score(a) || a.term.localeCompare(b.term)).slice(0, max);
  // A short posting repeats little, so single words from its requirements fill the list up.
  if (ranked.length < 14) for (const f of found.values()) if (ranked.length < 14 && f.wanted && !f.term.includes(' ') && f.term.length > 5 && !/ly$/.test(f.term) && !VAGUE.has(f.term.toLowerCase()) && !ranked.some(r => r === f || r.key.split(' ').includes(f.key))) ranked.push(f);
  return ranked.map(({ term, key, count, wanted, line }) => ({ term, key, count, wanted, line }));
}
const stems = text => ' ' + tokens(text.replace(/[*[\]]/g, ' ')).flatMap(t => t.w.includes('/') || t.w.includes('-') ? [t.w, ...t.w.split(/[/-]/)] : [t.w]).filter(Boolean).map(stem).join(' ') + ' ';
/** Marks each term as on the page or not. `others` is [{ from, text }]: the person's own notes elsewhere. */
export function compare(list, text, others = []) {
  const here = stems(text), away = others.map(o => ({ ...o, s: stems(o.text) }));
  return list.map(t => ({ ...t, here: here.includes(` ${t.key} `), found: away.filter(o => o.s.includes(` ${t.key} `)).slice(0, 3).map(({ from, text, id }) => ({ from, text, id })) }));
}
