// Ready lists, example sentences, memory tips and words that sound alike. No logic beyond unpacking.
const rows = text => text.trim().split('\n').map(line => { const [w, s] = line.split('|'); return s ? { w: w.trim(), s: s.trim() } : { w: w.trim() }; });
const bare = text => text.trim().split(/\s+/).map(w => ({ w }));

export const STARTER = 'accommodate definitely separate necessary rhythm weird calendar embarrass occurrence privilege'.split(' ');

const MISSPELLED = rows(`
accommodate|The hotel can accommodate fifty guests.
definitely|I will definitely bring my umbrella.
separate|Put the socks and shirts in separate piles.
necessary|Water is necessary for plants to grow.
rhythm|Clap along to the rhythm of the drum.
weird|The cave made a weird echoing sound.
calendar|Mark the party on the calendar.
embarrass|Please don't embarrass me by singing so loudly.
occurrence|Snow in April is a rare occurrence here.
privilege|Choosing the class game was a special privilege.
because|We stayed inside because it was raining.
friend|My best friend lives next door.
believe|I believe you are telling the truth.
receive|Did you receive my letter?
beautiful|The sunset was beautiful last night.
until|Wait here until the bell rings.
tomorrow|We are going to the zoo tomorrow.
surprise|The party was a big surprise.
February|Valentine's Day is in February.
Wednesday|We have art class every Wednesday.
library|I borrowed three books from the library.
different|My two socks are different colors.
disappear|Watch the magician make the coin disappear.
really|I really like your drawing.
government|The government makes the laws of a country.
environment|Picking up litter helps the environment.
neighbor|Our neighbor has a friendly dog.
island|The ship sailed to a small island.
argument|They had an argument, then made up.
`);
const GRADES = [rows(`
said|"Come in," said Grandma.
was|It was cold this morning.
they|I like my cousins because they are funny.
have|I have a red bike.
come|Will you come to my house?
like|I like apples and pears.
went|We went to the park.
with|Come and sit with me.
play|Let's play a game.
look|Look at that tall tree.
jump|The frog can jump very far.
from|This card is from my aunt.
`), rows(`
again|Please sing that song again.
could|I could see the moon.
every|I brush my teeth every day.
first|She was first in line.
friend|My best friend lives next door.
house|Our house has a blue door.
little|A little bird sat on the fence.
many|How many eggs are in the box?
people|Ten people were on the bus.
pretty|What a pretty flower!
school|I walk to school with my brother.
water|Drink some water after you run.
`), rows(`
answer|Raise your hand if you know the answer.
different|My two socks are different colors.
enough|We have enough chairs for everyone.
favorite|Green is my favorite color.
important|It is important to drink water.
laugh|That joke made me laugh.
second|He finished second in the race.
special|Today is a special day.
thought|I thought the movie was funny.
through|The train went through a tunnel.
tomorrow|We are going to the zoo tomorrow.
usually|I usually eat lunch at noon.
`), rows(`
although|Although it rained, we had fun.
believe|I believe you are telling the truth.
breakfast|I had oatmeal for breakfast.
country|Canada is a very large country.
decide|I can't decide which book to read.
February|Valentine's Day is in February.
measure|Use a ruler to measure the line.
minute|The egg needs one more minute.
neighbor|Our neighbor has a friendly dog.
straight|Draw a straight line with a ruler.
surprise|The party was a big surprise.
weight|The baker checked the weight of the flour.
`), rows(`
achieve|You can achieve your goal with practice.
ancient|We saw ancient coins at the museum.
average|The average of two and four is three.
business|My uncle runs a small business.
castle|The castle stands on a hill.
excellent|You did an excellent job.
foreign|She is learning a foreign language.
guarantee|I guarantee you will like this book.
knowledge|Reading adds to your knowledge.
muscle|Your heart is a muscle.
schedule|The bus schedule is on the wall.
vegetable|A carrot is a vegetable.
`), rows(`
committee|The committee planned the school fair.
conscience|My conscience told me to say sorry.
disappear|Watch the magician make the coin disappear.
environment|Picking up litter helps the environment.
explanation|His explanation helped me understand.
familiar|That song sounds familiar.
immediately|Please come home immediately.
independent|She is independent and likes to do things herself.
mysterious|We heard a mysterious knock at the door.
necessary|Water is necessary for plants to grow.
restaurant|We ate noodles at the restaurant.
temperature|The temperature dropped below freezing.
`)];
const NUMBERS = rows(`
eight|An octopus has eight arms.
twelve|There are twelve months in a year.
fifteen|A quarter of an hour is fifteen minutes.
forty|Ten times four is forty.
ninety|Nine times ten is ninety.
hundred|There are one hundred cents in a dollar.
thousand|Ten hundreds make a thousand.
eighth|August is the eighth month.
ninth|September is the ninth month.
twelfth|December is the twelfth month.
`);
const SHORTENED = rows(`
can't|I can't reach the top shelf.
don't|Please don't touch the wet paint.
won't|The door won't open.
isn't|The soup isn't hot yet.
couldn't|We couldn't find the key.
I'm|I'm seven years old.
it's|I think it's going to rain.
let's|Come on, let's go outside.
you're|I hope you're feeling better.
they're|My cousins say they're on the way.
`);

