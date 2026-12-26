// What opens this? Every closed gate and unbuilt bridge can answer, and a thread of light leads from it to what it waits for.
import { t } from './story.js';
const KINDS = ['plate', 'bell', 'lamp', 'tune', 'beam', 'dial', 'clocks', 'rings'];
export function sources(G, L, sig, seen = new Set()) { // everything that is still missing, however many locks lie behind one another
  if (!sig || seen.has(sig) || G.sig[sig] || G.lat[sig]) return []; seen.add(sig); const out = [];
  if (sig === 'gd') out.push({ k: 'guard', x: L.ring.x, y: L.ring.y, z: L.ring.z });
  if (sig === 'carved') out.push({ k: 'carve', x: L.first.x, y: L.first.y, z: L.first.z });
  for (const e of L.own.ents) {
    for (const k of KINDS) if (e[k] === sig) { for (const i of e.need ?? []) out.push(...sources(G, L, i, seen)); out.push({ k: k === 'bell' && e.tm ? 'ring' : k, x: e.x, y: e.y, z: e.z }); }
    if (e.joins === sig) for (const i of e.ids) out.push(...sources(G, L, i, seen));
    if (e.clears === sig) { const F = e.F.filter((f) => !f.dead); for (const f of F) out.push({ k: 'foe', x: f.x, y: f.y, z: f.z }); if (F[0]?.off) out.unshift(...sources(G, L, F[0].off, seen)); }
  }
  return out;
}
export function lockNear(G, L, r = 8) { // the closed door you are standing at
  const p = G.p; let b = null, bd = r; for (const e of L.own.ents) if (e.lock && !G.sig[e.lock]) { const d = Math.hypot(e.loc[0] - p.x, e.loc[2] - p.z); if (d < bd && Math.abs(e.loc[1] - p.y) < 5) { const s = sources(G, L, e.lock); if (s.length) { bd = d; b = { e, s }; } } } return b;
}
export const tell = (s, e) => `${t(e?.span ? 'd_span' : 'd_gate')} ${words(s)}`;
function words(s) {
  const c = {}; for (const q of s) c[q.k] = (c[q.k] ?? 0) + 1; const K = Object.keys(c); if (K.length > 1) return `${t('d_mix')} ${K.map((k) => t('n_' + k) + (c[k] > 1 && k !== 'foe' ? ' ×' + c[k] : '')).join(', ')}`; const n = c[K[0]]; return t(`d_${K[0]}${n < 2 || K[0] === 'foe' ? '' : K[0] === 'ring' ? 'n' : 's'}`).replace('#', n);
}
export class Thread { // a spark that walks from the door to what opens it, again and again, one after the other
  t = 0; i = 0;
  step(dt, G, from, to) {
    if (!from || !to.length) { this.t = 0; this.i = 0; return; } const q = to[this.i % to.length], d = Math.hypot(q.x - from[0], q.z - from[2]), T = .6 + d / 16, a = this.t; this.t += dt; const c = q.k === 'foe' || q.k === 'guard' ? 0xff9a60 : 0xffd890;
    if (a < T) for (let j = 0; j < 2; j++) { const k = Math.min(1, (a + dt * j / 2) / T); if (k * d < 1.2) continue; /* not through your own back */ G.fx.spawn({ x: from[0] + (q.x - from[0]) * k, y: from[1] + 1.2 + (q.y - from[1]) * k + Math.sin(k * Math.PI) * 1.6, z: from[2] + (q.z - from[2]) * k, c, l: .8, s: .05, k: 2, dr: 1 }); }
    else if (a - dt < T) G.fx.ring(q.x, q.y + .3, q.z, c, { r: 2.2, d: .6 }); if (this.t > T + .7) { this.t = 0; this.i++; }
  }
}
