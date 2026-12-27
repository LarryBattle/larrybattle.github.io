// The seven looks. Each one is a whole home screen plus colours, type and shapes for the rest of the app.
// To add one: copy a file in this folder, change it, import it here and add it to the list.
//
//   id, name, feel   feel is the one line the Style screen shows
//   sample           { bg, ink, accent, font } for its card on the Style screen
//   css              colours on .app.s-<id>, then its own classes
//   template, setup  the home screen. Spread useHome() from js/home.js into setup
// End a home with <home-more></home-more>: it holds the part switch and the other choices.
import poster from './poster.js';
import notebook from './notebook.js';
import calm from './calm.js';
import chat from './chat.js';
import dial from './dial.js';
import deck from './deck.js';
import arcade from './arcade.js';
export const STYLES = [poster, notebook, calm, chat, dial, deck, arcade];
