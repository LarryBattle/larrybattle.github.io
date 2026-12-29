# Four Corners: box breathing

A Vue 3 app with no build step. Run `python -m http.server 8000` in the repository root and open `localhost:8000/p/box-breathing/`.

## Where things are

| To change | Edit |
| --- | --- |
| Built-in paces and session lengths | `js/data/patterns.js` |
| Music that ships with the app | `js/data/tracks.js`, files in `music/` (Suno prompts are in `music/README.md`) |
| An experience: words, picture, on-screen text | `js/experiences/<id>.js`, layout in `css/huds.css` |
| Which experiences exist, and their order | `js/experiences/index.js` |
| What happens on start, side change, finish | `js/main.js` |
| Overview, session controls, panels | `js/views/` |
| The three steps newcomers see first | `js/views/steps.js`, its lengths in `js/data/patterns.js` |
| "How it works" | `js/views/intro.js`, and the guide in `index.html` |
| Breathing maths (tested) | `js/core/breath.js` |
| Session clock | `js/core/session.js` |
| Cues, built-in sound, music playback | `js/core/audio.js` |
| Uploaded music (IndexedDB) | `js/core/library.js` |
| Graphics levels, animation loop | `js/core/painter.js` |
| WebGL, bloom, tone mapping | `js/core/gl.js` |
| What is saved, and defaults | `js/state.js` |

## The six experiences

Each one asks for something different, not just a different picture.

| Name | You | What the interface does |
| --- | --- | --- |
| Tide | Watch | Word and count beside the moonlight |
| Orbit | Steer | Drag to turn, press to part the dust, scroll to zoom |
| Neon | Trace | Follow the light with a finger and see how close you stayed |
| Dawn | Travel | No numbers. A line shows the next breaths, and the sunrise shows how far along you are |
| Ember | Listen | Closed eyes. Cues always play, and a tap anywhere pauses |
| Circle | Keep it simple | One CSS circle, almost no work for the computer |

## Add, change or remove an experience

1. **Add:** copy `js/experiences/tide.js`, change `id`, `name`, the words and the GLSL, then import it in `js/experiences/index.js`. Every scene gets the values listed at the top of `js/core/gl.js`: `uLevel` (how full the lungs are) is the main one. For its text, add a block to `css/huds.css`.
2. **Change:** edit its file and refresh. Shader errors are printed in the browser console.
3. **Remove:** delete its line in `index.js`, its file, and its block in `huds.css`. Saved settings that point to it fall back to the first one.

People can add, change and delete their own paces, music and past sessions in the app.

## Ten UX decisions

These were settled before building, and all ten are in the app.

1. **Choose by seeing.** The overview shows them all, with the chosen one breathing at your pace. On High and Ultra they all move.
2. **One tap to start.** Newcomers get three steps with one tap each: look, length, start. After a first session the app opens on the overview instead, where your last experience, pace, length and sound are remembered.
3. **Settle in first.** Four seconds to breathe out, with one sentence on what to do.
4. **Controls get out of the way.** They fade while you breathe and return with a tap, a key or the mouse near the bottom.
5. **More than one signal.** Word, count, shape, sound and vibration, so nobody depends on colour or on looking.
6. **Switch without losing your place.** Change experience, or visit the overview, in the middle of a session.
7. **Adjust without stopping.** − and + change the breath length from the next round.
8. **Never end mid-breath.** Sessions finish on a whole round.
9. **Look after the session.** The screen stays on, and leaving the tab pauses.
10. **A gentle ending.** Music fades out, one optional question, and a shorter pace suggested if you felt uneasy.

## Graphics

Levels are in `QUALITY` in `js/core/painter.js`, from Simple circle to Ultra. Automatic never picks Ultra. It uses High for the strongest desktop cards, Medium for other graphics cards, Apple chips and phones, Low power for built-in graphics, and the circle if there is no graphics card. It goes one level lower on battery, and draws fewer pixels if the card is busy more than 40% of the time.

To stay cool, the app draws 30 or 60 frames a second at most, draws nothing new while paused or finished, keeps most previews still, and lets the overview rest after 30 seconds without input.

## Test

`node p/box-breathing/tests/breath.test.mjs`
