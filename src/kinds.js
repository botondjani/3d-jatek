// Four more machines, each asking for a different answer, and the dummy you practise on.
import * as A from './art.js';
import { Foe, Guard } from './enemies.js';
import { wrap, turn } from './game.js';
const { THREE, V, lerp, clamp, smooth, at, merge, mesh, paint, box, cyl, mixc, gearGeo } = A; const PI = Math.PI;
const metal = () => A.mat({ rim: .9, metalness: .45, roughness: .5 }), protos = {}, proto = (k, f) => (protos[k] ??= f()).clone();
const glowing = (g, c, k = 4) => { const m = new THREE.Mesh(g, A.glow(c, k)); return m; };
const ray = (c, w = .05) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, w, 1), A.glow(c, 2.4)); m.userData.nf = true; m.visible = false; m.frustumCulled = false; return m; };
const span = (m, a, b) => { m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); m.scale.z = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z); m.lookAt(b.x, b.y, b.z); m.visible = true; };

// ---------- Ticker: a pocket watch on legs. Runs at you and goes off, hurting everyone near, its friends too ----------
const tickerM = () => { const g = new THREE.Group(), P = [at(cyl(.4, .4, .26, 14, 0xc08a3e, .01), 0, .62, 0, PI / 2 - .25), at(paint(new THREE.TorusGeometry(.4, .05, 5, 16), 0x7a4a34), 0, .65, .12, -.25), at(cyl(.07, .07, .16, 6, 0x7a4a34), 0, 1.06, -.1), at(paint(new THREE.TorusGeometry(.1, .025, 4, 10), 0xd8b060), 0, 1.2, -.13)]; for (const s of [-1, 1]) for (const z of [-.22, .22]) P.push(at(cyl(.03, .045, .5, 5, 0x5a3a30), s * .4, .5, z, 0, 0, s * 1.05), at(cyl(.012, .035, .5, 5, 0x5a3a30), s * .6, .24, z * 1.3, 0, 0, -s * .12)); g.add(mesh(merge(P), metal())); g.add(glowing(at(new THREE.CircleGeometry(.31, 16), 0, .655, .135, -.25), 0xffb050, 1.6), new THREE.Mesh(merge([at(new THREE.BoxGeometry(.035, .24, .02), 0, .74, .14, -.25), at(new THREE.BoxGeometry(.17, .035, .02), .07, .65, .165, -.25)]), new THREE.MeshBasicMaterial({ color: 0x2a1408 }))); return g; };
export class Ticker extends Foe {
  constructor(G, x, y, z, o = {}) { super(G, x, y, z, { hp: 16, r: .5, h: 1.2, cy: .65, vh: .9, see: 16, mass: .6, fu: 0, ph: Math.random() * 6, ...o }); this.b = proto('t', tickerM); this.g.add(this.b); this.kind = 'ticker'; }
  light(d) { if (this.fu) return; this.fu = 1; this.G.addHz({ k: 'disc', x: this.x, y: this.y, z: this.z, r: 2.8, delay: d, life: .1, own: this.id, ff: 1, shake: .3, c: 0xff9a3a, snd: 'blast' }); this.G.audio.sfx('warn', 1.7); }
  onhit(o) { if (this.hp <= 0) return; const dx = this.x - o.x, dz = this.z - o.z, l = Math.hypot(dx, dz) || 1; this.kx = dx / l * 15; this.kz = dz / l * 15; this.vy = 5; this.gr = false; this.light(.75); } // hit it once and it flies off, already ticking
  tick(dt, G) {
    super.tick(dt, G); if (this.dead || !this.fu) return; const h = G.hz.find((q) => q.own === this.id); if (h && h.t < h.delay) { const y = G.phys.ground(this.x, this.z, this.y + .6).y; h.x = this.x; h.z = this.z; if (y > -1e8) h.y = y; return; }
    for (const n of G.ents) n.blasted?.(this.x, this.y + .6, this.z, G); G.fx.star(this.x, this.y + .7, this.z, 0xffb050, 4.5, .18); G.fx.dust(this.x, this.y, this.z, 12, 0xe8dcc8, 6); this.die();
  }
  ai(dt, G) { const a = this.target(); if (!a) return; const d = this.dist(a), y = this.dirTo(a); if (this.fu) return; this.yaw = turn(this.yaw, y, dt * 6); if (d < 1.9 && Math.abs(a.y - this.y) < 1.5) return this.light(.85); if (this.cd <= 0) this.walk(this.yaw + Math.sin(this.t * 2.3 + this.ph) * .5, 5.6); }
  pose(dt) { this.ph += (dt ?? 0) * (3 + Math.hypot(this.wx, this.wz) * 3); const b = this.b, mv = Math.min(1, Math.hypot(this.wx, this.wz) / 3), f = this.fu ? 1 + Math.abs(Math.sin(this.ph * 7)) * .22 : 1; b.position.y = Math.abs(Math.sin(this.ph)) * .12 * mv; b.rotation.z = Math.sin(this.ph) * .16 * mv; b.scale.setScalar(1.15 * f); }
}

