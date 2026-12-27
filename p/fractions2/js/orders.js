// Bakery orders: making them, checking answers and giving hints. No page code in here.
import { F, eq, cmp, same, add, sub, lcm, top, mixed, piece, pieces, count, parse, whySame, names, recut } from './frac.js';

export const WHO = ['Mrs. Okoro', 'Theo', 'Grandpa Lin', 'Ana', 'Mr. Haddad', 'Priya', 'Coach Bea', 'Jonas', 'Nurse Kaya', 'Old Fergus'];
export const TYPES = ['build', 'name', 'idea', 'cut', 'fill', 'compare', 'convert', 'sum'];
export const SKILL_OF = { build: o => o.a.n < o.a.d ? 'build.part' : 'build.more', name: () => 'parts.name', idea: () => 'parts.idea', cut: () => 'equal.cut', fill: () => 'equal.fill', compare: o => o.a.d === o.b.d || o.a.n === o.b.n ? 'compare.same' : 'compare.any', convert: o => o.to === 'mixed' ? 'mixed.to' : 'mixed.from', sum: o => o.op === '-' ? 'add.sub' : o.a.d === o.b.d ? 'add.same' : 'add.diff' };
const IDEAS = ['bottom', 'top', 'smaller', 'more', 'fair'];
const MAX_CUT = 24, MAX_WHOLE = 4;

/* ---------- making ---------- */
const pick = (list, r) => list[Math.floor(r() * list.length)];
const between = (a, b, r) => a + Math.floor(r() * (b - a + 1));
const sizes = level => level <= 0 ? [2, 3, 4] : level <= 2 ? [2, 3, 4, 5, 6, 8] : [3, 4, 5, 6, 8, 10, 12];
const part = (d, r) => F(between(1, d - 1, r), d);
/** level is how far this skill has come: 0 is new, 4 is solid. */
export function make(skill, level = 0, r = Math.random) {
  const ds = sizes(level), who = between(0, WHO.length - 1, r), shape = r() < .35 ? 'round' : 'bar', done = o => ({ skill, who, shape: 'bar', ...o });
  switch (skill) {
    case 'parts.name': { const d = pick(ds.filter(d => d > 2), r), more = level > 1 && r() < .4; return done({ type: 'name', shape, a: more ? F(d * between(1, 2, r) + between(1, d - 1, r), d) : part(d, r) }); }
    case 'parts.idea': { const d = pick([4, 5, 6, 8], r); return done({ type: 'idea', ask: pick(IDEAS, r), turn: between(0, 2, r), a: F(between(1, d - 2, r), d) }); }
    case 'build.part': return done({ type: 'build', shape, a: part(pick(ds, r), r) });
    case 'build.more': { const d = pick(ds, r); return done({ type: 'build', shape, a: F(d * between(1, level > 1 ? 3 : 2, r) + between(1, d - 1, r), d) }); }
    case 'equal.cut': { const d = pick([2, 3, 4, 5, 6], r), k = pick([2, 3, 4, 5, 6].filter(k => k * d <= (level > 1 ? 24 : 12)), r), a = part(d, r); return done({ type: 'cut', a, k }); }
    case 'equal.fill': { const d = pick([2, 3, 4, 5, 6], r), k = pick([2, 3, 4, 5, 6].filter(k => k * d <= (level > 1 ? 24 : 12)), r), a = part(d, r), b = recut(a, k), back = level > 0 && r() < .5; return done({ type: 'fill', a: back ? b : a, b: back ? a : b, hide: level > 1 && r() < .4 ? 'bottom' : 'top' }); }
    case 'compare.same': {
      const all = level > 1 ? [3, 4, 5, 6, 8, 10, 12] : [3, 4, 5, 6, 8];
      if (r() < .5) { const d = pick(all, r), x = between(1, d - 1, r); let y = between(1, d - 2, r); if (y >= x) y++; return done({ type: 'compare', a: F(x, d), b: F(y, d) }); }
      const [d, e] = [pick(all, r), 0], other = pick(all.filter(x => x !== d), r), n = between(1, Math.min(d, other) - 1, r); return done({ type: 'compare', a: F(n, d), b: F(n, other) });
    }
    case 'compare.any': {
      if (r() < .2) { const a = part(pick([2, 3, 4], r), r), b = recut(a, pick([2, 3], r)); return done(r() < .5 ? { type: 'compare', a, b } : { type: 'compare', a: b, b: a }); }
      for (; ;) { const a = part(pick(level > 1 ? [2, 3, 4, 5, 6, 8, 12] : [2, 3, 4, 6, 8], r), r), b = part(pick([3, 4, 5, 6, 8], r), r); if (a.d !== b.d && a.n !== b.n && lcm(a.d, b.d) <= MAX_CUT && !eq(a, b)) return done({ type: 'compare', a, b }); }
    }
    case 'mixed.to': case 'mixed.from': { const d = pick(ds, r); return done({ type: 'convert', to: skill === 'mixed.to' ? 'mixed' : 'top', a: F(d * between(1, level > 1 ? 3 : 2, r) + between(1, d - 1, r), d) }); }
    case 'add.same': { const d = pick([3, 4, 5, 6, 8, ...(level > 1 ? [10, 12] : [])], r); return done({ type: 'sum', op: '+', a: part(d, r), b: part(d, r) }); }
    case 'add.diff': case 'add.sub':
      for (; ;) {
        const a = part(pick([2, 3, 4, 6, 8, ...(level > 1 ? [5, 12] : [])], r), r), b = part(pick([2, 3, 4, 6, 8, ...(level > 1 ? [5, 12] : [])], r), r), m = lcm(a.d, b.d);
        if (a.d === b.d || m > (level > 0 ? MAX_CUT : 12) || (level === 0 && a.d % b.d && b.d % a.d)) continue;
        if (skill === 'add.sub') { if (cmp(a, b) === 0) continue; return done({ type: 'sum', op: '-', ...(cmp(a, b) > 0 ? { a, b } : { a: b, b: a }) }); }
        return done({ type: 'sum', op: '+', a, b });
      }
  }
}