/** One sentence for every word that has a sound-alike. Each line is one group. */
const ALIKE = `
their|The twins rode their bikes to school.;there|Put the box over there.;they're|My cousins say they're on the way.
to|We walked to the park.;too|This soup is too hot.;two|A bicycle has two wheels.
your|Is this your coat?;you're|I hope you're feeling better.
its|The dog wagged its tail.;it's|I think it's going to rain.
here|Come and sit here.;hear|I can hear the birds singing.
where|Do you know where my shoes are?;wear|I will wear my blue hat.
which|I don't know which one to pick.;witch|The witch in the story had a black cat.
whether|I don't know whether to laugh or cry.;weather|The weather is sunny today.
who's|Tell me who's at the door.;whose|Do you know whose bag this is?
by|The shop is by the river.;buy|I want to buy a new book.;bye|She waved and said bye.
no|There is no milk left.;know|I know how to swim.
new|I got new shoes today.;knew|She knew all the answers.
right|Turn right at the corner.;write|Please write your name here.
one|I have one brother.;won|Our team won the game.
for|This gift is for you.;four|A dog has four legs.
be|I want to be a doctor.;bee|The bee landed on a flower.
see|I can see the stars.;sea|Fish swim in the sea.
meet|Let's meet at the library.;meat|Lions eat meat.
beat|Our team beat theirs by one point.;beet|A beet is a dark red vegetable.
feat|Climbing that mountain was a great feat.;feet|My feet are cold.
son|The king had one son.;sun|The sun is bright today.
so|I was tired, so I went to bed.;sew|Grandpa taught me to sew on a button.;sow|Farmers sow seeds in spring.
would|I would like some water.;wood|The table is made of wood.
hole|The rabbit dug a hole.;whole|I ate the whole apple.
piece|May I have a piece of cake?;peace|The two countries made peace.
plain|I like plain rice.;plane|The plane landed on time.
brake|Squeeze the brake to stop your bike.;break|Be careful not to break the glass.
mail|The mail comes in the morning.;male|A male deer is called a buck.
tail|The cat has a long tail.;tale|Grandma told us a tale about a dragon.
pair|I need a new pair of socks.;pear|This pear is sweet and juicy.
bear|The bear slept all winter.;bare|The tree was bare in winter.
flour|You need flour to make bread.;flower|A yellow flower grew by the gate.
hour|The movie starts in one hour.;our|This is our house.
night|Owls hunt at night.;knight|The knight rode a white horse.
sail|The boat has a tall white sail.;sale|The old bike is for sale.
rode|She rode her bike to school.;road|Look both ways before you cross the road.
sight|The mountains were a wonderful sight.;site|The builders cleared the site.
threw|He threw the ball to me.;through|The train went through a tunnel.
way|Which way is the beach?;weigh|How much does the puppy weigh?
week|There are seven days in a week.;weak|The baby bird was small and weak.
wait|Please wait in line.;weight|The baker checked the weight of the flour.
passed|The bus passed our house.;past|We walked past the bank.
principal|The principal greeted us at the school door.;principle|Being fair is a good principle to live by.
allowed|Dogs are not allowed in the shop.;aloud|The teacher read the story aloud.
blue|The sky is blue.;blew|The wind blew my hat off.
red|A ripe strawberry is red.;read|Yesterday I read a whole book.
eight|An octopus has eight arms.;ate|We ate lunch in the garden.
hair|I brush my hair every morning.;hare|A hare looks like a large rabbit.
deer|A deer ran into the forest.;dear|My letter began with the words "dear Grandma".
cent|One cent is one hundredth of a dollar.;sent|I sent a card to my aunt.;scent|The rose has a sweet scent.
I|My sister and I like to paint.;eye|The pirate had a patch over one eye.
not|This is not my coat.;knot|Tie a knot in the rope.
nose|My nose is cold.;knows|She knows how to skate.
made|We made a card for Dad.;maid|The maid swept the castle floor.
main|Wait for me at the main door.;mane|The lion has a thick mane.
cereal|I had cereal for breakfast.;serial|The bike has a serial number.
stationary|The bus was stationary at the red light.;stationery|Pens and paper are stationery.
steal|It is wrong to steal.;steel|The bridge is made of steel.
heal|The cut will heal soon.;heel|I have a blister on my heel.
role|She has the main role in the play.;roll|Watch the ball roll down the hill.
rain|The rain made big puddles.;reign|The queen had a long reign.;rein|The rider held one rein in each hand.
board|Write the date on the board.;bored|I was bored, so I read a book.
great|We had a great time.;grate|Please grate the cheese.
hi|She smiled and said hi.;high|The kite flew high in the sky.
some|May I have some juice?;sum|The sum of two and three is five.
stairs|Hold the rail on the stairs.;stares|The cat stares at the fish.
waist|Tie the apron around your waist.;waste|Turn off the tap so you don't waste water.
toe|I bumped my big toe.;tow|The truck will tow the car.
missed|We missed the bus.;mist|Thick mist covered the lake.
pale|Her dress was pale yellow.;pail|Fill the pail with sand.
creak|The old stairs creak.;creek|Frogs live in the creek.
tied|I tied my shoes.;tide|The tide washed away our sandcastle.
might|It might snow tonight.;mite|A mite is a tiny creature.
ring|She wore a gold ring.;wring|Please wring out the wet towel.
guessed|I guessed the right number.;guest|We have a guest for dinner.
patience|It takes patience to train a puppy.;patients|The doctor saw ten patients.
capital|Paris is the capital of France.;capitol|The state capitol has a gold dome.
bite|Take a small bite.;byte|A byte is made of eight bits.
soar|Eagles soar above the hills.;sore|My legs are sore after the race.
fair|Taking turns is fair.;fare|The bus fare is two dollars.
seen|Have you seen my keys?;scene|The last scene of the play was funny.
wrap|Help me wrap the present.;rap|I heard a rap on the window.
cell|A plant cell is too small to see.;sell|They sell bread at the market.
cellar|The potatoes are down in the cellar.;seller|The seller gave me my change.
groan|We heard a groan from the tired hikers.;grown|You have grown two inches.
key|Turn the key in the lock.;quay|The boat was tied up at the quay.
berry|The bird ate a red berry.;bury|Squirrels bury nuts.
pause|Pause the movie for a moment.;paws|The puppy has white paws.
rose|The rose has a sweet smell.;rows|The desks are in three rows.
heard|I heard a loud bang.;herd|A herd of cows blocked the road.
lead|The pipe was made of lead.;led|She led the way to the cave.
days|There are seven days in a week.;daze|He woke up in a daze.
tea|She drinks tea with milk.;tee|The golfer put the ball on the tee.
pour|Please pour the milk.;pore|A pore is a tiny hole in your skin.;poor|The poor kitten was wet and cold.
`.trim().split('\n').map(line => line.split(';').map(x => { const [w, s] = x.split('|'); return { w, s }; }));