// ---------- Bellkeeper: shelters everyone it is chained to. It never fights, it only keeps away ----------
const wardenM = () => { const g = new THREE.Group(), prof = [[.1, 1.5], [.34, 1.42], [.5, 1.1], [.6, .5], [.86, .05], [.8, 0], [.5, .4], [.1, 1.2]].map((q) => new THREE.Vector2(...q)); g.add(mesh(merge([at(paint(new THREE.LatheGeometry(prof, 12).toNonIndexed(), (x, y) => mixc(0x5a6a8a, 0xd8c08a, clamp(y / 1.5))), 0, .5, 0), at(cyl(.18, .26, .3, 8, 0xd8b060), 0, 2.08, 0), at(paint(new THREE.TorusGeometry(.62, .05, 4, 20), 0xd8b060), 0, 1.12, 0, PI / 2)].map((q) => { const n = q.index ? q.toNonIndexed() : q; n.deleteAttribute('uv'); return n; })), A.mat({ rim: 1.1, metalness: .45, roughness: .45, side: 2 }))); g.add(glowing(at(new THREE.SphereGeometry(.17, 10, 8), 0, .42, 0), 0xffe0a0, 4)); for (const s of [-1, 1]) g.add(glowing(at(new THREE.SphereGeometry(.06, 6, 5), s * .16, 1.62, .4), 0xffe0a0, 5)); const h = glowing(new THREE.TorusGeometry(.8, .03, 4, 28), 0xffe0a0, 2.4); h.position.y = 2.45; h.rotation.x = PI / 2; g.add(h); return g; };
export class Warden extends Foe {
  constructor(G, x, y, z, o = {}) { super(G, x, y, z, { hp: 44, r: .75, h: 2.6, cy: 1.5, vh: 1.6, see: 18, fly: true, ph: Math.random() * 6, ...o }); this.b = proto('w', wardenM); this.g.add(this.b); this.kind = 'warden'; this.fy = this.hy + .35; this.y = this.fy; this.rays = [0, 1, 2, 3].map(() => ray(0xffe0a0)); G.eng.scene.add(...this.rays); }
  drop() { for (const h of this.G.hz) if (h.own === this.id && h.t < h.delay) h.t = 1e3; }
  load(s) { const p = this.ph; super.load(s); this.ph = p; } // its wheel only turns, it has no past to go back to
  kept() { return this.G.foes.filter((f) => f !== this && !f.dead && !f.off && f.awake && !f.boss && f.kind !== 'warden' && f.kind !== 'dummy' && this.dist(f) < 14).slice(0, 4); }
  ai(dt, G) {
    const p = G.p, d = this.dist(p), y = this.dirTo(p), hx = this.hx - this.x, hz = this.hz - this.z, h = Math.hypot(hx, hz); this.fy = this.hy + .35; const K = this.kept(); for (const f of K) f.wd = .25; if (this.st === 'ring') { if (this.t > 1.2) { this.set('idle'); this.cd = 3.5; } return; } this.yaw = turn(this.yaw, y, dt * 4);
    if (d < 3 && this.cd <= 0) { this.set('ring'); G.addHz({ k: 'disc', x: this.x, y: this.hy, z: this.z, r: 3.3, delay: .85, life: .14, own: this.id, c: 0xffd070, snd: 'bell' }); return; } if (d < 7.5 && K.length) { /* alone it has nothing left to run for */ const a = h > 4.5 ? Math.atan2(hx, hz) + (Math.abs(wrap(Math.atan2(hx, hz) - y)) < 1 ? 1.3 : 0) : y + PI; this.wx = Math.sin(a) * 3; this.wz = Math.cos(a) * 3; }
  }
  show(dt) { super.show(dt); const L = this.dead || this.off || !this.awake || this.fz > 0 || this.stun > 0 ? [] : this.kept(); this.rays?.forEach((m, i) => { const f = L[i]; if (f) span(m, { x: this.x, y: this.y + 1.7, z: this.z }, { x: f.x, y: f.y + f.cy, z: f.z }); else m.visible = false; }); }
  free() { this.rays.forEach((m) => { m.removeFromParent(); m.geometry.dispose(); }); }
  pose(dt) { this.ph += (dt ?? 0) * 2; const b = this.b; b.position.y = Math.sin(this.ph) * .14; b.rotation.z = Math.sin(this.ph * .8) * .07 + (this.st === 'ring' ? Math.sin(this.ph * 11) * .2 : 0); b.children.at(-1).rotation.z = this.ph; }
}

