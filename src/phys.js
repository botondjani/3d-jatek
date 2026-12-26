// Small custom physics: islands (height fields), boxes with yaw, discs. Characters are upright cylinders.
import { clamp } from './art.js';
export const STEP = .5;
export class Phys {
  constructor() { this.isles = []; this.cols = []; this.byId = new Map(); this.n = 0; }
  add(c) { Object.assign(c, { yaw: 0, on: true, dx: 0, dy: 0, dz: 0, dyaw: 0, ...c }); c.id ??= 'c' + this.n++; this.cols.push(c); this.byId.set(c.id, c); return c; }
  remove(c) { const i = this.cols.indexOf(c); if (i >= 0) this.cols.splice(i, 1); this.byId.delete(c.id); }
  isle(m) { const o = { ...m.userData, x: m.position.x, y: m.position.y, z: m.position.z, R: m.userData.R * 1.3 * Math.max(m.userData.ex, m.userData.ez), m }; this.isles.push(o); return o; }
  inIsle(i, x, z, pad = 0) { const lx = (x - i.x) / i.ex, lz = (z - i.z) / i.ez, r = Math.hypot(lx, lz); return r < i.edge(Math.atan2(lz, lx)) - pad; }
  local(c, p) { const s = Math.sin(c.yaw), k = Math.cos(c.yaw), x = p.x - c.x, z = p.z - c.z; return { x: x * k - z * s, y: p.y - c.y, z: x * s + z * k }; }
  world(c, l) { const s = Math.sin(c.yaw), k = Math.cos(c.yaw); return { x: c.x + l.x * k + l.z * s, y: c.y + l.y, z: c.z - l.x * s + l.z * k }; }
  // highest walkable surface under (x,z) not above yMax
  ground(x, z, yMax, pad = 0, skip = null) {
    let y = -1e9, col = null, isle = null;
    for (const i of this.isles) { if (Math.abs(x - i.x) > i.R || Math.abs(z - i.z) > i.R || !this.inIsle(i, x, z)) continue; const h = i.y + i.H(x - i.x, z - i.z); if (h <= yMax && h > y) { y = h; isle = i; col = null; } }
    for (const c of this.cols) { if (!c.on || c === skip) continue; const top = c.y + c.hy; if (top > yMax || top <= y) continue; const dx = x - c.x, dz = z - c.z; if (c.r) { const d = dx * dx + dz * dz; if (d > (c.r + pad) ** 2 || (c.r0 && d < (c.r0 - pad) ** 2)) continue; } else { const q = Math.abs(dx) + Math.abs(dz); if (q > c.hx + c.hz + pad * 3 + 1) continue; const s = Math.sin(c.yaw), k = Math.cos(c.yaw); if (Math.abs(dx * k - dz * s) > c.hx + pad || Math.abs(dx * s + dz * k) > c.hz + pad) continue; } y = top; col = c; isle = null; }
    return { y, col, isle };
  }
  // b: {x,y,z,vx,vy,vz,r,h, gr, col}. Moves with collisions, carries with platforms.
  move(b, dt, { step = STEP, skip = null } = {}) {
    if (b.col && b.gr) { const c = b.col; if (!c.on) { b.col = null; } else { const s = Math.sin(c.dyaw), k = Math.cos(c.dyaw), x = b.x - (c.x - c.dx), z = b.z - (c.z - c.dz); b.x = c.x + x * k + z * s; b.z = c.z - x * s + z * k; b.y += c.dy; if (c.dyaw) b.yaw += c.dyaw; } }
    const r = b.r; if (b.pr) b.r = b.pr; /* a big body fits past things a little */ const L = Math.hypot(b.vx, b.vz) * dt, n = Math.max(1, Math.ceil(L / .28)), h = dt / n; b.wall = null;
    for (let i = 0; i < n; i++) { b.x += b.vx * h; b.z += b.vz * h; this.push(b, step, skip); }
    const oy = b.y, was = b.gr; b.y += b.vy * dt; b.gr = false;
    if (b.vy > 0) for (const c of this.cols) { if (!c.on || c.thin || c === skip) continue; const bot = c.y - c.hy; if (oy + b.h <= bot + .02 && b.y + b.h > bot && this.over(c, b.x, b.z, b.r * .6)) { b.y = bot - b.h; b.vy = Math.min(b.vy, 0); } }
    const g = this.ground(b.x, b.z, Math.max(oy, b.y) + (was ? step : .12), b.r * .55, skip); b.gy = g.y;
    if (b.vy <= 0.01 && (b.y <= g.y + .001 || (was && b.y - g.y < step * .9))) { b.y = g.y; b.land = !was ? -b.vy : 0; b.vy = 0; b.gr = true; b.col = g.col; b.isle = g.isle; } else { if (b.vy <= 0 && b.y < g.y) b.y = g.y; b.land = 0; b.col = null; } b.r = r;
  }
  over(c, x, z, pad = 0) { const dx = x - c.x, dz = z - c.z; if (c.r) return dx * dx + dz * dz < (c.r + pad) ** 2; const s = Math.sin(c.yaw), k = Math.cos(c.yaw); return Math.abs(dx * k - dz * s) < c.hx + pad && Math.abs(dx * s + dz * k) < c.hz + pad; }
  push(b, step, skip) {
    for (const c of this.cols) {
      if (!c.on || c.thin || c === skip) continue; const top = c.y + c.hy, bot = c.y - c.hy; if (b.y + (b.gr ? step : .12) >= top || b.y + b.h <= bot) continue; const dx = b.x - c.x, dz = b.z - c.z;
      if (c.r) { if (c.r0) continue; const d = Math.hypot(dx, dz), R = c.r + b.r; if (d < R && d > 1e-4) { b.x = c.x + dx / d * R; b.z = c.z + dz / d * R; } continue; }
      if (Math.abs(dx) + Math.abs(dz) > c.hx + c.hz + b.r * 2 + 1) continue; const s = Math.sin(c.yaw), k = Math.cos(c.yaw); let lx = dx * k - dz * s, lz = dx * s + dz * k; const cx = clamp(lx, -c.hx, c.hx), cz = clamp(lz, -c.hz, c.hz); let nx = lx - cx, nz = lz - cz; const d = Math.hypot(nx, nz); if (d >= b.r) continue;
      if (d < 1e-5) { const px = c.hx + b.r - Math.abs(lx), pz = c.hz + b.r - Math.abs(lz); if (px < pz) { nx = Math.sign(lx) || 1; nz = 0; lx += nx * px; } else { nz = Math.sign(lz) || 1; nx = 0; lz += nz * pz; } } else { nx /= d; nz /= d; lx = cx + nx * b.r; lz = cz + nz * b.r; }
      b.x = c.x + lx * k + lz * s; b.z = c.z - lx * s + lz * k; const wx = nx * k + nz * s, wz = -nx * s + nz * k; b.wall = { c, nx: wx, nz: wz }; if (c.push) c.push(-wx, -wz, b); const vn = b.vx * wx + b.vz * wz; if (vn < 0) { b.vx -= wx * vn; b.vz -= wz * vn; }
    }
    for (const i of this.isles) { if (Math.abs(b.x - i.x) > i.R || Math.abs(b.z - i.z) > i.R || !this.inIsle(i, b.x, b.z, .1)) continue; const h = i.y + i.H(b.x - i.x, b.z - i.z); if (b.y < h - step - .15 && b.y > h - 9) { const x = b.x - i.x, z = b.z - i.z, d = Math.hypot(x, z) || 1; b.x += x / d * .32; b.z += z / d * .32; const vn = (b.vx * x + b.vz * z) / d; if (vn < 0) { b.vx -= x / d * vn; b.vz -= z / d * vn; } } }
  }
  // blocked line of sight for the camera, returns free fraction
  ray(a, b, pad = .25) { let best = 1; const n = 14; for (let q = 2; q <= n; q++) { const t = q / n, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t; for (const c of this.cols) if (c.on && !c.thin && !c.see && !c.r && Math.abs(y - c.y) < c.hy + pad && this.over(c, x, z, pad)) { let lo = (q - 1) / n, hi = t; for (let i = 0; i < 5; i++) { const m = (lo + hi) / 2; if (Math.abs(a.y + (b.y - a.y) * m - c.y) < c.hy + pad && this.over(c, a.x + (b.x - a.x) * m, a.z + (b.z - a.z) * m, pad)) hi = m; else lo = m; } return lo; } } return best; }
}
