// Renderer, atmosphere, palettes, post-processing and automatic quality.
import * as A from './art.js';
const { THREE, V, C, U, lerp, clamp } = A;

export const PAL = {
  dawn: { halo: .26, beam: 0, top: 0x35508f, mid: 0xd98aa6, hor: 0xffcf9f, sun: 0xffd9a0, sunK: 1.05, fog: 0xf0a8a4, fogSun: 0xffdcb0, hi: 0xffe3d2, lo: 0xb0749a, sunCol: 0xffc48e, sunI: 3.2, hs: 0xc4c4ff, hg: 0xc07a94, hI: 1.9, rim: 0xffd0a0, den: .0028, sunDir: [-.42, .2, -.88], clock: 0xa8748a, lit: 0xffe0a0, litK: 1.5, cFog: .55, stk: 0xffd0c0, stkK: .5, stars: 0, exp: 1, fill: 0xffd8e4, fI: 1.3 },
  noon: { halo: .15, beam: 0, top: 0x1668b8, mid: 0x5fb8e4, hor: 0xfff4dc, sun: 0xfff2cc, sunK: 1, fog: 0xcfe6e4, fogSun: 0xfff3d2, hi: 0xffffff, lo: 0x86b4d2, sunCol: 0xfff0cc, sunI: 4.2, hs: 0xbfe4ff, hg: 0xa89a62, hI: 1.5, rim: 0xfff0c0, den: .0019, sunDir: [.5, .72, -.35], clock: 0xb07a3c, lit: 0xfff0c0, litK: 1.5, cFog: .4, stk: 0xffffff, stkK: .5, stars: 0, exp: .84, fill: 0xe8f4ff, fI: .9 },
  amber: { halo: .38, beam: 0, top: 0x4e4486, mid: 0xec7f4c, hor: 0xffcf6a, sun: 0xffd48a, sunK: 1, fog: 0xf29a5a, fogSun: 0xffdc8c, hi: 0xffd49a, lo: 0xa84e56, sunCol: 0xffb060, sunI: 3.9, hs: 0xb0a0f0, hg: 0xb05a48, hI: 1.6, rim: 0xffc070, den: .0026, sunDir: [.38, .2, -.9], clock: 0xa05a44, lit: 0xffe0a0, litK: 1.5, cFog: .42, stk: 0xffc88a, stkK: .5, stars: 0, exp: .95, fill: 0xffd8c0, fI: 1.5 },
  storm: { halo: .42, beam: 0, top: 0x140f2e, mid: 0x4a2f7c, hor: 0xc07ab8, sun: 0xe0a8e0, sunK: .35, fog: 0x7a4f9c, fogSun: 0xd79ad0, hi: 0xb08ad6, lo: 0x33235e, sunCol: 0xd8a8f0, sunI: 2.8, hs: 0x8a74e0, hg: 0x3a2050, hI: 1.45, rim: 0xe0b0ff, den: .0055, sunDir: [-.3, .26, -.9], clock: 0x5a3f80, lit: 0xe0b8ff, litK: 1.5, cFog: .55, stk: 0x2a1c50, stkK: .9, stars: 0, exp: 1.14, fill: 0xc8b8ff, fI: 1.6 },
  dusk: { halo: .3, beam: 0, top: 0x0d1d48, mid: 0x2e6098, hor: 0xf4ab90, sun: 0xffc8a8, sunK: .6, fog: 0x7f8fb8, fogSun: 0xffc0a0, hi: 0xa8c4e6, lo: 0x2c4a80, sunCol: 0xffbf98, sunI: 2.8, hs: 0x8ab4f0, hg: 0x3a3a6a, hI: 1.25, rim: 0xffd0b0, den: .0036, sunDir: [.25, .12, -.96], clock: 0x4e5f94, lit: 0xffe0b8, litK: 1.5, cFog: .5, stk: 0xff9c8c, stkK: .5, stars: .35, exp: 1, fill: 0xd0e0ff, fI: 1.5 },
  night: { halo: 1.5, beam: 2.2, top: 0x04071a, mid: 0x101a48, hor: 0x2e3480, sun: 0xb8c8ff, sunK: .4, fog: 0x2c3478, fogSun: 0x7a84d0, hi: 0x7a88d8, lo: 0x141b4c, sunCol: 0xb4c4ff, sunI: 2.6, hs: 0x5868d0, hg: 0x2a2050, hI: 1.15, rim: 0xc0ccff, den: .003, sunDir: [-.55, .55, -.6], clock: 0xb08a50, lit: 0xffc85a, litK: 2.8, cFog: .25, stk: 0x2a3a8a, stkK: .35, stars: 1, exp: 1.08, fill: 0xb8c8ff, fI: 1.7 },
  war: { halo: 0.3, beam: 0, top: 0x0a0408, mid: 0x4a1218, hor: 0xe0582c, sun: 0xff8040, sunK: .7, fog: 0x7a2418, fogSun: 0xff7038, hi: 0x9a3a2c, lo: 0x240a14, sunCol: 0xff8a50, sunI: 3.2, hs: 0x7a3a50, hg: 0x401418, hI: 1.2, rim: 0xff9050, den: .011, sunDir: [.15, .12, -.98], clock: 0x501c1c, lit: 0xff7a3a, litK: 1.4, cFog: .5, stk: 0x1c0608, stkK: .9, stars: 0, exp: 1.05, fill: 0xff9a78, fI: .9 },
  ash: { halo: 0.2, beam: 0, top: 0x3a4250, mid: 0x7c8794, hor: 0xc8c8c4, sun: 0xe8e4dc, sunK: .5, fog: 0xa2a8ac, fogSun: 0xd8d4cc, hi: 0xd0d4d8, lo: 0x6a7480, sunCol: 0xe8e0d4, sunI: 2, hs: 0xb0bccc, hg: 0x6a6864, hI: 1.5, rim: 0xf0ece0, den: .012, sunDir: [-.2, .4, -.88], clock: 0x7a7c82, lit: 0xe8e4d8, litK: 1.1, cFog: .4, stk: 0xb0b4b8, stkK: .6, stars: 0, exp: .95, fill: 0xffffff, fI: .9 },
};
const COLS = ['top', 'mid', 'hor', 'sun', 'fog', 'fogSun', 'hi', 'lo', 'sunCol', 'hs', 'hg', 'rim', 'clock', 'lit', 'stk', 'fill'], NUMS = ['sunK', 'sunI', 'hI', 'den', 'litK', 'cFog', 'stkK', 'stars', 'exp', 'fI', 'halo', 'beam'];
const PC = {}; for (const k in PAL) { const p = PC[k] = {}; for (const c of COLS) p[c] = C(PAL[k][c]); for (const n of NUMS) p[n] = PAL[k][n]; p.sunDir = V(...PAL[k].sunDir).normalize(); }

