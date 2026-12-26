// Controllers. Browsers list every device that calls itself one, also dead twins (Steam, DS4Windows), and not all of them speak the standard layout.
// So: the one you touch is the one that counts, known odd layouts are translated, and any other can be taught button by button.
// a source is a button number, or an axis past a limit: '5>0.2'
const STD = { jump: [0], hit: [1, 7], dash: [2], loop: [3], ult: [4], blast: [5], magic: [6], pause: [9], map: [8, 17], cam: [11], mup: [12], mdown: [13], mleft: [14], mright: [15], back: [1], ax: [0, 1, 2, 3] };
const dp = { mup: ['7<-0.5'], mdown: ['7>0.5'], mleft: ['6<-0.5'], mright: ['6>0.5'] };
const RAW = { ...STD, jump: [1], hit: [2, 7], dash: [0], back: [2], mup: [], mdown: [], mleft: [], mright: [], ax: [0, 1, 2, 5], hat: 9 }; // Sony and most plain USB pads as the cable speaks
const LSONY = { ...STD, ...dp, dash: [3], loop: [2], cam: [12], ax: [0, 1, 3, 4] }, LXBOX = { ...STD, ...dp, hit: [1, '5>0.2'], magic: ['2>0.2'], pause: [7], cam: [10], ax: [0, 1, 3, 4] };
export const layout = (g, linux = /Linux/.test(navigator.platform) && !/Android/.test(navigator.userAgent)) => g.mapping === 'standard' ? STD : linux && g.axes.length === 8 ? /054c|sony|dualsense|dualshock|wireless controller/i.test(g.id) ? LSONY : LXBOX : g.axes.length > 5 ? RAW : STD;
const on = (g, s) => { if (typeof s === 'number') return !!g.buttons[s]?.pressed; const up = s.includes('>'), [i, v] = s.split(up ? '>' : '<').map(Number), x = g.axes[i] ?? 0; return up ? x > v : x < v; };
const dz = (a, b) => { const l = Math.hypot(a, b); if (l < .18) return [0, 0]; const k = Math.min(1, (l - .18) / .74) / l; return [a * k, b * k]; };
export const STEPS = ['jump', 'hit', 'dash', 'magic', 'loop', 'blast', 'ult', 'cam', 'pause', 'lx', 'ly', 'rx', 'ry'];
export class Pads {
  constructor() { this.seen = {}; this.cur = -1; this.maps = {}; this.learn = null; }
  poll(dt) { // the pad in your hand, or null
    let L = []; try { L = [...navigator.getGamepads?.() ?? []].filter((g) => g?.connected && g.buttons.length > 5); } catch { /* not allowed here */ }
    let hit = null; for (const g of L) { const k = g.index ?? 0, o = this.seen[k], b = g.buttons.map((q) => q.pressed), a = [...g.axes]; if (!o || o.id !== g.id) { this.seen[k] = { id: g.id, b, a }; if (b.some(Boolean)) hit = k; continue; } if (b.some((v, i) => v && !o.b[i]) || a.some((v, i) => Math.abs(v - o.a[i]) > .3)) { hit = k; o.a = a; } o.b = b; }
    const cur = L.find((g) => (g.index ?? 0) === this.cur); if (!cur || hit !== null) this.cur = hit ?? -1; const g = L.find((q) => (q.index ?? 0) === this.cur) ?? null, id = g?.id ?? null; if (id !== this.id) { this.id = id; this.onchange?.(); }
    this.g = g; if (this.learn) { if (g) this.teach(g, dt); return null; } return g;
  }
  read(g) { const m = { ...layout(g), ...this.maps[g.id] }, n = {}; for (const a in m) if (a !== 'ax' && a !== 'hat' && m[a].some((s) => on(g, s))) n[a] = 1; if (m.hat) { const v = g.axes[m.hat]; if (v !== undefined && v >= -1.01 && v <= 1.01 && g.axes.length > m.hat) { const d = Math.round((v + 1) * 3.5); if (d > 6 || d < 2) n.mup = 1; if (d > 0 && d < 4) n.mright = 1; if (d > 2 && d < 6) n.mdown = 1; if (d > 4 && d < 8) n.mleft = 1; } } const x = m.ax.map((q) => { const i = typeof q === 'number' ? q : Math.abs(+q), s = typeof q === 'string' && q[0] === '-' ? -1 : 1; return (g.axes[i] ?? 0) * s; }); return { n, l: dz(x[0], x[1]), r: dz(x[2], x[3]) }; }
  // teaching: one control after the other; between two everything has to come to rest
  begin(done) { this.learn = { i: 0, m: {}, ax: [...layout(this.g ?? { mapping: 'standard', axes: [] }).ax], still: 0, last: null, base: null, done }; }
  skip() { const q = this.learn; if (q && ++q.i >= STEPS.length) this.finish(); this.onchange?.(); }
  finish() { const q = this.learn, id = this.id; this.learn = null; if (id) this.maps[id] = { ...q.m, ax: q.ax }; q.done(); }
  teach(g, dt) {
    const q = this.learn, a = [...g.axes], p = g.buttons.findIndex((b) => b.pressed); if (!q.base) { q.still = p < 0 && q.last && a.every((v, i) => Math.abs(v - q.last[i]) < .06) ? q.still + dt : 0; q.last = a; if (q.still > .25) q.base = a; return; }
    const k = STEPS[q.i], stick = STEPS.indexOf(k) > 8, i = a.findIndex((v, j) => Math.abs(v - q.base[j]) > .6); if (stick) { if (i < 0) return; q.ax[STEPS.indexOf(k) - 9] = (a[i] < q.base[i] ? '-' : '') + i; } else { if (p < 0 && i < 0) return; const s = p >= 0 ? p : i + (a[i] > q.base[i] ? '>' : '<') + ((a[i] + q.base[i]) / 2).toFixed(2); q.m[k] = [s]; if (k === 'hit') q.m.back = [s]; } q.base = null; q.still = 0; this.skip();
  }
}
