// What the machine has to say: a small panel while you play, and a text to copy. It stays on this machine, nothing is ever sent.
const N = 120, pct = (h, n, p) => { let k = 0; for (let i = 0; i <= N; i++) { k += h[i]; if (k >= n * p) return i; } return N; };
export class Perf {
  constructor(eng, el) { this.eng = eng; this.el = el; this.on = false; this.isl = {}; this.slow = []; this.faults = []; this.win = []; this.t = 0; this.last = 0; this.med = 17; this.cpu = this.gpu = 0; this.skip = 0; this.q = null; this.start = Date.now(); }
  show(on) { this.on = on; this.el.classList.toggle('on', on); if (on) this.draw(); }
  // how long the graphics card itself works on a picture, where the browser lets us ask; one picture in twelve
  begin() {
    if (!this.on) return; const gl = this.eng.r.getContext(); if (this.x === undefined || this.xg !== gl) { this.xg = gl; this.x = gl.getExtension('EXT_disjoint_timer_query_webgl2'); } if (!this.x) return;
    if (this.q) { if (gl.getQueryParameter(this.q, gl.QUERY_RESULT_AVAILABLE)) { if (!gl.getParameter(this.x.GPU_DISJOINT_EXT)) { const m = gl.getQueryParameter(this.q, gl.QUERY_RESULT) / 1e6; this.gpu = this.gpu ? this.gpu * .7 + m * .3 : m; } gl.deleteQuery(this.q); this.q = null; } return; }
    if ((this.k = (this.k ?? 0) + 1) % 12) return; this.q = gl.createQuery(); gl.beginQuery(this.x.TIME_ELAPSED_EXT, this.q); this.open = 1;
  }
  end() { if (this.open) { this.open = 0; this.xg.endQuery(this.x.TIME_ELAPSED_EXT); } }
  lostGpu() { this.q = null; this.open = 0; this.x = undefined; }
  // now: when this picture was due, cpu: how long the page worked on it, where: () => a few words about what was going on
  frame(now, cpu, isl, where) {
    const ms = now - this.last, prog = this.eng.r.info.programs?.length ?? 0, np = prog - (this.prog ?? prog); this.last = now; this.prog = prog; { const c = this.pc ?? 0; this.pc = cpu; cpu = c; } /* a late picture was made late by the one before it */ if (isl === null || ms > 2000) { this.skip = now + 500; return; } // menus, loading, another tab
    if (now < this.skip) return; const h = this.isl[isl] ??= { h: new Uint32Array(N + 1), n: 0, slow: 0 }; h.h[Math.min(N, Math.round(ms))]++; h.n++; this.cpu = this.cpu * .95 + cpu * .05; this.win.push(ms); if (this.win.length > 120) this.win.shift();
    if (now - this.t > 500) { this.t = now; const w = [...this.win].sort((a, b) => a - b); this.med = w[w.length >> 1]; this.max = w.at(-1); if (this.on) this.draw(); }
    if (ms > Math.max(40, this.med * 2.2)) { h.slow++; this.slow.push({ at: (Date.now() - this.start) / 1000, ms, cpu, np, w: where() }); if (this.slow.length > 60) this.slow.splice(this.slow.reduce((m, s, i, a) => s.ms < a[m].ms ? i : m, 0), 1); }
  }
  fault(e, w) { const s = String(e?.stack || e?.message || e).slice(0, 600), l = this.faults.find((f) => f.s === s); if (l) l.n++; else if (this.faults.length < 12) this.faults.push({ s, w, n: 1, at: (Date.now() - this.start) / 1000 }); }
  level() { const e = this.eng; return `${e.rt.viewport.z}×${e.rt.viewport.w} · ${Math.round(e.scale * 100)}% · d${e.detail} · aa${e.msaa}${e.half ? ' · 30' : ''}`; }
  draw() { const i = this.eng.r.info.render, n = (x) => x.toFixed(1); this.el.textContent = `${Math.round(1000 / this.med)} FPS   max ${Math.round(this.max ?? 0)} ms\nCPU ${n(this.cpu)} ms   GPU ${this.gpu ? n(this.gpu) + ' ms' : '–'}\n${this.level()}\n${i.calls} / ${Math.round(i.triangles / 1000)}k`; }
  report(extra = '') {
    const e = this.eng, m = performance.memory, T = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, L = [`Az utolsó hurok · ${new Date().toISOString().slice(0, 16)} · ${extra}`, `${e.gpu || 'GPU ?'}`, navigator.userAgent, `${innerWidth}×${innerHeight} @${devicePixelRatio} · ${navigator.hardwareConcurrency ?? '?'} mag · ${navigator.deviceMemory ?? '?'} GB · képernyő ${Math.round(1 / (e.hz ?? .0167))} Hz`, `kép: ${this.level()} · CPU ${this.cpu.toFixed(1)} ms · GPU ${this.gpu ? this.gpu.toFixed(1) + ' ms' : '–'}`, `rajzolás ${e.r.info.render.calls} / ${Math.round(e.r.info.render.triangles / 1000)}k · geom ${e.r.info.memory.geometries} · tex ${e.r.info.memory.textures}${m ? ` · JS ${Math.round(m.usedJSHeapSize / 1e6)} MB` : ''}`, '', 'sziget | kép | jellemző | 95% | 99% ms | akadás'];
    for (const k in this.isl) { const h = this.isl[k]; L.push([k, h.n, pct(h.h, h.n, .5), pct(h.h, h.n, .95), pct(h.h, h.n, .99), h.slow].join(' | ')); }
    L.push('', `leglassabb pillanatok (${this.slow.length})`); for (const s of [...this.slow].sort((a, b) => b.ms - a.ms).slice(0, 20)) L.push(`${T(s.at)} ${Math.round(s.ms)} ms (CPU ${Math.round(s.cpu)}${s.np > 0 ? ', új program ' + s.np : ''}) ${s.w}`);
    if (this.faults.length) { L.push('', 'hibák'); for (const f of this.faults) L.push(`${T(f.at)} ×${f.n} [${f.w}] ${f.s}`); } return L.join('\n');
  }
}
