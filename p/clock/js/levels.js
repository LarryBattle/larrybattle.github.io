// The six levels and the kinds of time in them.
export const LEVELS = [
  { n: 1, name: 'Hours', eg: '3:00', tip: 'The long hand is on 12. Read the number the short hand points at.' },
  { n: 2, name: 'Half hours', eg: '3:30', tip: 'The long hand is on 6, halfway round. The short hand is halfway to the next number.' },
  { n: 3, name: 'Quarters', eg: '3:15, 3:45', tip: 'The long hand on 3 is quarter past. On 9 it is quarter to the next hour.' },
  { n: 4, name: 'Five minutes', eg: '3:20, 3:40', tip: 'Start at 12 and count by fives until you get to the long hand.' },
  { n: 5, name: 'Single minutes', eg: '3:07, 3:52', tip: 'Count by fives to the last number the long hand passed, then add the small marks.' },
  { n: 6, name: 'How long?', eg: '11:40 to 1:05', tip: 'Jump to the next whole hour first. Then add hours, then the minutes left over.' },
];
/** m: the minutes that belong to this kind. grain: how finely hands snap when setting it. */
const five = [5, 10, 20, 25], single = Array.from({ length: 29 }, (_, i) => i + 1).filter(m => m % 5);
export const KINDS = {
  oclock: { level: 1, name: 'o’clock', m: [0], grain: 5 },
  half: { level: 2, name: 'half past', m: [30], grain: 5 },
  qpast: { level: 3, name: 'quarter past', m: [15], grain: 5 },
  qto: { level: 3, name: 'quarter to', m: [45], grain: 5 },
  fivepast: { level: 4, name: 'five to twenty-five past', m: five, grain: 5 },
  fiveto: { level: 4, name: 'twenty-five to five to', m: five.map(m => 60 - m), grain: 5 },
  minpast: { level: 5, name: 'single minutes past', m: single, grain: 1 },
  minto: { level: 5, name: 'single minutes to', m: single.map(m => 60 - m), grain: 1 },
  arrive: { level: 6, name: 'when it arrives' }, left: { level: 6, name: 'when it left' }, gap: { level: 6, name: 'how long it takes' },
};
export const ASKS = ['read', 'words', 'set'];
export const DATE_TOPICS = [
  { id: 'cal', name: 'Calendar', ids: ['cal.pick', 'cal.dow', 'cal.next', 'cal.days', 'cal.part'] },
  { id: 'ampm', name: 'am and pm', ids: ['ampm.part', 'ampm.later', 'ampm.digits'] },
];
export const DATE_IDS = DATE_TOPICS.flatMap(x => x.ids);
export const kindOf = id => id.split('.')[0];
/** Question ids for one level, optionally only some ways of asking. */
export const idsAt = (level, asks = ASKS) => Object.entries(KINDS).filter(([, k]) => k.level === level).flatMap(([k, v]) => v.m ? asks.map(a => `${k}.${a}`) : [`${k}.sum`]);
export const TIME_IDS = LEVELS.flatMap(l => idsAt(l.n));
export const ALL_IDS = [...TIME_IDS, ...DATE_IDS];
export const TOWNS = ['Fernhill', 'Pebble Bay', 'Kettle Bridge', 'Owl Hollow', 'Thistledown', 'Larkwater', 'Copper Cross', 'Mossy End', 'Windle Point', 'Button Green'];
