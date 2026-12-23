// Rendering upgrade: post-processing (god rays, bloom, grading), PBR helpers, water shader,
// noise-displaced clouds, instanced foliage, GPU particles, volumetric light cones.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { Pass, FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Sky } from "three/addons/objects/Sky.js";
import { rng } from "./lib.js";

export const U = { time: { value: 0 } };   // shared time uniform for every animated shader

// ------------------------------------------------------------------ GLSL noise (simplex 3D + fbm)
export const NOISE = /* glsl */ `
vec4 _perm(vec4 x){ return mod(((x*34.0)+1.0)*x, 289.0); }
vec4 _tis(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0); const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy)); vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz); vec3 l = 1.0 - g; vec3 i1 = min(g.xyz, l.zxy); vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx; vec3 x2 = x0 - i2 + C.yyy; vec3 x3 = x0 - D.yyy;
  i = mod(i, 289.0);
  vec4 p = _perm(_perm(_perm(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 1.0/7.0; vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z); vec4 x_ = floor(j * ns.z); vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy; vec4 y = y_ * ns.x + ns.yyyy; vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy); vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0; vec4 s1 = floor(b1)*2.0 + 1.0; vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy; vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x); vec3 p1 = vec3(a0.zw, h.y); vec3 p2 = vec3(a1.xy, h.z); vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = _tis(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0); m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}
float fbm3(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a * snoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
float hash2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(hash2(i), hash2(i+vec2(1,0)), u.x), mix(hash2(i+vec2(0,1)), hash2(i+vec2(1,1)), u.x), u.y); }
float fbm2(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a * vnoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }
`;

// ------------------------------------------------------------------ CPU noise (ridged fbm for terrain)
const _p = new Uint8Array(512); { const R = rng(99); const a = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } for (let i = 0; i < 512; i++) _p[i] = a[i & 255]; }
function _g(h, x, y) { const u = (h & 1) ? x : -x, v = (h & 2) ? y : -y; return (h & 4) ? u + v * 0.5 : u * 0.5 + v; }
export function perlin2(x, y) {
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255; x -= Math.floor(x); y -= Math.floor(y);
  const u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10);
  const a = _p[X] + Y, b = _p[X + 1] + Y;
  const l1 = _g(_p[a], x, y) + u * (_g(_p[b], x - 1, y) - _g(_p[a], x, y));
  const l2 = _g(_p[a + 1], x, y - 1) + u * (_g(_p[b + 1], x - 1, y - 1) - _g(_p[a + 1], x, y - 1));
  return l1 + v * (l2 - l1);
}
export function ridged(x, y, oct = 6) {
  let s = 0, a = 0.5, f = 1, w = 1;
  for (let i = 0; i < oct; i++) { let n = 1 - Math.abs(perlin2(x * f, y * f)); n *= n; n *= w; w = Math.min(1, Math.max(0, n * 1.6)); s += n * a; f *= 2.07; a *= 0.5; }
  return s;
}
export function fbmCPU(x, y, oct = 5) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * perlin2(x * f, y * f); f *= 2.03; a *= 0.5; } return s; }

// ------------------------------------------------------------------ procedural PBR texture sets
function cv(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
// height canvas -> tangent-space normal map (Sobel)
export function heightToNormal(hc, strength = 2) {
  const w = hc.width, h = hc.height, src = hc.getContext("2d").getImageData(0, 0, w, h).data;
  const out = cv(w, h), oc = out.getContext("2d"), im = oc.createImageData(w, h), d = im.data;
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x - 1, y) + H(x - 1, y + 1));
    const dy = (H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x, y - 1) + H(x + 1, y - 1));
    let nx = -dx * strength, ny = dy * strength, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * w + x) * 4; d[i] = (nx * 0.5 + 0.5) * 255; d[i + 1] = (ny * 0.5 + 0.5) * 255; d[i + 2] = (nz * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  oc.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(out); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function tex(c, srgb = false) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }

