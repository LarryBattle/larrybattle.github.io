// Written arithmetic, one step at a time. work(op, a, b) returns every frame of the working.
// A frame is a full picture: tokens (digits with a place on the grid), lines, and what to say.
// Tokens keep their id between frames, and `from` says where a new digit travels from.
export const PLACES = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands', 'millions', 'ten millions'];
export const LIMITS = { '+': [999999, 999999], '-': [999999, 999999], '×': [9999, 999], '÷': [999999, 99] };
const digits = n => [...String(n)].map(Number);
const at = (n, place) => Math.floor(n / 10 ** place) % 10;
const len = n => String(n).length;
const cap = s => s[0].toUpperCase() + s.slice(1);

/** '' when the problem can be worked, otherwise a sentence to show. */
export function problem(op, a, b) {
  const [ma, mb] = LIMITS[op] ?? [0, 0];
  if (![a, b].every(n => Number.isInteger(n) && n >= 0)) return 'Use whole numbers, like 503 and 278.';
  if (a > ma || b > mb) return `The lab has room for numbers up to ${ma.toLocaleString('en-US')} and ${mb.toLocaleString('en-US')} here.`;
  if (op === '-' && b > a) return `${b} is bigger than ${a}. Put the bigger number on top.`;
  if (op === '÷' && b === 0) return 'Nothing can be shared into 0 groups. Divide by 1 or more.';
  return '';
}

function board(cols) {
  const frames = []; let tokens = [], lines = [];
  return {
    frames,
    put(id, t, r, c, more = {}) { tokens = [...tokens.filter(x => x.id !== id), { id, t: String(t), r, c, k: 'work', ...more }]; },
    edit(id, change) { tokens = tokens.map(x => x.id === id ? { ...x, ...change } : x); },
    drop(test) { tokens = tokens.filter(x => !test(x)); },
    line(r, c1, c2) { lines = [...lines, { r, c1, c2 }]; },
    say(text, { hot = [], ask = null, title = '' } = {}) {
      frames.push({ title, text, ask, lines, tokens: tokens.map(x => ({ ...x, hot: hot.includes(x.id) })) });
      tokens = tokens.map(({ from, ...x }) => x);
    },
    done(answer, remainder = 0) {
      const rows = 1 + Math.max(...frames.flatMap(f => f.tokens.map(t => t.r)));
      return { frames, answer, remainder, cols, rows };
    },
  };
}
const spread = (B, name, n, r, right, k) => digits(n).forEach((d, i, all) => B.put(`${name}${all.length - 1 - i}`, d, r, right - (all.length - 1 - i), { k }));

function add(a, b) {
  const w = Math.max(len(a), len(b)), extra = len(a + b) > w ? 1 : 0, right = w + extra, B = board(right + 1);
  spread(B, 'a', a, 1, right, 'top'); spread(B, 'b', b, 2, right, 'low'); B.put('op', '+', 2, 0, { k: 'op' }); B.line(3, 0, right);
  B.say('Line up the ones, the tens and so on. Start on the right, with the ones.', { title: 'Set it up' });
  let carry = 0;
  for (let p = 0; p < w; p++) {
    const x = at(a, p), y = at(b, p), sum = x + y + carry, put = sum % 10, next = Math.floor(sum / 10), last = p === w - 1;
    const parts = [...(p < len(a) ? [x] : []), ...(p < len(b) ? [y] : []), ...(carry ? [carry] : [])];
    const sumText = parts.length > 1 ? `${parts.join(' + ')} = ${sum}` : `Only ${sum} here`;
    if (next && last) { B.put(`r${p}`, put, 3, right - p, { k: 'res' }); B.put(`r${p + 1}`, next, 3, right - p - 1, { k: 'res', from: [3, right - p] }); }
    else { B.put(`r${p}`, put, 3, right - p, { k: 'res' }); if (next) B.put(`c${p + 1}`, next, 0, right - p - 1, { k: 'carry', from: [3, right - p] }); }
    B.say(next ? last ? `${sumText}. There is no next column, so write ${sum}.` : `${sumText}. Write ${put} and carry ${next} to the ${PLACES[p + 1]}.` : `${sumText}. Write ${put}.`,
      { title: cap(PLACES[p]), hot: [`a${p}`, `b${p}`, `c${p}`, `r${p}`], ask: { q: parts.length > 1 ? parts.join(' + ') : `Bring down the ${PLACES[p]}`, a: sum } });
    carry = next;
  }
  B.say(`${a} + ${b} = ${a + b}`, { title: 'Done' });
  return B.done(a + b);
}

