// The ten views, in the order Settings lists them.
// To add one: copy a file in this folder, change it, import it here and add it to the list. Nothing else.
//
// A view is one object:
//   id        short unique name, saved with the user's choice
//   icon      a name from js/icons.js
//   kids, adult   { name, trouble, how }  the words Settings and the top line show
//   css       its own styles (prefix class names so views can't clash)
//   template  Vue template. Everything exported by store.js, plus icon, kidFig, look, fmt, is available in it
//   setup     optional: extra values and functions for the template
//   always    optional: keep showing the view after the last step is done
import one from './one.js';
import clock from './clock.js';
import rooms from './rooms.js';
import check from './check.js';
import pick from './pick.js';
import coach from './coach.js';
import grow from './grow.js';
import team from './team.js';
import earn from './earn.js';
import three from './three.js';
export const VIEWS = [one, clock, rooms, check, pick, coach, grow, team, earn, three];
