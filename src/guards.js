// Six keepers, one halfway through every island. Smaller than a memory, and each asks for one thing you have just learnt.
import * as A from './art.js';
import { Foe } from './enemies.js';
import { Boss } from './bosses.js';
import { Rig } from './hero.js';
import { wrap, turn } from './game.js';
const { THREE, V, C, lerp, clamp, smooth, at, merge, mesh, paint, box, cyl, gearGeo, mixc } = A; const PI = Math.PI, TAU = PI * 2;
const met = (o) => A.mat({ rim: .9, metalness: .5, roughness: .4, ...o }), lit = (g, c, k = 3) => { const m = new THREE.Mesh(g, A.glow(c, k)); m.userData.nf = true; return m; }, flat = (P) => merge(P.map((q) => { const n = q.index ? q.toNonIndexed() : q; n.deleteAttribute('uv'); return n; }));

export class Keeper extends Foe {
  constructor(G, ar, L, o) { super(G, ar.x, ar.y, ar.z, { boss: true, see: 0, mass: 9, r: 1.1, h: 3, cy: 1.5, vh: 2.2, phase: 0, kind: 'keeper', vo: 'k' + L.n, ...o }); this.arena = ar; this.L = L; this.hc = o.hc ?? 0xff8a4a; this.vel = V(0, 0, 0); }
  hurt(o) { if (this.awake) super.hurt(o); }
  focus() { return this.dead ? null : this; }
  all() { return [this]; }
  start(G) { G.mid = this; for (const f of this.all()) { f.awake = true; f.set('rest'); f.show(0); } this.begin?.(G); G.audio.sfx('roar', this.voice ?? 1.2); G.cam.shake = .4; G.input.rumble(300, .4); G.fx.ring(this.x, this.y + .2, this.z, this.hc, { r: 7, d: .6 }); G.onkeeper?.(this); }
  sleep() { for (const f of this.all()) f.awake = false; this.L.gd?.userData.set(1); }
  life() { return clamp(this.hp / this.max); }
  tick(dt, G) { super.tick(dt, G); if (this.awake) this.L.gd?.userData.set(this.life()); if (this.hp <= 0 && !this.dead && !this.fin) this.end(G); }
  onhit() { const n = this.cuts?.filter((c) => this.hp / this.max <= c).length ?? 0; if (n > this.phase && this.hp > 0) { const G = this.G; this.phase = n; G.audio.sfx('roar', (this.voice ?? 1.2) * 1.2); G.cam.shake = Math.max(G.cam.shake, .5); for (const [r, d] of [[5, .4], [9, .7]]) G.fx.ring(this.x, this.arena.y + .2, this.z, this.hc, { r, d }); this.onphase?.(G); } }
  hurtBy(a, d = 1) { return a.isClone ? this.G.hurtClone(a, d) : this.G.hurtPlayer(d, this.x, this.z); }
  end(G) {
    this.fin = true; G.hz = []; G.shots = []; for (const f of [...G.foes]) if (f.temp && !f.dead) f.die(); for (const f of this.all()) if (!f.dead) f.die(); G.mid = null; G.cancelAnchor(false); G.lat.gd = 1; this.L.gd?.userData.set(0); G.audio.sfx('blast'); G.audio.sfx('win'); G.eng.fx.flash = .5; G.eng.fx.flashC.set(0xffffff); G.cam.shake = .7; G.fx.star(this.x, this.y + this.cy, this.z, this.hc, 9, .28); G.fx.burst(this.x, this.y + 2, this.z, 70, this.hc, { v: 12, s: .13, l: 1.2, g: -4 }); G.fx.gears(this.x, this.y + 2, this.z, 24); for (const [r, d] of [[6, .5], [12, .9]]) G.fx.ring(this.x, this.arena.y + .2, this.z, this.hc, { r, d }); G.closeBoss(this, 1.2, { a0: .6, turn: -.3, r0: 2.2, r1: 2.8 }); G.slowmo(.8, .45); G.heal(9); G.mana(3); if (G.abil.still) G.p.ul = 1; G.onkeeperend?.(this);
  }
}
Object.assign(Keeper.prototype, { tele: Boss.prototype.tele, fan: Boss.prototype.fan });

