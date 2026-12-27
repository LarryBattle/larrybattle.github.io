// The built-in question bank, turned from the text tables in ../data into objects.
import kids from '../data/kids.js';
import family from '../data/family.js';
import adult from '../data/adult.js';
export const LEVELS = { kids: { name: 'Kids', note: 'about 6 to 10' }, family: { name: 'Family', note: 'mixed ages' }, adult: { name: 'Adults', note: 'harder facts' } };
export const TOPICS = { animals: 'Animals & nature', science: 'Science & space', places: 'Places', history: 'History', books: 'Books & words', numbers: 'Numbers', arts: 'Music & art', fun: 'Food & games' };
/** Every question: { id, level, topic, d: 1-3, q, o: [right, wrong, wrong, wrong], h: hint, w: why } */
export const BANK = Object.entries({ kids, family, adult }).flatMap(([level, topics]) => Object.entries(topics).flatMap(([topic, text]) =>
  text.trim().split('\n').map(line => { const [id, d, q, a, b, c, e, h, w] = line.split('|'); return { id, level, topic, d: +d, q, o: [a, b, c, e], h, w }; })));
export const byId = new Map(BANK.map(q => [q.id, q]));
/** Questions for a level. No topics chosen means all topics. */
export const pool = (level, topics = []) => BANK.filter(q => q.level === level && (!topics.length || topics.includes(q.topic)));
