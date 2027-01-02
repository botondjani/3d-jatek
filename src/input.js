// Keyboard + mouse + gamepad + touch, merged into one action state. Also glyphs and rumble.
import { Pads } from './pad.js';
const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'jump', ShiftLeft: 'dash', ShiftRight: 'dash', KeyE: 'loop', KeyQ: 'blast', KeyF: 'blast', KeyR: 'ult', KeyC: 'cam', KeyJ: 'hit', KeyK: 'magic', KeyM: 'map', Escape: 'pause', Enter: 'ok' };
export class Input {
  constructor(el) {
    this.k = {}; this.p = {}; this.now = {}; this.was = {}; this.mv = { x: 0, y: 0 }; this.lk = { x: 0, y: 0 }; this.m = { x: 0, y: 0 }; /* pad: 0 keys, 1 controller, 2 touch */ this.pad = matchMedia('(pointer:coarse) and (hover:none)').matches ? 2 : 0; this.bot = null; this.el = el; this.rumbleOn = true; this.on = {};
    addEventListener('keydown', (e) => { const a = KEYS[e.code]; if (a) { if (!e.repeat) this.q(a); this.k[e.code] = 1; if (!e.ctrlKey && !e.metaKey) e.preventDefault(); this.dev(0); } this.any?.(); });
    el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') this.dev(2); }); for (const n of ['pointerdown', 'pointerup']) addEventListener(n, (e) => { if (e.pointerType === 'touch') this.tt = performance.now(); }, true); // on a menu button too: the menu closes and the ghost of that tap falls on the picture
    addEventListener('keyup', (e) => { delete this.k[e.code]; }); addEventListener('blur', () => { this.k = {}; this.mb = this.mr = 0; this.onblur?.(); });
    el.addEventListener('mousedown', (e) => { if (performance.now() - this.tt < 900) return; /* a finger's ghost */ if (e.button === 0) { this.mb = 1; this.q('hit'); this.dev(0); this.lock(); } else if (e.button === 1) { e.preventDefault(); this.q('cam'); } else if (e.button === 2) { this.mr = 1; this.q('magic'); this.dev(0); } this.any?.(); }); addEventListener('mouseup', (e) => { if (e.button === 2) this.mr = 0; else this.mb = 0; });
    addEventListener('mousemove', (e) => { this.m.x += e.movementX || 0; this.m.y += e.movementY || 0; }); el.addEventListener('contextmenu', (e) => e.preventDefault());
    this.pads = new Pads(); this.queued = {};
  }
  lock() { if (this.pad !== 2 && this.wantLock && document.pointerLockElement !== this.el) try { const r = this.el.requestPointerLock?.(); r?.catch?.(() => {}); } catch { /* the frame may refuse it: the game works without */ } }
  unlock() { try { document.exitPointerLock?.(); } catch { /* not locked */ } }
  q(a) { this.queued[a] = 1; }
  dev(p) { if (this.pad !== p) { this.pad = p; this.ondev?.(p); } }
  poll(dt) {
    this.was = this.now; const n = this.now = {}, B = this.bot; let x = 0, y = 0, lx = 0, ly = 0;
    for (const c in this.k) { const a = KEYS[c]; n[a] = 1; } if (this.mb) n.hit = 1; if (this.mr) n.magic = 1; for (const a in this.queued) n[a] = 1; this.queued = {};
    x = (n.right ? 1 : 0) - (n.left ? 1 : 0); y = (n.up ? 1 : 0) - (n.down ? 1 : 0);
    const gp = this.gp = this.pads.poll(dt); let back = 0; if (gp || this.mark !== this.mk0) { const x = this.mark ? this.mark === 2 : gp ? XBOX.test(gp.id) : xb; this.mk0 = this.mark; if (x !== xb) { xb = x; this.ondev?.(); } } if (gp) { const r = this.pads.read(gp), [a, b] = r.l, [c, d] = r.r; back = r.n.back; delete r.n.back; Object.assign(n, r.n); if (a || b) { x = a; y = -b; } if (c || d) { lx = c * 3 * dt; ly = d * 2 * dt; } if (a || b || c || d || back || Object.keys(r.n).length) this.dev(1); }
    const tc = this.tc; if (tc && this.pad === 2) { for (const a in tc.b) n[a] = 1; if (tc.x || tc.y) { x = tc.x; y = tc.y; } lx += tc.lx; ly += tc.ly; tc.lx = tc.ly = 0; }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.mv.x = x; this.mv.y = y; this.lk.x = (lx + this.m.x * .0026) * this.sx; this.lk.y = (ly + this.m.y * .002) * this.sy; this.m.x = this.m.y = 0;
    n.mup |= n.up | (y > .6); n.mdown |= n.down | (y < -.6); n.mleft |= n.left | (x < -.6); n.mright |= n.right | (x > .6); n.ok |= n.jump; n.back = n.pause | n.map | back | (this.k.ShiftLeft || this.k.ShiftRight ? 1 : 0);
    if (B) { this.now = { ...B.keys }; this.mv.x = B.x ?? 0; this.mv.y = B.y ?? 0; this.lk.x = this.lk.y = 0; }
  }
  hit(a) { return !!(this.now[a] && !this.was[a]); }
  held(a) { return !!this.now[a]; }
  eat(a) { this.was[a] = 1; }
  rumble(ms, strong, weak = strong) { if (this.pad === 2 && this.rumbleOn && strong >= .25) navigator.vibrate?.(Math.min(90, ms * .4)); const v = this.gp?.vibrationActuator; if (!v || !this.rumbleOn || !this.pad) return; try { v.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak) })?.catch?.(() => {}); } catch { /* unsupported */ } }
}
const ps = (d) => `<svg class="g" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18.6"/>${d}</svg>`, key = (t) => `<kbd>${t}</kbd>`;
const G = { jump: ps('<path d="M13 13l14 14M27 13L13 27"/>'), dash: ps('<rect x="13" y="13" width="14" height="14"/>'), hit: ps('<circle cx="20" cy="20" r="8"/>'), r2: ps('<text x="20" y="25.5">R2</text>'), loop: ps('<path d="M20 11.5l9 15.5H11z"/>'), blast: ps('<text x="20" y="25.5">R1</text>'), ult: ps('<text x="20" y="25.5">L1</text>'), magic: ps('<text x="20" y="25.5">L2</text>'), cam: ps('<text x="20" y="25.5">R3</text>'), move: ps('<text x="20" y="26">L</text>'), look: ps('<text x="20" y="26">R</text>'), pause: ps('<path d="M13 15h14M13 20h14M13 25h14"/>'), map: ps('<rect x="10" y="13" width="20" height="14" rx="3"/>') };
const I = { jump: '<path d="M12.5 20.5L20 13l7.5 7.5M20 14v14"/>', dash: '<path d="M12 13l7 7-7 7M21 13l7 7-7 7"/>', hit: '<path d="M28.5 11.5L17 23M13.5 19.5l7 7M17 23l-5.5 5.5"/>', magic: '<path d="M20 10q1.5 8.5 10 10q-8.5 1.5-10 10q-1.5-8.5-10-10q8.5-1.5 10-10z"/>', loop: '<path d="M27.2 14.2A9.2 9.2 0 1 0 29.2 20.5M28 9v5.600h-5.600"/>', blast: '<path d="M20 9v6M20 25v6M9 20h6M25 20h6M12.2 12.2l4 4M23.8 23.8l4 4M27.8 12.2l-4 4M16.2 23.8l-4 4"/>', ult: '<path d="M14 11h12M14 29h12M15.5 11c0 5.5 3.5 6.5 3.5 9s-3.5 3.5-3.5 9M24.5 11c0 5.5-3.5 6.5-3.5 9s3.5 3.5 3.5 9"/>', pause: '<path d="M16 14v12M24 14v12"/>', move: '<path d="M20 9l3 3M20 9l-3 3M20 31l3-3M20 31l-3-3M9 20l3-3M9 20l3 3M31 20l-3-3M31 20l-3 3M20 18.5v3M18.5 20h3"/>', cam: '<text x="20" y="25.5">2×</text>', look: '<path d="M10 20h20M14 16l-4 4 4 4M26 16l4 4-4 4"/>' };
const tx = (s, c) => ps(`<text x="20" y="${c ? 27.5 : 25.5}"${c ? ` style="fill:${c};font-size:21px"` : ''}>${s}</text>`), XBOX = /xbox|x-box|xinput|045e/i; let xb = false; // which signs the controller in your hand wears
const X = { jump: tx('A', '#8ee08a'), hit: tx('B', '#ff8a80'), dash: tx('X', '#8cc4ff'), loop: tx('Y', '#ffd968'), r2: tx('RT'), magic: tx('LT'), blast: tx('RB'), ult: tx('LB'), cam: tx('RS'), map: ps('<path d="M12 12h11v9H12zM17 21v7h11v-9h-5"/>') };
export const icon = (a) => ps(I[a]); // the same picture on the button and in the hint
const HELD = { magic: ['hit', 'tartsd, engedd el', 'hold, let go'], great: ['hit', 'tartsd végig', 'keep holding'], blast: ['loop', 'tartsd', 'hold'] }; // on a phone these live inside another button
export const glyph = (b, pad, hu, a = pad !== 2 && b === 'great' ? 'magic' : b) => pad === 2 ? HELD[a] ? `${icon(HELD[a][0])}<span class="hd">${HELD[a][hu ? 1 : 2]}</span>` : icon(a) : pad ? (xb && X[a]) || G[a] : ({ jump: key(hu ? 'Szóköz' : 'Space'), dash: key('Shift'), hit: key(hu ? 'Bal klikk' : 'Click'), loop: key('E'), blast: key('Q'), ult: key('R'), cam: key('C'), magic: key(hu ? 'Jobb klikk' : 'Right click'), move: key('W A S D'), look: key(hu ? 'Egér' : 'Mouse'), pause: key('Esc'), map: key('M') })[a];