// ---------- I. a pendulum with a will. It only holds still where it turns, and it turns at both ends ----------
class Pendulum extends Keeper {
  constructor(G, ar, L) {
    super(G, ar, L, { hp: 270, r: 1.25, h: 3.2, cy: 1.7, fly: true, s: 1, dy: 0, cuts: [.66, .33], hc: 0xffc060, voice: .9 }); this.fy = this.y = ar.y; const b = this.b = new THREE.Group(); b.add(mesh(flat([at(cyl(1.25, 1.25, .8, 24, 0xd0a060, .02), 0, 1.7, 0, PI / 2), at(gearGeo(1.42, 18, .4, 6, 0x8a5a34), 0, 1.7, 0), at(cyl(.16, .3, .8, 8, 0x8a5a34), 0, 3.2, 0), at(paint(new THREE.ConeGeometry(.34, .8, 6), 0xf0d8a0), 0, .35, 0, PI)]), met())); this.eye = lit(merge([at(new THREE.CircleGeometry(.5, 20), 0, 1.7, .5), at(new THREE.CircleGeometry(.5, 20), 0, 1.7, -.5, 0, PI)]), 0xffd890, 1); b.add(this.eye); this.halo = lit(at(new THREE.TorusGeometry(1.75, .06, 5, 36), 0, 1.7, 0), 0x8fe4ff, 2.6); b.add(this.halo); this.g.add(b);
    this.rod = mesh(cyl(.09, .09, 1, 6, 0x8a5a34), met()); this.rod.userData.nf = true; G.eng.scene.add(this.rod); L.wheel(...((q) => [q[0], q[1] + 17, q[2]])([ar.x - L.o[0], ar.y - L.o[1], ar.z - L.o[2]]), 2.6, 0, .3); this.place(); }
  end2(s = this.s, dy = this.dy) { const R = this.arena.R - 3.4; return { x: this.arena.x + Math.sin(dy) * R * s, z: this.arena.z + Math.cos(dy) * R * s }; }
  place() { const a = this.arena, R = a.R - 3.4; if (this.st !== 'go') { const e = this.end2(); this.x = e.x; this.z = e.z; } else { const k = smooth(0, 1, clamp(this.t / .62)), e = this.end2(-this.s, this.m.d0 ?? this.dy), f = this.end2(); this.x = lerp(e.x, f.x, k); this.z = lerp(e.z, f.z, k); } const q = Math.hypot(this.x - a.x, this.z - a.z) / R; this.y = this.fy = a.y + .25 + q * q * .8; }
  wait() { return [2.1, 1.7, 1.45][this.phase]; }
  open() { return this.st === 'rest' && this.awake; }
  guard(o) { return this.open() ? 1.15 : o.blast ? .8 : .15; }
  ai(dt, G) {
    if (this.st === 'go') { if (this.t >= .62) { this.set('rest'); this.m.k = 0; G.audio.sfx('tock'); if (this.phase) this.tele({ k: 'disc', r: 2.8, delay: .5, wave: 7.5 + this.phase * 2, shake: .3 }); } return; }
    if (this.t > this.wait() - .75 && !this.m.k) { this.m.k = 1; this.m.n = (this.m.n ?? 0) + 1; this.m.d0 = this.dy; if (this.m.n % 5 === 0 || this.m.tn) { this.dy += .9; this.m.tn = 0; } const f = this.end2(-this.s); this.tele({ k: 'line', yaw: Math.atan2(f.x - this.x, f.z - this.z), r: Math.hypot(f.x - this.x, f.z - this.z) / 2 + .6, w: 1.7, delay: .9, life: .4, dust: 0, snd: 'dash' }); G.audio.sfx('warn', .7); } if (this.t >= this.wait()) { this.s = -this.s; this.set('go'); G.audio.sfx('whoosh', .7); }
  }
  onphase() { this.m.tn = 1; }
  tick(dt, G) { super.tick(dt, G); if (!this.dead) { this.place(); this.show(0); } }
  pose() { const a = this.arena, T = this.G.real, o = this.open(), py = a.y + 17 + (this.zn?.oy ?? 0), y = this.y + 3.4 + (this.zn?.oy ?? 0), dx = this.x - a.x, dz = this.z - a.z, H = py - y; this.b.rotation.y = this.dy; this.b.rotation.x = o ? Math.sin(T * 5) * .05 : 0; this.halo.visible = o; this.halo.scale.setScalar(1 + Math.sin(T * 6) * .04); this.eye.material.color.set(o ? 0x8fe4ff : 0xff8a4a).multiplyScalar(o ? 2.4 : 1.4); const r = this.rod; r.visible = this.g.visible; r.position.set(a.x + dx / 2, (py + y) / 2, a.z + dz / 2); r.scale.y = Math.hypot(dx, dz, H); r.quaternion.setFromUnitVectors(V(0, 1, 0), V(-dx, H, -dz).normalize()); }
  show(dt) { super.show(dt); if (this.rod) this.rod.visible = this.g.visible; }
  free() { this.rod.removeFromParent(); this.rod.geometry.dispose(); }
}

