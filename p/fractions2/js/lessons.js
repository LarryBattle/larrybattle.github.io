// Six short lessons. Each step has one idea and something to move. {…} is drawn as a fraction.
// view: which small model to show (see js/parts/models.js). try: an order to answer.
const o = (type, n, d, more = {}) => ({ type, a: { n, d }, shape: 'bar', who: 0, ...more });
export const LESSONS = {
  parts: [
    { h: 'Fair shares first', say: ['Four friends share one chocolate bar. If the pieces are different sizes, someone gets less.', 'Fractions only work when every piece is the same size. Switch the cuts and compare.'], view: ['fair', { d: 4 }] },
    { h: 'The bottom number cuts', say: ['The bottom number says how many equal pieces make one whole.', 'Make it bigger. What happens to the size of each piece?'], view: ['explore', { n: 1, d: 3, fixN: true }], after: 'More cuts make smaller pieces, because the same bar is shared more ways. So {1/8} is smaller than {1/3}.' },
    { h: 'The top number counts', say: ['The top number says how many of those pieces you have.', 'Change it. The cuts stay where they are.'], view: ['explore', { n: 2, d: 5, fixD: true }], after: 'When the top and bottom are equal, like {5/5}, you have the whole bar.' },
    { h: 'Use both together', say: ['Read {3/4} as: cut into 4 equal pieces, take 3.', 'Make any fraction you like and read it the same way.'], view: ['explore', { n: 3, d: 4, shape: 'round' }] },
    { h: 'Your turn', say: ['Count the pieces in the whole bar for the bottom. Count the filled ones for the top.'], try: o('name', 5, 6) },
  ],
  build: [
    { h: 'From numbers to pieces', say: ['To build {2/3}, look at the bottom first: 3 equal pieces. Then the top: fill 2.', 'Fill two pieces.'], view: ['explore', { n: 0, d: 3, fixD: true }] },
    { h: 'It does not matter which pieces', say: ['All the pieces are the same size, so any 2 of them make {2/3}. Tap different ones and check the number under the bar.'], view: ['tap', { d: 3, on: [0, 2] }] },
    { h: 'Past one whole', say: ['Keep adding eighths. After {8/8} the first bar is full, so a second bar starts.', 'Go past 8 and watch both ways of writing it.'], view: ['explore', { n: 7, d: 8, fixD: true, max: 16 }], after: '{1 5/8} means 1 full bar and 5 eighths of another. That is 13 eighths, so {13/8} is the same amount.' },
    { h: 'Your turn', say: ['Start with the whole bars, then add the part.'], try: o('build', 7, 4) },
  ],
  equal: [
    { h: 'More cuts, same chocolate', say: ['Here is {1/2} of a bar. Cut every piece again. Does the amount of chocolate change?'], view: ['cutter', { n: 1, d: 2 }], after: 'Nobody added or ate any chocolate. {1/2}, {2/4} and {4/8} are different names for the same amount.' },
    { h: 'Why times works', say: ['Cut each third into 2. The filled pieces double, and so do the pieces in the whole bar.', 'That is why you multiply the top and the bottom by the same number.'], view: ['cutter', { n: 2, d: 3 }], after: '{2/3} = {4/6} because 2 × 2 = 4 and 3 × 2 = 6. Adding 2 to both would give {4/5}, which is a different amount.' },
    { h: 'Joining goes the other way', say: ['Small pieces can be joined in equal groups to make bigger ones. Join these eighths in twos.'], view: ['joiner', { n: 6, d: 8 }], after: 'Joining in twos divides both numbers by 2. {6/8} = {3/4}. The amount stays the same with bigger pieces.' },
    { h: 'Your turn', say: ['Look at the bottom numbers. What was 4 multiplied by? Do the same on top.'], try: o('fill', 3, 4, { b: { n: 6, d: 8 }, hide: 'top' }) },
  ],
  compare: [
    { h: 'Same bottom number', say: ['These pieces are the same size. So the one with more pieces is more.'], view: ['versus', { a: [3, 8], b: [5, 8] }] },
    { h: 'Same top number', say: ['Both have 2 pieces. Look at how big the pieces are.'], view: ['versus', { a: [2, 3], b: [2, 5] }], after: 'A bigger bottom number means more cuts and smaller pieces. So {2/3} is more than {2/5}, even though 5 is bigger than 3.' },
    { h: 'Use half as a marker', say: ['Half of 8 is 4, so {3/8} is a bit less than half. Half of 6 is 3, so {4/6} is a bit more than half.', 'One is under the line and one is over it. No other sums are needed.'], view: ['versus', { a: [3, 8], b: [4, 6], half: true }] },
    { h: 'When it is close, match the pieces', say: ['{2/3} and {3/4} are both over half. Cut thirds into 4 and fourths into 3, so that every piece is a twelfth.'], view: ['versus', { a: [2, 3], b: [3, 4], cut: true }], after: 'Now it is easy: {8/12} against {9/12}. {3/4} is more, by one twelfth.' },
    { h: 'Your turn', say: ['Is each one more or less than half?'], try: o('compare', 5, 8, { b: { n: 2, d: 6 } }) },
  ],
  mixed: [
    { h: 'Too many for one bar', say: ['Here are 7 loose thirds. A whole bar needs 3 of them. Pack them up.'], view: ['pack', { n: 7, d: 3 }], after: '{7/3} fills 2 bars and 1 third is left. We write that as {2 1/3}. Nothing was added or lost.' },
    { h: 'Packing is dividing', say: ['7 ÷ 3 = 2, with 1 left over. The 2 is the whole bars, the 1 goes on top, and the bottom stays 3 because the pieces are still thirds.', 'Try other numbers.'], view: ['explore', { n: 11, d: 4, max: 16, words: 'pack' }] },
    { h: 'Unpacking is multiplying', say: ['To go back, cut each whole bar into pieces. For {2 1/4}, each whole gives 4 fourths.'], view: ['pack', { n: 9, d: 4, packed: true }], after: '2 × 4 = 8 fourths from the whole bars, plus the 1 extra makes 9. So {2 1/4} = {9/4}.' },
    { h: 'One amount, many names', say: ['{7/3}, {2 1/3} and {14/6} are all the same amount. Cut the thirds in two to see it.'], view: ['cutter', { n: 7, d: 3, max: 2 }], after: 'In this bakery, every correct name counts.' },
    { h: 'Your turn', say: ['How many full bars can you pack from these fourths?'], try: o('convert', 11, 4, { to: 'mixed' }) },
  ],
  add: [
    { h: 'Same pieces: just count', say: ['2 eighths and 3 eighths. Put them together.'], view: ['joinup', { a: [2, 8], b: [3, 8], op: '+' }], after: 'Five pieces, and they are still eighths: {5/8}. The bottom number is the size of the piece, so it does not get added.' },
    { h: 'Different pieces: cut first', say: ['A half and a fourth are different sizes, so you cannot count them together yet. Cut the half in two.'], view: ['joinup', { a: [1, 2], b: [1, 4], op: '+' }], after: '{1/2} = {2/4}. Now 2 fourths and 1 fourth make {3/4}.' },
    { h: 'Sometimes both need cutting', say: ['Thirds do not fit into fourths. But both can be cut into twelfths. Cut thirds into 4 and fourths into 3.'], view: ['joinup', { a: [1, 3], b: [1, 4], op: '+' }], after: '{4/12} + {3/12} = {7/12}. A size that works for both is called a common denominator.' },
    { h: 'Taking away works the same way', say: ['Match the pieces first, then take some away.'], view: ['joinup', { a: [3, 4], b: [1, 3], op: '-' }], after: '{9/12} − {4/12} = {5/12}.' },
    { h: 'Your turn', say: ['Cut one of the bars until the pieces match.'], try: o('sum', 1, 2, { b: { n: 1, d: 6 }, op: '+' }) },
  ],
};
