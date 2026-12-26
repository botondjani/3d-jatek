// Rustguards, Time-eaters, Echoes and the shared fighter base.
import * as A from './art.js';
import { Rig } from './hero.js';
import { wrap, turn } from './game.js';
const { THREE, V, C, lerp, clamp, smooth } = A; const PI = Math.PI;
const FLASH = A.mat({ emissive: 0xffc890, emissiveIntensity: .5, rim: 2.2, side: 2 }); let nid = 0; const protos = {}, proto = (k, f) => (protos[k] ??= f()).clone();

export class Foe {
  constructor(G, x, y, z, o = {}) {
    Object.assign(this, { G, id: 'f' + nid++, x, y, z, hx: x, hy: y, hz: z, yaw: o.yaw ?? 0, r: .8, h: 2.6, cy: 1.3, vh: 1.5, vx: 0, vy: 0, vz: 0, kx: 0, kz: 0, wx: 0, wz: 0, gr: true, col: null, hp: 60, dead: false, gone: false, awake: false, st: 'idle', t: 0, cd: 0, stun: 0, fl: 0, dT: 0, see: 13, mass: 1, tg: 'p', hl: [], m: {} }, o); this.hp = Math.round(this.hp * (G.ng ? 1.35 : 1)); this.max = this.hp; this.g = new THREE.Group(); G.eng.scene.add(this.g); G.foes.push(this);
  }
  save() { const s = { _c: this.col?.id ?? null, _m: JSON.stringify([this.m, this.hl]) }; for (const k in this) { const v = this[k], t = typeof v; if (t === 'number' || t === 'string' || t === 'boolean') s[k] = v; } return s; }
  load(s) { for (const k in s) if (k[0] !== '_') this[k] = s[k]; this.col = s._c ? this.G.phys.byId.get(s._c) ?? null : null; [this.m, this.hl] = JSON.parse(s._m); this.fl = 0; this.show(0); }
  vanish() { this.g.removeFromParent(); this.free?.(); }
  set(st) { this.st = st; this.t = 0; }
  target() { // nearest of you and your clones, with a little loyalty
    const G = this.G; let b = null, bd = 1e9; for (const a of G.actors()) { const id = a.isClone ? a.id : 'p', d = Math.hypot(a.x - this.x, a.z - this.z) + Math.abs(a.y - this.y) * 1.5 - (id === this.tg ? 1.6 : 0) + this.bias(a); if (d < bd) { bd = d; b = a; } } this.tg = b ? (b.isClone ? b.id : 'p') : 'p'; return b;
  }
  bias() { return 0; }
  dirTo(a) { return Math.atan2(a.x - this.x, a.z - this.z); } dist(a) { return Math.hypot(a.x - this.x, a.z - this.z); }
  walk(yaw, v) { const G = this.G, x = this.x + Math.sin(yaw) * 1.1, z = this.z + Math.cos(yaw) * 1.1; if (!this.fly && G.phys.ground(x, z, this.y + .8).y < this.y - 1.1) { this.wx = this.wz = 0; return false; } this.wx = Math.sin(yaw) * v; this.wz = Math.cos(yaw) * v; return true; }
  tick(dt, G) {
    if (this.dead) { this.dT += dt; return; } if (this.off) { if (!G.sig[this.off]) { this.g.visible = false; return; } this.off = ''; this.awake = true; this.cd = 1; G.fx.column(this.x, this.y, this.z, 0xffa060, 24, 1, 3); G.audio.sfx('warn', .6); } this.t += dt; this.cd -= dt; this.fl -= dt; this.stun = Math.max(0, this.stun - dt); this.wx = this.wz = 0; const p = G.p, d = this.dist(p);
    if (!this.awake) { if (d < this.see && Math.abs(p.y - this.y) < 4.5 && p.hp > 0) { this.awake = true; this.cd = .5; this.wake?.(G); } } else if (!this.boss && d > this.see + 13) { this.awake = false; this.set('idle'); }
    if (this.stun <= 0) { if (this.awake) this.ai(dt, G); else if (!this.boss) { const h = Math.hypot(this.hx - this.x, this.hz - this.z); if (h > 1) { this.yaw = turn(this.yaw, Math.atan2(this.hx - this.x, this.hz - this.z), dt * 4); this.walk(this.yaw, 2); } } }
    const f = Math.exp(-dt * 5); this.kx *= f; this.kz *= f; this.vx = this.wx + this.kx; this.vz = this.wz + this.kz; if (this.fly) { this.x += this.vx * dt; this.z += this.vz * dt; this.y += ((this.fy ?? this.hy) - this.y) * Math.min(1, dt * 2.5); this.gr = true; } else { this.vy -= 23 * dt; const y = this.yaw; G.phys.move(this, dt); if (this.boss) this.yaw = y; if (this.y < G.lvl.killY + 5) { this.die('fall'); G.ev?.('edge'); return; } }
    if (this.arena) { const a = this.arena, dx = this.x - a.x, dz = this.z - a.z, q = Math.hypot(dx, dz), m = a.R - 1.6; if (q > m) { this.x = a.x + dx / q * m; this.z = a.z + dz / q * m; } }
    const dp = this.dist(p), R = this.r + p.r; if (dp < R && dp > .01 && Math.abs(p.y - this.y) < this.h * .8 && p.dashT <= 0 && !this.ghosty) { const q = (R - dp) * .4; p.x += (p.x - this.x) / dp * q; p.z += (p.z - this.z) / dp * q; } this.show(dt);
  }
  // o: {dmg, src, x, z, fin, w, blast, shot, env}
  hurt(o) {
    if (this.dead || this.gone || this.off) return; const G = this.G; let k = this.guard ? this.guard(o) : 1; const now = G.t; this.hl = this.hl.filter((h) => now - h.t < .6 && h.t <= now); let joint = false; if (o.src !== 'env' && o.src !== 'shot') { joint = this.hl.some((h) => h.s !== o.src && now - h.t < .28); this.hl.push({ s: o.src, t: now }); if (new Set(this.hl.map((h) => h.s)).size >= 4) G.onharmony?.(); }
    if (joint) { k = this.boss ? Math.max(k, .5) * 1.35 : Math.max(k, .9) * 1.6; this.shieldBreak?.(); G.audio.sfx('joint'); G.input.rumble(150, .6); if (!(G._jf > G.real)) { // the big show at most once a second, so a crowd of clones does not bury the fight in light
      G._jf = G.real + 1.1; G.fx.ring(this.x, this.y + this.cy, this.z, 0xffc860, { r: 2.6, d: .3, w: .05, k: 1.1, flat: false, yaw: G.cam.yaw }); G.fx.burst(this.x, this.y + this.cy, this.z, 24, 0xffe08a, { v: 8, s: .09 }); G.fx.star(this.x, this.y + this.cy, this.z, 0xffd890, 4.6, .2); G.fx.ring(this.x, this.y + .15, this.z, 0xffb040, { r: 5.5, d: .5, w: .06, k: 1.2 }); G.fx.dust(this.x, this.y, this.z, 14, 0xffe0b0, 7); G.hitstop(.12); G.cam.shake = Math.max(G.cam.shake, .55); G.cam.kick = 7; if (G.closeWeapon(this, 14)) G.slowmo(.42, .2);
    } else G.fx.burst(this.x, this.y + this.cy, this.z, 8, 0xffe08a, { v: 9, s: .07 }); G.stats.joint++; if (!(this.G.jh > G.real)) { G.jh = G.real + (this.boss ? 7 : 2); G.heal(1); } G.ev?.('joint'); }
    const dx = this.x - o.x, dz = this.z - o.z, l = Math.hypot(dx, dz) || 1; if (k <= 0) { this.blocked?.(o); G.audio.sfx('block'); G.fx.burst(this.x - dx / l * this.r, this.y + this.cy, this.z - dz / l * this.r, 9, 0xffd08a, { v: 6 }); if (o.src === 'p') G.input.rumble(50, .3); return; }
    this.awake = true; this.hp -= o.dmg * k; if (!(this._fc > G.real)) { this.fl = .07; this._fc = G.real + (this.boss ? .3 : .12); } /* blink, never stay white */ const n = (o.blast ? 15 : o.fin ? 7 : 2.4) / this.mass; this.kx += dx / l * n; this.kz += dz / l * n; if (o.blast && this.mass <= 1) this.vy = 5; if (this.mass <= 1 && (o.fin || joint)) { this.stun = Math.max(this.stun, .45); if (this.st !== 'idle') this.set('idle'); this.drop?.(); }
    const me = o.src === 'p', big = o.fin || o.blast, ix = this.x - dx / l * this.r * .6, iy = this.y + this.cy, iz = this.z - dz / l * this.r * .6, w8 = o.w === 'scythe' ? 1.3 : o.w === 'dual' ? .7 : 1, col = k < .5 ? 0x9aa0b0 : 0xffc070; G.audio.sfx('hit', big ? 1.6 : 1); this._sq = (big ? 1 : .6) / Math.sqrt(this.mass); if (me) { G.input.rumble(big ? 90 : 45, big ? .6 : .35); G.cam.shake = Math.max(G.cam.shake, (big ? .4 : .2) * w8); G.cam.kick = Math.max(G.cam.kick ?? 0, big ? 5 : 1.6 * w8); G.hitstop((big ? .085 : .042) * w8); } const mk = me ? 1 : .5; /* the clones' blows glint, yours flash */ G.fx.star(ix, iy, iz, col, (big ? 3 : 1.9) * w8 * mk, big ? .16 : .12); G.fx.streaks(ix, iy, iz, dx, dz, (k < .5 ? 5 : big ? 20 : 10) * mk, col, { v: big ? 17 : 12 }); G.fx.burst(ix, iy, iz, k < .5 ? 4 : 8, col, { v: 7 }); if (big && me && !this.fly) { G.fx.ring(this.x, this.y + .12, this.z, col, { r: 2.6 * w8, d: .32, k: 1.4 }); G.fx.dust(this.x, this.y, this.z, 9, 0xe8dcc8, 5); } this.onhit?.(o, k); if (this.hp <= 0 && !this.boss) this.die();
  }
  die() { if (this.dead) return; this.dead = true; this.dT = 0; this.hp = 0; const G = this.G; this.drop?.(); G.fx.gears(this.x, this.y + this.cy, this.z, 16); G.fx.burst(this.x, this.y + this.cy, this.z, 24, 0xffb060, { v: 6 }); G.fx.ring(this.x, this.y + .2, this.z, 0xffc070, { r: 3.4 }); G.audio.sfx('break'); this.show(0); G.onkill?.(this); if (!this.boss && this.dT === 0) { G.fx.star(this.x, this.y + this.cy, this.z, 0xffc070, 5, .22); G.hitstop(.07); if (!G.foes.some((f) => f !== this && f.awake && !f.dead && !f.off) && Math.hypot(G.p.x - this.x, G.p.z - this.z) < 5 && G.closeWeapon(this, 9, .95)) G.slowmo(.5, .22); } }
  flash() { const d = this.G.real - (this._flT ?? -9), on = this.fl > 0 && (this._wasFl ? d < .08 : d > .3); if (on === this._wasFl) return; if (on) this._flT = this.G.real; this._wasFl = on; this.g.traverse((o) => { if (o.isMesh && !o.userData.nf) { if (on) { o.userData.m0 = o.material; o.material = FLASH; } else if (o.userData.m0) o.material = o.userData.m0; } }); }
  show(dt) { this.g.visible = !this.dead && !this.off; this.g.position.set(this.x, this.y, this.z); this.g.rotation.y = this.yaw; if (this._sq > 0) { const s = this._sq = Math.max(0, this._sq - (dt ?? 0) * 6), j = Math.sin(this.G.real * 95) * s * .08; this.g.scale.set(1 + s * .16, 1 - s * .13, 1 + s * .16); this.g.position.x += j; this.g.position.z -= j; } this.flash(); this.pose?.(dt); }
}

