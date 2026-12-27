// The live apps in p/ and the places inside each one, written as the part of the address after #.
// Add a line here for a new app. projects.spec.js fails while one is missing.
export const APPS = {
  cash: ['today', 'practice', 'shop', 'table', 'coins', 'settings'],
  clock: ['today', 'practice', 'clock', 'day', 'dates', 'print', 'grownups'],
  'daily-tasks': ['', 'today', 'plan', 'done', 'focus', 'styles',
    ...['one', 'clock', 'rooms', 'check', 'pick', 'coach', 'grow', 'team', 'earn', 'three'].flatMap(v => [`kids-${v}`, `adult-${v}`]),
    ...['poster', 'notebook', 'calm', 'chat', 'dial', 'deck', 'arcade'].map(s => `style-${s}`)],
  fractions2: ['today', 'learn', 'learn/parts', 'learn/compare', 'learn/add', 'practice/parts', 'board', 'recipes', 'progress', 'make'],
  game_show: ['home', 'host', 'packs', 'results'],
  learn_chinese: ['today', 'level-1', 'level-2', 'contrasts', 'tones', 'settings', 'lesson-1', 'lesson-11'],
  math: ['today', 'skills', 'tables', 'division', 'lab', 'shapes', 'checkup', 'make', 'parent'],
  meals: ['today', 'week', 'shop', 'recipes', 'settings'],
  memory: ['today', 'boards', 'digits', 'progress', 'settings'],
  resume_builder: ['write', 'look', 'check', 'jobs', 'wins', 'files'],
  schedule: ['month', 'today', 'tasks', 'free', 'markdown', 'settings'],
  speak: ['today', 'phrases', 'phrases/es', 'phrases/ja', 'say/es-greet', 'tricky', 'edit', 'settings'],
  spell: ['today', 'lists', 'new', 'sounds', 'book', 'options'],
  stories: ['home', 'words', 'paste', 'read/manystars', 'read/matterville'],
  verbs: ['practice', 'lookup', 'families', 'sets', 'sheet', 'verb-get'],
  weights: ['today', 'history', 'progress', 'program', 'settings', 'plates'],
};
/** Retired apps and the app each one sends people to. */
export const MOVED = {
  '2nd_math/': 'math',
  'borrowing/': 'math',
  'div/': 'math',
  'fractions2/index2.html': 'fractions2',
  'fractions2/index3.html': 'fractions2',
  'iq_digits/': 'memory',
  'learn_chinese_2/': 'learn_chinese',
  'monthly-todo/': 'schedule',
  'multiply/': 'math',
  'perimeter/': 'math',
  'pre_5th_grade_math/': 'math',
  'speak2/': 'speak',
  'verbs2/': 'verbs',
  'verbs3/': 'verbs',
};