// ---------- II. a spinning top: only a dash takes you through its blades ----------
const R0 = 3.2, R1 = 4.7;
class Top extends Keeper {
  constructor(G, ar, L) {
    super(G, ar, L, { hp: 400, r: 1.1, h: 3.4, cy: 1.5, cuts: [.5], hc: 0xffe070, voice: 1.5, sp: 0 }); const b = this.b = new THREE.Group(), prof = [[0, 0], [.18, .1], [.9, 1.3], [1.15, 1.9], [.9, 2.3], [.3, 2.5], [.2, 3.1], [0, 3.2]].map((q) => new THREE.Vector2(...q)); b.add(mesh(flat([paint(new THREE.LatheGeometry(prof, 12), (x, y) => mixc(0x9a5a34, 0xf0d080, clamp(y / 2.6))), at(gearGeo(1.32, 20, .22, 7, 0xd8a850), 0, 1.9, 0, PI / 2), ...[0, 1, 2, 3].map((i) => at(box(.14, .1, 3.6, 0x8a6a3a, .02), Math.sin(i * PI / 2) * 2.6, .95, Math.cos(i * PI / 2) * 2.6, 0, i * PI / 2))]), met())); this.bl = lit(merge([0, 1, 2, 3].flatMap((i) => { const a = i * PI / 2; return [at(new THREE.BoxGeometry(1.4, .1, .34), Math.sin(a) * 3.95, .95, Math.cos(a) * 3.95, 0, a + PI / 2)]; })), 0xff7a3a, 2.6); this.bl.userData.nf = true; b.add(this.bl); this.rg = lit(merge([new THREE.RingGeometry(R0, R0 + .09, 48), new THREE.RingGeometry(R1 - .09, R1, 48)]).rotateX(-PI / 2), 0xff7a3a, 1.8); this.rg.position.y = .09; this.g.add(b, this.rg); this.eyes = lit(merge([-1, 1].map((s) => at(new THREE.SphereGeometry(.1, 8, 6), s * .3, 1.95, 1.05))), 0xfff0b0, 4); this.g.add(this.eyes); this.a = 0; }
  spin() { return this.awake && this.st === 'spin' && this.t > .7; }
  guard(o) { return this.st === 'tired' ? 1.4 : o.blast ? 1 : Math.hypot(o.x - this.x, o.z - this.z) < R0 + .4 ? 1.1 : .25; }
  ai(dt, G) {
    const a = this.target() ?? G.p, ph = this.phase, q = this.st === 'burst' ? .13 : .26; if (this.st !== 'tired' && Math.floor(this.t / q) !== Math.floor((this.t - dt) / q)) G.audio.sfx('spin', this.st === 'burst' ? 1.6 : 1); if (this.st === 'rest') { if (this.t > .8) this.set('spin'); return; }
    if (this.st === 'spin') { this.yaw = turn(this.yaw, this.dirTo(a), dt * 1.6); if (this.dist(a) > 1.6) { this.wx = Math.sin(this.yaw) * (2.3 + ph); this.wz = Math.cos(this.yaw) * (2.3 + ph); } if (this.t > .7) for (const q of G.actors()) { const d = this.dist(q); if (d > R0 && d < R1 && Math.abs(q.y - this.y) < 1.15) this.hurtBy(q); } if (ph && Math.floor(this.t / 1.7) !== Math.floor((this.t - dt) / 1.7) && this.t > 1.5) this.fan(6, TAU, 6); if (this.t > (ph ? 7.5 : 6)) { this.set('burst'); this.tele({ k: 'disc', r: R0 + .3, delay: 1, life: .16, shake: .4, wave: 9 }); G.audio.sfx('warn', .8); } return; }
    if (this.st === 'burst') { if (this.t > 1.15) this.set('tired'); return; } if (this.t > (ph ? 1.9 : 2.5)) this.set('spin');
  }
  pose(dt) { const on = this.spin(), v = this.st === 'spin' ? 9 : this.st === 'burst' ? 16 : .6; this.sv = lerp(this.sv ?? 0, this.awake ? v : 0, .08); this.a += (dt ?? 0) * this.sv; const b = this.b, w = this.st === 'tired' || !this.awake ? 1 : 0; this.lean = lerp(this.lean ?? 1, w, .1); b.rotation.set(this.lean * .34, this.a, Math.sin(this.a * .5) * .05); this.bl.visible = this.st === 'spin' && this.awake; this.rg.visible = this.bl.visible; this.rg.material.color.set(on ? 0xff5a2a : 0xffb060).multiplyScalar(on ? 2.4 : 1); this.eyes.position.y = -this.lean * .3; }
}

