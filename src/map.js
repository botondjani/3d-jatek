// Which way, where you have been, and what you walked past. The road is a graph: islands and stepping stones, joined by the paths the level was built from.
import { t } from './story.js';
const hy = Math.hypot;
export function graph(L) {
  if (L.gr && L.gr.p === L.paths.length) return L.gr; const N = [], E = [];
  for (const i of L.isl) N.push({ i, x: i.x, y: i.y, z: i.z, r: i.R ?? i.edge(0), e: [] }); for (const [c, big] of [[L.ring, 1], [L.A, 2]]) if (c) N.push({ x: c.x, y: c.y, z: c.z, r: c.R, big, e: [] });
  const big = N.length, at = (x, y, z) => { let b = null, bd = 1.6; for (let k = 0; k < N.length; k++) { const n = N[k], d = Math.max(hy(x - n.x, z - n.z) - (k < big ? n.r : 0), 0) + Math.max(0, Math.abs(y - n.y) - 2.5) * .7; if (d < bd) { bd = d; b = n; } } return b; };
  const join = (a, b, far) => { if (a === b || a.e.some((q) => q.n === b)) return; const d = hy(a.x - b.x, a.y - b.y, a.z - b.z); a.e.push({ n: b, d: d * (far ? 1.6 : 1) }); b.e.push({ n: a, d: d * (far ? 1.6 : 1) }); E.push([a, b, far]); };
  for (const p of L.paths) { let was = null; for (const [x, y, z] of p) { let n = at(x, y, z); if (!n) N.push(n = { x, y, z, r: 1.6, e: [] }); if (was) join(was, n); was = n; } }
  N.forEach((n, i) => { n.id = i; }); const flood = (a) => { const s = new Set([a]), q = [a]; while (q.length) for (const { n } of q.pop().e) if (!s.has(n)) { s.add(n); q.push(n); } return s; };
  for (let g = 0; g < 60; g++) { const on = flood(N[0]); if (on.size === N.length) break; let b = null, bd = 1e9; for (const a of N) if (!on.has(a)) for (const c of on) { const d = hy(a.x - c.x, a.y - c.y, a.z - c.z) - a.r - c.r; if (d < bd) { bd = d; b = [a, c]; } } join(...b, true); } // side places hang on whatever is nearest
  return L.gr = { p: L.paths.length, N, E, big };
}
export const near = (g, p) => { let b = null, bd = 1e9; for (const n of g.N) { const d = Math.max(0, hy(p.x - n.x, p.z - n.z) - n.r) + Math.abs(p.y - n.y) * .4; if (d < bd) { bd = d; b = n; } } return b; };
export function route(g, a, b) { const D = new Map([[a, 0]]), P = new Map(), open = new Set([a]); while (open.size) { let c = null; for (const n of open) if (!c || D.get(n) < D.get(c)) c = n; if (c === b) break; open.delete(c); for (const { n, d } of c.e) { const v = D.get(c) + d; if (v < (D.get(n) ?? 1e9)) { D.set(n, v); P.set(n, c); open.add(n); } } } const R = [b]; while (R[0] !== a && P.has(R[0])) R.unshift(P.get(R[0])); return R; }
export function goal(L, G, next) { // the next place the story waits for you
  if (G.lat.won) return !L.rest ? null : next && hy(G.p.x - L.rest.x, G.p.z - L.rest.z) < L.rest.R ? next.start : L.rest; const i = G.cp?.i ?? 0; return i >= L.pre ? L.A : L.checks[i + 1];
}
export class Guide {
  constructor(el) { this.el = el; this.t = 0; this.v = 0; this.w = null; this.p = null; }
  step(dt, L, G, S, next, show) { // four times a second: tick off where you stand, and look up the way
    if ((this.t -= dt) <= 0) {
      this.t = .25; const g = graph(L), p = G.p, me = near(g, p); if (p.gr && Math.max(0, hy(p.x - me.x, p.z - me.z) - me.r) < 1.5 && Math.abs(p.y - me.y) < 4) this.tick(S, L.n, me.id);
      const q = goal(L, G, next); this.to = q; this.w = null; if (q) { let w = q; if (q !== next?.start) for (const n of route(g, me, near(g, q)).slice(1, -1)) if (hy(n.x - p.x, n.z - p.z) > 9) { w = n; break; } this.w = { x: w.x, y: w.y + 2.2, z: w.z }; this.far = hy(q.x - p.x, q.z - p.z); }
    }
    const on = show && this.w && this.far > 6; this.v += ((on ? 1 : 0) - this.v) * Math.min(1, dt * 5); if (this.w) { const a = this.p ??= { ...this.w }, k = Math.min(1, dt * 4); for (const c of 'xyz') a[c] += (this.w[c] - a[c]) * k; } if (!on && this.v < .02) this.p = null;
  }
  tick(S, n, id) { const s = S.seen[n]; if (s[id] !== '1') S.seen[n] = s.padEnd(id, '0').slice(0, id) + '1' + s.slice(id + 1); }
  draw(eng, V3) { // on the picture when it is in view, otherwise an arrow at the rim
    const e = this.el; if (this.v < .02 || !this.p) { if (this.on) { this.on = false; e.style.opacity = 0; } return; } this.on = true; const W = innerWidth, H = innerHeight, c = eng.cam, v = V3.set(this.p.x, this.p.y, this.p.z).applyMatrix4(c.matrixWorldInverse), back = v.z > -.5; v.applyMatrix4(c.projectionMatrix); let x = v.x, y = v.y; if (back) { x = -x; y = -y; }
    const th = x > 0 && document.body.classList.contains('touch'), mx = 1 - (th ? 2 * (52 * Math.min(H / 100, 4.6) + 20) : 92) / W, /* on a phone: beside the buttons, not under them */ my = 1 - 2 * Math.max(64, H * .16) / H, k = Math.max(Math.abs(x) / mx, Math.abs(y) / my), out = back || k > 1; if (out) { x /= k; y /= k; } e.style.opacity = this.v * .95; e.style.transform = `translate(${((x + 1) / 2 * W).toFixed(1)}px,${((1 - y) / 2 * H).toFixed(1)}px)`; e.classList.toggle('out', out); if (out) e.firstChild.style.transform = `rotate(${Math.atan2(x * W, y * H).toFixed(3)}rad)`; else e.firstChild.style.transform = ''; const m = Math.round(this.far) + ' m'; if (m !== this.m) e.lastChild.textContent = this.m = m;
  }
}
const things = (L, S) => { const E = L.own.ents, o = []; for (const e of E) { if (e.shardId) o.push({ k: 'sh', x: e.x, z: e.z, got: S.shards.includes(e.shardId) }); if (e.grainId !== undefined) o.push({ k: 'gr', x: e.P[0][0], z: e.P[0][2], got: S.grains.includes(L.n) }); if (e.giftId !== undefined) o.push({ k: 'gi', x: e.x, z: e.z, got: S.gifts.includes(L.n) }); } return o; };
export function chart(L, G, S) { // the map, lying on its side: you travel from left to right
  const g = graph(L), seen = (n) => S.seen[L.n][n.id] === '1', X = (z) => (L.o[2] - z), Y = (x) => x - L.o[0], f = (v) => v.toFixed(1), cp = L.checks[G.cp?.i ?? 0], q = goal(L, G, null), past = (z) => G.lat.won || z > cp.z + 4; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const n of g.N) { x0 = Math.min(x0, X(n.z) - n.r); x1 = Math.max(x1, X(n.z) + n.r); y0 = Math.min(y0, Y(n.x) - n.r); y1 = Math.max(y1, Y(n.x) + n.r); }
  let s = ''; for (const [a, b, far] of g.E) s += `<path class="${seen(a) && seen(b) ? 'on' : ''}${far ? ' far' : ''}" d="M${f(X(a.z))} ${f(Y(a.x))}L${f(X(b.z))} ${f(Y(b.x))}"/>`;
  for (const n of g.N) { const c = seen(n) ? 'i on' : 'i'; if (n.i) { const P = []; for (let k = 0; k < 28; k++) { const a = k / 28 * 6.2832, r = n.i.edge(a); P.push(`${f(X(n.z + Math.sin(a) * r * n.i.ez))} ${f(Y(n.x + Math.cos(a) * r * n.i.ex))}`); } s += `<path class="${c}" d="M${P.join('L')}Z"/>`; } else s += `<circle class="${c}${n.big ? ' big' : ''}" cx="${f(X(n.z))}" cy="${f(Y(n.x))}" r="${n.r}"/>`; }
  L.checks.forEach((c, i) => { s += `<circle class="c${i <= (G.cp?.i ?? 0) ? ' on' : ''}" cx="${f(X(c.z))}" cy="${f(Y(c.x))}" r="2.2"/>`; }); const T = things(L, S), miss = { sh: 0, gr: 0, gi: 0 };
  for (const e of T) { if (!e.got && !past(e.k === 'gi' ? e.z + 16 : e.z)) continue; /* a trial shows as soon as you stand beside it */ if (!e.got) miss[e.k]++; const x = X(e.z), y = Y(e.x); s += `<path class="${e.k}${e.got ? ' got' : ''}" d="M${f(x)} ${f(y - 4)}L${f(x + 2.8)} ${f(y)}L${f(x)} ${f(y + 4)}L${f(x - 2.8)} ${f(y)}Z"/>`; }
  if (q) s += `<circle class="q" cx="${f(X(q.z))}" cy="${f(Y(q.x))}" r="6"/>`; const p = G.p; s += `<path class="me" transform="translate(${f(X(p.z))} ${f(Y(p.x))}) rotate(${f(Math.atan2(Math.sin(p.yaw), -Math.cos(p.yaw)) * 57.296)})" d="M7 0L-4.500 4.800L-2 0L-4.500 -4.800Z"/>`;
  const done = Math.round(g.N.filter(seen).length / g.N.length * 100), SH = T.filter((e) => e.k === 'sh'), key = (c, k) => `<span><i class="${c}"></i>${t(k)}</span>`;
  return `<svg class="map" viewBox="${f(x0 - 6)} ${f(y0 - 6)} ${f(x1 - x0 + 12)} ${f(y1 - y0 + 12)}">${s}</svg><p class="key">${key('kme', 'm_me')}${key('kq', 'm_goal')}${key('kon', 'm_on')}${key('kof', 'm_off')}${miss.sh ? key('ksh', 'm_sh') : ''}${miss.gr ? key('kgr', 'm_gr') : ''}${miss.gi ? key('kgi', 'm_gi') : ''}</p><p class="w">${t('m_done')} <b>${done}%</b>${SH.length ? ` &nbsp; ${t('shards')} <b>${SH.filter((e) => e.got).length} / ${SH.length}</b>` : ''} &nbsp; ${t(miss.sh || miss.gr || miss.gi ? 'm_miss' : 'm_none')}</p>`;
}