export class Guard extends Foe {
  constructor(G, x, y, z, o = {}) { super(G, x, y, z, { hp: 58, ph: Math.random() * 6, ...o }); const m = this.b = proto('g' + (o.gun ? 1 : 0), () => A.rustguard(o.gun ? { col: [0x6a5a8a, 0x3e3460], ver: 0xc89a4a, eye: 0xff5a8a } : {})); m.scale.setScalar(.86); this.g.add(m); this.kind = 'guard'; [, , this.sh, this.hb] = m.children; this.r = .85; }
  guard(o) { if (o.blast || o.shot || o.env || this.stun > .1 || this.st === 'rec') return 1.25; const a = Math.abs(wrap(Math.atan2(o.x - this.x, o.z - this.z) - this.yaw)); if (a > 1.15) return 1.4; return o.w === 'scythe' && o.fin ? .7 : 0; }
  shieldBreak() { this.stun = Math.max(this.stun, 1.1); this.set('idle'); this.drop(); }
  drop() { for (const h of this.G.hz) if (h.own === this.id && h.t < h.delay) h.t = 1e3; }
  ai(dt, G) {
    const a = this.target(); if (!a) return; const d = this.dist(a), y = this.dirTo(a);
    if (this.st === 'wind') { if (this.t < .35) this.yaw = turn(this.yaw, y, dt * 2); if (this.t > .82) this.set('rec'); return; } if (this.st === 'rec') { if (this.t > .75) { this.set('idle'); this.cd = .7 + (this.hp % 3) * .2; } return; } if (this.st === 'aim') { this.yaw = turn(this.yaw, y, dt * 5); if (this.t > .7) { const s = 9.5, dx = a.x - this.x, dy = a.y + 1 - this.y - 1.5, dz = a.z - this.z, l = Math.hypot(dx, dy, dz) || 1; G.shots.push({ x: this.x + dx / l, y: this.y + 1.5, z: this.z + dz / l, vx: dx / l * s, vy: dy / l * s, vz: dz / l * s, t: 0, l: 4, own: this.id, home: .5, s: .3, c: 0xff5a8a }); G.audio.sfx('shot'); this.set('rec'); this.cd = 1.4; } return; }
    this.yaw = turn(this.yaw, y, dt * 3.4); if (this.gun) { if (this.cd <= 0 && d < 17) this.set('aim'); else if (d < 4) this.walk(y + PI, 2); return; }
    if (d > 2.5) this.walk(this.yaw, d > 7 ? 4.4 : 2.9); else if (this.cd <= 0 && Math.abs(wrap(y - this.yaw)) < .5 && Math.abs(a.y - this.y) < 1.6) { this.set('wind'); this.G.addHz({ k: 'sector', x: this.x, y: this.y, z: this.z, yaw: this.yaw, half: .85, r: 3.6, delay: .72, life: .14, own: this.id, shake: .25 }); G.audio.sfx('warn'); }
  }
  pose(dt) { this.ph += (dt ?? 0) * (2 + Math.hypot(this.wx, this.wz) * 1.8); const mv = Math.min(1, Math.hypot(this.wx, this.wz) / 3), b = this.b; b.position.y = Math.abs(Math.sin(this.ph)) * .1 * mv; b.rotation.z = Math.sin(this.ph) * .07 * mv + (this.stun > 0 ? Math.sin(this.ph * 9) * .06 : 0); const w = this.st === 'wind' ? smooth(0, .6, this.t) - smooth(.68, .78, this.t) * 2.1 : this.st === 'rec' ? -1.1 * (1 - smooth(.3, .75, this.t)) : 0; this.hb.rotation.set(.25 - w * 1.15, 0, .12); this.hb.position.y = 1.45 + Math.max(0, w) * .5; b.rotation.x = -w * .16 + (this.stun > 0 ? -.2 : 0); this.sh.position.x = this.gun ? 1.2 : lerp(this.sh.position.x, this.st === 'wind' || this.st === 'rec' || this.stun > 0 ? 1.15 : .35, .15); this.sh.rotation.y = this.sh.position.x > .8 ? .9 : .1; }
}

