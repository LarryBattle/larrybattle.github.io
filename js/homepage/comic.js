// The comic. Every panel is a photo of the live 3D scene, so the pages show the game you are really playing.
import { V, clamp } from './engine.js';

// ---------- cameras ----------
// a portrait of one character. side: which way they sit in the frame
const portrait = (f, { dist = 1.9, side = 0.35, up = 0, fov = 34, turn = 0 } = {}) => {
  const a = f.face + turn,
    d = V(Math.sin(a), 0, Math.cos(a)),
    head = f.pos.clone().setY(1.52);
  return {
    p: head
      .clone()
      .addScaledVector(d, dist)
      .setY(1.52 + up),
    l: head
      .clone()
      .add(V(d.z, 0, -d.x).multiplyScalar(side))
      .setY(1.4),
    fov,
  };
};

// ---------- the script ----------
// tail: which edge the balloon points from, and how far along it (in %)
export const PAGES = {
  opening: {
    rows: [
      [0.54, [1]],
      [0.46, [0.36, 0.32, 0.32]],
    ],
    panels: [
      {
        set: (g) => {
          g.boss.standAt(-66, true);
          g.boss.roar = 0;
        },
        cam: () => ({ p: V(4.4, 2.5, 13.5), l: V(-1.2, 5.2, -30), fov: 46, roll: 0.05 }),
        caps: [
          { t: 'Downtown Dallas. 6:42 p.m.', x: 2, y: 5 },
          {
            t: 'Fourteen small services used to run this city, and nobody noticed.',
            x: 2,
            y: 80,
            w: 40,
          },
        ],
        sfx: [{ t: 'THOOM', x: 57, y: 58, r: -9, s: 1.25 }],
      },
      {
        set: (g) => {
          g.boss.standAt(-29, true);
          g.boss.roar = 9;
        },
        cam: (g) => {
          const h = g.boss.where(g.boss.head);
          return {
            p: h.clone().add(V(7, -5, 19)),
            l: h.clone().add(V(0, -2.2, 0)),
            fov: 46,
            roll: -0.08,
          };
        },
        caps: [{ t: 'Then somebody merged them all into one.', x: 4, y: 84, w: 78 }],
      },
      {
        set: (g) => {
          g.larry.face = 0.5;
          g.larry.pose = 'talk';
          g.larry.mood('happy', 9);
        },
        cam: (g) => portrait(g.larry, { side: -0.1, dist: 2.1, up: -0.1 }),
        says: [{ t: 'Good news. It only throws things.', x: 6, y: 5, w: 74, tail: ['b', 55] }],
      },
      {
        set: (g) => {
          g.me.face = -0.4;
          g.me.pose = 'talk';
          g.me.mood('fierce', 9);
        },
        cam: (g) => portrait(g.me, { side: 0.1, dist: 2.1, up: -0.1 }),
        says: [
          { t: 'I have a paddle.', x: 8, y: 5, w: 60, tail: ['b', 60] },
          { t: 'Perfect. Quick practice first.', x: 26, y: 78, w: 70, tail: ['l', 50] },
        ],
      },
    ],
  },
  arrival: {
    rows: [[1, [0.56, 0.44]]],
    split: [1, [0.5, 0.5]],
    panels: [
      {
        set: (g) => {
          g.boss.standAt(-29, true);
          g.boss.roar = 9;
          g.boss.toss(1);
          g.me.face = Math.PI;
          g.me.pose = 'ready';
        },
        cam: () => ({ p: V(-2.6, 0.7, 10.4), l: V(1.6, 6.6, -20), fov: 58, roll: 0.07 }),
        caps: [{ t: 'Practice is over.', x: 4, y: 4 }],
        sfx: [{ t: 'KRAAAK', x: 5, y: 66, r: -8, s: 1.3 }],
      },
      {
        set: (g) => {
          g.larry.face = 0.3;
          g.larry.pose = 'charge';
          g.larry.mood('fierce', 9);
        },
        cam: (g) => portrait(g.larry, { side: 0.12, dist: 2.2 }),
        says: [
          {
            t: 'Those glowing blocks are the services. It’s lugging around twice what it needs.',
            x: 4,
            y: 5,
            w: 88,
            tail: ['b', 45],
          },
        ],
      },
      {
        set: (g) => {
          g.me.face = -0.3;
          g.me.pose = 'talk';
          g.me.mood('fierce', 9);
        },
        cam: (g) => portrait(g.me, { side: 0, dist: 1.6 }),
        says: [{ t: 'So I knock off seven.', x: 34, y: 6, w: 60, tail: ['b', 30] }],
      },
    ],
  },
  seven: {
    rows: [
      [0.56, [1]],
      [0.44, [0.5, 0.5]],
    ],
    panels: [
      {
        set: (g) => {
          g.boss.roar = 9;
          g.boss.hurt = 0.5;
          g.boss.toss(0);
          g.boss.toss(1);
        },
        cam: () => ({ p: V(-6, 1.2, 4), l: V(1.5, 8, -28), fov: 50, roll: -0.09 }),
        caps: [{ t: 'Seven down. Seven left.', x: 2, y: 5 }],
        sfx: [{ t: 'GRAAAH', x: 56, y: 62, r: -7, s: 1.15 }],
      },
      {
        set: (g) => {
          g.larry.face = 0.5;
          g.larry.pose = 'talk';
          g.larry.mood('happy', 9);
        },
        cam: (g) => portrait(g.larry, { side: -0.15 }),
        says: [
          { t: 'Seven’s a healthy number. We could stop here.', x: 5, y: 6, w: 66, tail: ['b', 65] },
        ],
      },
      {
        set: (g) => {
          g.me.face = -0.5;
          g.me.pose = 'charge';
          g.me.mood('fierce', 9);
        },
        cam: (g) => portrait(g.me, { side: 0.15 }),
        says: [{ t: 'Does that look healthy to you?', x: 32, y: 6, w: 62, tail: ['b', 40] }],
      },
    ],
  },
  core: {
    rows: [[1, [0.6, 0.4]]],
    split: [1, [0.5, 0.5]],
    panels: [
      {
        set: (g) => {
          g.boss.lid.visible = false;
          g.boss.core.visible = true;
          g.boss.hurt = 0;
          g.boss.roar = 0;
        },
        cam: (g) => {
          const c = g.boss.where(g.boss.core);
          return { p: c.clone().add(V(4, -4, 15)), l: c.clone().add(V(0, 1.4, 0)), fov: 50, roll: 0.06 };
        },
        caps: [
          { t: 'Under the armor: one outside service that hardly ever answers.', x: 4, y: 4, w: 62 },
        ],
        sfx: [{ t: 'ZZZT', x: 46, y: 74, r: 6, s: 1.1 }],
      },
      {
        set: (g) => {
          g.larry.face = 0.35;
          g.larry.pose = 'talk';
          g.larry.mood('fierce', 9);
        },
        cam: (g) => portrait(g.larry, { side: 0.1, dist: 2 }),
        says: [
          {
            t: 'That’s why it’s so slow. Everything stands around waiting on that thing.',
            x: 4,
            y: 5,
            w: 88,
            tail: ['b', 45],
          },
        ],
      },
      {
        set: (g) => {
          g.me.face = -0.4;
          g.me.pose = 'charge';
          g.me.mood('fierce', 9);
        },
        cam: (g) => portrait(g.me, { side: 0, dist: 1.7 }),
        says: [{ t: 'Then we stop waiting.', x: 32, y: 6, w: 62, tail: ['b', 30] }],
      },
    ],
  },
  ending: {
    rows: [
      [0.52, [0.58, 0.42]],
      [0.48, [0.5, 0.5]],
    ],
    panels: [
      {
        set: (g) => {
          g.boss.down = true;
          g.boss.rise = 0.5;
          g.boss.g.rotation.z = 0.3;
          const s = g.stage;
          for (let i = 0; i < 5; i++)
            s.sparks.emit(V((i - 2) * 4, 7 + (i % 2) * 5, -23), 320, {
              color: ['#ffd23c', '#ff5a1f', '#fff'][i % 3],
              speed: 16,
              size: 300,
              life: 2.4,
            });
        },
        step: 0.3,
        cam: () => ({ p: V(4, 1.6, 9), l: V(0, 5.5, -24), fov: 52, roll: -0.06 }),
        sfx: [{ t: 'THUD', x: 34, y: 8, r: 5, s: 1.2 }],
        caps: [{ t: 'And that was that.', x: 4, y: 82 }],
      },
      {
        set: (g) => {
          g.me.pos.set(-0.75, 0, 5.6);
          g.larry.pos.set(0.55, 0, 5.6);
          g.me.face = 0.25;
          g.larry.face = -0.25;
          g.me.pose = 'talk';
          g.larry.pose = 'win';
          g.me.mood('happy', 9);
          g.larry.mood('happy', 9);
        },
        cam: () => ({ p: V(-0.1, 1.75, 9.4), l: V(-0.1, 1.55, 5), fov: 40 }),
        says: [
          { t: 'Is it always like this?', x: 4, y: 4, w: 46, tail: ['b', 50] },
          { t: 'Usually there’s more YAML.', x: 50, y: 80, w: 47, tail: ['t', 50] },
        ],
      },
      {
        fact: [
          'The real one',
          'It was at J.P. Morgan. Larry merged 14-16 microservices into 7, and releases went from every month or two to every week.',
        ],
      },
      {
        fact: [
          'The real core',
          'He also moved an unstable outside service out of the request path. The slowest calls dropped from about 60 seconds to under 3.',
        ],
      },
    ],
  },
};