// Facade with 4x4 window cells: albedo + roughness + normal + emissive (lit rooms)
export function facadeSet(wall, glass, frame, seed = 1, cells = 4, cs = 224) {
  const S = cells * cs, R = rng(seed * 31 + 7);
  const A = cv(S, S), Rg = cv(S, S), Hh = cv(S, S), E = cv(S, S);
  const a = A.getContext("2d"), r = Rg.getContext("2d"), h = Hh.getContext("2d"), e = E.getContext("2d");
  a.fillStyle = wall; a.fillRect(0, 0, S, S);
  r.fillStyle = "#d8d8d8"; r.fillRect(0, 0, S, S);
  h.fillStyle = "#808080"; h.fillRect(0, 0, S, S);
  e.fillStyle = "#000"; e.fillRect(0, 0, S, S);
  // bricks / plaster grain
  const bh = cs / 14, bw = bh * 2.4;
  for (let y = 0, row = 0; y < S; y += bh, row++) for (let x = -(row % 2) * bw / 2; x < S; x += bw) {
    const v = (R() - 0.5) * 0.09; a.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; a.fillRect(x + 1, y + 1, bw - 2, bh - 2);
    h.fillStyle = `rgb(${140 + R() * 20 | 0},0,0)`; h.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3);
    r.fillStyle = `rgb(${200 + R() * 40 | 0},0,0)`; r.fillRect(x + 1, y + 1, bw - 2, bh - 2);
  }
  h.fillStyle = "rgba(60,60,60,1)"; for (let y = 0; y < S; y += bh) h.fillRect(0, y, S, 1.2);
  for (let i = 0; i < 2000; i++) { a.fillStyle = `rgba(0,0,0,${R() * 0.05})`; a.fillRect(R() * S, R() * S, 2 + R() * 3, 2 + R() * 3); }
  for (let cy = 0; cy < cells; cy++) for (let cx = 0; cx < cells; cx++) {
    const ox = cx * cs, oy = cy * cs, x0 = ox + cs * 0.2, y0 = oy + cs * 0.2, w = cs * 0.6, hh = cs * 0.6, f = cs * 0.035;
    // frame
    a.fillStyle = frame; a.fillRect(x0 - f, y0 - f, w + 2 * f, hh + 2 * f);
    h.fillStyle = "#c0c0c0"; h.fillRect(x0 - f, y0 - f, w + 2 * f, hh + 2 * f);
    r.fillStyle = "#707070"; r.fillRect(x0 - f, y0 - f, w + 2 * f, hh + 2 * f);
    // glass (recessed, glossy)
    const lit = R() < 0.22, curtain = R() < 0.35;
    const g = a.createLinearGradient(x0, y0, x0 + w, y0 + hh); g.addColorStop(0, glass[0]); g.addColorStop(1, glass[1]);
    a.fillStyle = g; a.fillRect(x0, y0, w, hh);
    if (curtain) { a.fillStyle = "rgba(240,225,200,0.55)"; a.fillRect(x0, y0, w * 0.22, hh); a.fillRect(x0 + w * 0.78, y0, w * 0.22, hh); }
    a.fillStyle = "rgba(255,255,255,0.16)"; a.beginPath(); a.moveTo(x0, y0 + hh * 0.6); a.lineTo(x0 + w * 0.5, y0); a.lineTo(x0 + w * 0.7, y0); a.lineTo(x0, y0 + hh); a.fill();
    h.fillStyle = "#303030"; h.fillRect(x0, y0, w, hh);
    r.fillStyle = "#101010"; r.fillRect(x0, y0, w, hh);
    if (lit) { const eg = e.createRadialGradient(x0 + w / 2, y0 + hh * 0.7, 2, x0 + w / 2, y0 + hh * 0.6, w * 0.8); eg.addColorStop(0, "#ffd9a0"); eg.addColorStop(1, "#7a4a18"); e.fillStyle = eg; e.fillRect(x0, y0, w, hh); }
    // mullions
    a.fillStyle = frame; a.fillRect(x0 + w / 2 - f / 2, y0, f, hh); a.fillRect(x0, y0 + hh * 0.55, w, f);
    h.fillStyle = "#b0b0b0"; h.fillRect(x0 + w / 2 - f / 2, y0, f, hh); h.fillRect(x0, y0 + hh * 0.55, w, f);
    e.fillStyle = "#000"; e.fillRect(x0 + w / 2 - f / 2, y0, f, hh); e.fillRect(x0, y0 + hh * 0.55, w, f);
    // sill
    a.fillStyle = "rgba(255,255,255,0.4)"; a.fillRect(x0 - 1.5 * f, y0 + hh + f, w + 3 * f, f * 1.5);
    h.fillStyle = "#e0e0e0"; h.fillRect(x0 - 1.5 * f, y0 + hh + f, w + 3 * f, f * 1.5);
    // grime streak under sill
    const sg = a.createLinearGradient(0, y0 + hh + 2.5 * f, 0, y0 + hh + cs * 0.3); sg.addColorStop(0, "rgba(0,0,0,0.12)"); sg.addColorStop(1, "rgba(0,0,0,0)");
    a.fillStyle = sg; a.fillRect(x0, y0 + hh + 2.5 * f, w, cs * 0.3);
  }
  // roughness -> green channel too (three reads G)
  const rd = r.getImageData(0, 0, S, S); for (let i = 0; i < rd.data.length; i += 4) { rd.data[i + 1] = rd.data[i]; rd.data[i + 2] = rd.data[i]; } r.putImageData(rd, 0, 0);
  return { map: tex(A, true), roughnessMap: tex(Rg), normalMap: heightToNormal(Hh, 2.2), emissiveMap: tex(E, true) };
}