// ---------- III. shields that turn too fast for anyone who lives at the ordinary speed ----------
class Shields extends Keeper {
  constructor(G, ar, L) {
    super(G, ar, L, { hp: 270, r: 1.5, h: 3.6, cy: 1.7, fly: true, cuts: [.5], hc: 0xff8a4a, voice: .8, ga: 0 }); this.fy = this.y = ar.y; const b = this.b = new THREE.Group(); b.add(mesh(flat([at(cyl(.9, .6, .5, 10, 0x6a3a3a), 0, .3, 0), at(cyl(.35, .5, 1, 8, 0xa06a40), 0, .9, 0), at(gearGeo(.8, 13, .3, 5, 0xd8a050), 0, .75, 0, PI / 2), at(cyl(.7, .35, .4, 10, 0xa06a40), 0, 2.75, 0)]), met())); this.co = lit(at(A.jit(new THREE.IcosahedronGeometry(.62, 1), .06, 2), 0, 1.9, 0), 0xff7a3a, 2.4); this.co.userData.nf = false; b.add(this.co); this.g.add(b); this.sh = new THREE.Group(); const P = []; for (let i = 0; i < 6; i++) { const a = .75 + i * (TAU - 1.5) / 5; P.push(at(box(1.62, 3.1, .22, i % 2 ? 0x9a5a48 : 0xb07850, .04, i), Math.sin(a) * 1.95, 1.75, Math.cos(a) * 1.95, 0, a), at(gearGeo(.46, 11, .12, 4, 0xe0b060), Math.sin(a) * 2.1, 1.75, Math.cos(a) * 2.1, 0, a)); } this.sh.add(mesh(flat(P), met())); this.g.add(this.sh); }
  gap(o) { return Math.abs(wrap(Math.atan2(o.x - this.x, o.z - this.z) - this.ga)); }
  guard(o) { return this.gap(o) < .74 ? 1.35 : o.blast ? .45 : 0; }
  ai(dt, G) {
    const a = this.target() ?? G.p, T = this.phase ? 2.6 : 3.2; { const k = Math.floor(this.ga); this.ga += dt * (this.phase ? 5.8 : 4.8); if (Math.floor(this.ga) !== k) G.audio.sfx('cog', k % 6 ? .7 : .45); } if (this.t < T) return; this.set('rest'); const k = this.m.k = ((this.m.k ?? -1) + 1) % 3; if (k === 0) { G.audio.sfx('warn', .9); const y = this.dirTo(a); for (let i = 0; i < 4; i++) this.tele({ k: 'line', yaw: y + i * PI / 2, w: 1, r: this.arena.R / 2 + .5, delay: 1, shake: .15 }); if (this.phase) for (let i = 0; i < 4; i++) this.tele({ k: 'line', yaw: y + PI / 4 + i * PI / 2, w: 1, r: this.arena.R / 2 + .5, delay: 1.75, shake: .15 }); } else if (k === 1) this.fan(this.phase ? 14 : 10, TAU, 6); else for (const q of [a, { x: a.x + 3, z: a.z + 2 }, { x: a.x - 3, z: a.z + 1 }]) this.tele({ k: 'disc', r: 2, delay: 1.05, shake: .2 }, q);
  }
  tick(dt, G) { super.tick(dt, G); if (!this.dead) { this.x = this.hx; this.z = this.hz; } }
  pose(dt) { this.sh.rotation.y = this.ga - this.yaw; const s = 1 + Math.sin(this.G.real * 5) * .07; this.co.scale.set(s, s, s); this.co.rotation.y = this.G.real; }
}

