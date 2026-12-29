// Built-in paces, in seconds. Add, change or delete a line: the app picks it up.
// `in` and `out` must be 2 or more. `hold` and `rest` (the hold after breathing out) may be 0.
export const PATTERNS = [
  { id: 'box-4', name: 'Classic box', in: 4, hold: 4, out: 4, rest: 4, note: 'The standard version, and the best place to start.' },
  { id: 'box-3', name: 'Short box', in: 3, hold: 3, out: 3, rest: 3, note: 'If 4 feels like a strain.' },
  { id: 'soft', name: 'No empty hold', in: 4, hold: 4, out: 4, rest: 0, note: 'If holding after you breathe out feels uneasy.' },
  { id: 'box-5', name: 'Long box', in: 5, hold: 5, out: 5, rest: 5, note: 'Once 4 feels easy.' },
  { id: 'box-6', name: 'Slow box', in: 6, hold: 6, out: 6, rest: 6, note: 'For regular practice.' },
];
// Session lengths in minutes. 0 means "until I stop".
export const LENGTHS = [1, 2, 3, 5, 10, 0];
// The lengths newcomers choose from. Every one must also be in LENGTHS.
export const FIRST_LENGTHS = [
  { minutes: 1, note: 'Just try it' },
  { minutes: 3, note: 'Good first pick', best: true },
  { minutes: 5, note: 'Time to unwind' },
];
export const LIMITS = { in: [2, 12], hold: [0, 12], out: [2, 12], rest: [0, 12] };