// generic grain normal map (asphalt, concrete, plaster)
let _grain = null;
export function grainNormal() {
  if (_grain) return _grain;
  const c = cv(512, 512), x = c.getContext("2d"), R = rng(5);
  x.fillStyle = "#808080"; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26000; i++) { const v = 90 + R() * 80 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(R() * 512, R() * 512, 1 + R() * 2.5, 1 + R() * 2.5); }
  for (let i = 0; i < 40; i++) { x.strokeStyle = "rgba(40,40,40,0.5)"; x.lineWidth = 1; x.beginPath(); let px = R() * 512, py = R() * 512; x.moveTo(px, py); for (let k = 0; k < 8; k++) { px += (R() - 0.5) * 40; py += (R() - 0.5) * 40; x.lineTo(px, py); } x.stroke(); }
  _grain = heightToNormal(c, 1.4); return _grain;
}

export function grainRep(rx, ry) { const t = grainNormal().clone(); t.repeat.set(rx, ry); t.needsUpdate = true; return t; }

// ------------------------------------------------------------------ PBR: environment maps
export function skyEnv(R, sunDir, opts = {}) {
  const s = new THREE.Scene(); const sky = new Sky(); sky.scale.setScalar(1000); s.add(sky);
  const u = sky.material.uniforms; u.turbidity.value = opts.turbidity ?? 2; u.rayleigh.value = opts.rayleigh ?? 2.2;
  u.mieCoefficient.value = opts.mie ?? 0.004; u.mieDirectionalG.value = 0.8; u.sunPosition.value.copy(sunDir);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshBasicMaterial({ color: opts.ground ?? 0x5a5f55 })); g.rotation.x = -Math.PI / 2; g.position.y = -5; s.add(g);
  const pm = new THREE.PMREMGenerator(R); const t = pm.fromScene(s, 0.03, 0.1, 5000).texture; pm.dispose(); return t;
}
export function roomEnv(R) { const pm = new THREE.PMREMGenerator(R); const t = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); return t; }

// fabric / skin upgrades for characters
const _phys = {};
export function physical(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (!_phys[k]) _phys[k] = new THREE.MeshPhysicalMaterial({ color, ...o });
  return _phys[k];
}

// ------------------------------------------------------------------ water shader
export function waterMaterial(o = {}) {
  return new THREE.ShaderMaterial({
    fog: true, transparent: !!o.alpha,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uTime: U.time, uScale: { value: o.scale ?? 0.6 }, uAmp: { value: o.amp ?? 0.55 }, uSun: { value: (o.sun || new THREE.Vector3(0.5, 0.6, 0.3)).clone().normalize() },
      uDeep: { value: new THREE.Color(o.deep ?? 0x0b3a5c) }, uShallow: { value: new THREE.Color(o.shallow ?? 0x2a9db8) },
      uSkyH: { value: new THREE.Color(o.skyH ?? 0xcfe3f2) }, uSkyZ: { value: new THREE.Color(o.skyZ ?? 0x5d8fc7) },
      uSpec: { value: o.spec ?? 6 }, uShin: { value: o.shin ?? 220 }, uAlpha: { value: o.alpha ?? 1 }, uSpeed: { value: o.speed ?? 1 },
    }]),
    vertexShader: /* glsl */ `
      #include <common>
      #include <fog_pars_vertex>
      varying vec3 vW;
      void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uScale, uAmp, uSpec, uShin, uAlpha, uSpeed; uniform vec3 uSun, uDeep, uShallow, uSkyH, uSkyZ;
      #include <common>
      #include <fog_pars_fragment>
      ${NOISE}
      varying vec3 vW;
      vec2 grad(vec2 p){ float e = 0.12; float h = fbm2(p); return vec2(fbm2(p + vec2(e, 0.0)) - h, fbm2(p + vec2(0.0, e)) - h) / e; }
      void main(){
        float t = uTime * uSpeed; vec2 p = vW.xz * uScale;
        vec2 g = grad(p + vec2(t * 0.35, t * 0.21)) * 0.6 + grad(p * 2.7 - vec2(t * 0.5, -t * 0.33)) * 0.4;
        vec3 n = normalize(vec3(-g.x * uAmp, 1.0, -g.y * uAmp));
        vec3 v = normalize(cameraPosition - vW);
        float fres = 0.02 + 0.98 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
        vec3 r = reflect(-v, n);
        vec3 sky = mix(uSkyH, uSkyZ, pow(clamp(r.y, 0.0, 1.0), 0.6));
        float depthMix = 0.55 + 0.45 * fbm2(p * 0.25);
        vec3 body = mix(uShallow, uDeep, depthMix) * (0.35 + 0.65 * max(uSun.y, 0.1));
        float sss = pow(max(dot(v, -uSun), 0.0), 3.0) * 0.15;
        float spec = pow(max(dot(r, uSun), 0.0), uShin) * uSpec + pow(max(dot(r, uSun), 0.0), 18.0) * 0.12;
        vec3 col = mix(body + uShallow * sss, sky, fres) + vec3(1.0, 0.95, 0.85) * spec;
        gl_FragColor = vec4(col, uAlpha);
        #include <fog_fragment>
      }`,
  });
}