// ---------- IV. a bird made of storm. Down here it is only a target when it has missed; up there, any time ----------
class Bird extends Keeper {
  constructor(G, ar, L) {
    super(G, ar, L, { hp: 360, r: 1.2, h: 2.4, cy: 1.2, vh: 2, fly: true, cuts: [.5], hc: 0xc890ff, voice: 1.7, oa: 0, ph: 0 }); this.fy = this.y = ar.y; this.hy = ar.y; const b = this.b = new THREE.Group(), M = met({ rim: 1.4, side: 2 }); b.add(mesh(flat([at(paint(A.jit(new THREE.IcosahedronGeometry(.8, 1), .08, 5), (x, y) => mixc(0x2a1c4a, 0x9a7ad0, clamp(y * .5 + .5))), 0, 1.1, 0, 0, 0, 0, [.85, .8, 1.5]), at(paint(new THREE.ConeGeometry(.2, .9, 5), 0xf0d8a0), 0, 1.5, 1.75, PI / 2 + .25), at(paint(new THREE.SphereGeometry(.42, 9, 7), 0x5a4088), 0, 1.6, 1.1), ...[-1, 0, 1].map((s) => at(paint(new THREE.ConeGeometry(.22, 1.7, 4), 0x6a50a0), s * .32, 1.05, -1.7, -PI / 2 - .15, 0, 0, [1, 1, .3]))]), M)); b.add(lit(merge([-1, 1].map((s) => at(new THREE.SphereGeometry(.09, 7, 5), s * .22, 1.75, 1.42))), 0xffc0ff, 5)); this.W = [-1, 1].map((s) => { const w = new THREE.Group(), P = []; for (let i = 0; i < 6; i++) P.push(at(paint(A.jit(new THREE.BoxGeometry(1.1 + (i === 5 ? .5 : 0), .07, 1.9 - i * .16), .04, i), (x, y, z) => mixc(0x3a2868, 0xb898e8, clamp(.35 - z * .3 + i * .05))), s * (.5 + i * .62), i * .05, -.1 - i * .17, 0, s * i * .1)); w.add(mesh(flat(P), M)); w.position.set(s * .5, 1.35, .1); b.add(w); return w; }); this.g.add(b); }
  up() { return this.y > this.arena.y + 2.2; }
  guard(o) { return this.st === 'down' ? 1.35 : o.mag ? .7 : 1.1; }
  onhit(o, k) { super.onhit(o, k); if (this.up() && !o.mag && !o.soft && this.st !== 'down') { this.set('down'); this.t = -1.3; const G = this.G; G.audio.sfx('slam'); G.cam.shake = Math.max(G.cam.shake, .5); G.fx.star(this.x, this.y + 1, this.z, this.hc, 5, .2); G.ev?.('swat'); G.hz = G.hz.filter((h) => h.own !== this.id || h.t >= h.delay); } }
  ai(dt, G) {
    const a = this.target() ?? G.p, ar = this.arena, R = ar.R * .68; if (this.st === 'rest') { this.fy = ar.y + 6; if (this.t > 1.2) { this.oa = Math.atan2(this.x - ar.x, this.z - ar.z); this.set('orbit'); } return; }
    if (this.st === 'orbit') { this.oa += dt * .75; const x = ar.x + Math.sin(this.oa) * R, z = ar.z + Math.cos(this.oa) * R; this.wx = (x - this.x) * 3; this.wz = (z - this.z) * 3; this.yaw = turn(this.yaw, this.dirTo(a), dt * 4); this.fy = ar.y + 5.6; const n = Math.floor(this.t / 1.7), n0 = Math.floor((this.t - dt) / 1.7); if (n !== n0 && n > 0 && n < 3) this.fan(this.phase ? 5 : 3, .8, 8.5); if (this.t > 5.4) { this.m.d = this.phase ? 2 : 1; this.aim(a); } return; }
    if (this.st === 'aim') { if (this.t > 1.05) { this.set('dive'); this.m.x = this.x; this.m.z = this.z; } return; }
    if (this.st === 'dive') { const k = clamp(this.t / .6), e = this.m; this.x = lerp(e.x, e.tx, k); this.z = lerp(e.z, e.tz, k); this.y = this.fy = ar.y + .3 + (1 - Math.sin(k * PI)) * (k < .5 ? 5 : .2); G.gust = 1; if (k >= 1) { if (--this.m.d > 0) { this.aim(a); return; } this.set('down'); G.audio.sfx('slam', .8); G.fx.dust(this.x, ar.y, this.z, 14, 0xd8c8f0, 6); } return; }
    if (this.st === 'down') { this.fy = ar.y; this.y += (ar.y - this.y) * Math.min(1, dt * 9); if (this.t > (this.phase ? 1.8 : 2.4)) { this.oa = Math.atan2(this.x - ar.x, this.z - ar.z); this.set('orbit'); G.fx.ring(this.x, ar.y + .2, this.z, this.hc, { r: 5, d: .5 }); } }
  }
  aim(a) { const ar = this.arena; let y = this.dirTo(a); const L = ar.R * 1.5, ex = this.x + Math.sin(y) * L, ez = this.z + Math.cos(y) * L, l = Math.hypot(ex - ar.x, ez - ar.z), m = ar.R - 2.4, k = l > m ? m / l : 1; this.m.tx = ar.x + (ex - ar.x) * k; this.m.tz = ar.z + (ez - ar.z) * k; y = Math.atan2(this.m.tx - this.x, this.m.tz - this.z); this.yaw = y; this.set('aim'); this.tele({ k: 'line', yaw: y, r: Math.hypot(this.m.tx - this.x, this.m.tz - this.z) / 2 + .8, w: 1.6, delay: 1.2, life: .42, dust: 0, snd: 'dash' }); this.G.audio.sfx('warn', 1.3); }
  pose(dt) { const s = this.st, d = s === 'down', v = s === 'dive' ? 0 : d ? 5 : 4.2; { const k = Math.floor(this.ph / TAU); this.ph += (dt ?? 0) * v; if (this.awake && Math.floor(this.ph / TAU) !== k) this.G.audio.sfx('flap', d ? 1.5 : 1); } const f = s === 'dive' ? -.95 : s === 'aim' ? .75 : d ? -.35 + Math.sin(this.ph * 2) * .12 : this.awake ? Math.sin(this.ph) * .6 : -1.05; this.W.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * f; w.rotation.y = s === 'dive' ? (i ? 1 : -1) * .6 : 0; }); this.b.rotation.x = s === 'dive' ? .45 : s === 'aim' ? -.4 : d ? .2 : 0; this.b.rotation.z = d ? Math.sin(this.ph) * .1 : 0; this.b.position.y = this.awake && !d ? Math.sin(this.ph) * -.15 : -.25; }
}

