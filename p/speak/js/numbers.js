// Recognizers often write "3" where the phrase says "three". This turns 0 to 999,999 into every
// common spoken form, so both sides can be compared as words.
const EN = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const EN10 = ' ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
function en(n, and = '') {
  if (n < 20) return EN[n];
  if (n < 100) return EN10[n / 10 | 0] + (n % 10 ? ' ' + EN[n % 10] : '');
  if (n < 1000) return EN[n / 100 | 0] + ' hundred' + (n % 100 ? and + ' ' + en(n % 100) : '');
  return en(n / 1000 | 0, and) + ' thousand' + (n % 1000 ? ' ' + en(n % 1000, and) : '');
}
const ES = 'cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'.split(' ');
const ES10 = '   treinta cuarenta cincuenta sesenta setenta ochenta noventa'.split(' ');
const ES100 = ' ciento doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos'.split(' ');
function es(n) {
  if (n < 30) return ES[n];
  if (n < 100) return ES10[n / 10 | 0] + (n % 10 ? ' y ' + ES[n % 10] : '');
  if (n === 100) return 'cien';
  if (n < 1000) return ES100[n / 100 | 0] + (n % 100 ? ' ' + es(n % 100) : '');
  const k = n / 1000 | 0; return (k === 1 ? 'mil' : es(k).replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un') + ' mil') + (n % 1000 ? ' ' + es(n % 1000) : '');
}
const VI = 'không một hai ba bốn năm sáu bảy tám chín'.split(' ');
function vi(n, linh = 'linh') {
  const t = n / 10 | 0, u = n % 10;
  if (n < 10) return VI[n];
  if (n < 20) return 'mười' + (u ? ' ' + (u === 5 ? 'lăm' : VI[u]) : '');
  if (n < 100) return VI[t] + ' mươi' + (u ? ' ' + (u === 1 ? 'mốt' : u === 5 ? 'lăm' : VI[u]) : '');
  if (n < 1000) return VI[n / 100 | 0] + ' trăm' + (n % 100 ? ' ' + (n % 100 < 10 ? linh + ' ' : '') + vi(n % 100, linh) : '');
  const r = n % 1000; return vi(n / 1000 | 0, linh) + ' nghìn' + (r ? ' ' + (r < 100 ? 'không trăm ' + (r < 10 ? linh + ' ' : '') : '') + vi(r, linh) : '');
}
// Chinese, Japanese and Sino-Korean share one pattern: digits with 十 百 千, grouped by 万.
function han(n, D, U, man, { zero = '', one }) {
  if (n >= 10000) { const h = n / 10000 | 0, r = n % 10000; return (h === 1 && one === 'none' ? '' : han(h, D, U, man, { zero, one })) + man + (r ? (zero && r < 1000 ? zero : '') + han(r, D, U, man, { zero, one }) : ''); }
  let out = '', gap = false; const s = String(n);
  for (let i = 0; i < s.length; i++) {
    const d = +s[i], p = s.length - 1 - i; if (!d) { gap = true; continue; } if (gap && zero) out += zero; gap = false;
    const bare = d === 1 && p > 0 && (one !== 'keep' || (p === 1 && !out)); out += (bare ? '' : D[d]) + U[p];
  }
  return out || D[0];
}
const HAN = [...'零一二三四五六七八九'], KO = [...'영일이삼사오육칠팔구'];
const K1 = ' 하나 둘 셋 넷 다섯 여섯 일곱 여덟 아홉'.split(' '), K1B = ' 한 두 세 네 다섯 여섯 일곱 여덟 아홉'.split(' '), K10 = ' 열 스물 서른 마흔 쉰 예순 일흔 여든 아흔'.split(' ');
export function numberForms(n, lang) {
  if (!Number.isInteger(n) || n < 0 || n > 999999) return [String(n)];
  const all = {
    en: () => [en(n), en(n, ' and')],
    es: () => { const w = es(n); return [w, w.replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un'), w.replace(/uno$/, 'una')]; },
    vi: () => [vi(n), vi(n, 'lẻ'), vi(n).replaceAll('nghìn', 'ngàn'), vi(n).replace(/mươi bốn$/, 'mươi tư')],
    zh: () => { const w = han(n, HAN, ['', '十', '百', '千'], '万', { zero: '零', one: 'keep' }); return [w, w.replace(/^二(?=$|百|千|万)/, '两')]; },
    ja: () => { const w = han(n, HAN, ['', '十', '百', '千'], '万', { one: 'drop' }); return n ? [w] : ['ゼロ', '零', 'れい']; },
    ko: () => [han(n, KO, ['', '십', '백', '천'], '만', { one: 'none' }), ...(n > 0 && n < 100 ? [K10[n / 10 | 0] + K1B[n % 10], K10[n / 10 | 0] + K1[n % 10], ...(n === 20 ? ['스무'] : [])] : [])],
  }[lang];
  return all ? [...new Set(all())] : [String(n)];
}
