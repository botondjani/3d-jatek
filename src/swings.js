// Blows. Each is the path of a blade: an arc on a tilted plane round the chest, or a thrust. The arms are solved to follow the hand, the light follows the blade.
// A blow always starts from where the last one really ended, so any two of them join. Damage and timing live in the game; a style only decides how it looks.
import * as A from './art.js';
const { THREE, V, lerp, clamp, smooth } = A; const PI = Math.PI, RAD = PI / 180;
// t: tilt of the plane (0 level, + climbs to the left), from a to b (degrees: 0 ahead, + left), r reach of the hand, x,h centre
const K = (t, a, b, o) => ({ t: t * RAD, a: a * RAD, b: b * RAD, r: .46, x: 0, h: .42, ...o }), stab = (x = -.1, h = .4) => ({ stab: 1, t: 0, a: 0, b: 0, x, h }), mir = (k) => ({ ...k, t: -k.t, a: -k.a, b: -k.b, x: -k.x });
const S = (R, o) => ({ R, ...o }), L = (k, o) => ({ L: mir(k), ...o }), B = (k, o) => ({ R: k, L: mir(k), ...o }), T = (k, o) => ({ R: k, two: 1, ...o });
const fall = K(-36, -125, 115), rise = K(-36, 118, -120), flat = K(-6, -130, 120), back = K(38, 120, -118), up = K(42, -120, 118), chop = K(84, 165, -62, { x: -.04 }), out = K(-4, -92, -78), wide = K(-8, -120, 105);
// five ways to fight with every weapon: 0-3 take turns on the ground, 4 is for the air; 5 the cut out of a dash, 6 the slam
export const STYLES = {
  sword: [[S(fall), S(rise), T(chop, { hop: 1 })], [S(flat), S(back), S(wide, { spin: [.02, .52, 1] })], [S(up), S(K(24, 122, -122)), T(stab(-.04), { long: 1 })], [S(stab()), S(rise), S(K(50, -135, 130), { spin: [0, .5, 1], hop: 1 })], [S(K(-14, -125, 120)), S(K(-20, 122, -120)), T(K(88, 170, -75), { flip: 1 })], [S(K(-8, -118, 128))], [T(chop)]],
  dual: [[S(fall), L(fall), S(rise), B(rise), B(chop, { hop: 1 })], [S(flat), L(flat), S(up), B(out, { spin: [.05, .62, 1] }), B(K(-44, -130, 95), { hop: 1 })], [S(stab()), L(stab()), S(back), B(K(-10, 100, -118)), B(out, { spin: [0, .56, -1], hop: 1 })], [S(up), L(up), B(stab()), B(fall), B(K(86, 170, -70, { x: -.14 }), { flip: 1 })], [S(flat), L(flat), S(rise), B(K(-10, 100, -118)), B(K(86, 170, -75, { x: -.14 }), { flip: 1 })], [B(K(-8, 105, -118))], [B(chop)]],
  scythe: [[T(K(-14, -135, 130)), T(chop, { hop: 1 })], [T(K(36, -125, 125)), T(K(-8, 120, -115), { spin: [0, .5, -1] })], [T(K(-30, 130, -125)), T(K(-10, -130, 110), { spin: [0, .5, 1], hop: 1 })], [T(K(10, 125, -125), { spin: [.02, .56, -1] }), T(K(66, -150, 112), { hop: 1 })], [T(K(-20, -130, 125)), T(K(88, 170, -75), { flip: 1 })], [T(K(-8, -118, 128))], [T(chop)]],
};
export const style = (w, s, i) => { const q = STYLES[w]?.[s]; return q && q[Math.min(i, q.length - 1)]; };
export const sideOf = (w, s, i) => { const st = style(w, s, i); return st ? (st.spin ? st.spin[2] : st.R && st.L ? 0 : dirOf(main(st))) : 0; }; // where a blow throws what it hits
export const main = (st) => st.R ?? st.L, dirOf = (k) => (k.stab ? 0 : Math.sign(k.b - k.a) * Math.cos(k.t)); // + the blade goes left
const LEN = { sword: 1.85, minute: 1.32, hour: 1.12, scythe: 1.75 }, C0 = .16, C1 = .5; // the cut lies between these parts of a blow
const cut = (t) => smooth(C0, C1, t), ang = (k, t) => { const g = Math.sign(k.b - k.a), e = cut(t); return k.a + (k.b - k.a) * e + g * .24 * (1 - (1 - clamp((t - C1) / .32)) ** 2) - g * .22 * smooth(0, C0, t) * (1 - e); };
const h = V(0, 0, 0), d = V(0, 0, 0), x = V(0, 0, 0), z = V(0, 0, 0), M = new THREE.Matrix4();
function path(k, t) { // where hand, blade and edge are at this moment, seen from the hips
  if (k.stab) { const e = smooth(C0, .36, t), w = smooth(.62, 1, t) * .3; h.set(k.x + Math.sign(k.x) * .12 * (1 - e), k.h - .06 + e * .08, lerp(-.2, .56, e - w)); d.set(-k.x * .25 * e, .02 - .1 * (1 - e), 1).normalize(); x.set(1, 0, 0); return; }
  const c = Math.cos(k.t), s = Math.sin(k.t), u = ang(k, t + .035), a = ang(k, t), g = Math.sign(k.b - k.a) || 1; h.set(k.x + c * Math.sin(u) * k.r, k.h + s * Math.sin(u) * k.r, .06 + Math.cos(u) * k.r * 1.08); d.set(c * Math.sin(a), s * Math.sin(a), Math.cos(a)); x.set(c * Math.cos(a), s * Math.cos(a), -Math.sin(a)).multiplyScalar(g);
}
export const turnOf = (st, t) => (st.spin ? (1 - (1 - clamp((t - st.spin[0]) / (st.spin[1] - st.spin[0]))) ** 2.4) * PI * 2 * st.spin[2] : 0), flipOf = (st, t) => (st.flip ? smooth(0, .52, t) * PI * 2 : 0);
// the rest of the body: hips lead, head stays on the target, weight goes into the front foot
export function stance(st, s, q, i) {
  const t = s.at ?? 0, k = main(st), e = smooth(C0 - .07, C1 - .06, t), g = dirOf(k), v = Math.abs(Math.sin(k.t)) * (k.stab ? 0 : 1), wd = 1 - smooth(.74, 1, t) * .6, both = st.R && st.L, ty = k.stab ? lerp(-.75, .55, e) * (st.L && !st.R ? -1 : 1) * (both ? 0 : 1) : both ? 0 : lerp(-.78, .85, e) * g, down = !k.stab && k.t > 1 && k.b < k.a, m = (i & 1) === (g < 0 ? 1 : 0) ? 1 : -1;
  const F = st.long ? 1.25 : .95, bk = st.long ? -.95 : -.65; Object.assign(q, { ty: ty * wd, tx: (down ? lerp(-.4, .72, e) : lerp(-.02, .3, e)) * wd, rz: -g * lerp(-.1, .15, e) * (both ? 0 : 1), hy: -ty * .7 * wd, hx: down ? lerp(.25, -.45, e) : -.15, ll: m > 0 ? F : bk, lr: m > 0 ? bk : F, kl: m > 0 ? F * .9 : .25, kr: m > 0 ? .25 : F * .9, y: (st.hop ? .3 * Math.sin(PI * clamp(t / .42)) - .24 * smooth(.3, .5, t) : lerp(-.02, -.17, e)) - (st.long ? .1 * e : 0) + v * .03, alx: lerp(.7, -.75, e) * (g < 0 ? -.6 : 1), aly: 0, alz: .75 + .25 * e, el: .55 });
  if (s.gr === 0) Object.assign(q, m > 0 ? { ll: 1.25, kl: 1.7, lr: .1, kr: .95 } : { lr: 1.25, kr: 1.7, ll: .1, kl: .95 }); if (s.gr === 0) q.y = 0; return q;
}

