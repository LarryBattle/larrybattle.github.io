// Music that ships with the app. Put an MP3 at `file` and it starts working: nothing else to change.
// Until then the app plays its built-in sound instead. The Suno prompts are in music/README.md.
//   key   optional, the root note of the song, so the chimes fit it: C Db D Eb E F Gb G Ab A Bb B
//   gain  optional, below 1 for a song that is louder than the others
// An experience names its own track with `track: '<id>'`.
export const TRACKS = [
  { id: 'tide', name: 'Moonlit Tide', file: 'music/tide.mp3', key: 'Eb', gain: 0.6 },
  { id: 'orbit', name: 'Slow Orbit', file: 'music/orbit.mp3', key: 'Ab', gain: 0.67 },
  { id: 'neon', name: 'After the Rain', file: 'music/neon.mp3', key: 'Ab', gain: 0.65 },
  { id: 'dawn', name: 'Above the Clouds', file: 'music/dawn.mp3', key: 'C', gain: 0.87 },
  { id: 'ember', name: 'Low Embers', file: 'music/ember.mp3', key: 'D', gain: 1 },
];
