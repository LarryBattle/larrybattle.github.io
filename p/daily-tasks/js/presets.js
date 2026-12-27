// Ready-made routines and activities for seven kinds of people. Plain text, so it is easy to edit.
//
//   ends      usual finish time for each part of the day
//   library   ten categories with five activities each. "Brush teeth 3" means 3 minutes
//   presets   for each part, "Name: step, step". Steps are looked up in the library, then in BASICS
//
// After editing, run: node tests/presets.test.js   It checks the counts and that every step exists.
import { guess } from './parse.js';

const BASICS = 'Get out of bed 2, Shower 10, Brush teeth 3, Get dressed 5, Take medication 1, Take medicine 2, Eat breakfast 15, Drink water 1, Make the bed 2, Skincare 3, Set the alarm 1, Phone on charger 1, Leave for school 1, Leave for class 1, Leave for work 1, Lights out 1, Get into bed 1';

export const PEOPLE = [
{ id: 'elementary', name: 'Elementary', who: 'Ages 5 to 10', icon: 'abc', aud: 'kids', ends: ['7:20', '18:00', '20:30'],
  library: `
Getting ready: Wake up 2, Brush teeth 3, Wash face 2, Brush hair 5, Get dressed 6
Eating: Eat breakfast 15, Eat a snack 10, Drink water 1, Help make lunch 10, Eat dinner 25
School work: Homework 30, Read a book 20, Spelling practice 10, Math practice 15, Show school papers 2
Packing: Pack school bag 5, Pack lunch box 5, Fill water bottle 2, Pick tomorrow’s clothes 4, Find shoes and coat 3
Helping: Make the bed 3, Tidy my room 10, Set the table 5, Put dishes away 4, Dirty clothes in the basket 1
Moving: Play outside 30, Ride a bike 20, Sports practice 45, Dance break 5, Stretch 5
Making: Draw or color 20, Build something 20, Practice music 20, Craft time 25, Write a story 15
Pets and plants: Feed the pet 5, Walk the dog 15, Fresh water for the pet 2, Water the plants 5, Clean the pet’s space 10
Family: Family game 20, Call a grandparent 10, Say three good things 3, Help someone 5, Hug time 2
Bedtime: Take a bath 20, Put on pajamas 3, Quiet play 15, Bedtime story 15, Get into bed 1`,
  presets: { morning: `
Just the basics: Wake up, Get dressed, Eat breakfast, Brush teeth, Leave for school
Full school morning: Wake up, Make the bed, Get dressed, Eat breakfast, Brush teeth, Wash face, Brush hair, Pack school bag, Find shoes and coat, Leave for school
Pet helper: Wake up, Feed the pet, Fresh water for the pet, Get dressed, Eat breakfast, Brush teeth, Leave for school
Slow weekend: Wake up, Eat breakfast, Brush teeth, Get dressed, Make the bed, Tidy my room`, day: `
After school: Show school papers, Eat a snack, Homework, Play outside
Active day: Eat a snack, Sports practice, Drink water, Homework
Creative day: Eat a snack, Homework, Draw or color, Practice music
Helper day: Eat a snack, Homework, Tidy my room, Set the table, Water the plants`, evening: `
Quick bedtime: Put on pajamas, Brush teeth, Get into bed
Bath night: Eat dinner, Put dishes away, Take a bath, Put on pajamas, Brush teeth, Bedtime story, Get into bed
School night: Eat dinner, Read a book, Pack school bag, Pick tomorrow’s clothes, Put on pajamas, Brush teeth, Get into bed
Calm down: Quiet play, Take a bath, Put on pajamas, Brush teeth, Say three good things, Bedtime story, Get into bed` } },

{ id: 'teen', name: 'Teen', who: 'Ages 11 to 17', icon: 'phone', aud: 'adult', ends: ['7:30', '18:00', '22:00'],
  library: `
Getting ready: Shower 10, Brush teeth 3, Skincare 3, Do hair 10, Get dressed 6
Food: Eat breakfast 10, Pack lunch 5, After-school snack 10, Drink water 1, Help with dinner 15
School: Homework 45, Study for a test 30, Read a chapter 20, Work on a project 40, Check assignments due 5
Getting organized: Pack school bag 5, Pack sports gear 5, Lay out clothes 4, Charge laptop 1, Plan tomorrow 5
Sport and body: Team practice 90, Workout 30, Go for a run 25, Stretch 10, Walk outside 15
Chores: Tidy my room 10, Take the bins out 5, Do my laundry 10, Wash dishes 10, Walk the dog 20
Friends: Reply to friends 10, Hang out 60, Call a friend 15, Plan the weekend 10, Family time 20
Skills: Practice music 30, Practice driving 30, Code something 30, Draw or design 30, Language practice 15
Work and money: Part-time shift 180, Check my balance 3, Put money aside 3, Job applications 30, Volunteer 60
Winding down: Screens off 1, Journal 10, Read for fun 20, Listen to music 15, Lights out 1`,
  presets: { morning: `
Out in 20: Get out of bed, Get dressed, Brush teeth, Pack school bag, Leave for school
Full school morning: Get out of bed, Shower, Skincare, Do hair, Get dressed, Eat breakfast, Brush teeth, Pack school bag, Leave for school
Athlete: Get out of bed, Stretch, Shower, Get dressed, Eat breakfast, Brush teeth, Pack sports gear, Leave for school
Weekend reset: Get out of bed, Eat breakfast, Shower, Tidy my room, Do my laundry`, day: `
Homework first: After-school snack, Check assignments due, Homework, Reply to friends
Practice day: After-school snack, Team practice, Drink water, Homework
Exam week: After-school snack, Study for a test, Walk outside, Read a chapter, Study for a test
Make something: After-school snack, Homework, Practice music, Code something`, evening: `
Quick shut-down: Pack school bag, Brush teeth, Screens off, Lights out
School night: Help with dinner, Homework, Pack school bag, Lay out clothes, Brush teeth, Screens off, Read for fun, Lights out
Self-care night: Shower, Skincare, Brush teeth, Journal, Listen to music, Lights out
Catch-up night: Check assignments due, Work on a project, Plan tomorrow, Charge laptop, Brush teeth, Lights out` } },

{ id: 'college', name: 'College student', who: 'Classes and studying', icon: 'book', aud: 'adult', ends: ['9:00', '18:00', '23:30'],
  library: `
Getting ready: Shower 10, Brush teeth 3, Skincare 3, Get dressed 5, Tidy the desk 3
Food: Eat breakfast 10, Cook a real meal 30, Meal prep 45, Coffee 5, Grocery run 40
Classes: Go to class 75, Review notes 20, Do the reading 45, Ask a question by email 10, Office hours 30
Studying: Study block 50, Flashcards 15, Problem set 60, Write a paper section 45, Study group 60
Planning: Check due dates 5, Plan tomorrow 5, Pack bag 5, Plan the week 15, Book a study room 5
Health: Workout 45, Walk outside 20, Stretch 10, Drink water 1, Take medication 1
Money and work: Work shift 240, Check spending 5, Job applications 30, Update resume 30, Pay a bill 5
Home: Do laundry 15, Wash dishes 10, Clean the room 15, Take out trash 5, Change the sheets 10
People: Call home 15, Reply to messages 10, Club meeting 60, Dinner with friends 60, Check on a roommate 5
Winding down: Screens off 1, Journal 10, Read for fun 20, Phone on charger 1, Lights out 1`,
  presets: { morning: `
Rolling to class: Get out of bed, Brush teeth, Get dressed, Coffee, Pack bag, Leave for class
Steady start: Get out of bed, Shower, Brush teeth, Get dressed, Eat breakfast, Check due dates, Pack bag, Leave for class
Study before class: Get out of bed, Coffee, Review notes, Flashcards, Shower, Get dressed, Leave for class
Gym first: Get out of bed, Drink water, Workout, Shower, Get dressed, Eat breakfast`, day: `
Class day: Go to class, Review notes, Walk outside, Do the reading
Deep study: Study block, Walk outside, Study block, Drink water, Problem set
Work and school: Go to class, Study block, Work shift
Life admin: Do laundry, Grocery run, Pay a bill, Job applications, Call home`, evening: `
Quick shut-down: Pack bag, Brush teeth, Phone on charger, Lights out
Study night: Cook a real meal, Study block, Stretch, Study block, Plan tomorrow, Brush teeth, Lights out
Social night: Dinner with friends, Brush teeth, Drink water, Phone on charger, Lights out
Reset night: Clean the room, Wash dishes, Shower, Plan the week, Read for fun, Lights out` } },

{ id: 'young', name: 'Young adult', who: 'First job, own place', icon: 'cup', aud: 'adult', ends: ['8:30', '18:00', '23:00'],
  library: `
Getting ready: Shower 10, Brush teeth 3, Skincare 5, Get dressed 5, Do hair 7
Food: Eat breakfast 10, Pack lunch 7, Cook dinner 35, Coffee 5, Meal prep 45
Work: Plan the workday 8, Hardest task first 60, Answer messages 15, Take a real lunch 30, Shut down work 5
Fitness: Workout 45, Go for a run 30, Yoga 20, Walk outside 20, Stretch 5
Home: Wash dishes 10, Do laundry 15, Ten-minute tidy 10, Take out trash 5, Clean the bathroom 15
Money: Check spending 5, Pay bills 10, Move money to savings 3, Review the budget 15, Cancel something unused 10
Growing: Read 20, Online course 30, Side project 45, Language practice 15, Update resume 30
People: Call family 15, Message a friend 5, Plan a hangout 10, Date night 120, Host dinner 90
Head space: Meditate 10, Journal 10, Time off screens 30, Get some daylight 10, Say no to one thing 2
Winding down: Lay out clothes 3, Pack bag 3, Phone on charger 1, Read in bed 15, Lights out 1`,
  presets: { morning: `
Out in 25: Get out of bed, Shower, Brush teeth, Get dressed, Pack bag, Leave for work
Balanced: Get out of bed, Drink water, Stretch, Shower, Skincare, Brush teeth, Get dressed, Eat breakfast, Leave for work
Early workout: Get out of bed, Drink water, Workout, Shower, Get dressed, Eat breakfast, Leave for work
Work from home: Get out of bed, Shower, Get dressed, Get some daylight, Coffee, Plan the workday`, day: `
Focused workday: Plan the workday, Hardest task first, Take a real lunch, Answer messages, Shut down work
Low-energy day: Hardest task first, Take a real lunch, Walk outside, Shut down work
Day off: Do laundry, Clean the bathroom, Walk outside, Call family
Get ahead: Side project, Online course, Review the budget, Plan a hangout`, evening: `
Quick shut-down: Lay out clothes, Brush teeth, Phone on charger, Lights out
Home night: Cook dinner, Wash dishes, Ten-minute tidy, Skincare, Brush teeth, Read in bed, Lights out
Gym night: Workout, Shower, Cook dinner, Pack bag, Brush teeth, Lights out
Build something: Cook dinner, Side project, Time off screens, Brush teeth, Lights out` } },

{ id: 'busy', name: 'Busy adult', who: 'Full calendar', icon: 'cal', aud: 'adult', ends: ['7:45', '18:00', '22:30'],
  library: `
Getting ready: Shower 8, Brush teeth 3, Hair or shave 7, Get dressed 5, Take medication 1
Food: Eat breakfast 10, Coffee 5, Pack lunch 5, Fast dinner 20, Batch cook 60
Focus: Pick the top three 5, Hardest task first 45, One deep hour 60, Clear the inbox 20, Shut down work 5
Meetings: Prep for meetings 10, Send follow-ups 10, Block tomorrow’s focus time 5, Cancel one meeting 3, Check the calendar 3
Health: Ten-minute workout 10, Walk outside 15, Stretch 5, Drink water 1, Book a checkup 5
Home: Dishes and counters 15, Start laundry 5, Put away laundry 8, Ten-minute tidy 10, Take the bins out 5
Money and admin: Pay bills 10, Open the mail 5, Expenses 10, Order groceries 10, Book the appointment 5
People: Call a parent 15, Message a friend 5, Dinner together 30, Time with my partner 30, Send a thank-you 5
Recharge: Read 15, Do nothing 10, Hobby 30, Get some daylight 10, Screens off 1
Tomorrow: Plan tomorrow 5, Lay out clothes 3, Pack the bag 4, Phone on charger 1, Lights out 1`,
  presets: { morning: `
Out in 20: Get out of bed, Shower, Brush teeth, Get dressed, Leave for work
Steady: Get out of bed, Take medication, Shower, Brush teeth, Get dressed, Eat breakfast, Check the calendar, Pack the bag, Leave for work
Hour of power: Get out of bed, Drink water, Ten-minute workout, Shower, Get dressed, Coffee, Pick the top three
Home office: Get out of bed, Shower, Get dressed, Walk outside, Coffee, Hardest task first`, day: `
Protect the focus: Pick the top three, One deep hour, Walk outside, Clear the inbox, Shut down work
Meeting day: Prep for meetings, Drink water, Send follow-ups, Get some daylight, Shut down work
Admin blitz: Pay bills, Open the mail, Expenses, Book the appointment, Order groceries
Bare minimum: Hardest task first, Drink water, Shut down work`, evening: `
Quick shut-down: Pack the bag, Brush teeth, Phone on charger, Lights out
House in order: Fast dinner, Dishes and counters, Start laundry, Ten-minute tidy, Lay out clothes, Brush teeth, Lights out
Actually rest: Dinner together, Time with my partner, Screens off, Read, Brush teeth, Lights out
Set up tomorrow: Fast dinner, Plan tomorrow, Lay out clothes, Pack the bag, Brush teeth, Lights out` } },

{ id: 'parent', name: 'Parent', who: 'Kids to get out the door', icon: 'baby', aud: 'adult', ends: ['7:45', '17:30', '22:15'],
  library: `
Me first: Shower 8, Brush teeth 3, Get dressed 5, Coffee while it’s hot 5, Take medication 1
Kids’ morning: Wake the kids 5, Kids dressed 10, Kids’ breakfast 15, Kids’ teeth and hair 8, Shoes and coats on 5
School: Pack school bags 5, Pack lunches 10, Check school messages 5, Sign the forms 3, School run 25
After school: School pickup 25, Kids’ snack 10, Homework help 30, Drive to activities 30, Outside play 30
Food: Plan dinner 5, Cook dinner 35, Family dinner 30, Order groceries 10, Batch cook 60
Home: Dishes and counters 15, Start laundry 5, Fold laundry 10, Ten-minute family tidy 10, Take the bins out 5
Bedtime: Kids’ bath 20, Kids in pajamas 5, Kids’ teeth 5, Story time 15, Kids’ lights out 5
Work: Pick the top three 5, Hardest task first 45, Clear the inbox 15, Pay bills 10, Shut down work 5
Us: One-on-one time 15, Time with my partner 30, Call a friend 15, Family game 30, Plan the weekend 10
Recharge: Sit down for ten minutes 10, Walk outside 15, Read 15, Stretch 5, Lights out 1`,
  presets: { morning: `
Survival mode: Get out of bed, Get dressed, Wake the kids, Kids dressed, Kids’ breakfast, Shoes and coats on, School run
Smooth school run: Get out of bed, Shower, Get dressed, Coffee while it’s hot, Wake the kids, Kids dressed, Kids’ breakfast, Kids’ teeth and hair, Pack lunches, Shoes and coats on, School run
Up before them: Get out of bed, Stretch, Shower, Get dressed, Coffee while it’s hot, Pack lunches, Wake the kids, Kids’ breakfast
Weekend: Get out of bed, Kids’ breakfast, Coffee while it’s hot, Ten-minute family tidy, Outside play`, day: `
Work and pickup: Pick the top three, Hardest task first, Shut down work, School pickup, Kids’ snack
At home: Start laundry, Walk outside, Plan dinner, Sit down for ten minutes, School pickup, Kids’ snack
Activity day: School pickup, Kids’ snack, Drive to activities, Homework help
Life admin: Check school messages, Sign the forms, Order groceries, Pay bills`, evening: `
Quick bedtime: Family dinner, Kids in pajamas, Kids’ teeth, Kids’ lights out, Dishes and counters
Full evening: Cook dinner, Family dinner, Kids’ bath, Kids in pajamas, Kids’ teeth, Story time, Kids’ lights out, Dishes and counters, Pack school bags, Lights out
After they’re down: Kids’ lights out, Dishes and counters, Time with my partner, Read, Brush teeth, Lights out
Get ahead: Kids’ lights out, Pack lunches, Pack school bags, Fold laundry, Brush teeth, Lights out` } },

{ id: 'older', name: 'Older adult', who: 'Retired or slowing down', icon: 'sun', aud: 'adult', ends: ['9:30', '17:30', '22:00'],
  library: `
Getting ready: Wash and dress 20, Brush teeth 3, Shower 15, Put glasses and hearing aids in 2, Make the bed 5
Health: Take medication 2, Check blood pressure 5, Foot check 3, Refill the pill box 10, Call the doctor’s office 10
Eating: Eat breakfast 20, Lunch 30, Drink a glass of water 1, Cook something simple 30, Eat dinner 30
Moving: Gentle stretches 10, Walk outside 20, Balance exercises 10, Chair exercises 15, Exercise class 45
People: Call family 15, Meet a friend 60, Write a card 15, Visit a neighbor 30, Community group 90
Mind: Crossword or puzzle 20, Read 30, Learn something new 30, Play cards 30, News just once 15
Home: Wash dishes 10, Light tidy 10, Water the plants 10, Do laundry 15, Clear the walkways 5
Errands: Groceries 45, Pick up prescriptions 20, Open the mail 5, Pay bills 10, Check the calendar 3
Enjoying: Gardening 30, Listen to music 20, Hobby 45, Feed the birds 5, Sit outside 15
Evening: Lock the doors 2, Lay out clothes 3, Phone on charger 1, Night light on 1, Lights out 1`,
  presets: { morning: `
Gentle start: Get out of bed, Drink a glass of water, Take medication, Eat breakfast, Wash and dress
Healthy start: Get out of bed, Take medication, Check blood pressure, Eat breakfast, Gentle stretches, Wash and dress, Walk outside
Out and about: Get out of bed, Take medication, Eat breakfast, Shower, Get dressed, Check the calendar
Slow morning: Get out of bed, Take medication, Eat breakfast, Crossword or puzzle, Feed the birds`, day: `
Active day: Walk outside, Lunch, Balance exercises, Gardening, Drink a glass of water
Social day: Call family, Lunch, Meet a friend, Write a card
Errand day: Groceries, Pick up prescriptions, Lunch, Open the mail, Pay bills
Quiet day: Lunch, Read, Light tidy, Water the plants, Listen to music`, evening: `
Quick close: Take medication, Lock the doors, Brush teeth, Lights out
Restful evening: Eat dinner, Wash dishes, Listen to music, Take medication, Brush teeth, Lights out
Safe and ready: Eat dinner, Clear the walkways, Lock the doors, Lay out clothes, Phone on charger, Night light on, Lights out
Connected evening: Eat dinner, Call family, Play cards, Take medication, Brush teeth, Lights out` } },
];

