import template from './template.js';
// Cover, comic pages, score and menus (Vue 3), plus the main loop.
import { Stage } from './engine.js';
import { Monolith } from './monolith.js';
import { CONFIG, ISF } from './tune.js';


const LINKEDIN = 'https://linkedin.com/in/larry-battle';
const HOW = [
  [
    'Aim',
    matchMedia('(pointer: coarse)').matches
      ? 'Tap the block you want to hit.'
      : 'Point at a glowing block.',
  ],
  ['Swing', 'Click when the ring turns green. Hits on green do double damage.'],
  ['Leave red', 'Red balls show a cross. Don’t click.'],
  ['Power', 'When the bar is full, press Space, then hit a ball.'],
];

export function mount(boot) {
  const { createApp, reactive, ref, onMounted, nextTick } = Vue;
  const app = createApp({
    directives: {
      art: {
        mounted(el, { value }) {
          if (value) el.append(value);
        },
      },
    },
    setup() {
      const ui = reactive({
        screen: 'load',
        pops: [],
        hearts: null,
        meter: 0,
        combo: 0,
        big: null,
        comic: null,
        coach: null,
        end: null,
        boss: null,
        tip: '',
        powers: [],
        armed: false,
        points: 0,
      });
      const box = ref(),
        cv = ref(),
        next = ref(),
        muted = ref(false),
        paused = ref(false),
        trained = ref(false),
        debug = ref('');
      const touch = matchMedia('(pointer: coarse)').matches,
        tap = (s) =>
          touch
            ? s.replace(/Click/g, 'Tap').replace(/click/g, 'tap').replace('press Space', 'tap it')
            : s;
      let stage, game;

      // the comic page: as big as fits, or one panel at a time on a narrow screen
      const pageSize = () => {
        const w = box.value.clientWidth,
          h = box.value.clientHeight,
          guided = w < 760;
        if (guided) return { guided, w: w - 24, h: h - 100 };
        const H = Math.min(h - 104, (w - 64) / 1.5);
        return { guided, w: H * 1.5, h: H };
      };
      const size = ref({ w: 1, h: 1 });

      const load = () => {
        game?.dispose();
        stage.snd.stop();
        stage.reset();
        stage.at.p.set(0, 7, 18);
        game = new Monolith(stage, ui, { touch, pageSize: () => (size.value = pageSize()) });
        if (stage.shot) stage.cut(stage.shot, true);
        ui.screen = 'title';
        paused.value = false;
        try {
          trained.value = !!localStorage.getItem('monolith.trained');
        } catch {}
        if (window.__rb) window.__rb.game = game;
      };
      const go = (opts) => {
        stage.snd.wake();
        stage.cut(null);
        game.ready();
        ui.screen = 'play';
        box.value.focus({ preventScroll: true });
        scrollTo({ top: 0 });
        return game.start(opts);
      };
      const again = () => {
        stage.cut(null);
        game.again();
        ui.end = null;
        ui.screen = 'play';
        box.value.focus({ preventScroll: true });
      };
      const practice = () => {
        load();
        go({ practice: true, story: false });
      };
      const turn = (skip) => {
        game.turnPage?.(skip);
        nextTick(() =>
          ui.screen === 'comic'
            ? next.value?.focus({ preventScroll: true })
            : box.value.focus({ preventScroll: true }),
        );
      };
      const mute = () => {
        muted.value = !muted.value;
        stage.snd.mute(muted.value);
        if (!paused.value) box.value.focus({ preventScroll: true });
      };
      const pause = (v) => {
        if (ui.screen !== 'play') return;
        paused.value = v ?? !paused.value;
        const a = stage.snd.a;
        if (a) paused.value ? a.suspend() : a.resume();
        if (!paused.value) box.value.focus({ preventScroll: true });
      };

      const point = (e) => {
        const r = cv.value.getBoundingClientRect();
        game?.point(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
      };
      const down = (e) => {
        if (!game || paused.value || ui.screen !== 'play' || e.target.closest('button,a,.panel')) return;
        point(e);
        e.preventDefault();
        box.value.focus({ preventScroll: true });
        if (e.button === 2) game.special();
        else game.press();
      };
      const key = (e) => {
        if (!game || !box.value.contains(document.activeElement)) return;
        const k = e.key.toLowerCase(),
          onButton = e.target.closest?.('button,a');
        if (ui.screen === 'comic') {
          if (k === 'escape') return turn(true);
          if (
            (k === ' ' || k === 'enter' || k === 'arrowright') &&
            !(onButton && k !== 'arrowright') &&
            !e.repeat
          ) {
            e.preventDefault();
            turn();
          }
          return;
        }
        if (k === 'escape' || k === 'p') return !e.repeat && pause();
        if (k === 'm' && !e.repeat) return mute();
        if (paused.value || ui.screen !== 'play') return;
        const hop = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, 1], arrowdown: [0, -1] }[k];
        if (hop) {
          e.preventDefault();
          return game.nudge(...hop);
        }
        if (e.repeat || onButton) return;
        if (k === ' ') {
          e.preventDefault();
          game.special();
        }
        if (k === 'enter') game.press();
      };

      const step = (ms) => {
        const D = CONFIG.dev;
        if (paused.value || D.paused || ui.screen === 'comic') return;
        stage.juice = D.juice;
        const real = Math.min(0.05, ms / 1000) * D.timeScale,
          dt = stage.update(real);
        game.update(dt, real);
      };

      onMounted(async () => {
        const canvas = cv.value;
        canvas.addEventListener('webglcontextlost', () =>
          boot.fail(null, 'The browser lost its graphics connection. Try reloading the game.'),
        );
        canvas.addEventListener('webglcontextcreationerror', () =>
          boot.fail(null, 'The game needs WebGL 2. Try a browser with hardware acceleration enabled.'),
        );
        boot.onStop = () => {
          game?.dispose();
          stage?.snd.stop();
          stage?.snd.a?.suspend();
        };
        stage = new Stage(canvas);
        boot.status('Building downtown Dallas…');
        const fonts = [
          "400 80px 'Dela Gothic One'",
          "800 20px 'M PLUS Rounded 1c'",
          "700 20px 'Comic Neue'",
        ].map((f) => document.fonts.load(f, 'モノリスAa'));
        await Promise.race([
          Promise.all(fonts).catch(() => {}),
          new Promise((r) => setTimeout(r, 2500)),
        ]);
        if (boot.failed) return;
        boot.status('Preparing the battle…');
        const fit = boot.guard(() => {
          stage.size(cv.value.clientWidth, cv.value.clientHeight);
          if (ui.screen === 'title') game?.cover();
          if (ui.comic) game.resizePage();
        });
        fit();
        if (boot.failed) return;
        if (window.__test) window.__rb = { stage, ui, go, load, step, turn, again, pause };
        load();
        await nextTick();
        if (boot.failed) return;
        stage.render();
        if (stage.r.getContext().isContextLost()) throw new Error('WebGL context lost');
        boot.ready();
        new ResizeObserver(fit).observe(cv.value);
        ISF.onRestart(() => {
          load();
          go({ practice: false, story: false });
        });
        addEventListener('keydown', boot.guard(key));
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) pause(true);
        });
        let on = true,
          last = performance.now();
        new IntersectionObserver(
          ([e]) => {
            on = e.isIntersecting && e.intersectionRatio >= 0.15;
            last = performance.now();
            if (!on) pause(true);
          },
          { threshold: 0.15 },
        ).observe(box.value);
        if (window.__test) return;
        const loop = boot.guard((now) => {
          requestAnimationFrame(loop);
          if (!on) return;
          const ms = now - last;
          last = now;
          step(ms);
          if (ui.screen === 'comic') return;
          stage.render();
          if (!paused.value) stage.pace(ms);
          debug.value = CONFIG.dev.debug
            ? `round ${game.phase} · ${Math.round(1000 / ms)} fps · next throw ${(game.next || 0).toFixed(1)} s · quality ${stage.q}`
            : '';
        });
        requestAnimationFrame(loop);
      });
      return {
        ui,
        box,
        cv,
        next,
        size,
        muted,
        paused,
        trained,
        touch,
        tap,
        debug,
        LINKEDIN,
        HOW,
        meterLabel: Vue.computed(() =>
          ui.armed
            ? 'Charged. Hit the next ball!'
            : ui.meter >= 1
              ? touch
                ? 'Tap for Comet Barrage'
                : 'Press Space for Comet Barrage'
              : 'Good hits fill this',
        ),
        go,
        again,
        practice,
        turn,
        mute,
        pause,
        point,
        down,
        quit: () => load(),
        power: () => {
          if (!paused.value) game.special();
          box.value.focus({ preventScroll: true });
        },
        skipPractice: () => {
          game.skipPractice();
          box.value.focus({ preventScroll: true });
        },
      };
    },
    template,
  });
  app.config.errorHandler = (error) => boot.fail(error);
  app.mount('#game');
}