// ---------- Twins: one life in two bodies. The fallen one gets up unless the other falls too ----------
const DOWN = 4;
export class Twin extends Guard {
  constructor(G, x, y, z, o = {}) { super(G, x, y, z, { hp: 64, dn: 0, ...o }); this.kind = 'twin'; this.r = .75; this.ln = ray(0x7fe8ff, .06); G.eng.scene.add(this.ln); }
  model() { const m = proto('tw', () => A.rustguard({ col: [0xb8c4d8, 0x5a6a94], ver: 0xe8c070, eye: 0x7fe8ff })); m.scale.setScalar(.8); return m; }
  static pair(a, b) { a.tw = b; b.tw = a; }
  guard(o) { return o.fz ? 1.25 : 1; }
  hurt(o) { if (this.dn <= 0) super.hurt(o); }
  die(why) { const t = this.tw; if (this.dead) return; if (why !== 'fall' && t && !t.dead && t.dn <= 0) { this.dn = DOWN; this.hp = 0; this.fz = 0; this.stun = 0; this.set('idle'); this.drop(); this.G.audio.sfx('break', .7); this.G.fx.gears(this.x, this.y + this.cy, this.z, 8); this.G.fx.ring(this.x, this.y + .15, this.z, 0x7fe8ff, { r: 3, d: .6 }); this.G.ev?.('twindown'); return; } this.dn = 0; super.die(); if (t && !t.dead && t.dn > 0) t.die(); }
  tick(dt, G) {
    if (this.dn > 0 && !this.dead) { const a = Math.ceil(this.dn * 2); this.dn -= dt; if (Math.ceil(this.dn * 2) !== a) G.fx.ring(this.x, this.y + .12, this.z, 0x7fe8ff, { r: .6 + this.dn * .55, d: .45, w: .08 }); if (this.dn <= 0) { this.dn = 0; this.hp = this.max * .5; this.cd = .8; G.audio.sfx('clone'); G.fx.column(this.x, this.y, this.z, 0x7fe8ff, 22); } this.show(dt); return; }
    super.tick(dt, G);
  }
  show(dt) { super.show(dt); const t = this.tw, m = this.ln; if (!m) return; if (t && !this.dead && !t.dead && !this.off && this.awake && this.id < t.id) span(m, { x: this.x, y: this.y + 1.3, z: this.z }, { x: t.x, y: t.y + 1.3, z: t.z }); else m.visible = false; }
  free() { this.ln.removeFromParent(); this.ln.geometry.dispose(); }
  pose(dt) { super.pose(dt); this.sh.visible = false; if (this.dn > 0) { const k = Math.min(1, (DOWN - this.dn) * 4, this.dn * 3); this.b.rotation.x = 1.25 * k; this.b.position.y = .25 * k; this.b.rotation.z = Math.sin(this.G.real * 24) * .03; } }
}