/* ---------- Turning the text above into steps ---------- */
const lines = text => text.trim().split('\n').map(l => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).split(',').map(s => s.trim())]; });
const FINAL = /^(leave for|lights out|get into bed)/i;
const step = text => { const m = text.match(/^(.*) (\d+)$/), g = guess(m[1]); return { name: m[1], min: +m[2], ...g, ...(g.icon === 'med' && { must: true }), ...(FINAL.test(m[1]) && { last: true }) }; };
export const person = id => PEOPLE.find(p => p.id === id) ?? PEOPLE[0];
export const libraryFor = id => lines(person(id).library).map(([name, list]) => ({ name, steps: list.map(step) }));
export function presetsFor(id, part) {
  const known = [...BASICS.split(', ').map(step), ...libraryFor(id).flatMap(c => c.steps)];
  return lines(person(id).presets[part]).map(([name, list]) => {
    const steps = list.map(n => { const s = known.findLast(k => k.name === n); if (!s) throw new Error(`No activity called "${n}" for ${id}, ${part}, ${name}`); return { ...s }; });
    // The same activity twice needs two names, because steps are told apart by name.
    steps.forEach((s, i) => { const n = steps.slice(0, i).filter(x => x.name === s.name).length; if (n) s.name += ' again'; });
    return { name, steps, min: steps.reduce((n, s) => n + s.min, 0) };
  });
}