// ---------- page layout ----------
// Turn rows of column widths into slanted panels. Everything is in % of the page.
const layout = (page) => {
  const G = 1.1,
    out = [];
  let y = 0;
  page.rows.forEach(([h, cols], r) => {
    let x = 0;
    const y0 = y * 100 + (r ? G * 0.75 : 0),
      y1 = (y + h) * 100 - (r < page.rows.length - 1 ? G * 0.75 : 0);
    cols.forEach((w, c) => {
      const lean = (i) => (i % 2 ? -1 : 1) * 1.5,
        last = c === cols.length - 1,
        a = x * 100,
        b = (x + w) * 100,
        L = c ? lean(c + r) : 0,
        R = last ? 0 : lean(c + 1 + r);
      out.push([
        [a + (c ? G / 2 + L : 0), y0],
        [b - (last ? 0 : G / 2) + R, y0],
        [b - (last ? 0 : G / 2) - R, y1],
        [a + (c ? G / 2 - L : 0), y1],
      ]);
      x += w;
    });
    y += h;
  });
  if (page.split) {
    // cut one tall panel in two, top and bottom
    const [i, [h]] = page.split,
      [a, b, c, d] = out[i],
      at = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t],
      g = (G * 0.75) / 100;
    out.splice(
      i,
      1,
      [a, b, at(b, c, h - g - 0.015), at(a, d, h - g + 0.015)],
      [at(a, d, h + g + 0.015), at(b, c, h + g - 0.015), c, d],
    );
  }
  return out;
};
const box = (q) => {
  const xs = q.map((p) => p[0]),
    ys = q.map((p) => p[1]),
    x = Math.min(...xs),
    y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
};

