# Shared code

Plain ES modules used by the apps in `p/`. There is no build step. Vue 3.5.13 comes from a CDN through `vue.js`.

| File | Use |
| --- | --- |
| `vue.js` | The only place that names Vue. Import it by path, so iPhones before iOS 16.4 work |
| `base.css` | Focus, dialogs, print and reduced-motion rules. Apps set the `--lb-*` colors. |
| `store.js` | `createStore`: saving, old-data import, export and import |
| `ui.js` | `ModalBox`, `ShareBox`, `DataBox`, `ToastBar`, `say` |
| `share.js` | Links that carry their own content, and `clean` for checking it |
| `share-image.js` | Pictures drawn on the device |
| `dates.js` | Calendar days in local time |
| `srs.js` | Spaced repetition and repeatable random numbers |
| `remind.js` | Calendar (`.ics`) files |
| `speech.js` | Built-in voices and speech recognition |
| `motion.js` | Animation that respects reduced motion |
| `files.js` | Saving a file |
| `sw-retire.js` | Removes the old offline copies of `math` and `memory` |
| `redirect.html` | Template for merged apps |

Run the logic tests with `node p/shared/tests/logic.test.mjs America/Chicago`, and repeat with other time zones.