// ------------------------------------------------------------------ noise-displaced puffy clouds (instanced)
export function puffMaterial(o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: o.color ?? 0xffffff, roughness: 1, emissive: o.emissive ?? 0x8fa6c4, emissiveIntensity: o.emissiveIntensity ?? 0.1 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.time; sh.uniforms.uAmp = { value: o.amp ?? 0.42 }; sh.uniforms.uFreq = { value: o.freq ?? 1.5 };
    sh.vertexShader = "uniform float uTime, uAmp, uFreq;\n" + NOISE + "\nfloat dispF(vec3 p, vec3 s){ return uAmp * fbm3(p * uFreq + s + vec3(0.0, uTime * 0.03, 0.0)); }\n" + sh.vertexShader
      .replace("#include <beginnormal_vertex>", `
        vec3 seedP = vec3(0.0);
        #ifdef USE_INSTANCING
          seedP = instanceMatrix[3].xyz * 0.0013;
        #endif
        vec3 tA = normalize(cross(normal, abs(normal.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
        vec3 tB = cross(normal, tA);
        float d0 = dispF(normal, seedP);
        vec3 nA = normalize(normal + tA * 0.06), nB = normalize(normal + tB * 0.06);
        vec3 P0 = normal * (1.0 + d0), PA = nA * (1.0 + dispF(nA, seedP)), PB = nB * (1.0 + dispF(nB, seedP));
        vec3 objectNormal = normalize(cross(PA - P0, PB - P0));
        if (dot(objectNormal, normal) < 0.0) objectNormal = -objectNormal;
        objectNormal = normalize(mix(objectNormal, normal, 0.35));
        vec3 dispPos = P0 * length(position);`)
      .replace("#include <begin_vertex>", "vec3 transformed = dispPos;");
  };
  return m;
}
// clusters: [[x,y,z,size], ...] -> InstancedMesh with 3-5 puffs per cluster
export function puffClouds(clusters, o = {}) {
  const R = rng(o.seed ?? 4);
  const items = [];
  for (const [x, y, z, s] of clusters) {
    const n = 3 + Math.floor(R() * 3);
    for (let i = 0; i < n; i++) {
      const k = i === 0 ? 1 : 0.55 + R() * 0.35;
      items.push([x + (R() - 0.5) * s * 1.6, y + (R() - 0.2) * s * 0.35, z + (R() - 0.5) * s * 0.9, s * k, s * k * (0.55 + R() * 0.2), s * k * (0.8 + R() * 0.3)]);
    }
  }
  const geo = new THREE.IcosahedronGeometry(1, o.detail ?? 3);
  const im = new THREE.InstancedMesh(geo, puffMaterial(o), items.length);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion();
  items.forEach(([x, y, z, sx, sy, sz], i) => { q.setFromEuler(new THREE.Euler(0, R() * 6.28, 0)); M.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz)); im.setMatrixAt(i, M); });
  im.castShadow = !!o.shadow; im.receiveShadow = false; im.frustumCulled = false;
  return im;
}

