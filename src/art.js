import * as THREE from 'three';
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const C = (h) => new THREE.Color(h);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- shared atmosphere ----------
export const U = { uPt: { value: new THREE.Vector4() }, uPtC: { value: new THREE.Color(0) },
  uSun: { value: V(0, 1, 0) }, uFog: { value: C(0xffffff) }, uFogSun: { value: C(0xffffff) },
  uDen: { value: 0.004 }, uRim: { value: C(0xffffff) }, uSeaY: { value: -30 }, uTime: { value: 0 }, uWind: { value: 1 },
  uHi: { value: C(0xffffff) }, uLo: { value: C(0x8888aa) }, uCam: { value: V(0, 0, 0) }, uPl: { value: V(0, -999, 0) }, uDim: { value: 0 }, uDimC: { value: V(0, 0, 0) },
  uL: { value: V(0, 1, 0) }, uLc: { value: C(0) }, uF: { value: V(0, 0, 1) }, uFc: { value: C(0) }, uHs: { value: C(0) }, uHg: { value: C(0) }, uSm: { value: new THREE.Matrix3() }, // sun, the soft light from behind the camera, sky and ground
};
// the still world: colour goes out of everything within uDim of uDimC, near things turn to silver, far ones and the sky to ink. What glows keeps its light
const STILL = `uniform float uDim; uniform vec3 uDimC;
vec3 still(vec3 c,float d,float far){ if(uDim<=0.) return c; float w=max(1.,uDim*.12), k=smoothstep(uDim,uDim-w,d), g=dot(c,vec3(.3,.59,.11)), m=max(c.r,max(c.g,c.b));
 g=mix(pow(g,.7)*1.08,pow(g,1.6)*.34,far); k*=1.-.85*smoothstep(1.5,2.6,m)*(1.-far); float e=(d-uDim)/w; return mix(c,vec3(.93,.97,1.06)*g,k)+vec3(1.,.8,.48)*exp(-e*e*22.)*.9*smoothstep(400.,60.,uDim); } `;
// What is lit is worked out once for each face, not once for each pixel: every triangle is flat, so its own light never changes across it. Only what depends on
// where you look from (sheen, rim) and the shadow is left for the pixel. A face keeps its normal and colour in its leading vertex (flat varyings), so neighbours can share the rest: see slim()
const LIT = `uniform vec3 uL,uLc,uF,uFc,uHs,uHg,uRim;
float fres(float vh){ return exp2((-5.55473*vh-6.98316)*vh); }
#ifdef METAL
vec2 dfg(float nv){ vec4 r=uRo*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); return vec2(-1.04,1.04)*(min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y)+r.zw; }
vec3 lobe(vec3 f,vec2 e){ vec3 s=f*e.x+e.y,a=f*.952381+.047619; float m=1.-e.x-e.y; return s+s*a*m/(1.-m*a); }
vec3 gloss(vec3 N,vec3 V,vec3 alb){ vec2 e=dfg(max(dot(N,V),0.)); float a=uRo*uRo,t=2.*a/(1.+a),x=normalize(mix(reflect(-V,N),N,a*a)).y; /* the sky and the ground, mirrored */ return mix(uHg,uHs,x*.5/sqrt(x*x+t*t*(1.-x*x))+.5)*RECIPROCAL_PI*mix(lobe(vec3(.04),e),lobe(alb,e),uMe); }
vec3 beam(vec3 N,vec3 V,vec3 L,vec3 c,vec3 alb,float nl){ vec3 h=normalize(L+V); float nv=max(dot(N,V),0.),nh=max(dot(N,h),0.),k=fres(max(dot(V,h),0.)),a=uRo*uRo*uRo*uRo,d=nh*nh*(a-1.)+1.; vec2 e=dfg(nv);
 vec3 F0=mix(vec3(.04),alb,uMe); return c*(nl*RECIPROCAL_PI)*((F0+(1.-F0)*k)*(a/(d*d)*.5/max(nl*sqrt(a+(1.-a)*nv*nv)+nv*sqrt(a+(1.-a)*nl*nl),1e-6))*(1.+F0*(1./(e.x+e.y)-1.))+alb*((1.-uMe)*(.96-.96*k))); }
#else
vec3 beam(vec3 N,vec3 V,vec3 L,vec3 c,vec3 alb,float nl){ vec3 h=normalize(L+V); float nv=max(dot(N,V),0.),nh=max(dot(N,h),0.),f=.04+.96*fres(dot(V,h)),d=1.-.4003*nh*nh; return c*(nl*RECIPROCAL_PI)*(alb*(1.-f)+f*.29985/(d*d*max(mix(2.*nl*nv,nl+nv,.7744),1e-4))); }
#endif
vec3 base(vec3 N,vec3 V,vec3 alb){ vec3 c=mix(uHg,uHs,.5*N.y+.5)*RECIPROCAL_PI*alb;
#ifdef METAL
 vec2 e=dfg(max(dot(N,V),0.)); float s=.04*e.x+e.y,m=1.-e.x-e.y; c*=(1.-uMe)*(1.-s-s*.0857/(1.-m*.0857)*m);
#else
 c*=.955; float nl=dot(N,uF); if(nl>0.) c+=beam(N,V,uF,uFc,alb,nl);
#endif
 return c+emissive; }
float edge(vec3 N){ return uRimK*(.35+.65*max(0.,dot(N,uS)+.35))*(1.-smoothstep(.35,.85,abs(N.y))); }
`.replaceAll('uS)', 'uSun)');
const TAP = Array.from({ length: 5 }, (_, i) => { const r = Math.sqrt((i + .5) / 5), a = i * 2.399963229728653; return `texture(directionalShadowMap[0],vec3(q.xy+m*vec2(${(Math.cos(a) * r).toFixed(6)},${(Math.sin(a) * r).toFixed(6)}),q.z))`; }).join('+');
// in a batch every thing has a row of six texels: see Batch.row
const FETCH = `#include <batching_pars_vertex>
  uniform highp sampler2D uT; vec4 tx(int k){ int i=(int(modelMatrix[3].x)+gl_DrawID)*6+k; return texelFetch(uT,ivec2(i%384,i/384),0); }`, PLACE = `vec4 p=vec4(position.xyz,1.),m0=tx(0),m1=tx(1),m2=tx(2); vWP=vec3(dot(m0,p),dot(m1,p),dot(m2,p)); gl_Position=projectionMatrix*(viewMatrix*vec4(vWP,1.));`;
