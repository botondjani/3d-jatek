// Magic, special blows and what happens when you act in step with your past. Spells and blows are recorded, so a loop repeats them too.
import * as A from './art.js';
import { REACH, CLONE } from './hero.js';
import { WP, ULT, POW, POWREST } from './game.js';
import { has } from './trials.js';
const { V, U, clamp, lerp, smooth } = A; const PI = Math.PI, TAU = PI * 2, wrap = (a) => { a = (a + PI) % TAU; return (a < 0 ? a + TAU : a) - PI; };
const SAND = 0xffd890, ICE = 0x9fdcff, VOID = 0xb890ff; export const MANA = 3; const SLOW = .2; // the still world: slow enough to dance round, not a photograph
let hoop; const hoopM = {}; export const cue = (ci) => { hoop ??= new A.THREE.RingGeometry(.93, 1, 40).rotateX(-PI / 2); const M = hoopM[ci] ??= A.glow(CLONE[ci], 2.4), m = new A.THREE.Mesh(hoop, M); m.position.y = .1; m.visible = false; return m; }; // closes in on a loop as its next blow comes
const col = (s, c) => s.isClone ? CLONE[s.ci] : c, sid = (s) => s.isClone ? s.id : 'p';

export const MOVES = {
  note(e) { if (this.rec) this.rec.E.push({ t: this.rec.t, q: this.rec.q, ...e }); },
  mana(v) { this.p.mp = clamp(this.p.mp + v, 0, MANA); },
  spend(n) { const p = this.p; if (p.mp < n - .001) { this.audio.sfx('cancel'); this.ui?.noMana?.(); return false; } p.mp -= n; return true; },
  // ---------- the still world: everything slows down, your past selves too. Only you do not ----------
  charge(v) { const p = this.p; if (!this.abil.still || this.ulT > 0 || p.ul >= 1) return; p.ul = Math.min(1, p.ul + v); if (p.ul >= 1) { this.audio.sfx('check'); this.fx.ring(p.x, p.y + .12, p.z, SAND, { r: 3, d: .6, w: .05 }); } },
  ult() {
    const p = this.p; if (!this.abil.still) return; if (this.ulT > 0) { this.ulT = 0; return; } if (p.ul < 1) { this.audio.sfx('cancel'); this.ui?.noUlt?.(); return; }
    this.ulT = this.ulD = ULT + .5 * (this.save?.grains?.length ?? 0); this.imT = 0; this.audio.sfx('still'); this.input.rumble(320, .5, .9); this.cam.kick = 10; this.fx.ring(p.x, p.y + .12, p.z, SAND, { r: 5, d: .5, w: .05, k: 1.6 }); this.fx.burst(p.x, p.y + 1, p.z, 40, SAND, { v: 9, g: 0, l: 1.4, s: .06 }); this.ev?.('ult');
  },
  stepUlt(dt, F) { // returns how fast the rest of the world runs
    const p = this.p, on = this.ulT > 0; if (on) { this.ulT = Math.max(0, this.ulT - dt); p.ul = this.ulT / this.ulD; if (this.ulT <= .12 && !this._ue) { this._ue = 1; this.audio.sfx('shift', .7); } if ((this.imT -= dt) <= 0 && Math.hypot(p.vx, p.vz) > 2) { this.imT = .1; this.image(SAND); } } else { this._ue = 0; this.charge(dt * .008); }
    { const D = this.dimT = clamp((this.dimT ?? 0) + (on ? dt / 1.1 : -dt / .6)); U.uDim.value = D > 0 ? 1.5 * (Math.exp(D * 8) - 1) : 0; if (D > 0) U.uDimC.value.set(p.x, p.y + 1, p.z); } /* another world opens out from you, and closes again into you */ if (!on && this.uk === 1) return 1; this.uk += ((on ? SLOW : 1) - this.uk) * Math.min(1, dt * 11); if (!on && this.uk > .985) this.uk = 1; this.lost += dt * (1 - this.uk); this.audio.still = this.uk < .6 ? 1 : 0; return this.uk;
  },
  // nearest foe roughly ahead of someone
  aim(s, range = 17, wide = 1.9) { let b = null, bs = 1e9; for (const e of this.foes) { if (e.dead || e.gone || e.off || Math.abs(e.y - s.y) > 7) continue; const dx = e.x - s.x, dz = e.z - s.z, d = Math.hypot(dx, dz), a = Math.abs(wrap(Math.atan2(dx, dz) - s.yaw)); if (d > range || (a > wide && d > 3)) continue; const q = d + a * 4 + (e.awake ? 0 : 6); if (q < bs) { bs = q; b = e; } } return b; },
  // everyone in a circle around someone
  area(s, r, dmg, o = {}) {
    let n = 0; for (const e of this.foes) { if (e.dead || e.gone || Math.hypot(e.x - s.x, e.z - s.z) > r + e.r || Math.abs(e.y + (e.cy ?? 1) - s.y - 1) > (e.vh ?? 1.4) + 1.4) continue; n++; e.hurt({ dmg, src: sid(s), x: s.x, z: s.z, ...o }); if (o.slam && e.mass <= 1 && !e.fly && !e.dead) { e.vy = 7.5; e.gr = false; e.stun = Math.max(e.stun, .95); } }
    for (const e of this.ents) if (e.struck && Math.hypot(e.x - s.x, e.z - s.z) < 1.6 && Math.abs(e.y - s.y) < 2.4) e.struck(this, s); return n;
  },
  // ---------- spells ----------
  stepMagic(dt) { // tap: a bolt. Hold: the great spell, on the ground a frost, in the air a vortex
    const p = this.p, I = this.input; p.castT = Math.max(0, (p.castT ?? 0) - dt); if (I.hit('great') && this.abil.vortex && p.mp >= 2) { p.mH = null; this.spend(2); this.note({ k: 'vortex', at: this.vortex(p) }); return; } /* a phone: held in the air */ if (I.hit('magic')) p.mH = 0; if (p.mH == null) return; const big = p.gr || !this.abil.vortex ? 'freeze' : 'vortex', can = this.abil[big] && p.mp >= 2;
    if (!I.held('magic')) { p.mH = null; if (this.spend(1)) { this.bolt(p); this.note({ k: 'bolt' }); } return; }
    p.mH += dt; if (can && p.mH > .06) { const h = this.rig.Hl.getWorldPosition(this._h ??= V(0, 0, 0)), a = Math.random() * TAU, c = big === 'freeze' ? ICE : VOID; this.fx.spawn({ x: h.x + Math.sin(a) * .7, y: h.y + (Math.random() - .5) * .9, z: h.z + Math.cos(a) * .7, vx: -Math.sin(a) * 3.4, vz: -Math.cos(a) * 3.4, c, l: .2, s: .05, k: 3 }); }
    if (p.mH > .3 && can) { p.mH = null; this.spend(2); const at = this[big](p); this.note({ k: big, at }); }
  },
  bolt(s) {
    const f = s.isClone ? this.aim(s, 17, .5) : this.aim(s), m = this.sync('bolt', sid(s), s), b = f ? null : this.ents.find((n) => n.bell && Math.hypot(n.x - s.x, n.z - s.z) < 14 && Math.abs(wrap(Math.atan2(n.x - s.x, n.z - s.z) - s.yaw)) < .5), T = f ? { x: f.x, y: f.y + (f.cy ?? 1), z: f.z } : b ? { x: b.x, y: b.y + 1.6, z: b.z } : { x: s.x + Math.sin(s.yaw) * 9, y: s.y + 1.2, z: s.z + Math.cos(s.yaw) * 9 }, me = !s.isClone;
    const y0 = s.y + 1.25, dx = T.x - s.x, dy = T.y - y0, dz = T.z - s.z, l = Math.hypot(dx, dy, dz) || 1, v = 21, ya = Math.atan2(dx, dz); if (me) { if (!this.p.atk && this.p.wallT <= 0) this.p.yaw = ya; this.p.castT = .24; this.input.rumble(50, .25); }
    this.shots.push({ x: s.x + Math.sin(ya) * .6, y: y0, z: s.z + Math.cos(ya) * .6, vx: dx / l * v, vy: dy / l * v, vz: dz / l * v, t: 0, l: 1.3, refl: true, mine: sid(s), to: f?.id, dmg: (me ? 20 : 12) * m, s: (me ? .24 : .17) * m, c: col(s, SAND) }); this.audio.sfx('bolt', me ? 1 : .6); this.fx.ring(s.x + Math.sin(ya) * .7, y0, s.z + Math.cos(ya) * .7, col(s, SAND), { r: me ? .8 : .5, d: .2, flat: false, yaw: ya }); if (me) this.ev?.('bolt');
  },
  freeze(s) {
    const me = !s.isClone, m = this.sync('freeze', sid(s), s), r = (me ? 6.5 : 4.5) * Math.sqrt(m), d = (me ? 2.7 : 1.4) * m, c = col(s, ICE); for (const e of this.foes) { if (e.dead || e.gone || e.off || (e.fi > 0 && !(m > 1 && e.fz > 0)) || Math.hypot(e.x - s.x, e.z - s.z) > r + e.r || Math.abs(e.y - s.y) > 5) continue; e.awake = true; e.fz = d; e.fi = d + (e.boss ? 7 : 2.5); if (!e.boss) { e.drop?.(); if (e.st !== 'idle') e.set('idle'); } this.fx.burst(e.x, e.y + (e.cy ?? 1), e.z, 12, ICE, { v: 3, g: 0, s: .08 }); }
    for (const o of this.shots) if (!o.refl && Math.hypot(o.x - s.x, o.y - s.y - 1, o.z - s.z) < r) o.t = 99; this.audio.sfx('freeze', me ? 1 : .5); for (const [q, t] of me ? [[r, .5], [r * .6, .35]] : [[r, .4]]) this.fx.ring(s.x, s.y + .12, s.z, c, { r: q, d: t, w: .09, k: me ? 2 : 1.2 }); this.fx.dust(s.x, s.y, s.z, me ? 26 : 10, 0xd8f0ff, r * 1.7);
    if (me) { this.p.castT = .4; this.fx.star(s.x, s.y + 1.2, s.z, ICE, 4, .16); this.cam.shake = Math.max(this.cam.shake, .3); this.cam.kick = 5; this.input.rumble(200, .5); this.ev?.('freeze'); }
  },
  vortex(s, e) {
    const me = !s.isClone, m = this.sync('vortex', sid(s), s), f = e?.at ?? this.aim(s, 14), x = f?.x ?? s.x + Math.sin(s.yaw) * 5, z = f?.z ?? s.z + Math.cos(s.yaw) * 5, g = this.phys.ground(x, z, (f?.y ?? s.y) + 1).y, y = g > s.y - 9 ? g : s.y; this.slow.push({ x, y, z, r: (me ? 6 : 4.2) * Math.sqrt(m), t: 2, k: .55, pull: 1, n: 0, src: sid(s), pw: (me ? 1 : .6) * m, c: col(s, VOID) }); this.audio.sfx('vortex', me ? 1 : .5); this.fx.ring(x, y + .12, z, col(s, VOID), { r: 6, d: .5 }); if (me) { this.p.castT = .4; this.input.rumble(260, .4); this.cam.kick = 4; this.ev?.('vortex'); } return { x, y: f?.y ?? s.y, z };
  },
  stepPull(dt) {
    for (const v of this.slow) { if (!v.pull) continue; const n0 = v.n; v.n += dt; const tick = Math.floor(n0 / .4) !== Math.floor(v.n / .4), end = v.t - dt <= 0; for (const e of this.foes) { if (e.dead || e.gone || e.off) continue; const dx = v.x - e.x, dz = v.z - e.z, d = Math.hypot(dx, dz); if (d > v.r + e.r || Math.abs(e.y - v.y) > 5) continue; if (!e.boss && !e.ghosty) { const q = Math.min(1, d) * 46 * dt / (d || 1); e.kx += dx * q; e.kz += dz * q; e.stun = Math.max(e.stun, .12); if (!e.fly) e.vy = Math.max(e.vy, end ? 6 : 1.6 - (e.y - v.y) * 1.2); } if (end) e.hurt({ dmg: 18 * v.pw, src: v.src, x: v.x, z: v.z, fin: true, nj: 1 }); else if (tick) e.hurt({ dmg: 5 * v.pw, src: v.src, x: v.x, z: v.z, nj: 1, soft: 1 }); }
      if (end) { this.audio.sfx('slam'); this.fx.star(v.x, v.y + 1.4, v.z, v.c, 5, .2); this.fx.ring(v.x, v.y + .12, v.z, v.c, { r: v.r, d: .4, w: .16 }); this.fx.burst(v.x, v.y + 1.2, v.z, 36, v.c, { v: 11, g: -4 }); this.cam.shake = Math.max(this.cam.shake, .4); } else if (tick) this.fx.ring(v.x, v.y + .1, v.z, v.c, { r: v.r * .8, d: .4, w: .05, k: 1.2 }); }
  },
  // ---------- blows ----------
  startCut() { const p = this.p; p.cut = { hit: [], did: 0, d: p.dashT + .07 }; p.dashT = p.cut.d; p.cv = 0; p.cvd = Math.max(.19, p.cut.d); /* the arm takes its time, the edge does not */ this.audio.sfx('swing', 2); this.audio.sfx('swing'); },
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
    const p = this.p; p.pdCd = 1.2; p.ctrT = 1.9; this.dream = 1.05; this.mana(1); this.charge(.08); this.audio.sfx('dodge'); this.input.rumble(120, .2, .7); this.cam.kick = 7; this.image(0xffffff); this.fx.ring(p.x, p.y + 1, p.z, 0xcfefff, { r: 5, d: .6, w: .04, k: 1.4 }); this.fx.star(p.x, p.y + 1.1, p.z, 0xcfefff, 3.4, .16); this.ev?.('dodge');
  },
  // ---------- in step with your past ----------
  // A loop only ever repeats what you did. Do something at the same moment as one, and the two add up: the more of you, the more time bends
  // the power blow: whenever a loop is about to strike something near you, a ring closes on it. Strike as it closes and the blows become one
  findPower(dt) {
    const p = this.p; let b = null; if (!(this.pwCd > this.real) && !this.cut && p.hp > 0) for (const k of this.clones) { if (k.dead || k.gone) continue; const R = k.rec; if (!R.cues) { let l = -9; R.cues = R.E.filter((e) => ['hit', 'cut', 'slam'].includes(e.k) && e.q - l > 1.1 && (l = e.q, 1)); } const c = R.cues.find((e) => e.t > k.t); if (!c || c.q - k.q > 1.15 || this.cuts(k, c.q - k.q)) continue; const s = this.at(R, c.t), w = c.q - k.q, r = c.k === 'hit' ? REACH[c.w] + .5 : 3; for (const e of this.foes) if (e.awake && !e.dead && !e.off && !e.gone && Math.hypot(e.x - s.x, e.z - s.z) < r + e.r && Math.abs(e.y - s.y) < 3 && Math.hypot(e.x - p.x, e.z - p.z) < e.r + 6.5 && (!b || w < b.t)) b = { e, t: w, id: k.id, c: c.t }; }
    const o = this.pw; if (!b && o && o.t < .1 && o.t > -.22 && !(this.pwCd > this.real)) { o.t -= dt; return; } /* a moment late is still in time */ this.pw = b; if (b && b.t < POW && !(o && o.id === b.id && o.c === b.c && o.t < POW)) this.audio.sfx('ratchet');
  },
  power(e, n) {
    if (this.pwCd > this.real) return; const calm = this.real < (this._ps ?? 0); this._ps = this.real + 14; this.pwCd = this.real + POWREST; this.pw = null; this.powT = 0; const p = this.p, y = e.y + (e.cy ?? 1), L = [p, ...this.clones.filter((k) => !k.dead && !k.gone && Math.hypot(k.x - e.x, k.z - e.z) < 6).slice(0, n - 1)];
    for (const s of L) { const dx = e.x - s.x, dz = e.z - s.z, l = Math.hypot(dx, dz) || 1, c = s === p ? 0xffe0a0 : CLONE[s.ci]; this.fx.streaks(s.x, s.y + 1.1, s.z, dx / l, dz / l, 16, c, { v: 22, wide: .16, s: .07, l: .4 }); this.fx.ring(e.x, y, e.z, c, { r: 3.4 + n * .5, d: .45, w: .1, k: 1.8, flat: false, yaw: Math.atan2(dx, dz) }); }
    this.fx.star(e.x, y, e.z, 0xffb850, 2.4 + n * .5, .2); this.fx.ring(e.x, e.y + .16, e.z, 0xffc860, { r: 6 + n * 1.5, d: .6, w: .14, k: 2 }); this.fx.dust(e.x, e.y, e.z, 24, 0xffe0b0, 11); this.audio.sfx('slam'); this.audio.sfx('blast'); this.input.rumble(240, .9); this.hitstop(calm ? .07 : .14); this.cam.shake = Math.max(this.cam.shake, calm ? .35 : .7); if (!calm) this.cam.kick = 9; /* the full show only when it is news */ this.charge(.06); this.stats.power = (this.stats.power ?? 0) + 1;
    const d = WP[this.weapon].d.at(-1); for (const f of [...this.foes]) if (f !== e && !f.dead && !f.gone && !f.off && f.awake && Math.hypot(f.x - e.x, f.z - e.z) < 4.5 + f.r && Math.abs(f.y - e.y) < 3) f.hurt({ dmg: d * .6, src: 'env', x: e.x, z: e.z, fin: !(f.fz > 0), nj: 1, ctr: 1 }); if (!e.dead) e.hurt({ dmg: d * (.6 + n * .65) * (has(this, 2) ? 1.25 : 1), src: 'env', x: p.x, z: p.z, fin: true, nj: 1, ctr: 1 }); this.ui?.power?.(n); this.ev?.('power');
  },
  twist(e, n, w) {
    const B = this.abil, c = CLONE[n % 3]; if (!B.twist) return; if (!(this._tw > this.real)) { this._tw = this.real + 3.5; this.dream = Math.max(this.dream, .75); this.audio.sfx('dodge'); this.fx.ring(e.x, e.y + .14, e.z, 0xffe0a0, { r: 8, d: .8, w: .05, k: 1.6 }); this.ev?.('twist'); }
    if (n < 3 || !B.tloop || e.dead || e.ghosty) return; const big = n > 3 && B.rupt, on = this.echo.find((q) => q.e === e); if (on) { if (big && !on.big) { on.big = true; on.n = 6; this.rupture(e); } return; } if (this._tl > this.real) return; this._tl = this.real + 6;
    this.echo.push({ e, x: e.x, y: e.y, z: e.z, t: 0, k: 0, n: big ? 6 : 3, big, dmg: WP[w ?? this.weapon].d.at(-1) * .7 }); this.audio.sfx('call'); this.input.rumble(220, .7); this.fx.gears(e.x, e.y + e.cy, e.z, 8); this.fx.column(e.x, e.y, e.z, c, 26); if (big) this.rupture(e); this.ev?.('tloop');
  },
  rupture(e) { for (const f of this.foes) if (f !== e && !f.dead && !f.gone && !f.off && !(f.fi > 0) && Math.hypot(f.x - e.x, f.z - e.z) < 14) { f.awake = true; f.fz = 2.2; f.fi = 5; } for (const s of this.shots) if (!s.refl) s.t = 99; this.eng.fx.flash = .4; this.eng.fx.flashC.set(0xffe0a0); this.cam.shake = .7; for (const [r, d] of [[6, .5], [12, .8]]) this.fx.ring(e.x, e.y + .16, e.z, 0xffe0a0, { r, d, w: .09 }); this.audio.sfx('shatter'); this.ev?.('rupt'); },
  stepEcho(dt) { // whoever is caught lives through the same blow again and again, on the same spot
    for (const q of this.echo) { const e = q.e; if (e.dead || e.gone) { q.k = q.n; continue; } e.stun = Math.max(e.stun, .25); e.kx = e.kz = 0; if (!e.boss) { e.x = lerp(e.x, q.x, Math.min(1, dt * 14)); e.z = lerp(e.z, q.z, Math.min(1, dt * 14)); } q.t += dt; if (q.t < .34) continue; q.t = 0; q.k++; const c = CLONE[q.k % 3], a = q.k * 2.1, x = e.x + Math.sin(a) * 1.8, z = e.z + Math.cos(a) * 1.8; this.audio.sfx(q.k % 2 ? 'tick' : 'tock'); this.fx.ring(e.x, e.y + e.cy, e.z, c, { r: 2.6, d: .3, w: .06, flat: false, yaw: a }); this.fx.streaks(x, e.y + e.cy, z, -Math.sin(a), -Math.cos(a), 10, c, { v: 18, wide: .2, s: .05 }); e.hurt({ dmg: q.dmg, src: 'env', x, z, fin: q.k === q.n, nj: 1, w: 'dual' }); }
    if (this.echo.length) this.echo = this.echo.filter((q) => q.k < q.n);
  },
  sync(k, id, s) { // the same spell at the same moment: stronger
    const L = this._sy = (this._sy ?? []).filter((q) => this.t - q.t < .35 && q.t <= this.t), n = 1 + new Set(L.filter((q) => q.k === k && q.id !== id).map((q) => q.id)).size; L.push({ k, id, t: this.t }); if (n > 1) { this.audio.sfx('joint'); this.fx.star(s.x, s.y + 1.2, s.z, SAND, 3.2, .18); this.fx.ring(s.x, s.y + .12, s.z, SAND, { r: 4, d: .5, w: .07 }); this.ev?.('syncspell'); } return 1 + (n - 1) * .5;
  },
};