// ------------------------------------------------------------------ instanced foliage with wind
function windify(m, amp, freq) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.time; sh.uniforms.uWind = { value: amp }; sh.uniforms.uWF = { value: freq };
    sh.vertexShader = "uniform float uTime, uWind, uWF;\n" + sh.vertexShader.replace("#include <begin_vertex>", `
      vec3 transformed = position;
      float ph = 0.0;
      #ifdef USE_INSTANCING
        ph = dot(instanceMatrix[3].xyz, vec3(0.031, 0.0, 0.027));
      #endif
      float bend = max(position.y, 0.0); bend *= bend;
      transformed.x += sin(uTime * uWF + ph) * uWind * bend + sin(uTime * uWF * 2.3 + ph * 1.7) * uWind * 0.35 * bend;
      transformed.z += cos(uTime * uWF * 0.8 + ph) * uWind * 0.5 * bend;`);
  };
  return m;
}
// pts: array of [x, z, scale, colorHex]
export function instancedTrees(pts, o = {}) {
  const g = new THREE.Group();
  const trunkG = new THREE.CylinderGeometry(0.08, 0.14, 1, 5).translate(0, 0.5, 0);
  const crownG = new THREE.IcosahedronGeometry(1, o.detail ?? 0); crownG.scale(0.62, 0.9, 0.62); crownG.translate(0, 1.55, 0);
  const coneG = new THREE.ConeGeometry(0.55, 1.6, 6).translate(0, 1.35, 0);
  const tM = new THREE.MeshStandardMaterial({ color: 0x5b4130, roughness: 0.95 });
  const cM = windify(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, flatShading: true }), o.wind ?? 0.04, 1.3);
  const decid = pts.filter((p, i) => i % 3 !== 0), conif = pts.filter((p, i) => i % 3 === 0);
  const trunks = new THREE.InstancedMesh(trunkG, tM, pts.length);
  const crowns = new THREE.InstancedMesh(crownG, cM, decid.length), cones = new THREE.InstancedMesh(coneG, cM, conif.length);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), R = rng(o.seed ?? 8);
  const put = (im, list) => list.forEach(([x, z, s, col], i) => { q.setFromEuler(new THREE.Euler(0, R() * 6.3, 0)); M.compose(new THREE.Vector3(x, o.y ?? 0, z), q, new THREE.Vector3(s * (0.8 + R() * 0.4), s, s * (0.8 + R() * 0.4))); im.setMatrixAt(i, M); if (im !== trunks) im.setColorAt(i, c.setHex(col).offsetHSL((R() - 0.5) * 0.04, (R() - 0.5) * 0.1, (R() - 0.5) * 0.08)); });
  put(trunks, pts); put(crowns, decid); put(cones, conif);
  for (const m of [trunks, crowns, cones]) { m.castShadow = o.shadow ?? true; m.receiveShadow = true; m.frustumCulled = false; g.add(m); }
  return g;
}
// grass blades on rectangles: areas [[x0,x1,z0,z1,y]], density per m²
export function instancedGrass(areas, density = 60, o = {}) {
  const blade = new THREE.BufferGeometry();
  const P = [-0.012, 0, 0, 0.012, 0, 0, -0.009, 0.1, 0.004, 0.009, 0.1, 0.004, -0.005, 0.19, 0.012, 0.005, 0.19, 0.012, 0, 0.26, 0.025];
  blade.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); blade.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]); blade.computeVertexNormals();
  const m = windify(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, side: THREE.DoubleSide }), o.wind ?? 0.6, 2.2);
  let n = 0; for (const [x0, x1, z0, z1] of areas) n += Math.floor((x1 - x0) * (z1 - z0) * density);
  const im = new THREE.InstancedMesh(blade, m, n);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), R = rng(o.seed ?? 12); let i = 0;
  for (const [x0, x1, z0, z1, y] of areas) {
    const k = Math.floor((x1 - x0) * (z1 - z0) * density);
    for (let j = 0; j < k; j++, i++) {
      const s = 0.7 + R() * 0.9;
      q.setFromEuler(new THREE.Euler((R() - 0.5) * 0.4, R() * 6.3, (R() - 0.5) * 0.4));
      M.compose(new THREE.Vector3(x0 + R() * (x1 - x0), y, z0 + R() * (z1 - z0)), q, new THREE.Vector3(s, s * (0.8 + R() * 0.7), s)); im.setMatrixAt(i, M);
      im.setColorAt(i, c.setHSL(0.24 + R() * 0.07, 0.45 + R() * 0.2, 0.28 + R() * 0.16));
    }
  }
  im.receiveShadow = true; im.frustumCulled = false; return im;
}

