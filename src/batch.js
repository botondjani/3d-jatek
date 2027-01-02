// The whole solid world in a handful of draw calls. Everything that has a plain lit, glowing or ghostly surface is drawn from a few shared buffers ("pages"):
// each frame the visible things are looked up, sorted front to back, their places written into one small texture, and the card draws them all at once.
// A corner takes 16 bytes instead of 36, and neighbouring faces share corners: a face keeps its normal and colour in its leading corner.
import * as THREE from 'three';
import { U, lit, ghostBatch, glowBatch, DEPTH } from './art.js';
const CAP = 1023, ROW = 24, W = ROW / 4 * 64, tmpS = new THREE.Sphere(), F = new THREE.Frustum(), FS = new THREE.Frustum(), PM = new THREE.Matrix4(), v = new THREE.Vector3(), BALL = new THREE.Sphere(new THREE.Vector3(), 1e9);
let FIRST = false; // which corner leads a face: cards disagree on which is cheap
const WHITE = 228 * 0x1000000 + 0xffffff | 0; // 1.25 * .894²
const KEY = new Int32Array(1 << 17);

// any triangle soup → { p: Int16 xyzw, n: Int8 xyzw, c: Uint8 rgbm, i: index, k: [cx, cy, cz, half size] }
export function slim(g, plain) {
  const ix = g.index?.array, P = g.attributes.position, a = P.array, st = P.itemSize, col = plain ? null : g.attributes.color, ca = col?.array, cs = col?.itemSize, cn = col?.normalized ? 1 / 255 : 1, n = ix ? g.index.count : P.count; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2, cz = (b.min.z + b.max.z) / 2, h = Math.max(b.max.x - cx, b.max.y - cy, b.max.z - cz, 1e-5), q = 32767 / h;
  let size = 1024; while (size < P.count * 2) size *= 2; const M = size - 1, tab = size <= KEY.length ? KEY.fill(-1, 0, size) : new Int32Array(size).fill(-1), X = [], Y = [], Z = [], nextV = [], N = [], C = [], I = [], own = [], id = new Int32Array(P.count).fill(-1); // id: first corner at this place
  const place = (j) => { if (id[j] >= 0) return id[j]; const x = Math.round((a[j * st] - cx) * q), y = Math.round((a[j * st + 1] - cy) * q), z = Math.round((a[j * st + 2] - cz) * q); let s = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & M; while (tab[s] >= 0) { const t = tab[s]; if (X[t] === x && Y[t] === y && Z[t] === z) return id[j] = t; s = (s + 1) & M; } return id[j] = tab[s] = add(x, y, z); };
  const add = (x, y, z) => { X.push(x); Y.push(y); Z.push(z); nextV.push(-1); own.push(0); N.push(0); C.push(0); return X.length - 1; };
  const T = [0, 0, 0]; for (let t = 0; t < n; t += 3) { const j0 = ix ? ix[t] : t, j1 = ix ? ix[t + 1] : t + 1, j2 = ix ? ix[t + 2] : t + 2; T[0] = place(j0); T[1] = place(j1); T[2] = place(j2); if (T[0] === T[1] || T[1] === T[2] || T[0] === T[2]) continue;
    const x0 = a[j0 * st], y0 = a[j0 * st + 1], z0 = a[j0 * st + 2], ux = a[j1 * st] - x0, uy = a[j1 * st + 1] - y0, uz = a[j1 * st + 2] - z0, wx = a[j2 * st] - x0, wy = a[j2 * st + 1] - y0, wz = a[j2 * st + 2] - z0; let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz); if (!(l > 0)) continue; const k = 127 / l, nn = (Math.round(nx * k) & 255) | (Math.round(ny * k) & 255) << 8 | (Math.round(nz * k) & 255) << 16;
    let cc = WHITE; if (ca) { const r = ca[j0 * cs] * cn, gg = ca[j0 * cs + 1] * cn, bb = ca[j0 * cs + 2] * cn, m = Math.min(1, Math.ceil(Math.sqrt(Math.max(r, gg, bb, 1e-6) / 1.25) * 255) / 255), f = 255 / (m * m * 1.25); cc = Math.min(255, Math.round(r * f)) | Math.min(255, Math.round(gg * f)) << 8 | Math.min(255, Math.round(bb * f)) << 16 | Math.round(m * 255) << 24; }
    let w = -1, u = 0; if (plain) { w = T[0]; } else { for (let c = 0; c < 3 && w < 0; c++) for (let e = T[c]; e >= 0; e = nextV[e]) if (own[e] && N[e] === nn && C[e] === cc) { w = e; u = c; break; } for (let c = 0; c < 3 && w < 0; c++) for (let e = T[c]; e >= 0; e = nextV[e]) if (!own[e]) { w = e; u = c; break; } if (w < 0) { const e = T[0]; w = add(X[e], Y[e], Z[e]); nextV[w] = nextV[e]; nextV[e] = w; } own[w] = 1; N[w] = nn; C[w] = cc; }
    const p1 = T[(u + 1) % 3], p2 = T[(u + 2) % 3]; if (FIRST) I.push(w, p1, p2); else I.push(p1, p2, w); }
  const m = X.length, p = new Int16Array(m * 4); for (let i = 0; i < m; i++) { p[i * 4] = X[i]; p[i * 4 + 1] = Y[i]; p[i * 4 + 2] = Z[i]; } return { p, n: Int32Array.from(N), c: Int32Array.from(C), i: I, k: [cx, cy, cz, h] };
}