const key = w => w.toLowerCase();
const SENTENCE = new Map(), GROUP = new Map();
for (const g of ALIKE) for (const x of g) { SENTENCE.set(key(x.w), x.s); GROUP.set(key(x.w), g.map(y => y.w).filter(w => w !== x.w)); }
const ALIKE_LIST = ALIKE.slice(0, 6).flat().map(x => ({ ...x }));

/** From the old maths app, with rare or unreal words such as "pite" and "bate" swapped for everyday ones. */
export const VOWELS = {
  a: { short: 'cat mat rat hat bat man', long: 'late rate mate hate cake day may say way lay' },
  e: { short: 'bet pet met let net pen men bed red hen', long: 'meet beat neat feet he me we she be see' },
  i: { short: 'hit sit bit kit pit it is his', long: 'like site bite kite time my why lie tie I' },
  o: { short: 'hot lot pot not dot got', long: 'note vote home hope go no so show old' },
  u: { short: 'cut hut but nut mud us up run sun', long: 'mute cute flute huge use cube mule rude tune' },
};
export const vowelWords = (letter, kind) => VOWELS[letter][kind].split(' ');

export const READY = [
  { id: 'misspelled', group: 'Often misspelled', name: 'Often misspelled words', about: 'With a memory tip for each word', words: MISSPELLED },
  { id: 'alike', group: 'Often misspelled', name: 'Words that sound the same', about: 'their, there, they\u2019re and more', words: ALIKE_LIST },
  { id: 'short', group: 'Often misspelled', name: 'Words with an apostrophe', about: 'can\u2019t, won\u2019t, you\u2019re', words: SHORTENED },
  { id: 'numbers', group: 'Often misspelled', name: 'Number words', about: 'forty, eighth, twelfth', words: NUMBERS },
  ...GRADES.map((words, i) => ({ id: 'g' + (i + 1), group: 'By grade', name: `Grade ${i + 1} words`, about: `${words[0].w}, ${words[4].w}, ${words[8].w}`, words })),
  ...'aeiou'.split('').flatMap(v => ['short', 'long'].map(k => ({ id: k + '-' + v, group: 'Vowel sounds', name: `${k === 'short' ? 'Short' : 'Long'} ${v}`, about: vowelWords(v, k).slice(0, 3).join(', '), words: bare(VOWELS[v][k]) }))),
];
for (const l of READY) for (const x of l.words) if (x.s && !SENTENCE.has(key(x.w))) SENTENCE.set(key(x.w), x.s);