// ------------------------------------------------------------------ GPU particles (stateless: pure function of time)
const _soft = (() => { const c = cv(64, 64), x = c.getContext("2d"); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.4, "rgba(255,255,255,0.55)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
// mode "burst": set(list of [t0,x,y,z,scale]) each frame; mode "loop": fixed emitter box, particles recycle forever
export class Particles {
  constructor(max, o = {}) {
    this.max = max; this.o = o;
    const g = new THREE.BufferGeometry();
    this.spawn = new Float32Array(max * 4); this.seed = new Float32Array(max * 4);
    const R = rng(o.seed ?? 3); for (let i = 0; i < max * 4; i++) this.seed[i] = R();
    if (o.loop) { const [x0, y0, z0, x1, y1, z1] = o.loop; for (let i = 0; i < max; i++) { this.spawn.set([x0 + R() * (x1 - x0), y0 + R() * (y1 - y0), z0 + R() * (z1 - z0), -R() * (o.life ?? 4)], i * 4); } }
    else for (let i = 0; i < max; i++) this.spawn[i * 4 + 3] = -1e6;
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(max * 3), 3));
    g.setAttribute("aSpawn", new THREE.BufferAttribute(this.spawn, 4)); g.setAttribute("aSeed", new THREE.BufferAttribute(this.seed, 4));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false,
      uniforms: {
        uTime: U.time, uLife: { value: o.life ?? 2.5 }, uSpeed: { value: o.speed ?? 1 }, uGrav: { value: o.gravity ?? -0.4 }, uSize: { value: o.size ?? 1 },
        uGrow: { value: o.grow ?? 2.0 }, uColor: { value: new THREE.Color(o.color ?? 0xd9cbb0) }, uOpacity: { value: o.opacity ?? 0.8 },
        uLoop: { value: o.loop ? 1 : 0 }, uDrift: { value: new THREE.Vector3(...(o.drift ?? [0, 0, 0])) }, uMap: { value: _soft }, uScreen: { value: 1080 / (2 * Math.tan(THREE.MathUtils.degToRad(17.5))) },
        uSpread: { value: o.spread ?? 1 }, uUp: { value: o.up ?? 0.4 }, uTwinkle: { value: o.twinkle ?? 0 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime, uLife, uSpeed, uGrav, uSize, uGrow, uLoop, uScreen, uSpread, uUp, uTwinkle; uniform vec3 uDrift;
        attribute vec4 aSpawn; attribute vec4 aSeed; varying float vA; varying float vTw;
        void main(){
          float life = uLife * (0.6 + 0.8 * aSeed.w);
          float age = uTime - aSpawn.w;
          if (uLoop > 0.5) age = mod(age, life);
          float k = age / life;
          vec3 dir = normalize(vec3(aSeed.x - 0.5, (aSeed.y - 0.2) * uUp * 2.0, aSeed.z - 0.5) + 1e-4);
          float sc = uLoop > 0.5 ? 1.0 : (aSeed.y * 0.0 + 1.0);
          vec3 p = aSpawn.xyz;
          float s = uLoop > 0.5 ? 1.0 : length(vec3(aSpawn.x, 0.0, 0.0)) * 0.0 + 1.0;
          p += dir * uSpeed * uSpread * (1.0 - exp(-age * 2.2)) / 2.2 + uDrift * age + vec3(0.0, uGrav * age * age * 0.5, 0.0);
          p += vec3(sin(age * 1.7 + aSeed.x * 40.0), cos(age * 1.3 + aSeed.z * 30.0), sin(age * 1.1 + aSeed.y * 20.0)) * 0.05 * uSpread;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float alive = step(0.0, age) * step(age, life);
          vA = alive * smoothstep(0.0, 0.08, k) * (1.0 - smoothstep(0.55, 1.0, k));
          vTw = 1.0 + uTwinkle * sin(uTime * 9.0 + aSeed.x * 60.0);
          gl_PointSize = alive * uSize * uSpread * (0.5 + aSeed.z) * (1.0 + uGrow * k) * uScreen / max(-mv.z, 0.001);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor; uniform float uOpacity; uniform sampler2D uMap; varying float vA; varying float vTw;
        void main(){ float a = texture2D(uMap, gl_PointCoord).a * vA * uOpacity; if (a < 0.003) discard; gl_FragColor = vec4(uColor * vTw, a); }`,
    });
    this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false; this.points.renderOrder = 5;
  }
  // bursts: [[t0, x, y, z, scale, n]]; scale multiplies spread (stored per particle via spawn offset trick: we bake scale into seed.y-free uniform-less path)
  set(bursts) {
    let i = 0; const per = this.o.per ?? 120;
    for (const [t0, x, y, z, sc = 1, n = per] of bursts) {
      for (let j = 0; j < n && i < this.max; j++, i++) { const r = this.seed[i * 4] * 6.283, d = this.seed[i * 4 + 2] * sc * (this.o.ring ?? 0.4); this.spawn.set([x + Math.cos(r) * d, y, z + Math.sin(r) * d, t0 + j * 0.0008], i * 4); }
    }
    for (; i < this.max; i++) this.spawn[i * 4 + 3] = -1e6;
    this.mat.uniforms.uSpread.value = bursts.length ? (bursts[0][4] ?? 1) : 1;
    this.points.geometry.attributes.aSpawn.needsUpdate = true;
  }
}

// ------------------------------------------------------------------ volumetric light cone / shaft
export function volumeMaterial(color = 0xfff1d6, intensity = 0.35, o = {}) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: U.time, uColor: { value: new THREE.Color(color) }, uI: { value: intensity }, uLen: { value: o.len ?? 1 }, uNoise: { value: o.noise ?? 0.6 } },
    vertexShader: /* glsl */ `varying vec3 vL; varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main(){ vL = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `uniform vec3 uColor; uniform float uI, uTime, uLen, uNoise; varying vec3 vL; varying vec3 vN; varying vec3 vV; varying vec3 vW;
      ${NOISE}
      void main(){
        float along = clamp(-vL.y / uLen + 0.5, 0.0, 1.0);          // 0 at source (top), 1 at far end
        float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);
        float n = 0.6 + uNoise * 0.4 * fbm3(vW * 0.9 + vec3(0.0, -uTime * 0.15, uTime * 0.07));
        float a = uI * edge * (1.0 - along * 0.85) * n * smoothstep(0.0, 0.08, along);
        gl_FragColor = vec4(uColor * a, a);
      }`,
  });
}
// a cone hanging from origin pointing down -y, length len, end radius r
export function lightCone(len, r0, r1, color, intensity, o = {}) {
  const g = new THREE.CylinderGeometry(r0, r1, len, 48, 12, true);
  const m = new THREE.Mesh(g, volumeMaterial(color, intensity, { len, ...o })); m.renderOrder = 6; return m;
}

// ------------------------------------------------------------------ post-processing
class GodRaysPass extends Pass {
  constructor(w, h) {
    super();
    this.rtA = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }); this.rtB = this.rtA.clone();
    this.uniforms = { tDiffuse: { value: null }, sun: { value: new THREE.Vector2(0.5, 0.5) }, thr: { value: 1.1 }, strength: { value: 0 }, tint: { value: new THREE.Color(1, 0.92, 0.78) }, tRays: { value: null }, decay: { value: 0.965 }, density: { value: 0.9 } };
    const vs = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
    this.mask = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: vs,
      fragmentShader: `uniform sampler2D tDiffuse; uniform float thr; uniform vec2 sun; varying vec2 vUv;
        void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
          float m = smoothstep(thr * 0.75, thr * 1.6, l); vec2 d = (vUv - sun) * vec2(1.777, 1.0);
          gl_FragColor = vec4(c * m * (0.35 + 0.65 * exp(-dot(d, d) * 3.0)), 1.0); }` }));
    this.blur = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: vs,
      fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 sun; uniform float decay, density; varying vec2 vUv;
        void main(){ vec2 d = (vUv - sun) * density / 40.0; vec2 uv = vUv; vec3 s = vec3(0.0); float w = 1.0;
          for (int i = 0; i < 40; i++){ uv -= d; s += texture2D(tDiffuse, uv).rgb * w; w *= decay; }
          gl_FragColor = vec4(s / 14.0, 1.0); }` }));
    this.comp = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: vs,
      fragmentShader: `uniform sampler2D tDiffuse; uniform sampler2D tRays; uniform float strength; uniform vec3 tint; varying vec2 vUv;
        void main(){ vec4 c = texture2D(tDiffuse, vUv); gl_FragColor = vec4(c.rgb + texture2D(tRays, vUv).rgb * tint * strength, c.a); }` }));
  }
  render(R, write, read) {
    if (this.uniforms.strength.value > 0.001) {
      this.uniforms.tDiffuse.value = read.texture; R.setRenderTarget(this.rtA); this.mask.render(R);
      this.uniforms.tDiffuse.value = this.rtA.texture; R.setRenderTarget(this.rtB); this.blur.render(R);
      this.uniforms.tDiffuse.value = this.rtB.texture; R.setRenderTarget(this.rtA); this.blur.render(R);
    }
    this.uniforms.tDiffuse.value = read.texture; this.uniforms.tRays.value = this.rtA.texture;
    R.setRenderTarget(this.renderToScreen ? null : write); this.comp.render(R);
  }
}

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null }, lift: { value: new THREE.Vector3() }, gamma: { value: new THREE.Vector3(1, 1, 1) }, gain: { value: new THREE.Vector3(1, 1, 1) },
    sat: { value: 1 }, contrast: { value: 1 }, shadows: { value: new THREE.Vector3() }, highs: { value: new THREE.Vector3() }, ca: { value: 0.0015 },
  },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: /* glsl */ `uniform sampler2D tDiffuse; uniform vec3 lift, gamma, gain, shadows, highs; uniform float sat, contrast, ca; varying vec2 vUv;
    void main(){
      vec2 d = vUv - 0.5; float r2 = dot(d, d);
      vec3 c = vec3(texture2D(tDiffuse, vUv + d * ca * r2 * 4.0).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - d * ca * r2 * 4.0).b);
      c = c * gain + lift * (1.0 - c);
      c = pow(max(c, 0.0), 1.0 / gamma);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c += shadows * (1.0 - smoothstep(0.0, 0.55, l)) + highs * smoothstep(0.45, 1.0, l);
      c = mix(vec3(l), c, sat);
      c = (c - 0.5) * contrast + 0.5;
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
};