const FS = `varying vec2 u; void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export class Engine {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false; r.setOpaqueSort((a, b) => a.renderOrder - b.renderOrder || a.z - b.z || a.id - b.id); // nearest first: what is hidden is never lit
    const gl = r.getContext(); this.fmt = gl.getExtension('EXT_color_buffer_float') ? { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat } : { type: THREE.HalfFloatType }; /* light without alpha: half the memory to fill, every pass */ const dbg = gl.getExtension('WEBGL_debug_renderer_info'); this.gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : ''; this.weak = /intel|uhd|iris|swiftshader|mali|adreno/i.test(this.gpu);
    const s = this.scene = new THREE.Scene(), cam = this.cam = new THREE.PerspectiveCamera(50, 16 / 9, .15, 4500); s.add(cam);
    this.cur = {}; for (const c of COLS) this.cur[c] = C(0); this.cur.sunDir = V(0, 1, 0); this.sky = A.sky(PAL.dawn); this.sea = A.cloudSea(); this.fogRef = { value: .5 };
    this.clock = A.giantClock({ fogRef: this.fogRef }); this.clock.scale.setScalar(2.1); this.clockOff = V(40, 74, -640); { const q = this.halo = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: C(0xffffff) }, k: { value: 0 }, bm: { value: 0 }, uTime: U.uTime }, vertexShader: 'varying vec2 u; void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; uniform vec3 c; uniform float k,bm,uTime; void main(){ float r=length(u), f=pow(max(0.,1.-r),2.4)+.9*exp(-r*r*120.); float a=atan(u.y,u.x); f+=pow(max(0.,1.-r),2.)*.35*pow(.5+.5*sin(a*9.+uTime*.12)*sin(a*5.-uTime*.07),2.); float b=exp(-abs(u.x)*(16.+u.y*9.))*smoothstep(-.12,.05,u.y)*(1.-smoothstep(.55,1.,u.y)); gl_FragColor=vec4(c*(f*k+b*bm),1.); }' })); q.position.z = 20; q.frustumCulled = false; this.clock.add(q); } s.add(this.sky, this.sea, this.clock); this.clock.traverse((o) => { o.renderOrder ||= 40; });
    this.sun = new THREE.DirectionalLight(); this.sun.castShadow = true; Object.assign(this.sun.shadow, { bias: -.0006, normalBias: .06, radius: 2.5 }); this.hemi = new THREE.HemisphereLight(); this.fill = new THREE.DirectionalLight(); s.add(this.sun, this.sun.target, this.hemi, this.fill, this.fill.target);
    const sc = this.sun.shadow.camera; Object.assign(sc, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 190 });
    this.sun.shadow.mapSize.setScalar(this.weak ? 1536 : 2048);
    this.fx = { flash: 0, flashC: C(0xffffff), rew: 0, hurt: 0, low: 0, sat: 1, fade: 0, dark: 0, ca: 0, bars: 0 }; this.wv = null; this.wvC = V(0, 0, 0); this._w = V(0, 0, 0);
    this.scale = this.weak ? .82 : 1; this.maxScale = 1; this.msaa = 4; this.detail = 0; this.auto = true; this.ft = []; this.cool = 0; this.setPal('dawn'); this.pass(); r.shadowMap.autoUpdate = false; this.n = 0; this.half = 0; this.phone = matchMedia('(pointer:coarse)').matches; if (this.phone) this.setDetail(1); this.resize();
  }
  setPal(a, b = a, t = 0) {
    const p = PC[a], q = PC[b], c = this.cur; for (const k of COLS) c[k].copy(p[k]).lerp(q[k], t); for (const n of NUMS) c[n] = lerp(p[n], q[n], t); c.sunDir.copy(p.sunDir).lerp(q.sunDir, t).normalize();
    U.uSun.value.copy(c.sunDir); U.uFog.value.copy(c.fog); U.uFogSun.value.copy(c.fogSun); U.uDen.value = c.den; U.uRim.value.copy(c.rim); U.uHi.value.copy(c.hi); U.uLo.value.copy(c.lo);
    const u = this.sky.material.uniforms; u.a.value.copy(c.top); u.b.value.copy(c.mid); u.c.value.copy(c.hor); u.sc.value.copy(c.sun).multiplyScalar(c.sunK); u.cc.value.copy(c.stk); u.ck.value = c.stkK; u.st.value = c.stars;
    this.sun.color.copy(c.sunCol); this.sun.intensity = c.sunI; this.hemi.color.copy(c.hs); this.hemi.groundColor.copy(c.hg); this.hemi.intensity = c.hI; this.fill.color.copy(c.fill); this.fill.intensity = c.fI;
    this.clock.userData.body.color.copy(c.clock); this.clock.userData.lit.color.copy(c.lit).multiplyScalar(c.litK); this.fogRef.value = c.cFog; const hu = this.halo.material.uniforms; hu.c.value.copy(c.lit); hu.k.value = c.halo; hu.bm.value = c.beam;
  }
  wave(x, y, z, color = 0xcff2ff, d = .62) { // keep the last picture; everything outside the ring still belongs to it
    if (!this.old || this.old.width !== this.w || this.old.height !== this.h) { this.old?.dispose(); this.old = new THREE.WebGLRenderTarget(this.w, this.h, { ...this.fmt, depthBuffer: false }); } this.mCopy.uniforms.t.value = this.rt.texture; this.blit(this.mCopy, this.old); this.wv = { t: 0, d, last: null }; this.wvC.set(x, y, z); this.mOut.uniforms.wc.value.set(color).multiplyScalar(1.6);
  }
  setClock(h, m) { this.clock.userData.h.rotation.z = -(h / 12) * 6.2832; this.clock.userData.mm.rotation.z = -(m / 60) * 6.2832; }
  pass() {
    this.tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.ts = new THREE.Scene(); this.ts.add(this.tri); this.tri.frustumCulled = false; this.oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const sm = (u, f, o = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: FS, fragmentShader: `varying vec2 u; ${f}`, depthTest: false, depthWrite: false, ...o });
    this.mDown = sm({ t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } }, `uniform sampler2D t; uniform vec2 px; uniform float first; vec3 s(vec2 o){vec3 c=min(texture2D(t,u+o*px).rgb,vec3(24.)); return first>.5?c/(1.+max(c.r,max(c.g,c.b))*.12):c;} void main(){ vec3 c=s(vec2(0.))*.25; c+=(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125; c+=(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.0625; if(first>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(1.02,1.5,l); } gl_FragColor=vec4(c,1.); }`);
    this.mUp = sm({ t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }, `uniform sampler2D t; uniform vec2 px; uniform float k; void main(){ vec3 c=texture2D(t,u).rgb*.25; c+=(texture2D(t,u+px*vec2(-1.,0.)).rgb+texture2D(t,u+px*vec2(1.,0.)).rgb+texture2D(t,u+px*vec2(0.,-1.)).rgb+texture2D(t,u+px*vec2(0.,1.)).rgb)*.125; c+=(texture2D(t,u+px*vec2(-1.,-1.)).rgb+texture2D(t,u+px*vec2(1.,-1.)).rgb+texture2D(t,u+px*vec2(-1.,1.)).rgb+texture2D(t,u+px*vec2(1.,1.)).rgb)*.0625; gl_FragColor=vec4(c*k,1.); }`, { blending: THREE.AdditiveBlending, transparent: true });
    this.mCopy = sm({ t: { value: null } }, 'uniform sampler2D t; void main(){ gl_FragColor=texture2D(t,u); }');
    this.mOut = sm({ old: { value: null }, wr: { value: 9 }, wo: { value: new THREE.Vector2(.5, .5) }, wc: { value: C(0xffffff) }, t: { value: null }, b: { value: null }, ex: { value: 1 }, flash: { value: new THREE.Vector4() }, rew: { value: 0 }, hurt: { value: 0 }, low: { value: 0 }, sat: { value: 1 }, fade: { value: 0 }, dark: { value: 0 }, ca: { value: 0 }, time: { value: 0 }, asp: { value: 1.7 } }, `uniform sampler2D t,b,old; uniform float wr; uniform vec2 wo; uniform vec3 wc; uniform vec4 flash; uniform float ex,rew,hurt,low,sat,fade,dark,ca,time,asp;
      vec3 rrt(vec3 v){ vec3 a=v*(v+.0245786)-.000090537,c=v*(.983729*v+.4329510)+.238081; return a/c; }
      vec3 aces(vec3 c){ const mat3 I=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777); const mat3 O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); return clamp(O*rrt(I*(c*ex/.6)),0.,1.); }
      void main(){ vec2 q=u-.5, w=u; float r=length(q*vec2(asp,1.)); 
        if(rew>.001){ float a=rew*.05*sin(r*26.-time*22.)*smoothstep(0.,.3,r); w=.5+q*(1.-a*.35-rew*.04*r); }
        float wd=0.; vec2 wq=(u-wo)*vec2(asp,1.); if(wr<4.){ wd=length(wq)-wr; w+=normalize(wq+1e-5)/vec2(asp,1.)*.05*exp(-wd*wd*180.)*sign(wd); }
        float k=(ca+rew*.012)*(.3+r); vec3 c; if(k>.0004){ c=vec3(texture2D(t,w+q*k).r,texture2D(t,w).g,texture2D(t,w-q*k).b); } else c=texture2D(t,w).rgb;
        if(wr<4.){ float an=atan(wq.x,wq.y)/6.2832*60., tk=step(abs(fract(an)-.5),mod(floor(an),5.)<.5?.22:.09)*step(abs(wd+.035),mod(floor(an),5.)<.5?.03:.014); if(wd>0.){ vec3 q0=texture2D(old,w).rgb; c=mix(vec3(dot(q0,vec3(.3,.59,.11))),q0,.55)*.82; } c+=wc*(exp(-abs(wd)*110.)*2.2+exp(-abs(wd)*13.)*.2+tk*1.8); }
        c=min(c,vec3(40.));
        c+=texture2D(b,w).rgb*.34; c*=1.-dark*smoothstep(.05,.62,r)*.97; c=aces(c); c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
        float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.2*sat); c=mix(c,c*c*(3.-2.*c),.42); c=mix(c,vec3(l)*vec3(1.08,.98,.78)+.03,rew*.6);
        c*=1.-dot(q,q)*.36; float e=smoothstep(.36,.86,r); c=mix(c,vec3(.55,.03,.05),e*clamp(hurt*.85+low*(.42+.2*sin(time*5.2)),0.,.85));
        c=mix(c,flash.rgb,flash.a); if(fade>.001){ float R=(asp*.5+.16)*pow(1.-fade,1.25)-.04, d=r-R, an=atan(q.x*asp,q.y)/6.28318*60., m5=mod(floor(an+.5),5.); c*=smoothstep(.012,-.05,d)*(1.-fade*.35); c+=vec3(1.,.8,.48)*(exp(-abs(d-.012)*240.)*.9+step(abs(fract(an+.5)-.5)*R*.105,m5<.5?.0022:.0011)*step(.024,d)*step(d,m5<.5?.052:.038)*.55)*smoothstep(0.,.12,fade)*smoothstep(1.,.86,fade); } c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+time)*43758.5453)-.5)*.012; gl_FragColor=vec4(c,1.); }`);
  }
  resize(force) {
    const W = innerWidth, H = innerHeight, d = Math.min(devicePixelRatio || 1, 1.5), cap = Math.min(1, 1080 / (H * d)); this.r.setPixelRatio(1); const w = Math.max(320, Math.round(W * d * cap * this.scale)), h = Math.max(180, Math.round(H * d * cap * this.scale)); if (!force && this.w === w && this.h === h) return; this.w = w; this.h = h;
    this.r.setSize(Math.round(W * d * cap), Math.round(H * d * cap), false); this.r.domElement.style.cssText = 'width:100%;height:100%;display:block'; this.cam.aspect = W / H; this.cam.updateProjectionMatrix();
    this.rt?.dispose(); this.bl?.forEach((x) => x.dispose()); this.rt = new THREE.WebGLRenderTarget(w, h, { ...this.fmt, samples: this.msaa }); this.bl = []; let a = w, b = h; for (let i = 0; i < 5; i++) { a = Math.max(4, a >> 1); b = Math.max(4, b >> 1); this.bl.push(new THREE.WebGLRenderTarget(a, b, { ...this.fmt, depthBuffer: false })); }
  }
  blit(m, to, clear = true) { this.tri.material = m; const r = this.r; r.setRenderTarget(to); r.autoClear = clear; r.render(this.ts, this.oc); r.autoClear = true; }
  setDetail(d) { // 0 all, 1 plainer clouds, shadows every other frame, 2 thinner grass, small shadow map
    this.detail = d; const [a, b] = this.sea.children, L = this.sea.userData.lod, q = d ? 1 : 0; a.geometry = L[0][q]; b.geometry = L[1][q]; if (d) this.msaa = Math.min(this.msaa, 2); A.LOD.grass = d > 1 ? .5 : 1; const m = d > 1 ? 1024 : this.weak || d ? 1536 : 2048, s = this.sun.shadow; if (s.mapSize.x !== m) { s.mapSize.setScalar(m); s.map?.dispose(); s.map = null; this.n = 0; }
  }
  warm() { // draw everything once, hidden things too, while the screen is dark: a shader that is first needed in a fight stops the picture
    const hid = [], cul = []; this.scene.traverse((o) => { if (!o.visible) { hid.push(o); o.visible = true; } if (o.frustumCulled) { cul.push(o); o.frustumCulled = false; } }); this.r.shadowMap.needsUpdate = true; this.r.setRenderTarget(this.rt); this.r.render(this.scene, this.cam); this.r.setRenderTarget(null); for (const o of hid) o.visible = false; for (const o of cul) o.frustumCulled = true; this.n = 0;
  }
  pace(raw) { // screens of 120 Hz and more would only heat the phone: draw about 60 a second, or a steady 30 if nothing else helps
    (this.rw ??= []).push(raw); if (this.rw.length >= 40) { const m = this.rw.sort((a, b) => a - b)[20]; this.rw.length = 0; this.hz = Math.min(this.hz ?? 1, m); } const n = Math.max(1, Math.round(.0167 / Math.max(.003, this.hz ?? .0167) - .1)) * (this.half ? 2 : 1); return (this.pn = (this.pn ?? 0) + 1) % n === 0;
  }
  tune(dt) { // keep it smooth: lower or raise the inner resolution from measured frame times
    if (!this.auto || dt > .2) return; this.ft.push(dt); if (this.ft.length < 50) return; const m = [...this.ft].sort((x, y) => x - y)[30]; this.ft.length = 0; this.fps = 1 / m; if (this.cool-- > 0) return;
    if (this.half) { if (--this.half <= 0) this.cool = 0; return; } // after a minute at 30 try again: the machine may have cooled down
    const mid = this.phone ? .74 : .68, lo = this.phone ? .62 : .56; // one step at a time, the least visible first
    if (m > .0192) { this.maxScale = Math.min(this.maxScale, this.scale); this.cool = 1; if (this.scale > mid) this.scale = Math.max(mid, this.scale - (m > .026 ? .14 : .07)); else if (this.detail < 1) this.setDetail(1); else if (this.scale > lo) this.scale = Math.max(lo, this.scale - .07); else if (this.detail < 2) this.setDetail(2); else { if (m > .023) this.half = 40; return; } if (this.scale < .72) this.msaa = 2; this.resize(true); }
    else if (m < .0172 && this.scale < this.maxScale - .08) { this.scale += .05; this.cool = 6; this.resize(true); }
  }
  focus(p) { // shadow frustum follows the player, snapped to texels
    const d = this._d ??= V(0, 1, 0); d.copy(this.cur.sunDir); d.y = Math.max(d.y, .42); d.normalize(); const k = 50 / this.sun.shadow.mapSize.x * 4; const x = Math.round(p.x / k) * k, y = Math.round(p.y / k) * k, z = Math.round(p.z / k) * k; this.sun.target.position.set(x, y, z); this.sun.position.set(x, y, z).addScaledVector(d, 90);
  }
  render(t) {
    const r = this.r, f = this.fx, o = this.mOut.uniforms, c = this.cam; U.uTime.value = t; U.uCam.value.copy(c.position); this.clock.position.set(c.position.x + this.clockOff.x, U.uSeaY.value + 34 + this.clockOff.y, c.position.z + this.clockOff.z);
    this.fill.target.position.copy(c.position); this.fill.position.set(0, .5, 1).applyQuaternion(c.quaternion).add(c.position); this.sea.userData.cull(c); r.info.reset();
    r.shadowMap.needsUpdate = !this.detail || this.n++ % 2 === 0; r.setRenderTarget(this.rt); r.render(this.scene, c); let src = this.rt; this.bl.forEach((b, i) => { this.mDown.uniforms.t.value = src.texture; this.mDown.uniforms.px.value.set(1 / src.width, 1 / src.height); this.mDown.uniforms.first.value = i ? 0 : 1; this.blit(this.mDown, b); src = b; });
    for (let i = this.bl.length - 1; i > 0; i--) { this.mUp.uniforms.t.value = this.bl[i].texture; this.mUp.uniforms.px.value.set(1 / this.bl[i].width, 1 / this.bl[i].height); this.mUp.uniforms.k.value = .85; this.blit(this.mUp, this.bl[i - 1], false); }
    if (this.wv) { const q = this.wv; q.t += q.last === null ? 0 : clamp(t - q.last, 0, .05); q.last = t; const p = q.t / q.d; if (p >= 1) { this.wv = null; o.wr.value = 9; } else { const v = this._w.copy(this.wvC).project(c); o.wo.value.set(clamp(v.x * .5 + .5, .1, .9), clamp(v.y * .5 + .5, .1, .9)); o.wr.value = p ** 1.7 * (c.aspect + .35) + .02; o.old.value = this.old.texture; } }
    o.t.value = this.rt.texture; o.b.value = this.bl[0].texture; o.ex.value = this.cur.exp; o.flash.value.set(f.flashC.r, f.flashC.g, f.flashC.b, clamp(f.flash)); for (const k of ['rew', 'hurt', 'low', 'sat', 'fade', 'dark', 'ca']) o[k].value = f[k]; o.time.value = t % 1000; o.asp.value = c.aspect; this.blit(this.mOut, null);
  }
}