export const sentenceFor = w => SENTENCE.get(key(w)) ?? '';
/** Other words that sound the same, or an empty list. */
export const soundsLike = w => GROUP.get(key(w)) ?? [];

const TIPS = {
  accommodate: 'It has room for two c\u2019s and two m\u2019s.',
  definitely: 'The word \u201cfinite\u201d is inside it: de-finite-ly.',
  separate: 'There is \u201ca rat\u201d in the middle: sep-a-rat-e.',
  necessary: 'One c, two s\u2019s. Think of a shirt: one collar, two sleeves.',
  rhythm: 'Rhythm Helps Your Two Hips Move.',
  weird: 'It starts with \u201cwe\u201d: we are weird.',
  calendar: 'It ends in -dar, like \u201cradar\u201d.',
  embarrass: 'Two r\u2019s and two s\u2019s: really red, smiling shyly.',
  occurrence: 'Two c\u2019s, two r\u2019s, then -ence.',
  privilege: 'It ends in -lege, like \u201ccollege\u201d. There is no d.',
  because: 'Big Elephants Can Always Understand Small Elephants.',
  friend: 'It ends with \u201cend\u201d: a friend to the end.',
  believe: 'There is a \u201clie\u201d in the middle: be-lie-ve.',
  receive: 'After the c, e comes before i.',
  beautiful: 'It begins with \u201cbe a\u201d: be-a-u-ti-ful.',
  until: 'Only one l at the end.',
  tomorrow: 'One m, two r\u2019s: to + morrow.',
  surprise: 'There is an r on each side of the p: sur-prise.',
  february: 'There is an r after the b: Feb-ru-ary.',
  wednesday: 'Say \u201cWed-nes-day\u201d in your head as you write.',
  library: 'It has two r\u2019s: lib-rar-y.',
  different: 'Two f\u2019s. Say all three parts: dif-fer-ent.',
  disappear: 'dis + appear: one s, two p\u2019s.',
  really: 'real + ly, so there are two l\u2019s.',
  government: 'govern + ment. Keep the n.',
  environment: 'There is \u201ciron\u201d in the middle: env-iron-ment.',
  neighbor: 'The middle is -eigh-, as in \u201ceight\u201d.',
  island: 'An island is land: is-land. The s is silent.',
  argument: 'The e in \u201cargue\u201d drops out: argu-ment.',
  said: 'Say the letters: s, a, i, d. The \u201cai\u201d sounds like a short e.',
  they: 'Write \u201cthe\u201d, then add y.',
  could: 'could, would and should all end in -ould.',
  people: 'There is a silent o after the first e: pe-o-ple.',
  enough: 'The end is -ough, but it sounds like \u201cuff\u201d.',
  laugh: 'The -gh sounds like f here.',
  answer: 'The w is silent: ans-wer.',
  thought: 'thought, bought and brought all end in -ought.',
  forty: 'Four has a u. Forty does not.',
  ninth: 'The e in \u201cnine\u201d drops out: nin-th.',
  eighth: 'Eight + h: there is only one t.',
  twelfth: 'Find the f: twel-f-th.',
  breakfast: 'You break your fast: break + fast.',
  straight: 'The end is -aight, with a silent gh.',
  business: 'There is a silent i after the s: bus-i-ness.',
  castle: 'The t is silent: cas-tle.',
  foreign: 'e comes before i, and the g is silent.',
  knowledge: 'know + ledge.',
  muscle: 'The c is silent: mus-cle.',
  committee: 'Three doubles: mm, tt and ee.',
  conscience: 'con + science.',
  immediately: 'Two m\u2019s, then keep the e before -ly.',
  restaurant: 'The middle is -au-: rest-au-rant.',
  temperature: 'There is an a near the end: temper-a-ture.',
  guarantee: 'It starts with gua-, as in \u201cguard\u201d.',
  schedule: 'It starts with sch-, as in \u201cschool\u201d.',
  their: 'It means \u201cbelonging to them\u201d.',
  there: '\u201chere\u201d is inside it, and both are about places.',
  "they're": 'Short for \u201cthey are\u201d.', "you're": 'Short for \u201cyou are\u201d.', "it's": 'Short for \u201cit is\u201d or \u201cit has\u201d.',
  its: 'No apostrophe: it means \u201cbelonging to it\u201d.',
  too: 'It means \u201calso\u201d or \u201cmore than enough\u201d. It has an extra o.',
  hear: 'You hear with your ear.',
};
export const tipFor = w => Object.hasOwn(TIPS, key(w)) ? TIPS[key(w)] : '';
