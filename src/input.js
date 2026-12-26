// Keyboard + mouse + gamepad, merged into one action state. Also glyphs and rumble.
const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'jump', ShiftLeft: 'dash', ShiftRight: 'dash', KeyE: 'loop', KeyQ: 'cmd', KeyF: 'blast', KeyX: 'drop', KeyJ: 'hit', KeyK: 'magic', KeyR: 'halt', KeyC: 'call', Escape: 'pause', Enter: 'ok' };
const PAD = { 0: 'jump', 1: 'hit', 2: 'dash', 3: 'loop', 5: 'cmd', 6: 'magic', 9: 'pause', 12: 'halt', 13: 'drop', 14: 'blast', 15: 'call' }; // the d-pad gives the orders of the wheel at once, in the same directions
export class Input {
  constructor(el) {
    this.k = {}; this.p = {}; this.now = {}; this.was = {}; this.mv = { x: 0, y: 0 }; this.lk = { x: 0, y: 0 }; this.rs = { x: 0, y: 0 }; this.m = { x: 0, y: 0 }; this.pad = false; this.bot = null; this.el = el; this.rumbleOn = true; this.on = {};
    addEventListener('keydown', (e) => { const a = KEYS[e.code]; if (a) { if (!e.repeat) this.q(a); this.k[e.code] = 1; if (!e.ctrlKey && !e.metaKey) e.preventDefault(); this.dev(false); } this.any?.(); });
    addEventListener('keyup', (e) => { delete this.k[e.code]; }); addEventListener('blur', () => { this.k = {}; this.mb = this.mr = 0; this.onblur?.(); });
    el.addEventListener('mousedown', (e) => { if (e.button === 0) { this.mb = 1; this.q('hit'); this.dev(false); this.lock(); } else if (e.button === 2) { this.mr = 1; this.q('magic'); this.dev(false); } this.any?.(); }); addEventListener('mouseup', (e) => { if (e.button === 2) this.mr = 0; else this.mb = 0; });
    addEventListener('mousemove', (e) => { this.m.x += e.movementX || 0; this.m.y += e.movementY || 0; }); el.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('gamepadconnected', () => this.dev(true)); this.queued = {};
  }
  lock() { if (this.wantLock && document.pointerLockElement !== this.el) try { const r = this.el.requestPointerLock?.(); r?.catch?.(() => {}); } catch { /* the frame may refuse it: the game works without */ } }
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
      const dz = (a, b) => { const l = Math.hypot(a, b); if (l < .18) return [0, 0]; const k = Math.min(1, (l - .18) / .74) / l; return [a * k, b * k]; }; const [a, b] = dz(gp.axes[0], gp.axes[1]), [c, d] = dz(gp.axes[2] ?? 0, gp.axes[3] ?? 0); if (a || b) { x = a; y = -b; used = true; } this.rs.x = c; this.rs.y = d; if (c || d) { lx = c * 3 * dt; ly = d * 2 * dt; used = true; } if (used) this.dev(true);
    }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.mv.x = x; this.mv.y = y; this.lk.x = lx + this.m.x * .0026; this.lk.y = ly + this.m.y * .002; this.m.x = this.m.y = 0;
    n.mup |= n.up | (y > .6); n.mdown |= n.down | (y < -.6); n.mleft |= n.left | (x < -.6); n.mright |= n.right | (x > .6); n.ok |= n.jump; n.back = n.pause | (gp?.buttons[1]?.pressed || (n.dash && !gp?.buttons[2]?.pressed) ? 1 : 0);
    if (B) { this.now = { ...B.keys }; this.mv.x = B.x ?? 0; this.mv.y = B.y ?? 0; this.lk.x = this.lk.y = 0; }
  }
  hit(a) { return !!(this.now[a] && !this.was[a]); }
  held(a) { return !!this.now[a]; }
  eat(a) { this.was[a] = 1; }
  rumble(ms, strong, weak = strong) { const v = this.gp?.vibrationActuator; if (!v || !this.rumbleOn || !this.pad) return; try { v.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak) })?.catch?.(() => {}); } catch { /* unsupported */ } }
}
const ps = (d) => `<svg class="g" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18.6"/>${d}</svg>`, key = (t) => `<kbd>${t}</kbd>`;
const G = { jump: ps('<path d="M13 13l14 14M27 13L13 27"/>'), dash: ps('<rect x="13" y="13" width="14" height="14"/>'), hit: ps('<circle cx="20" cy="20" r="8"/>'), r2: ps('<text x="20" y="25.5">R2</text>'), loop: ps('<path d="M20 11.5l9 15.5H11z"/>'), cmd: ps('<text x="20" y="25.5">R1</text>'), blast: ps('<path d="M28 20H13M19 14l-6 6 6 6"/>'), magic: ps('<text x="20" y="25.5">L2</text>'), call: ps('<path d="M12 20h15M21 14l6 6-6 6"/>'), halt: ps('<path d="M20 28V13M14 19l6-6 6 6"/>'), drop: ps('<path d="M20 12v15M14 21l6 6 6-6"/>'), move: ps('<text x="20" y="26">L</text>'), look: ps('<text x="20" y="26">R</text>'), pause: ps('<path d="M13 15h14M13 20h14M13 25h14"/>') };
export const glyph = (a, pad, hu) => pad ? G[a] : ({ jump: key(hu ? 'Szóköz' : 'Space'), dash: key('Shift'), hit: key(hu ? 'Bal klikk' : 'Click'), loop: key('E'), cmd: key('Q'), blast: key('F'), magic: key(hu ? 'Jobb klikk' : 'Right click'), call: key('C'), halt: key('R'), drop: key('X'), move: key('W A S D'), look: key(hu ? 'Egér' : 'Mouse'), pause: key('Esc') })[a];
// the direction to choose on the wheel: an arrow on the pad, a push of the mouse otherwise
const DIR = { halt: '↑', call: '→', drop: '↓', blast: '←' }; export const chosen = (a, pad, hu) => pad ? G[a] : key((hu ? 'Egér ' : 'Mouse ') + DIR[a]);
