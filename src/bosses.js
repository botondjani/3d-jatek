// Six memories. Their moves follow fixed sequences, so a loop can learn them.
import * as A from './art.js';
import { Foe, Eater } from './enemies.js';
import { Rig, CAPES } from './hero.js';
import { wrap, turn } from './game.js';
const { THREE, V, C, lerp, clamp, smooth, at, merge, paint, mesh, cyl, gearGeo } = A; const PI = Math.PI;
const met = () => A.mat({ rim: .9, metalness: .5, roughness: .4 });

// move = { d: length, ev: [[time, fn(b, G, target)]], an: t => rig state, face: time until which it keeps turning, go: speed while t<until }
const hit = (a, b, i = 0, fin) => (t) => t < a ? { a: fin ? 'raise' : 'guard' } : t < b ? { a: 'hit', at: (t - a) / (b - a), ai: i, fin } : { a: 'idle' };
const M = {
  sweep: { d: 1.35, face: .4, go: [0, .45, 3], an: hit(.62, 1.05, 0), ev: [[.05, (b) => b.tele({ k: 'sector', yaw: b.yaw, half: 1.25, r: b.rch, delay: .72 })]] },
  sweep2: { d: 1.2, face: .3, an: hit(.5, .9, 1), ev: [[.05, (b) => b.tele({ k: 'sector', yaw: b.yaw, half: 1.25, r: b.rch, delay: .56 })]] },
  slam: { d: 1.75, face: .55, an: hit(.75, 1.15, 2, true), ev: [[.05, (b, G, a) => b.tele({ k: 'disc', r: 3, delay: .9, shake: .4, wave: b.phase > 0 ? 11 : 8, up: 2 }, b.ahead(2.6))]] },
  wave: { d: 1.6, face: .4, an: hit(.6, 1, 2, true), ev: [[0, (b) => b.tele({ k: 'disc', r: 2.6, delay: .75, wave: b.arena.R * .98, shake: .45 })]] },
  wave2: { d: 2.4, face: .3, an: (t) => hit(.6, 1, 2, true)(t > 1.1 ? t - .8 : t), ev: [[0, (b) => b.tele({ k: 'disc', r: 2.6, delay: .75, wave: b.arena.R * .98, shake: .45 })], [.85, (b) => b.tele({ k: 'disc', r: 2.6, delay: .75, wave: b.arena.R * .98, shake: .45 })]] },
  rain: { d: 2.6, face: 2.6, an: () => ({ a: 'raise' }), ev: [0, .32, .64, .96, 1.28, 1.6].map((t, i) => [t, (b, G) => { const q = i % 3 === 2 && G.clones.find((k) => !k.dead) || G.p; b.tele({ k: 'disc', r: 2.1, delay: .85, shake: .15, life: .16 }, { x: q.x + (q.vx ?? 0) * .3, z: q.z + (q.vz ?? 0) * .3 }); }]) },
  ringfire: { d: 1.5, face: 1.5, an: () => ({ a: 'raise' }), ev: [[.55, (b) => b.fan(14, PI * 2, 6.5)]] },
  volley: { d: 1.7, face: 1.7, an: () => ({ a: 'point' }), ev: [.45, .75, 1.05].map((t) => [t, (b) => b.fan(3, .5, 11, .35)]) },
  thrust: { d: 1.25, face: .5, an: (t) => t < .62 ? { a: 'guard' } : t < .85 ? { a: 'dash' } : { a: 'land' }, ev: [[.05, (b) => b.line(9, 1.1, .6)], [.62, (b) => b.rush(9, .2)]] },
  triple: { d: 2.35, face: 0, an: (t) => { const q = t % .7; return q < .42 ? { a: 'guard' } : { a: 'dash' }; }, ev: [0, .7, 1.4].flatMap((t) => [[t, (b, G, a) => { b.yaw = b.dirTo(a); b.line(8, 1, .42); }], [t + .44, (b) => b.rush(8, .17)]]) },
  charge: { d: 1.9, face: .65, an: (t) => t < .85 ? { a: 'guard' } : t < 1.5 ? { a: 'run', v: 15 } : { a: 'land' }, ev: [[.1, (b) => b.line(15, 1.5, .75)], [.85, (b) => { b.m.ch = .62; }]] },
  pose: { d: 2.2, face: 0, an: () => ({ a: 'raise' }), ev: [] }, kneel: { d: 2.7, face: 0, an: () => ({ a: 'kneel' }), ev: [] }, wait: { d: .8, face: .8, an: () => ({ a: 'idle' }), ev: [] },
  crossf: { d: 1.9, face: 0, an: () => ({ a: 'raise' }), ev: [[0, (b, G, a) => { const y = b.dirTo(a); for (let i = 0; i < 4; i++) b.tele({ k: 'line', yaw: y + i * PI / 2, w: 1, r: b.arena.R / 2 + 1, delay: .85, shake: .15 }); }], [.7, (b, G, a) => { const y = b.dirTo(a) + PI / 4; for (let i = 0; i < 4; i++) b.tele({ k: 'line', yaw: y + i * PI / 2, w: 1, r: b.arena.R / 2 + 1, delay: .85, shake: .15 }); }]] },
  summon: { d: 1.4, face: 1.4, an: () => ({ a: 'raise' }), ev: [[.6, (b, G) => { if (G.foes.filter((f) => f.kind === 'eater' && !f.dead && f !== b).length < 2) for (const s of [-1, 1]) { const e = new Eater(G, b.arena.x + s * 8, b.arena.y, b.arena.z, { hp: 22 }); e.awake = true; e.temp = true; G.fx.column(e.x, e.y, e.z, 0xc070ff, 20); } }]] },
  gaze: { d: 2.4, face: 2.4, an: () => ({ a: 'hands' }), ev: [.5, .9, 1.3, 1.7].map((t) => [t, (b) => b.fan(5, 1.5, 6.5, .7)]) },
  hands: { d: 2.5, face: 2.5, an: () => ({ a: 'hands' }), ev: [0, .5, 1, 1.5].map((t) => [t, (b, G, a) => { for (let i = 0; i < 3; i++) { const q = i * 2.1 + t * 2, r = i ? 3.4 : 0; b.tele({ k: 'disc', r: 1.7, delay: .9, c: 0xbfd8ff }, { x: a.x + Math.sin(q) * r, z: a.z + Math.cos(q) * r }); } }]) },
};