// ---------- two bones from the shoulder to a point ----------
const a1 = V(0, 0, 0), a2 = V(0, 0, 0), a3 = V(0, 0, 0), qT = new THREE.Quaternion(), qI = new THREE.Quaternion(), qh = new THREE.Quaternion(), q1 = new THREE.Quaternion(), ID = new THREE.Quaternion(), X = V(1, 0, 0), sh = V(0, 0, 0);
export class Arm {
  constructor(rig, s) { this.s = s; [this.U, this.F, this.H] = s < 0 ? [rig.Ar, rig.Er, rig.Hr] : [rig.Al, rig.El, rig.Hl]; this.tor = rig.tor; this.on = false; this.w = 0; this.keep = [0, 1, 2].map(() => new THREE.Quaternion()); this.op = V(0, 0, 0); this.oq = new THREE.Quaternion(); this.t = 9; this.T = .08; this.rel = [0, 1, 2].map(() => new THREE.Quaternion()); this.pl = V(0, 0, 0); this.oh = new THREE.Quaternion(); this.da = V(0, -1, 0); this.ol = 0; }
  start(T) { this.ls = 0; this.pl.set(0, -1, 0).applyQuaternion(this.U.quaternion); this.t = 0; this.T = T; this.fresh = true; const o = this.op, u = this.U.quaternion, f = this.F.quaternion, S = this.U.position, UP = -this.F.position.y, FO = -this.H.position.y; a1.set(0, -FO, 0).applyQuaternion(f); a1.y -= UP; this.ls = a1.length(); this.da.copy(a1).multiplyScalar(1 / (this.ls || 1)).applyQuaternion(u); o.copy(a1).applyQuaternion(u); o.x += S.x; o.y += S.y; o.applyQuaternion(this.tor.quaternion); this.oq.copy(this.tor.quaternion).multiply(u).multiply(f).multiply(this.H.quaternion); }
  solve(dt) { // uses h, d, x of path()
    const S = this.U.position, UP = -this.F.position.y, FO = -this.H.position.y; // the great ones have other shoulders and longer arms
    M.makeBasis(x, d, z.crossVectors(x, d)); qh.setFromRotationMatrix(M); if (this.fresh) { this.fresh = false; sh.copy(S).applyQuaternion(this.tor.quaternion); a1.copy(this.op).sub(sh); a2.copy(h).sub(sh); this.ol = a1.length() - a2.length(); this.oh.setFromUnitVectors(a2.normalize(), a1.normalize()); this.oq.multiply(q1.copy(qh).invert()); this.T = Math.max(this.T, Math.min(.13, 2 * Math.acos(Math.min(1, Math.abs(this.oq.w))) * .042)); /* a long way round takes a little longer */ } this.t += dt; const k = 1 - smooth(0, this.T, this.t); if (k > 0) { sh.copy(S).applyQuaternion(this.tor.quaternion); h.sub(sh); const l = h.length() || 1; h.multiplyScalar((l + this.ol * k) / l).applyQuaternion(q1.copy(ID).slerp(this.oh, k)).add(sh); /* round the shoulder, not through it */ qh.premultiply(q1.copy(ID).slerp(this.oq, k)); }
    qT.copy(this.tor.quaternion); qI.copy(qT).invert(); a1.copy(h).applyQuaternion(qI); a1.x -= S.x; a1.y -= S.y; const n = a1.length() || 1, l0 = clamp(n, .3 * (UP + FO), .972 * (UP + FO)), l = this.ls = this.ls ? lerp(this.ls, l0, 1 - Math.exp(-dt * 26)) : l0; /* it reaches out and folds, it does not snap open */ a1.multiplyScalar(1 / n); { const D = this.da, an = D.angleTo(a1); if (an > .002) { a3.crossVectors(D, a1); if (a3.lengthSq() < 1e-6) a3.set(0, 1, 0).addScaledVector(D, -D.y); D.applyAxisAngle(a3.normalize(), Math.min(an * (1 - Math.exp(-dt * 42)), dt * 34)); } a1.copy(D); } /* a hand that passes close to the shoulder goes round it */ const c = clamp((UP * UP + l * l - FO * FO) / (2 * UP * l), -1, 1); a2.set(this.s * .7, -1, -.4); a2.addScaledVector(a1, -a2.dot(a1)).normalize();
    { const pl = this.pl; pl.addScaledVector(a1, -pl.dot(a1)); if (pl.lengthSq() > .003) { pl.normalize(); const an = Math.atan2(a3.crossVectors(pl, a2).dot(a1), pl.dot(a2)); a2.copy(pl).applyAxisAngle(a1, clamp(an * (1 - Math.exp(-dt * 24)), -dt * 17, dt * 17)); } pl.copy(a2); } // over the head the elbow swings round, it does not flip
    a3.copy(a1).multiplyScalar(UP * c).addScaledVector(a2, UP * Math.sqrt(1 - c * c)); a1.multiplyScalar(l).sub(a3).normalize(); a3.normalize(); // a3 upper arm, a1 forearm
    const b = clamp(a3.dot(a1), -1, 1); a2.copy(a1).addScaledVector(a3, -b); if (a2.lengthSq() < 1e-6) a2.set(0, 0, 1); a2.normalize(); a3.negate(); M.makeBasis(a1.crossVectors(a3, a2), a3, a2); this.U.quaternion.setFromRotationMatrix(M); this.F.quaternion.setFromAxisAngle(X, -Math.acos(b)); this.H.quaternion.copy(qT).multiply(this.U.quaternion).multiply(this.F.quaternion).invert().multiply(qh);
    this.on = true; this.w = 1; this.save();
  }
  save() { this.keep[0].copy(this.U.quaternion); this.keep[1].copy(this.F.quaternion); this.keep[2].copy(this.H.quaternion); }
  ease(dt, v = 4.6) { // let go of a blow: the plain pose fades in from where the arm was
    const q = [this.U.quaternion, this.F.quaternion, this.H.quaternion]; if (this.on) for (let i = 0; i < 3; i++) this.rel[i].copy(this.keep[i]).multiply(q1.copy(q[i]).invert()); this.on = false; if (this.w <= 0) return; this.w = Math.max(0, this.w - dt * v); const k = smooth(0, 1, this.w); for (let i = 0; i < 3; i++) q[i].premultiply(q1.copy(ID).slerp(this.rel[i], k));
  }
}
const guard = (s) => { h.set(s * .27, .26, .26); d.set(s * .25, .75, .62).normalize(); x.set(1, 0, 0).addScaledVector(d, -d.x).normalize(); };
export function begin(rig, st, bt) { const w = rig.weapon, [R, L] = rig.arms, T = bt || w === 'dual' ? .055 : w === 'scythe' ? .13 : .08; R.start(st.R ? T : .15); if (st.L || st.two || w === 'dual') L.start(st.L || st.two ? T : .15); } // before the body moves on
export function pose(rig, st, t, dt) {
  const w = rig.weapon, [R, L] = rig.arms;
  if (st.R) path(st.R, t); else guard(-1); if (st.two) { const g = w === 'scythe' ? .5 : .17; p2.copy(h).addScaledVector(d, -g); d2.copy(d); x2.copy(x); } R.solve(dt);
  if (st.two) { h.copy(p2); d.copy(d2); x.copy(x2); L.solve(dt); } else if (st.L) { path(st.L, t); L.solve(dt); } else if (w === 'dual') { guard(1); L.solve(dt); } else L.ease(dt);
}
const p2 = V(0, 0, 0), d2 = V(0, 0, 0), x2 = V(0, 0, 0);