// ---------- V. three of the same face. Only one of them casts a shadow ----------
class Image extends Foe {
  constructor(G, x, y, z, o) { super(G, x, y, z, { hp: 1, r: .8, h: 2.6, cy: 1.4, vh: 1.6, see: 60, fly: true, temp: true, kind: 'image', vo: 'k4', ...o }); this.fy = y; this.rig = new Rig({ cape: 'white', weapon: 'sword', eye: 0xdff0ff, shadow: false }); this.rig.g.scale.setScalar(1.45); this.g.add(this.rig.g); this.vel = V(0, 0, 0); this.awake = true; }
  guard(o) { return 0; }
  blocked(o) { this.pop(o.blast); }
  pop(quiet) { const G = this.G; if (this.dead) return; G.audio.sfx('shatter'); G.fx.burst(this.x, this.y + 1.5, this.z, 40, 0xbfe0ff, { v: 9, s: .12, l: .9 }); G.fx.star(this.x, this.y + 1.5, this.z, 0xcfe4ff, 5, .2); if (!quiet) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; G.shots.push({ x: this.x, y: this.y + 1, z: this.z, vx: Math.sin(a) * 6.5, vy: 0, vz: Math.cos(a) * 6.5, t: -.25, l: 2, own: this.id, home: .4, s: .26, c: 0xbfd8ff }); } else G.ev?.('unmask'); this.dead = true; this.dT = 0; this.show(0); }
  die() { if (!this.dead) this.pop(true); }
  ai() { } pose(dt) { this.rig.tick(this.an ?? { a: 'guard' }, dt || .016, this.vel); } free() { this.rig.dispose(); }
}
class Mirrors extends Keeper {
  constructor(G, ar, L) { super(G, ar, L, { hp: 420, r: .85, h: 2.6, cy: 1.4, vh: 1.6, fly: true, cuts: [.5], hc: 0xbfd8ff, voice: 1.8, sl: 0, w0: 0, n: 0 }); this.fy = ar.y; this.rig = new Rig({ cape: 'white', weapon: 'sword', eye: 0xdff0ff, shadow: true }); this.rig.g.scale.setScalar(1.45); this.g.add(this.rig.g); }
  focus() { return null; }
  fakes() { return this.G.foes.filter((f) => f.kind === 'image' && !f.dead); }
  slot(i) { const a = i * TAU / 3 + this.w0; return [this.arena.x + Math.sin(a) * 5, this.arena.z + Math.cos(a) * 5]; }
  begin(G) { this.mix(G); }
  mix(G) { for (const f of this.fakes()) { f.dead = true; f.show(0); } this.n++; this.sl = (this.n * 7 + Math.floor(this.hp)) % 3; this.w0 = this.n * 1.3; this.m.h = this.hp; this.set('mix'); for (let i = 0, k = 0; i < 3; i++) if (i !== this.sl) { const f = new Image(G, this.x, this.arena.y, this.z, { sl: i, hx: this.x, hz: this.z }); f.zn = this.zn; f.cd = k++ ? 2.4 : 1; } this.cd = 1.7; G.audio.sfx('clone'); G.fx.burst(this.x, this.y + 1.5, this.z, 30, 0xdff0ff, { v: 6, g: 0 }); }
  guard(o) { return this.st === 'mix' ? .3 : o.blast ? 1.2 : 1; }
  onhit(o, k) { super.onhit(o, k); if (this.st === 'walk') { this.stun = Math.max(this.stun, .18); if (this.m.h - this.hp > (this.phase ? 55 : 70)) this.m.go = 1; } }
  act(f, dt, G) { // the images and the real one move and strike alike
    const a = this.target() ?? G.p, d = f.dist(a), y = f.dirTo(a); f.cd -= f === this ? 0 : dt; f.wx = f.wz = 0; if (f.hit > 0) { f.hit -= dt; f.an = { a: f.hit > .32 ? 'guard' : 'hit', at: 1 - Math.max(0, f.hit) / .32, ai: 0 }; return; } f.yaw = turn(f.yaw, y, dt * 5); if (d > 3) { f.wx = Math.sin(f.yaw) * (this.phase ? 3.6 : 2.9); f.wz = Math.cos(f.yaw) * (this.phase ? 3.6 : 2.9); f.an = { a: 'run', v: 2.4 }; } else { f.an = { a: 'guard' }; if (f.cd <= 0) { f.hit = 1.1; f.cd = 2.7 + (f.sl ?? 0) * .4; G.addHz({ k: 'sector', x: f.x, y: this.arena.y, z: f.z, yaw: f.yaw, half: 1, r: 3.9, delay: .85, life: .14, own: f.id, c: 0xbfd8ff, shake: .2 }); G.audio.sfx('warn', 1.4, f); } }
  }
  ai(dt, G) {
    const F = this.fakes(); if (this.st === 'mix') { const k = clamp(this.t / 1.5), q = (1 - smooth(0, 1, k)) * 7; for (const f of [this, ...F]) { const i = f === this ? this.sl : f.sl, a = i * TAU / 3 + this.w0 + q, r = lerp(1.2, 5, smooth(0, .5, k)); f.x = this.arena.x + Math.sin(a) * r; f.z = this.arena.z + Math.cos(a) * r; f.yaw = a + PI / 2; f.an = { a: 'run', v: 4 }; } if (k >= 1) this.set('walk'); return; }
    if (this.st === 'rest') { this.set('mix'); return; } for (const f of [this, ...F]) this.act(f, dt, G); if (this.m.go || this.t > 11 || (!F.length && this.t > 7)) { this.m.go = 0; this.mix(G); }
  }
  tick(dt, G) { super.tick(dt, G); if (!this.dead && this.awake && this.st === 'walk' && Math.random() < .12) G.fx.spawn({ x: this.x + (Math.random() - .5), y: this.arena.y + .1, z: this.z + (Math.random() - .5), vy: .7, c: 0xffd890, l: .8, s: .045 }); }
  pose(dt) { this.rig.tick(this.stun > 0 ? { a: 'hurt' } : this.awake ? this.an ?? { a: 'guard' } : { a: 'sad' }, dt || .016, this.vel); } free() { this.rig.dispose(); }
}