export class Eater extends Foe {
  constructor(G, x, y, z, o = {}) { super(G, x, y, z, { hp: 40, see: 17, fly: true, ph: Math.random() * 6, ...o }); this.b = proto('e', () => A.timeEater()); this.b.scale.setScalar(.74); this.g.add(this.b); this.kind = 'eater'; this.r = .8; this.fy = this.hy + .5; this.y = this.fy; }
  bias(a) { return a.isClone ? -14 : 0; } // clones smell of stolen time
  drop() { for (const h of this.G.hz) if (h.own === this.id && h.t < h.delay) h.t = 1e3; }
  ai(dt, G) {
    const a = this.target(); if (!a) return; const d = this.dist(a), y = this.dirTo(a); this.fy = Math.max(G.phys.ground(this.x, this.z, this.y + 2).y, Math.min(this.hy, a.y) - 1) + .5;
    if (this.st === 'wind') { if (this.t < .4) this.yaw = turn(this.yaw, y, dt * 6); if (this.t > .6) { this.set('lunge'); G.audio.sfx('swing', 2); } return; } if (this.st === 'lunge') { this.wx = Math.sin(this.yaw) * 17; this.wz = Math.cos(this.yaw) * 17; for (const k of G.clones) if (!k.dead && Math.hypot(k.x - this.x, k.z - this.z) < 1.5 && Math.abs(k.y - this.y) < 2.4) { G.hurtClone(k, 9, true); this.hp = Math.min(this.max, this.hp + 14); this.set('chew'); G.ev?.('eaten'); return; } if (this.t > .34) this.set('rec'); return; } if (this.st === 'rec' || this.st === 'chew') { if (this.t > (this.st === 'chew' ? 1.6 : .95)) { this.set('idle'); this.cd = .8; } return; }
    this.yaw = turn(this.yaw, y, dt * 4.5); if (d > 5.2) this.walk(this.yaw, 4.8); else if (this.cd <= 0) { this.set('wind'); G.audio.sfx('warn', .7); G.addHz({ k: 'line', x: this.x, y: a.y, z: this.z, yaw: this.yaw, r: 3.4, w: .9, delay: .62, life: .34, own: this.id, c: 0xc070ff, snd: 0, dust: 0 }); } else this.walk(this.yaw + PI / 2, 2.4);
  }
  pose(dt) { this.ph += (dt ?? 0) * 2.4; const b = this.b; b.position.y = Math.sin(this.ph) * .16; b.rotation.x = this.st === 'lunge' ? .75 : this.st === 'wind' ? -.4 : this.st === 'chew' ? .25 + Math.sin(this.ph * 9) * .1 : .12; const s = this.st === 'wind' ? 1 + Math.sin(this.ph * 14) * .03 : 1; b.scale.set(.74 * s, .74 / s, .74 * s); b.rotation.z = Math.sin(this.ph * .7) * .08; }
}