// ---------- the light a blade leaves: the very path it took ----------
const N = 18, TU = (() => { const u = [], i = []; for (let n = 0; n <= N; n++) u.push(n / N, 0, n / N, 1); for (let n = 0; n < N; n++) { const q = n * 2; i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } return { u, i }; })();
export class Trail {
  constructor(par) { const g = new THREE.BufferGeometry(); this.a = new Float32Array((N + 1) * 6); g.setAttribute('position', new THREE.BufferAttribute(this.a, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.Float32BufferAttribute(TU.u, 2)); g.setIndex(TU.i); this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(1, 1, 1) } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; uniform vec3 c; void main(){ float t=u.x*u.x*(1.-smoothstep(.97,1.,u.x)*.5), e=1.-u.y; float a=pow(e,1.5)*t; gl_FragColor=vec4(c*(.4+pow(e,8.)*2.6+pow(u.x,9.)*.5),a); }' })); this.m.frustumCulled = false; this.m.userData.nf = true; this.m.visible = false; par.add(this.m); }
  draw(st, k, t, len, big, root) {
    const head = Math.min(t, .6), tail = Math.max(C0 + .01, t - .27), f = 1 - smooth(.5, .8, t); this.m.visible = head > tail && f > .02; if (!this.m.visible) return 0; const P = this.a; let n = 0;
    for (let i = 0; i <= N; i++) { const q = i / N, u = lerp(tail, head, q); path(k, k.stab ? head : u); if (k.stab) { const l = q * len * 1.45, w = Math.sin(PI * q) * .13 * f; for (const s of [0, 1]) { p2.copy(h).addScaledVector(d, l); p2.y += s ? -w : w * .35; root(p2, head, st); P[n++] = p2.x; P[n++] = p2.y; P[n++] = p2.z; } continue; }
      for (const s of [0, 1]) { p2.copy(h).addScaledVector(d, s ? len * (big ? .22 : .42 + .3 * (1 - q)) : len); root(p2, u, st); P[n++] = p2.x; P[n++] = p2.y; P[n++] = p2.z; } }
    this.m.geometry.attributes.position.needsUpdate = true; return f;
  }
}
export const lenOf = (w, s) => LEN[w === 'dual' ? (s < 0 ? 'minute' : 'hour') : w] ?? 1.5;
