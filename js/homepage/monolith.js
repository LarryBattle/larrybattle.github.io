// The fight. Hit its throws back into the glowing blocks.
import * as THREE from 'three';
import { V, rnd, clamp } from './engine.js';
import { Fighter, Ball, Kaiju, CAST } from './actors.js';
import { roof } from './world.js';
import { Game } from './game.js';
import { Practice } from './training.js';
import { readPage } from './comic.js';
import { CONFIG, ISF } from './tune.js';

const SONG = {
  bpm: 164,
  root: 49,
  prog: [0, 0, 1, 0, 0, 3, 1, -2],
  lead: [0, null, 0, 1, null, 0, 7, null, 6, null, 3, null, 1, null, 0, null],
  rest: 1,
};
const HALF = 7,
  ALL = 14;

export class Monolith extends Game {
  constructor(stage, ui, { touch, pageSize }) {
    super(stage, ui);
    this.touch = touch;
    this.pageSize = pageSize;
    roof(stage);
    this.hero(6.1);
    this.noAim = true;
    this.phase = 1;
    this.broken = 0;
    this.power = { n: 'Comet Barrage', c: '#ffd23c', d: 'Hits three blocks at once', on: true };
    this.boss = new Kaiju(stage);
    this.boss.rise = 1;
    this.larry = new Fighter(stage, CAST.larry, Math.PI * 0.82);
    this.larry.pos.set(-4.9, 0, 5.2);
    stage.view = { p: V(0, 3.4, 13.2), l: V(0, 3.7, -7), fov: 60 };
    this.cover();
    // the bracket that shows which block you're aiming at
    const m = (this.lock = new THREE.Group());
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(
        new THREE.RingGeometry(1.45, 1.65, 12, 1, (i * Math.PI) / 2 + 0.3, Math.PI / 2 - 0.6),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color('#fff').multiplyScalar(1.6),
          depthTest: false,
          transparent: true,
        }),
      );
      b.renderOrder = 15;
      m.add(b);
    }
    stage.add(m);
    m.visible = false;
  }
  // the cover: hero up front, the monster coming over the skyline behind
  cover() {
    const tall = this.stage.w < this.stage.h,
      m = this.me;
    m.face = -0.3;
    m.pos.set(tall ? 0.1 : 1.7, 0, 6.3);
    m.pose = 'talk';
    m.mood('fierce');
    this.larry.pos.x = -12;
    this.boss.standAt(tall ? -64 : -58, true);
    this.boss.g.position.x = tall ? -4 : -14;
    this.stage.cut(
      tall
        ? { p: V(0, 1.1, 11.8), l: V(0, 0.95, 6), fov: 40 }
        : { p: V(-0.1, 1.05, 10.6), l: V(-0.1, 1.85, 6), fov: 46 },
      true,
    );
  }
  get easy() {
    return CONFIG.fight.timing;
  }

  // ---------- the story, in order ----------
  page(id) {
    this.live = false;
    this.stage.cut(null);
    const s = this.pageSize();
    return readPage(this, id, s, s.guided);
  }
  ready() {
    super.ready();
    this.boss.g.position.x = 0;
    this.larry.pos.set(-4.9, 0, 5.2);
  }
  async start({ practice = true, story = true } = {}) {
    ISF.track('runStart');
    this.stage.snd.play(SONG);
    const first = CONFIG.dev.startLevel;
    if (first > 1) return this.fight(first);
    if (story) {
      await this.page('opening');
      if (!this.alive) return;
    }
    if (practice) {
      this.boss.standAt(-100, true);
      this.drill = new Practice(this);
      await this.drill.run();
      if (!this.alive) return;
    }
    if (story) {
      await this.page('arrival');
      if (!this.alive) return;
    }
    this.fight(1);
  }
  skipPractice() {
    this.drill?.stop();
  }

  // ---------- rounds ----------
  // Each round is a checkpoint: go down, and you get back up right here.
  async fight(p) {
    const F = CONFIG.fight,
      B = this.boss,
      u = this.ui;
    this.phase = p;
    this.over = false;
    this.hp = F.hearts;
    this.core = F.coreHp;
    this.broken = [0, 0, HALF, ALL][p];
    this.n = 0;
    this.cause = { red: 0, miss: 0 };
    if (p === 1) {
      this.time = 0;
      u.points = 0;
    }
    B.standAt(-29);
    B.down = false;
    B.lid.visible = p < 3;
    B.core.visible = p === 3;
    const alive = B.weak.filter((w) => w.m.visible).length;
    if (alive !== ALL - this.broken || p === 1)
      B.weak.forEach((w, i) => {
        w.m.visible = i >= this.broken;
      });
    B.weak.forEach((w) => {
      w.hp = p === 1 ? F.blockHp : F.angryHp;
    });
    this.combo = 0;
    Object.assign(u, { hearts: [this.hp, F.hearts], powers: [this.power], combo: 0 });
    this.bar();
    this.me.pose = this.larry.pose = 'ready';
    u.big = [
      null,
      { t: 'Break seven', s: 'Hit the glowing blocks', c: '#ffd23c' },
      { t: 'Seven left', s: 'It’s angry now', c: '#ff5a1f' },
      { t: 'Hit the core', s: 'Everything you’ve got', c: '#ff5a7f' },
    ][p];
    u.big.k = Math.random();
    B.roar = 1.2;
    this.stage.shake(1);
    this.stage.snd.boom(1);
    await this.wait(1.3);
    if (!this.alive || this.over) return;
    u.big = null;
    this.next = 0.2;
    this.live = true;
  }
  bar() {
    const left = ALL - this.broken;
    this.ui.boss =
      this.phase === 3
        ? { n: 'The core', v: Math.max(0, this.core / CONFIG.fight.coreHp) }
        : this.phase === 1
          ? { n: `${HALF - this.broken} more to break`, v: left / ALL }
          : { n: `${left} services left`, v: left / ALL };
  }
  async nextRound(p) {
    this.clear();
    const s = this.stage;
    this.boss.roar = 1.6;
    s.shake(1.2);
    s.snd.boom(1);
    if (p === 3) {
      this.boss.lid.visible = false;
      this.boss.core.visible = true;
      s.burst(this.boss.where(this.boss.lid), 40, '#5b5470', 1.2, 14);
    }
    await this.wait(1.1);
    if (!this.alive) return;
    await this.page(p === 2 ? 'seven' : 'core');
    if (this.alive) this.fight(p);
  }
  clear() {
    this.live = false;
    this.over = true;
    this.balls.forEach((b) => b.remove());
    this.balls = [];
    this.inc = [];
    this.lock.visible = this.no.visible = false;
    this.armed = this.ui.armed = false;
    this.me.auraK = 0;
    this.stage.slowTo = 1;
  }

  // ---------- aiming ----------
  targets() {
    return this.drill
      ? this.drill.targets()
      : this.phase < 3
        ? this.boss.weak.filter((w) => w.m.visible).map((w) => ({ w, m: w.m }))
        : [{ m: this.boss.core }];
  }
  spot(t) {
    return this.boss.where(t.m).project(this.stage.cam);
  }
  pick() {
    let b = null,
      d = 9;
    for (const t of this.targets()) {
      const p = this.spot(t),
        k = Math.hypot((p.x - this.ptr.x) * this.stage.cam.aspect, p.y - this.ptr.y);
      if (k < d) {
        d = k;
        b = t;
      }
    }
    return b;
  }
  // arrow keys hop from block to block
  nudge(x, y) {
    const now = this.pick();
    if (!now) return;
    const a = this.spot(now);
    let best = a,
      d = 99;
    for (const t of this.targets()) {
      if (t.m === now.m) continue;
      const p = this.spot(t),
        dx = (p.x - a.x) * this.stage.cam.aspect,
        dy = p.y - a.y,
        along = dx * x + dy * y,
        off = Math.abs(dx * y) + Math.abs(dy * x);
      if (along > 0.02 && along + off * 2 < d) {
        d = along + off * 2;
        best = p;
      }
    }
    this.ptr = { x: best.x, y: best.y };
  }

  // ---------- its throws ----------
  toss(o = {}) {
    const i = this.n++ % 2,
      B = this.boss,
      s = this.stage;
    B.toss(i);
    if (o.bomb)
      s.sparks.emit(B.hand(i), 90, { color: '#ff2f2f', speed: 5, size: 260, life: 0.7, grav: 0 });
    this.wait(0.5).then(() => {
      if (!this.live) return;
      const b = new Ball(
        s,
        o.bomb
          ? { color: '#2a1a2e', trail: '#ff2f2f', bomb: true, size: 1.7 }
          : { color: '#ffe45c', trail: '#ffb02e', size: 1.5 },
      );
      this.balls.push(b);
      const x = o.x ?? rnd(-2.6, 2.6),
        T = CONFIG.fight.ballTime * (1 - 0.06 * this.phase);
      b.fly(
        B.hand(i),
        V(x, 0.1, rnd(3, 4.2)),
        T,
        V(clamp(x * 1.12 + rnd(-0.3, 0.3), -3, 3), 1.05, 6),
        0.44,
      );
      this.inc.push(b);
      s.snd.hiss({ d: 0.3, v: 0.12, f: 1200 });
    });
  }
  pattern() {
    const p = this.phase,
      F = CONFIG.fight,
      r = Math.random(),
      later = (t, o) => this.wait(t).then(() => this.live && this.toss(o));
    if (this.n < 2 && p === 1) {
      this.toss({ x: rnd(-1, 1) });
      return 1.7;
    }
    if (r < F.red + (p - 1) * 0.04) {
      this.toss({ bomb: true });
      if (p > 1) later(0.6);
      return p > 1 ? 1.5 : 1.2;
    }
    if (r < F.red + [0, 0.1, 0.28, 0.4][p]) {
      const x = rnd(-2.4, 2.4);
      this.toss({ x });
      later(0.52, { x: -x * 0.8 });
      if (p > 2) later(1.02, { x: x * 0.5 });
      return p > 2 ? 1.95 : 1.6;
    }
    this.toss();
    return [0, F.gap1, F.gap2, F.gap3][p];
  }

  // ---------- what happens to a ball ----------
  onEarly() {
    this.drill?.tooEarly();
  }
  onHit(b, q, p) {
    const s = this.stage,
      F = CONFIG.fight;
    if (b.bomb) {
      this.boom(p);
      this.retire(b);
      return;
    }
    const t = this.pick();
    if (!t) return this.retire(b);
    const send = (tg, dmg, c) => {
      const f = c ? new Ball(s, { color: c, trail: c, size: 1.6 }) : b;
      if (c) this.balls.push(f);
      f.recolor(c || (q > 2 ? '#ffd23c' : '#e9ff3a'));
      f.fly(p, this.boss.where(tg.m), 0.52, null);
      f.out = { tg, dmg };
    };
    if (!this.armed) return send(t, q > 2 ? F.perfectDamage : 1);
    this.armed = this.ui.armed = false;
    this.meter = this.ui.meter = 0;
    this.me.auraK = 0;
    this.cutin(this.me, 'Comet Barrage', '#ffd23c').then(() => {
      this.retire(b);
      if (!this.live) return;
      s.snd.boom();
      s.shake(0.8);
      const o = this.targets();
      if (!o.length) return;
      const at = Math.max(
        0,
        o.findIndex((z) => z.m === t.m),
      );
      ['#ffd23c', '#ff8a3c', '#ff4f7a'].forEach((c, i) =>
        send(o[(at + i) % o.length], this.phase > 2 ? F.barrageDamage / 2 : F.barrageDamage, c),
      );
    });
  }
  land(b) {
    const { tg, dmg } = b.out,
      s = this.stage,
      e = this.boss.where(tg.m),
      hard = dmg > 1;
    this.retire(b);
    s.sparks.emit(e, hard ? 260 : 120, { color: '#ffb02e', speed: 16, up: 3, size: 210, life: 0.8 });
    s.ring(e, '#fff', hard ? 5 : 3, 0.4, false);
    s.snd.boom(hard ? 0.8 : 0.45);
    s.shake(hard ? 0.5 : 0.25);
    if (this.drill) return this.drill.landed(tg);
    if (this.over) return;
    if (tg.w && !tg.w.m.visible) return;
    this.boss.hurt = 1;
    this.pop(hard ? dmg * 100 + '!' : '100', e, hard ? 'hot' : 'good');
    this.ui.points += dmg * 100 * (1 + Math.floor(this.combo / 5));
    if (tg.w) {
      tg.w.hp -= dmg;
      if (tg.w.hp > 0) return;
      tg.w.m.visible = false;
      this.broken++;
      s.burst(e, 26, '#ffb02e', 0.9, 13);
      s.impact('#ffd23c');
      this.bar();
      if (this.broken === HALF && this.phase === 1) this.nextRound(2);
      else if (this.broken >= ALL) this.nextRound(3);
    } else {
      this.core -= dmg;
      this.bar();
      if (this.core <= 0) this.finish();
    }
  }
  boom(p) {
    const s = this.stage;
    s.sparks.emit(p, 300, { color: '#ff3b1f', speed: 12, size: 140 });
    s.flash(0.5, '#ff5a3c');
    s.snd.boom();
    s.shake(1);
    this.pop('Don’t hit red!', p, 'bad');
    this.drill ? this.drill.touchedRed() : this.hurt('red');
  }
  onMiss(b) {
    if (b.bomb) {
      this.pop('Good leave', b.p.clone().setY(1.3), 'good');
      if (!this.drill) this.addMeter(0.08);
      this.wait(0.35).then(() => this.retire(b));
      this.drill?.missed(b);
      return;
    }
    this.stage.sparks.emit(b.p, 120, { color: '#ffb02e', speed: 8 });
    this.stage.shake(0.4);
    this.retire(b);
    if (this.drill) return this.drill.missed(b);
    this.pop('Ouch', this.me.pos.clone().setY(2.1), 'bad');
    this.hurt('miss');
  }
  hurt(why) {
    this.cause[why]++;
    this.combo = 0;
    this.ui.combo = 0;
    this.me.mood('hurt', 1);
    this.stage.snd.bad();
    if (CONFIG.dev.god) return;
    this.hp--;
    this.ui.hearts = [this.hp, CONFIG.fight.hearts];
    if (this.hp <= 0) this.lose(why);
  }

  // ---------- endings ----------
  async lose(why) {
    this.clear();
    ISF.track('death', { cause: why });
    this.boss.roar = 2;
    this.me.pose = 'lose';
    this.close(this.me, 40, 3);
    await this.wait(0.9);
    if (!this.alive) return;
    const { red, miss } = this.cause;
    this.ui.end = {
      t: 'You’re down',
      s:
        (this.phase === 3 ? 'The core was almost out. ' : `You broke ${this.broken} of 14 services. `) +
        (red > miss
          ? 'Most of that was red balls. If you see a cross, don’t click.'
          : 'Most of that was timing. Click when the ring turns green.'),
      b: 'Get back up',
    };
    this.ui.screen = 'end';
  }
  async finish() {
    this.clear();
    const s = this.stage,
      B = this.boss;
    ISF.track('runEnd', { score: this.ui.points });
    s.slowTo = 0.25;
    s.impact('#fff', 0.12);
    B.down = true;
    B.eyeM.color.set('#2a2036');
    s.cut({ p: V(4, 1.6, 9), l: V(0, 7, -24), fov: 58 });
    for (let i = 0; i < 6; i++) {
      const e = B.where(B.core).add(V(rnd(-7, 7), rnd(-6, 7), 2));
      s.sparks.emit(e, 420, {
        color: ['#ffd23c', '#ff5a1f', '#fff'][i % 3],
        speed: 24,
        size: 260,
        life: 1.3,
      });
      s.burst(e, 24, ['#5b5470', '#ffb02e'][i % 2], 1.3, 16);
      s.ring(e, '#fff', 9, 0.7, false);
      s.shake(0.8);
      s.snd.boom();
      await this.wait(0.3);
      if (!this.alive) return;
    }
    s.slowTo = 1;
    s.snd.win();
    s.snd.cheer();
    await this.wait(1.2);
    if (!this.alive) return;
    await this.page('ending');
    if (!this.alive) return;
    s.cut({ p: V(1.5, 1.7, 10.5), l: V(-1.5, 1.6, 0), fov: 48 });
    this.me.pose = this.larry.pose = 'win';
    this.me.face = this.larry.face = 0.2;
    this.me.mood('happy');
    this.larry.mood('happy');
    this.ui.end = {
      t: 'The end',
      s: `${this.ui.points.toLocaleString()} points in ${Math.round(this.time)} seconds`,
      b: 'Fight again',
      win: true,
    };
    this.ui.screen = 'end';
  }
  again() {
    const p = this.ui.end?.win ? 1 : this.phase;
    this.meter = this.ui.meter = 0;
    this.boss.eyeM.color.set('#ff3b1f').multiplyScalar(2.6);
    this.ready();
    this.fight(p);
  }

  update(dt, real) {
    this.base(dt, real);
    for (const b of [...this.balls]) if (b.pl && b.out && b.t >= b.pl.t1) this.land(b);
    if (this.frozen) return;
    this.larry.look = Math.sin(this.stage.time) * 0.2;
    const t = this.live ? this.pick() : null;
    this.boss.weak.forEach((w) => {
      w.aim = t?.w === w;
    });
    this.lock.visible = !!t;
    if (t) {
      const p = this.boss.where(t.m),
        d = this.stage.cam.position.clone().sub(p).normalize();
      this.lock.position.copy(p).addScaledVector(d, 1.5);
      this.lock.quaternion.copy(this.stage.cam.quaternion);
      this.lock.rotateZ(this.stage.time * 1.5);
    }
    if (!this.live || this.drill) return;
    this.time += dt;
    this.next -= dt;
    if (this.next <= 0) this.next = this.pattern();
  }
}