// ---------- VI. one heart in three pieces. They mend each other, so all three must lie still at once ----------
const LIE = 8, KC = [0xff7a4a, 0x7fe0ff, 0xffd070];
class Heart extends Keeper {
  constructor(G, ar, L, i = 0, first = null) { super(G, ar, L, { hp: 135, r: 1, h: 2.6, cy: 1.5, vh: 2, fly: true, hc: KC[i], voice: .7 + i * .3, i, dn: 0, oa: i * TAU / 3 }); this.fy = ar.y + .4; this.one = first ?? this; if (!first) this.sib = [this]; else first.sib.push(this); this.x = ar.x + Math.sin(this.oa) * 5.5; this.z = ar.z + Math.cos(this.oa) * 5.5; this.hx = this.x; this.hz = this.z; this.y = this.fy; const b = this.b = new THREE.Group(); this.co = lit(at(A.jit(new THREE.OctahedronGeometry(.72, 0), .1, i + 2), 0, 1.5, 0, 0, 0, 0, [.8, 1.3, .8]), KC[i], 2.2); this.co.userData.nf = false; this.rn = [0, 1].map((q) => { const m = mesh(gearGeo(1.15 + q * .28, 16, .1, 3, 0xb08a50), met()); m.position.y = 1.5; b.add(m); return m; }); b.add(this.co); this.g.add(b); this.ln = lit(new THREE.BoxGeometry(.06, .06, 1), 0xffd890, 2); this.ln.visible = false; this.ln.frustumCulled = false; G.eng.scene.add(this.ln); }
  all() { return this.one.sib; } focus() { return this.all().filter((f) => !(f.dn > 0)).sort((a, b) => a.dist(this.G.p) - b.dist(this.G.p))[0] ?? this; }
  life() { const A = this.all(); return A.reduce((s, f) => s + (f.dn > 0 ? 0 : f.hp), 0) / (this.max * A.length); }
  hurt(o) { if (!(this.dn > 0)) super.hurt(o); }
  onhit() { }
  tick(dt, G) {
    if (this.dn > 0 && !this.dead) { const n = Math.ceil(this.dn * 2); this.dn -= dt; this.y += (this.arena.y - .5 - this.y) * Math.min(1, dt * 5); if (Math.ceil(this.dn * 2) !== n) G.fx.ring(this.x, this.arena.y + .12, this.z, this.hc, { r: .6 + this.dn * .35, d: .45, w: .08 }); if (this.dn <= 0) { this.dn = 0; this.hp = this.max * .55; this.cd = 1; G.audio.sfx('clone'); G.fx.column(this.x, this.arena.y, this.z, this.hc, 24); } this.show(dt); return; }
    if (this.hp <= 0 && !this.dead) { this.hp = 0; this.dn = LIE; this.fz = 0; this.stun = 0; G.hz = G.hz.filter((h) => h.own !== this.id || h.t >= h.delay); G.audio.sfx('break', .8); G.fx.gears(this.x, this.y + 1.5, this.z, 14); G.fx.star(this.x, this.y + 1.5, this.z, this.hc, 6, .2); G.cam.shake = Math.max(G.cam.shake, .4); if (this.all().every((f) => f.dn > 0)) this.one.end(G); this.show(dt); return; }
    if (this.dead) { Foe.prototype.tick.call(this, dt, G); return; } super.tick(dt, G); if (this.awake) { const k = Math.floor(G.real / (.9 + this.i * .22)); if (k !== this.bt) G.audio.sfx('lub', .8 + this.i * .25); this.bt = k; }
  }
  end(G) { if (this.fin || this.one !== this) return; super.end(G); for (const f of this.all()) f.fin = true; }
  ai(dt, G) {
    const ar = this.arena, a = this.target() ?? G.p; this.oa += dt * .28; this.fy = ar.y + .4; const x = ar.x + Math.sin(this.oa) * 5.5, z = ar.z + Math.cos(this.oa) * 5.5; this.wx = (x - this.x) * 2; this.wz = (z - this.z) * 2; this.yaw = this.dirTo(a); if (this.st === 'rest') { this.cd = 1.2 + this.i * 1.3; this.set('live'); return; } if (this.cd > 0) return; const hard = this.all().filter((f) => f.dn > 0).length; this.cd = 4.2 - hard * .7;
    if (this.i === 0) { G.audio.sfx('warn', .7); for (const s of hard ? [-.35, .35] : [0]) this.tele({ k: 'line', yaw: this.yaw + s, w: 1.1, r: 8, delay: .95, shake: .2 }); } else if (this.i === 1) this.fan(3 + hard * 2, .9, 7.5, .3); else for (let i = 0; i < 2 + hard; i++) this.tele({ k: 'disc', r: 2, delay: 1 + i * .3, shake: .15 }, i ? { x: a.x + Math.sin(i * 2.4) * 2.8, z: a.z + Math.cos(i * 2.4) * 2.8 } : a);
  }
  show(dt) { super.show(dt); const m = this.ln; if (!m) return; const A = this.all(), t = A[(A.indexOf(this) + 1) % A.length]; m.visible = this.awake && !this.dead && !(this.dn > 0) && !(t.dn > 0) && t !== this && this.g.visible; if (m.visible) { const p = [this.x, this.y + 1.5, this.z], q = [t.x, t.y + 1.5, t.z]; m.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); m.scale.z = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); m.lookAt(...q); } }
  pose() { const T = this.G.real, d = this.dn > 0, k = d ? .25 : 1; this.rn.forEach((m, i) => m.rotation.set(d ? PI / 2 : T * (.9 + i * .4), T * (.5 - i * .9) * k, 0)); this.co.scale.setScalar(d ? .55 : 1 + Math.max(0, Math.sin(T * 3 + this.i)) ** 6 * .16); this.co.material.color.set(this.hc).multiplyScalar(d ? .35 : 2.2); this.b.position.y = d ? 0 : Math.sin(T * 1.7 + this.i * 2) * .16; }
  free() { this.ln.removeFromParent(); this.ln.geometry.dispose(); }
}
const make = (K) => (G, ar, L) => [new K(G, ar, L)];
export const KEEPERS = [make(Pendulum), make(Top), make(Shields), make(Bird), make(Mirrors), (G, ar, L) => { const a = new Heart(G, ar, L, 0); return [a, new Heart(G, ar, L, 1, a), new Heart(G, ar, L, 2, a)]; }];
