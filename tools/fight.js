// Fighting brain on top of bot.js: dodges what is telegraphed, loops, hits.
window.fighter = (() => {
  const B = bot, g = __g, G = g.G, K = B.K, PI = Math.PI; let rt = 0, rc = 0, side = 1, react = .32;
  const wrap = (a) => { a = (a + PI) % (2 * PI); return (a < 0 ? a + 2 * PI : a) - PI; };
  function danger(p) { let bx = 0, bz = 0, u = 9, jump = 0; for (const h of G.hz) { const left = h.delay - h.t; if (h.k === 'wave') { if (left <= 0) { const q = h.r * (h.t - h.delay) / h.life, d = Math.hypot(p.x - h.x, p.z - h.z); if (d - q > -.6 && d - q < 1.9) jump = 1; } continue; } if (left > .75 || h.t < react || left < -h.life || !G.inHz(h, p, .5)) continue; let dx = p.x - h.x, dz = p.z - h.z; if (h.k === 'line') { const c = Math.cos(h.yaw), s = Math.sin(h.yaw), l = dx * c - dz * s, sg = l >= 0 ? 1 : -1; dx = c * sg; dz = -s * sg; } else if (h.k === 'sector') { const d = Math.hypot(dx, dz); if (d < h.r * .45) { const a = h.yaw + PI; dx = Math.sin(a); dz = Math.cos(a); } } const l = Math.hypot(dx, dz) || 1; bx += dx / l; bz += dz / l; u = Math.min(u, left); } for (const s of G.shots) { if (s.refl) continue; const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), v = Math.hypot(s.vx, s.vz) || 1; if (d < 4 && (dx * s.vx + dz * s.vz) > 0) { const l = (dx * s.vz - dz * s.vx) / v; if (Math.abs(l) < 1) { bx += s.vz / v * Math.sign(l || 1); bz -= s.vx / v * Math.sign(l || 1); u = Math.min(u, d / v); } } } return bx || bz || jump ? { x: bx, z: bz, u, jump } : null; }
  // fights everything awake for at most s seconds; true when nothing is left
  function fight(s, o) { const r = fight0(s, o); B.stop(); return r; }
  function fight0(s, o = {}) {
    const p = G.p, t0 = G.real; rc = 0; let it = 0; while (G.real - t0 < s) {
      if (G.cut || (G.after && !G.boss)) return true; if (G.dying) { K.keys = {}; B.step(); if (o.once) return false; continue; } const F = G.foes.filter((f) => !f.dead && !f.off && f.awake && !f.gone); if (!F.length) { B.stop(); if (o.idle !== undefined && it++ > o.idle * 60) return true; if (o.idle === undefined) return true; B.step(); continue; } it = 0;
      let f = F[0], bd = 1e9; for (const q of F) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; f = q; } } const k = {}, dx = f.x - p.x, dz = f.z - p.z, d = Math.hypot(dx, dz), D = danger(p), reach = { sword: 2.4, dual: 2, scythe: 3 }[G.weapon] + f.r - .35; const fy = Math.atan2(p.x - f.x, p.z - f.z), front = Math.abs(wrap(fy - f.yaw)) < 1.25; const boss = f.boss, n = boss ? g.L.n : -1; const shield = (f.kind === 'guard' && f.st !== 'rec' && f.stun <= .1) || (n === 1 && f.stun <= 0), white = n === 4 && f.wh;
      if (D) { if (D.x || D.z) { B.mv(D.x, D.z); if (G.abil.dash && p.dashCd <= 0 && D.u < .3) k.dash = 1; } else { K.wx *= .5; K.wz *= .5; } if (D.jump && p.gr) k.jump = 1; else if (!p.gr && p.vy > 0) k.jump = 1; }
      else if (white) { B.mv(-dx, -dz); if (d > 6) { K.wx = K.wz = 0; } } else if (d > reach) { const a = Math.atan2(dx, dz) + (shield && front ? side * .75 : 0); B.mv(Math.sin(a), Math.cos(a)); }
      else if (shield && front) { const a = Math.atan2(dx, dz) + side * 1.65; B.mv(Math.sin(a), Math.cos(a)); if (Math.random() < .004) side = -side; if (n === 1 && G.clones.some((c) => !c.dead)) { if (it % 2 === 0) k.hit = Math.floor(G.real * 8) % 2; } } else { B.mv(dx, dz); K.wx *= .1; K.wz *= .1; if (Math.floor(G.real * 9) % 2) k.hit = 1; }
      rc -= 1 / 60; if (o.loop !== false && !G.dying && !G.rewT && rc <= 0 && F.length) { if (!G.rec && d < reach + 1 && !D) { k.loop = 1; rt = 2.6 + Math.random(); rc = rt; } else if (G.rec) { k.loop = 1; rc = G.clones.length >= G.maxClones - 1 ? 9 : 2; } }
      const fx = p.x + K.wx * .9, fz = p.z + K.wz * .9; if (p.gr && G.phys.ground(fx, fz, p.y + 1).y < p.y - 1.5) { const c = g.L.A && boss ? g.L.A : { x: f.hx, z: f.hz }; B.mv(c.x - p.x, c.z - p.z); delete k.dash; } K.keys = k; B.step();
    } B.stop(); return false;
  }
  return { fight, set react(v) { react = v; } };
})();