/** Accepts only a well-formed order. Used for shared links, imported files and saved work. */
export function cleanOrder(o) {
  if (!o || typeof o !== 'object' || !TYPES.includes(o.type)) return null;
  const fr = (f, min, max) => f && Number.isInteger(f.n) && Number.isInteger(f.d) && f.d >= min && f.d <= max && f.n >= 1 && f.n <= f.d * MAX_WHOLE ? F(f.n, f.d) : null;
  const small = ['build', 'name', 'convert', 'compare'].includes(o.type), a = fr(o.a, 2, small ? 12 : MAX_CUT); if (!a) return null;
  const x = { type: o.type, a, shape: o.shape === 'round' ? 'round' : 'bar', who: Number.isInteger(o.who) && WHO[o.who] ? o.who : 0 };
  if (o.type === 'build' && o.top === true) x.top = true;
  if (o.type === 'idea') { if (!IDEAS.includes(o.ask) || a.n > a.d - 2 || a.d > 12) return null; x.ask = o.ask; x.turn = [0, 1, 2].includes(o.turn) ? o.turn : 0; }
  if (o.type === 'cut') { if (!Number.isInteger(o.k) || o.k < 2 || o.k * a.d > MAX_CUT || a.n > a.d) return null; x.k = o.k; }
  if (o.type === 'convert') { if (a.n <= a.d || a.n % a.d === 0) return null; x.to = o.to === 'top' ? 'top' : 'mixed'; }
  if (['fill', 'compare', 'sum'].includes(o.type)) {
    const b = fr(o.b, 2, o.type === 'compare' ? 12 : MAX_CUT); if (!b) return null; x.b = b;
    if (o.type === 'fill') { if (!eq(a, b) || a.d === b.d || a.n > a.d) return null; x.hide = o.hide === 'bottom' ? 'bottom' : 'top'; }
    if (o.type !== 'fill' && lcm(a.d, b.d) > (o.type === 'sum' ? MAX_CUT : 132)) return null;
    if (o.type === 'compare' && (a.n > a.d || b.n > b.d)) return null;
    if (o.type === 'sum') { x.op = o.op === '-' ? '-' : '+'; if (a.n > a.d || b.n > b.d || (x.op === '-' && cmp(a, b) <= 0)) return null; }
  }
  x.skill = SKILL_OF[o.type](x); return x;
}
/** Builds an order from what someone typed on the "make an order" page. Returns { order } or { error }. */
export function fromText(type, ta, tb, extra = {}) {
  const a = parse(ta); if (a.error) return { error: a.error };
  const two = type === 'compare' || type === 'sum', b = two ? parse(tb) : null; if (b?.error) return { error: 'Second amount: ' + b.error };
  const max = type === 'sum' ? 24 : 12;
  for (const f of [a, b]) if (f) {
    if (f.d < 2) return { error: 'Use a fraction with a bottom number of 2 or more, like 3/4 or 1 5/8.' };
    if (f.d > max) return { error: `The bottom number can be up to ${max}, so the pieces stay big enough to tap.` };
    if (f.n < 1) return { error: 'The amount has to be more than 0.' };
    if (two && f.n > f.d) return { error: 'For this kind of order, use amounts up to one whole.' };
    if (f.n > f.d * MAX_WHOLE) return { error: `The tray holds up to ${MAX_WHOLE} bars. Pick a smaller amount.` };
  }
  if (type === 'sum' && lcm(a.d, b.d) > MAX_CUT) return { error: `Those pieces only match at 1/${lcm(a.d, b.d)}, which is too small to see. Try bottom numbers like 2, 3, 4, 6 or 8.` };
  if (type === 'sum' && extra.op === '-' && cmp(a, b) <= 0) return { error: 'Put the bigger amount first when taking away.' };
  if (type === 'convert' && (a.n <= a.d || a.n % a.d === 0)) return { error: 'Use an amount with whole bars and some left over, like 7/3 or 2 1/3.' };
  const order = cleanOrder({ type, a: F(a.n, a.d), b: b && F(b.n, b.d), top: a.form === 'top' && a.n > a.d, to: a.form === 'mixed' ? 'top' : 'mixed', who: 0, ...extra });
  return order ? { order } : { error: 'Those numbers do not make a good order. Try others.' };
}

