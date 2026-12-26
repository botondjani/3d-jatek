import * as A from './art.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
const { THREE, V, C, U } = A;

export const PAL = {
  dawn: { top: 0x35508f, mid: 0xd98aa6, hor: 0xffcf9f, sun: 0xffd9a0, fog: 0xf0a8a4, fogSun: 0xffdcb0, cloudHi: 0xffe3d2, cloudLo: 0xb0749a, sunCol: 0xffc48e, sunI: 3.2, hemi: [0xc4c4ff, 0xc07a94, 1.9], rim: 0xffd0a0, den: .0028, sunK: 1.05, fill: 0xffd8e4, fillI: 1.3, sunDir: [-.42, .2, -.88], clock: 0xa8748a, streakCol: 0xffd0c0, exp: 1.0 },
  noon: { top: 0x1668b8, mid: 0x5fb8e4, hor: 0xffeabc, sun: 0xfff2cc, fog: 0xcfe6e4, fogSun: 0xfff3d2, cloudHi: 0xffffff, cloudLo: 0x86b4d2, sunCol: 0xfff0cc, sunI: 4.2, hemi: [0xbfe4ff, 0xa89a62, 1.5], rim: 0xfff0c0, den: .0019, sunK: 1, fill: 0xe8f4ff, fillI: .9, sunDir: [.5, .72, -.35], clock: 0xb07a3c, clockLit: 0xfff0c0, streakCol: 0xffffff, exp: .84, clockFog: .4 },
  amber: { top: 0x4e4486, mid: 0xec7f4c, hor: 0xffcf6a, sun: 0xffd48a, fog: 0xf29a5a, fogSun: 0xffdc8c, cloudHi: 0xffd49a, cloudLo: 0xa84e56, sunCol: 0xffb060, sunI: 3.9, hemi: [0xb0a0f0, 0xb05a48, 1.6], rim: 0xffc070, den: .0026, sunK: 1, fill: 0xffd8c0, fillI: 1.5, clockFog: .42, sunDir: [.38, .17, -.9], clock: 0xa05a44, streakCol: 0xffc88a, exp: .95 },
  storm: { top: 0x140f2e, mid: 0x4a2f7c, hor: 0xc07ab8, sun: 0xe0a8e0, fog: 0x7a4f9c, fogSun: 0xd79ad0, cloudHi: 0xb08ad6, cloudLo: 0x33235e, sunCol: 0xd8a8f0, sunI: 2.8, hemi: [0x8a74e0, 0x3a2050, 1.25], rim: 0xe0b0ff, den: .006, sunDir: [-.3, .26, -.9], clock: 0x5a3f80, clockLit: 0xe0b8ff, streakCol: 0x2a1c50, streak: .9, sunK: .35, exp: 1.12, fill: 0xc8b8ff, fillI: 1.5 },
  dusk: { top: 0x0d1d48, mid: 0x2e6098, hor: 0xf4ab90, sun: 0xffc8a8, fog: 0x7f8fb8, fogSun: 0xffc0a0, cloudHi: 0xa8c4e6, cloudLo: 0x2c4a80, sunCol: 0xffbf98, sunI: 2.8, hemi: [0x8ab4f0, 0x3a3a6a, 1.2], rim: 0xffd0b0, den: .0045, sunDir: [.25, .09, -.96], clock: 0x4e5f94, clockLit: 0xffe0b8, streakCol: 0xff9c8c, stars: .35, sunK: .6, exp: 1.0, fill: 0xd0e0ff, fillI: 1.5 },
  night: { top: 0x04071a, mid: 0x101a48, hor: 0x2e3480, sun: 0xb8c8ff, fog: 0x2c3478, fogSun: 0x7a84d0, cloudHi: 0x7a88d8, cloudLo: 0x141b4c, sunCol: 0xb4c4ff, sunI: 2.6, hemi: [0x5868d0, 0x2a2050, 1.1], rim: 0xc0ccff, den: .0035, sunDir: [-.55, .55, -.6], clock: 0x8a7050, clockLit: 0xffc85a, clockLitK: 3.2, streakCol: 0x2a3a8a, streak: .35, stars: 1, sunK: .4, exp: 1.05, fill: 0xb8c8ff, fillI: 1.7 },
};

