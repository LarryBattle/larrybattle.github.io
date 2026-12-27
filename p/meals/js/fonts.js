// The web fonts come last, so a slow font server never holds up the planner. System fonts show until then.
addEventListener('load', () => document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Bowlby+One&family=Figtree:wght@400..800&display=swap' })));
