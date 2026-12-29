// The experiences, in the order they appear. To add one, copy a file, change it and list it here.
// To remove one, delete its line. Nothing else refers to them by name.
//
//   id      used in saved data, so do not change it later
//   name    shown everywhere
//   verb    one word for what you do
//   line    one sentence for the overview
//   how     shown while settling in
//   track   id from data/tracks.js
//   color   shown until the picture is ready, and behind it
//   tap     'controls' (default) or 'pause': what a tap on the picture does
//   sound   true if it cannot be followed without cues
//   scene   { frag, points?, bloom?, exposure? } in GLSL. The values available are listed in core/gl.js
//   Hud     Vue component drawn over the scene. Props: session (see core/session.js), word
import tide from './tide.js';
import orbit from './orbit.js';
import neon from './neon.js';
import dawn from './dawn.js';
import ember from './ember.js';
export const EXPERIENCES = [tide, orbit, neon, dawn, ember];