function subtract(a, b) {
  const w = len(a), right = w, B = board(w + 1), now = digits(a).reverse(), changed = Array(w).fill(0);
  // Row 0 holds a second change, row 1 the first, row 2 the number itself.
  spread(B, 'a', a, 2, right, 'top'); spread(B, 'b', b, 3, right, 'low'); B.put('op', '−', 3, 0, { k: 'op' }); B.line(4, 0, right);
  B.say('Line up the places. Start on the right, with the ones.', { title: 'Set it up' });
  const live = p => changed[p] ? `n${p}-${changed[p]}` : `a${p}`;
  const change = (p, v, from) => { B.edit(live(p), { off: true }); changed[p]++; now[p] = v; B.put(live(p), v, 2 - changed[p], right - p, { k: 're', ...(from ? { from } : {}) }); };
  for (let p = 0; p < w; p++) {
    const y = at(b, p), lower = p < len(b);
    if (now[p] < y) {
      let q = p + 1; while (now[q] === 0) q++;
      const empty = Array.from({ length: q - p - 1 }, (_, i) => `0 ${PLACES[p + 1 + i]}`).join(' and ');
      B.say(`Can we take ${y} from ${now[p]}? Not yet. More on the floor? Go next door! ${empty ? `There are ${empty}, so keep walking to the ${PLACES[q]}.` : `That is the ${PLACES[p + 1]}.`}`, { title: cap(PLACES[p]), hot: [live(p), `b${p}`] });
      for (let k = q; k > p; k--) {
        const had = now[k], low = now[k - 1], home = [2 - changed[k], right - k]; change(k, had - 1); change(k - 1, low + 10, home);
        B.say(`Take 1 from the ${PLACES[k]}: ${had} becomes ${had - 1}. That 1 is worth ten ${PLACES[k - 1]}, so ${low} becomes ${low + 10}.`, { title: 'Go next door', hot: [live(k), live(k - 1)], ask: { q: `${low} + 10`, a: low + 10 } });
      }
    }
    const d = now[p] - y, lead = p > 0 && d === 0 && Math.floor((a - b) / 10 ** p) === 0;
    if (!lead) B.put(`r${p}`, d, 4, right - p, { k: 'res' });
    B.say(lead ? `${lower ? `${now[p]} − ${y} = 0. ` : 'Nothing is left here. '}A zero at the front is not written.` : lower ? `${now[p]} − ${y} = ${d}. Write ${d}.` : `Nothing to take away here. Write ${d}.`, { title: cap(PLACES[p]), hot: [live(p), `b${p}`, `r${p}`], ask: { q: lower ? `${now[p]} − ${y}` : `Bring down the ${PLACES[p]}`, a: d } });
  }
  B.say(`${a} − ${b} = ${a - b}. Check: ${a - b} + ${b} = ${a}.`, { title: 'Done' });
  return B.done(a - b);
}

