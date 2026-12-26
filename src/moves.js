// Magic, special blows and orders to your clones. Spells and blows are recorded, so a loop repeats them too.
import * as A from './art.js';
import { REACH, CLONE } from './hero.js';
import { WP } from './game.js';
const { V, clamp, lerp, smooth } = A; const PI = Math.PI, TAU = PI * 2, wrap = (a) => { a = (a + PI) % TAU; return (a < 0 ? a + TAU : a) - PI; };
const SAND = 0xffd890, ICE = 0x9fdcff, VOID = 0xb890ff; export const MANA = 3;
let pin; const pinM = {}; export const marker = (ci) => { pin ??= new A.THREE.ConeGeometry(.17, .32, 4).rotateX(PI); const M = pinM[ci] ??= A.glow(CLONE[ci], 2.6); M.depthTest = false; M.transparent = true; const m = new A.THREE.Mesh(pin, M); m.renderOrder = 6; m.visible = false; return m; };
const col = (s, c) => s.isClone ? CLONE[s.ci] : c, sid = (s) => s.isClone ? s.id : 'p';

export const MOVES = {
  note(e) { if (this.rec) this.rec.E.push({ t: this.rec.t, ...e }); },
  mana(v) { this.p.mp = clamp(this.p.mp + v, 0, MANA); },
  spend(n) { const p = this.p; if (p.mp < n - .001) { this.audio.sfx('cancel'); this.ui?.noMana?.(); return false; } p.mp -= n; return true; },
  // nearest foe roughly ahead of someone
  aim(s, range = 17, wide = 1.9) { let b = null, bs = 1e9; for (const e of this.foes) { if (e.dead || e.gone || e.off || Math.abs(e.y - s.y) > 7) continue; const dx = e.x - s.x, dz = e.z - s.z, d = Math.hypot(dx, dz), a = Math.abs(wrap(Math.atan2(dx, dz) - s.yaw)); if (d > range || (a > wide && d > 3)) continue; const q = d + a * 4 + (e.awake ? 0 : 6); if (q < bs) { bs = q; b = e; } } return b; },
  // everyone in a circle around someone
  area(s, r, dmg, o = {}) {
    let n = 0; for (const e of this.foes) { if (e.dead || e.gone || Math.hypot(e.x - s.x, e.z - s.z) > r + e.r || Math.abs(e.y + (e.cy ?? 1) - s.y - 1) > (e.vh ?? 1.4) + 1.4) continue; n++; e.hurt({ dmg, src: sid(s), x: s.x, z: s.z, ...o }); if (o.slam && e.mass <= 1 && !e.fly && !e.dead) { e.vy = 7.5; e.gr = false; e.stun = Math.max(e.stun, .95); } }
    for (const e of this.ents) if (e.struck && Math.hypot(e.x - s.x, e.z - s.z) < 1.6 && Math.abs(e.y - s.y) < 2.4) e.struck(this, s); return n;
  },
  // ---------- spells ----------
  stepMagic(dt) { // tap: a bolt. Hold: the great spell, on the ground a frost, in the air a vortex
    const p = this.p, I = this.input; p.castT = Math.max(0, (p.castT ?? 0) - dt); if (I.hit('magic')) p.mH = 0; if (p.mH == null) return; const big = p.gr || !this.abil.vortex ? 'freeze' : 'vortex', can = this.abil[big] && p.mp >= 2;
    if (!I.held('magic')) { p.mH = null; if (this.spend(1)) { this.bolt(p); this.note({ k: 'bolt' }); } return; }
    p.mH += dt; if (can && p.mH > .06) { const h = this.rig.Hl.getWorldPosition(this._h ??= V(0, 0, 0)), a = Math.random() * TAU, c = big === 'freeze' ? ICE : VOID; this.fx.spawn({ x: h.x + Math.sin(a) * .7, y: h.y + (Math.random() - .5) * .9, z: h.z + Math.cos(a) * .7, vx: -Math.sin(a) * 3.4, vz: -Math.cos(a) * 3.4, c, l: .2, s: .05, k: 3 }); }
    if (p.mH > .3 && can) { p.mH = null; this.spend(2); this[big](p); this.note({ k: big }); }
  },
  bolt(s) {
    const f = this.aim(s), b = f ? null : this.ents.find((n) => n.bell && Math.hypot(n.x - s.x, n.z - s.z) < 14 && Math.abs(wrap(Math.atan2(n.x - s.x, n.z - s.z) - s.yaw)) < .5), T = f ? { x: f.x, y: f.y + (f.cy ?? 1), z: f.z } : b ? { x: b.x, y: b.y + 1.6, z: b.z } : { x: s.x + Math.sin(s.yaw) * 9, y: s.y + 1.2, z: s.z + Math.cos(s.yaw) * 9 }, me = !s.isClone;
    const y0 = s.y + 1.25, dx = T.x - s.x, dy = T.y - y0, dz = T.z - s.z, l = Math.hypot(dx, dy, dz) || 1, v = 21, ya = Math.atan2(dx, dz); if (me) { if (!this.p.atk && this.p.wallT <= 0) this.p.yaw = ya; this.p.castT = .24; this.input.rumble(50, .25); }
    this.shots.push({ x: s.x + Math.sin(ya) * .6, y: y0, z: s.z + Math.cos(ya) * .6, vx: dx / l * v, vy: dy / l * v, vz: dz / l * v, t: 0, l: 1.3, refl: true, mine: sid(s), to: f?.id, dmg: me ? 20 : 12, s: me ? .24 : .17, c: col(s, SAND) }); this.audio.sfx('bolt', me ? 1 : .6); this.fx.ring(s.x + Math.sin(ya) * .7, y0, s.z + Math.cos(ya) * .7, col(s, SAND), { r: me ? .8 : .5, d: .2, flat: false, yaw: ya }); if (me) this.ev?.('bolt');
  },
  freeze(s) {
    const me = !s.isClone, r = me ? 6.5 : 4.5, d = me ? 2.7 : 1.4, c = col(s, ICE); let n = 0; for (const e of this.foes) { if (e.dead || e.gone || e.off || e.fi > 0 || Math.hypot(e.x - s.x, e.z - s.z) > r + e.r || Math.abs(e.y - s.y) > 5) continue; n++; e.awake = true; e.fz = d; e.fi = d + (e.boss ? 7 : 2.5); if (!e.boss) { e.drop?.(); if (e.st !== 'idle') e.set('idle'); } this.fx.burst(e.x, e.y + (e.cy ?? 1), e.z, 12, ICE, { v: 3, g: 0, s: .08 }); }
    for (const o of this.shots) if (!o.refl && Math.hypot(o.x - s.x, o.y - s.y - 1, o.z - s.z) < r) o.t = 99; this.audio.sfx('freeze', me ? 1 : .5); for (const [q, t] of me ? [[r, .5], [r * .6, .35]] : [[r, .4]]) this.fx.ring(s.x, s.y + .12, s.z, c, { r: q, d: t, w: .09, k: me ? 2 : 1.2 }); this.fx.dust(s.x, s.y, s.z, me ? 26 : 10, 0xd8f0ff, r * 1.7);
    if (me) { this.p.castT = .4; this.fx.star(s.x, s.y + 1.2, s.z, ICE, 4, .16); this.cam.shake = Math.max(this.cam.shake, .3); this.cam.kick = 5; this.input.rumble(200, .5); this.ev?.('freeze'); } return n;
  },
  vortex(s) {
    const me = !s.isClone, f = this.aim(s, 14), x = f?.x ?? s.x + Math.sin(s.yaw) * 5, z = f?.z ?? s.z + Math.cos(s.yaw) * 5, g = this.phys.ground(x, z, (f?.y ?? s.y) + 1).y, y = g > s.y - 9 ? g : s.y; this.slow.push({ x, y, z, r: me ? 6 : 4.2, t: 2, k: .55, pull: 1, n: 0, src: sid(s), pw: me ? 1 : .6, c: col(s, VOID) }); this.audio.sfx('vortex', me ? 1 : .5); this.fx.ring(x, y + .12, z, col(s, VOID), { r: 6, d: .5 }); if (me) { this.p.castT = .4; this.input.rumble(260, .4); this.cam.kick = 4; this.ev?.('vortex'); }
  },
  stepPull(dt) {
    for (const v of this.slow) { if (!v.pull) continue; const n0 = v.n; v.n += dt; const tick = Math.floor(n0 / .4) !== Math.floor(v.n / .4), end = v.t - dt <= 0; for (const e of this.foes) { if (e.dead || e.gone || e.off) continue; const dx = v.x - e.x, dz = v.z - e.z, d = Math.hypot(dx, dz); if (d > v.r + e.r || Math.abs(e.y - v.y) > 5) continue; if (!e.boss && !e.ghosty) { const q = Math.min(1, d) * 46 * dt / (d || 1); e.kx += dx * q; e.kz += dz * q; e.stun = Math.max(e.stun, .12); if (!e.fly) e.vy = Math.max(e.vy, end ? 6 : 1.6 - (e.y - v.y) * 1.2); } if (end) e.hurt({ dmg: 18 * v.pw, src: v.src, x: v.x, z: v.z, fin: true, nj: 1 }); else if (tick) e.hurt({ dmg: 5 * v.pw, src: v.src, x: v.x, z: v.z, nj: 1, soft: 1 }); }
      if (end) { this.audio.sfx('slam'); this.fx.star(v.x, v.y + 1.4, v.z, v.c, 5, .2); this.fx.ring(v.x, v.y + .12, v.z, v.c, { r: v.r, d: .4, w: .16 }); this.fx.burst(v.x, v.y + 1.2, v.z, 36, v.c, { v: 11, g: -4 }); this.cam.shake = Math.max(this.cam.shake, .4); } else if (tick) this.fx.ring(v.x, v.y + .1, v.z, v.c, { r: v.r * .8, d: .4, w: .05, k: 1.2 }); }
  },
  // ---------- blows ----------
  startCut() { const p = this.p; p.cut = { hit: [], did: 0, d: p.dashT + .07 }; p.dashT = p.cut.d; this.audio.sfx('swing', 2); this.audio.sfx('swing'); },
  stepCutting() { // through them, blade first
    const p = this.p, c = p.cut; if (!c) return; if (p.dashT <= 0 || p.hurtT > 0) { p.cut = null; if (p.hurtT > 0) return; const e = c.last; if (e && !e.dead) p.yaw = Math.atan2(e.x - p.x, e.z - p.z); p.combo = 1; p.comboT = .55; p.dashCd = Math.min(p.dashCd, .3); return; } if (!c.did && p.dashT < c.d * .5) { c.did = 1; this.note({ k: 'cut', w: this.weapon }); } const ux = p.dvx, uz = p.dvz, l = Math.hypot(ux, uz) || 1;
    for (const e of this.foes) { if (e.dead || e.gone || c.hit.includes(e) || Math.hypot(e.x - p.x, e.z - p.z) > e.r + 1.3 || Math.abs(e.y + (e.cy ?? 1) - p.y - 1) > (e.vh ?? 1.4) + 1) continue; c.hit.push(e); c.last = e; this.hitOnce(e, { dmg: WP[this.weapon].d.at(-1) * .9, src: 'p', x: e.x - ux / l * 2, z: e.z - uz / l * 2, w: this.weapon, cut: 1 }); this.fx.streaks(e.x, e.y + (e.cy ?? 1), e.z, ux / l, uz / l, 12, this.rig.col, { v: 19, wide: .25, l: .4 }); this.ev?.('cut'); }
  },
  hitOnce(e, o) { const p = this.p; if (p.ctrT > 0) { p.ctrT = 0; o.dmg *= 1.8; o.ctr = 1; this.fx.star(e.x, e.y + (e.cy ?? 1), e.z, 0xffffff, 4, .18); this.audio.sfx('joint'); } e.hurt(o); },
  canSlam() { const p = this.p; if (p.gr || p.vy > 0 || p.wallT > 0 || p.slam) return false; const h = p.y - this.phys.ground(p.x, p.z, p.y).y; return h > .9 && h < 16; },
  startSlam() { const p = this.p, f = this.aim(p, 5.5, 2.4); p.slam = { t: 0, x: 0, z: 0 }; p.atk = null; if (f) { const dx = f.x - p.x, dz = f.z - p.z, l = Math.hypot(dx, dz) || 1, m = Math.min(11, Math.max(0, l - f.r - .6) / .24); if (this.phys.ground(p.x + dx / l * m * .24, p.z + dz / l * m * .24, p.y + 1).y > p.y - 9) { p.slam.x = dx / l * m; p.slam.z = dz / l * m; } p.yaw = Math.atan2(dx, dz); } this.audio.sfx('swing', 2); },
  stepSlam(dt) { const p = this.p, s = p.slam; if (!s) return; if (p.dashT > 0 || p.hurtT > 0 || p.wallT > 0) { p.slam = null; return; } s.t += dt; p.vx = s.x; p.vz = s.z; p.vy = s.t < .12 ? 2.4 : -27; p.inv = Math.max(p.inv, .06); if (s.t > .12) this.fx.spawn({ x: p.x, y: p.y + 1.6, z: p.z, vy: 6, c: this.rig.col, l: .3, s: .06, k: 3, st: 1 }); if (s.t > 1.4) p.slam = null; },
  landSlam() { const p = this.p; p.slam = null; p.landT = .2; p.vx = p.vz = 0; this.slam(p, this.weapon); this.note({ k: 'slam', w: this.weapon }); this.cam.shake = Math.max(this.cam.shake, .55); this.cam.kick = 6; this.input.rumble(170, .8); this.hitstop(.05); this.ev?.('slam'); },
  slam(s, w) { const c = col(s, this.rig.col), k = s.isClone ? .6 : 1; let ctr = 0; if (!s.isClone && s.ctrT > 0) { s.ctrT = 0; ctr = 1; } this.audio.sfx('slam'); this.fx.dust(s.x, s.y, s.z, 20 * k, 0xe8dcc8, 8); for (const [r, d] of [[3.6, .34], [2, .22]]) this.fx.ring(s.x, s.y + .12, s.z, c, { r, d, w: .14, k: 2 * k }); this.fx.streaks(s.x, s.y + .2, s.z, 0, 1, 14 * k, c, { v: 13, wide: PI, s: .045 }); this.area(s, 2.9, WP[w].d.at(-1) * 1.1 * (ctr ? 1.8 : 1), { fin: true, slam: 1, ctr, w }); },
  dodge() { // a blow passed through you: the world stumbles, you do not
    const p = this.p; p.pdCd = 1.2; p.ctrT = 1.9; this.dream = 1.05; this.mana(1); this.audio.sfx('dodge'); this.input.rumble(120, .2, .7); this.cam.kick = 7; this.image(0xffffff); this.fx.ring(p.x, p.y + 1, p.z, 0xcfefff, { r: 5, d: .6, w: .04, k: 1.4 }); this.fx.star(p.x, p.y + 1.1, p.z, 0xcfefff, 3.4, .16); this.ev?.('dodge');
  },
  // ---------- orders to the clones ----------
  // one button: a tap swaps, holding it opens a wheel in near-still time. The other stick or the mouse chooses, so you can keep moving
  stepWheel(dt) {
    const I = this.input, p = this.p, W = this.wheel; if (I.hit('cmd') && p.lock <= 0 && !this.hold) { this.wheel = { t: 0, x: 0, y: 0, sel: null, lost: 0, open: false }; return; } if (!W) return; W.t += dt; if (W.flash) { if (W.t > W.flash) this.wheel = null; return; } if (p.hurtT > 0 || p.hp <= 0) { this.wheel = null; return; }
    if (!I.held('cmd')) { this.wheel = null; if (W.open) { if (W.sel) this.order(W.sel); } else if (this.abil.swap) { if (!this.swap()) this.audio.sfx('cancel'); } else if (this.clones.length || this.rec) this.wheel = { t: 0, flash: .9, open: true }; return; }
    if (!W.open && W.t > .18 && (this.clones.length || this.rec)) { W.open = true; this.audio.sfx('tock'); } if (!W.open) return;
    if (I.pad) { const { x, y } = I.rs; if (Math.hypot(x, y) > .5) { W.x = x; W.y = y; W.lost = 0; } else if ((W.lost += dt) > .3) W.x = W.y = 0; } else { W.x += I.lk.x; W.y += I.lk.y; const l = Math.hypot(W.x, W.y); if (l > .16) { W.x *= .16 / l; W.y *= .16 / l; } }
    const s = Math.hypot(W.x, W.y) < .07 ? null : Math.abs(W.x) > Math.abs(W.y) ? W.x > 0 ? 'call' : 'blast' : W.y < 0 ? 'halt' : 'drop'; if (s !== W.sel) { W.sel = s; if (s) this.audio.sfx('ui'); }
  },
  can(a) { return a === 'drop' ? !!this.rec || this.clones.length > 0 : !!this.abil[a] && !!this.pickClone() && (a !== 'call' || this.p.mp >= .999); },
  order(a) { this.wheel = null; if (!this.can(a)) { this.audio.sfx('cancel'); if (a === 'call' && this.abil.call && this.p.mp < 1) this.ui?.noMana?.(); return false; } return a === 'call' ? this.rally() : a === 'drop' ? this.release() : this[a](); },
  release() { if (this.rec) { this.cancelAnchor(); return true; } this.dropClone(this.pickClone() ?? this.clones[0]); this.audio.sfx('cancel'); this.ev?.('drop'); return true; },
  showPick() { // an arrow over the clone the next order goes to
    const n = this.clones.filter((k) => !k.dead).length, W = this.wheel?.open ? this.wheel : null, b = this.pickClone(); for (const k of this.clones) { k.mk.visible = !k.dead && !k.call && (n > 1 || !!W) && (k === b || W?.sel === 'call'); k.mk.position.y = 2.3 + Math.sin(this.real * 5) * .07; k.mk.rotation.y = this.real * 2; k.mk.scale.setScalar(W ? 1.2 : 1); }
  },
  halt() { const k = this.pickClone(); if (!k || !this.abil.halt || k.call) return false; k.halt = !k.halt; if (k.halt) k.hp = 5; this.audio.sfx(k.halt ? 'tock' : 'tick'); this.audio.sfx('halt', k.halt ? 1 : 1.5); this.fx.ring(k.x, k.y + .1, k.z, k.halt ? SAND : CLONE[k.ci], { r: 2.2 }); this.fx.column(k.x, k.y, k.z, k.halt ? SAND : CLONE[k.ci], 14); this.ev?.('halt'); return true; },
  rally() { // all of you, one target, one moment
    const p = this.p, K = this.clones.filter((k) => !k.dead && !k.gone && !k.call); if (!this.abil.call || !K.length) return false; const f = this.aim(p, 20, PI); if (!f) { this.audio.sfx('cancel'); return false; } if (!this.spend(1)) return false; const a0 = Math.atan2(p.x - f.x, p.z - f.z); K.forEach((k, i) => { k.call = { t: 0, to: f.id, a: a0 + (i + 1) * TAU / (K.length + 1), x: k.x, y: k.y, z: k.z, did: 0 }; k.inv = 1; this.fx.column(k.x, k.y, k.z, CLONE[k.ci], 10); }); this.audio.sfx('call'); this.input.rumble(160, .4); const d = Math.hypot(f.x - p.x, f.z - p.z) - f.r; if (d < REACH[this.weapon] + 1.6 && p.gr) { p.atk = null; p.yaw = a0 + PI; this.attack(p.yaw); } this.ev?.('call'); return true;
  },
  stepCall(k, dt) {
    const c = k.call, f = this.foes.find((e) => e.id === c.to && !e.dead), t0 = c.t, ox = k.x, oy = k.y, oz = k.z, home = this.at(k.rec, k.t), hx = home.x + k.ox, hy = home.y + k.oy, hz = home.z + k.oz; c.t += dt; k.inv = .3; if (f) { const r = f.r + 1.25; c.tx = f.x + Math.sin(c.a) * r; c.tz = f.z + Math.cos(c.a) * r; const g = this.phys.ground(c.tx, c.tz, f.y + 1.5).y; c.ty = g > f.y - 3 ? g : f.y; c.w = c.a + PI; } else if (c.tx === undefined) { k.call = null; return; }
    const i = smooth(0, .2, c.t), o = smooth(.56, .8, c.t); k.x = lerp(lerp(c.x, c.tx, i), hx, o); k.y = lerp(lerp(c.y, c.ty, i), hy, o); k.z = lerp(lerp(c.z, c.tz, i), hz, o); k.yaw = o > 0 ? home.w : c.w; const W = WP[k.rec.w ?? this.weapon], n = W.d.length - 1; k.s = c.t < .16 || o > 0 ? { a: 'dash', v: 0 } : { a: 'hit', at: clamp((c.t - .16) / .4), ai: n, fin: true, v: 0 };
    if (f && t0 < .3 && c.t >= .3) f.hurt({ dmg: W.d[n], src: k.id, x: k.x, z: k.z, fin: true, w: k.rec.w ?? this.weapon, call: 1 }); if (c.t < .2 || o > 0) this.fx.spawn({ x: k.x, y: k.y + .5 + Math.random(), z: k.z, c: CLONE[k.ci], l: .35, s: .08 }); if (dt > 0) k.vel.set((k.x - ox) / dt, (k.y - oy) / dt, (k.z - oz) / dt); k.col.on = false; if (c.t >= .8) { k.call = null; this.poseClone(k, 0, true); }
  },
  swapCut(o, v, c) { // the thread between you and the clone cuts what stands across it
    const dx = v.x - o.x, dz = v.z - o.z, L = dx * dx + dz * dz; for (let i = 1; i < 16; i++) { const t = i / 16; this.fx.spawn({ x: o.x + dx * t, y: lerp(o.y, v.y, t) + 1, z: o.z + dz * t, vx: dx * .4, vz: dz * .4, c, l: .4, s: .045, k: 3.4, st: 1 }); } if (L < 1) return; const l = Math.sqrt(L);
    for (const e of this.foes) { if (e.dead || e.gone || e.off) continue; const t = clamp(((e.x - o.x) * dx + (e.z - o.z) * dz) / L); if (Math.hypot(e.x - o.x - dx * t, e.z - o.z - dz * t) > e.r + .7 || Math.abs(lerp(o.y, v.y, t) + 1 - e.y - (e.cy ?? 1)) > (e.vh ?? 1.4) + 1) continue; e.hurt({ dmg: 24, src: 'p', x: e.x - dx / l, z: e.z - dz / l, cut: 1, w: this.weapon }); this.ev?.('swapcut'); }
  },
};