// ---------- opening a page ----------
// size: the page in CSS pixels. guided: phones get one panel at a time.
export const readPage = (game, id, size, guided) => {
  const page = PAGES[id],
    { stage, ui, boss, me, larry } = game,
    quads = layout(page),
    k = Math.min(devicePixelRatio || 1, 1.5);
  const keep = [me, larry].map((f) => ({ f, pos: f.pos.clone(), face: f.face, pose: f.pose })),
    was = { rise: boss.rise, z: boss.z, down: boss.down, rot: boss.g.rotation.z };
  for (const m of [game.lock, game.ret, game.cue.a, game.cue.b, game.cue.foot, game.no])
    m.visible = false;
  boss.rise = 1;
  const geometry = (i) => {
    const q = guided
        ? [
            [0, 0],
            [100, 0],
            [100, 100],
            [0, 100],
          ]
        : quads[i],
      b = box(q);
    const shape =
      'polygon(' +
      q.map(([x, y]) => `${((x - b.x) / b.w) * 100}% ${((y - b.y) / b.h) * 100}%`).join(',') +
      ')';
    return {
      shape,
      line: q.map((o) => o.join(' ')).join(' '),
      box: { left: b.x + '%', top: b.y + '%', width: b.w + '%', height: b.h + '%' },
      bounds: b,
    };
  };
  const panels = page.panels.map((p, i) => {
    const layout = geometry(i),
      b = layout.bounds;
    let art = null;
    if (p.cam) {
      p.set?.(game);
      for (let t = 0; t < (p.step || 0.7); t += 1 / 30)
        stage.updaters.forEach((f) => f(1 / 30, stage.time));
      stage.sparks.now += p.step || 0;
      stage.sparks.mat.uniforms.now.value = stage.sparks.now;
      const w = (size.w * b.w) / 100,
        h = (size.h * b.h) / 100,
        c = p.cam(game),
        wide = 1.35,
        asp = w / h,
        fov =
          asp >= wide
            ? c.fov
            : (2 * Math.atan(Math.tan((c.fov * Math.PI) / 360) * clamp(wide / asp, 1, 1.35)) * 180) /
              Math.PI;
      if (p.says && !guided) {
        c.l.y += w / h < 1.6 ? 0.3 : 0.42;
        c.p.y += 0.08;
      } // leave headroom for the balloon
      art = Vue.markRaw(stage.snap(c.p, c.l, fov, w * k, h * k, c.roll || 0));
    }
    return { art, ...layout, caps: p.caps || [], says: p.says || [], sfx: p.sfx || [], fact: p.fact };
  });
  keep.forEach((o) => {
    o.f.pos.copy(o.pos);
    o.f.face = o.face;
    o.f.pose = o.pose;
    o.f.mood('calm');
  });
  boss.rise = was.rise;
  boss.down = was.down;
  boss.g.rotation.z = was.rot;
  boss.roar = 0;
  boss.hurt = 0;
  boss.standAt(was.z, true);
  boss.update(0, stage.time);
  ui.comic = { id, panels, guided, at: 0 };
  ui.screen = 'comic';
  stage.snd.hiss({ d: 0.25, v: 0.16, f: 3000 });
  // Keep the current panel and reuse snapshots when the viewport changes.
  game.resizePage = () => {
    const next = game.pageSize();
    if (guided === next.guided) return;
    guided = next.guided;
    ui.comic.guided = guided;
    ui.comic.panels.forEach((panel, i) => Object.assign(panel, geometry(i)));
  };
  return new Promise((done) => {
    game.turnPage = (skip) => {
      if (guided && !skip && ui.comic.at < panels.length - 1) {
        ui.comic.at++;
        stage.snd.hiss({ d: 0.12, v: 0.1, f: 3500 });
        return;
      }
      game.resizePage = null;
      game.turnPage = null;
      ui.comic = null;
      ui.screen = 'play';
      done();
    };
  });
};