export function setup(palName, W, H) {
  const p = PAL[palName], s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, W / H, .1, 5000);
  U.uSun.value.set(...p.sunDir).normalize(); U.uFog.value.set(p.fog); U.uFogSun.value.set(p.fogSun); U.uDen.value = p.den; U.uRim.value.set(p.rim); U.uSeaY.value = -34; U.uTime.value = 7.3; U.uWind.value = 1;
  s.add(A.sky(p), A.cloudSea(p, -34));
  const sun = new THREE.DirectionalLight(p.sunCol, p.sunI); s.add(sun, sun.target, new THREE.HemisphereLight(...p.hemi));
  const focus = (x, y, z, r = 26) => { sun.target.position.set(x, y, z); const d = V(...p.sunDir).normalize(); d.y = Math.max(d.y, .3); sun.position.set(x, y, z).addScaledVector(d.normalize(), 90); Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 220 }); sun.shadow.camera.updateProjectionMatrix(); };
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .05; sun.shadow.radius = 3; focus(0, 0, 0);
  const fill = new THREE.DirectionalLight(p.fill ?? 0xffffff, p.fillI ?? .9); fill.position.set(...(p.fillPos ?? [3, 5, 10])); s.add(fill);
  return { s, cam, p, sun, focus, fill };
}
export function renderer(W, H, dpr) { const r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); r.setPixelRatio(dpr); r.setSize(W, H); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; return r; }
export function draw(r, { s, cam, p }, W, H, { bloom = .3 } = {}) {
  r.toneMappingExposure = p.exp; const rt = new THREE.WebGLRenderTarget(W * r.getPixelRatio(), H * r.getPixelRatio(), { type: THREE.HalfFloatType, samples: 4 }), c = new EffectComposer(r, rt); c.setPixelRatio(1); c.setSize(W * r.getPixelRatio(), H * r.getPixelRatio());
  c.addPass(new RenderPass(s, cam)); c.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), bloom, .55, 1.15)); c.addPass(new OutputPass());
  c.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: `varying vec2 u; void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`, fragmentShader: `varying vec2 u; uniform sampler2D tDiffuse; void main(){ vec3 c=texture2D(tDiffuse,u).rgb; float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.2); c=mix(c,c*c*(3.-2.*c),.42); vec2 q=u-.5; c*=1.-dot(q,q)*.55; c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.014; gl_FragColor=vec4(c,1.);}` })); c.render();
}
const add = (s, o, x = 0, y = 0, z = 0, ry = 0, k = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(k); s.add(o); return o; };
const shake = (s, isl, list) => { for (const [g, x, z, ry, m, k = 1] of list) { const o = A.mesh(g, m); add(s, o, isl.position.x + x, isl.position.y + isl.userData.H(x, z) - .05, isl.position.z + z, ry, k); } };
const far = (s, p, defs, opt) => { for (const [x, y, z, R, seed, t] of defs) { const i = A.island({ R, depth: R * 1.25, seed, hill: R * .09, segs: 48, rings: 12, ...opt }); add(s, i, x, y, z); if (t) { const r = A.rng(seed), L = []; for (let q = 0; q < t; q++) { const a = r() * 6.28, d = R * .7 * Math.sqrt(r()), tx = Math.cos(a) * d, tz = Math.sin(a) * d; L.push(A.at(A.tree(seed * 9 + q, opt.leaf, { h: 3.5 + r() * 3.5 }), tx, i.userData.H(tx, tz), tz)); } const m = A.mesh(A.merge(L), A.mat({ rim: .5 })); i.add(m); } } };