export class Boss extends Foe {
  constructor(G, ar, o) { super(G, ar.x, ar.y, ar.z - ar.R * .45, { boss: true, see: 0, mass: 9, r: 1.05, h: 3.6, cy: 1.9, vh: 2.2, rch: 5.2, phase: 0, si: 0, mv: 'wait', mt: 0, ...o }); this.arena = ar; this.y = ar.y; this.vel = V(0, 0, 0); this.kind = 'boss'; this.hc = o.hc ?? 0xff5a3a; }
  tele(o, at = this) { return this.G.addHz({ x: at.x, y: this.arena.y, z: at.z, c: this.hc, own: this.id, ...o }); }
  ahead(d) { return { x: this.x + Math.sin(this.yaw) * d, z: this.z + Math.cos(this.yaw) * d }; }
  line(len, w, delay) { this.tele({ k: 'line', yaw: this.yaw, r: len / 2 + .5, w, delay, life: .2, dust: 0 }); }
  rush(len, t) { this.m.ru = t; this.m.rv = len / t; this.G.audio.sfx('dash'); }
  fan(n, spread, sp, home = 0) { const G = this.G, a = this.target() ?? G.p, y0 = this.dirTo(a); for (let i = 0; i < n; i++) { const y = y0 + (n > 1 ? (i / (spread > 6 ? n : n - 1) - .5) * spread : 0), y1 = this.y + this.cy; const d = Math.max(3, this.dist(a)); G.shots.push({ x: this.x + Math.sin(y) * 1.2, y: y1, z: this.z + Math.cos(y) * 1.2, vx: Math.sin(y) * sp, vy: (this.arena.y + 1 - y1) / (d / sp), vz: Math.cos(y) * sp, t: 0, l: 3.4, own: this.id, home, s: .3, c: this.hc }); } G.audio.sfx('shot'); }
  start(G) { G.boss = this; this.awake = true; this.set('move'); this.mv = 'wait'; this.si = 0; G.audio.sfx('roar', this.voice ?? 1); G.cam.shake = .5; G.input.rumble(400, .5); this.stun = Math.max(this.stun, .01); if (G.closeBoss(this, 1.15, { a0: .42, turn: -.3 })) G.slowmo(.8, .45); G.fx.ring(this.x, this.y + .2, this.z, this.hc, { r: 8, d: .7 }); }
  next(G) { const s = this.seq[Math.min(this.phase, this.seq.length - 1)]; this.mv = s[this.si++ % s.length]; this.set('move'); this.m.f = 0; const m = M[this.mv]; if (m.face !== undefined && m.d < 2.5 && !['pose', 'kneel', 'wait'].includes(this.mv)) G.audio.sfx('warn', this.voice ?? 1); this.onmove?.(G); }
  rate() { return (this.sp ?? 1) * (this.ease ?? 1) * (this.G.ng ? 1.15 : 1); }
  ai(dt, G) {
    const a = this.target() ?? G.p; if (this.hp <= 0) return; if (this.st === 'move') {
      const m = M[this.mv], r = this.rate(), pend = this.m.f ? this.mt : -1, now = this.mt = this.m.f ? this.mt + dt * r : 0; this.m.f = 1; if (now < m.face) this.yaw = turn(this.yaw, this.dirTo(a), dt * (this.ts ?? 4)); for (const [t, fn] of m.ev) if (t > pend && t <= now) { const n0 = G.hz.length; fn(this, G, a); if (r !== 1) for (const h of G.hz.slice(n0)) h.delay /= r; } if (m.go && now > m.go[0] && now < m.go[1] && this.dist(a) > 3) this.walk(this.yaw, m.go[2]); if (now >= m.d) { this.set('walk'); this.m.w = 0; }
    } else { const d = this.dist(a), y = this.dirTo(a); this.yaw = turn(this.yaw, y, dt * (this.ts ?? 4)); const near = this.keep ?? 4.2; if (d > near) this.walk(this.yaw, this.ws ?? 4.4); if (this.t > (this.gap ?? .55) * .75 && (d < near + 2.5 || this.t > 1.9)) this.next(G); }
    if (this.m.ru > 0) { this.m.ru -= dt; this.wx = Math.sin(this.yaw) * this.m.rv; this.wz = Math.cos(this.yaw) * this.m.rv; } if (this.m.ch > 0) { this.m.ch -= dt; this.wx = Math.sin(this.yaw) * 24; this.wz = Math.cos(this.yaw) * 24; }
  }
  // the last seconds: it kneels, light breaks out of it, then it bursts
  tick(dt, G) { const ox = this.x, oz = this.z; super.tick(dt, G); if (this._fall >= 0 && this.dead) { this.fl -= dt; this.flash(); const f = this._fall += dt; if (f < 1) { this.g.visible = true; const j = f * .07; this.g.position.set(this.x + Math.sin(G.real * 71) * j, this.y, this.z + Math.cos(G.real * 83) * j); this.pose(dt); if (Math.random() < .3 + f * .6) { const a = Math.random() * 6.28; G.fx.streaks(this.x, this.y + this.cy * (.5 + Math.random()), this.z, Math.sin(a), Math.cos(a), 3, this.hc, { v: 9 + f * 9, wide: .2, s: .04 + f * .03, l: .5 }); } } else { this._fall = -1; this.g.visible = false; G.audio.sfx('blast'); G.audio.sfx('win'); G.eng.fx.flash = .8; G.eng.fx.flashC.set(0xffffff); G.cam.shake = .9; G.fx.star(this.x, this.y + this.cy, this.z, this.hc, 11, .3); G.fx.burst(this.x, this.y + 2, this.z, 90, this.hc, { v: 14, s: .14, l: 1.4, g: -4 }); G.fx.gears(this.x, this.y + 2, this.z, 30); for (const [r, d] of [[7, .5], [14, .9]]) G.fx.ring(this.x, this.y + .2, this.z, this.hc, { r, d }); G.fx.dust(this.x, this.y, this.z, 30, this.hc, 13); } } if (dt > 0) this.vel.set((this.x - ox) / dt, this.vy, (this.z - oz) / dt); const d = G.lvl?.dial; if (d && this.awake) d.userData.set(clamp(this.hp / this.max)); this.mind?.(dt, G); if (this.hp <= 0 && !this.dead && !this.fin) this.end(G); }
  onhit(o, k) { const n = this.cuts?.filter((c) => this.hp / this.max <= c).length ?? 0; if (n > this.phase && this.hp > 0) return this.nextPhase(n); if (this.stun > 0 || this.hp <= 0) return; this.m.po = (this.m.po ?? 0) + o.dmg * k; if (this.m.po > this.max * .15) this.stagger(); }
  stagger() { // enough blows in a row and it loses its footing
    const G = this.G; this.m = { ...this.m, po: 0, ru: 0, ch: 0 }; this.stun = 1.7; this.set('walk'); G.hz = G.hz.filter((h) => h.own !== this.id || h.t >= h.delay); G.mana(.5); G.audio.sfx('roar', (this.voice ?? 1) * 1.4); G.audio.sfx('slam'); G.fx.ring(this.x, this.y + .2, this.z, 0xffe0a0, { r: 6, d: .5 }); G.fx.star(this.x, this.y + this.cy, this.z, 0xffe0a0, 5, .18); G.fx.dust(this.x, this.y, this.z, 18, 0xffe0b0, 8); G.cam.shake = Math.max(G.cam.shake, .5); G.hitstop(.1); G.ev?.('stagger');
  }
  nextPhase(n) { const G = this.G; this.phase = n; this.si = 0; this.stun = 1.2; this.set('walk'); this.m = { ...this.m, ru: 0, ch: 0 }; G.hz = G.hz.filter((h) => h.own !== this.id); G.cancelAnchor(false); G.eng.fx.flash = .5; G.eng.fx.flashC.set(this.hc); G.cam.shake = .85; G.hitstop(.14); G.audio.sfx('roar', (this.voice ?? 1) * 1.15); G.audio.sfx('slam'); for (const [r, d] of [[6, .45], [10, .7], [15, 1]]) G.fx.ring(this.x, this.y + .2 + r * .01, this.z, this.hc, { r, d }); G.fx.star(this.x, this.y + this.cy, this.z, this.hc, 6, .16); G.fx.dust(this.x, this.y, this.z, 26, this.hc, 11); for (let i = 0; i < 4; i++) G.fx.streaks(this.x, this.y + this.cy, this.z, Math.sin(i * 1.57), Math.cos(i * 1.57), 8, this.hc, { v: 18, s: .055, l: .6 }); if (G.closeBoss(this, 1.25, { a0: -.5, turn: .35, r0: 2.8, r1: 1.6 })) G.slowmo(.75, .4); this.onphase?.(n, G); G.ev?.('phase'); }
  end(G) { this.fin = true; G.hz = []; G.shots = []; for (const f of G.foes) if (f.temp && !f.dead) f.die(); this.die(); G.boss = null; G.audio.sfx('roar', (this.voice ?? 1) * .7); G.eng.fx.flash = .45; G.eng.fx.flashC.set(0xffffff); G.hitstop(.2); G.cam.shake = .7; G.zoom = null; G.closeBoss(this, 1.9, { a0: .75, turn: -.35, r0: 1.9, r1: 2.8, low: .6 }); G.slowmo(1.1, .5); this._fall = 0; G.cancelAnchor(false); G.lvl.dial?.userData.set(0); G.onboss?.(this); }
  look(o, k) { this.rig = new Rig({ shadow: true, ...o }); this.rig.g.scale.setScalar(k); this.g.add(this.rig.g); this.sc = k; for (const w of [...this.rig.Hr.children, ...this.rig.Hl.children]) w.castShadow = false; return this.rig; }
  pose(dt) { if (!this.rig) return; const m = M[this.mv]; let s; if (this.stun > 0 || this.hp <= 0) s = { a: this.dead || this.stun > .9 ? 'kneel' : 'hurt' }; else if (!this.awake) s = { a: this.rest ?? 'sad' }; else if (this.st === 'move') s = m.an((this.mt ?? 0)); else s = { a: 'run', v: Math.hypot(this.wx, this.wz) / this.sc * 1.2 }; if (s.a === 'run' && !(s.v > .5)) s = { a: 'guard' }; this.rig.tick(s, dt || .016, this.vel); }
  free() { this.rig?.dispose(); for (const r of this.er ?? []) r.dispose?.(); }
}

