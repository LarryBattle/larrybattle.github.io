// The starter day for each audience. Change what a brand-new user sees here.
//
// A task: { id, part, name, min, room, icon, ...extras }
//   part   'morning' | 'day' | 'evening'
//   min    how long it takes, in minutes
//   at     optional fixed time, minutes after midnight (4:00 pm = 960)
//   days   optional weekdays, 0 = Sunday   on: optional single date 'YYYY-MM-DD'
//   must   never assumed done (medicine)   opt: fine to drop when late
//   last   always comes last in its part   after: id that has to happen first
//   short  label for small spaces  tiny: a smaller first step  check: the question asked in Final check
const t = (id, name, min, room, icon, extras = {}) => ({ id, name, min, room, icon, ...extras });
const day = (morning, daytime, evening) => [['morning', morning], ['day', daytime], ['evening', evening]]
  .flatMap(([part, list]) => list.map(x => ({ ...x, part })));

export const ROOMS = { bed: 'Bedroom', bath: 'Bathroom', kit: 'Kitchen', desk: 'Desk', door: 'Front door' };

export const starterPlans = () => ({
  kids: {
    reward: 'free play',
    goals: { morning: 'Out the door', day: 'After-school jobs done', evening: 'In bed' },
    times: { morning: { start: 390, end: 440 }, day: { start: 900, end: 1080 }, evening: { start: 1080, end: 1260 } },
    tasks: day([
      t('m-wake', 'Wake up', 2, 'bed', 'sun', { tiny: 'Put both feet on the floor.', check: 'Are both your eyes open?' }),
      t('m-med', 'Take medicine', 2, 'kit', 'med', { short: 'Medicine', must: true, tiny: 'Go find your grown-up and ask for it.', check: 'Did you take your medicine today?' }),
      t('m-teeth', 'Brush teeth', 3, 'bath', 'brush', { short: 'Teeth', tiny: 'Just put toothpaste on the brush.', check: 'Slide your tongue over your teeth. Are they smooth?' }),
      t('m-hair', 'Brush hair and put in bun/style', 6, 'bath', 'comb', { short: 'Hair', tiny: 'Brush one side first.', check: 'Pat your head. Is your hair brushed and styled?' }),
      t('m-face', 'Put on face wash and sunscreen', 4, 'bath', 'tube', { short: 'Face', tiny: 'Splash your face with water.', check: 'Did you wash your face and put on sunscreen?' }),
      t('m-dress', 'Get dressed', 6, 'bed', 'shirt', { tiny: 'Start with just your socks.', check: 'Look down. Are you wearing school clothes?' }),
      t('m-laun', 'Put dirty clothes in laundry basket', 1, 'bed', 'basket', { short: 'Dirty clothes', tiny: 'Pick up one thing.', check: 'Is your bedroom floor clear of clothes?' }),
      t('m-wipe', 'Wipe down bathroom', 3, 'bath', 'spray', { short: 'Wipe down', opt: true, tiny: 'Wipe just the sink.', check: 'Is the bathroom sink wiped and dry?' }),
      t('m-cal', 'Check calendar for today', 2, 'desk', 'cal', { short: 'Calendar', tiny: 'Find today’s square.', check: 'Can you say what’s special about today?' }),
      t('m-leave', 'Leave for school', 1, 'door', 'bag', { short: 'Leave', last: true, tiny: 'Shoes on, bag on.', check: 'Shoes on? Bag on your back? Ready to go?' }),
    ], [
      t('d-shoes', 'Put shoes and bag away', 2, 'door', 'shoe', { short: 'Shoes away', tiny: 'Take off one shoe.', check: 'Are your shoes and bag where they live?' }),
      t('d-snack', 'Snack and water', 10, 'kit', 'apple', { short: 'Snack', tiny: 'Fill your cup.', check: 'Did you eat a snack and drink some water?' }),
      t('d-papers', 'Give school papers to a grown-up', 2, 'kit', 'paper', { short: 'School papers', tiny: 'Look in your bag.', check: 'Is your school folder empty?' }),
      t('d-play', 'Play outside', 30, 'door', 'ball', { opt: true, tiny: 'Open the door.', check: 'Did you move your body today?' }),
    ], [
      t('e-eng', 'English book', 20, 'desk', 'book', { short: 'English', tiny: 'Open the book and read one line.', check: 'Can you tell someone what you read?' }),
      t('e-spell', 'Spelling practice', 20, 'desk', 'abc', { short: 'Spelling', tiny: 'Write just the first word.', check: 'Can you spell your hardest word out loud?' }),
      t('e-math', 'Math', 20, 'desk', 'math', { tiny: 'Do the easiest one first.', check: 'Is your math all done?' }),
      t('e-write', 'Writing practice', 10, 'desk', 'pencil', { short: 'Writing', tiny: 'Write one sentence.', check: 'Did you do your writing practice?' }),
      t('e-home', 'Check homework', 10, 'desk', 'paper', { short: 'Homework', tiny: 'Put it in front of you.', check: 'Did you look over your homework?' }),
      t('e-pick', 'Pick out tomorrow’s clothes', 4, 'bed', 'shirt', { short: 'Pick clothes', tiny: 'Choose a top.', check: 'Are tomorrow’s clothes ready to grab?' }),
      t('e-laun', 'Put dirty clothes in laundry', 2, 'bed', 'basket', { short: 'Dirty clothes', tiny: 'Pick up one thing.', check: 'Is the bedroom floor clear of clothes?' }),
      t('e-pack', 'Pack school bag (homework, library books, signed papers)', 6, 'desk', 'bag', { short: 'Pack bag', after: 'e-home', tiny: 'Open your bag and put homework in.', check: 'Homework, library books, signed papers. All in the bag?' }),
      t('e-tidy', 'Clean my desk/study area', 5, 'desk', 'lamp', { short: 'Tidy desk', after: 'e-home', tiny: 'Put the pencils away.', check: 'Can you see the top of your desk?' }),
      t('e-dish', 'Put dirty dishes away', 4, 'kit', 'plate', { short: 'Dishes', tiny: 'Carry one cup.', check: 'Are all your cups and plates in the kitchen?' }),
      t('e-vac', 'Vacuum my room (if messy)', 10, 'bed', 'vac', { short: 'Vacuum', opt: true, tiny: 'Do the bit by your bed.', check: 'Is your floor clean enough?' }),
      t('e-alarm', 'Check calendar and set alarms', 3, 'bed', 'alarm', { short: 'Set alarm', tiny: 'Look at tomorrow first.', check: 'Is your alarm set for tomorrow?' }),
      t('e-bath', 'Take a bath', 20, 'bath', 'bath', { short: 'Bath', tiny: 'Turn on the water.', check: 'Sniff test! Are you squeaky clean?' }),
      t('e-pj', 'Put on pajamas', 3, 'bed', 'pj', { short: 'Pajamas', after: 'e-bath', tiny: 'Find them first.', check: 'Are you in your comfy pajamas?' }),
      t('e-teeth', 'Brush teeth', 3, 'bath', 'brush', { short: 'Teeth', tiny: 'Just put toothpaste on the brush.', check: 'Slide your tongue over your teeth. Are they smooth?' }),
      t('e-nails', 'Clean nails and ears', 4, 'bath', 'hand', { short: 'Nails and ears', tiny: 'Start with one hand.', check: 'Look at your nails. All clean? Ears too?' }),
      t('e-face', 'Put on face wash and lotion', 3, 'bath', 'tube', { short: 'Face', tiny: 'Splash your face with water.', check: 'Is your face washed, with lotion on?' }),
      t('e-sleep', 'Get into bed and sleep well!', 1, 'bed', 'moon', { short: 'Bed', last: true, tiny: 'Climb in. That’s it.', check: 'Are you snuggled in bed?' }),
    ]),
  },
  adult: {
    reward: 'an hour that’s yours',
    goals: { morning: 'Out the door', day: 'The work that matters, done', evening: 'In bed' },
    times: { morning: { start: 390, end: 465 }, day: { start: 540, end: 1080 }, evening: { start: 1140, end: 1350 } },
    tasks: day([
      t('m-wake', 'Get out of bed', 2, 'bed', 'sun', { tiny: 'Feet on the floor. Phone stays where it is.' }),
      t('m-med', 'Take medication', 1, 'kit', 'med', { must: true, tiny: 'Get the bottle and a glass of water.' }),
      t('m-shower', 'Shower', 10, 'bath', 'bath', { tiny: 'Turn the water on and stand there.' }),
      t('m-teeth', 'Brush teeth', 3, 'bath', 'brush', { tiny: 'Toothpaste on the brush.' }),
      t('m-hair', 'Hair or shave', 7, 'bath', 'comb', { tiny: 'Get the comb or razor out.' }),
      t('m-dress', 'Get dressed', 5, 'bed', 'shirt', { after: 'm-shower', tiny: 'Underwear and socks first.' }),
      t('m-wipe', 'Wipe the bathroom counter', 2, 'bath', 'spray', { opt: true, tiny: 'Just around the tap.' }),
      t('m-food', 'Coffee and breakfast', 12, 'kit', 'cup', { tiny: 'Fill the kettle.' }),
      t('m-pack', 'Pack keys, laptop, lunch', 4, 'door', 'bag', { tiny: 'Put the bag by the door, open.' }),
      t('m-leave', 'Leave for work', 1, 'door', 'door', { last: true, tiny: 'Shoes on.' }),
    ], [
      t('d-first', 'Do the hardest thing first', 45, 'desk', 'pencil', { short: 'Hardest thing', tiny: 'Open the file. Write one bad sentence.' }),
      t('d-lunch', 'Lunch and water', 25, 'kit', 'water', { at: 720, tiny: 'Stand up.' }),
      t('d-walk', 'Walk', 15, 'door', 'shoe', { opt: true, tiny: 'Just to the corner.' }),
      t('d-reply', 'Reply to messages', 15, 'desk', 'phone', { tiny: 'Answer the shortest one.' }),
      t('d-shop', 'Groceries or errand', 30, 'door', 'cart', { opt: true, tiny: 'Write the list.' }),
    ], [
      t('e-dish', 'Dishes and counters', 15, 'kit', 'plate', { tiny: 'Clear one side of the sink.' }),
      t('e-bills', 'Bills and paperwork', 15, 'desk', 'paper', { tiny: 'Open the oldest one.' }),
      t('e-plan', 'Plan tomorrow', 8, 'desk', 'cal', { tiny: 'Write down one thing that has to happen.' }),
      t('e-laun', 'Put away laundry', 8, 'bed', 'basket', { opt: true, tiny: 'Just the socks.' }),
      t('e-pick', 'Lay out tomorrow’s clothes', 4, 'bed', 'shirt', { tiny: 'Choose the trousers.' }),
      t('e-pack', 'Pack the work bag', 4, 'door', 'bag', { tiny: 'Charger first.' }),
      t('e-teeth', 'Floss and brush', 4, 'bath', 'brush', { tiny: 'Floss one tooth.' }),
      t('e-face', 'Wash face', 3, 'bath', 'tube', { tiny: 'Warm water on.' }),
      t('e-alarm', 'Set alarm, phone on charger', 2, 'bed', 'alarm', { tiny: 'Plug it in out of reach.' }),
      t('e-sleep', 'Lights out', 1, 'bed', 'moon', { last: true, tiny: 'Lie down.' }),
    ]),
  },
});

