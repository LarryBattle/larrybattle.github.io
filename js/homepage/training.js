// Practice with Larry. Five short lessons. Each one ends only when you've shown you can do it.
import * as THREE from 'three';
import { V, rnd, toon, part, glow } from './engine.js';
import { Ball, rbox } from './actors.js';
import { CONFIG, ISF } from './tune.js';

const QUIT = Symbol('skipped'),
  WHERE = ['left', 'middle', 'right'];

export class Practice {
  constructor(game) {
    this.game = game;
    const s = (this.stage = game.stage),
      g = (this.g = new THREE.Group());
    this.quit = new Promise((_, no) => {
      this.stop = () => no(QUIT);
    });
    this.quit.catch(() => {});
    // Larry's drone
    const d = (this.drone = new THREE.Group());
    d.add(part(rbox(0.95, 0.4, 0.7, 0.14), toon('#1c4fd8'), 1.1));
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), glow('#ffd23c', 2));
    eye.position.set(0, 0, 0.36);
    d.add(eye);
    this.rotors = [];
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        const r = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.32, 0.02, 20),
          toon('#cfe6ff', { transparent: true, opacity: 0.6 }),
        );
        r.position.set(x * 0.62, 0.2, z * 0.42);
        d.add(r);
      }
    d.position.set(0, 2.5, -6.5);
    d.scale.setScalar(1.7);
    g.add(d);
    // three blocks that look like the ones on the monster
    this.blocks = [-1, 0, 1].map((x, i) => {
      const m = part(
        rbox(1.75, 1.75, 1.1, 0.2),
        toon('#ffb02e', { emissive: '#ff7a12', emissiveIntensity: 0.75 }),
        1.8,
        false,
      );
      m.position.set(x * 5, 6.1 - Math.abs(x) * 0.5, -10);
      for (const y of [0.3, -0.25]) {
        const l = new THREE.Mesh(rbox(1.1, 0.22, 0.1, 0.05), glow('#fff3c0', 1.6));
        l.position.set(0, y, 0.56);
        m.add(l);
      }
      m.visible = false;
      g.add(m);
      return { m, i, lit: false };
    });
    game.boss.weak.forEach((w) => {
      w.m.visible = false;
    }); // its blocks stay dark, so only the practice ones glow
    s.add(g);
    this.tick = (dt, t) => {
      d.position.y = 2.5 + Math.sin(t * 2.4) * 0.1;
      d.rotation.z = Math.sin(t * 1.7) * 0.08;
      this.blocks.forEach((b) => {
        b.m.scale.setScalar(b.lit ? 1.5 + Math.sin(t * 7) * 0.09 : 1);
        b.m.material.color.set(b.lit ? '#ffb02e' : '#77718c');
        b.m.material.emissiveIntensity = b.lit ? 0.85 : 0;
      });
    };
    s.updaters.push(this.tick);
  }
  // ---------- called by the fight rules ----------
  targets() {
    return this.blocks.filter((b) => b.m.visible).map((b) => ({ m: b.m, block: b }));
  }
  landed(tg) {
    if (tg.block.lit) this.stage.burst(this.game.boss.where(tg.m), 12, '#ffb02e', 0.5, 8);
    this.end({ hit: true, block: tg.block });
  }
  missed(b) {
    this.end({ left: b.bomb, miss: !b.bomb });
  }
  touchedRed() {
    this.end({ boom: true });
  }
  tooEarly() {
    this.early = true;
  }
  end(r) {
    const f = this.done;
    this.done = null;
    f?.({ ...r, early: this.early });
  }

  // ---------- running a lesson ----------
  on(p) {
    return Promise.race([p, this.quit]);
  }
  coach(o) {
    Object.assign((this.game.ui.coach ||= { of: 5 }), { note: '', mood: '', got: 0, need: 0 }, o);
  }
  say(note, mood = 'fix') {
    this.game.ui.coach.note = note;
    this.game.ui.coach.mood = mood;
  }
  light(...lit) {
    this.blocks.forEach((b) => {
      b.lit = lit.includes(b.i);
    });
  }
  show(...on) {
    this.blocks.forEach((b) => {
      b.m.visible = on.includes(b.i);
    });
  }
  // the monster gets closer with every lesson
  stomp(n) {
    this.game.boss.standAt([-100, -84, -70, -57, -45, -29][n]);
    this.stage.shake(0.5 + n * 0.1);
    this.stage.snd.boom(0.35 + n * 0.1);
  }
  async throw({ red = false, freeze = false } = {}) {
    const g = this.game,
      s = this.stage;
    await this.on(g.wait(0.55));
    this.early = false;
    g.freeze = freeze;
    s.slowTo = this.help && !red ? CONFIG.practice.helpSpeed : 1;
    const b = new Ball(
        s,
        red
          ? { color: '#2a1a2e', trail: '#ff2f2f', bomb: true, size: 1.7 }
          : { color: '#ffe45c', trail: '#ffb02e', size: 1.5 },
      ),
      x = rnd(-1.5, 1.5);
    g.balls.push(b);
    b.fly(
      this.drone.position.clone().add(V(0, -0.2, 0.6)),
      V(x, 0.1, rnd(3.2, 4)),
      CONFIG.practice.ballTime,
      V(x * 1.1, 1.05, 6),
      0.44,
    );
    g.inc.push(b);
    s.snd.hiss({ d: 0.3, v: 0.12, f: 1200 });
    const r = await this.on(
      new Promise((done) => {
        this.done = done;
      }),
    );
    g.freeze = false;
    g.ui.tip = '';
    s.slowTo = 1;
    return r;
  }
  // one lesson: keep throwing until `need` good answers. After a few mistakes, time slows to help.
  async lesson(n, o, turn) {
    this.stomp(n);
    this.help = false;
    let got = 0,
      bad = 0;
    this.coach({ n, ...o });
    while (got < o.need) {
      const fix = await turn(got, bad);
      if (fix) {
        bad++;
        if (bad >= CONFIG.practice.helpAfter && !this.help) {
          this.help = true;
          this.say(fix + ' I’ll slow it down.');
        } else this.say(fix);
        ISF.track('practiceMistake');
      } else {
        got++;
        this.game.ui.coach.got = got;
        this.stage.snd.tone(600 + got * 130, { d: 0.18, type: 'triangle', v: 0.2 });
        this.say(got === o.need ? 'You’ve got it.' : ['Nice.', 'Good.', 'Again.'][got % 3], 'good');
      }
    }
    this.stage.snd.win();
    await this.on(this.game.wait(1));
  }
  timing(r) {
    return r.early
      ? 'Too early. Let the ring shrink until it turns green.'
      : 'Too late. Click just as the ring turns green.';
  }

  async run() {
    const g = this.game,
      ui = g.ui;
    try {
      g.live = true;
      Object.assign(ui, { hearts: null, boss: null, powers: [] });
      this.show(1);
      this.light(1);
      await this.lesson(
        1,
        {
          t: 'Swing',
          d: 'You run to the ball by yourself. Click when the ring shrinks onto it and turns green.',
          need: 3,
        },
        async (got) => {
          const r = await this.throw({ freeze: got === 0 });
          if (r.miss) return this.timing(r);
        },
      );

      this.show(0, 1, 2);
      let want = 0;
      const order = [0, 2, 1];
      await this.lesson(
        2,
        {
          t: 'Aim',
          d: g.touch
            ? 'Tap the bright block to send the ball there.'
            : 'Point at the bright block, then swing. Arrow keys work too.',
          need: 3,
        },
        async (got) => {
          want = order[got];
          this.light(want);
          const r = await this.throw();
          if (r.miss) return this.timing(r);
          if (r.block.i !== want)
            return `That went ${r.block.i === 1 ? 'to the middle' : WHERE[r.block.i]}. ${g.touch ? 'Tap' : 'Point at'} the bright one.`;
        },
      );

      this.light(1);
      await this.lesson(
        3,
        {
          t: 'Leave red',
          d: 'Spiked red balls show a cross and no ring. Hit one and it blows up. Don’t click. Let it go past.',
          need: 2,
        },
        async () => {
          const r = await this.throw({ red: true });
          if (r.boom) return 'That was a red one. Hands off until it’s gone.';
        },
      );

      ui.powers = [g.power];
      g.meter = ui.meter = 1;
      this.light(0, 1, 2);
      await this.lesson(
        4,
        {
          t: 'Comet Barrage',
          d: g.touch
            ? 'Good hits fill the bar at the bottom. It’s full now. Tap it, then hit the next ball.'
            : 'Good hits fill the bar at the bottom. It’s full now. Press Space, then hit the next ball.',
          need: 1,
        },
        async () => {
          let t = 0;
          while (!g.armed) {
            await this.on(g.wait(0.1));
            if ((t += 0.1) > 6)
              this.say(
                g.touch ? 'Tap the full bar at the bottom.' : 'Press Space, or click the full bar.',
              );
          }
          this.say('Charged. Now hit this one.', 'good');
          const r = await this.throw();
          if (r.miss) return this.timing(r);
          await this.on(g.wait(1));
        },
      );

      // the check: everything at once, no hints
      for (let round = 1, pass = false; !pass; round++) {
        const N = CONFIG.practice.checkBalls,
          need = Math.min(N, CONFIG.practice.checkNeed),
          reds = new Set([1 + Math.floor(rnd(2)), 3 + Math.floor(rnd(2))].filter((i) => i < N));
        let got = 0;
        const wrong = { miss: 0, boom: 0, aim: 0 };
        g.meter = ui.meter = 0;
        this.stomp(5);
        this.help = round > 2;
        this.coach({
          n: 5,
          t: 'Final check',
          d: `${N} balls, no hints. Hit the bright block, leave the red ones. Get ${need} right.`,
          need,
        });
        await this.on(g.wait(round > 1 ? 0.4 : 1.2));
        for (let i = 0; i < N; i++) {
          const red = reds.has(i),
            spot = Math.floor(rnd(3));
          this.light(spot);
          const r = await this.throw({ red }),
            ok = red ? r.left : r.hit && r.block.i === spot;
          if (ok) {
            got++;
            ui.coach.got = Math.min(got, need);
            this.stage.snd.tone(600 + got * 110, { d: 0.18, type: 'triangle', v: 0.2 });
            this.say('Right.', 'good');
          } else {
            const k = r.boom ? 'boom' : r.miss ? 'miss' : 'aim';
            wrong[k]++;
            this.say(
              { boom: 'That was red.', miss: r.early ? 'Too early.' : 'Too late.', aim: 'Wrong block.' }[
                k
              ],
            );
          }
        }
        pass = got >= need;
        ISF.track(pass ? 'checkPassed' : 'checkFailed');
        if (!pass) {
          const w = Object.entries(wrong).sort((a, b) => b[1] - a[1])[0][0];
          this.say(
            `${got} of ${N}. ${{ boom: 'Watch for the cross and leave those.', miss: 'Wait for green, then click.', aim: 'Point at the bright block before you swing.' }[w]} Once more.`,
          );
          await this.on(g.wait(2.6));
        }
      }
      this.say('You’re ready.', 'good');
      this.stage.snd.win();
      this.stage.snd.cheer();
      await this.on(g.wait(1.4));
      try {
        localStorage.setItem('monolith.trained', '1');
      } catch {}
      ISF.track('practiceDone');
    } catch (e) {
      if (e !== QUIT) throw e;
    } finally {
      this.clear();
    }
  }
  clear() {
    const g = this.game,
      s = this.stage;
    g.boss.weak.forEach((w) => {
      w.m.visible = true;
    });
    g.live = false;
    g.freeze = false;
    g.frozen = false;
    g.drill = null;
    g.balls.forEach((b) => b.remove());
    g.balls = [];
    g.inc = [];
    g.armed = false;
    g.meter = 0;
    g.me.auraK = 0;
    g.no.visible = g.lock.visible = false;
    Object.assign(g.ui, {
      coach: null,
      tip: '',
      meter: 0,
      armed: false,
      combo: 0,
      points: 0,
      big: null,
    });
    g.combo = 0;
    s.slowTo = 1;
    s.dark = s.darkTo = s.linesTo = 0;
    s.cut(null);
    s.scene.remove(this.g);
    s.updaters.splice(s.updaters.indexOf(this.tick), 1);
  }
}