export const SC = {};
SC.dawn = (W, H) => {
  const S = setup('dawn', W, H), { s, cam, p } = S; const rock = [0x9a7490, 0x5e4672, 0xc99aa0], gr = [0x58ac98, 0x92d4a8], leaf = [0xffd0d6, 0xe8809e], st = [0xecccc0, 0xb08a9e];
  const path = (x, z) => Math.abs(x - 1.6 * Math.sin(z * .22) + .2); const I = A.island({ R: 17, depth: 24, seed: 21, grass: gr, rock, path, pathCol: 0xe6c0a4, hill: 1.7, flat: .5 }); s.add(I); const h = I.userData.H;
  s.add(A.grassField(I, 5200, [0x4ea392, 0x9edca4], { h: .22, avoid: (x, z) => path(x, z) < 1.0, flowers: [0xfff0e0, 0xffb0c0, 0xffe08a], fl: .1 }));
  const M = A.mat({ rim: .6 }); shake(s, I, [[A.tree(3, leaf, { h: 6.8 }), -7.6, -1.5, 0, M], [A.tree(8, leaf, { h: 5 }), 8.4, -4.5, 1, M], [A.tree(14, leaf, { h: 4 }), -9.5, 4, 2, M], [A.arch(4, st, { r: 2.3, h: 3.3 }), -.7, -10.4, .1, M], [A.arch(9, st, { r: 1.3, h: 1.6, missing: .8 }), 5.6, -8.6, -.7, M]]);
  for (let i = 0; i < 15; i++) { const r = A.rng(i + 40), a = r() * 6.28, d = 6 + r() * 9; const x = Math.cos(a) * d, z = Math.sin(a) * d; if (path(x, z) < 1.4) continue; shake(s, I, [[A.rockGeo(i, .3 + r() * .65, st), x, z, 0, M]]); }
  const stel = A.stele(st, 2); add(s, stel, 3.4, h(3.4, 1.6) - .05, 1.6, -.42);
  const T = A.traveler({ pose: 'gaze', cape: { wind: [.42, .5], wave: .06 } }); add(s, T, .35, h(.35, 3.2), 3.2, Math.PI + .18);
  far(s, p, [[-30, 9, -46, 9, 5, 5], [16, 15, -78, 11, 6, 6], [-14, 27, -120, 13, 7, 5], [64, 4, -96, 14, 8, 6], [-86, 20, -130, 16, 9, 5]], { grass: gr, rock, leaf });
  const f1 = A.revFall(46, 3.4, 0xffe8e8, 1.1); add(s, f1, -26, -15, -38.6); const f2 = A.revFall(48, 4, 0xffe8e8, 1.1); add(s, f2, 60, -20, -82);
  const cl = A.giantClock(p); add(s, cl, 60, 105, -640, -.1, 2.15); cl.rotation.z = -.08;
  // frozen bridge: slabs hanging mid-fall
  const R = A.rng(5), sl = []; for (let i = 0; i < 17; i++) { const t = i / 16; sl.push(A.at(A.box(2.5, .42, 1.05, A.mixc(st[0], st[1], R()), .16, i), A.lerp(-.9, -24, t) + (R() - .5) * .8, .2 + 7 * t + Math.sin(t * 9) * .7 * (t > .25 ? 1 : 0) - (R() > .7 ? 1.3 : 0), A.lerp(-14.5, -40, t), (R() - .5) * .8 * t * 2, .7, (R() - .5) * .8 * t * 2)); } s.add(A.mesh(A.merge(sl), M));
  s.add(A.sparkle(150, [34, 11, 34], 0xffe6b8, { c: [0, 5, -4], s: .06, k: 2 }), A.sparkle(60, [20, 5, 14], 0xffb8c8, { c: [-3, 3, 0], s: .09, k: 1.1, seed: 4, geo: 't' }));
  cam.position.set(1.3, h(1, 9) + 2.5, 9.6); cam.lookAt(1.6, 4.3, -10); cam.fov = 50; cam.updateProjectionMatrix(); S.focus(0, 0, -1, 19); return S;
};
SC.gears = (W, H) => {
  const S = setup('noon', W, H), { s, cam, p } = S; const rock = [0xb08a64, 0x7a6258, 0xdcbc88], gr = [0x6fae4a, 0xb8d468], leaf = [0xd6e86a, 0x5a9a50], brass = 0xd09a48, st = [0xecd8b0, 0xb89a78], M = A.mat({ rim: .5 }), B = A.mat({ rim: .7, metalness: .5, roughness: .42 });
  const I = A.island({ R: 11, depth: 18, seed: 31, grass: gr, rock, hill: .9 }); add(s, I, -9, 0, 2); const J = A.island({ R: 10, depth: 18, seed: 36, grass: gr, rock, hill: .8 }); add(s, J, 17, 6.5, -20);
  for (const i of [I, J]) { const g = A.grassField(i, 2600, [0x74b04a, 0xd0e07a], { flowers: [0xffffff, 0xffd24a], fl: .08 }); g.position.copy(i.position); s.add(g); }
  shake(s, I, [[A.tree(5, leaf, { h: 6 }), -5, -3, 0, M], [A.rockGeo(4, .9, st), 3, -6, 0, M]]); shake(s, J, [[A.tree(9, leaf, { h: 6.5 }), 4, -2, 0, M], [A.arch(7, st, { r: 2, h: 3 }), -1.5, -2, .5, M], [A.tree(2, leaf, { h: 4.5 }), -6, -3, 0, M]]);
  const fl = (r, t, x, y, z, c = brass, tilt = 0) => { const g = A.mesh(A.gearGeo(r, t, .55, 6, c), B); g.position.set(x, y, z); g.rotation.x = -Math.PI / 2 + tilt; s.add(g); return g; };
  fl(4.2, 20, 3.6, .3, -1.5); fl(3.1, 15, 8.4, 2.4, -6.5, 0xc07a48); fl(2.6, 13, 5.2, 4.7, -13.4, brass);
  const shafts = []; for (const [x, y, z] of [[3.6, .3, -1.5], [8.4, 2.4, -6.5], [5.2, 4.7, -13.4]]) shafts.push(A.at(A.cyl(.34, .5, 46, 8, 0x8a6248), x, y - 23, z)); s.add(A.mesh(A.merge(shafts), B));
  const v = (r, t, x, y, z, ry, c) => { const g = A.mesh(A.gearGeo(r, t, 1.1, 6, c), B); g.position.set(x, y, z); g.rotation.set(0, ry, .2); s.add(g); }; v(10, 30, -17, 7, -26, .35, 0xb8823e); v(6, 20, -4.2, 14.8, -28, .35, 0xd8ac5c); v(14, 38, 41, 6, -46, -.5, 0xa8743e);
  const g1 = A.traveler({ pose: 'idle', kind: 'scythe', ghost: 0x4fd8ff, cape: { wind: [.1, .15] } }); add(s, g1, 2.6, .62, .5, 2.4);
  const g2 = A.traveler({ pose: 'idle', kind: 'sword', ghost: 0xc58cff, cape: { wind: [.25, .3], wave: .08 } }); add(s, g2, 2.6, 2.32, .5, 2.6);
  const T = A.traveler({ pose: 'leap', kind: 'sword', cape: { wind: [-.55, .75], wave: .11, spread: 1.15 } }); add(s, T, 4.0, 4.7, -.8, 2.2, 1.12);
  // trail of echoes marking the arc
  const pts = []; for (let i = 0; i < 26; i++) { const t = i / 25; pts.push(V(A.lerp(2.6, 3.95, t), 4.05 + Math.sin(t * 1.7) * 1.25, A.lerp(.5, -.7, t))); } const tr = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.045), A.glow(0xffe08a, 2.4), pts.length), m4 = new THREE.Matrix4(); pts.forEach((q, i) => { m4.makeScale(.4 + i / 26, .4 + i / 26, .4 + i / 26).setPosition(q); tr.setMatrixAt(i, m4); }); s.add(tr);
  far(s, p, [[-40, 14, -90, 13, 5, 6], [62, 22, -120, 16, 12, 6], [8, 24, -150, 15, 7, 5]], { grass: gr, rock, leaf }); const f = A.revFall(44, 3.4, 0xffffff, 1.2); add(s, f, 13, -15, -10.8); add(s, A.revFall(56, 5, 0xffffff, 1.2), -36, -13, -77.5);
  const cl = A.giantClock(p, { hour: 0, min: 14 }); add(s, cl, -60, 130, -680, .1, 2); s.add(A.sparkle(90, [30, 14, 30], 0xfff4c8, { c: [2, 5, -5], s: .05, k: 1.6 }));
  cam.position.set(-2.4, 4.0, 8.6); cam.lookAt(4.2, 3.9, -5.0); cam.fov = 48; cam.updateProjectionMatrix(); S.focus(4, 2, -5, 22); return S;
};
SC.arena = (W, H) => {
  const S = setup('amber', W, H), { s, cam, p } = S; const rock = [0xa05a4a, 0x5e344a, 0xd88a58], st = [0xe0a878, 0x9a5e58], M = A.mat({ rim: .7 }); const I = A.island({ R: 19, depth: 24, seed: 44, grass: [0xc8864e, 0xe0a860], rock, hill: .35, flat: .85 }); s.add(I); const h = I.userData.H;
  const tiles = [], R = A.rng(3); for (let q = 0; q < 6; q++) { const r0 = 1.4 + q * 1.9, n = 8 + q * 6; for (let i = 0; i < n; i++) { if (R() < .06 + q * .035) continue; const a = i / n * 6.2832 + q * .3, sh = new THREE.Shape(), g = 6.2832 / n - .16 / r0, r1 = r0 + 1.72; sh.absarc(0, 0, r1, 0, g, false); sh.absarc(0, 0, r0, g, 0, true); const e = new THREE.ExtrudeGeometry(sh, { depth: .28 + R() * .1, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 1, curveSegments: 3 }); tiles.push(A.at(A.paint(e, A.mixc(st[0], st[1], R() * .8)), 0, h(0, 0) - .12, 0, -Math.PI / 2, 0, a)); } } s.add(A.mesh(A.merge(tiles), M));
  const nm = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; nm.push(A.at(new THREE.BoxGeometry(i % 3 ? .16 : .3, .03, i % 3 ? .9 : 1.35), Math.sin(a) * 8, h(0, 0) + .27, Math.cos(a) * 8, 0, a)); } s.add(new THREE.Mesh(A.merge(nm), A.glow(0xffb040, 1.7)));
  for (let i = 0; i < 9; i++) { const a = 2.0 + i * .48, x = Math.sin(a) * 14.4, z = Math.cos(a) * 14.4; const n = 3 + Math.floor(R() * 6), P = [A.at(A.box(1.6, .4, 1.6, st[1], .1, i), 0, .15, 0)]; for (let k = 0; k < n; k++) P.push(A.at(A.cyl(.52, .55, .8, 8, A.mixc(st[0], st[1], R()), .06, i * 9 + k), (R() - .5) * .06, .7 + k * .8, 0, 0, R(), 0)); if (n > 6) P.push(A.at(A.box(1.5, .35, 1.5, st[0], .08, i), 0, .7 + n * .8 - .25, 0)); shake(s, I, [[A.merge(P), x, z, 0, M]]); }
  const Y = h(0, 0) + .2; add(s, A.rustguard({ pose: 1, hx: -.35, hz: .42, sx: 1.25, sz: .35, sr: 1.0 }), 2.1, Y, -1.5, -.75, 1.16); add(s, A.rustguard({ pose: -1, seed: 9, hx: .1 }), -6.8, Y, -7.5, .55, 1); add(s, A.rustguard({ pose: 1, seed: 12 }), 7.5, Y, -8.6, -.4, 1);
  const T = A.traveler({ pose: 'slash', kind: 'sword', cape: { wind: [-.35, .75], wave: .1, torn: .9 } }); add(s, T, -.9, Y, .9, 2.2, 1.08);
  const a1 = A.slashArc(0xffd890, { r: 2.0, w: .62, k: 2.2 }); add(s, a1, -.8, Y + 1.15, .8, 2.3); a1.rotation.z = .3;
  const g1 = A.traveler({ pose: 'slash', kind: 'scythe', ghost: 0x4fd8ff, cape: { wind: [.4, .7], wave: .1 } }); add(s, g1, 5.0, Y, .2, -2.0); const a2 = A.slashArc(0x4fd8ff, { r: 2.3, w: .7, k: 1.8 }); add(s, a2, 5.0, Y + 1.2, .2, -1.8); a2.rotation.z = -.2;
  const g2 = A.traveler({ pose: 'leap', kind: 'dual', ghost: 0xc58cff, cape: { wind: [.1, .9], wave: .12 } }); add(s, g2, -1.7, Y + 2.5, -3.4, 1.15);
  s.add(A.sparkle(70, [2.2, 2, 2], 0xffc060, { c: [.6, Y + 1.5, -.1], s: .035, k: 4, geo: 't' }), A.sparkle(160, [32, 9, 30], 0xffb060, { c: [0, 4, -4], s: .05, k: 2, seed: 8 }));
  const gm = A.mat({ rim: 1, metalness: .6, roughness: .4 }); for (let i = 0; i < 9; i++) { const g = A.mesh(A.gearGeo(.1 + R() * .15, 9, .04, 4, 0xe8b45a), gm); g.position.set(1.1 + (R() - .5) * 3, Y + 1.6 + (R() - .3) * 2.4, -.5 + (R() - .5) * 2.4); g.rotation.set(R() * 6, R() * 6, 0); s.add(g); }
  far(s, p, [[-50, 6, -90, 14, 5, 5], [58, 16, -110, 14, 12, 5]], { grass: [0xc8864e, 0xe0a860], rock, leaf: [0xffb84a, 0xb0483a] }); const cl = A.giantClock(p, { hour: 4, min: 41 }); add(s, cl, -90, 118, -620, .12, 2.1);
  cam.position.set(-1.2, Y + 2.3, 7.6); cam.lookAt(1.3, Y + 1.75, -1.4); cam.fov = 44; cam.updateProjectionMatrix(); S.focus(0, 0, -1, 17); return S;
};
SC.storm = (W, H) => {
  const S = setup('storm', W, H), { s, cam, p } = S; const rock = [0x5e4a80, 0x33264e, 0x8a6aa8], st = [0x8e7ab0, 0x54447a], gr = [0x3e5a78, 0x6a86a0], M = A.mat({ rim: .9 }); const I = A.island({ R: 13, depth: 24, seed: 61, grass: gr, rock, hill: 1.6 }); add(s, I, 15, -3, -20); const g0 = A.grassField(I, 2600, [0x4a6888, 0x8aa8c0], { fl: .03, flowers: [0xd8b8ff] }); g0.position.copy(I.position); s.add(g0);
  const J = A.island({ R: 9, depth: 20, seed: 66, grass: gr, rock, hill: 1 }); add(s, J, -19, 3, -15); shake(s, J, [[A.arch(12, st, { r: 2, h: 3.4 }), 2, 1, .5, M]]);
  shake(s, I, [[A.tree(31, [0x9a7ad0, 0x3a2a68], { h: 6.5, trunk: 0x2e2040 }), 5, -2, 0, M], [A.arch(15, st, { r: 2.4, h: 3.6 }), -5.5, 1, .9, M], [A.tree(33, [0x9a7ad0, 0x3a2a68], { h: 5, trunk: 0x2e2040 }), 2, -7, 0, M]]);
  const R = A.rng(8), sl = []; for (let i = 0; i < 24; i++) { const t = i / 23, d = Math.exp(-Math.pow((t - .56) * 4.4, 2)); sl.push(A.at(A.box(2.7, .4, .98, A.mixc(st[0], st[1], R()), .14, i), A.lerp(-11.5, 5.5, t) + (R() - .5) * d * 1.6, 3.4 - 4.2 * t - Math.sin(t * 3.14) * 1.2 - d * R() * 4.4, A.lerp(-13.5, -18.5, t) + (R() - .5) * d * 1.5, d * (R() - .5) * 2, 1.28, d * (R() - .5) * 2.2)); } s.add(A.mesh(A.merge(sl), M));
  const T = A.traveler({ pose: 'glide', kind: 'dual', cape: { wind: [.1, .95], wave: .09, spread: 1.75, w: 1.35, torn: .7 } }); add(s, T, -2.3, 3.6, -.2, 2.35, 1.1); T.rotation.z = .2;
  const E = A.timeEater({}); add(s, E, 6.6, 2.1, -11.5, -.55, 1.75); 
  const g1 = A.traveler({ pose: 'run', kind: 'sword', ghost: 0x4fd8ff, cape: { wind: [.1, .85], wave: .1 } }); add(s, g1, -8.8, 2.55, -14.3, 1.85, 1.05);
  // wind ribbons
  for (let i = 0; i < 15; i++) { const r = A.rng(i + 70), pts = [], y = -1 + r() * 11, z = -3 - r() * 20, x0 = -22 + r() * 16; for (let k = 0; k < 9; k++) pts.push(V(x0 + k * 2.6, y + Math.sin(k * .8 + i) * .55 + k * .16, z + Math.cos(k * .6 + i) * .8)); const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, .012 + r() * .018, 4), new THREE.MeshBasicMaterial({ color: C(0xe8d0ff), transparent: true, opacity: .4 })); s.add(t); }
  const bolt = (x, y, z, k, sd) => { const r = A.rng(sd), P = []; let q = V(x, y, z); const go = (q, n, w, dx) => { for (let i = 0; i < n; i++) { const e = q.clone().add(V((r() - .5) * 13 * k + dx, -(8 + r() * 7) * k, 0)), d = e.clone().sub(q), g = new THREE.CylinderGeometry(w * .75, w, d.length() * 1.06, 4); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(...q.clone().add(e).multiplyScalar(.5).toArray()); P.push(g); if (n > 5 && r() > .65) go(e.clone(), 4, w * .5, (r() - .5) * 14); q = e; w *= .93; } }; go(q, 13, 1.0 * k, 0); s.add(new THREE.Mesh(A.merge(P), A.glow(0xe8c8ff, 4))); }; bolt(-120, 190, -330, 1.45, 5); bolt(150, 200, -420, 1.4, 18);
  far(s, p, [[-52, 12, -95, 14, 5, 5], [60, 20, -110, 13, 12, 4]], { grass: gr, rock, leaf: [0x9a7ad0, 0x3a2a68] }); const cl = A.giantClock(p, { hour: 7, min: 52 }); add(s, cl, 20, 112, -640, 0, 2.05);
  s.add(A.sparkle(180, [36, 18, 26], 0xd8b0ff, { c: [0, 4, -10], s: .05, k: 2 })); cam.position.set(-3.4, 4.6, 6.2); cam.lookAt(.9, 3.3, -8); cam.fov = 50; cam.updateProjectionMatrix(); S.focus(0, 1, -11, 24); return S;
};
SC.mirror = (W, H) => {
  const S = setup('dusk', W, H), { s, cam, p } = S; const rock = [0x5e6a9a, 0x34406e, 0x8a9ac8], st = [0xb8c4e8, 0x6a78a8], M = A.mat({ rim: .8, roughness: .55 }), gold = A.mat({ rim: 1, metalness: .6, roughness: .35 }); const I = A.island({ R: 18, depth: 24, seed: 71, grass: [0x48689a, 0x6a90b8], rock, hill: .2, flat: .9 }); s.add(I);
  const Y = .25, fl = new THREE.Mesh(new THREE.CylinderGeometry(12.5, 12.8, .5, 48), A.mat({ color: 0x40558e, vertexColors: false, roughness: .95, metalness: 0, rim: .3 })); fl.position.y = Y - .25; fl.receiveShadow = true; s.add(fl);
  const rg = []; for (const r of [4, 7.6, 11.8]) rg.push(A.at(new THREE.TorusGeometry(r, .05, 4, 72), 0, Y, 0, Math.PI / 2)); s.add(new THREE.Mesh(A.merge(rg), A.glow(0xffd090, 1.4)));
  // the real mirror: true mirrored geometry behind a frame
  const mz = -4.2, fr = [], w = 3.1, hh = 6.6; const shp = new THREE.Shape(); shp.moveTo(-w, 0); shp.lineTo(-w, hh - 2); shp.absarc(0, hh - 2, w, Math.PI, 0, true); shp.lineTo(w, 0); shp.closePath();
  const inner = shp.getPoints(14), outer = new THREE.Shape(); outer.moveTo(-w - .45, -.2); outer.lineTo(-w - .45, hh - 2); outer.absarc(0, hh - 2, w + .45, Math.PI, 0, true); outer.lineTo(w + .45, -.2); outer.closePath(); outer.holes.push(new THREE.Path(inner)); fr.push(A.paint(new THREE.ExtrudeGeometry(outer, { depth: .4, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 1, curveSegments: 14 }), 0xd8a860));
  fr.push(A.at(A.gearGeo(.95, 14, .3, 5, 0xe8bc70), 0, hh + 1.45, .2)); const F = add(s, A.mesh(A.merge(fr), gold), 0, Y, mz - .2);
  const glass = new THREE.Mesh(new THREE.ShapeGeometry(shp, 14), new THREE.ShaderMaterial({ uniforms: { a: { value: C(0x2a0f1c) }, b: { value: C(0xe0603a) } }, vertexShader: `varying vec2 q; void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec2 q; uniform vec3 a,b; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} void main(){ float s=n(q*vec2(.9,1.5)+3.)*.6+n(q*3.)*.3; float t=smoothstep(4.8,.6,q.y+s*2.4-.6); gl_FragColor=vec4(mix(a,b,t*t)*(.8+.9*t),1.);}` })); glass.position.set(0, Y, mz + .02); s.add(glass);
  // war silhouettes inside the mirror
  const sil = new THREE.MeshBasicMaterial({ color: 0x1c0a14 }), Q = A.rng(12), W1 = []; for (let i = 0; i < 26; i++) { const x = (Q() - .5) * 5.7, k = .5 + Q() * .35; W1.push(A.at(new THREE.ConeGeometry(.2 * k, 1.15 * k, 5), x, .55 * k, 0), A.at(new THREE.SphereGeometry(.13 * k, 6, 5), x, 1.2 * k, 0), A.at(new THREE.BoxGeometry(.03, 2.2 * k, .03), x + .24 * k, 1.1 * k, 0, 0, 0, (Q() - .5) * .5)); } for (let i = 0; i < 4; i++) { const x = -2.7 + i * 1.45, k = 2.4 + Q(); W1.push(A.at(new THREE.BoxGeometry(.05, k, .04), x, k / 2, 0, 0, 0, (Q() - .5) * .2), A.at(new THREE.PlaneGeometry(.8, .5), x + .4, k - .35, 0)); } const WM = new THREE.Mesh(A.merge(W1.map((g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); q.deleteAttribute('normal'); return q; })), sil); sil.side = 2; WM.position.set(0, Y, mz + .06); s.add(WM);
  const R2 = A.traveler({ pose: 'raise', kind: 'sword', cloth: [0x9a2430, 0x4a0f22], eye: 0xff7a4a, hemCol: 0xff8a4a, cape: { wind: [.5, .5], wave: .1, torn: 1.3 } }); add(s, R2, .55, Y, mz + 1.15, -.2, 1.75); 
  const pl = new THREE.PointLight(0xff7038, 42, 15, 1.8); pl.position.set(-.6, 3.4, mz + 1.8); s.add(pl);
  const T = A.traveler({ pose: 'idle', kind: 'sword', cape: { wind: [.08, .1], torn: .8 } }); add(s, T, -.95, Y, 2.6, Math.PI - .2, 1.08);
  const mir = (x, z, ry, k) => { const g = new THREE.Group(); g.add(A.mesh(fr[0].clone(), gold)); const q = new THREE.Mesh(new THREE.ShapeGeometry(shp, 10), new THREE.MeshStandardMaterial({ color: 0x9ac0f0, emissive: 0x3a5a9a, emissiveIntensity: .7, roughness: .15, metalness: .4 })); q.position.z = .1; g.add(q); add(s, g, x, Y, z, ry, k); }; mir(-7.2, -3.2, .72, .74); mir(7.2, -3.2, -.72, .74); mir(-10.4, 1.8, 1.25, .62); mir(10.4, 1.8, -1.25, .62);
  const ax = [[-7.2, -3.2, .72, .74, 0x4fd8ff, 'idle'], [7.2, -3.2, -.72, .74, 0xc58cff, 'guard']]; for (const [x, z, ry, k, c, ps] of ax) { const g = A.traveler({ pose: ps, kind: 'sword', ghost: c }); add(s, g, x + Math.sin(ry) * .55, Y, z + Math.cos(ry) * .55, ry, 1.15); }
  const sh = []; const R = A.rng(20); for (let i = 0; i < 46; i++) { const a = 3.3 + R() * 2.7, d = 9 + R() * 12; sh.push(A.at(A.paint(new THREE.TetrahedronGeometry(.15 + R() * .5), 0xb8d4ff), Math.cos(a) * d, 2.5 + R() * 9, Math.sin(a) * d - 5, R() * 6, R() * 6, 0, [1, 1.8, .2])); } s.add(A.mesh(A.merge(sh), A.mat({ rim: 1.8, roughness: .15, metalness: .5 })));
  const cl = A.giantClock(p, { hour: 9, min: 48 }); add(s, cl, 170, 135, -640, -.2, 1.9); far(s, p, [[-60, 10, -90, 14, 5, 5]], { grass: [0x48689a, 0x6a90b8], rock, leaf: [0x9ac0e8, 0x3a5a98] });
  s.add(A.sparkle(130, [24, 9, 18], 0xffd8a8, { c: [0, 4.5, -2], s: .045, k: 2.4 })); cam.position.set(1.2, Y + 1.9, 9.6); cam.lookAt(0, Y + 3.2, -3.5); cam.fov = 48; cam.updateProjectionMatrix(); S.focus(0, 0, 0, 16); return S;
};
SC.heart = (W, H) => {
  const S = setup('night', W, H), { s, cam, p } = S; const M = A.mat({ rim: .9 }), B = A.mat({ rim: 1, metalness: .55, roughness: .4 }), Y = .5; const I = A.island({ R: 17, depth: 22, seed: 81, grass: [0x3a4488, 0x5560a8], rock: [0x4a4c8c, 0x22264e, 0x7a7cc0], hill: .1, flat: .9 }); s.add(I);
  const dial = []; dial.push(A.cyl(13, 13.3, .6, 48, 0x2c3066)); s.add(add(s, A.mesh(A.merge(dial), M), 0, Y - .3, 0)); const ring = []; for (const r of [5, 9.2, 12.4]) ring.push(A.at(new THREE.TorusGeometry(r, .06, 4, 80), 0, Y + .02, 0, Math.PI / 2)); for (let i = 0; i < 60; i++) { const a = i / 60 * 6.2832, b = i % 5 === 0; ring.push(A.at(new THREE.BoxGeometry(b ? .28 : .08, .04, b ? 1.5 : .5), Math.sin(a) * (b ? 10.8 : 11.6), Y + .02, Math.cos(a) * (b ? 10.8 : 11.6), 0, a)); } s.add(new THREE.Mesh(A.merge(ring.map((g) => g.toNonIndexed())), A.glow(0xffc050, 1.9)));
  const cl = A.giantClock({ ...p, clockFog: .25 }, { hour: 11, min: 58 }); add(s, cl, 2, 30, -84, 0, .44);
  const heart = new THREE.Mesh(A.jit(new THREE.IcosahedronGeometry(3.3, 1), .5, 3), A.glow(0xffb040, 3.4)); heart.position.set(2, 30, -74); s.add(heart);
  const L = new THREE.PointLight(0xffa840, 2600, 160, 1.7); L.position.set(0, 24, -56); s.add(L); const L2 = new THREE.PointLight(0xffa040, 90, 24, 1.6); L2.position.set(1.8, 5, -9); s.add(L2);
  const old = [0x8a1f2c, 0x360a1c]; const boss = A.traveler({ pose: 'raise', kind: 'sword', cloth: old, eye: 0xff5a3a, hemCol: 0xff6a3a, tunic: 0x2a1a28, cape: { wind: [.75, .6], wave: .13, torn: 1.6 } }); add(s, boss, 1.0, Y, -4.4, -.25, 2.25);
  const e = (k, x, z, ry, ps, w) => { const g = A.traveler({ pose: ps, kind: w, ghost: k, cape: { wind: [.2, .6], wave: .1 } }); add(s, g, x, Y, z, ry, k === 0xff5040 ? 1.45 : 1); }; e(0xff5040, 6.2, -7.8, -.6, 'guard', 'scythe'); e(0xff5040, -4.2, -8.4, .35, 'slash', 'dual');
  e(0x4fd8ff, -3.9, .6, 2.75, 'run', 'scythe'); e(0xc58cff, 2.9, 1.0, -2.95, 'guard', 'dual'); e(0xffcf5a, 5.1, -1.0, -2.6, 'slash', 'sword');
  const T = A.traveler({ pose: 'guard', kind: 'sword', cape: { wind: [-.45, .55], wave: .1, torn: 1.5 } }); add(s, T, -1.75, Y, 2.5, 2.75, 1.08);
  const G = (r, t, x, y, z, rx, ry) => { const g = A.mesh(A.gearGeo(r, t, r * .1, 6, 0x9a7c50), B); g.position.set(x, y, z); g.rotation.set(rx, ry, .3); s.add(g); }; G(7, 24, -23, 7, -24, .2, .8); G(5, 18, 22, 12, -26, -.2, -.7); G(3, 14, -14, 17, -30, .5, .3); G(4, 16, 17, 2, -14, 1.1, .3);
  const R = A.rng(33), sl = []; for (let i = 0; i < 60; i++) { const a = R() * 6.28, d = 14 + R() * 20, k = .25 + R() * R() * 1.6; sl.push(A.at(A.rockGeo(i, k, [0x7a7cc0, 0x33386e]), Math.cos(a) * d, -2 + R() * 20, Math.sin(a) * d - 8, R() * 6, R() * 6)); } s.add(A.mesh(A.merge(sl), M));
  s.add(add(s, A.revFall(80, 6, 0x9ab0ff, 1.1), -40, 6, -70), add(s, A.revFall(80, 6, 0x9ab0ff, 1.1), 41, 6, -72), A.sparkle(260, [36, 18, 34], 0xffc860, { c: [0, 7, -10], s: .06, k: 3 }));
  cam.position.set(-.9, Y + 1.25, 9.0); cam.lookAt(.45, Y + 4.0, -6); cam.fov = 52; cam.updateProjectionMatrix(); S.focus(0, 0, -2, 16); return S;
};
SC.hero = (W, H) => {
  const S = setup('dusk', W, H), { s, cam, p } = S; const I = A.island({ R: 15, depth: 20, seed: 52, grass: [0x3f7a92, 0x64a0a8], rock: [0x5e6a9a, 0x34406e, 0x8a9ac8], hill: .3, flat: .9 }); s.add(I); const h = I.userData.H; s.add(A.grassField(I, 4200, [0x3f7f98, 0x7cc0bc], { h: .15, flowers: [0xfff0e0, 0xffb0c0], fl: .08 }));
  const D = [['sword', 'idle', [0x0f7276, 0x0a3f4c], -2.15, .3], ['dual', 'guard', [0x3f3a9a, 0x1e1a50], 0, .05], ['scythe', 'raise', [0xe9dcc6, 0xa88a86], 2.15, -.3]]; for (const [k, ps, c, x, ry] of D) { const P = JSON.parse(JSON.stringify(A.POSES[ps])); if (k === 'scythe') Object.assign(P, { wr: undefined, ar: [1.25, 0, -.45], er: .3, h: [0, .1, 0], t: [0, 0, 0], lr: .05, ll: -.1, kr: 0, kl: 0 }); const T = A.traveler({ pose: P, kind: k, cloth: c, cape: { wind: [.42, .22], wave: .07, torn: .7, seed: k.length } }); add(s, T, x, h(x, 0) - .02, 0, ry); }
  const cl = A.giantClock(p); add(s, cl, 0, 90, -640, 0, 2.2); s.add(A.sparkle(70, [14, 6, 10], 0xffe6b8, { c: [0, 2.5, -2], s: .04, k: 2 })); const k = new THREE.DirectionalLight(0xffe4d0, 1.6); k.position.set(3, 4, 8); s.add(k);
  cam.position.set(0, h(0, 5) + 1.0, 6.4); cam.lookAt(0, 1.22, 0); cam.fov = 34; cam.updateProjectionMatrix(); S.focus(0, 0, 0, 12); return S;
};
window.go = (name, W, H, dpr) => { const r = renderer(W, H, dpr); document.body.prepend(r.domElement); const S = SC[name](W, H); draw(r, S, W, H, name === 'heart' ? { bloom: .5 } : {}); return r.info.render.triangles; };
