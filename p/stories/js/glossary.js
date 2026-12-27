// Hand-written meanings for the harder words, in the sense the stories use.
// [word, other forms, how it sounds, kind, group, meaning, new sentence]
// Words in the same group mean nearly the same thing, so they are never offered against each other.
const ROWS = [
  ['adventure', '', 'ad-VEN-chur', 'thing', '', 'an exciting trip or experience, with surprises along the way', 'Getting lost in the corn maze turned into an adventure.'],
  ['alert', '', 'uh-LURT', 'thing', '', 'a message that tells you something important just happened', 'An alert on the radio said a storm was coming.'],
  ['annoying', '', 'uh-NOY-ing', 'like', 'mood', 'making you feel a little bit cross', 'The dripping tap was so annoying that Grandpa fixed it at midnight.'],
  ['blast', '', 'BLAST', 'do', '', 'to send something out with great force', 'The hoses blast water at the muddy trucks.'],
  ['blinked', '', 'BLINKT', 'did', 'shine', 'went off and on again quickly, like a light', 'The lamp blinked twice and then stayed on.'],
  ['bloomed', '', 'BLOOMD', 'did', 'spread', 'appeared and spread open, the way a flower does', 'Fireworks bloomed over the harbor.'],
  ['boldness', '', 'BOLD-nis', 'thing', '', 'being brave enough to try something', 'It took boldness to sing in front of the whole school.'],
  ['breeze', '', 'BREEZ', 'thing', '', 'a light, gentle wind', 'A breeze lifted the kite off the grass.'],
  ['cheerfully', '', 'CHEER-ful-ee', 'how', '', 'in a happy way', 'The baker cheerfully gave us an extra bun.'],
  ['citizens', 'citizen', 'SIT-uh-zunz', 'things', '', 'the people who belong to a place', 'The citizens voted to build a new library.'],
  ['cliff', '', 'KLIF', 'thing', '', 'a high, steep wall of rock', 'Seabirds built their nests on the cliff.'],
  ['cluster', 'clusters', 'KLUSS-tur', 'thing', '', 'a group of things close together', 'A cluster of grapes hung from the vine.'],
  ['cranked', '', 'KRANKT', 'did', '', 'turned a handle to make a machine work', 'Dad cranked the handle until ice cream began to form.'],
  ['crept', '', 'KREPT', 'did', 'move', 'moved slowly and quietly', 'The cat crept along the fence toward the bird.'],
  ['dim', '', 'DIM', 'like', '', 'not bright', 'We could hardly read in the dim light of the tent.'],
  ['discover', 'discovered', 'dis-KUV-er', 'do', '', 'to find or learn something for the first time', 'Divers hope to discover a sunken ship in the bay.'],
  ['drifted', 'drifting', 'DRIF-tid', 'did', 'float', 'moved along slowly, as if carried by air or water', 'The empty boat drifted across the pond.'],
  ['drip', '', 'DRIP', 'do', '', 'to fall in small drops', 'Wet coats drip onto the mat by the door.'],
  ['exist', '', 'ig-ZIST', 'do', '', 'to be real, or to be alive', 'Dinosaurs do not exist today, but their bones do.'],
  ['eyepiece', '', 'EYE-pees', 'thing', '', 'the part of a telescope that you look into', 'Wipe the eyepiece with a soft cloth before you look at the moon.'],
  ['frighten', '', 'FRY-tun', 'do', '', 'to make someone feel scared', 'Loud bangs frighten our puppy.'],
  ['frost', '', 'FRAWST', 'thing', '', 'a thin, white layer of ice', 'Frost covered the car windows this morning.'],
  ['galaxies', 'galaxy', 'GAL-uck-seez', 'things', '', 'huge groups of stars, gas and dust in space', 'Some galaxies are shaped like spinning wheels.'],
  ['gasped', '', 'GASPT', 'did', 'sound', 'took a quick breath in, out of surprise', 'The crowd gasped when the acrobat let go of the rope.'],
  ['glittered', '', 'GLIT-erd', 'did', 'shine', 'shone with lots of tiny flashes of light', 'Fresh snow glittered in the sun.'],
  ['gnarly', '', 'NAR-lee', 'like', '', 'rough, lumpy and twisted', 'We sat on a gnarly old branch.'],
  ['gnat', '', 'NAT', 'thing', '', 'a tiny fly', 'A gnat landed on my slice of melon.'],
  ['joyful', '', 'JOY-ful', 'like', 'happy', 'very happy', 'The team gave a joyful shout when the ball went in.'],
  ['kingdoms', '', 'KING-dumz', 'things', '', 'lands that each have their own ruler or rules', 'In the old tale, two kingdoms shared one bridge.'],
  ['knelt', '', 'NELT', 'did', '', 'got down on the knees', 'Maya knelt to tie her little brother’s shoe.'],
  ['measure', '', 'MEZH-er', 'thing', '', 'an amount of something', 'With a measure of patience, she got the knot undone.'],
  ['miserably', '', 'MIZ-er-uh-blee', 'how', '', 'in a very unhappy way', '“I dropped my cake,” he said miserably.'],
  ['misread', '', 'mis-RED', 'did', '', 'read or understood something the wrong way', 'I misread the clock and came an hour early.'],
  ['mist', '', 'MIST', 'thing', '', 'tiny drops of water floating in the air', 'Mist hid the top of the hill.'],
  ['numb', '', 'NUM', 'like', '', 'not able to feel anything', 'My fingers went numb while I made the snowman.'],
  ['observatory', '', 'ub-ZUR-vuh-tor-ee', 'thing', '', 'a building with telescopes for studying the sky', 'The observatory opens its roof on clear nights.'],
  ['position', '', 'puh-ZISH-un', 'thing', '', 'the situation someone is in', 'With two tickets and three friends, Leo was in a tricky position.'],
  ['pretend', 'pretended', 'pri-TEND', 'do', '', 'to act as if something is true when it is not', 'Let’s pretend this box is a rocket.'],
  ['ripple', '', 'RIP-ul', 'thing', '', 'a small wave on the top of water', 'The frog’s jump sent a ripple across the pond.'],
  ['sank', '', 'SANK', 'did', '', 'went down', 'The coin sank to the bottom of the fountain.'],
  ['scold', '', 'SKOLD', 'do', '', 'to speak angrily to someone who did something wrong', 'Please don’t scold him, because it was an accident.'],
  ['scrambled', '', 'SKRAM-buld', 'did', 'move', 'moved in a hurried, clumsy way', 'We scrambled up the sand dune on our hands and feet.'],
  ['scraping', '', 'SKRAY-ping', 'like', 'noise', 'made by one hard thing rubbing on another', 'The heavy gate made a scraping sound on the stones.'],
  ['sensation', '', 'sen-SAY-shun', 'thing', '', 'a feeling in your body', 'Fizzy water gives my tongue a tickly sensation.'],
  ['shifted', '', 'SHIF-tid', 'did', '', 'changed from one way of being to another', 'The light shifted from gold to pink as the sun set.'],
  ['shrank', '', 'SHRANK', 'did', '', 'got smaller', 'My wool sweater shrank in the wash.'],
  ['shriek', '', 'SHREEK', 'thing', '', 'a loud, high scream', 'A shriek came from the top of the roller coaster.'],
  ['shrill', '', 'SHRIL', 'like', 'noise', 'high, sharp and hard on the ears', 'The referee blew a shrill whistle.'],
  ['shrugged', '', 'SHRUGD', 'did', '', 'lifted the shoulders to say “I don’t know” or “it’s no big deal”', 'I asked who ate the pie, and Ben shrugged.'],
  ['skidded', '', 'SKID-id', 'did', 'move', 'slid along without control', 'The bike skidded on the wet leaves.'],
  ['slight', '', 'SLYT', 'like', '', 'very small', 'There is a slight crack in this cup, but it still works.'],
  ['sneak', '', 'SNEEK', 'do', '', 'to go somewhere quietly so nobody notices', 'The twins tried to sneak downstairs before breakfast.'],
  ['snorted', '', 'SNOR-tid', 'did', 'sound', 'made a short, loud noise through the nose', 'Grandma snorted at the silly joke.'],
  ['splendid', '', 'SPLEN-did', 'like', 'happy', 'wonderful, or very beautiful', 'The peacock opened its splendid tail.'],
  ['squinted', '', 'SKWIN-tid', 'did', '', 'looked with eyes nearly shut', 'She squinted at the tiny print on the map.'],
  ['stiff', '', 'STIF', 'like', '', 'hard to bend', 'The new boots were stiff for the first week.'],
  ['stillness', '', 'STIL-nis', 'thing', '', 'a time when nothing moves or makes a sound', 'After the snowfall, there was a stillness in the street.'],
  ['streaks', '', 'STREEKS', 'things', '', 'long, thin lines of color or light', 'The paintbrush left blue streaks on the wall.'],
  ['strict', '', 'STRIKT', 'like', '', 'that must be followed exactly', 'The pool has a strict rule about running.'],
  ['stubborn', '', 'STUB-ern', 'like', '', 'refusing to change or give up', 'The stubborn goat would not leave the path.'],
  ['stumbled', '', 'STUM-buld', 'did', 'move', 'tripped and almost fell', 'He stumbled over a toy in the hall.'],
  ['swept', '', 'SWEPT', 'did', 'spread', 'moved quickly over or through everything', 'A cold wind swept across the playground.'],
  ['swirled', 'swirling', 'SWURLD', 'did', 'float', 'moved around in circles', 'Leaves swirled around our feet.'],
  ['telescope', '', 'TEL-uh-skohp', 'thing', '', 'a tool that makes faraway things look closer', 'Through the telescope we saw the rings of Saturn.'],
  ['thrilled', '', 'THRILD', 'like', 'happy', 'very excited and happy', 'Nadia was thrilled to get a letter from her cousin.'],
  ['thud', '', 'THUD', 'thing', '', 'the dull sound of something heavy landing', 'The book hit the carpet with a thud.'],
  ['tightened', '', 'TY-tund', 'did', '', 'became tighter, like something being squeezed', 'His grip tightened on the rope as the boat rocked.'],
  ['tingled', '', 'TING-guld', 'did', '', 'had a light, prickly feeling', 'My cheeks tingled in the cold wind.'],
  ['treasure', '', 'TREZH-er', 'thing', '', 'something very special or worth a lot', 'The old photo album is our family’s treasure.'],
  ['unusual', '', 'un-YOO-zhoo-ul', 'like', '', 'not like the others, or not seen often', 'It is unusual to see snow here in May.'],
];
export const GLOSSARY = ROWS.map(([w, forms, say, kind, group, means, line]) => ({ w, forms: [w, ...forms.split(' ').filter(Boolean)], say, kind, group: group || w, means, line }));
const byForm = new Map(GLOSSARY.flatMap(g => g.forms.map(f => [f, g])));
const byWord = new Map(GLOSSARY.map(g => [g.w, g]));
export const lookup = t => byForm.get(t.toLowerCase().replace(/’/g, "'")) ?? null;
export const entry = w => byWord.get(w) ?? null;

/** Three meanings for one word: the right one and two that cannot also be right. */
export function choices(w, random) {
  const g = entry(w), alike = x => x.kind.replace('things', 'thing') === g.kind.replace('things', 'thing');
  const pool = GLOSSARY.filter(x => x.group !== g.group && alike(x)), extra = GLOSSARY.filter(x => x.group !== g.group && !alike(x)), out = [g];
  while (out.length < 3) { const from = pool.length ? pool : extra, x = from.splice(Math.floor(random() * from.length), 1)[0]; if (!out.some(o => o.group === x.group)) out.push(x); }
  for (let i = 2; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out.map(x => ({ w: x.w, means: x.means }));
}