function multiply(a, b) {
  if (len(b) > len(a)) [a, b] = [b, a];
  const total = a * b, n = len(b), right = Math.max(len(total), len(a) + n - 1, len(a), n), B = board(right + 1), first = n > 1 ? 4 : 3;
  spread(B, 'a', a, 1, right, 'top'); spread(B, 'b', b, 2, right, 'low'); B.put('op', '×', 2, 0, { k: 'op' }); B.line(3, 0, right);
  B.say(n > 1 ? `Multiply ${a} by each digit of ${b}, starting with the ones. Then add the rows.` : `Multiply each digit of ${a} by ${b}. Start with the ones.`, { title: 'Set it up' });
  const parts = [];
  for (let j = 0; j < n; j++) {
    const y = at(b, j), r = first + j, id = p => `m${j}-${p}`;
    for (let z = 0; z < j; z++) B.put(id(z), 0, r, right - z, { k: n > 1 ? 'part' : 'res' });
    parts.push(y * a * 10 ** j);
    if (y === 0 || a === 0) {
      B.put(id(j), 0, r, right - j, { k: n > 1 ? 'part' : 'res' });
      if (n > 1) for (let p = 1; p < len(a); p++) B.put(id(j + p), 0, r, right - j - p, { k: 'part' });
      B.say(`${y} × ${a} = 0. ${n > 1 ? 'This whole row is zeros.' : 'Write 0.'}`, { title: `Times ${y}`, hot: [`b${j}`], ask: { q: `${y} × ${a}`, a: 0 } }); continue;
    }
    if (j) B.say(`Now the ${y} in the ${PLACES[j]}. It is worth ${y * 10 ** j}, so this row starts with ${j > 1 ? j + ' zeros' : 'a zero'}.`, { title: `Times ${y * 10 ** j}`, hot: [`b${j}`] });
    let carry = 0;
    for (let p = 0; p < len(a); p++) {
      const x = at(a, p), v = x * y + carry, last = p === len(a) - 1, next = Math.floor(v / 10), text = `${y} × ${x} = ${x * y}${carry ? `, plus the ${carry} we carried is ${v}` : ''}`, k = n > 1 ? 'part' : 'res', hot = [`a${p}`, `b${j}`, `k${p}`, id(j + p)];
      B.drop(t => t.k === 'carry' && t.id !== `k${p}`);
      B.put(id(j + p), v % 10, r, right - j - p, { k });
      if (next && last) B.put(id(j + p + 1), next, r, right - j - p - 1, { k, from: [r, right - j - p] });
      else if (next) B.put(`k${p + 1}`, next, 0, right - p - 1, { k: 'carry', from: [r, right - j - p] });
      B.say(next ? last ? `${text}. Write ${v}.` : `${text}. Write ${v % 10} and carry ${next}.` : `${text}. Write ${v}.`, { title: n > 1 ? `Times ${y * 10 ** j}` : cap(PLACES[p]), hot, ask: { q: `${y} × ${x}${carry ? ` + ${carry}` : ''}`, a: v } });
      carry = next;
    }
    B.drop(t => t.k === 'carry');
  }
  if (n > 1) {
    const end = first + n; B.line(end, 0, right); B.put('plus', '+', end - 1, 0, { k: 'op' });
    B.say('Now add the rows, starting with the ones.', { title: 'Add the rows' });
    let carry = 0;
    for (let p = 0; p < len(total); p++) {
      const col = parts.filter((v, j) => p < Math.max(len(v), v ? 0 : len(a) + j)).map(v => at(v, p)), sum = col.reduce((x, y) => x + y, carry), next = Math.floor(sum / 10), all = [...col, ...(carry ? [carry] : [])];
      B.put(`r${p}`, sum % 10, end, right - p, { k: 'res' }); if (next) B.put(`s${p + 1}`, next, 3, right - p - 1, { k: 'carry', from: [end, right - p] });
      B.say(`${all.length > 1 ? `${all.join(' + ')} = ${sum}` : `Only ${sum} here`}. Write ${sum % 10}${next ? ` and carry ${next}` : ''}.`, { title: cap(PLACES[p]), hot: [...parts.map((_, j) => `m${j}-${p}`), `s${p}`, `r${p}`], ask: { q: all.length > 1 ? all.join(' + ') : 'Bring it down', a: sum } });
      carry = next;
    }
  }
  B.say(`${a} × ${b} = ${total}`, { title: 'Done' });
  return B.done(total);
}

