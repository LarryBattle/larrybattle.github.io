// Core rules: running, timing, swinging, the power meter and cut-ins.
import * as THREE from 'three';
import { V, rnd, clamp, damp } from './engine.js';
import { Fighter, Ball, Cue, CAST, GRAV } from './actors.js';
// Aim a shot that clears the net, bounces once and arrives at a hittable spot
export const shoot = (ball, from, land, T, { air = false, pace = 1 } = {}) => {
  land = land.clone().setY(0.1);
  if (from.z * land.z < 0)
    for (let i = 0; i < 40; i++) {
      const tn = (from.z / (from.z - land.z)) * T,
        vy = (land.y - from.y) / T + (GRAV * T) / 2;
      if (from.y + vy * tn - (GRAV * tn * tn) / 2 > 1.12) break;
      T *= 1.035;
    }
  const vy0 = (land.y - from.y) / T + (GRAV * T) / 2;
  if (air) {
    ball.fly(from, land, T, null);
    const h = 2.1,
      D = vy0 * vy0 - 2 * GRAV * (h - from.y);
    if (D > 0) {
      ball.pl.tc = (vy0 + Math.sqrt(D)) / GRAV;
      ball.pl.c = ball.at(ball.pl.tc, V());
      ball.pl.air = true;
      return;
    }
  }
  const vx = ((land.x - from.x) / T) * 0.7,
    vz = ((land.z - from.z) / T) * 0.72,
    up = Math.min(Math.abs(vy0 - GRAV * T) * 0.55 + 1.7, 4.9),
    t2 = clamp(
      Math.min(Math.abs((Math.sign(land.z) * 6.9 - land.z) / vz), (up / GRAV) * 1.45),
      0.2,
      0.75,
    ),
    c = V(land.x + vx * t2, land.y + up * t2 - (GRAV * t2 * t2) / 2, land.z + vz * t2);
  c.x = clamp(c.x, -4.3, 4.3);
  c.y = Math.max(0.45, c.y);
  ball.fly(from, land, T, c, t2);
};
export class Game {
  constructor(stage, ui) {
    Object.assign(this, {
      stage,
      ui,
      inc: [],
      fx: [],
      timers: [],
      cool: 0,
      freeze: false,
      combo: 0,
      meter: 0,
      armed: false,
      alive: true,
      aim: V(0, 0, -4.5),
      ptr: { x: 0, y: 0.1 },
      speed: 7,
      live: false,
      balls: [],
      best: 0,
    });
    this.ray = new THREE.Raycaster();
    Object.assign(ui, {
      score: null,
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
      pops: [],
      points: 0,
    });
  }
  hero(z = 6.3) {
    this.me = new Fighter(this.stage, CAST.hero, Math.PI);
    this.me.pos.set(0, 0, z);
    this.cue = new Cue(this.stage);
    const m = (this.ret = new THREE.Group());
    for (const [a, b] of [
      [0.34, 0.42],
      [0.07, 0.12],
    ]) {
      const r = new THREE.Mesh(
        new THREE.RingGeometry(a, b, 40),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color('#fff').multiplyScalar(1.4),
          transparent: true,
          opacity: 0.95,
          depthWrite: false,
        }),
      );
      r.rotation.x = -Math.PI / 2;
      m.add(r);
    }
    this.stage.add(m);
    this.ret.visible = false;
    // red balls get a cross where the ring would be, so color is never the only clue
    this.no = new THREE.Group();
    for (const a of [-1, 1])
      for (const [w, c, o] of [
        [0.34, '#17132b', 21],
        [0.2, '#ff3b30', 22],
      ]) {
        const k = new THREE.Mesh(
          new THREE.PlaneGeometry(w * 0.6, 1 + w * 0.3),
          new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true }),
        );
        k.rotation.z = (a * Math.PI) / 4;
        k.renderOrder = o;
        this.no.add(k);
      }
    this.no.visible = false;
    this.stage.add(this.no);
    return this.me;
  }
  // --- time ---
  wait(s) {
    return new Promise((r) => this.timers.push({ s, r }));
  }
  close(f, fov = 34, dist = 2.5) {
    const b = f.s.big || 1,
      d = V(Math.sin(f.face), 0, Math.cos(f.face)),
      h = f.pos.clone().setY(1.5 * b),
      side = V(d.z, 0, -d.x).multiplyScalar(-0.55);
    this.stage.cut({
      p: h
        .clone()
        .addScaledVector(d, dist * b)
        .add(side)
        .setY(1.42 * b),
      l: h.clone().addScaledVector(side, 0.28),
      fov,
    });
  }
  // anime cut-in: the world stops, the camera dives in, the move gets its name on screen
  async cutin(f, name, color, sub = '') {
    const s = this.stage,
      keep = s.shot;
    this.frozen = true;
    s.slowTo = s.slow = 0.03;
    f.mood('fierce', 3);
    f.auraK = 1;
    s.snd.zap();
    s.dark = s.darkTo = 0.35;
    s.linesTo = 1;
    this.close(f, 30, 2.1);
    s.cut(s.shot, true);
    this.ui.big = { t: name, s: sub, c: color, k: Math.random() };
    s.impact(color);
    await this.wait(0.95);
    this.ui.big = null;
    s.linesTo = 0;
    s.darkTo = 0;
    s.slowTo = 1;
    s.slow = 0.6;
    this.frozen = false;
    f.auraK = 0;
    s.cut(keep || null);
    s.at.p.copy(s.view.p);
    s.at.l.copy(s.view.l);
    s.at.fov = s.view.fov;
  }
  pop(t, p, c = '', dy = 0) {
    const q = this.stage.screen(p);
    const id = Math.random();
    this.ui.pops.push({
      id,
      t,
      c,
      x: clamp(q.x, 90, this.stage.w - 90),
      y: clamp(q.y - 30 + dy, 90, this.stage.h - 120),
    });
    if (this.ui.pops.length > 7) this.ui.pops.shift();
    setTimeout(() => {
      const i = this.ui.pops.findIndex((o) => o.id === id);
      if (i >= 0) this.ui.pops.splice(i, 1);
    }, 850);
  }
  addMeter(k) {
    this.meter = clamp(this.meter + k);
    this.ui.meter = this.meter;
  }
  // --- input ---
  point(x, y) {
    this.ptr = { x, y };
  }
  aimAt() {
    this.ray.setFromCamera(this.ptr, this.stage.cam);
    const o = this.ray.ray.origin,
      d = this.ray.ray.direction,
      t = d.y < -0.01 ? -o.y / d.y : 60;
    const b = this.box || [3, -6.4, -0.7];
    this.aim.set(clamp(o.x + d.x * t, -b[0], b[0]), 0.1, clamp(o.z + d.z * t, b[1], b[2]));
    return this.aim;
  }
  left(b) {
    return b.pl.tc - b.t + Math.max(0, b.pl.hold);
  }
  press() {
    if (!this.live || this.frozen || this.cool > 0) return;
    this.aimAt();
    let b = null,
      m = 9;
    for (const q of this.inc)
      if (!q.q) {
        const l = Math.abs(this.left(q));
        if (l < m) {
          m = l;
          b = q;
        }
      }
    if (!b) {
      this.me.swing('fore');
      this.cool = 0.25;
      return;
    }
    const l = this.left(b),
      wide = (this.armed ? 1.7 : 1) * (this.easy || 1);
    let q = Math.abs(l) < 0.075 * wide ? 3 : Math.abs(l) < 0.15 * wide ? 2 : l < 0.3 * wide ? 1 : 0;
    if (this.freeze && l < 0.2) q = 3;
    if (!q) {
      if (l < 0.75) {
        this.me.swing('fore');
        this.cool = 0.28;
        this.pop('Early', this.me.pos.clone().setY(2.1), 'dim');
        this.onEarly();
        this.stage.snd.hiss({ d: 0.12, v: 0.1, f: 1500 });
      }
      return;
    }
    if (this.freeze) {
      this.freeze = false;
      this.stage.slowTo = 1;
      this.ui.tip = '';
    }
    b.q = { q, aim: this.aim.clone(), sx: this.ptr.x, sy: this.ptr.y, late: l < 0 };
    if (l <= 0) this.strike(b);
  }
  special(i) {
    if (i != null) {
      this.sel = i;
      this.ui.powers.forEach((p, k) => {
        p.on = k === i;
      });
    }
    if (this.meter < 1 || this.armed || !this.live || !this.ui.powers.length) return;
    this.armed = true;
    this.ui.armed = true;
    this.me.auraK = 0.8;
    this.stage.snd.zap();
    this.pop('Power ready!', this.me.pos.clone().setY(2.3), 'hot');
  }
  // --- contact ---
  kindFor(b) {
    return b.pl.c.y > 1.75 ? 'smash' : b.pl.c.x >= this.me.pos.x - 0.1 ? 'fore' : 'back';
  }
  strike(b) {
    const c = b.pl.c,
      d = Math.hypot(c.x - this.me.pos.x, c.z - this.me.pos.z);
    if (d > 2.9) return;
    if (!b.sw) {
      const k = d > 1.55 ? 'dive' : this.kindFor(b);
      this.me.diveDir = -Math.sign(c.x - this.me.pos.x);
      this.me.swing(k);
      this.me.sw = 0.3;
    }
    this.inc.splice(this.inc.indexOf(b), 1);
    const { q } = b.q,
      s = this.stage,
      p = b.p.clone(),
      dive = d > 1.55 && !b.pl.air;
    if (dive && q > 1) b.q.q = 2;
    this.combo = q > 1 ? this.combo + 1 : 0;
    this.best = Math.max(this.best, this.combo);
    this.ui.combo = this.combo;
    if (!this.armed) this.addMeter([0, 0.06, 0.12, 0.22][q]);
    s.snd.hit(q);
    s.ring(p, q > 2 ? '#ffe45c' : '#fff', q > 2 ? 1.7 : 1, 0.35, false);
    s.sparks.emit(p, q > 2 ? 130 : 45, {
      color: q > 2 ? '#ffd23c' : '#ffffff',
      speed: q > 2 ? 9 : 5,
      up: 1,
      size: q > 2 ? 95 : 55,
      life: 0.5,
      dir: V(0, 0.1, -0.6),
    });
    s.shake(q > 2 ? 0.35 : 0.12);
    if (q > 2) {
      s.slow = 0.25;
    }
    this.pop(
      dive ? 'Dive save!' : ['', b.q.late ? 'Late' : 'OK', 'Great', 'Perfect!'][q],
      p,
      q > 2 ? 'hot' : q > 1 ? 'good' : 'dim',
    );
    this.onHit(b, b.q.q, p, b.q);
  }
  base(dt, real) {
    // every frame, for all games
    for (const t of [...this.timers])
      if ((t.s -= real) <= 0) {
        this.timers.splice(this.timers.indexOf(t), 1);
        t.r();
      }
    this.cool -= dt;
    for (const b of [...this.balls]) {
      b.update(dt);
      b.draw(this.stage.cam);
      if (b.gone) this.balls.splice(this.balls.indexOf(b), 1);
    }
    if (!this.me) return;
    const act = this.live && !this.frozen;
    this.ret.visible = act && !this.noAim;
    if (act) {
      const a = this.aimAt();
      this.ret.position.set(a.x, 0.045, a.z);
      this.ret.rotation.y += real * 2;
    }
    let b = null;
    for (const q of this.inc) if (!q.bomb && (!b || this.left(q) < this.left(b))) b = q;
    if (b && act) {
      const c = b.pl.c,
        sm = c.y > 1.75,
        side = sm ? 1 : c.x >= this.me.pos.x - 0.35 ? 1 : -1;
      if (b.side == null) b.side = side;
      const tx = c.x - (sm ? 0.25 : b.side * 0.72),
        tz = c.z + (sm ? 0.1 : 0.32);
      this.me.run(tx, tz, this.speed, dt);
    } else if (act) this.me.run(this.restX || 0, 6.3, this.speed * 0.7, dt);
    this.cue.show(
      act && b && !b.q && !this.noCue ? b : null,
      b ? this.left(b) : 0,
      b?.pl.hold > 0 ? '#8fd0ff' : b?.pl.air ? '#ff7a3c' : '#ffd23c',
    );
    const red = act && this.inc.find((q) => q.bomb && q.pl);
    this.no.visible = !!red;
    if (red) {
      this.no.position.copy(red.pl.c);
      this.no.quaternion.copy(this.stage.cam.quaternion);
    }
    if (act && b && this.freeze && !b.q && this.left(b) < 0.05) {
      this.stage.slowTo = this.stage.slow = 0.008;
      this.ui.tip = 'Click now!';
    }
    for (const q of [...this.inc]) {
      if (!q.pl || !this.inc.includes(q)) continue;
      const l = this.left(q);
      if (
        q.q &&
        !q.sw &&
        l < 0.15 &&
        Math.hypot(q.pl.c.x - this.me.pos.x, q.pl.c.z - this.me.pos.z) < 1.6
      ) {
        q.sw = true;
        this.me.swing(this.kindFor(q));
      }
      if (q.q && l <= 0) {
        this.strike(q);
        if (this.inc.includes(q)) {
          this.inc.splice(this.inc.indexOf(q), 1);
          this.onMiss(q);
        }
      } else if (!q.q && l < -0.17) {
        this.inc.splice(this.inc.indexOf(q), 1);
        if (!q.bomb) {
          this.combo = 0;
          this.ui.combo = 0;
        }
        this.onMiss(q);
      }
    }
    const v = this.stage.view;
    v.p.x = damp(v.p.x, this.me.pos.x * 0.28, 3, real);
    v.l.x = damp(v.l.x, this.me.pos.x * 0.12, 3, real);
  }
  retire(b) {
    b.remove();
    const i = this.balls.indexOf(b);
    if (i >= 0) this.balls.splice(i, 1);
  }
  ready() {
    this.me.face = Math.PI;
    this.me.pos.set(0, 0, 6.3);
    this.me.pose = 'ready';
  }
  onHit() {}
  onMiss() {}
  onEarly() {}
  dispose() {
    this.alive = false;
    this.timers = [];
  }
}
