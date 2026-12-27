// Letter and vowel games carried over from the maths app.
import { VOWELS, vowelWords } from './words.js';
import { shuffle } from '../../shared/srs.js';
const pick = (a, r) => a[Math.floor(r() * a.length)];
export const LETTER_SETS = { all: 'A to Z', AF: 'A to F', GL: 'G to L', MR: 'M to R', SZ: 'S to Z' };
const LETTERS = { all: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', AF: 'ABCDEF', GL: 'GHIJKL', MR: 'MNOPQR', SZ: 'STUVWXYZ' };
export const VOWEL_SETS = { all: 'All five', a: 'a', e: 'e', i: 'i', o: 'o', u: 'u' };
/** Words that differ by one sound, or by a final e. */
export const NEAR = ['bat bet bit but', 'hat hot hit hut', 'pan pen pin pun', 'bag beg big bug', 'cap cape cup', 'kit kite cat', 'hop hope hip', 'cut cute cat', 'tap tape tip', 'pet pat pot', 'fin fine fan', 'tub tube tab', 'man mane men', 'ship shop sheep', 'chip chop cheap', 'win wine when', 'sad said side', 'rid ride red'].map(x => x.split(' '));

export function vowelReason(word, letter, kind) {
  if (kind === 'short') return `The ${letter} in \u201c${word}\u201d is short, as in \u201c${{ a: 'apple', e: 'egg', i: 'insect', o: 'octopus', u: 'umbrella' }[letter]}\u201d.`;
  const says = `the long ${letter} sound`;
  if (word === 'I') return 'The word \u201cI\u201d is just the letter saying its own name.';
  if (word === 'old') return `The o in \u201cold\u201d makes ${says}.`;
  const team = /ee|ea|ay|ie|ow/.exec(word); if (team) return `The letters \u201c${team[0]}\u201d work together to make ${says}.`;
  if (/[aeiou][^aeiou]e$/.test(word)) return `The silent e at the end gives \u201c${word}\u201d ${says}.`;
  if (/y$/.test(word)) return `The y at the end of \u201c${word}\u201d makes ${says}.`;
  return `The ${letter} at the end of \u201c${word}\u201d makes ${says}.`;
}
/** { say, show, ask, choices, answer, why }. say is spoken; show is printed. */
export function question(game, set, voice, random = Math.random) {
  if (game === 'letters') {
    const three = shuffle([...LETTERS[set]], random).slice(0, 3);
    if (!voice) { const L = three[0], small = random() < .5; return { say: '', show: small ? L : L.toLowerCase(), ask: small ? 'Find the small letter that matches.' : 'Find the capital letter that matches.', choices: shuffle(three, random).map(x => small ? x.toLowerCase() : x), answer: small ? L.toLowerCase() : L, why: `${L} and ${L.toLowerCase()} are the same letter.` }; }
    const choices = shuffle(three.flatMap(x => [x, x.toLowerCase()]), random), answer = pick(choices, random), big = answer !== answer.toLowerCase();
    return { say: `${big ? 'Capital' : 'Small'} letter, ${answer.toUpperCase()}.`, show: '', ask: 'Which letter did you hear?', choices, answer, why: `That was ${big ? 'capital' : 'small'} ${answer}.` };
  }
  if (game === 'near') { const choices = shuffle(pick(NEAR, random), random), answer = pick(choices, random); return { say: answer + '.', show: '', ask: 'Which word did you hear?', choices, answer, why: `The word was \u201c${answer}\u201d.` }; }
  const letter = set === 'all' ? pick(Object.keys(VOWELS), random) : set, kind = random() < .5 ? 'short' : 'long', word = pick(vowelWords(letter, kind), random);
  return { say: word + '.', show: word, ask: `Is the ${letter} sound short or long?`, choices: ['short', 'long'], answer: kind, why: vowelReason(word, letter, kind) };
}
export function round(game, set, voice, size = 10, random = Math.random) {
  const out = [], used = new Set(); let tries = 0;
  while (out.length < size && tries++ < 300) { const q = question(game, set, voice, random), k = q.show + q.say + q.answer; if (used.has(k) && tries < 200) continue; used.add(k); out.push(q); }
  return out;
}
