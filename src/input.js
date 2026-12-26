// Keyboard + mouse + gamepad + touch, merged into one action state. Also glyphs and rumble.
const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'jump', ShiftLeft: 'dash', ShiftRight: 'dash', KeyE: 'loop', KeyQ: 'blast', KeyF: 'blast', KeyR: 'ult', KeyJ: 'hit', KeyK: 'magic', Escape: 'pause', Enter: 'ok' };
const PAD = { 0: 'jump', 1: 'hit', 2: 'dash', 3: 'loop', 4: 'ult', 5: 'blast', 6: 'magic', 9: 'pause' };
export class Input {
  constructor(el) {
    this.k = {}; this.p = {}; this.now = {}; this.was = {}; this.mv = { x: 0, y: 0 }; this.lk = { x: 0, y: 0 }; this.m = { x: 0, y: 0 }; /* pad: 0 keys, 1 controller, 2 touch */ this.pad = matchMedia('(pointer:coarse) and (hover:none)').matches ? 2 : 0; this.bot = null; this.el = el; this.rumbleOn = true; this.on = {};
    addEventListener('keydown', (e) => { const a = KEYS[e.code]; if (a) { if (!e.repeat) this.q(a); this.k[e.code] = 1; if (!e.ctrlKey && !e.metaKey) e.preventDefault(); this.dev(0); } this.any?.(); });
    el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') { this.tt = performance.now(); this.dev(2); } });
    addEventListener('keyup', (e) => { delete this.k[e.code]; }); addEventListener('blur', () => { this.k = {}; this.mb = this.mr = 0; this.onblur?.(); });
    el.addEventListener('mousedown', (e) => { if (performance.now() - this.tt < 900) return; /* a finger's ghost */ if (e.button === 0) { this.mb = 1; this.q('hit'); this.dev(0); this.lock(); } else if (e.button === 2) { this.mr = 1; this.q('magic'); this.dev(0); } this.any?.(); }); addEventListener('mouseup', (e) => { if (e.button === 2) this.mr = 0; else this.mb = 0; });
    addEventListener('mousemove', (e) => { this.m.x += e.movementX || 0; this.m.y += e.movementY || 0; }); el.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('gamepadconnected', () => this.dev(1)); this.queued = {};
  }
  lock() { if (this.pad !== 2 && this.wantLock && document.pointerLockElement !== this.el) try { const r = this.el.requestPointerLock?.(); r?.catch?.(() => {}); } catch { /* the frame may refuse it: the game works without */ } }
  unlock() { try { document.exitPointerLock?.(); } catch { /* not locked */ } }
  q(a) { this.queued[a] = 1; }
  dev(p) { if (this.pad !== p) { this.pad = p; this.ondev?.(p); } }
  poll(dt) {
    this.was = this.now; const n = this.now = {}, B = this.bot; let x = 0, y = 0, lx = 0, ly = 0;
    for (const c in this.k) { const a = KEYS[c]; n[a] = 1; } if (this.mb) n.hit = 1; if (this.mr) n.magic = 1; for (const a in this.queued) n[a] = 1; this.queued = {};
    x = (n.right ? 1 : 0) - (n.left ? 1 : 0); y = (n.up ? 1 : 0) - (n.down ? 1 : 0);
    let gp = null; try { for (const g of navigator.getGamepads?.() ?? []) if (g?.connected && g.buttons.length > 9) { gp = g; break; } } catch { /* not allowed here */ }
    this.gp = gp; if (gp) {
      let used = false; for (const i in PAD) if (gp.buttons[i]?.pressed) { n[PAD[i]] = 1; used = true; } if (gp.buttons[7]?.pressed) { n.hit = 1; used = true; } for (const [i, a] of [[12, 'mup'], [13, 'mdown'], [14, 'mleft'], [15, 'mright']]) if (gp.buttons[i]?.pressed) { n[a] = 1; used = true; }
      const dz = (a, b) => { const l = Math.hypot(a, b); if (l < .18) return [0, 0]; const k = Math.min(1, (l - .18) / .74) / l; return [a * k, b * k]; }; const [a, b] = dz(gp.axes[0], gp.axes[1]), [c, d] = dz(gp.axes[2] ?? 0, gp.axes[3] ?? 0); if (a || b) { x = a; y = -b; used = true; } if (c || d) { lx = c * 3 * dt; ly = d * 2 * dt; used = true; } if (used) this.dev(1);
    }
    const tc = this.tc; if (tc && this.pad === 2) { for (const a in tc.b) n[a] = 1; if (tc.x || tc.y) { x = tc.x; y = tc.y; } lx += tc.lx; ly += tc.ly; tc.lx = tc.ly = 0; }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.mv.x = x; this.mv.y = y; this.lk.x = (lx + this.m.x * .0026) * this.sx; this.lk.y = (ly + this.m.y * .002) * this.sy; this.m.x = this.m.y = 0;
    n.mup |= n.up | (y > .6); n.mdown |= n.down | (y < -.6); n.mleft |= n.left | (x < -.6); n.mright |= n.right | (x > .6); n.ok |= n.jump; n.back = n.pause | (gp?.buttons[1]?.pressed || (n.dash && !gp?.buttons[2]?.pressed) ? 1 : 0);
    if (B) { this.now = { ...B.keys }; this.mv.x = B.x ?? 0; this.mv.y = B.y ?? 0; this.lk.x = this.lk.y = 0; }
  }
  hit(a) { return !!(this.now[a] && !this.was[a]); }
  held(a) { return !!this.now[a]; }
  eat(a) { this.was[a] = 1; }
  rumble(ms, strong, weak = strong) { if (this.pad === 2 && this.rumbleOn && strong >= .25) navigator.vibrate?.(Math.min(90, ms * .4)); const v = this.gp?.vibrationActuator; if (!v || !this.rumbleOn || !this.pad) return; try { v.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak) })?.catch?.(() => {}); } catch { /* unsupported */ } }
}
const ps = (d) => `<svg class="g" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18.6"/>${d}</svg>`, key = (t) => `<kbd>${t}</kbd>`;
const G = { jump: ps('<path d="M13 13l14 14M27 13L13 27"/>'), dash: ps('<rect x="13" y="13" width="14" height="14"/>'), hit: ps('<circle cx="20" cy="20" r="8"/>'), r2: ps('<text x="20" y="25.5">R2</text>'), loop: ps('<path d="M20 11.5l9 15.5H11z"/>'), blast: ps('<text x="20" y="25.5">R1</text>'), ult: ps('<text x="20" y="25.5">L1</text>'), magic: ps('<text x="20" y="25.5">L2</text>'), move: ps('<text x="20" y="26">L</text>'), look: ps('<text x="20" y="26">R</text>'), pause: ps('<path d="M13 15h14M13 20h14M13 25h14"/>') };
const I = { jump: '<path d="M12.5 20.5L20 13l7.5 7.5M20 14v14"/>', dash: '<path d="M12 13l7 7-7 7M21 13l7 7-7 7"/>', hit: '<path d="M28.5 11.5L17 23M13.5 19.5l7 7M17 23l-5.5 5.5"/>', magic: '<path d="M20 10q1.5 8.5 10 10q-8.5 1.5-10 10q-1.5-8.5-10-10q8.5-1.5 10-10z"/>', loop: '<path d="M27.2 14.2A9.2 9.2 0 1 0 29.2 20.5M28 9v5.600h-5.600"/>', blast: '<path d="M20 9v6M20 25v6M9 20h6M25 20h6M12.2 12.2l4 4M23.8 23.8l4 4M27.8 12.2l-4 4M16.2 23.8l-4 4"/>', ult: '<path d="M14 11h12M14 29h12M15.5 11c0 5.5 3.5 6.5 3.5 9s-3.5 3.5-3.5 9M24.5 11c0 5.5-3.5 6.5-3.5 9s3.5 3.5 3.5 9"/>', pause: '<path d="M16 14v12M24 14v12"/>', move: '<path d="M20 9l3 3M20 9l-3 3M20 31l3-3M20 31l-3-3M9 20l3-3M9 20l3 3M31 20l-3-3M31 20l-3 3M20 18.5v3M18.5 20h3"/>', look: '<path d="M10 20h20M14 16l-4 4 4 4M26 16l4 4-4 4"/>' };
export const icon = (a) => ps(I[a]); // the same picture on the button and in the hint
export const glyph = (a, pad, hu) => pad === 2 ? icon(a) : pad ? G[a] : ({ jump: key(hu ? 'Szóköz' : 'Space'), dash: key('Shift'), hit: key(hu ? 'Bal klikk' : 'Click'), loop: key('E'), blast: key('Q'), ult: key('R'), magic: key(hu ? 'Jobb klikk' : 'Right click'), move: key('W A S D'), look: key(hu ? 'Egér' : 'Mouse'), pause: key('Esc') })[a];