function divide(a, b) {
  const ds = digits(a), left = len(b) + 1, B = board(left + ds.length), col = i => left + i, q = Math.floor(a / b), rem = a % b;
  digits(b).forEach((d, i) => B.put(`v${i}`, d, 1, i, { k: 'low' })); ds.forEach((d, i) => B.put(`a${i}`, d, 1, col(i), { k: 'top' }));
  B.line(1, left, col(ds.length - 1)); B.put('bar', ')', 1, left - 1, { k: 'op' });
  B.say(`How many ${b}s are in ${a}? Work from the left this time: divide, multiply, subtract, bring down.`, { title: 'Set it up' });
  let cur = 0, started = false, row = 1, live = [];
  for (let i = 0; i < ds.length; i++) {
    const last = i === ds.length - 1; cur = cur * 10 + ds[i]; live.push(started ? `d${i}` : `a${i}`);
    if (!started && cur < b && !last) { B.say(`${b} does not fit into ${cur}. Look at one more digit: ${cur * 10 + ds[i + 1]}.`, { title: 'Divide', hot: live }); continue; }
    const n = Math.floor(cur / b), prod = n * b, diff = cur - prod; B.put(`q${i}`, n, 0, col(i), { k: 'res' });
    const place = !started ? '' : ' Every digit needs a place, so the zero stays.';
    B.say(n ? `${b} fits into ${cur} ${n === 1 ? 'one time' : `${n} times`}: ${b} × ${n} = ${prod}.${n < 9 ? ` One more would be ${prod + b}, too big.` : ''} Write ${n} on top.` : `${b} fits into ${cur} zero times. Write 0 on top.${place}`, { title: 'Divide', hot: [...live, `q${i}`], ask: { q: `How many ${b}s fit into ${cur}?`, a: n } });
    if (n) {
      const put = (name, v, r) => digits(v).map((d, k, all) => { const id = `${name}${i}-${k}`; B.put(id, d, r, col(i) - (all.length - 1 - k), { k: name === 'p' ? 'part' : 'work' }); return id; });
      const pid = put('p', prod, row + 1); B.put(`minus${i}`, '−', row + 1, col(i) - len(prod), { k: 'op' }); B.line(row + 2, col(i) - Math.max(len(cur), len(prod)) + 1, col(i));
      B.say(`${n} × ${b} = ${prod}. Write it under ${cur}.`, { title: 'Multiply', hot: pid, ask: { q: `${n} × ${b}`, a: prod } });
      live = put('w', diff, row + 2);
      B.say(`${cur} − ${prod} = ${diff}.${diff ? ` ${diff} is less than ${b}, good.` : ''}`, { title: 'Subtract', hot: live, ask: { q: `${cur} − ${prod}`, a: diff } });
      row += 2;
    }
    started = true; cur = diff;
    if (!last) { B.put(`d${i + 1}`, ds[i + 1], row, col(i + 1), { k: 'work', from: [1, col(i + 1)] }); B.say(`Bring down the ${ds[i + 1]}. Now we have ${cur * 10 + ds[i + 1]}.`, { title: 'Bring down', hot: [...live, `d${i + 1}`] }); }
  }
  B.say(`${a} ÷ ${b} = ${q}${rem ? ` remainder ${rem}` : ''}. Check: ${b} × ${q}${rem ? ` + ${rem}` : ''} = ${a}.`, { title: 'Done' });
  return B.done(q, rem);
}
export const work = (op, a, b) => { const why = problem(op, a, b); if (why) throw Error(why); return { '+': add, '-': subtract, '×': multiply, '÷': divide }[op](a, b); };