export function lit({ metal, live, soft, cut, sway = 0, hem, tint = true, batch, ...rest }) {
  const m = new THREE.MeshLambertMaterial(rest), par = batch ? 'float uRimK,uMe,uRo,uFogMul; vec3 emissive;' : 'uniform float uRimK,uMe,uRo,uFogMul; uniform vec3 emissive;';
  const def = `${metal ? '#define METAL\n' : ''}${live ? '#define LIVE\n' : ''}${soft ? '#define SOFT\n' : ''}${cut ? '#define CUT\n' : ''}${batch ? '#define BATCH\n' : ''}#define FL ${soft || live ? '' : 'flat'}\n`;
  const vary = `varying vec3 vWP; varying vec4 vFog; FL varying vec3 vA;
    #ifdef LIVE
    varying float vHem;
    #else
    FL varying vec3 vN,vB; FL varying vec4 vR;
    #endif
    uniform vec3 uSun; `;
  const vs = `${def}#include <common>
    #include <shadowmap_pars_vertex>
    ${vary}${par}${LIT} ${batch ? FETCH : ''} ${tint ? 'attribute vec4 color;' : ''} uniform vec3 diffuse,uFog,uFogSun; uniform float uTime,uWind,uDen,uSeaY;
    #ifdef LIVE
    attribute float aV;
    #endif
    void main(){
      #ifdef BATCH
      ${PLACE} vec3 n=vec3(dot(m0.xyz,normal),dot(m1.xyz,normal),dot(m2.xyz,normal)); { vec3 l=vec3(dot(vec3(m0.x,m1.x,m2.x),vec3(m0.x,m1.x,m2.x)),dot(vec3(m0.y,m1.y,m2.y),vec3(m0.y,m1.y,m2.y)),dot(vec3(m0.z,m1.z,m2.z),vec3(m0.z,m1.z,m2.z))); vec3 q=normal.xyz/max(l,vec3(1e-12)); n=vec3(dot(m0.xyz,q),dot(m1.xyz,q),dot(m2.xyz,q)); }
      vec4 w=vec4(vWP,1.),t3=tx(3),t4=tx(4),t5=tx(5); vec3 N=normalize(n),alb=t3.rgb*color.rgb*(color.a*color.a*1.25); uRimK=t3.a; emissive=t4.rgb; uFogMul=t4.a; uMe=t5.x; uRo=t5.y; vec3 extra=t5.xyz;
      #else
      vec4 p=vec4(position,1.); ${sway ? `{ vec4 q=p;
      #ifdef USE_INSTANCING
      q=instanceMatrix*q;
      #endif
      float k=max(position.y,0.)*${sway.toFixed(3)}; p.x+=k*uWind*(.6+.6*sin(uTime*1.7+q.x*.35+q.z*.27)); p.z+=k*uWind*.4*cos(uTime*1.3+q.x*.2); }` : ''}
      vec3 n=normal,extra=vec3(0.);
      #ifdef USE_INSTANCING
      mat3 im=mat3(instanceMatrix); n=im*(n/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]))); p=instanceMatrix*p;
      #endif
      vec4 w=modelMatrix*p; vWP=w.xyz; gl_Position=projectionMatrix*(modelViewMatrix*p); vec3 N=normalize((vec4(normalMatrix*n,0.)*viewMatrix).xyz);
      vec3 alb=diffuse${tint ? '*color.rgb*(color.a*color.a)' : ''};
      #ifdef USE_INSTANCING_COLOR
      alb*=instanceColor.rgb;
      #endif
      #endif
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      vDirectionalShadowCoord[0]=directionalShadowMatrix[0]*w;
      #endif
      vec3 d=vWP-cameraPosition; float D=length(d); d/=D; float f=1.-exp(-D*uDen*uFogMul); f=max(f,smoothstep(uSeaY+26.,uSeaY-4.,vWP.y)*.9*min(1.,uFogMul)); vFog=vec4(mix(uFog,uFogSun,pow(max(dot(d,uSun),0.),5.))*f,1.-f);
      #ifdef LIVE
      vA=alb; vHem=aV;
      #else
      #ifndef SOFT
      if(dot(N,d)>0.) N=-N;
      #endif
      vec3 c=base(N,-d,alb); float nl=max(dot(N,uL),0.);
      #ifdef SOFT
      vA=c; vB=beam(N,-d,uL,uLc,alb,nl); vN=N*.06;
      #else
      vA=alb; vB=c; vN=N;
      #endif
      vR=vec4(edge(N),extra);
      #endif
    }`;
  const fs = `${def}#include <common>
    ${vary}${par}${LIT}${STILL} uniform vec3 uPl,uPtC; uniform vec4 uPt; uniform float uOwn; uniform bool receiveShadow; uniform mat3 uSm; ${hem ? 'uniform vec3 uHemC; uniform float uHemK;' : ''}
    #include <shadowmap_pars_fragment>
    float ign(){ return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); }
    float shade(vec3 b){
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      if(${batch ? 'vR.w>.5' : 'receiveShadow'}){ vec3 q=vDirectionalShadowCoord[0].xyz+uSm*b; q.z+=directionalLightShadows[0].shadowBias;
        if(q.x>=0.&&q.x<=1.&&q.y>=0.&&q.y<=1.&&q.z<=1.){ float a=ign()*6.283185,c=cos(a)*directionalLightShadows[0].shadowRadius/directionalLightShadows[0].shadowMapSize.x,s=sin(a)*directionalLightShadows[0].shadowRadius/directionalLightShadows[0].shadowMapSize.x; mat2 m=mat2(c,s,-s,c); return (${TAP})*.2; } }
      #endif
      return 1.; }
    void main(){
      #ifdef CUT
      { vec3 d=uPl-cameraPosition; float t=dot(vWP-cameraPosition,d)/dot(d,d); if(t>0.&&t<.86){ float e=distance(vWP,cameraPosition+d*t); if(smoothstep(.75,1.7,e)<ign()) discard; } }
      #endif
      #ifdef SOFT
      vec3 c=vA; if(vB.g>.002) c+=vB*shade(vN);
      #else
      vec3 V=normalize(cameraPosition-vWP);
      #ifdef LIVE
      vec3 N=normalize(cross(dFdx(vWP),dFdy(vWP))); if(dot(N,V)<0.) N=-N; vec3 c=base(N,V,vA); float R=edge(N);
      #else
      vec3 N=vN,c=vB; float R=vR.x;
      #ifdef BATCH
      uMe=vR.y; uRo=vR.z;
      #endif
      #endif
      float nl=dot(N,uL),r=1.-abs(dot(N,V)); if(nl>0.){ float s=shade(N*.06); if(s>0.) c+=beam(N,V,uL,uLc,vA,nl)*s; }
      if(uPt.w>0.){ vec3 l=uPt.xyz-vWP; float q=dot(l,l),e=max(1.-q*q/(uPt.w*uPt.w*uPt.w*uPt.w),0.); l/=sqrt(q); nl=dot(N,l); if(nl>0.&&e>0.) c+=beam(N,V,l,uPtC*(e*e/max(q,.01)),vA,nl); } /* the one lamp a memory may have */
      #ifdef METAL
      nl=dot(N,uF); if(nl>0.) c+=beam(N,V,uF,uFc,vA,nl); c+=gloss(N,V,vA);
      #endif
      c+=uRim*(r*r*r*R);
      #endif
      ${hem ? 'c+=uHemC*uHemK*(smoothstep(.03,.012,abs(vHem-.885))+.8*smoothstep(.016,.006,abs(vHem-.79)));' : ''}
      c=c*vFog.a+vFog.rgb; if(uDim>0.${batch ? '' : '&&uOwn<.5'}) c=still(c,distance(vWP,uDimC),smoothstep(18.,170.,distance(vWP,cameraPosition))); gl_FragColor=vec4(c,1.); }`;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U, m.own ?? {}); s.vertexShader = vs; s.fragmentShader = fs; }; m.customProgramCacheKey = () => `a${metal ? 'm' : ''}${sway}${soft ? 's' : ''}${hem ? 'h' : ''}${cut ? 'c' : ''}${tint ? '' : 'n'}${batch ? 'b' : ''}`; return m;
}
export function mat(o = {}) {
  const { rim = 0.35, fogMul = 1, sway = 0, hem = null, cut = false, own = 0, roughness: ro = .88, metalness: me = 0, flatShading = true, vertexColors, ...rest } = o, fog = typeof fogMul === 'object' ? fogMul : { value: fogMul }, tint = vertexColors !== false, metal = me > 0 || ro < .85;
  const m = lit({ metal, live: !!hem, soft: !flatShading, cut, sway, hem, tint, ...rest }); m.own = { uFogMul: fog, uRimK: { value: rim }, uOwn: { value: own }, uMe: { value: me }, uRo: { value: ro }, ...(hem ? { uHemC: hem.c, uHemK: hem.k } : {}) }; if (!hem && !sway && flatShading && !own) m.bt = { metal, cut, rim, me, ro, fog }; return m;
}
const raw = (o, key) => { const m = new THREE.ShaderMaterial(o); m.customProgramCacheKey = () => key; return m; };
export const glowBatch = (side) => raw({ side, uniforms: U, vertexShader: `${FETCH} flat varying vec3 vC; void main(){ vec3 vWP; ${PLACE} vC=tx(3).rgb; }`, fragmentShader: 'flat varying vec3 vC; void main(){ gl_FragColor=vec4(vC,1.); }' }, 'glow');
export const DEPTH = (side) => raw({ side, uniforms: U, vertexShader: `${FETCH} void main(){ vec3 vWP; ${PLACE} }`, fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }' }, 'depth');
const GHOST = `vec3 n=normalize(cross(dFdx(vV),dFdy(vV))); float f=1.-abs(dot(n,normalize(vV))); float l=.5+.5*dot(n,normalize((viewMatrix*vec4(uSun,0.)).xyz)); float scan=.85+.15*sin(vWP.y*34.-uTime*6.); vec3 c=uC*(.22+.45*l+1.7*pow(f,2.2))*scan*uK; gl_FragColor=vec4(c,(.42+.5*pow(f,1.5))*uA);`;
export const ghostBatch = () => raw({ transparent: true, side: 2, forceSinglePass: true, uniforms: U, vertexShader: `${FETCH} varying vec3 vWP,vV; flat varying vec3 uC; flat varying vec2 uq; flat varying float uSd; void main(){ ${PLACE} vV=(viewMatrix*vec4(vWP,1.)).xyz; vec4 q=tx(3); uC=q.rgb; vec4 e=tx(4); uq=vec2(q.a,e.x); uSd=e.y; }`, fragmentShader: `varying vec3 vWP,vV; flat varying vec3 uC; flat varying vec2 uq; flat varying float uSd; uniform vec3 uSun; uniform float uTime; void main(){ if(gl_FrontFacing==(uSd<0.)) discard; float uK=uq.x,uA=uq.y; ${GHOST} }` }, 'ghost');
export function ghostMat(color, k = 1) {
  const m = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { ...U, uC: { value: C(color) }, uK: { value: k }, uA: { value: 1 } },
    vertexShader: `varying vec3 vWP,vV; void main(){ vec4 w=modelMatrix*vec4(position,1.); vWP=w.xyz; vec4 mv=viewMatrix*w; vV=mv.xyz; gl_Position=projectionMatrix*mv; }`, fragmentShader: `varying vec3 vWP,vV; uniform vec3 uC,uSun; uniform float uK,uA,uTime; void main(){ ${GHOST} }` }); m.gh = 1; return m;
}
export const glow = (c, k = 3) => { const m = new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(k), side: THREE.DoubleSide }); return m; };