// Words in a task's name choose its picture and room. First match wins.
export const GUESS = [
  [/medic|pill|vitamin|inhaler|prescription/i, 'med', 'kit'], [/blood pressure|checkup|foot check/i, 'heart', 'bed'], [/kids’ teeth|teeth|tooth|floss/i, 'brush', 'bath'],
  [/pajama|pyjama/i, 'pj', 'bed'], [/bath\b|shower/i, 'bath', 'bath'], [/hair|shave|comb/i, 'comb', 'bath'], [/sunscreen|lotion|face|skincare/i, 'tube', 'bath'],
  [/walk the dog|\bpet|\bdog|\bcat\b|fish|hamster|birds/i, 'paw', 'kit'], [/laundry|hamper|basket|sheets/i, 'basket', 'bed'], [/bill|spending|money|savings|budget|expenses|my balance|unused/i, 'coin', 'desk'],
  [/lunch|snack|fruit/i, 'apple', 'kit'], [/dress|cloth/i, 'shirt', 'bed'], [/nail|ears|hands|glasses/i, 'hand', 'bath'], [/vacuum/i, 'vac', 'bed'],
  [/tidy the desk|clean my desk|tidy desk/i, 'lamp', 'desk'], [/sweep|mop|tidy|bins|trash|walkways|clean the room/i, 'broom', 'kit'], [/wipe|clean the|scrub/i, 'spray', 'bath'],
  [/cook|meal prep|dinner|batch/i, 'pan', 'kit'], [/dish|table/i, 'plate', 'kit'], [/coffee|tea\b|breakfast/i, 'cup', 'kit'], [/plants|garden/i, 'leaf', 'door'], [/water|drink/i, 'water', 'kit'], [/\beat/i, 'apple', 'kit'],
  [/story time|bedtime story|kids’ lights/i, 'moon', 'bed'], [/wake the kids|kids/i, 'baby', 'bed'], [/school run|pickup|drive|driving/i, 'bus', 'door'], [/shoes|walk|\brun\b|exercise|stretch|yoga|workout|dance|balance/i, 'shoe', 'door'],
  [/piano|guitar|violin|music|sing|instrument/i, 'note', 'desk'], [/math|sums|problem set/i, 'math', 'desk'], [/spell|language|flashcard/i, 'abc', 'desk'],
  [/laptop|code|online|inbox|email|side project|deep hour|focus|study room/i, 'laptop', 'desk'], [/job app|resume|homework|paper|\bform|assignment|mail|notes/i, 'paper', 'desk'],
  [/read|book the|\bbook|study|class\b|office hours|learn|course|journal|crossword/i, 'book', 'desk'], [/write|writing|draw|craft|hardest|project|design|top three|card/i, 'pencil', 'desk'],
  [/soccer|football|ball|sport|team|practice|play|gym|bike|game|cards|hobby|build something/i, 'ball', 'door'], [/groc|shop|errand/i, 'cart', 'door'],
  [/message|reply|follow-up|thank-you|good things|question/i, 'chat', 'desk'], [/family|friend|partner|together|neighbor|group|club|hang ?out|roommate|date night|host|volunteer|one-on-one|help someone|visit|community/i, 'people', 'door'],
  [/call|phone|text|screens/i, 'phone', 'desk'], [/calendar|plan|appointment|dentist|doctor|meeting|due dates|weekend/i, 'cal', 'desk'], [/alarm/i, 'alarm', 'bed'], [/wake|get up|out of bed|daylight|outside/i, 'sun', 'bed'],
  [/news/i, 'paper', 'kit'], [/lock/i, 'lock', 'door'], [/sleep|bed\b|lights out|night light|nothing|sit down/i, 'moon', 'bed'], [/hug|meditate|say no/i, 'heart', 'bed'], [/pack|bag/i, 'bag', 'door'], [/shift|shut down work/i, 'laptop', 'desk'], [/desk/i, 'lamp', 'desk'], [/leave|go to|head out/i, 'door', 'door'],
];

// One-tap suggestions on the Plan screen, written the way a person would type them.
export const IDEAS = {
  kids: ['Feed the pet at 7 am for 5 min', 'Piano at 4 pm for 20 min', 'Set the table in the evening for 5 min', 'Soccer on Saturday at 10 am for 60 min', 'Water the plants on Sunday for 5 min', 'Draw something after school for 15 min'],
  adult: ['Gym on Mon Wed Fri at 6 pm for 45 min', 'Call Mom on Sunday at 3 pm for 20 min', 'Take the bins out on Thursday evening for 5 min', 'Drink water at 10 am for 1 min', 'Stretch in the morning for 5 min', 'Dentist tomorrow at 2 pm for 60 min'],
};

// Treats that stars can buy. One finished step = one star.
export const starterTreats = () => ({
  kids: [{ id: 't-1', name: 'Pick the movie', cost: 30 }, { id: 't-2', name: 'Stay up 15 minutes', cost: 60 }, { id: 't-3', name: 'A trip you choose', cost: 150 }],
  adult: [{ id: 't-1', name: 'Fancy coffee', cost: 40 }, { id: 't-2', name: 'Guilt-free lie-in', cost: 80 }, { id: 't-3', name: 'Buy the thing', cost: 200 }],
});

