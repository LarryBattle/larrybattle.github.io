// The path from "what is a fraction" to adding. Order matters: new skills are introduced from the top.
export const TOPICS = [
  { id: 'parts', name: 'Parts of a whole', short: 'What the top and bottom numbers mean', skills: [['parts.name', 'Name the part that is filled'], ['parts.idea', 'Know what each number means']] },
  { id: 'build', name: 'Building fractions', short: 'Fill pieces to make an amount', skills: [['build.part', 'Build less than one whole'], ['build.more', 'Build more than one whole']] },
  { id: 'equal', name: 'Equal fractions', short: 'More pieces, same amount', skills: [['equal.cut', 'Cut a bar into smaller pieces'], ['equal.fill', 'Find the missing number']] },
  { id: 'compare', name: 'Which is more?', short: 'Compare two amounts', skills: [['compare.same', 'Compare when a number matches'], ['compare.any', 'Compare any two fractions']] },
  { id: 'mixed', name: 'Mixed numbers', short: 'Switch between 7/3 and 2 1/3', skills: [['mixed.to', 'Pack pieces into whole bars'], ['mixed.from', 'Cut whole bars into pieces']] },
  { id: 'add', name: 'Adding and taking away', short: 'Match the pieces, then count', skills: [['add.same', 'Add pieces of the same size'], ['add.diff', 'Add pieces of different sizes'], ['add.sub', 'Take away']] },
];
export const SKILLS = TOPICS.flatMap(t => t.skills.map(s => s[0]));
export const skillName = Object.fromEntries(TOPICS.flatMap(t => t.skills));
export const topicOf = skill => TOPICS.find(t => t.skills.some(s => s[0] === skill));
export const topicById = id => TOPICS.find(t => t.id === id);

/** new, shaky, getting or solid. Box 4 needs right answers on at least four separate days. */
export const skillState = c => !c?.seen ? 'new' : c.box >= 4 ? 'solid' : c.box === 0 || c.missed * 2 > c.seen ? 'shaky' : 'getting';
export function topicState(cards, topic) {
  const all = topic.skills.map(s => skillState(cards[s[0]]));
  return all.every(x => x === 'solid') ? 'solid' : all.every(x => x === 'new') ? 'new' : all.includes('shaky') ? 'shaky' : 'getting';
}
export const STATE = { new: 'Not started', shaky: 'Shaky', getting: 'Getting there', solid: 'Solid' };
/** Enough practice to open this topic's recipe: two right answers in every skill. */
export const learned = (cards, topic) => topic.skills.every(s => (cards[s[0]]?.right ?? 0) >= 2);