// ---------- geometry helpers ----------
const hash3 = (x, y, z, s) => { let h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 53.3) * 43758.5453; return h - Math.floor(h); };
export function jit(g, a, s = 1) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = +p.getX(i).toFixed(3), y = +p.getY(i).toFixed(3), z = +p.getZ(i).toFixed(3);
    p.setXYZ(i, x + (hash3(x, y, z, s) - .5) * a, y + (hash3(y, z, x, s + 1) - .5) * a, z + (hash3(z, x, y, s + 2) - .5) * a);
  } return g;
}
export function paint(g, col) {
  g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
  const p = g.attributes.position, c = new Float32Array(p.count * 3), t = new THREE.Color(), fn = typeof col === 'function' ? col : null;
  if (!fn) t.set(col);
  for (let i = 0; i < p.count; i += 3) {
    if (fn) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3; t.copy(fn(x, y, z)); }
    for (let j = 0; j < 3; j++) { c[(i + j) * 3] = t.r; c[(i + j) * 3 + 1] = t.g; c[(i + j) * 3 + 2] = t.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
export const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => { const m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), Array.isArray(s) ? V(...s) : V(s, s, s)); return g.applyMatrix4(m); };
export const merge = (a) => mergeGeometries(a, false);
export const mesh = (g, m, sh = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = sh; return o; };
export const box = (w, h, d, c, j = 0, s = 1) => paint(jit(new THREE.BoxGeometry(w, h, d), j, s), c);
export const cyl = (a, b, h, n, c, j = 0, s = 1) => paint(jit(new THREE.CylinderGeometry(a, b, h, n), j, s), c);
export const mixc = (a, b, t) => C(a).lerp(C(b), clamp(t));

export function gearGeo(r, teeth, depth, spokes = 5, col = 0xc08a3e) {
  const s = new THREE.Shape(), n = teeth * 4, ri = r * .86;
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, q = i % 4, R = q === 1 || q === 2 ? r : ri, aa = a + (q === 1 ? .12 : q === 2 ? -.12 : 0) / teeth; i ? s.lineTo(Math.cos(aa) * R, Math.sin(aa) * R) : s.moveTo(Math.cos(aa) * R, Math.sin(aa) * R); }
  const a0 = r * .24, a1 = r * .68, gap = .16;
  for (let i = 0; i < spokes; i++) { const h = new THREE.Path(), s0 = (i / spokes) * 6.2832 + gap, s1 = ((i + 1) / spokes) * 6.2832 - gap; h.absarc(0, 0, a1, s0, s1, false); h.absarc(0, 0, a0, s1 - gap * .8, s0 + gap * .8, true); s.holes.push(h); }
  const hub = new THREE.Path(); hub.absarc(0, 0, r * .09, 0, 6.2832, false); s.holes.push(hub);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: r * .018, bevelThickness: r * .018, bevelSegments: 1, curveSegments: 3 }); g.translate(0, 0, -depth / 2);
  const base = C(col); return paint(g, (x, y, z) => { const q = Math.hypot(x, y) / r; return base.clone().multiplyScalar(q > .84 ? .8 : q > .66 ? 1.08 : .9 + .12 * hash3(x, y, z, 3)); });
}
export function shapeGeo(pts, depth, col, holes = [], bev = .012) {
  const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))); holes.forEach(([x, y, r]) => { const h = new THREE.Path(); h.absarc(x, y, r, 0, 6.2832, false); s.holes.push(h); });
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 1, curveSegments: 5 }); g.translate(0, 0, -depth / 2); return paint(g, col);
}

// ---------- sky ----------
export function sky(p) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { ...U, a: { value: C(p.top) }, b: { value: C(p.mid) }, c: { value: C(p.hor) }, sc: { value: C(p.sun).multiplyScalar(p.sunK ?? 1.6) }, st: { value: p.stars ?? 0 }, ck: { value: p.streak ?? .5 }, cc: { value: C(p.streakCol ?? p.hor) } },
    vertexShader: `varying vec3 d; void main(){ d=position; vec4 q=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=q.xyww; }`,
    fragmentShader: `${STILL} varying vec3 d; uniform vec3 a,b,c,sc,cc,uSun; uniform float st,ck,uTime;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float s=0.,k=.5;for(int i=0;i<4;i++){s+=k*n(p);p=p*2.03+7.;k*=.5;}return s;}
      void main(){ vec3 v=normalize(d); float y=v.y; vec3 col=mix(c,b,smoothstep(-.02,.24,y)); col=mix(col,a,smoothstep(.16,.8,y));
       float s=max(dot(v,uSun),0.); 
       vec2 q=v.xz/(abs(y)+.12); float f=fb(vec2(q.x*.9+uTime*.004,q.y*.45)); f=smoothstep(.46,.78,f)*smoothstep(.015,.2,y)*smoothstep(.95,.3,y); col=mix(col,mix(cc,sc,.35*pow(s,4.)),f*ck);
       col+=sc*(.16*pow(s,5.)+.35*pow(s,60.)); col=mix(col,sc*2.2,smoothstep(.9992,.99945,s));
       if(st>0.){ vec3 g=v*190.; vec3 i=floor(g); float r=h3(i); vec3 o=fract(g)-.5; float tw=.6+.4*sin(uTime*2.+r*90.); col+=st*tw*step(.988,r)*smoothstep(.34,.0,length(o))*vec3(1.,.93,.82)*1.9*smoothstep(.0,.25,y);
         float mw=pow(max(0.,1.-abs(dot(v,normalize(vec3(.55,.42,-.5))))*2.6),2.)*fb(v.xy*7.+v.z*5.); col+=st*mw*vec3(.42,.38,.85)*.75*smoothstep(-.02,.3,y);} 
       gl_FragColor=vec4(still(col,900.,1.),1.); }`,
  });
  const o = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), m); o.frustumCulled = false; o.renderOrder = 100; return o; // drawn last: only where nothing stands in front of it
}