export class Echo extends Foe { // walks your own path, two and a half seconds late
  constructor(G, x, y, z, o = {}) { super(G, x, y, z, { hp: 48, see: 12, fly: true, ghosty: true, dl: 2.4, ...o }); this.kind = 'echo'; this.w = G.weapon; this.rig = new Rig({ cape: 'red', weapon: this.w, ghost: 0xff4a5a }); this.g.add(this.rig.g); this.r = .55; this.h = 1.8; this.cy = 1; this.yaw = o.yaw ?? 0; this.vel = V(0, 0, 0); this.an = 'idle'; this.sp = 0; this.hitT = 0; this.wt = 0; }
  wake(G) { this.wt = G.t; this.sx = this.x; this.sy = this.y; this.sz = this.z; G.audio.sfx('warn', .5); }
  guard() { return this.stun > 0 ? 1.3 : 1; }
  tick(dt, G) {
    if (this.dead) return; if (!this.awake || this.stun > 0) { super.tick(dt, G); if (this.stun > 0 && this.awake) this.lag = (this.lag ?? 0) + dt; this.sp = 0; this.an = this.stun > 0 ? 'hurt' : 'sad'; return; }
    this.fl -= dt; this.hitT -= dt; this.lag = Math.max(0, (this.lag ?? 0) - dt * .2); const t = G.t - this.dl - this.lag, H = G.hist, ox = this.x, oz = this.z; let s = null; for (let i = H.length - 1; i >= 0; i--) if (H[i].t <= t) { s = H[i]; break; } if (G.p.hp <= 0) return; if (this.dist(G.p) > 45) { this.awake = false; return; }
    const k = smooth(0, this.dl * .7, G.t - this.wt); if (s) { this.x = lerp(this.sx, s.x, k); this.y = lerp(this.sy, s.y, k); this.z = lerp(this.sz, s.z, k); this.yaw = turn(this.yaw, s.yaw, dt * 12); this.an = s.a === 'hurt' ? 'run' : s.a; if (s.hit && s.t > (this.lh ?? -1)) { this.lh = s.t; this.hitT = .34; G.addHz({ k: 'sector', x: this.x, y: this.y, z: this.z, yaw: s.yaw, half: 1.1, r: 2.9, delay: .3, life: .12, own: this.id, c: 0xff4a5a, snd: 0, dust: 0 }); G.audio.sfx('swing', 2); } } this.sp = Math.hypot(this.x - ox, this.z - oz) / Math.max(dt, 1e-3);
    this.vel.set((this.x - ox) / Math.max(dt, 1e-3), 0, (this.z - oz) / Math.max(dt, 1e-3)); const p = G.p; this.cd -= dt; if (this.cd <= 0 && this.dist(p) < .9 && Math.abs(p.y - this.y) < 1.4 && k > .9) { this.cd = 1; if (G.hurtPlayer(1, this.x, this.z)) this.stun = .8; } this.show(dt);
  }
  ai() { }
  free() { this.rig.dispose(); }
  pose(dt) { const h = this.hitT > 0; this.rig.tick({ a: h ? 'hit' : this.an, at: 1 - this.hitT / .34, ai: 0, v: this.sp }, dt || .016, this.vel); }
}