// ---------- Mirage: only truly here for one beat out of three. Learn the beat, freeze it, slow the world or strike as two ----------
const PER = 3.4, HERE = 1.15;
const mirageG = () => merge([at(paint(A.jit(new THREE.ConeGeometry(.72, 2.1, 9, 3, true), .07, 4), (x, y) => mixc(0x1c1440, 0x8a5ad0, clamp(y * .4 + .5))), 0, 1.25, 0), at(paint(new THREE.SphereGeometry(.34, 10, 8), 0x2a1c58), 0, 2.25, .02), at(gearGeo(.52, 12, .08, 4, 0xe0b8ff), 0, 2.3, -.22), ...[-1, 1].flatMap((s) => [at(cyl(.05, .08, .9, 5, 0x5a3a98), s * .55, 1.55, .3, -1, 0, s * .5), at(paint(new THREE.ConeGeometry(.1, 1.25, 4), 0xf0e0ff), s * .78, 1.35, 1, 1.75, 0, 0, [1, 1, .35])])].map((q) => { const n = q.index ? q.toNonIndexed() : q; n.deleteAttribute('uv'); return n; }));
let mG;
export class Mirage extends Foe {
  constructor(G, x, y, z, o = {}) { super(G, x, y, z, { hp: 58, r: .7, h: 2.6, see: 16, fly: true, of: 0, ph: Math.random() * 6, ...o }); mG ??= mirageG(); this.kind = 'mirage'; this.b = new THREE.Group(); this.so = mesh(mG, A.mat({ rim: 2, side: 2, roughness: .5 })); this.gm = A.ghostMat(0xb890ff, .55); this.gh = new THREE.Mesh(mG, this.gm); this.gh.userData.nf = true; const e = glowing(merge([-1, 1].map((s) => at(new THREE.SphereGeometry(.05, 6, 5), s * .13, 2.28, .33))), 0xf0c0ff, 5); this.b.add(this.so, this.gh, e); this.g.add(this.b); this.fy = this.hy + .3; this.y = this.fy; }
  beat() { return ((this.G.t + this.of) % PER + PER) % PER; } here() { return this.fz > 0 || this.beat() < HERE; }
  guard(o) { return this.here() ? 1.25 : o.blast || o.slam ? .8 : 0; }
  drop() { for (const h of this.G.hz) if (h.own === this.id && h.t < h.delay) h.t = 1e3; }
  ai(dt, G) {
    const a = this.target(); if (!a) return; const d = this.dist(a), y = this.dirTo(a), q = this.beat(); this.fy = Math.max(G.phys.ground(this.x, this.z, this.y + 2).y, Math.min(this.hy, a.y) - 1) + .3; if (q < HERE) { this.m.s = 0; return; }
    if (!this.m.s) { this.yaw = turn(this.yaw, y, dt * 6); if (d > 2.4) { this.wx = Math.sin(y) * 5.4; this.wz = Math.cos(y) * 5.4; } if (q > PER - .62) { this.m.s = 1; if (d < 5) { G.addHz({ k: 'sector', x: this.x, y: this.fy, z: this.z, yaw: this.yaw, half: .95, r: 3.7, delay: .68, life: .14, own: this.id, c: 0xc890ff, shake: .2 }); G.audio.sfx('warn', .8); } } }
  }
  pose(dt) { this.ph += (dt ?? 0) * 2; const h = this.here(), q = this.beat(), b = this.b; if (h !== this._h) { this._h = h; if (this.awake && dt) this.G.fx.ring(this.x, this.y + 1.3, this.z, 0xd8b0ff, { r: 1.8, d: .3, w: .05, flat: false, yaw: this.G.cam.yaw }); } this.so.visible = h; this.gh.visible = !h; this.gm.uniforms.uA.value = .35 + .35 * smooth(PER - .7, PER, q); b.position.y = Math.sin(this.ph) * .12; b.rotation.x = q > PER - .6 ? -.25 * smooth(PER - .6, PER, q) : q < .4 ? .45 * (1 - q / .4) : .05; b.rotation.z = Math.sin(this.ph * .7) * .06; this.settle(dt, b); }
  free() { this.gm.dispose(); }
}

