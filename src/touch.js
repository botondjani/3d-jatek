// Phones: a stick wherever the left thumb lands, buttons under the right one, the view on the free part. Lying down, on the whole screen.
import { icon } from './input.js';
const BT = ['hit', 'jump', 'dash', 'magic', 'loop', 'blast', 'ult', 'pause'];
export const canFull = () => !!(document.documentElement.requestFullscreen ?? document.documentElement.webkitRequestFullscreen), isFull = () => !!(document.fullscreenElement ?? document.webkitFullscreenElement);
export function full() { // only a tap may ask for it. iPhones have no such thing: there the game goes on the home screen
  const e = document.documentElement, turn = () => screen.orientation?.lock?.('landscape')?.catch?.(() => {}); try { if (isFull()) turn(); else (e.requestFullscreen ?? e.webkitRequestFullscreen)?.call(e, { navigationUI: 'hide' })?.then?.(turn)?.catch?.(() => {}); } catch { /* refused: play on in the window */ }
}
export class Touch {
  constructor(input, box) {
    this.i = input; this.F = new Map(); this.cut = this.live = false; box.innerHTML = '<i id="st"><b></b></i>' + BT.map((a) => `<i class="b ${a}">${icon(a)}</i>`).join(''); this.st = box.firstChild; this.b = Object.fromEntries(BT.map((a, k) => [a, box.children[k + 1]])); const S = this.S = input.tc = { x: 0, y: 0, lx: 0, ly: 0, b: {} };
    box.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false }); // no ghost mouse, no zoom
    box.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return input.dev(0); if (!this.live) return; const f = { x: e.clientX, y: e.clientY, a: null, k: 'look', t: performance.now(), m: 0 }; this.F.set(e.pointerId, f); if (this.cut) f.a = 'ok'; else { f.a = this.at(f.x, f.y); if (f.a) { f.k = 'btn'; input.q(f.a); } else if (f.x < innerWidth * .45 && ![...this.F.values()].some((q) => q.k === 'move')) { f.k = 'move'; f.x0 = f.x; f.y0 = f.y; this.st.style.cssText = `left:${f.x}px;top:${f.y}px;bottom:auto`; } } this.sum(); });
    box.addEventListener('pointermove', (e) => { const f = this.F.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; f.m += Math.abs(dx) + Math.abs(dy); if (f.k === 'look') { S.lx += dx / innerWidth * 5.2; S.ly += dy / innerWidth * 3.6; } else if (f.k === 'btn') { const a = this.at(f.x, f.y); if (a && a !== f.a) { f.a = a; input.q(a); this.sum(); } } /* a thumb rolls from one button onto the next */ else this.sum(); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(n, (e) => { const f = this.F.get(e.pointerId), T = performance.now(); if (f?.k === 'look' && !f.a && n === 'pointerup' && T - f.t < 260 && f.m < 14) { if (T - (this.tap ?? -1e4) < 420) { input.q('cam'); this.tap = -1e4; } else this.tap = T; } /* two taps: the view comes round behind you */ if (this.F.delete(e.pointerId)) this.sum(); input.any?.(); });
  }
  at(x, y) { let b = null, bd = 1.22; for (const a of BT) { const e = this.b[a]; if (e.classList.contains('off')) continue; const r = e.getBoundingClientRect(), d = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) / (r.width / 2); if (d < bd) { bd = d; b = a; } } return b; }
  sum() { // what all the fingers do together
    const S = this.S, R = this.st.offsetWidth * .42; S.b = {}; S.x = S.y = 0; let mv = null; for (const f of this.F.values()) { if (f.a) S.b[f.a] = 1; if (f.k === 'move') mv = f; } if (mv) { const dx = mv.x - mv.x0, dy = mv.y - mv.y0, l = Math.hypot(dx, dy) || 1, k = Math.min(1, Math.max(0, l / R - .14) / .78); S.x = dx / l * k; S.y = -dy / l * k; const m = Math.min(l, R); this.st.firstChild.style.transform = `translate(${dx / l * m}px,${dy / l * m}px)`; } else { this.st.style.cssText = ''; this.st.firstChild.style.transform = ''; } this.st.classList.toggle('d', !!mv); for (const a of BT) this.b[a].classList.toggle('d', !!S.b[a]);
  }
  sync(live, G) { // which buttons mean anything right now
    if (this.live !== live || this.cut !== !!G.cut) { this.live = live; this.cut = !!G.cut; this.F.clear(); this.sum(); } if (!live) return; const n = G.clones.some((c) => !c.dead), u = G.abil.still ? Math.round(G.p.ul * 40) : -1, k = `${!!G.rec}${n}${G.abil.dash}${u}${G.ulT > 0}`; if (k === this.k) return; this.k = k; const B = this.b, c = (a, q, v) => B[a].classList.toggle(q, !!v); c('dash', 'off', !G.abil.dash); c('ult', 'off', u < 0); c('ult', 'dim', u < 40 && !(G.ulT > 0)); c('ult', 'lit', u >= 40 || G.ulT > 0); B.ult.style.setProperty('--v', Math.max(0, u / 40)); c('loop', 'lit', G.rec); c('blast', 'dim', !n);
  }
}
