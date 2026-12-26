// Particles, telegraphs, orbs, floor rings, trails.
import * as A from './art.js';
const { THREE, V, C, lerp, clamp } = A; const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = V(1, 1, 1), P = V(0, 0, 0), K = C(0);
export class FX {
  constructor(scene) {
    this.scene = scene; const n = this.N = 520; this.ps = Array.from({ length: n }, () => ({ l: 0 })); this.i = 0;
    const m = new THREE.MeshBasicMaterial({ color: 0xffffff }); this.im = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), m, n); this.im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); this.im.frustumCulled = false; scene.add(this.im); M4.makeScale(0, 0, 0); for (let i = 0; i < n; i++) this.im.setMatrixAt(i, M4);
    this.hz = []; this.rings = []; this.ghosts = []; this.orbs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial(), 90); this.orbs.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(270), 3); this.orbs.frustumCulled = false; this.orbs.count = 0; scene.add(this.orbs);
    this.amb = Array.from({ length: 110 }, () => ({ x: (Math.random() - .5) * 44, y: Math.random() * 16, z: (Math.random() - .5) * 44, p: Math.random() * 9, s: .02 + Math.random() ** 2 * .06 })); this.am = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), this.ambM = new THREE.MeshBasicMaterial(), 110); this.am.frustumCulled = false; scene.add(this.am);
  }
  spawn(o) { const p = this.ps[this.i = (this.i + 1) % this.N]; Object.assign(p, { vx: 0, vy: 0, vz: 0, g: 0, l: .6, s: .06, dr: .97, sp: 6, a: 1 }, o); p.L = p.l; p.r = Math.random() * 6; const c = K.set(p.c ?? 0xffffff).multiplyScalar(p.k ?? 2.5); this.im.setColorAt(this.i, c); this.im.instanceColor.needsUpdate = true; }
  burst(x, y, z, n, c, { v = 5, s = .07, l = .6, g = -9, up = 1.5, k = 2.6, a = 1 } = {}) { for (let i = 0; i < n; i++) { const t = Math.random() * 6.283, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u), w = v * (.35 + Math.random() * .8); this.spawn({ x, y, z, vx: Math.cos(t) * q * w, vy: u * w + up, vz: Math.sin(t) * q * w, g, l: l * (.6 + Math.random() * .7), s: s * (.5 + Math.random()), c, k, a }); } }
  gears(x, y, z, n) { this.burst(x, y, z, n, 0xe8a040, { v: 7, s: .13, l: 1.1, g: -16, up: 4, k: .9 }); }
  column(x, y, z, c, n = 14, r = .6, h = 2.4) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = r * Math.sqrt(Math.random()); this.spawn({ x: x + Math.cos(a) * q, y: y + Math.random() * .4, z: z + Math.sin(a) * q, vy: h * (.6 + Math.random()), l: .9, s: .06, c, k: 2.4 }); } }
  ring(x, y, z, c, { r = 3, d = .45, w = .12, k = 2.4, flat = true, yaw = 0 } = {}) { let o = this.rings.find((q) => !q.on); if (!o) { o = { m: new THREE.Mesh(new THREE.PlaneGeometry(2, 2), decalMat(1)) }; o.m.renderOrder = 3; this.scene.add(o.m); this.rings.push(o); } Object.assign(o, { on: true, t: 0, d, r }); o.m.visible = true; o.m.position.set(x, y, z); o.m.rotation.set(flat ? -Math.PI / 2 : 0, flat ? 0 : yaw, 0); o.m.scale.setScalar(r); o.m.material.uniforms.c.value.set(c).multiplyScalar(k); o.m.material.uniforms.w.value = w; }
  // hazards are plain data in the game; this only mirrors them
  hazards(list, t) {
    while (this.hz.length < list.length) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), decalMat(0, true)); m.rotation.order = 'YXZ'; m.renderOrder = 2; m.frustumCulled = false; this.scene.add(m); this.hz.push(m); }
    this.hz.forEach((m, i) => { const h = list[i]; m.visible = !!h; if (!h) return; const u = m.material.uniforms, go = h.t >= h.delay, p = clamp(h.t / h.delay), life = clamp((h.t - h.delay) / h.life); m.position.set(h.x, h.y + .07 + i * .002, h.z); m.rotation.set(-Math.PI / 2, h.yaw ?? 0, 0); u.k.value = { disc: 0, wave: 1, sector: 2, line: 3 }[h.k]; u.hlf.value = h.half ?? 1; u.c.value.set(h.c ?? 0xff5a3a).multiplyScalar(go ? 3 : 1.25);
      if (h.k === 'line') { m.scale.set(h.w, h.r, 1); m.position.x += Math.sin(h.yaw) * h.r; m.position.z += Math.cos(h.yaw) * h.r; m.rotation.y = h.yaw + Math.PI; } else { m.scale.setScalar(h.r); if (h.k === 'sector') m.rotation.y = h.yaw; } u.p.value = go ? 1 : p; u.go.value = go ? 1 - life : 0; u.w.value = h.k === 'wave' ? (h.w ?? 1) / h.r : .05; if (h.k === 'wave') { u.p.value = go ? life : 0; u.go.value = go ? 1 : 0; m.visible = true; } });
  }
  shots(list) { const o = this.orbs; o.count = Math.min(90, list.length); list.slice(0, 90).forEach((s, i) => { M4.compose(P.set(s.x, s.y, s.z), Q.setFromEuler(E.set(s.t * 5, s.t * 7, 0)), S.setScalar(s.s ?? .28)); o.setMatrixAt(i, M4); o.setColorAt(i, K.set(s.c ?? 0xff7a4a).multiplyScalar(2.6)); }); o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
  update(dt, cam, t, wind = 0, ambC = null) {
    for (let i = 0; i < this.N; i++) { const p = this.ps[i]; if (p.l <= 0) continue; p.l -= dt; if (p.l <= 0) { M4.makeScale(0, 0, 0); this.im.setMatrixAt(i, M4); continue; } p.vy += p.g * dt; const d = p.dr ** (dt * 60); p.vx *= d; p.vz *= d; p.vy *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.sp * dt; const q = p.s * Math.min(1, p.l / p.L * 2); M4.compose(P.set(p.x, p.y, p.z), Q.setFromEuler(E.set(p.r, p.r * 1.3, 0)), S.set(q, q * 1.4 * p.a, q)); this.im.setMatrixAt(i, M4); } this.im.instanceMatrix.needsUpdate = true;
    for (const o of this.rings) if (o.on) { o.t += dt; const p = o.t / o.d; if (p >= 1) { o.on = false; o.m.visible = false; } else { o.m.material.uniforms.p.value = 1 - (1 - p) ** 2; o.m.material.uniforms.go.value = 1 - p; } }
    if (ambC) this.ambM.color.copy(ambC); const c = cam.position; this.amb.forEach((a, i) => { a.x += dt * (.25 + wind * 9); a.y += dt * (.12 + Math.sin(t + a.p) * .1); const wx = ((a.x - c.x + 22) % 44 + 44) % 44 - 22 + c.x, wy = ((a.y - c.y + 6) % 16 + 16) % 16 - 6 + c.y, wz = ((a.z - c.z + 22) % 44 + 44) % 44 - 22 + c.z; M4.compose(P.set(wx, wy, wz), Q.setFromEuler(E.set(t + a.p, t * .7 + a.p, 0)), S.set(a.s * (1 + wind * 4), a.s * 1.5, a.s)); this.am.setMatrixAt(i, M4); }); this.am.instanceMatrix.needsUpdate = true;
  }
  clear() { for (const p of this.ps) p.l = Math.min(p.l, .01); for (const r of this.rings) { r.on = false; r.m.visible = false; } }
}
// danger: dark crimson fill with a bright rim, so it reads on pale and dark floors alike
export function decalMat(kind, danger = false) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: danger ? THREE.NormalBlending : THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { k: { value: kind }, c: { value: C(0xffffff) }, p: { value: 0 }, go: { value: 1 }, w: { value: .1 }, hlf: { value: 1 } },
    vertexShader: 'varying vec2 u; void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u; uniform vec3 c; uniform float k,p,go,w,hlf; void main(){ float r=length(u),a=0.,e=0.;
      if(k<.5){ if(r>1.) discard; e=smoothstep(.93,.97,r); a=.13+.5*step(r,p)*(.25+.75*go)+e*.9; a=mix(a,(.35+.65*r)*1.4*go,step(.001,go)); }
      else if(k<1.5){ if(p<=0.) discard; float d=abs(r-p); a=smoothstep(w,0.,d)*go*1.5; e=clamp(a*1.4-.5,0.,1.); a+=smoothstep(w*3.,0.,p-r)*step(r,p)*.25*go; if(r>1.) discard; }
      else if(k<2.5){ float an=abs(atan(u.x,-u.y)); if(r>1.||an>hlf) discard; e=max(smoothstep(.95,.985,r),smoothstep(.045/max(r,.1),.02/max(r,.1),hlf-an)); a=.13+.45*step(r,p)+e*.9; a=mix(a,(.4+.6*r)*1.5*go,step(.001,go)); }
      else { vec2 q=abs(u); e=max(smoothstep(.9,.97,q.x),smoothstep(.985,.995,q.y)); a=.13+.45*step((u.y+1.)*.5,p)+e*.8; a=mix(a,1.5*go*(1.-q.x*.6),step(.001,go)); }
      ${danger ? 'if(k<.5||k>1.5) e=max(e,step(.001,go)*go*.7); gl_FragColor=vec4(mix(vec3(.62,.0,.09),c,e),clamp(a*1.25+.08,0.,.92));' : 'gl_FragColor=vec4(c,clamp(a,0.,1.));'} }` });
}