// ---------- Dummy: takes everything. The one with the arm swings slowly, over and over, for you to dodge ----------
const dummyM = (arm) => { const g = new THREE.Group(), P = [at(cyl(.1, .13, 1.2, 7, 0x6a4a3a), 0, .6, 0), at(cyl(.55, .62, .16, 10, 0x8a6a4a), 0, .08, 0), at(cyl(.42, .34, .95, 10, 0xe0c090, .03), 0, 1.45, 0), at(paint(new THREE.SphereGeometry(.3, 10, 8), 0xe8cc9c), 0, 2.2, 0), at(cyl(.08, .08, arm ? 1.1 : 1.7, 6, 0x6a4a3a), arm ? -.3 : 0, 1.65, 0, 0, 0, PI / 2), at(gearGeo(.24, 10, .06, 4, 0xc89a4a), 0, 1.5, .4)]; g.add(mesh(merge(P.map((q) => { const n = q.index ? q.toNonIndexed() : q; n.deleteAttribute('uv'); return n; })), A.mat({ rim: .7 }))); const h = new THREE.Group(); h.position.set(.5, 1.65, 0); if (arm) h.add(mesh(merge([at(cyl(.06, .06, 1.9, 6, 0x6a4a3a), 0, 0, .9, PI / 2), at(box(.3, .3, .5, 0xc87a4a, .03), 0, 0, 1.8)]), A.mat({ rim: .7 }))); g.add(h); return g; };
export class Dummy extends Foe {
  constructor(G, x, y, z, o = {}) { super(G, x, y, z, { hp: 1e6, r: .55, see: 60, mass: 4, arm: 0, ...o }); this.kind = 'dummy'; this.b = dummyM(this.arm); this.g.add(this.b); this.w = 0; }
  ai(dt, G) { this.hp = this.max; const dx = this.hx - this.x, dz = this.hz - this.z; this.wx = dx * 3; this.wz = dz * 3; if (!this.arm) return; const d = this.dist(G.p); if (this.st === 'wind') { if (this.t > 1.3) { this.set('idle'); this.cd = 2.2; } return; } this.yaw = turn(this.yaw, this.dirTo(G.p), dt * 3); if (this.cd <= 0 && d < 4.4) { this.set('wind'); G.addHz({ k: 'sector', x: this.x, y: this.y, z: this.z, yaw: this.yaw, half: .8, r: 3.4, delay: 1, life: .14, own: this.id }); G.audio.sfx('warn'); } }
  pose(dt) { this.w = Math.max(0, (this._sq ?? 0) * .5); this.b.rotation.x = -this.w * .5 * Math.sin(this.G.real * 18); const h = this.b.children[1], t = this.st === 'wind' ? this.t : 9; h.rotation.y = t < .95 ? 1.5 * smooth(0, .7, t) : t < 1.3 ? lerp(1.5, -1.3, smooth(.95, 1.08, t)) : 0; }
}