/* ---------- words on the ticket ---------- */
const goods = o => o.shape === 'round' ? 'berry tart' : 'chocolate bar';
export const shown = o => o.top ? top(o.a) : mixed(o.a);
export function ticket(o) {
  const g = goods(o), one = o.a.n <= o.a.d;
  switch (o.type) {
    case 'build': return one ? { title: `Cut {${shown(o)}} of a ${g}.`, how: `The ${o.shape === 'round' ? 'tart' : 'bar'} is already cut into equal pieces. Tap the pieces to take.` } : { title: `We need {${shown(o)}} ${g}s.`, how: 'Tap pieces to fill them. Add another when one is full.' };
    case 'name': return one ? { title: `How much of the ${g} is filled?`, how: 'Write it as a fraction.' } : { title: `How many ${g}s are filled altogether?`, how: 'One whole is one full ' + (o.shape === 'round' ? 'tart' : 'bar') + '. Any correct way to write it counts.' };
    case 'idea': return { title: { bottom: `In {${top(o.a)}}, which number says how many equal pieces make one whole?`, top: `In {${top(o.a)}}, which number says how many pieces we have?`, smaller: `A bar was cut into ${o.a.d - 1} equal pieces. Now we cut the same size bar into ${o.a.d}. What happens to each piece?`, more: `We change {${o.a.n}/${o.a.d}} to {${o.a.n + 1}/${o.a.d}}. What happens?`, fair: `Which bar has exactly {${top(o.a)}} filled?` }[o.ask], how: 'Pick one.' };
    case 'cut': return { title: `Serve {${top(o.a)}} of a bar in pieces of {1/${o.a.d * o.k}}.`, how: 'Cut the pieces smaller. Keep the amount the same.' };
    case 'fill': return { title: 'Find the missing number.', how: 'Both sides must be the same amount.' };
    case 'compare': return { title: `Which is more: {${top(o.a)}} or {${top(o.b)}}?`, how: 'Both bars are the same size.' };
    case 'convert': return o.to === 'mixed' ? { title: `Write {${top(o.a)}} as a mixed number.`, how: 'How many whole bars, and how much is left?' } : { title: `Write {${mixed(o.a)}} as one fraction.`, how: `How many ${pieces(o.a.d)} is that altogether?` };
    case 'sum': return o.op === '+' ? { title: `What is {${top(o.a)}} + {${top(o.b)}}?`, how: 'You can cut the pieces until they match, then put them together.' } : { title: `What is {${top(o.a)}} − {${top(o.b)}}?`, how: 'You can cut the pieces until they match, then take some away.' };
  }
}
/** Choices for 'idea' and 'compare'. */
export function choices(o) {
  if (o.type === 'compare') return [{ id: 'a', text: `{${top(o.a)}} is more` }, { id: 'same', text: 'They are equal' }, { id: 'b', text: `{${top(o.b)}} is more` }];
  const { n, d } = o.a;
  const list = {
    bottom: [{ id: 'yes', text: `${d}, the bottom number` }, { id: 'swap', text: `${n}, the top number` }, { id: 'both', text: 'Both numbers' }],
    top: [{ id: 'yes', text: `${n}, the top number` }, { id: 'swap', text: `${d}, the bottom number` }, { id: 'both', text: 'Both numbers' }],
    smaller: [{ id: 'yes', text: 'It gets smaller' }, { id: 'swap', text: 'It gets bigger' }, { id: 'both', text: 'It stays the same size' }],
    more: [{ id: 'yes', text: 'We have one more piece' }, { id: 'swap', text: 'The pieces get smaller' }, { id: 'both', text: 'We have one piece less' }],
    fair: [{ id: 'yes', cuts: Array(d).fill(2), on: n }, { id: 'swap', cuts: Array.from({ length: d }, (_, i) => i === 0 ? 5 : i === d - 1 ? 3 : 1), on: n }, { id: 'both', cuts: Array(d).fill(2), on: n + 1 }],
  }[o.ask];
  return list.map((_, i) => list[(i + o.turn) % 3]);
}