class Lot extends THREE.Mesh { // one draw call: a kind of surface from one page
  constructor(geo, mat, layer) { super(geo, mat); this.isBatchedMesh = true; this._multiDrawStarts = new Int32Array(CAP); this._multiDrawCounts = new Int32Array(CAP); this._multiDrawCount = 0; this._multiDrawInstances = null; this._matricesTexture = this._indirectTexture = this._colorsTexture = null; this.L = []; this.frustumCulled = false; this.matrixAutoUpdate = false; this.layers.set(layer); }
}
class Page {
  constructor(B, nv, ni) { this.B = B; this.nv = this.ni = 0; this.cv = nv; this.ci = ni; const g = this.g = new THREE.BufferGeometry(); g.boundingSphere = BALL; this.a = { position: new THREE.BufferAttribute(new Int16Array(nv * 4), 4, true), normal: new THREE.BufferAttribute(new Int8Array(nv * 4), 4, true), color: new THREE.BufferAttribute(new Uint8Array(nv * 4), 4, true) }; for (const k in this.a) g.setAttribute(k, this.a[k]); g.setIndex(this.ix = new THREE.BufferAttribute(new Uint16Array(ni), 1)); this.lots = []; }
  put(s) { const { position: p, normal: n, color: c } = this.a, o = this.nv, e = this.ni, live = this.up; p.array.set(s.p, o * 4); new Int32Array(n.array.buffer).set(s.n, o); new Int32Array(c.array.buffer).set(s.c, o); const I = this.ix.array; for (let i = 0; i < s.i.length; i++) I[e + i] = s.i[i] + o; this.nv += s.n.length; this.ni += s.i.length; if (live) for (const [t, a, l] of [[p, o * 4, s.p.length], [n, o * 4, s.p.length], [c, o * 4, s.p.length], [this.ix, e, s.i.length]]) { t.addUpdateRange(a, l); t.needsUpdate = true; } return { page: this, s: e * 2, c: s.i.length, k: s.k }; }
  seal() { for (const t of [...Object.values(this.a), this.ix]) t.onUpload(function () { this.array = null; }); } // the card has it: the page memory goes free
  fits(s) { return this.nv + s.n.length <= this.cv && this.ni + s.i.length <= this.ci; }
  lot(k) { let l = this.lots[k]; if (!l) { l = this.lots[k] = new Lot(this.g, this.B.mats[k], k > 15 ? 1 : 0); if (k > 15) { l.castShadow = true; l.customDepthMaterial = this.B.mats[k]; } else if (k > 11) l.renderOrder = k - 15; // what has passed comes before the other clear things, its far side first
    this.B.root.add(l); } return l; }
  free() { for (const l of this.lots) l?.removeFromParent(); this.g.dispose(); }
}