// ---------- cloud sea: endless, wraps around the camera ----------
export function cloudSea(seed = 5) {
  const R = rng(seed), g = new THREE.Group(); g.userData.mats = [];
  const make = (P, wob) => { const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uP: { value: P }, uFogMul: { value: .32 } },
    vertexShader: `varying vec3 vWP; uniform float uTime,uP,uSeaY; uniform vec3 uCam; void main(){ vec4 q=vec4(position,1.);
      #ifdef USE_INSTANCING
      vec3 c=instanceMatrix[3].xyz; q=instanceMatrix*q;
      if(uP>0.){ vec2 o=floor((uCam.xz-c.xz)/uP+.5)*uP; q.xz+=o; c.xz+=o; } else { q.xz+=uCam.xz; }
      q.y+=sin(uTime*.25+c.x*.02+c.z*.03)*${wob.toFixed(1)};
      #else
      q.xz+=uCam.xz;
      #endif
      q.y+=uSeaY; vWP=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }`,
    fragmentShader: `${STILL} varying vec3 vWP; uniform vec3 uHi,uLo,uSun,uFog,uFogSun; uniform float uDen,uSeaY,uFogMul;
      void main(){ vec3 n=normalize(cross(dFdx(vWP),dFdy(vWP))); float l=dot(n,uSun)*.5+.5; float t=smoothstep(.2,.95,l*.62+n.y*.38); t=mix(t,t*smoothstep(uSeaY-8.,uSeaY+9.,vWP.y),.65);
       vec3 c=mix(uLo,uHi,t); vec3 d=vWP-cameraPosition; float L=length(d); d/=L; float s=pow(max(dot(d,uSun),0.),5.); c+=uFogSun*pow(s,1.5)*t*.35;
       float f=1.-exp(-L*uDen*uFogMul); f=max(f,smoothstep(800.,1700.,L)); gl_FragColor=vec4(still(mix(c,mix(uFog,uFogSun,s),f),distance(vWP,uDimC),1.),1.); }`, }); g.userData.mats.push(m); return m; };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = 520;
  const ball = (d, s) => jit(new THREE.IcosahedronGeometry(1, d), .1, s); g.userData.lod = [[ball(2, seed), ball(1, seed)], [ball(1, seed + 1), ball(0, seed + 1)]]; // two thirds of all triangles were clouds: weak machines get plainer ones
  const near = new THREE.InstancedMesh(g.userData.lod[0][0], make(P, 1.2), 330);
  for (let i = 0; i < near.count; i++) { const k = 13 + R() * 13, sy = k * (.6 + R() * .45); M.compose(V((R() - .5) * P, -sy * .5 + R() * 5 - 2, (R() - .5) * P), Q.setFromEuler(new THREE.Euler(0, R() * 6, 0)), V(k * (1 + R() * .7), sy, k * (1 + R() * .5))); near.setMatrixAt(i, M); }
  const far = new THREE.InstancedMesh(g.userData.lod[1][0], make(0, 1.2), 560);
  for (let i = 0; i < far.count; i++) { const rr = 230 + Math.pow(R(), .75) * 1400, a = R() * 6.2832, k = 16 + rr * .036, sy = k * (.62 + R() * .75); M.compose(V(Math.cos(a) * rr, -sy * .55 + 1, Math.sin(a) * rr), Q.setFromEuler(new THREE.Euler(0, R() * 6, 0)), V(k * (1 + R() * .8), sy, k * (1 + R() * .5))); far.setMatrixAt(i, M); }
  const pl = new THREE.PlaneGeometry(4000, 4000, 1, 1); pl.rotateX(-Math.PI / 2); pl.translate(0, -11, 0);
  for (const o of [near, far, new THREE.Mesh(pl, make(0, 0))]) { o.frustumCulled = false; o.renderOrder = 50; g.add(o); }
  // only the clouds in front of the camera are drawn, nearest first. Looked over again when the view has turned or moved a little; the margins cover what lies between
  const L = [near, far].map((m, j) => { const s = m.instanceMatrix.array.slice(), n = m.count; return { m, s, P: j ? 0 : P, I: Array.from({ length: n }, (_, i) => { const e = s.subarray(i * 16, i * 16 + 16); return { i, x: e[12], y: e[13], z: e[14], d: 0, r: 1.12 * Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10])) + 6 }; }) }; });
  const c2 = new THREE.PerspectiveCamera(), F = new THREE.Frustum(), S = new THREE.Sphere(), old = { p: V(1e9, 0, 0), q: new THREE.Quaternion(), f: 0, a: 0, y: 0 };
  g.userData.cull = (c) => { const y0 = U.uSeaY.value; if (old.p.distanceToSquared(c.position) < 9 && old.q.angleTo(c.quaternion) < .05 && Math.abs(old.f - c.fov) < 1 && old.a === c.aspect && Math.abs(old.y - y0) < 1) return;
    old.p.copy(c.position); old.q.copy(c.quaternion); old.f = c.fov; old.a = c.aspect; old.y = y0; c2.position.copy(c.position); c2.quaternion.copy(c.quaternion); c2.fov = c.fov + 9; c2.aspect = c.aspect; c2.near = .1; c2.far = 5000; c2.updateProjectionMatrix(); c2.updateMatrixWorld(); F.setFromProjectionMatrix(M.multiplyMatrices(c2.projectionMatrix, c2.matrixWorldInverse));
    for (const { m, s, P: w, I } of L) { const A = [], h = w / 2; for (const o of I) { let x = o.x + c.position.x, z = o.z + c.position.z, edge = false; if (w) { x = o.x + Math.floor((c.position.x - o.x) / w + .5) * w; z = o.z + Math.floor((c.position.z - o.z) / w + .5) * w; edge = Math.abs(x - c.position.x) > h - 4 || Math.abs(z - c.position.z) > h - 4; } S.center.set(x, o.y + y0, z); S.radius = o.r; if (!edge && !F.intersectsSphere(S)) continue; o.d = S.center.distanceToSquared(c.position); A.push(o); }
      A.sort((a, b) => a.d - b.d); const T = m.instanceMatrix.array; A.forEach((o, i) => { for (let k = 0, a = o.i * 16, b = i * 16; k < 16; k++) T[b + k] = s[a + k]; }); m.count = A.length; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, A.length * 16); m.instanceMatrix.needsUpdate = true; } };
  return g;
}

// ---------- the giant clock ----------
export function giantClock(p, { hour = 10, min = 9, broken = 1 } = {}) {
  const g = new THREE.Group(), parts = [], lit = [], a = C(0xffffff), dark = a.clone().multiplyScalar(.62), R = 100, rnd = rng(9);
  const ring = (r0, r1, d, from, to, col, seg = 6) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, from, to, false); s.absarc(0, 0, r0, to, from, true); const q = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 1, bevelThickness: 1, bevelSegments: 1, curveSegments: seg }); q.translate(0, 0, -d / 2); return paint(q, col); };
  for (let i = 0; i < 24; i++) { if (broken && (i === 3 || i === 4 || i === 5)) continue; const t = i / 24 * 6.2832; parts.push(ring(90, 104, 12 + (i % 2) * 3, t + .008, t + .2538, i % 2 ? a : dark, 3)); }
  for (let i = 0; i < 12; i++) { if (broken && i === 2) continue; const t = i / 12 * 6.2832; parts.push(ring(58, 63, 6, t, t + .5236, dark, 4)); }
  for (let i = 0; i < 12; i++) { const t = Math.PI / 2 - i / 12 * 6.2832; if (broken && (i === 1 || i === 2)) continue; const h = i % 3 === 0; const q = box(h ? 5 : 2.6, h ? 19 : 13, 4, 0xffffff); at(q, Math.cos(t) * 76.5, Math.sin(t) * 76.5, 5, 0, 0, t - Math.PI / 2); lit.push(q); }
  parts.push(at(gearGeo(44, 26, 7, 6, a), -8, -6, -6), at(gearGeo(25, 16, 6, 5, dark), 40, -30, -9), at(gearGeo(19, 13, 6, 5, a), -47, 31, -9), at(gearGeo(14, 10, 5, 4, dark), 24, 42, -9));
  for (let i = 0; i < 6; i++) { const t = i / 6 * 6.2832 + .2; parts.push(at(box(3, 40, 4, dark), Math.cos(t) * 78, Math.sin(t) * 78, -5, 0, 0, t - Math.PI / 2)); }
  if (broken) for (let i = 0; i < 26; i++) { const t = .95 + rnd() * .75, r = 96 + rnd() * 62, s = 2 + rnd() * 7; parts.push(at(box(s * 1.6, s, s, rnd() > .5 ? a : dark, s * .4, i), Math.cos(t) * r, Math.sin(t) * r + 4, (rnd() - .5) * 30, rnd() * 3, rnd() * 3, rnd() * 3)); }
  g.add(new THREE.Mesh(merge(parts), g.userData.body = mat({ fogMul: p.fogRef ?? .55, rim: 1.1, metalness: .1 })), new THREE.Mesh(merge(lit), g.userData.lit = new THREE.MeshBasicMaterial()));
  const hand = (len, w, z) => new THREE.Mesh(shapeGeo([[-w, -len * .16], [w, -len * .16], [w * .7, len * .6], [w * 2.1, len * .68], [0, len], [-w * 2.1, len * .68], [-w * .7, len * .6]], 3, 0xffffff, [], .4), g.userData.lit);
  const h = hand(52, 2.6, 0), mm = hand(80, 1.9, 0); h.position.z = 10; mm.position.z = 14; mm.rotation.z = -min / 60 * 6.2832; h.rotation.z = -(hour + min / 60) / 12 * 6.2832; g.add(h, mm);
  const hub = new THREE.Mesh(at(cyl(7, 7, 20, 10, a), 0, 0, 6, Math.PI / 2), g.userData.body); g.add(hub); Object.assign(g.userData, { h, mm }); return g;
}