/* ---------- answers ---------- */
export const newWork = o => o.type === 'build' ? { on: Array(o.a.d).fill(false) } : o.type === 'cut' ? { k: 1 } : o.type === 'sum' ? { ka: 1, kb: 1, joined: false, text: '' } : o.type === 'idea' || o.type === 'compare' ? { pick: '' } : { text: '' };
export function cleanWork(o, w) {
  const out = newWork(o); if (!w || typeof w !== 'object') return out;
  if ('on' in out && Array.isArray(w.on) && w.on.length && w.on.length % o.a.d === 0 && w.on.length <= o.a.d * (MAX_WHOLE + 1)) out.on = w.on.map(x => x === true);
  for (const k of ['k', 'ka', 'kb']) if (k in out && Number.isInteger(w[k]) && w[k] >= 1 && w[k] * (k === 'kb' ? o.b.d : o.a.d) <= MAX_CUT) out[k] = w[k];
  if ('text' in out && typeof w.text === 'string') out.text = w.text.slice(0, 20);
  if ('pick' in out && choices(o).some(c => c.id === w.pick)) out.pick = w.pick;
  if ('joined' in out) out.joined = w.joined === true && o.a.d * out.ka === o.b.d * out.kb;
  return out;
}
export const target = o => o.type === 'sum' ? (o.op === '+' ? add : sub)(o.a, o.b) : o.type === 'fill' ? o.b : o.type === 'cut' ? recut(o.a, o.k) : o.a;
export const rightPick = o => o.type === 'compare' ? ['b', 'same', 'a'][cmp(o.a, o.b) + 1] : 'yes';
const onCount = w => w.on.filter(Boolean).length;

/**
 * status 'right' | 'wrong' | 'again'. 'again' means nothing was wrong about the amount or it could not be read,
 * so it never counts as a miss. text may hold {fractions}.
 */