export class Batch {
  constructor(r, scene) {
    const e = r.getContext().getExtension('WEBGL_provoking_vertex'); if (e) { e.provokingVertexWEBGL(e.FIRST_VERTEX_CONVENTION_WEBGL); FIRST = true; } this.root = new THREE.Group(); this.scene = scene; this.flat = new THREE.Scene(); this.flat.matrixWorldAutoUpdate = false; this.flat.matrixAutoUpdate = false; this.root.matrixAutoUpdate = false; this.dm = [0, 1, 2].map(() => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })); this.slots = new WeakMap(); this.spare = []; this.n = 0;
    this.d = new Float32Array(W * 4 * Math.ceil(CAP * 2 / 64)); this.t = new THREE.DataTexture(this.d, W, this.d.length / 4 / W, THREE.RGBAFormat, THREE.FloatType); this.t.needsUpdate = true; U.uT = { value: this.t };
    // surface kinds: bit 0 metal, 1 see-through near the camera, 2 both sides; 8/10 glow, 12 ghost; 16/20 shadow
    this.mats = []; for (let k = 0; k < 8; k++) this.mats[k] = lit({ metal: !!(k & 1), cut: !!(k & 2), side: k & 4 ? 2 : 0, batch: true }); for (const k of [8, 10]) this.mats[k] = glowBatch(k === 10 ? 2 : 0); this.mats[12] = ghostBatch(THREE.BackSide); this.mats[14] = ghostBatch(THREE.FrontSide); this.mats[16] = DEPTH(THREE.BackSide); this.mats[20] = DEPTH(THREE.DoubleSide);
  }
  kind(m) { if (m.bt) return (m.bt.metal ? 1 : 0) | (m.bt.cut ? 2 : 0) | (m.side === 2 ? 4 : 0); if (m.gh) return 12; return m.isMeshBasicMaterial && !m.transparent && !m.map && !m.vertexColors && !m.polygonOffset && m.depthTest ? m.side === 2 ? 10 : 8 : -1; }
  slot(g, k) { let s = this.slots.get(g); if (s && !(s.plain && k < 8)) return s; const plain = k >= 8 && !g.attributes.color, q = slim(g, plain); let p = this.spare[this.spare.length - 1]; if (!p || !p.fits(q)) { p = new Page(this, Math.max(12288, q.n.length), Math.max(36864, q.i.length)); p.up = true; this.spare.push(p); } s = p.put(q); s.plain = plain; this.slots.set(g, s); if (!g.boundingSphere) g.computeBoundingSphere(); return s; }
  *take(root, pages) { // everything a finished island is made of, into pages of its own, exactly as large as needed
    const S = new Map(), no = new Set(); root.traverse((o) => { if (!o.isMesh) return; const k = o.isInstancedMesh ? -1 : this.kind(o.material); if (k < 0) no.add(o.geometry); else if (!this.slots.get(o.geometry)) S.set(o.geometry, k >= 8 && !o.geometry.attributes.color && S.get(o.geometry) !== false); }); const Q = []; for (const [g, plain] of S) if (!no.has(g) && !g.keep) { if (!g.boundingSphere) g.computeBoundingSphere(); Q.push([g, slim(g, plain)]); if (Q.length % 3 === 0) yield; }
    for (let i = 0; i < Q.length;) { let nv = 0, ni = 0, j = i; while (j < Q.length && nv + Q[j][1].n.length < 65535) { nv += Q[j][1].n.length; ni += Q[j][1].i.length; j++; } if (j === i) j++; const p = new Page(this, nv, ni); for (; i < j; i++) { const [g, q] = Q[i]; this.slots.set(g, p.put(q)); g.attributes = {}; g.index = null; } p.seal(); pages.push(p); yield; }
  }
  reset() { for (const p of this.spare) p.free(); this.spare = []; this.slots = new WeakMap(); this.epoch = (this.epoch ?? 0) + 1; }
  // ---- every frame ----
  update(cam, sun, all) { // sun: the light, if its shadows are drawn this time; all: for warming up, nothing is left out
    const pages = this.used ??= new Set(); for (const l of pages) { l.L.length = 0; l._multiDrawCount = 0; l.visible = false; } pages.clear(); cam.updateMatrixWorld(); F.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); this.all = all; this.cam = cam.matrixWorld.elements; this.sh = !!sun; if (sun) { sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); sun.shadow.updateMatrices(sun); FS.copy(sun.shadow.getFrustum()); } this.n = 0; const list = this.list = this.flat.children; list.length = 0; this.walk(this.scene, false, false); list.push(this.root); let r = 0; const d = this.d;
    for (const l of pages) { const L = l.L; if (L.length > 1) L.sort((a, b) => a.z - b.z); if (l.material.transparent) L.reverse(); const n = Math.min(L.length, CAP * 2 - r, CAP); l.visible = true; l.matrixWorld.elements[12] = l.matrix.elements[12] = r; l._multiDrawCount = n; for (let i = 0; i < n; i++) { const q = L[i]; l._multiDrawStarts[i] = q.s.s; l._multiDrawCounts[i] = q.s.c; this.row(d, (r + i) * ROW, q.o, q.s.k); } r += n; }
    this.t.clearUpdateRanges(); for (let y = 0; y * 64 < r; y++) this.t.addUpdateRange(y * W * 4, W * 4); if (r) this.t.needsUpdate = true; this.rows = r;
  }
  walk(o, up, inside) { // one round for everything: where it stands (worked out again only if it or what carries it has moved), what is shared, what three has to draw itself
    if (!o.visible || o === this.root) return; const p = o.position, q = o.quaternion, c = o.scale, l = o.at ??= new Float64Array(10).fill(NaN); let moved = up;
    if (!o.matrixAutoUpdate) moved = true; else if (l[0] !== p.x || l[1] !== p.y || l[2] !== p.z || l[3] !== q._x || l[4] !== q._y || l[5] !== q._z || l[6] !== q._w || l[7] !== c.x || l[8] !== c.y || l[9] !== c.z || o.matrixWorldNeedsUpdate) { l[0] = p.x; l[1] = p.y; l[2] = p.z; l[3] = q._x; l[4] = q._y; l[5] = q._z; l[6] = q._w; l[7] = c.x; l[8] = c.y; l[9] = c.z; o.matrix.compose(p, q, c); moved = true; }
    if (o.by !== o.parent) { o.by = o.parent; moved = true; } if (moved) { o.matrixWorldNeedsUpdate = false; if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); else o.matrixWorld.copy(o.matrix); if (o.isCamera) o.matrixWorldInverse.copy(o.matrixWorld).invert(); o.tick = (o.tick | 0) + 1; }
    if (o.isMesh || o.isLight) { const m = o.material, k = m && !o.isInstancedMesh && !o.geometry.live ? m.bk ??= this.kind(m) : -1; if (k >= 0) this.add(o, m, k); else { if (o.bd) { o.bd = 0; o.layers.set(0); } if (!inside) { this.list.push(o); inside = true; } if (o.castShadow && m && !o.customDepthMaterial) o.customDepthMaterial = this.dm[o.isInstancedMesh ? o.instanceColor ? 2 : 1 : 0]; if (m?.transparent && m.side === 2 && !m.forceSinglePass) m.forceSinglePass = true; } }
    const C = o.children; for (let i = 0; i < C.length; i++) this.walk(C[i], moved, inside);
  }
  add(o, m, k) {
    const g = o.geometry, s = this.slot(g, k); if (!o.bd) { o.bd = 1; o.layers.set(2); } const e = o.matrixWorld.elements, b = g.boundingSphere, sx = e[0] * e[0] + e[1] * e[1] + e[2] * e[2], sy = e[4] * e[4] + e[5] * e[5] + e[6] * e[6], sz = e[8] * e[8] + e[9] * e[9] + e[10] * e[10], R = b.radius * Math.sqrt(Math.max(sx, sy, sz)); if (!(R > 1e-5) && !this.all) return; tmpS.center.copy(b.center).applyMatrix4(o.matrixWorld); tmpS.radius = R; const c = tmpS.center, C = this.cam, dx = c.x - C[12], dy = c.y - C[13], dz = c.z - C[14], D = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (this.all || (R > D * .0009 && F.intersectsSphere(tmpS))) { if (k < 8 && k & 2 && !this.all) { const p = U.uPl.value, x = p.x - C[12], y = p.y - C[13], z = p.z - C[14], t = Math.max(0, Math.min(.86, (dx * x + dy * y + dz * z) / (x * x + y * y + z * z))); if (Math.hypot(dx - x * t, dy - y * t, dz - z * t) > R + 1.75) k &= ~2; } /* only what may stand in the way is ever see-through */ if (e[0] * (e[5] * e[10] - e[6] * e[9]) - e[4] * (e[1] * e[10] - e[2] * e[9]) + e[8] * (e[1] * e[6] - e[2] * e[5]) < 0) k |= k < 8 ? 4 : k < 12 ? 2 : 0; this.push(s.page.lot(k), o, s, D - R); if (k === 12) this.push(s.page.lot(14), o, s, D - R); }
    if (this.sh && o.castShadow && (this.all || FS.intersectsSphere(tmpS))) this.push(s.page.lot(m.side === 2 ? 20 : 16), o, s, D);
  }
  push(l, o, s, z) { if (!l.L.length) this.used.add(l); const P = this.pool ??= [], q = P[this.n] ??= {}; this.n++; q.o = o; q.s = s; q.z = z; l.L.push(q); }
  row(d, i, o, k) { // place (with the corner scale in it), colour and rim, own light and fog, metal
    const e = o.matrixWorld.elements, h = k[3], m = o.material, t = m.bt; for (let c = 0; c < 3; c++) { d[i + c * 4] = e[c] * h; d[i + c * 4 + 1] = e[c + 4] * h; d[i + c * 4 + 2] = e[c + 8] * h; d[i + c * 4 + 3] = e[c] * k[0] + e[c + 4] * k[1] + e[c + 8] * k[2] + e[c + 12]; }
    if (m.gh) { const u = m.uniforms, c = u.uC.value; d[i + 12] = c.r; d[i + 13] = c.g; d[i + 14] = c.b; d[i + 15] = u.uK.value; d[i + 16] = u.uA.value; return; } const c = m.color; d[i + 12] = c.r; d[i + 13] = c.g; d[i + 14] = c.b; if (!t) return; const g = m.emissive, j = m.emissiveIntensity; d[i + 15] = t.rim; d[i + 16] = g.r * j; d[i + 17] = g.g * j; d[i + 18] = g.b * j; d[i + 19] = t.fog.value; d[i + 20] = t.me; d[i + 21] = t.ro; d[i + 22] = o.receiveShadow ? 1 : 0;
  }
  free(pages) { for (const p of pages) p.free(); }
}