// per-set looks
export const LOOKS = {
  city:   { bloom: [0.3, 0.5, 3.0], god: 0.5, thr: 5.0, grade: { lift: [0.01, 0.012, 0.025], gain: [1.04, 1.0, 0.95], sat: 1.1, contrast: 1.08, shadows: [-0.01, 0.0, 0.025], highs: [0.03, 0.012, -0.02] }, exposure: 0.92 },
  home:   { bloom: [0.3, 0.5, 3.0], god: 0.0, thr: 1.2, grade: { lift: [0.02, 0.012, 0.0], gain: [1.06, 1.0, 0.9], sat: 1.06, contrast: 1.06, shadows: [0.0, -0.005, 0.02], highs: [0.035, 0.015, -0.02] }, exposure: 0.82 },
  high:   { bloom: [0.3, 0.55, 3.5], god: 0.6, thr: 5.0, grade: { lift: [0.0, 0.008, 0.02], gain: [1.02, 1.0, 1.03], sat: 1.05, contrast: 1.07, shadows: [-0.01, 0.0, 0.03], highs: [0.035, 0.018, -0.015] }, exposure: 0.95 },
  studio: { bloom: [0.55, 0.5, 2.2], god: 0.0, thr: 1.0, grade: { lift: [0.0, 0.0, 0.015], gain: [1.0, 1.0, 1.04], sat: 1.08, contrast: 1.12, shadows: [-0.01, 0.0, 0.03], highs: [0.02, 0.01, -0.01] }, exposure: 1.0 },
  space:  { bloom: [0.6, 0.6, 2.6], god: 0.4, thr: 3.0, grade: { lift: [0.0, 0.0, 0.01], gain: [1.0, 1.0, 1.02], sat: 1.12, contrast: 1.12, shadows: [-0.005, 0.0, 0.02], highs: [0.02, 0.01, -0.01] }, exposure: 1.0 },
};