class Command extends Boss { // I. order: resists one sword, breaks under two
  constructor(G, ar) { super(G, ar, { hp: 820, voice: .8, hc: 0xffb45a, cuts: [.5], ws: 3.2, sp: .74, gap: .8 }); this.seq = [['sweep', 'slam', 'rain', 'kneel'], ['wave', 'sweep', 'sweep2', 'rain', 'slam', 'kneel']]; const r = this.look({ cape: 'order', weapon: 'minute', eye: 0xffb45a }, 1.95); r.hd.children.forEach((c) => { c.visible = false; }); const prof = [[0, .46], [.12, .44], [.19, .3], [.23, .05], [.36, -.12]].map((q) => new THREE.Vector2(...q)), b = mesh(paint(new THREE.LatheGeometry(prof, 12), 0xe8b45a), A.mat({ side: 2, rim: .9, metalness: .5, roughness: .35 })); const e = new THREE.Mesh(merge([-1, 1].map((s) => at(new THREE.SphereGeometry(.035, 6, 5), s * .09, .12, .23))), A.glow(0xffe0a0, 5)); r.hd.add(b, e); this.bell = b; r.setWeapon('dual'); r.Hl.clear(); }
  guard(o) { if (o.blast) return 1; if (o.src !== 'p' && o.src !== 'shot') { this.m.open = 4; return 1; } return this.m.open > 0 || this.mv === 'kneel' && this.st === 'move' || o.shot ? 1 : .2; }
  mind(dt, G) { const o = this.m.open ?? 0; if (o > 0) { this.m.open = o - dt; if (Math.random() < .4) G.fx.spawn({ x: this.x + (Math.random() - .5) * 2, y: this.y + Math.random() * 3.4, z: this.z + (Math.random() - .5) * 2, vy: 1.5, c: 0x8fe4ff, l: .6, s: .07 }); } }
}
class Pride extends Boss { // II. never lets you see its back
  constructor(G, ar) { super(G, ar, { hp: 1200, voice: 1.3, hc: 0xffe070, cuts: [.55], ts: 5, keep: 3.8 }); this.seq = [['thrust', 'sweep', 'volley', 'pose'], ['triple', 'crossf', 'sweep', 'sweep2', 'volley', 'pose']]; const r = this.look({ cape: 'gold', weapon: 'sword', eye: 0xfff0b0 }, 1.85); const h = mesh(paint(gearGeo(.62, 18, .05, 9), 0xffd070), met()); h.position.set(0, .3, -.3); r.hd.add(h); this.halo = h; }
  bias(a) { const l = this.hl.at(-1); return l && this.G.t - l.t < .6 && (a.isClone ? a.id : 'p') === l.s ? -8 : 0; } // turns to whoever dares
  guard(o) { if (o.blast) return 1.2; const a = Math.abs(wrap(Math.atan2(o.x - this.x, o.z - this.z) - this.yaw)); return this.stun > 0 ? 1.4 : a > 1.5 ? 1.35 : this.mv === 'pose' && this.st === 'move' ? .55 : 0; }
  blocked(o) { this.hl.push({ s: o.src, t: this.G.t }); if (this.st === 'walk' && this.dist(o) < 4.5) { this.mv = 'sweep2'; this.set('move'); this.m.f = 0; } this.G.ev?.('front'); }
  mind(dt) { this.halo.rotation.z += dt * (this.st === 'move' ? 3 : .6); }
}
class Wrath extends Boss { // III. keeps getting faster until it hits something harder than itself
  constructor(G, ar, L) { super(G, ar, { hp: 1550, voice: .6, hc: 0xff6a20, cuts: [.6, .28], ts: 3.2, keep: 4.6, rch: 6 }); this.L = L; this.seq = [['charge', 'sweep', 'slam'], ['charge', 'wave', 'sweep', 'sweep2', 'charge', 'slam'], ['charge', 'wave2', 'charge', 'sweep', 'sweep2', 'slam']]; const r = this.look({ cape: 'ember', weapon: 'scythe', eye: 0xff7a20, hemK: 5 }, 2.1); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const h = mesh(at(paint(new THREE.ConeGeometry(.07 - i * .02, .4, 5), 0x3a1410), s * (.13 + i * .07), .4 - i * .06, -.02, -.4, 0, s * -.5), met()); r.hd.add(h); } this.sp = 1; }
  guard(o) { return o.blast ? 1.3 : this.stun > 0 ? 1.7 : .5; }
  mind(dt, G) {
    if (this.dead || !this.awake) return; this.sp = Math.min(1.5, this.sp + dt * .012); if (Math.random() < .25 * this.sp) G.fx.spawn({ x: this.x + (Math.random() - .5) * 1.6, y: this.y + Math.random() * 3.4, z: this.z + (Math.random() - .5) * 1.6, vy: 2.5, c: 0xff7a20, l: .7, s: .08 });
    if (this.m.ch > 0) for (const q of this.L.posts) if (!q.v && Math.hypot(q.x - this.x, q.z - this.z) < 2.3) { q.v = 1; q.pose(); this.m.ch = 0; this.stun = 4; this.sp = 1; this.set('walk'); this.kx = -Math.sin(this.yaw) * 6; this.kz = -Math.cos(this.yaw) * 6; G.audio.sfx('crack'); G.cam.shake = .7; G.fx.burst(q.x, this.y + 2, q.z, 50, 0xffa060, { v: 10, s: .2, k: .9, l: 1.1 }); G.ev?.('pillar'); break; }
  }
}
class Fear extends Boss { // IV. follows the smell of borrowed time
  constructor(G, ar) { super(G, ar, { hp: 1500, voice: .5, hc: 0xc070ff, cuts: [.6, .3], ts: 3.6, keep: 6, ws: 5.2, gap: .7, h: 4.6, cy: 2.4, vh: 2.8, r: 1.5 }); this.seq = [['charge', 'ringfire', 'charge', 'rain'], ['charge', 'summon', 'ringfire', 'charge', 'crossf'], ['triple', 'ringfire', 'charge', 'summon', 'crossf', 'charge']]; this.b = A.timeEater({ seed: 11, eye: 0xe090ff }); this.b.scale.setScalar(1.75); this.g.add(this.b); this.ph = 0; }
  bias(a) { return a.isClone ? -30 : 0; }
  guard(o) { return this.stun > 0 ? 1.5 : o.blast ? 1.2 : .4; }
  mind(dt, G) {
    const F = G.eng.fx, on = this.awake && !this.dead && !G.cut; F.dark += ((on ? .62 + this.phase * .1 : 0) - F.dark) * Math.min(1, dt * 1.5); if (!on) return; const chg = this.m.ch > 0; if (chg) { for (const k of G.clones) if (!k.dead && Math.hypot(k.x - this.x, k.z - this.z) < 2.4) { G.hurtClone(k, 9, true); this.m.ch = 0; this.stun = 4; this.set('walk'); G.ev?.('bait'); G.audio.sfx('roar', .8); return; } } if (this.m.wc && !chg && this.stun <= 0) { this.stun = 2; this.set('walk'); } this.m.wc = chg;
  }
  pose(dt) { this.ph += (dt || 0) * 2; const b = this.b, c = this.m.ch > 0, w = this.mv === 'charge' && this.st === 'move' && !c; b.position.y = .4 + Math.sin(this.ph) * .22 - (this.stun > 0 ? 1.1 : 0); b.rotation.x = this.stun > 0 ? .85 : c ? .7 : w ? -.35 : .1; b.rotation.z = Math.sin(this.ph * .7) * .07 + (this.stun > 0 ? Math.sin(this.ph * 7) * .05 : 0); }
}
class Guilt extends Boss { // V. gives back what it is given; can be outlasted without a single blow
  constructor(G, ar) { super(G, ar, { hp: 1100, voice: 1.6, hc: 0xbfd8ff, cuts: [.5], ts: 3, keep: 7, ws: 2.6, gap: .9, pc: 0, wh: 0, wT: 6 }); this.seq = [['gaze', 'hands', 'kneel', 'crossf'], ['hands', 'gaze', 'ringfire', 'kneel', 'crossf', 'hands']]; const r = this.look({ cape: 'white', weapon: null, eye: 0xdff0ff }, 1.9); this.halo = new THREE.Mesh(new THREE.TorusGeometry(1.5, .04, 5, 48), A.glow(0xdff0ff, 2.4)); this.halo.position.y = 2.1; this.halo.userData.nf = true; this.halo.visible = false; this.g.add(this.halo); this.rest = 'kneel'; }
  load(s) { super.load(s); this.halo.visible = !!this.wh; }
  guard(o) { if (o.blast) return .8; return this.wh ? 0 : 1; }
  blocked(o) { const G = this.G; if (o.src === 'p') G.hurtPlayer(1, this.x, this.z, true); else { const k = G.clones.find((c) => c.id === o.src); if (k) G.hurtClone(k, 1); } G.ev?.('mirror'); }
  onhit(o, k) { this.pc = 0; super.onhit(o, k); }
  mind(dt, G) { if (this.dead || !this.awake) return; this.wT -= dt; if (this.wT <= 0) { this.wh = this.wh ? 0 : 1; this.wT = this.wh ? 5 : 6.5; G.audio.sfx('bell', this.wh ? 1.5 : .75); G.fx.ring(this.x, this.y + 2, this.z, this.wh ? 0xffffff : 0x4a6aa0, { r: 5, flat: false, yaw: G.cam.yaw }); } this.halo.visible = !!this.wh; this.halo.rotation.set(G.real * .9, G.real * .7, 0); this.pc += dt; if (this.pc > 12 && Math.random() < .2) G.fx.spawn({ x: this.x, y: this.y + 3 + Math.random(), z: this.z, vy: 1, c: 0xffe0b0, l: 1, s: .06 }); if (this.pc > 45) { this.peace = true; this.hp = 0; G.ev?.('peace'); } }
}
class Self extends Boss { // VI. the same traveller, three times
  constructor(G, ar) { super(G, ar, { hp: 2850, hc: 0x7fe0ff, cuts: [2 / 3, 1 / 3], keep: 3.4, ws: 6, gap: .35, ts: 6, rch: 4.2 }); this.seq = [['triple', 'sweep', 'sweep2', 'thrust', 'volley', 'kneel'], ['wave2', 'sweep', 'charge', 'slam', 'crossf', 'sweep', 'kneel'], ['thrust', 'rain', 'sweep', 'triple', 'wave', 'crossf', 'kneel']]; this.er = []; this.m.ec = []; this.dress(0); }
  dress(n) { if (this._dn === n) return; this._dn = n; this.rig?.dispose(); const o = [{ cape: 'young', weapon: 'dual', eye: 0x9fe8ff }, { cape: 'red', weapon: 'scythe', eye: 0xff5a30 }, { cape: 'grey', weapon: 'sword', eye: 0xffdc8a }][n], k = [1.35, 1.8, 1.5][n]; this.look(o, k); this.hc = [0x7fe0ff, 0xff6a30, 0xffd890][n]; this.cy = k; this.rch = [4, 6, 4.8][n]; this.ts = [6.5, 3.4, 5][n]; this.ws = [6.4, 4.4, 5][n]; if (n === 2) this.rig.hp = .3; this._wasFl = false; }
  load(s) { super.load(s); this.dress(this.phase); this.er.forEach((r) => { r.g.visible = false; }); }
  onphase(n, G) { this.dress(n); G.audio.sfx('rewind', .8); }
  guard(o) { return this.stun > 0 || (this.mv === 'kneel' && this.st === 'move') ? 1.5 : o.blast ? 1.2 : .75; }
  onmove(G) { if (this.phase === 2 && !['kneel', 'rain', 'wait', 'crossf'].includes(this.mv)) this.m.ec.push({ t: -2.4, x: this.x, z: this.z, y: this.yaw, mv: this.mv }); }
  mind(dt, G) { // its own loops: every blow comes back once more
    const E = this.m.ec ??= []; if (this.dead) E.length = 0; for (const e of E) { const t0 = e.t; e.t += dt; const mv = M[e.mv]; if (t0 < 0 && e.t >= 0) { const q = { x: this.x, z: this.z, yaw: this.yaw, ru: this.m.ru, rv: this.m.rv, ch: this.m.ch, hc: this.hc }; this.x = e.x; this.z = e.z; this.hc = 0xff5a70; this.yaw = this.dirTo(G.p); e.y = this.yaw; mv.ev[0][1](this, G, G.p); Object.assign(this, { x: q.x, z: q.z, yaw: q.yaw, hc: q.hc }); this.m.ru = q.ru; this.m.rv = q.rv; this.m.ch = q.ch; } } this.m.ec = E.filter((e) => e.t < 1.3); this.er.forEach((r) => { r.g.visible = false; }); this.m.ec.slice(0, 2).forEach((e, i) => { const r = this.er[i] ??= (() => { const r = new Rig({ weapon: 'sword', ghost: 0xff5a70 }); r.g.scale.setScalar(1.5); G.eng.scene.add(r.g); return r; })(); r.g.visible = true; r.g.position.set(e.x, this.arena.y, e.z); r.g.rotation.y = e.y; r.tick(e.t < 0 ? { a: 'sad' } : M[e.mv].an(e.t), dt, V(0, 0, 0)); });
  }
  die() { super.die(); this.er.forEach((r) => { r.g.visible = false; }); }
}
export const BOSSES = [Command, Pride, Wrath, Fear, Guilt, Self];