// ---------- island ----------
export function island(o) {
  const { R = 20, depth = 26, seed = 1, grass = [0x6fae8f, 0x8fc49a], rock = [0x8a6a86, 0x5e4a70, 0xb48c98], hill = 1.6, segs = 60, rings = 16, flat = .35, path = null, ex = 1, ez = 1 } = o;
  const rnd = rng(seed), ns = new SimplexNoise({ random: rnd }), edge = (a) => R * (1 + .17 * ns.noise(Math.cos(a) * 1.3, Math.sin(a) * 1.3) + .07 * ns.noise(Math.cos(a) * 4 + 9, Math.sin(a) * 4));
  const H = (x, z) => { x /= ex; z /= ez; const r = Math.hypot(x, z), e = edge(Math.atan2(z, x)), t = clamp(r / e); let h = hill * (ns.noise(x * .07 + 5, z * .07) * .75 + ns.noise(x * .18, z * .18) * .25); h = lerp(h * smooth(0, flat, t), -.8, smooth(.86, 1, t)); return h; };
  const pos = [], idx = [], P = (x, y, z) => pos.push(x * ex, y, z * ez);
  for (let i = 0; i <= rings; i++) for (let j = 0; j < segs; j++) { const a = j / segs * 6.2832 + (i % 2) * .037, e = edge(a), t = i / rings, r = e * t, x0 = Math.cos(a) * r + (i && i < rings ? (rnd() - .5) * R * .025 : 0), z0 = Math.sin(a) * r + (i && i < rings ? (rnd() - .5) * R * .025 : 0); P(x0, H(x0 * ex, z0 * ez), z0); }
  const lr = 9; for (let i = 1; i <= lr; i++) for (let j = 0; j < segs; j++) { const a = j / segs * 6.2832 + (i % 2) * .037, t = i / lr, e = edge(a) * Math.pow(1 - t, .72) * (1 + (i === 1 ? .05 : 0) + .16 * ns.noise(Math.cos(a) * 3, t * 3 + Math.sin(a) * 3)); const col = Math.max(0, ns.noise(Math.cos(a) * 2.4 + 3, Math.sin(a) * 2.4)) * .55 + .55; P(Math.cos(a) * e, -.8 - depth * Math.pow(t, 1.12) * lerp(1, col, t) + (rnd() - .5) * depth * .025, Math.sin(a) * e); }
  const W = segs, T = rings + 1 + lr; for (let i = 0; i < T - 1; i++) for (let j = 0; j < W; j++) { const a = i * W + j, b = i * W + (j + 1) % W, c = a + W, d = b + W; if (i % 2) idx.push(a, b, c, b, d, c); else idx.push(a, d, c, a, b, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const ga = C(grass[0]), gb = C(grass[1]), gd = ga.clone().multiplyScalar(.72), r0 = C(rock[0]), r1 = C(rock[1]), r2 = C(rock[2]), pc = C(o.pathCol ?? 0xe0c49a);
  const gg = paint(g, (x, y, z) => {
    if (y > -1.6 && y > H(x, z) - .75) { const n = ns.noise(x * .11, z * .11) * .5 + .5, k = ga.clone().lerp(gb, clamp(n + (rnd() - .5) * .3)); if (path) { const d = path(x, z); k.lerp(pc, smooth(1.5, .7, d + (rnd() - .5) * .5) * .9); } const t = Math.hypot(x / ex, z / ez) / edge(Math.atan2(z / ez, x / ex)); return k.lerp(gd, smooth(.88, 1, t)); }
    const s = y + ns.noise(x * .08, z * .08) * 2, band = ((s * .42) % 1 + 1) % 1, k = r0.clone().lerp(r1, clamp(-y / depth * 1.15)); if (band > .7) k.lerp(r2, .55); if (y > -2.4) k.lerp(gd, .7); return k.multiplyScalar(.92 + rnd() * .16);
  });
  const m = mesh(gg, mat({ rim: .25 })); m.userData = { H, edge, R, ns }; return m;
}

// ---------- vegetation / props ----------
export const LOD = { grass: 1, far: [38, 105] };
export function grassField(isl, n, cols, { seed = 3, h = .38, avoid = null, flowers = [0xffffff], fl = .05 } = {}) {
  const { H, edge } = isl.userData, r = rng(seed), blades = [];
  for (let i = 0; i < 5; i++) { const g = new THREE.ConeGeometry(.045, 1, 3, 1, true); g.translate(0, .5, 0); at(g, Math.cos(i * 1.7) * .07, 0, Math.sin(i * 1.7) * .07, (i - 1.5) * .16, i, (i % 2 - .5) * .45, 1); blades.push(paint(g, (x, y) => new THREE.Color(1, 1, 1).multiplyScalar(lerp(.7, 1.2, y)))); }
  const g = merge(blades); { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * .25, 1, n.getZ(i) * .25); } const im = new THREE.InstancedMesh(g, mat({ sway: .22, rim: 0, flatShading: false }), n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), c = new THREE.Color(); im.receiveShadow = true;
  const fg = paint(at(new THREE.OctahedronGeometry(.075), 0, .46, 0), 0xffffff), fm = new THREE.InstancedMesh(fg, mat({ sway: .22, emissive: 0x222222 }), Math.ceil(n * fl)); let k = 0, f = 0;
  for (let t = 0; t < n * 6 && k < n; t++) { const a = r() * 6.2832, q = Math.sqrt(r()) * .95, e = edge(a) * q, x = Math.cos(a) * e, z = Math.sin(a) * e; if (avoid && avoid(x, z)) continue; const patch = isl.userData.ns.noise(x * .16, z * .16); if (patch < -.35 + r() * .5) continue; const s = h * (.7 + r() * .9) * (1 + patch * .5);
    M.compose(V(x, H(x, z) - .03, z), Q.setFromEuler(new THREE.Euler(0, r() * 6, 0)), V(1 + r() * .5, s, 1 + r() * .5)); im.setMatrixAt(k, M); im.setColorAt(k++, c.set(cols[0]).lerp(C(cols[1]), r()));
    if (f < fm.count && r() < fl * 1.6 && patch > .05) { M.compose(V(x + .1, H(x, z), z), Q, V(1, 1, 1)); fm.setMatrixAt(f, M); fm.setColorAt(f++, c.set(flowers[Math.floor(r() * flowers.length)])); } }
  im.count = k; fm.count = f; im.onBeforeRender = () => { im.count = Math.ceil(k * LOD.grass); }; const G = new THREE.Group(); G.add(im, fm); return G;
}
export function tree(seed, leaf, { h = 5, trunk = 0x6a4a4a, w = 1, lod = 1 } = {}) {
  const r = rng(seed), parts = [], L = []; let x = 0, z = 0, y = 0, rad = .3 * h / 5; const lean = (r() - .5) * .5, la = r() * 6;
  for (let i = 0; i < 4; i++) { const l = h * .17, nx = x + Math.cos(la) * lean * l * (1 + i * .4), nz = z + Math.sin(la) * lean * l * (1 + i * .4), g = new THREE.CylinderGeometry(rad * .78, rad, l * 1.12, 6); jit(g, .05, i + seed); const d = V(nx - x, l, nz - z); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())); g.translate((x + nx) / 2, y + l / 2, (z + nz) / 2); parts.push(paint(g, mixc(trunk, 0x2a1a2a, .25 * r()))); x = nx; z = nz; y += l; rad *= .78; }
  const top = C(leaf[0]), bot = C(leaf[1]), blobs = [[0, .1, 0, 1.25], [1, -.25, .25, .9], [-.85, -.15, .55, .95], [.1, -.3, -1, .85], [.25, .75, .1, .85], [-.5, .4, -.5, .7]];
  for (const [bx, by, bz, bs] of blobs) { const s = bs * h * .23 * w * (.9 + r() * .25), g = jit(new THREE.IcosahedronGeometry(1, lod), .3, seed + bx * 7); at(g, x + bx * h * .22 * w, y + by * h * .22 + s * .4, z + bz * h * .22 * w, r() * 3, r() * 3, 0, [s, s * .8, s]); L.push(paint(g, (a, b) => bot.clone().lerp(top, clamp((b - y + h * .14) / (h * .42) + (r() - .5) * .16)))); }
  return merge([...parts, ...L]);
}
export const rockGeo = (seed, s, cols) => { const r = rng(seed); return paint(at(jit(new THREE.IcosahedronGeometry(1, 1), .55, seed), 0, 0, 0, r() * 3, r() * 3, 0, [s * (1 + r() * .5), s * (.6 + r() * .5), s]), (x, y) => mixc(cols[1], cols[0], .5 + y / s * .5 + (r() - .5) * .25)); };
export function arch(seed, col, { r = 3, h = 3.2, w = .9, missing = .12 } = {}) {
  const R = rng(seed), p = [], c = () => mixc(col[0], col[1], R());
  for (const s of [-1, 1]) for (let i = 0; i < Math.round(h / .75); i++) p.push(at(box(w * (1.08 - i * .01), .72, w * 1.05, c(), .09, seed + i), s * r + (R() - .5) * .06, .36 + i * .75, (R() - .5) * .06, 0, (R() - .5) * .1, 0));
  const n = Math.round(r * 3.4); for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI; if (R() < missing && i > n * .5) continue; p.push(at(box(w * .92, Math.PI * r / n * .95, w, c(), .08, seed + 50 + i), Math.cos(a) * r, h + Math.sin(a) * r, 0, 0, 0, a)); }
  for (const s of [-1, 1]) p.push(at(box(w * 1.5, .32, w * 1.5, c(), .06, seed), s * r, .12, 0), at(box(w * 1.35, .26, w * 1.4, c(), .05, seed + 2), s * r, h - .05, 0)); return merge(p);
}
export function stele(col, seed = 1, lines = 6) {
  const g = new THREE.Group(), r = rng(seed), b = jit(new THREE.BoxGeometry(1.5, 2.7, .42, 3, 5, 1), .07, seed), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - (y + 1.35) * .07)); if (y > 1.2) p.setY(i, y - Math.abs(p.getX(i)) * .45 + (r() - .5) * .1); } b.translate(0, 1.3, 0);
  g.add(mesh(merge([paint(b, (x, y) => mixc(col[0], col[1], r() * .5 + (y < .5 ? .4 : 0))), at(box(2.1, .3, 1, col[1], .08, 4), 0, .1, 0)]), mat({ rim: .5 })));
  const L = []; for (let i = 0; i < lines; i++) { let x = -.48; while (x < .42) { const w = .05 + r() * .15; const q = new THREE.PlaneGeometry(w, .045 + (r() > .7 ? .06 : 0)); q.translate(x + w / 2, 2.02 - i * .215, .245); L.push(q); x += w + .045; } }
  g.add(new THREE.Mesh(merge(L), glow(0xffd27a, 2.6))); return g;
}
export function revFall(h, w, col, k = 1) {
  const g = new THREE.PlaneGeometry(w, h, 10, 40); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) / w * 2.4) * .5 + Math.pow(clamp(.5 - p.getY(i) / h), 2) * h * .16);
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, c: { value: C(col) }, k: { value: k }, asp: { value: V(w, h, 0) } },
    vertexShader: `varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `${STILL} varying vec2 u; uniform vec3 c,asp; uniform float k,uTime; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
     void main(){ float x=u.x*asp.x, y=u.y*asp.y-uTime*7.; float s=n(vec2(x*3.5,y*.22))*.6+n(vec2(x*9.,y*.45))*.4; s=smoothstep(.3,.8,s); float e=smoothstep(0.,.16,u.x)*smoothstep(1.,.84,u.x); float a=(.28+.72*s)*e*smoothstep(0.,.35,u.y)*smoothstep(1.,.985,u.y); gl_FragColor=vec4(still(c*(.75+.65*s)*k,60.,.5),a*.82);}` }));
}

// ---------- characters ----------
const GOLD = 0xe8b45a;
export function weapon(kind, tint = 0xf2e6c8) {
  const g = new THREE.Group(), met = mat({ rim: 1, metalness: .55, roughness: .35 }), P = [];
  const hand = (len, w, c = tint) => shapeGeo([[-w * .5, 0], [w * .5, 0], [w * .62, len * .2], [w * .42, len * .62], [w * 1.25, len * .7], [0, len], [-w * 1.25, len * .7], [-w * .42, len * .62], [-w * .62, len * .2]], .022, c, [[0, len * .13, w * .27]]);
  if (kind === 'sword') { P.push(at(hand(1.5, .17), 0, .12, 0), cyl(.028, .032, .42, 6, 0x3a2a34), at(paint(new THREE.TorusGeometry(.12, .026, 5, 12), GOLD), 0, .2, 0), at(cyl(.055, .055, .05, 8, GOLD), 0, -.23, 0)); }
  if (kind === 'minute' || kind === 'hour') { const m = kind === 'minute'; P.push(at(hand(m ? .98 : .7, m ? .11 : .19), 0, .1, 0), cyl(.024, .028, .26, 6, 0x3a2a34), at(paint(new THREE.TorusGeometry(.08, .02, 5, 10), GOLD), 0, .13, 0)); }
  if (kind === 'scythe') { P.push(at(cyl(.026, .03, 2.15, 6, 0x4a3440), 0, .25, 0)); const b = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * 1.75; b.push([Math.sin(a) * .98, Math.cos(a) * .7 - .7]); } for (let i = 12; i >= 0; i--) { const a = i / 12 * 1.75; b.push([Math.sin(a) * .98 - .02 * i / 12, Math.cos(a) * .7 - .7 - .2 * Math.sin(Math.min(1, (12 - i) / 11) * 1.57) - .02]); } P.push(at(shapeGeo(b, .02, tint), 0, 1.36, 0), at(cyl(.21, .21, .05, 14, GOLD), 0, -.86, 0, Math.PI / 2), at(cyl(.13, .13, .07, 12, 0xfff0c8), 0, -.86, 0, Math.PI / 2), at(paint(new THREE.TorusGeometry(.1, .024, 5, 10), GOLD), 0, 1.3, 0)); }
  const m = mesh(merge(P), met); g.add(m); return g;
}
export const POSES = {
  idle: { wr: 2.35, ar: [.25, 0, -.28], er: .35, al: [.05, 0, .2], el: .3, lr: .06, ll: -.08, kr: 0, kl: .05, t: [0, 0, 0], h: [0, 0, 0] },
  gaze: { wr: 2.45, ar: [.3, 0, -.34], er: .3, al: [.1, 0, .28], el: .25, lr: .22, ll: -.16, kr: .12, kl: .1, t: [-.03, .1, 0], h: [-.22, -.12, 0] },
  run: { wr: 1.9, ar: [-1.0, 0, -.35], er: 1, al: [1.1, 0, .3], el: 1.2, lr: -.8, ll: .9, kr: 1.4, kl: .35, t: [.38, 0, 0], h: [-.25, 0, 0] },
  slash: { ar: [1.45, .5, -.5], er: .15, al: [-.7, 0, .7], el: .6, lr: -.55, ll: .85, kr: .25, kl: .75, t: [.25, .55, 0], h: [-.1, -.45, 0] },
  raise: { wr: 2.75, ar: [2.7, 0, -.35], er: .35, al: [.4, 0, .7], el: .7, lr: -.4, ll: .55, kr: .2, kl: .3, t: [-.1, -.3, 0], h: [-.05, .3, 0] },
  leap: { ar: [2.2, 0, -.7], er: .3, al: [-.2, 0, 1.2], el: .4, lr: -.5, ll: 1.05, kr: .85, kl: 1.3, t: [.2, 0, .05], h: [-.3, 0, 0] },
  guard: { ar: [1.15, -.4, -.1], er: .8, al: [.95, .3, .1], el: 1.0, lr: -.35, ll: .4, kr: .1, kl: .45, t: [.12, .3, 0], h: [-.05, -.3, 0] },
  glide: { ar: [1.5, 0, -1.25], er: .1, al: [1.5, 0, 1.25], el: .1, lr: -.35, ll: -.55, kr: .45, kl: .7, t: [.75, 0, 0], h: [-.65, 0, 0] },
  sit: { ar: [.6, 0, -.1], er: .5, al: [.6, 0, .1], el: .5, lr: 1.5, ll: 1.35, kr: 1.4, kl: 1.2, t: [-.05, 0, 0], h: [.25, 0, 0] },
};
export function capeGeo({ w = 1, len = 1.22, wind = [0, .25], wave = .06, torn = .5, seed = 1, spread = 1, col = [0x0f6b6e, 0x0a3f4c], trim = GOLD, phase = 0 } = {}) {
  const nu = 22, nv = 16, r = rng(seed), hem = Array.from({ length: nu + 1 }, (_, i) => 1 - torn * (i % 2 ? .06 + r() * .16 : r() * .05)), pos = [], idx = [], cen = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, v = j / nv * hem[i], a = u * lerp(2.35, 1.75 * spread, smooth(0, .4, v)), rad = lerp(.17, .31, smooth(0, .16, v)) + v * v * .26 * w + v * .06 + Math.cos(u * 15 + phase) * .034 * v * (1.2 - Math.abs(u) * .4);
    const k = Math.pow(v, 1.6); pos.push(Math.sin(a) * rad * w * (1 + (spread - 1) * v * .5) + wind[0] * k + Math.sin(v * 7 + phase + u * 2) * wave * k, 1.36 - v * len * (1 - Math.min(.42, Math.hypot(...wind) * .3) * v) + Math.sin(v * 5.5 + phase + u * 3) * wave * k, -Math.cos(a) * rad - wind[1] * k + Math.cos(v * 6 + u * 4 + phase) * wave * 1.2 * k); }
  const W = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * W + i; idx.push(q, q + 1, q + W, q + 1, q + W + 1, q + W); cen.push(j / nv, j / nv); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); let f = 0; const a = C(col[0]), b = C(col[1]), rr = rng(4);
  const body = paint(g, () => { const v = cen[f++]; return a.clone().lerp(b, clamp(v * .9 + (rr() - .5) * .14)); });
  // luminous hem = health
  const hp = []; const push = (j, i) => { const q = (j * W + i) * 3; return [pos[q], pos[q + 1], pos[q + 2]]; }; const strip = (j0, d) => { for (let i = 0; i < nu; i++) { const A = push(j0, i), B = push(j0, i + 1), c2 = push(j0 + 1, i), D = push(j0 + 1, i + 1); const m = (P, Q) => P.map((x, n) => lerp(x, Q[n], d)); const o = (P) => { const L = Math.hypot(P[0], P[2]) || 1; return [P[0] * (1 + .012 / L), P[1], P[2] * (1 + .012 / L)]; }; const a1 = o(A), b1 = o(B), c1 = o(m(A, c2)), d1 = o(m(B, D)); hp.push(...a1, ...c1, ...b1, ...b1, ...c1, ...d1); } }; strip(nv - 2, .5); strip(nv - 4, .22);
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); return { body, hem: hg };
}
export function traveler(o = {}) {
  const { pose = 'idle', kind = 'sword', cape = {}, ghost = null, cloth = [0x0f6b6e, 0x0a3f4c], eye = 0xffdc8a, eyeK = 4, hemK = 2.4, hemCol = GOLD, tunic = 0x3a3148, hemOn = true } = o;
  const p = typeof pose === 'string' ? POSES[pose] : pose, g = new THREE.Group(), M = ghost ? ghostMat(ghost, 1.15) : mat({ rim: .55, side: THREE.DoubleSide }), gm = (q) => { const z = mesh(q, M, !ghost); z.castShadow = !ghost; return z; };
  const j = (x, y, z, par, r = [0, 0, 0]) => { const n = new THREE.Group(); n.position.set(x, y, z); n.rotation.set(...r); par.add(n); return n; };
  const root = j(0, 0, 0, g), hip = j(0, .72, 0, root), dk = C(tunic).multiplyScalar(.6), leather = 0x6a4636;
  const leg = (s, a, k) => { const h = j(s * .11, 0, 0, hip, [-a, 0, 0]); h.add(gm(at(cyl(.085, .07, .36, 6, dk), 0, -.17, 0))); const n = j(0, -.35, 0, h, [k, 0, 0]); n.add(gm(merge([at(cyl(.075, .06, .3, 6, leather), 0, -.13, 0), at(cyl(.088, .088, .05, 6, GOLD), 0, -.02, 0), at(box(.13, .1, .25, C(leather).multiplyScalar(.75), .01), 0, -.32, .045)]))); return h; };
  leg(-1, p.lr, p.kr); leg(1, p.ll, p.kl);
  const tor = j(0, 0, 0, hip, p.t); const skirt = cyl(.17, .3, .42, 9, tunic, .02);
  tor.add(gm(merge([at(cyl(.17, .19, .52, 8, tunic, .015), 0, .3, 0), at(skirt, 0, -.05, 0), at(cyl(.205, .205, .07, 8, leather), 0, .1, 0), at(cyl(.06, .06, .05, 10, GOLD), 0, .1, .205, Math.PI / 2), at(cyl(.24, .19, .13, 9, cloth[0], .02), 0, .55, 0)])));
  const arm = (s, r, e) => { const a = j(s * .22, .5, 0, tor, [-r[0], r[1], r[2]]); a.add(gm(merge([at(cyl(.065, .055, .3, 6, tunic), 0, -.13, 0), at(paint(new THREE.IcosahedronGeometry(.1, 0), cloth[0]), 0, .02, 0)]))); const n = j(0, -.28, 0, a, [-e, 0, 0]); n.add(gm(merge([at(cyl(.05, .062, .24, 6, leather), 0, -.1, 0), at(paint(new THREE.IcosahedronGeometry(.062, 0), 0x2a2230), 0, -.25, 0)]))); return j(0, -.26, .01, n, [p.wr ?? Math.PI * .5, 0, 0]); };
  const hr = arm(-1, p.ar, p.er), hl = arm(1, p.al, p.el);
  const put = (k, h) => { const w = weapon(k); if (ghost) w.traverse((q) => { if (q.isMesh) { q.material = M; q.castShadow = false; } }); h.add(w); return w; };
  if (kind === 'dual') { put('minute', hr); put('hour', hl); } else if (kind) put(kind, hr);
  const hd = j(0, .62, 0, tor, p.h);
  // hood: profile swept, open at front, peaked at back
  const hp = [], hi = [], nu = 14, nv = 9; for (let b = 0; b <= nv; b++) for (let a = 0; a <= nu; a++) { const t = (a / nu * 2 - 1) * lerp(2.45, 2.62, b / nv), v = b / nv, y = v * .47 - .06, r0 = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, v - .28) / .74, 2.2))) * .245 + .012, back = Math.cos(t) * .5 + .5; hp.push(Math.sin(t) * r0 * .96, y + back * v * .04 - (1 - back) * v * .02, -Math.cos(t) * r0 * 1.06 - back * v * v * .15 + (1 - back) * .055 * Math.sin(v * 3.1)); }
  for (let b = 0; b < nv; b++) for (let a = 0; a < nu; a++) { const q = b * (nu + 1) + a; hi.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1); } const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hg.setIndex(hi); const rr = rng(8), c0 = C(cloth[0]), c1 = C(cloth[1]);
  hd.add(gm(paint(hg, (x, y) => c0.clone().lerp(c1, clamp(.45 - y + (rr() - .5) * .16)))));
  if (!ghost) { const vd = new THREE.Mesh(at(new THREE.IcosahedronGeometry(1, 2), 0, .13, .01, 0, 0, 0, [.185, .2, .185]), new THREE.MeshBasicMaterial({ color: 0x07060c })); hd.add(vd); }
  const eg = merge([-1, 1].map((s) => at(new THREE.SphereGeometry(1, 8, 6), s * .07, .15, .185, 0, 0, s * -.12, [.027, .036, .014]))); hd.add(new THREE.Mesh(eg, glow(ghost ?? eye, ghost ? 3 : eyeK)));
  const cg = capeGeo({ col: cloth, ...cape }), cm = gm(cg.body); const cp = j(0, -.72, 0, tor); cp.add(cm); if (hemOn) cp.add(new THREE.Mesh(cg.hem, glow(ghost ?? hemCol, ghost ? 1.8 : hemK)));
  cp.add(gm(at(cyl(.05, .05, .03, 10, GOLD), 0, 1.31, .215, Math.PI / 2 - .2)));
  g.userData = { hip, tor, hd }; return g;
}
export function rustguard(o = {}) {
  const { pose = 0, col = [0x9c5a38, 0x6e3c30], ver = 0x5f9a8a, eye = 0xff7a3a } = o, g = new THREE.Group(), M = mat({ rim: .8, metalness: .35, roughness: .6, cut: true }), r = rng(o.seed ?? 3), P = [], c = () => mixc(col[0], col[1], r());
  for (const s of [-1, 1]) P.push(at(cyl(.2, .28, .8, 7, c(), .03), s * .36, .45, s * .1 * pose, s * .18 * pose), at(box(.44, .22, .7, c(), .04), s * .36, .1, .08 + s * .1 * pose), at(gearGeo(.26, 9, .1, 4, ver), s * .36, .86, .22));
  P.push(at(cyl(.72, .5, 1.15, 9, c(), .05), 0, 1.55, 0), at(cyl(.5, .58, .3, 9, col[1]), 0, .95, 0), at(cyl(.76, .74, .14, 9, ver, .02), 0, 2.08, 0), at(gearGeo(.42, 12, .1, 5, 0xc89a4a), 0, 1.55, .68, -.12), at(cyl(.3, .4, .5, 7, c(), .03), 0, 2.42, .06), at(cyl(.02, .3, .26, 7, ver), 0, 2.78, .06));
  for (const s of [-1, 1]) P.push(at(gearGeo(.5, 11, .3, 5, s > 0 ? ver : col[0]), s * .88, 2.02, 0, 0, Math.PI / 2), at(cyl(.17, .2, .72, 7, c()), s * .96, 1.62, .16, -.5));
  P.push(at(cyl(.15, .21, .62, 7, c()), -.96, 1.28, .5, -1.3), at(cyl(.15, .21, .62, 7, c()), .96, 1.28, .5, -1.3)); g.add(mesh(merge(P), M));
  g.add(new THREE.Mesh(at(new THREE.BoxGeometry(.36, .055, .05), 0, 2.45, .42), glow(eye, 5))); 
  const sh = new THREE.Group(); sh.add(mesh(merge([at(cyl(.98, .98, .13, 14, col[0], .02), 0, 0, 0, Math.PI / 2), at(paint(new THREE.TorusGeometry(.95, .1, 5, 14), ver), 0, 0, .05), at(cyl(.16, .16, .24, 8, 0xc89a4a), 0, 0, .1, Math.PI / 2)]), M)); const t = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; t.push(at(new THREE.BoxGeometry(i % 3 ? .05 : .08, i % 3 ? .13 : .22, .03), Math.cos(a) * .72, Math.sin(a) * .72, .09, 0, 0, a - 1.5708)); } t.push(at(new THREE.BoxGeometry(.05, .5, .03), .12, .2, .1, 0, 0, -.6), at(new THREE.BoxGeometry(.05, .36, .03), -.13, .06, .1, 0, 0, 1.2)); sh.add(new THREE.Mesh(merge(t), glow(eye, 1.7))); sh.scale.setScalar(.86); sh.position.set(o.sx ?? .95, 1.3, o.sz ?? .85); sh.rotation.y = o.sr ?? .45; g.add(sh);
  const hb = new THREE.Group(); hb.add(mesh(merge([cyl(.05, .05, 3.5, 6, 0x4a3038), at(shapeGeo([[0, -.4], [.6, -.62], [.78, 0], [.6, .55], [0, .34]], .05, 0xd8c0a0), .03, 1.35, 0), at(cyl(0, .09, .5, 5, 0xd8c0a0), 0, 1.95, 0)]), M)); hb.position.set(-1, 1.45, .8); hb.rotation.set(o.hx ?? .25, 0, o.hz ?? .12); g.add(hb); return g;
}
export function timeEater(o = {}) {
  const g = new THREE.Group(), r = rng(o.seed ?? 6), M = mat({ rim: 2.2, side: THREE.DoubleSide, roughness: .7, cut: true }), nu = 26, nv = 18, pos = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) { const v = j / nv, a = i / nu * 6.2832, rad = (Math.sin(Math.min(1, v * 2.3) * 1.57) * .95 + v * v * .8) * (1 + .12 * Math.cos(a * 7) * v), tail = v > .55 ? (i % 2 ? .1 : -.7 - r() * .8) * (v - .55) * 2.4 : 0; pos.push(Math.cos(a) * rad + Math.sin(v * 5) * .35 * v, 3.2 - v * 3.2 + tail, Math.sin(a) * rad * .85 - v * v * 1.5 + Math.cos(v * 6 + a) * .1); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * nu + i, b = j * nu + (i + 1) % nu; idx.push(a, b, a + nu, b, b + nu, a + nu); } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setIndex(idx);
  g.add(mesh(paint(b, (x, y) => mixc(0x120a24, 0x4a2a78, clamp(.55 - y * .16) + (r() - .5) * .16)), M));
  const face = new THREE.Group(); face.position.set(0, 2.45, .78); face.rotation.x = .12; face.add(mesh(merge([paint(new THREE.TorusGeometry(.6, .09, 5, 16), 0xd8c49a), paint(new THREE.TorusGeometry(.3, .035, 4, 12), 0x9a7a5a)]), mat({ rim: 1, metalness: .4 }))); const T = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; T.push(at(paint(new THREE.ConeGeometry(.075, .3, 4), 0xf6ead0), Math.cos(a) * .47, Math.sin(a) * .47, .05, 0, 0, a + 1.5708)); } face.add(mesh(merge(T), mat({ rim: 1 }))); face.add(new THREE.Mesh(new THREE.CircleGeometry(.56, 20), new THREE.MeshBasicMaterial({ color: 0x05030a }))); const ey = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8), glow(o.eye ?? 0xc070ff, 5)); ey.position.z = .05; face.add(ey); g.add(face);
  for (const s of [-1, 1]) { const A = []; let x = s * .75, y = 2.1, z = .2; for (let i = 0; i < 7; i++) { const nx = x + s * (.42 - i * .07), ny = y + (i < 3 ? .22 : -.38), nz = z + .3, d = V(nx - x, ny - y, nz - z), q = new THREE.CylinderGeometry(.1 - i * .009, .12 - i * .009, d.length() * 1.1, 5); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), d.normalize())); q.translate((x + nx) / 2, (y + ny) / 2, (z + nz) / 2); A.push(paint(q, 0x24143e)); x = nx; y = ny; z = nz; } for (let f = -1; f <= 1; f++) A.push(at(paint(new THREE.ConeGeometry(.045, .7, 4), 0xd8c49a), x + f * .13, y - .25, z + .12, 2.7, 0, f * .3)); const m = mesh(merge(A).translate(s * -.75, -2.1, -.2), M); m.position.set(s * .75, 2.1, .2); g.add(m); } return g;
}
export function slashArc(col, { r = 1.6, a0 = -1.2, a1 = 1.4, w = .5, k = 2.5 } = {}) {
  const n = 28, p = [], u = []; for (let i = 0; i < n; i++) for (const [s, q] of [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]) { const t = (i + s) / n, a = lerp(a0, a1, t), W = w * Math.sin(t * Math.PI * .92 + .1) ** .8, R = r - (q ? W : 0); p.push(Math.sin(a) * R, 0, Math.cos(a) * R); u.push(t, q); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: C(col).multiplyScalar(k) } }, vertexShader: `varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec2 u; uniform vec3 c; void main(){ float a=pow(1.-u.y,1.6)*pow(u.x,1.3); gl_FragColor=vec4(c*(.5+pow(1.-u.y,6.)*1.5),a); }` }));
}
export function sparkle(n, spread, col, { seed = 1, s = .05, k = 3, c = [0, 0, 0], geo = 'octa' } = {}) { const r = rng(seed), g = geo === 'octa' ? new THREE.OctahedronGeometry(1) : new THREE.TetrahedronGeometry(1), im = new THREE.InstancedMesh(g, glow(col, k), n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(); for (let i = 0; i < n; i++) { const q = s * (.3 + r() * r() * 1.6); M.compose(V(c[0] + (r() - .5) * spread[0], c[1] + (r() - .5) * spread[1], c[2] + (r() - .5) * spread[2]), Q.setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)), V(q, q * 1.5, q)); im.setMatrixAt(i, M); } im.frustumCulled = false; return im; }

export { THREE, V, C };