export function makePost(R, W = 1920, H = 1080) {
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  const comp = new EffectComposer(R, rt);
  const rp = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera()); comp.addPass(rp);
  const rp2 = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera()); rp2.clear = false; rp2.clearDepth = true; rp2.enabled = false; comp.addPass(rp2);
  const god = new GodRaysPass(W / 2, H / 2); comp.addPass(god);
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.4, 0.6, 1.0); comp.addPass(bloom);
  comp.addPass(new OutputPass());
  const grade = new ShaderPass(GradeShader); comp.addPass(grade);
  const v = new THREE.Vector3();
  return {
    // o: { look, sunDir (world), iss: [scene, cam], bloom override, god override }
    render(scene, cam, o = {}) {
      const L = LOOKS[o.look] || LOOKS.city;
      rp.scene = scene; rp.camera = cam;
      rp2.enabled = !!o.iss; if (o.iss) { rp2.scene = o.iss[0]; rp2.camera = o.iss[1]; }
      const [bs, br, bt] = o.bloom || L.bloom; bloom.strength = bs; bloom.radius = br; bloom.threshold = bt;
      R.toneMappingExposure = o.exposure ?? L.exposure;
      // god rays from the sun's screen position
      let gs = o.god ?? L.god;
      if (gs > 0 && o.sunDir) {
        v.copy(o.sunDir).normalize().multiplyScalar(cam.far * 0.5).add(cam.position).project(cam);
        const behind = v.z > 1 || new THREE.Vector3().copy(o.sunDir).dot(cam.getWorldDirection(new THREE.Vector3())) < 0;
        const off = Math.max(Math.abs(v.x), Math.abs(v.y));
        gs *= behind ? 0 : 1 - Math.min(1, Math.max(0, (off - 0.9) / 0.9));
        god.uniforms.sun.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5);
      } else gs = 0;
      god.uniforms.strength.value = gs; god.uniforms.thr.value = o.thr ?? L.thr;
      const g = { ...L.grade, ...(o.grade || {}) }, gu = grade.uniforms;
      gu.lift.value.set(...g.lift); gu.gain.value.set(...g.gain); gu.gamma.value.set(...(g.gamma || [1, 1, 1]));
      gu.sat.value = g.sat; gu.contrast.value = g.contrast; gu.shadows.value.set(...g.shadows); gu.highs.value.set(...g.highs);
      comp.render();
    },
  };
}
