// Text on screen: subtitles, prompts, menus.
import { t, lang } from './story.js';
import { glyph } from './input.js';
import { CLONE, CAPES } from './hero.js';
const $ = (s) => document.querySelector(s), hex = (c) => '#' + c.toString(16).padStart(6, '0'); export const css = hex;
export class UI {
  constructor() { this.st = []; this.i = 0; this.el = {}; for (const k of ['bars', 'sub', 'hint', 'boss', 'toast', 'skip', 'menu', 'load', 'cl', 'mp', 'ul']) this.el[k] = $('#' + k); this.sk = $('#sk'); this.skt = $('#skip span'); }
  g(a) { return glyph(a, this.input?.pad, lang.hu); }
  sub(text, hold = 0) { if (text === this.sText && this.sOn) { this.sT = hold || this.sT; return; } this.sText = text; this.sOn = true; const n = text.split(' '); this.el.sub.innerHTML = n.map((w) => `<span>${w}</span>`).join(' '); this.el.sub.classList.add('on'); this.sW = [...this.el.sub.children]; this.sI = 0; this.sC = 0; this.sT = hold || 2 + n.length * .34; this.sMan = false; }
  subProg(k) { this.sMan = true; this.sT = 2; const n = Math.ceil(k * this.sW.length); this.sW.forEach((w, i) => w.classList.toggle('v', i < n)); }
  hint(k, a) { if (this.hk === k) return; this.hk = k; this.ha = a; const e = this.el.hint; if (k) e.innerHTML = [a].flat().map((x) => this.g(x)).join('') + `<span>${t(k)}</span>`; e.classList.toggle('on', !!k); }
  toast(h, p, a, d = 4.4) { this.el.toast.innerHTML = `<h2>${h}</h2>` + (p ? `<p>${[p].flat().map((x, i) => (a ? this.g([a].flat()[i]) : '') + `<span>${x}</span>`).join('')}</p>` : ''); this.el.toast.classList.add('on'); this.tT = d; }
  boss(name) { this.el.boss.textContent = name ?? ''; this.el.boss.classList.add('on'); this.bT = 3.4; }
  bars(on) { this.el.bars.classList.toggle('on', on); }
  skip(k) { this.el.skip.classList.toggle('on', k > 0); if (k > 0) { this.skt.textContent = t('skip'); this.sk.style.strokeDasharray = `${Math.min(1, k)} 1`; } }
  clones(n, L, rec) { const k = n + ':' + L.map((c) => c.ci + (c.dead ? 'x' : '')).join() + rec; if (k === this.ck) return; this.ck = k; this.el.cl.style.opacity = L.length || rec ? 1 : 0; const v = L.filter((c) => !c.dead); this.el.cl.innerHTML = Array.from({ length: n }, (_, i) => { const c = L[i]; return `<i class="${c && !c.dead ? 'on' : ''}" style="color:${hex(CLONE[c?.ci ?? 0])}${c && !c.dead ? `;opacity:${[1, .6, .35][v.length - 1 - v.indexOf(c)]}` : ''}"></i>`; }).join(''); }
  mana(v, on) { const e = this.el.mp; e.classList.toggle('on', on || v < 2.98); const k = Math.round(v * 40); if (k === this.mk) return; this.mk = k; [...e.children].forEach((c, i) => { const f = Math.max(0, Math.min(1, v - i)); c.style.setProperty('--f', f); c.classList.toggle('full', f > .995); }); }
  noMana() { const e = this.el.mp; e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); }
  ult(v, run, on) { const e = this.el.ul; e.classList.toggle('on', v >= 0 && (on || run || v >= 1)); const k = Math.round(v * 60) + (run ? 'r' : ''); if (k === this.uk) return; this.uk = k; e.style.setProperty('--v', Math.max(0, v)); e.classList.toggle('full', v >= 1); e.classList.toggle('run', run); }
  noUlt() { const e = this.el.ul; e.classList.add('on'); e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); }
  load(on) { this.el.load.classList.toggle('on', on); this.el.load.firstChild.textContent = on ? t('loading') : ''; }
  tick(dt) { if (this.sOn) { if (!this.sMan) { this.sC += dt; while (this.sI < this.sW.length && this.sC > this.sI * .13) this.sW[this.sI++].classList.add('v'); } this.sT -= dt; if (this.sT <= 0) { this.sOn = false; this.el.sub.classList.remove('on'); } } if (this.tT > 0 && (this.tT -= dt) <= 0) this.el.toast.classList.remove('on'); if (this.bT > 0 && (this.bT -= dt) <= 0) this.el.boss.classList.remove('on'); }
  hush() { this.sOn = false; this.el.sub.classList.remove('on'); this.hint(null); this.el.toast.classList.remove('on'); this.el.boss.classList.remove('on'); }
  // menu page: () => ({ head, items: [{ t, v, act, side, no, sw, note }], dim, back })
  open(page, i = 0) { this.st.push({ page, i }); this.draw(); } close() { this.st.length = 0; this.draw(); } back() { if (this.st.length > 1) { this.st.pop(); this.draw(); this.audio.sfx('ui'); return true; } const p = this.cur; if (p?.back) { p.back(); return true; } return false; }
  get on() { return this.st.length > 0; }
  draw() { const e = this.el.menu, s = this.st.at(-1); e.classList.toggle('on', !!s); if (!s) { e.innerHTML = ''; this.cur = null; return; } const p = this.cur = s.page(); e.classList.toggle('dim', !!p.dim); e.innerHTML = `<div class="in">${p.head ?? ''}${p.items.map((o, i) => `<button type="button" data-i="${i}" class="${o.no ? 'no' : ''}">${o.sw ? `<span class="sw" style="background:${o.sw[0]};border-color:${o.sw[1]}"></span>` : ''}<span>${o.t}</span>${o.v !== undefined ? `<em>${o.v}</em>` : ''}${o.note ? `<small>${o.note}</small>` : ''}</button>`).join('')}</div>`; this.bs = [...e.querySelectorAll('button')]; this.bs.forEach((b, i) => { b.onmouseenter = () => this.sel(i); b.onclick = (e) => { this.sel(i); const o = p.items[i]; this.fire(1, !!(o.act && o.side && e.target.closest('em'))); }; }); this.sel(Math.min(s.i, p.items.length - 1), true); }
  sel(i, q) { const s = this.st.at(-1); if (!s) return; if (s.i !== i && !q) this.audio.sfx('ui'); s.i = i; this.bs.forEach((b, k) => b.classList.toggle('s', k === i)); this.bs[i]?.scrollIntoView?.({ block: 'nearest' }); }
  fire(d, side) { const s = this.st.at(-1), o = this.cur?.items[s.i]; if (!o || o.no) return; if (side) { if (!o.side) return; o.side(d); } else if (o.act) o.act(); else o.side?.(1); this.audio.sfx('ok'); if (this.st.at(-1) === s) this.draw(); }
  nav(I, dt) { if (!this.on) return; const n = this.cur.items.length, s = this.st.at(-1); const rep = (a) => { if (I.hit(a)) { this.rt = .42; return true; } if (I.held(a) && (this.rt -= dt) <= 0) { this.rt = .13; return true; } return false; }; if (rep('mdown')) this.sel((s.i + 1) % n); else if (rep('mup')) this.sel((s.i - 1 + n) % n); else if (rep('mleft')) this.fire(-1, true); else if (rep('mright')) this.fire(1, true); else if (I.hit('ok')) this.fire(1); else if (I.hit('back')) this.back(); }
}
export const swatch = (k) => [hex(CAPES[k].col[0]), CAPES[k].trim ? hex(CAPES[k].trim) : hex(CAPES[k].col[1])];