export function check(o, w) {
  const no = text => ({ status: 'wrong', text }), again = text => ({ status: 'again', text }), yes = (text, same = null) => ({ status: 'right', text, same });
  if (o.type === 'build') {
    const got = F(onCount(w), o.a.d); if (!got.n) return again('The tray is empty. Tap a piece to fill it.');
    if (same(got, o.a)) return yes(o.a.n > o.a.d ? `${count(o.a.n, o.a.d)} is {${top(o.a)}}, which is the same as {${mixed(o.a)}}.` : `${count(o.a.n, o.a.d)} out of ${o.a.d}. That is {${top(o.a)}}.`, o.a.n > o.a.d ? names({ ...o.a, text: mixed(o.a) }, o.a) : null);
    return no(`You have filled {${mixed(got)}}. That is ${got.n > o.a.n ? 'more' : 'less'} than the order.`);
  }
  if (o.type === 'cut') {
    const d = o.a.d * w.k; if (w.k === o.k) return yes(`Each ${piece(o.a.d)} became ${o.k} pieces, so {${top(o.a)}} = {${top(recut(o.a, o.k))}}. The amount did not change.`, names(o.a, recut(o.a, o.k)));
    return w.k === 1 ? again(`The pieces are still {1/${o.a.d}}. Cut them smaller first.`) : no(`These pieces are {1/${d}}. The order needs {1/${o.a.d * o.k}}.`);
  }
  if (o.type === 'idea' || o.type === 'compare') {
    if (!w.pick) return again('Pick an answer first.'); const good = w.pick === rightPick(o);
    if (o.type === 'compare') {
      const { a, b } = o, c = cmp(a, b), big = c >= 0 ? a : b, m = lcm(a.d, b.d), low2 = c >= 0 ? b : a;
      if (good) return yes(c === 0 ? `{${top(a)}} and {${top(b)}} are the same amount. ${whySame(a, b)}` : a.d === b.d ? `The pieces are the same size, so ${big.n} pieces beat ${low2.n}.` : a.n === b.n ? `Same number of pieces, but ${pieces(big.d)} are bigger than ${pieces(low2.d)}.` : `Cut to matching pieces, that is {${big.n * m / big.d}/${m}} and {${low2.n * m / low2.d}/${m}}. So {${top(big)}} is more.`);
      return no(c === 0 ? 'One of them only looks bigger. Line the bars up and check where each one ends.' : a.n === b.n ? 'Careful: a bigger bottom number means more cuts, so each piece is smaller.' : a.d === b.d ? 'The pieces are the same size here. Count how many there are.' : 'Look at the size of the pieces as well as how many there are.');
    }
    if (good) return yes({ bottom: `The bottom number, ${o.a.d}, says one whole is ${o.a.d} equal pieces.`, top: `The top number, ${o.a.n}, counts the pieces we have.`, smaller: 'The same bar shared more ways gives smaller pieces.', more: `Only the top number changed. The pieces are still ${pieces(o.a.d)}, and there is one more.`, fair: `${o.a.d} equal pieces, ${o.a.n} filled.` }[o.ask]);
    return no({ bottom: 'Not that one. Think about the number that tells you how to cut the bar.', top: 'Not that one. Think about the number that counts pieces on the plate.', smaller: 'Picture sharing one bar with one more friend. Does your piece grow or shrink?', more: 'Look at which number changed. Did the cuts change, or the count?', fair: 'Check two things: are all the pieces the same size, and how many are filled?' }[o.ask]);
  }
  const t = parse(w.text), want = target(o);
  if (o.type === 'fill') {
    const need = o.hide === 'top' ? o.b.n : o.b.d; if (t.error) return again(t.why === 'blank' ? 'Type the missing number first.' : t.error);
    const ok = () => yes(`{${top(o.a)}} = {${top(o.b)}}. ${whySame(o.b, o.a)}`, names(o.a, o.b));
    if (t.form !== 'whole') return eq(t, o.b) && same(t, o.b) ? ok() : again('Only one number is missing here. Type just that number.');
    if (t.n === need) return ok(); if (!t.n) return no('0 pieces would be an empty plate. Try again.');
    const diff = o.hide === 'top' ? o.b.d - o.a.d : o.b.n - o.a.n, base = o.hide === 'top' ? o.a.n : o.a.d;
    return no(t.n === base + diff ? `It looks like ${Math.abs(diff)} was ${diff > 0 ? 'added' : 'taken away'}. Cutting pieces multiplies them, so use times or divide instead.` : `With ${t.n} there, the two sides would not be the same amount.`);
  }
  if (t.error) return again(t.error);
  if (eq(t, want)) {
    if (o.type === 'convert') {
      const asGiven = o.to === 'mixed' ? t.form === 'top' : t.form === 'mixed';
      if (asGiven) return again(o.to === 'mixed' ? `{${w.text.trim()}} is the right amount. This ticket asks for whole bars first, then the part left over.` : `{${w.text.trim()}} is the right amount. This ticket asks for one top number over one bottom number.`);
      if (o.to === 'mixed' && t.form === 'mixed' && Number(w.text.trim().split(/\D/)[0]) !== Math.floor(want.n / want.d)) return again('That is the right amount, but there are still enough pieces to fill another whole bar. Pack them up.');
    }
    const text = o.type === 'sum' ? `{${top(o.a)}} ${o.op === '+' ? '+' : '−'} {${top(o.b)}} = {${top(want)}}.` : o.type === 'name' ? `That is ${count(want.n, want.d)}.` : `{${top(want)}} = {${mixed(want)}}.`;
    const typed = t.form === 'mixed' ? { ...t, text: tidy(w.text) } : F(t.n, t.d), plainSame = same(t, want) && t.form !== 'mixed';
    const why = whySame(t, want); return yes(plainSame && o.type !== 'convert' ? text : [text, why].filter(Boolean).join(' '), names(typed, want));
  }
  if (o.type === 'sum' && o.op === '+' && t.n === o.a.n + o.b.n && t.d === o.a.d + o.b.d) return no(`It looks like the bottom numbers were added too. Putting pieces together does not change their size, so {${top(o.a)}} and {${top(o.b)}} cannot turn into pieces of {1/${t.d}}.`);
  if (o.type === 'name' && t.d === want.n && t.n === want.d && t.form === 'top') return no('Those are the right numbers, but upside down. The number of equal pieces in one whole goes on the bottom.');
  if (o.type === 'sum') return no(`{${typedShow(t, w.text)}} is ${cmp(t, want) > 0 ? 'too much' : 'too little'}.`);
  if (o.type === 'convert') return no(`{${typedShow(t, w.text)}} is ${cmp(t, want) > 0 ? 'more' : 'less'} than {${o.to === 'mixed' ? top(o.a) : mixed(o.a)}}.`);
  return no(`{${typedShow(t, w.text)}} is ${cmp(t, want) > 0 ? 'more' : 'less'} than the picture shows.`);
}
const tidy = s => { const t = parse(s), m = /^\s*(\d+)/.exec(s); if (!t.form || t.form !== 'mixed' || !m) return top(t); const w = +m[1]; return t.n >= w * t.d ? `${w} ${t.n - w * t.d}/${t.d}` : top(t); };
const typedShow = (t, s) => t.form === 'mixed' ? tidy(s) : top(t);

/**
 * Hint 1 points at the part that is off. Hint 2 shows one step. mark tells the page what to outline;
 * set changes the work to show the step.
 */
export function hint(o, w, step) {
  const { a, b } = o, A = top(a);
  if (o.type === 'build') {
    const n = onCount(w), wholes = Math.floor(a.n / a.d), rest = a.n % a.d, bars = w.on.length / a.d, full = Array.from({ length: bars }, (_, i) => w.on.slice(i * a.d, i * a.d + a.d).every(Boolean)), firstOpen = full.indexOf(false), over = n > a.n;
    if (step === 1) {
      if (over) return { text: `There is too much on the tray. Look at the ${bars > 1 ? 'last bar' : 'bar'}: some pieces need to go back.`, mark: { bar: Math.max(0, Math.floor((w.on.lastIndexOf(true)) / a.d)) } };
      if (n === a.n) return { text: 'The tray matches the order. Serve it.', mark: {} };
      if (wholes && full.filter(Boolean).length < wholes) return { text: `The big number is ${wholes}, so start with ${wholes} full ${wholes === 1 ? 'bar' : 'bars'}. This one is not full yet.`, mark: { bar: firstOpen } };
      if (firstOpen < 0) return { text: `The whole ${wholes === 1 ? 'bar is' : 'bars are'} right. Now add another for the part that is left: ${count(rest, a.d)}.`, mark: { addBar: true } };
      return { text: wholes ? `The full ${wholes === 1 ? 'bar is' : 'bars are'} right. Look at this one: it needs ${count(rest, a.d)}.` : `The top number is ${a.n}. It says how many pieces to fill. ${n ? `You have ${n}.` : 'None are filled yet.'}`, mark: { bar: firstOpen } };
    }
    if (over) return { text: 'One step: this piece goes back. Tap it, then count again.', mark: { piece: w.on.lastIndexOf(true) } };
    if (n === a.n) return { text: 'Nothing left to do. Serve it.', mark: {} };
    if (firstOpen < 0) return { text: 'One step: here is another bar. Now tap its first piece.', set: { on: [...w.on, ...Array(a.d).fill(false)] }, mark: { piece: w.on.length } };
    return { text: `One step: fill this piece. That makes ${count(n + 1, a.d)}. You need ${count(a.n, a.d)} altogether.`, mark: { piece: w.on.indexOf(false) } };
  }
  if (o.type === 'idea') return step === 1 ? { text: { bottom: 'The two numbers have different jobs. One tells you how to cut, one counts.', top: 'The two numbers have different jobs. One tells you how to cut, one counts.', smaller: 'It is the same bar. More people are sharing it.', more: 'Only the top number is different.', fair: `First check that all ${a.d} pieces are the same size.` }[o.ask] } : { text: { bottom: `One step: {1/2} means one whole is cut into 2 pieces. The 2 is on the bottom.`, top: `One step: {1/2} means we have 1 piece. The 1 is on the top.`, smaller: 'One step: half a bar is bigger than a third of a bar, and a third has the bigger bottom number.', more: `One step: {${a.n}/${a.d}} is ${count(a.n, a.d)}. {${a.n + 1}/${a.d}} is ${count(a.n + 1, a.d)}.`, fair: `One step: cross out the bar with uneven pieces. Now count the filled ones. You want ${a.n}.` }[o.ask] };
  if (o.type === 'cut') return step === 1 ? { text: w.k === 1 ? `Look at the bottom number. One whole is ${a.d} pieces now, and it should be ${a.d * o.k}.` : `One whole is ${a.d * w.k} pieces now. It should be ${a.d * o.k}, so make ${w.k < o.k ? 'more' : 'fewer'} cuts.`, mark: { bottom: true } } : { text: `One step: ${a.d} × ${o.k} = ${a.d * o.k}. So each piece is cut into ${o.k}.` };
  if (o.type === 'fill') {
    const up = o.b.d > a.d, k = up ? b.d / a.d : a.d / b.d, known = o.hide === 'top' ? [a.d, b.d] : [a.n, b.n];
    return step === 1 ? { text: `Look at the two ${o.hide === 'top' ? 'bottom' : 'top'} numbers, ${known[0]} and ${known[1]}. How do you get from one to the other by ${up ? 'multiplying' : 'dividing'}?`, mark: { row: o.hide === 'top' ? 'bottom' : 'top' } } : { text: `One step: ${known[0]} ${up ? '×' : '÷'} ${k} = ${known[1]}. Do the same to the ${o.hide} number: ${o.hide === 'top' ? a.n : a.d} ${up ? '×' : '÷'} ${k}.`, mark: { row: o.hide } };
  }
  if (o.type === 'compare') return step === 1 ? a.d === b.d ? { text: 'The bottom numbers match, so the pieces are the same size. Look at the top numbers.', mark: { row: 'top' } } : a.n === b.n ? { text: 'The top numbers match, so the count is the same. Look at the bottom numbers: which cuts make bigger pieces?', mark: { row: 'bottom' } } : { text: halfHint(a, b), mark: { row: 'bottom' } } : { text: 'One step: here are both bars, lined up. See where each one ends.', mark: { bars: true } };
  if (o.type === 'name') {
    const t = parse(w.text), wrongBottom = t.error || (t.d !== a.d && !(t.form === 'whole'));
    if (step === 1) return wrongBottom || t.form === 'whole' ? { text: `Start with the bottom number. How many equal pieces is one whole ${o.shape === 'round' ? 'tart' : 'bar'} cut into?`, mark: { bar: 0 } } : { text: 'The bottom number is right. Look at the top: count every filled piece.', mark: { filled: true } };
    return { text: `One step: one whole is cut into ${a.d}, so the bottom number is ${a.d}. The top number is how many are filled${a.n > a.d ? `. One full ${o.shape === 'round' ? 'tart' : 'bar'} is already ${a.d}` : ''}.`, mark: { filled: true } };
  }
  if (o.type === 'convert') {
    const w0 = Math.floor(a.n / a.d), r = a.n % a.d;
    if (o.to === 'mixed') return step === 1 ? { text: `One whole bar is ${a.d} pieces. How many groups of ${a.d} can you make from ${a.n}?`, mark: { bar: 0 } } : { text: `One step: ${a.n} ÷ ${a.d} = ${w0}, with ${r} left over. The ${w0} is the whole number. The bottom number stays ${a.d}.`, mark: { rest: true } };
    return step === 1 ? { text: `Each whole bar can be cut into ${a.d} pieces. Do not forget the ${r} extra.`, mark: { bar: 0 } } : { text: `One step: ${w0} × ${a.d} = ${w0 * a.d} pieces from the whole ${w0 === 1 ? 'bar' : 'bars'}. Now add the ${r} extra.`, mark: { rest: true } };
  }
  const m = lcm(a.d, b.d), matched = a.d * w.ka === b.d * w.kb;
  if (step === 1) return matched ? { text: `The pieces match now: all ${pieces(a.d * w.ka)}. ${w.joined ? 'Count' : o.op === '+' ? 'Put them together and count' : 'Take them away and count'} the pieces. The bottom number stays ${a.d * w.ka}.`, mark: { result: true } } : { text: `The pieces are different sizes: ${pieces(a.d * w.ka)} and ${pieces(b.d * w.kb)}. Cut them until both bottom numbers match.`, mark: { cuts: true } };
  return a.d === b.d ? { text: `One step: the pieces are already ${pieces(a.d)}, so write ${a.d} on the bottom.`, set: { joined: true, ka: 1, kb: 1 } } : { text: `One step: both can be cut into ${pieces(m)}. That gives {${a.n * m / a.d}/${m}} and {${b.n * m / b.d}/${m}}.`, set: { ka: m / a.d, kb: m / b.d, joined: false }, mark: { result: true } };
}
const side = f => cmp(f, F(1, 2)), SIDE = { '-1': 'less than half', 0: 'exactly half', 1: 'more than half' };
const halfHint = (a, b) => side(a) !== side(b) ? 'Compare each one with half a bar. Is it more, less or exactly half?' : `Both are ${SIDE[side(a)]}, so look closer. Think of cutting the ${pieces(a.d)} and the ${pieces(b.d)} until the pieces match. Both can become ${pieces(lcm(a.d, b.d))}.`;
/** What "Show the answer" says. */
export function answer(o) {
  const t = target(o); if (o.type === 'idea' || o.type === 'compare') return check(o, { pick: rightPick(o) }).text;
  if (o.type === 'build') return `{${shown(o)}} is ${count(o.a.n, o.a.d)}${o.a.n > o.a.d ? `: ${Math.floor(o.a.n / o.a.d)} full, and ${o.a.n % o.a.d} more` : ''}.`;
  if (o.type === 'cut') return `Cut each ${piece(o.a.d)} into ${o.k}. {${top(o.a)}} = {${top(t)}}.`;
  if (o.type === 'fill') return `The missing number is ${o.hide === 'top' ? o.b.n : o.b.d}. {${top(o.a)}} = {${top(o.b)}}.`;
  return `The answer is {${o.type === 'convert' && o.to === 'top' ? top(t) : o.type === 'convert' ? mixed(t) : top(t)}}${o.type === 'sum' && t.n > t.d ? `, or {${mixed(t)}}` : ''}.`;
}
/** Work that is finished correctly, to show after "Show the answer". */
export function solved(o) {
  const t = target(o), w = newWork(o); if (w.on) { w.on = Array(o.a.d * Math.ceil(o.a.n / o.a.d)).fill(false).map((_, i) => i < o.a.n); }
  if ('k' in w) w.k = o.k; if ('pick' in w) w.pick = rightPick(o);
  if (o.type === 'sum') { w.ka = t.d / o.a.d; w.kb = t.d / o.b.d; w.joined = true; }
  if ('text' in w) w.text = o.type === 'fill' ? String(o.hide === 'top' ? o.b.n : o.b.d) : o.type === 'convert' && o.to === 'mixed' ? mixed(t) : top(t); return w;
}
