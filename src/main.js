// "THE LAST NIGHT" — deterministic frame-by-frame voxel animation renderer.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { buildAtlas, B, tilesFor, tileUV, isCross } from './blocks.js';
import { World, WorldRenderer, fbm, vnoise, smooth, ARROW_TREE, W } from './world.js';
import { Creeper, Skeleton, Enderman, makeArrow } from './mobs.js';
import { ParticleLayer, hr } from './particles.js';
import { drawPixelText } from './font.js';

const params = new URLSearchParams(location.search);
const SCALE = parseFloat(params.get('scale') || '1');
const TL = await (await fetch('timeline.json')).json();
const E = TL.ev;
const WIDTH = Math.round(TL.width * SCALE), HEIGHT = Math.round(TL.height * SCALE);

// ---------- math helpers ----------
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const ease2 = (x) => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const vl = (a, b, t) => a.clone().lerp(b, t);
const angLerp = (a, b, t) => { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; };
const yawTo = (fx, fz, tx, tz) => Math.atan2(tx - fx, tz - fz);
const n1 = (x, s = 0) => vnoise(x, s * 13.7, 5) * 2 - 1;

// ---------- renderer ----------
const canvas = document.createElement('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(WIDTH, HEIGHT, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, WIDTH / HEIGHT, 0.05, 1200);
scene.fog = new THREE.Fog(0x000000, 30, 150);

// ---------- world ----------
const atlas = buildAtlas();
const mats = {
  opaque: new THREE.MeshLambertMaterial({ map: atlas.tex, vertexColors: true }),
  cutout: new THREE.MeshLambertMaterial({ map: atlas.tex, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide }),
  water: new THREE.MeshPhongMaterial({ map: atlas.tex, vertexColors: true, transparent: true, opacity: 0.8, shininess: 90, specular: 0x777777, depthWrite: false }),
};
const base = new World(); base.generate();
const world = base.clone();
const wr = new WorldRenderer(scene, mats);

const EXP = V(5.5, 21.6, 1.5);
const PICK = [7, -8];
const pickY = base.top(PICK[0], PICK[1], 40);
const pickMods = [[PICK[0], pickY, PICK[1], 0], [PICK[0], pickY + 1, PICK[1], 0]];
const expMods = [];
for (let x = -2; x <= 13; x++) for (let z = -6; z <= 9; z++) for (let y = 15; y <= 29; y++) {
  const b = base.get(x, y, z); if (!b || b === B.WATER) continue;
  const d = Math.hypot(x + 0.5 - EXP.x, (y + 0.5 - EXP.y) * 1.15, z + 0.5 - EXP.z);
  const r = 3.5 + (hr(x * 97 + z * 13, y) - 0.5) * 1.3;
  if (d < r) expMods.push([x, y, z, 0, b]);
}
// loose plants above removed blocks
for (const m of expMods.slice()) { const above = base.get(m[0], m[1] + 1, m[2]); if (isCross(above)) expMods.push([m[0], m[1] + 1, m[2], 0, above]); }
const afterExp = base.clone(); for (const [x, y, z] of expMods) afterExp.set(x, y, z, 0); for (const [x, y, z] of pickMods) afterExp.set(x, y, z, 0);
const PLACE = [7, 3]; const placeY = afterExp.top(PLACE[0], PLACE[1], 40) + 1;
const placeMods = [[PLACE[0], placeY, PLACE[1], B.GRASS]];
// fires on crater floor
const fires = [];
for (let x = 1; x <= 10 && fires.length < 9; x++) for (let z = -3; z <= 6 && fires.length < 9; z++) {
  const d = Math.hypot(x + 0.5 - EXP.x, z + 0.5 - EXP.z); if (d > 4.6 || d < 1.2) continue;
  if (hr(x * 31, z * 17) > 0.32) continue;
  const y = afterExp.top(x, z, 30); const b = afterExp.get(x, y + 1, z);
  if (b !== 0) continue;
  fires.push(V(x + 0.5, y + 1, z + 0.5));
}
let curKey = -1;
function applyWorld(t) {
  const key = (t >= E.endPickup ? 1 : 0) | (t >= E.explode ? 2 : 0) | (t >= E.endPlace ? 4 : 0);
  if (key === curKey) return;
  world.data.set(base.data);
  if (key & 1) for (const [x, y, z, v] of pickMods) world.set(x, y, z, v);
  if (key & 2) for (const [x, y, z, v] of expMods) world.set(x, y, z, v);
  if (key & 4) for (const [x, y, z, v] of placeMods) world.set(x, y, z, v);
  if (curKey < 0) wr.buildAll(world); else wr.rebuildAround(world, [...pickMods, ...expMods, ...placeMods]);
  curKey = key;
}
function groundY(x, z) {
  const fx = x - 0.5, fz = z - 0.5, x0 = Math.floor(fx), z0 = Math.floor(fz);
  const tx = smooth(0.25, 0.75, fx - x0), tz = smooth(0.25, 0.75, fz - z0);
  const h = (a, b) => world.top(a, b, 40) + 1;
  return lerp(lerp(h(x0, z0), h(x0 + 1, z0), tx), lerp(h(x0, z0 + 1), h(x0 + 1, z0 + 1), tx), tz);
}

// ---------- sky ----------
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: {
    uSun: { value: V(0, 1, 0) }, uMoon: { value: V(0, -1, 0) }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() },
    uSunCol: { value: new THREE.Color() }, uStars: { value: 0 }, uTime: { value: 0 }, uGround: { value: new THREE.Color() }, uMoonA: { value: 1 },
  },
  vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position = p.xyww; }`,
  fragmentShader: `
  varying vec3 vDir; uniform vec3 uSun,uMoon,uZen,uHor,uSunCol,uGround; uniform float uStars,uTime,uMoonA;
  float hash(vec3 p){ p = fract(p*0.3183099+vec3(.1,.2,.3)); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  vec2 proj(vec3 d, vec3 c){ vec3 sx = normalize(cross(c, vec3(0.0,1.0,0.0))); vec3 sy = cross(sx, c); return vec2(dot(d,sx), dot(d,sy)); }
  void main(){
    vec3 d = normalize(vDir);
    float h = d.y;
    vec3 col = mix(uHor, uZen, pow(clamp(h,0.0,1.0), 0.55));
    float sd = max(dot(d,uSun),0.0);
    float band = exp(-abs(h)*7.0);
    col += uSunCol * (pow(sd,6.0)*0.45*band + pow(sd,48.0)*0.5 + pow(sd,400.0)*1.5);
    col = mix(col, uGround, smoothstep(0.0,-0.2,h));
    // square sun
    if (dot(d,uSun) > 0.0) { vec2 sp = proj(d,uSun); float m = max(abs(sp.x),abs(sp.y)); if (m < 0.045) col = mix(col, uSunCol*4.0 + vec3(1.2,1.0,0.7), 1.0); }
    // square moon
    if (dot(d,uMoon) > 0.0) { vec2 mp = proj(d,uMoon); float m = max(abs(mp.x),abs(mp.y)); if (m < 0.032) {
      vec2 cell = floor((mp/0.032)*4.0);
      float cr = hash(vec3(cell, 3.0));
      vec3 mc = vec3(1.25,1.28,1.35) * (cr > 0.7 ? 0.7 : 1.0);
      col = mix(col, mc*1.6, uMoonA);
    } else col += vec3(0.25,0.3,0.45) * pow(max(dot(d,uMoon),0.0), 300.0) * uMoonA; }
    // stars
    vec3 q = floor(d*380.0); float s = hash(q);
    if (s > 0.9965 && h > 0.0) col += vec3(0.9,0.95,1.0) * uStars * (0.55 + 0.45*sin(uTime*2.0 + s*500.0)) * smoothstep(0.0,0.2,h) * 1.6;
    gl_FragColor = vec4(col, 1.0);
  }`,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 16), skyMat); sky.renderOrder = -10; sky.frustumCulled = false;
scene.add(sky);

// blocky clouds
const cloudGeo = (() => {
  const boxes = []; const S = 10;
  for (let i = -40; i < 40; i++) for (let j = -40; j < 40; j++) {
    const v = fbm(i / 6, j / 6, 222, 3); if (v < 0.56) continue;
    const g = new THREE.BoxGeometry(S, 3.5, S); g.translate(i * S, 0, j * S); boxes.push(g);
  }
  const merged = new THREE.BufferGeometry();
  let pos = [], nor = [], idx = [], off = 0;
  for (const g of boxes) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); idx.push(...Array.from(g.index.array, (k) => k + off)); off += g.attributes.position.count; }
  merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); merged.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); merged.setIndex(idx);
  return merged;
})();
const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.82, fog: false, emissive: 0xffffff, emissiveIntensity: 0.3 });
const clouds = new THREE.Mesh(cloudGeo, cloudMat); clouds.position.y = 78; scene.add(clouds);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1); scene.add(hemi);
const dir = new THREE.DirectionalLight(0xffffff, 2);
dir.castShadow = true; dir.shadow.mapSize.set(4096, 4096);
dir.shadow.bias = -0.0004; dir.shadow.normalBias = 0.035;
const sc = dir.shadow.camera; sc.near = 1; sc.far = 400;
scene.add(dir, dir.target);
const mkPL = (col) => { const l = new THREE.PointLight(col, 0, 0, 2); scene.add(l); return l; };
const torchPos = [V(-0.5, 22.85, 4.32), V(1.5, 22.85, 4.32), V(1.5, 22.85, -1.7)];
const torchLights = torchPos.map(() => mkPL(0xffa850));
const expLight = mkPL(0xff9a40);
const fireLight = mkPL(0xff7a30);
const endLight = mkPL(0xc040ff);

// torch meshes
const torchStick = new THREE.MeshLambertMaterial({ color: 0x6b4a26 });
const torchHead = new THREE.MeshLambertMaterial({ color: 0x331a00, emissive: 0xffc060, emissiveIntensity: 0 });
torchPos.forEach((p, i) => {
  const g = new THREE.Group(); g.position.copy(p);
  const s = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.6, 0.125), torchStick); s.position.y = -0.3; g.add(s);
  const h = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), torchHead); h.position.y = 0.02; g.add(h);
  g.rotation.x = i < 2 ? 0.38 : -0.38; g.position.z += i < 2 ? -0.12 : 0.12; g.position.y -= 0.05;
  scene.add(g);
});

// ---------- mobs ----------
const creeper = new Creeper(), skel = new Skeleton(), ender = new Enderman(atlas);
scene.add(creeper.root, skel.root, ender.root);
const arrow = makeArrow(); scene.add(arrow);

// debris (instanced, per block type)
const debrisSrc = expMods.filter((m) => !isCross(m[4]) && hr(m[0] * 7 + m[2], m[1] * 3) < 0.55).slice(0, 150);
const debrisTypes = [...new Set(debrisSrc.map((m) => m[4]))];
const debrisMeshes = {};
for (const id of debrisTypes) {
  const g = new THREE.BoxGeometry(1, 1, 1); const tiles = tilesFor(id); const uv = g.attributes.uv;
  for (let f = 0; f < 6; f++) { const [u0, v0, u1, v1] = tileUV(tiles[f]); for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, lerp(u0, u1, uv.getX(i)), lerp(v0, v1, uv.getY(i))); } }
  const cnt = debrisSrc.filter((m) => m[4] === id).length;
  const mesh = new THREE.InstancedMesh(g, id === B.GLASS || id === B.LEAVES ? mats.cutout : new THREE.MeshLambertMaterial({ map: atlas.tex }), cnt);
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
  debrisMeshes[id] = { mesh, n: 0 };
}
const debris = debrisSrc.map((m, i) => {
  const p = V(m[0] + 0.5, m[1] + 0.5, m[2] + 0.5);
  const d = p.clone().sub(EXP); d.y = Math.max(d.y, 0) + 1.2; d.normalize();
  const sp = 7 + hr(i, 1) * 12;
  return {
    id: m[4], p0: p, v0: d.multiplyScalar(sp).add(V((hr(i, 2) - 0.5) * 4, 4 + hr(i, 3) * 8, (hr(i, 4) - 0.5) * 4)),
    s: 0.32 + hr(i, 5) * 0.5, w: V(hr(i, 6) - 0.5, hr(i, 7) - 0.5, hr(i, 8) - 0.5).multiplyScalar(18),
  };
});

// ---------- particles ----------
const P = {
  add: new ParticleLayer(6000, { additive: true }),
  smoke: new ParticleLayer(5000, { soft: true }),
  pix: new ParticleLayer(2000, {}),
};
for (const k in P) scene.add(P[k].points);

// shockwave ring
const ringMat = new THREE.MeshBasicMaterial({ color: 0xffe0b0, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64), ringMat); ring.rotation.x = -Math.PI / 2; scene.add(ring);

// ---------- post ----------
const rt = new THREE.WebGLRenderTarget(WIDTH, HEIGHT, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(1); composer.setSize(WIDTH, HEIGHT);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(WIDTH, HEIGHT), 0.55, 0.55, 0.92);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uFade: { value: 0 }, uFlash: { value: 0 }, uVig: { value: 0.55 }, uTime: { value: 0 }, uSat: { value: 1.1 }, uCon: { value: 1.06 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uAb: { value: 0 }, uAspect: { value: WIDTH / HEIGHT } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `
  uniform sampler2D tDiffuse; uniform float uFade,uFlash,uVig,uTime,uSat,uCon,uAb,uAspect; uniform vec3 uTint; varying vec2 vUv;
  float rnd(vec2 c){ return fract(sin(dot(c, vec2(12.9898,78.233)) + uTime*17.0) * 43758.5453); }
  void main(){
    vec2 uv = vUv; vec2 o = (uv-0.5)*uAb;
    vec3 c = vec3(texture2D(tDiffuse, uv+o).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv-o).b);
    float l = dot(c, vec3(0.299,0.587,0.114));
    c = mix(vec3(l), c, uSat);
    c = (c-0.5)*uCon + 0.5;
    c *= uTint;
    vec2 p = (uv-0.5)*vec2(uAspect*1.25, 1.0);
    c *= 1.0 - uVig*smoothstep(0.25, 0.85, length(p)*1.15);
    c += (rnd(uv*vec2(1080.0,1920.0)) - 0.5) * 0.028;
    c = mix(c, vec3(1.0,0.97,0.9), uFlash);
    c *= 1.0 - uFade;
    gl_FragColor = vec4(c, 1.0);
  }`,
});
composer.addPass(grade);

const overlay = document.createElement('canvas'); overlay.width = WIDTH; overlay.height = HEIGHT;
const octx = overlay.getContext('2d');
document.body.appendChild(overlay);

// ---------- environment / day cycle ----------
function sunElev(t) {
  if (t < 7) return lerp(7, 5, t / 7);
  if (t < 12.5) return lerp(5, -22, ease(seg(t, 7, 12.5)));
  if (t < 66) return -26;
  if (t < 76) return lerp(-12, 8, (t - 66) / 10);
  return lerp(8, 13, (t - 76) / 8);
}
const sunAz = (t) => THREE.MathUtils.degToRad(t < 40 ? -60 : -118);
function moonDirAt(t) {
  let el = t < 7 ? -8 : t < 14 ? lerp(-8, 30, ease(seg(t, 7, 14))) : t < 66 ? lerp(30, 52, (t - 14) / 52) : lerp(40, 24, (t - 66) / 18);
  const az = THREE.MathUtils.degToRad(t < 66 ? 118 : 62);
  el = THREE.MathUtils.degToRad(el);
  return V(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
}
const C = (h) => new THREE.Color(h);
const STOPS = [ // elevation -> palette
  [-14, { zen: C('#050b1f'), hor: C('#13224a'), sun: C('#000000'), lc: C('#9db4ff'), hs: C('#6080c8'), hg: C('#1c1c2c'), hi: 1.35, ex: 1.6, stars: 1 }],
  [-5, { zen: C('#101a44'), hor: C('#6a3a5a'), sun: C('#ff5a2a'), lc: C('#ff8a5a'), hs: C('#6878b8'), hg: C('#2a2030'), hi: 1.25, ex: 1.35, stars: 0.4 }],
  [2, { zen: C('#2a3a78'), hor: C('#f07a48'), sun: C('#ff7a30'), lc: C('#ffa060'), hs: C('#8090c8'), hg: C('#4a3424'), hi: 1.1, ex: 1.05, stars: 0 }],
  [7, { zen: C('#3a62b0'), hor: C('#ffb27a'), sun: C('#ffb050'), lc: C('#ffc080'), hs: C('#a8b8e8'), hg: C('#6a4c30'), hi: 0.9, ex: 1.0, stars: 0 }],
  [16, { zen: C('#3f76d8'), hor: C('#a8c8f2'), sun: C('#fff0c0'), lc: C('#fff4e0'), hs: C('#c0d6ff'), hg: C('#6d5a3a'), hi: 1.1, ex: 1.0, stars: 0 }],
];
function palette(e) {
  if (e <= STOPS[0][0]) return STOPS[0][1];
  for (let i = 0; i < STOPS.length - 1; i++) {
    const [e0, a] = STOPS[i], [e1, b] = STOPS[i + 1];
    if (e <= e1) {
      const k = (e - e0) / (e1 - e0); const o = {};
      for (const key in a) o[key] = a[key].isColor ? a[key].clone().lerp(b[key], k) : lerp(a[key], b[key], k);
      return o;
    }
  }
  return STOPS[STOPS.length - 1][1];
}

// ---------- mob scripts ----------
const P1 = [-7, -6.5], P0 = [-14, -16];
const TRUNK = V(15.0, 0, -9.5); TRUNK.y = base.hm[(ARROW_TREE[0] - W.X0) * W.SZ + (ARROW_TREE[1] - W.Z0)] + 2.7;
const aimYaw = yawTo(P1[0], P1[1], TRUNK.x, TRUNK.z);
const EN1 = [8.5, -8.4];
const camS4 = [3.2, -3.0];
const en1Yaw = yawTo(EN1[0], EN1[1], camS4[0], camS4[1]);
const fwdOf = (yaw) => [Math.sin(yaw), Math.cos(yaw)];
const aimF = fwdOf(aimYaw);
const EN2 = [P1[0] - aimF[0] * 2.7 + aimF[1] * 0.75, P1[1] - aimF[1] * 2.7 - aimF[0] * 0.75];
const awayEN2 = (() => { const dx = P1[0] - EN2[0], dz = P1[1] - EN2[1]; const l = Math.hypot(dx, dz); return [dx / l, dz / l]; })();
const P2 = [P1[0] + awayEN2[0] * 1.3, P1[1] + awayEN2[1] * 1.3];
const P3 = [-16, -13];
const CP0 = [15, 13.5], CP1 = [10.5, 8.0], CP2 = [EXP.x, EXP.z];
const EN3 = [10.6, 6.8], EN4 = [8.9, 4.9];
const camS12dir = [0.6, 0.8];
// moving point along a polyline of timed segments
function track(t, segs, start) {
  let p = start, dist = 0, moving = false, yaw = null;
  for (const [t0, t1, to] of segs) {
    const len = Math.hypot(to[0] - p[0], to[1] - p[1]);
    if (t <= t0) break;
    const u = seg(t, t0, t1);
    const q = [lerp(p[0], to[0], u), lerp(p[1], to[1], u)];
    dist += len * u; yaw = yawTo(p[0], p[1], to[0], to[1]);
    if (t < t1) { moving = true; p = q; return { x: q[0], z: q[1], dist, moving, yaw, amt: Math.min(1, (t - t0) * 4, (t1 - t) * 4) }; }
    p = to;
  }
  return { x: p[0], z: p[1], dist, moving, yaw, amt: 0 };
}

function skelState(t) {
  const s = { visible: t >= 13.9 && t < 77.6, phase: 0, walkAmt: 0, yaw: 0, aim: 0, pull: 0, nocked: false, burn: 0, headYaw: 0, headPitch: 0, lean: 0 };
  let tr;
  if (t < E.skelRun[0]) tr = track(t, [[E.skelWalk[0], E.skelWalk[1], P1], [38.6, 40.3, P2]], P0);
  else tr = track(t, [[E.skelRun[0], E.skelRun[1], P3]], P2);
  s.x = tr.x; s.z = tr.z; s.walkAmt = tr.amt; s.phase = tr.dist * (Math.PI * 2 / (t > E.skelRun[0] ? 2.2 : 1.6));
  const walkYaw = yawTo(P0[0], P0[1], P1[0], P1[1]);
  const backYaw = yawTo(P1[0], P1[1], EN2[0], EN2[1]);
  let yaw = walkYaw;
  if (t > E.skelTurn) yaw = angLerp(walkYaw, aimYaw, ease(seg(t, E.skelTurn, E.skelTurn + 0.6)));
  if (t > E.skelSpin) yaw = angLerp(aimYaw, backYaw, ease2(seg(t, E.skelSpin, E.skelSpin + 0.45)));
  if (t > E.skelRun[0] - 0.4) yaw = angLerp(backYaw, yawTo(P2[0], P2[1], P3[0], P3[1]), ease(seg(t, E.skelRun[0] - 0.4, E.skelRun[0])));
  s.yaw = yaw;
  if (t > E.skelLook && t < 32.4) s.headYaw = -0.55 * ease(seg(t, E.skelLook, E.skelLook + 0.6)) * (1 - seg(t, 31.6, 32.4));
  s.aim = ease(seg(t, E.bowDraw, E.bowDraw + 0.45)) * (1 - ease(seg(t, 36.3, 36.9)));
  s.pull = t < E.arrowFire ? ease(seg(t, E.bowDraw + 0.5, E.arrowFire - 0.15)) : Math.max(0, 1 - (t - E.arrowFire) * 12);
  s.nocked = t > E.bowDraw + 0.3 && t < E.arrowFire;
  s.headPitch = s.aim * -0.06;
  if (t > E.endScream && t < E.endScreamEnd + 0.5) { s.headPitch = -0.35; s.lean = -0.12; }
  if (t > E.skelBurn) {
    const k = seg(t, E.skelBurn, E.skelBurn + 0.5);
    s.burn = k * (0.25 + 0.25 * (0.5 + 0.5 * Math.sin(t * 37)) + 0.15 * n1(t * 9));
  }
  s.y = groundY(s.x, s.z);
  return s;
}

function enderState(t) {
  const s = { visible: false, phase: 0, walkAmt: 0, yaw: en1Yaw, carry: t >= E.endPickup && t < E.endPlace, bend: 0, mouth: 0, jitter: 0, squash: 0, headYaw: 0, headPitch: 0, sway: 0 };
  let pos = EN1;
  const vis = (t >= E.endTp1 && t < E.endTpAway) || (t >= E.endTpBehind && t < E.endTpLeave) || (t >= E.endTpReturn && t < E.endTpFinal);
  s.visible = vis;
  if (t >= E.endTpBehind && t < E.endTpLeave) { pos = EN2; s.yaw = yawTo(EN2[0], EN2[1], P1[0], P1[1]); }
  if (t >= E.endTpReturn) {
    const tr = track(t, [[E.endWalk[0], E.endWalk[1], EN4]], EN3);
    pos = [tr.x, tr.z]; s.walkAmt = tr.amt; s.phase = tr.dist * Math.PI * 2 / 2.0;
    s.yaw = t < E.endWalk[1] + 0.2 ? yawTo(EN3[0], EN3[1], EN4[0], EN4[1]) : angLerp(yawTo(EN3[0], EN3[1], EN4[0], EN4[1]), yawTo(EN4[0], EN4[1], PLACE[0] + 0.5, PLACE[1] + 0.5), seg(t, E.endWalk[1], E.endWalk[1] + 0.5));
    if (t > 73.3) s.yaw = angLerp(s.yaw, yawTo(EN4[0], EN4[1], 13, 11), ease(seg(t, 73.3, 74.0)));
    s.bend = Math.sin(Math.PI * seg(t, 71.9, 73.1)) * 0.85;
  }
  // first appearance: look around, pick block
  if (t < E.endTpAway) {
    s.headYaw = Math.sin((t - 24.5) * 1.3) * 0.5 * seg(t, 24.6, 25.2) * (1 - seg(t, 26.6, 27.2));
    s.bend = Math.sin(Math.PI * seg(t, 27.4, 29.4)) * 1.0;
    s.headPitch = s.bend * 0.4;
  }
  // teleport squash (appear)
  for (const tp of [E.endTp1, E.endTpBehind, E.endTpReturn]) if (t >= tp && t < tp + 0.3) s.squash = 1 - ease((t - tp) / 0.3);
  for (const tp of [E.endTpAway, E.endTpLeave, E.endTpFinal]) if (t < tp && t > tp - 0.12) s.squash = ease((t - (tp - 0.12)) / 0.12);
  if (t > E.endScream && t < E.endScreamEnd) { s.mouth = ease(seg(t, E.endScream, E.endScream + 0.2)) * (1 - ease(seg(t, E.endScreamEnd - 0.3, E.endScreamEnd))); s.jitter = s.mouth; s.headPitch = -0.15 * s.mouth; }
  s.sway = Math.sin(t * 1.7) * 0.04;
  s.x = pos[0]; s.z = pos[1]; s.y = groundY(pos[0], pos[1]);
  return s;
}

function creeperState(t) {
  const s = { visible: t >= 40.9 && t < E.explode, phase: 0, walkAmt: 0, yaw: 0, swell: 0, flash: 0, headYaw: 0, headPitch: 0 };
  const tr = track(t, [[E.creepWalk1[0], E.creepWalk1[1], CP1], [E.creepWalk2[0], E.creepWalk2[1], CP2]], CP0);
  s.x = tr.x; s.z = tr.z; s.walkAmt = tr.amt; s.phase = tr.dist * Math.PI * 2 / 1.4;
  s.yaw = tr.yaw ?? yawTo(CP0[0], CP0[1], CP1[0], CP1[1]);
  const camYaw = yawTo(CP2[0], CP2[1], CP2[0] + camS12dir[0], CP2[1] + camS12dir[1]);
  if (t > E.creepTurn) s.yaw = angLerp(tr.yaw, camYaw, ease(seg(t, E.creepTurn, E.creepTurn + 0.6)));
  if (t > 46 && t < 47.2) { const k = Math.sin(Math.PI * seg(t, 46, 47.2)); s.headPitch = -0.3 * k; s.headYaw = 0.35 * k; }
  if (t > E.fuse) {
    const u = (t - E.fuse) / (E.explode - E.fuse);
    const ph = (t - E.fuse) * (2.2 + 9 * u * u) * Math.PI * 2; // accelerating flashing
    s.flash = Math.max(0, Math.sin(ph)) > 0.25 ? 0.05 + 0.06 * u : 0;
    s.swell = u * u + 0.04 * Math.sin(ph);
  }
  s.y = groundY(s.x, s.z);
  return s;
}

// arrow
const arrowStart = (() => { const f = aimF; return V(P1[0] + f[0] * 0.55 + f[1] * 0.12, 0, P1[1] + f[1] * 0.55 - f[0] * 0.12); })();
function arrowState(t) {
  const sy = groundY(P1[0], P1[1]) + 1.42; const st = arrowStart.clone(); st.y = sy;
  const dirv = TRUNK.clone().sub(st).normalize();
  const hitS = (TRUNK.x - 0.02 - st.x) / dirv.x;
  const speed = hitS / (E.arrowHit - E.arrowFire);
  if (t < E.arrowFire) return { visible: false };
  const s = Math.min(hitS, (t - E.arrowFire) * speed);
  const nock = st.clone().addScaledVector(dirv, s - (t >= E.arrowHit ? 0.72 : 1.0));
  const wob = t >= E.arrowHit ? Math.sin((t - E.arrowHit) * 70) * Math.exp(-(t - E.arrowHit) * 6) * 0.12 : 0;
  return { visible: true, pos: nock, dir: dirv, wob, hit: t >= E.arrowHit, tip: st.clone().addScaledVector(dirv, s) };
}

// explosion local time (with slow motion)
function expTime(t) {
  const r = t - E.explode; if (r < 0) return -1;
  if (r < 0.12) return r;
  if (r < 2.2) return 0.12 + (r - 0.12) * 0.22;
  const a = 0.12 + 2.08 * 0.22;
  if (r < 3.2) { const q = r - 2.2; return a + 0.22 * q + 0.39 * q * q; }
  return a + 0.22 + 0.39 + (r - 3.2);
}

// ---------- particles emitters ----------
function emitParticles(t, en, sk, cr, ar) {
  for (const k in P) P[k].begin();
  const A = P.add, S = P.smoke, X = P.pix;
  // torches
  const tOn = seg(t, E.torchOn, E.torchOn + 0.3);
  if (tOn > 0) torchPos.forEach((tp, ti) => {
    for (let i = 0; i < 10; i++) {
      const life = 0.5; const ph = (t * 1.8 + i / 10 + ti * 0.37) % 1; const id = Math.floor(t * 1.8 + i / 10 + ti * 0.37) * 31 + i;
      A.push(tp.x + (hr(id, 1) - 0.5) * 0.06, tp.y + 0.08 + ph * 0.25, tp.z + (hr(id, 2) - 0.5) * 0.06 - (ti < 2 ? 0.04 : -0.04), 1.0, 0.55 - ph * 0.3, 0.15, (0.07 * (1 - ph)) * tOn, (1 - ph) * 0.9, id);
    }
    if (t < E.torchOn + 0.6) for (let i = 0; i < 25; i++) { const a = t - E.torchOn; if (a < 0) continue; const d = V(hr(i, 3) - 0.5, hr(i, 4), hr(i, 5) - 0.5).multiplyScalar(a * 2.2); A.push(tp.x + d.x, tp.y + d.y, tp.z + d.z, 1, 0.7, 0.3, 0.05, 1 - a / 0.6, i); }
  });
  // fireflies
  if (t > 13 && t < 67) {
    const fa = seg(t, 13, 15) * (1 - seg(t, 65, 67));
    for (let i = 0; i < 70; i++) {
      const cx = (hr(i, 11) - 0.5) * 30, cz = (hr(i, 12) - 0.5) * 30; const r = Math.hypot(cx, cz); if (r < 5) continue;
      const x = cx + Math.sin(t * 0.4 + i) * 1.2, z = cz + Math.cos(t * 0.33 + i * 2) * 1.2;
      const y = 21.4 + hr(i, 13) * 2.2 + Math.sin(t * 0.8 + i * 3) * 0.3;
      const blink = Math.max(0, Math.sin(t * (0.8 + hr(i, 14)) + i * 5));
      A.push(x, y, z, 0.75, 1.0, 0.35, 0.065, fa * blink * 0.95, i);
    }
  }
  // enderman portal particles
  if (en.visible) {
    for (let i = 0; i < 70; i++) {
      const ph = (t * 0.9 + i / 70) % 1; const id = Math.floor(t * 0.9 + i / 70) * 977 + i;
      const ang = hr(id, 1) * Math.PI * 2, rad = 0.4 + hr(id, 2) * 0.7;
      const x = en.x + Math.cos(ang) * rad * (1 - ph * 0.6), z = en.z + Math.sin(ang) * rad * (1 - ph * 0.6);
      const y = en.y + hr(id, 3) * 2.9 - ph * 0.6;
      const c = hr(id, 4);
      A.push(x, y, z, 0.75 + c * 0.25, 0.15, 1.0, 0.09, Math.sin(ph * Math.PI) * 0.9, id);
    }
  }
  // teleport bursts
  const tps = [[E.endTp1, EN1], [E.endTpAway, EN1], [E.endTpBehind, EN2], [E.endTpLeave, EN2], [E.endTpReturn, EN3], [E.endTpFinal, EN4]];
  tps.forEach(([tt, p], k) => {
    const a = t - tt + 0.35; if (a < 0 || a > 1.6) return;
    const gy = groundY(p[0], p[1]);
    for (let i = 0; i < 160; i++) {
      const st = hr(i, k * 7 + 1) * 0.5; const age = a - st; if (age < 0 || age > 1.0) continue;
      const d = V(hr(i, k * 7 + 2) - 0.5, hr(i, k * 7 + 3) - 0.3, hr(i, k * 7 + 4) - 0.5).normalize();
      const r = (1 - Math.exp(-age * 3)) * 1.6;
      A.push(p[0] + d.x * r, gy + 0.2 + hr(i, k * 7 + 5) * 2.8 + d.y * r, p[1] + d.z * r, 0.8, 0.2 + hr(i, 9) * 0.3, 1.0, 0.12 * (1 - age), (1 - age) * 1.0, i);
    }
  });
  // crumbs: grass pickup, arrow hit, block place
  const crumbs = (tt, p, cols, n, key) => {
    const a = t - tt; if (a < 0 || a > 1.4) return;
    for (let i = 0; i < n; i++) {
      const v = V(hr(i, key) - 0.5, hr(i, key + 1) * 1.2 + 0.4, hr(i, key + 2) - 0.5).multiplyScalar(3.2);
      const y = p.y + v.y * a - 9.8 * 0.5 * a * a; if (y < p.y - 0.6) continue;
      const c = cols[i % cols.length];
      X.push(p.x + v.x * a, y, p.z + v.z * a, c[0], c[1], c[2], 0.09, 1 - a / 1.4, i + key);
    }
  };
  crumbs(E.endPickup, V(PICK[0] + 0.5, pickY + 0.8, PICK[1] + 0.5), [[0.35, 0.6, 0.2], [0.5, 0.36, 0.25], [0.4, 0.28, 0.2]], 40, 100);
  if (ar.visible) crumbs(E.arrowHit, ar.tip, [[0.45, 0.35, 0.2], [0.35, 0.27, 0.15]], 24, 200);
  crumbs(E.endPlace, V(PLACE[0] + 0.5, placeY + 0.3, PLACE[1] + 0.5), [[0.35, 0.6, 0.2], [0.5, 0.36, 0.25]], 40, 300);
  // creeper fuse sparks
  if (false && cr.visible && t > E.fuse) {
    const u = (t - E.fuse) / (E.explode - E.fuse);
    for (let i = 0; i < 30; i++) {
      const ph = (t * 2 + i / 30) % 1; const id = Math.floor(t * 2 + i / 30) * 53 + i;
      S.push(cr.x + (hr(id, 1) - 0.5) * 0.9, cr.y + 1.75 + ph * 0.9, cr.z + (hr(id, 2) - 0.5) * 0.9, 0.7, 0.7, 0.7, 0.12 + ph * 0.18, (1 - ph) * 0.2 * u, id);
    }
  }
  // arrow trail
  if (ar.visible && !ar.hit) for (let i = 0; i < 24; i++) { const back = ar.dir.clone().multiplyScalar(-i * 0.12); A.push(ar.tip.x + back.x, ar.tip.y + back.y, ar.tip.z + back.z, 0.8, 0.85, 1.0, 0.035, 0.5 * (1 - i / 24), i); }

  // ---------------- explosion ----------------
  const te = expTime(t);
  if (te >= 0) {
    // fireball
    for (let i = 0; i < 260; i++) {
      const st = hr(i, 21) * 0.1, life = 0.35 + hr(i, 22) * 0.75; const age = te - st; if (age < 0 || age > life) continue;
      const d = V(hr(i, 23) - 0.5, hr(i, 24) - 0.25, hr(i, 25) - 0.5).normalize(); const sp = 5 + hr(i, 26) * 11;
      const k = 3.2; const r = sp * (1 - Math.exp(-k * age)) / k;
      const u = age / life;
      const col = u < 0.25 ? [1, 0.95, 0.75] : u < 0.6 ? [1, 0.55, 0.12] : [0.7, 0.18, 0.05];
      A.push(EXP.x + d.x * r, EXP.y + d.y * r + age * 1.5, EXP.z + d.z * r, col[0] * 1.1, col[1] * 1.1, col[2] * 1.1, 0.45 + u * 1.1, (1 - u) * 0.5, i);
    }
    // big puffs (classic white explosion puffs)
    for (let i = 0; i < 40; i++) {
      const st = hr(i, 31) * 0.35, life = 0.5 + hr(i, 32) * 0.6; const age = te - st; if (age < 0 || age > life) continue;
      const d = V(hr(i, 33) - 0.5, hr(i, 34) * 0.8, hr(i, 35) - 0.5); const u = age / life;
      const g = lerp(0.85, 0.45, u);
      S.push(EXP.x + d.x * 6, EXP.y + d.y * 4 + age * 0.5, EXP.z + d.z * 6, g, g, g * 0.98, lerp(2.8, 1.0, u) * (0.6 + hr(i, 36) * 0.6), (1 - u) * 0.8, i);
    }
    // smoke plume
    for (let i = 0; i < 550; i++) {
      const st = Math.pow(hr(i, 41), 1.7) * 9.0, life = 3 + hr(i, 42) * 4; const age = te - st; if (age < 0 || age > life) continue;
      const u = age / life;
      const a0 = hr(i, 43) * Math.PI * 2, r0 = Math.sqrt(hr(i, 44)) * (st < 0.3 ? 2.5 : 2.2);
      const out = st < 0.3 ? (1 - Math.exp(-age * 2)) * 1.5 : 0;
      const x = EXP.x + Math.cos(a0) * (r0 + out) - age * 0.55 + Math.sin(age + i) * 0.3;
      const z = EXP.z + Math.sin(a0) * (r0 + out) - age * 0.35;
      const y = EXP.y - 0.8 + age * (0.9 + hr(i, 45) * 1.4) + (st < 0.3 ? (1 - Math.exp(-age * 2)) * 3 : 0);
      const g = lerp(0.1, 0.2, hr(i, 46)) * (st < 0.3 ? 0.9 : 1);
      S.push(x, y, z, g, g * 0.97, g * 0.95, lerp(1.0, 3.2, u) * (0.7 + hr(i, 47) * 0.6), Math.sin(Math.min(1, u * 6) * Math.PI / 2) * (1 - u) * 0.45, i);
    }
    // embers / sparks
    for (let i = 0; i < 260; i++) {
      const life = 1.2 + hr(i, 51) * 2.2; const age = te; if (age > life) continue;
      const v = V(hr(i, 52) - 0.5, 0.35 + hr(i, 53), hr(i, 54) - 0.5).normalize().multiplyScalar(6 + hr(i, 55) * 14);
      const y = EXP.y + v.y * age - 0.5 * 14 * age * age; if (y < 20.6) continue;
      A.push(EXP.x + v.x * age, y, EXP.z + v.z * age, 2.2, 1.0, 0.25, 0.07, (1 - age / life), i);
    }
    // ground dust ring
    for (let i = 0; i < 260; i++) {
      const life = 1.4 + hr(i, 61) * 1.5; if (te > life) continue;
      const a = hr(i, 62) * Math.PI * 2; const r = 2 + (1 - Math.exp(-te * 2.5)) * (4 + hr(i, 63) * 3.5);
      const u = te / life;
      S.push(EXP.x + Math.cos(a) * r, 21.2 + hr(i, 64) * 0.8 + te * 0.4, EXP.z + Math.sin(a) * r, 0.38, 0.33, 0.27, lerp(0.7, 1.8, u), (1 - u) * 0.5, i);
    }
    // fires
    const fa = Math.min(1, te * 1.5) * (1 - seg(t, 79, 84) * 0.6);
    fires.forEach((fp, fi) => {
      for (let i = 0; i < 26; i++) {
        const ph = (t * 1.6 + i / 26 + fi * 0.13) % 1; const id = Math.floor(t * 1.6 + i / 26 + fi * 0.13) * 131 + i + fi * 7;
        const x = fp.x + (hr(id, 1) - 0.5) * 0.85, z = fp.z + (hr(id, 2) - 0.5) * 0.85;
        const y = fp.y + ph * (0.9 + hr(id, 3) * 0.5);
        const col = ph < 0.3 ? [2.4, 1.9, 0.6] : ph < 0.65 ? [2.2, 0.9, 0.15] : [1.2, 0.3, 0.05];
        A.push(x, y, z, col[0], col[1], col[2], 0.28 * (1 - ph * 0.7), fa * (1 - ph), id);
      }
      for (let i = 0; i < 12; i++) {
        const ph = (t * 0.35 + i / 12 + fi * 0.21) % 1; const id = Math.floor(t * 0.35 + i / 12 + fi * 0.21) * 71 + i + fi * 3;
        S.push(fp.x + (hr(id, 1) - 0.5) * 0.6 + ph * 1.5, fp.y + 1 + ph * 5, fp.z + (hr(id, 2) - 0.5) * 0.6 + ph * 0.5, 0.2, 0.19, 0.18, 0.6 + ph * 2, fa * Math.sin(ph * Math.PI) * 0.45, id);
      }
    });
  }
  // skeleton burning
  if (sk.visible && sk.burn > 0) {
    const k = seg(t, E.skelBurn, E.skelBurn + 0.5);
    for (let i = 0; i < 60; i++) {
      const ph = (t * 2.2 + i / 60) % 1; const id = Math.floor(t * 2.2 + i / 60) * 37 + i;
      const x = sk.x + (hr(id, 1) - 0.5) * 0.6, z = sk.z + (hr(id, 2) - 0.5) * 0.45;
      const y = sk.y + hr(id, 3) * 2.0 + ph * 0.6;
      const col = ph < 0.4 ? [2.4, 1.6, 0.4] : [2.0, 0.6, 0.1];
      A.push(x, y, z, col[0], col[1], col[2], 0.2 * (1 - ph), k * (1 - ph), id);
    }
    for (let i = 0; i < 20; i++) { const ph = (t * 0.8 + i / 20) % 1; const id = Math.floor(t * 0.8 + i / 20) * 19 + i; S.push(sk.x + (hr(id, 1) - 0.5) * 0.5 - ph * 0.8, sk.y + 2 + ph * 2.5, sk.z + (hr(id, 2) - 0.5) * 0.5, 0.25, 0.24, 0.23, 0.4 + ph, k * (1 - ph) * 0.5, id); }
  }
  for (const k in P) P[k].end(camera, HEIGHT);
}

function updateDebris(t) {
  const te = expTime(t);
  for (const id in debrisMeshes) debrisMeshes[id].n = 0;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const d of debris) {
    const dm = debrisMeshes[d.id];
    if (te < 0) { dm.mesh.setMatrixAt(dm.n++, m4.makeScale(0, 0, 0)); continue; }
    const p = d.p0.clone(), v = d.v0.clone(), rot = V(0, 0, 0), w = d.w.clone();
    const dt = 1 / 90; let rest = false;
    for (let s = 0; s * dt < te && !rest; s++) {
      v.y -= 22 * dt; v.multiplyScalar(0.995);
      p.addScaledVector(v, dt); rot.addScaledVector(w, dt);
      const gy = world.top(p.x, p.z, Math.floor(p.y + 0.5)) + 1;
      if (p.y - d.s * 0.5 < gy && v.y < 0) {
        p.y = gy + d.s * 0.5; v.y = -v.y * 0.3; v.x *= 0.55; v.z *= 0.55; w.multiplyScalar(0.5);
        if (v.length() < 1.2) rest = true;
      }
    }
    if (rest) { rot.x = Math.round(rot.x / (Math.PI / 2)) * Math.PI / 2; rot.z = Math.round(rot.z / (Math.PI / 2)) * Math.PI / 2; }
    q.setFromEuler(e.set(rot.x, rot.y, rot.z));
    m4.compose(p, q, V(d.s, d.s, d.s));
    dm.mesh.setMatrixAt(dm.n++, m4);
  }
  for (const id in debrisMeshes) debrisMeshes[id].mesh.instanceMatrix.needsUpdate = true;
}

// ---------- cameras ----------
const shotIndex = (t) => { for (let i = 0; i < TL.shots.length; i++) if (t < TL.shots[i][1]) return i; return TL.shots.length - 1; };
function camFor(t, st) {
  const i = shotIndex(t); const [a, b] = TL.shots[i]; const u = (t - a) / (b - a);
  let pos, look, fov = 50, roll = 0;
  const sk = st.sk, en = st.en, cr = st.cr;
  switch (i) {
    case 0: pos = vl(V(-46, 38, 52), V(-22, 29.5, 27), ease(u)); look = vl(V(6, 24, -8), V(2, 23.2, -2), ease(u)); fov = 52; break;
    case 1: { const th = THREE.MathUtils.degToRad(lerp(98, 138, ease(u))); const r = lerp(16, 12.5, u); pos = V(0.5 + Math.cos(th) * r, lerp(27, 24.2, ease(u)), 0.5 + Math.sin(th) * r); look = V(0.5, 22.6, 0.5); fov = 50; break; }
    case 2: { pos = vl(V(-4.2, 23.6, 6.0), V(-5.0, 23.2, 4.2), ease(u)); const h = V(sk.x, sk.y + 1.6, sk.z); look = vl(V(-11.5, 22.6, -6.5), h, 0.55); fov = 44; break; }
    case 3: {
      const fy = skelState(t).yaw; const phi = lerp(0.35, 2.75, ease(seg(t, 20.6, 23)));
      const ang = fy + phi; const rad = lerp(3.1, 2.4, seg(t, 20.6, 23));
      pos = V(sk.x + Math.sin(ang) * rad, sk.y + lerp(0.95, 2.1, ease(seg(t, 20.6, 23))), sk.z + Math.cos(ang) * rad);
      look = vl(V(sk.x, sk.y + 1.55, sk.z), V(0.5, 22.6, 0.5), ease(seg(t, 21.0, 23))); fov = 46; break;
    }
    case 4: pos = vl(V(3.2, 22.3, -3.0), V(3.9, 22.5, -3.7), ease(u)); look = V(EN1[0], 22.9 + 0.6 * ease(seg(t, 24.2, 26)), EN1[1]); fov = 44; break;
    case 5: { const f = fwdOf(en1Yaw); pos = V(EN1[0] + f[0] * 2.6 + f[1] * 1.3, en.y + 0.35, EN1[1] + f[1] * 2.6 - f[0] * 1.3); look = vl(V(EN1[0], en.y + 2.3, EN1[1]), V(PICK[0] + 0.5, en.y + 0.4, PICK[1] + 0.5), Math.sin(Math.PI * seg(t, 27.3, 29.5)) * 0.8); fov = 52; break; }
    case 6: { const f = fwdOf(en1Yaw); const d = lerp(2.1, 1.25, ease(u)); pos = V(EN1[0] + f[0] * d, en.y + 2.55, EN1[1] + f[1] * d); look = V(EN1[0], en.y + 2.62, EN1[1]); fov = 40; break; }
    case 7: { const f = aimF; const d = lerp(2.3, 1.9, ease(u)); pos = V(P1[0] - f[0] * d - f[1] * 0.75, sk.y + 2.05, P1[1] - f[1] * d + f[0] * 0.75); look = V(EN1[0], groundY(EN1[0], EN1[1]) + 2.0, EN1[1]); fov = 42; break; }
    case 8: { const ar = st.ar; const d = ar.dir; const side = V(-d.z, 0, d.x).normalize(); pos = ar.visible ? ar.pos.clone().addScaledVector(d, -1.1).addScaledVector(side, 0.32).add(V(0, 0.28, 0)) : V(P1[0], 23.5, P1[1]); look = ar.visible ? ar.pos.clone().addScaledVector(d, 3) : TRUNK.clone(); fov = 55; break; }
    case 9: { const f = aimF; const d = lerp(3.8, 3.0, ease(u)) + 1.3 * ease(seg(t, 38.6, 40.5)); pos = V(P1[0] + f[0] * d + f[1] * 0.5, sk.y + 1.45, P1[1] + f[1] * d - f[0] * 0.5); look = vl(V(sk.x, sk.y + 1.6, sk.z), V(EN2[0], sk.y + 2.4, EN2[1]), 0.45 + 0.2 * seg(t, 37.5, 38.5)); fov = 46; break; }
    case 10: pos = vl(V(11.0, groundY(11.0, 8.6) + 0.35, 8.6), V(10.4, groundY(10.4, 8.9) + 0.45, 8.9), u); look = V(cr.x, cr.y + 0.8, cr.z); fov = 50; break;
    case 11: { const f = fwdOf(yawTo(CP1[0], CP1[1], CP2[0], CP2[1])); const sway = Math.sin(u * 2) * 0.3; pos = V(cr.x - f[0] * 3.8 + f[1] * (0.6 + sway * 0.5), cr.y + 2.4, cr.z - f[1] * 3.8 - f[0] * (0.6 + sway * 0.5)); look = V(cr.x + f[0] * 3.5, cr.y + 1.3, cr.z + f[1] * 3.5); fov = 48; break; }
    case 12: { const k = ease2(seg(t, 50, 56.5)); const d = lerp(4.6, 2.1, k); pos = V(CP2[0] + camS12dir[0] * d, cr.y + lerp(1.7, 1.42, k), CP2[1] + camS12dir[1] * d); look = V(CP2[0], cr.y + lerp(1.1, 1.38, k), CP2[1]); fov = lerp(48, 40, k); roll = lerp(0, 0.1, seg(t, 53, 56.5)); break; }
    case 13: pos = vl(V(17.5, 26.8, 15.5), V(16.6, 26.2, 14.6), u); look = V(4.5, 23.2, 1); fov = 52; break;
    case 14: pos = vl(V(15.5, 27, 13.5), V(12.5, 25.5, 10.5), ease(u)); look = V(5, 21.3, 1.5); fov = 48; break;
    case 15: pos = vl(V(9.5, 27.5, 17.5), V(7.5, 26.5, 16), ease(u)); look = vl(V(4, 22.5, 0), V(5, 22.2, 1), u); fov = 50; break;
    case 16: pos = vl(V(12.6, 23.4, 9.6), V(11.8, 23.0, 8.8), ease(u)); look = vl(V(9.6, 22.6, 5.6), V(8.0, 21.6, 4.2), ease(seg(t, 70.5, 72.5))); fov = 46; break;
    case 17: { pos = vl(V(P2[0] + 3.2, sk.y + 1.4, P2[1] + 3.6), V(P2[0] + 2.0, sk.y + 1.7, P2[1] + 2.4), ease(u)); look = V(sk.x, sk.y + 1.3, sk.z); fov = 46; break; }
    case 18: pos = vl(V(9, 23.6, 13), V(30, 40, 42), ease2(u)); look = vl(V(4.8, 21.6, 1.5), V(0, 27, -12), ease2(u)); fov = 50; break;
  }
  return { pos, look, fov, roll, shot: i };
}
function shakeAt(t) {
  let a = 0;
  if (t > E.explode && t < E.explode + 5) a += 0.55 * Math.exp(-(t - E.explode) * 1.3);
  if (t > E.explode - 1.2 && t < E.explode) a += 0.025 * seg(t, E.explode - 1.2, E.explode);
  if (t > E.endScream && t < E.endScreamEnd) a += 0.03;
  return a;
}

// ---------- audio events (for the soundtrack generator) ----------
window.getAudioEvents = () => {
  const ev = [];
  const steps = (fn, name, t0, t1) => { let last = null; for (let t = t0; t < t1; t += 1 / 240) { const s = fn(t); if (!s.visible || s.walkAmt < 0.3) { last = null; continue; } const k = Math.floor(s.phase / Math.PI); if (last !== null && k !== last) ev.push({ t: +t.toFixed(3), type: name }); last = k; } };
  steps(skelState, 'skel_step', 13.9, 78); steps(creeperState, 'creeper_step', 40.9, 56.5); steps(enderState, 'ender_step', 60, 78);
  return { ev, shots: TL.shots };
};

// ---------- frame ----------
const tmpV = new THREE.Vector3();
function update(t) {
  applyWorld(t);
  const env = palette(sunElev(t));
  const se = THREE.MathUtils.degToRad(sunElev(t)), sa = sunAz(t);
  const sunDir = V(Math.cos(se) * Math.cos(sa), Math.sin(se), Math.cos(se) * Math.sin(sa));
  const moonDir = moonDirAt(t);
  skyMat.uniforms.uSun.value.copy(sunDir); skyMat.uniforms.uMoon.value.copy(moonDir);
  skyMat.uniforms.uZen.value.copy(env.zen); skyMat.uniforms.uHor.value.copy(env.hor); skyMat.uniforms.uSunCol.value.copy(env.sun);
  skyMat.uniforms.uGround.value.copy(env.hor).multiplyScalar(0.35);
  skyMat.uniforms.uStars.value = env.stars; skyMat.uniforms.uTime.value = t;
  skyMat.uniforms.uMoonA.value = clamp01(moonDir.y * 8 + 0.3);
  scene.fog.color.copy(env.hor).lerp(env.zen, 0.25);
  const night = env.stars;
  scene.fog.near = lerp(45, 28, night); scene.fog.far = lerp(190, 120, night);
  const dayW = smooth(-7, 1, sunElev(t));
  const useSun = dayW > 0.5;
  const ld = useSun ? sunDir : moonDir;
  dir.color.copy(useSun ? env.lc : C('#9db4ff'));
  dir.intensity = useSun ? 3.0 * (2 * dayW - 1) * smooth(-2, 6, sunElev(t)) + 0.0 : 0.9 * (1 - 2 * dayW) * clamp01(moonDir.y * 4);
  hemi.color.copy(env.hs); hemi.groundColor.copy(env.hg); hemi.intensity = env.hi;
  renderer.toneMappingExposure = env.ex;
  // clouds
  const cOff = t * 1.0 + Math.max(0, Math.min(t, 14) - 7) * 7;
  clouds.position.x = (cOff % 10) - 0; clouds.position.z = 0;
  cloudMat.color.copy(env.hs).lerp(C('#ffffff'), 0.5 * dayW);
  cloudMat.emissive.copy(env.hor).multiplyScalar(0.6 + 0.4 * dayW);
  cloudMat.opacity = lerp(0.55, 0.85, dayW);

  const sk = skelState(t), en = enderState(t), cr = creeperState(t), ar = arrowState(t);
  skel.update(sk); ender.update(en); creeper.update(cr);
  arrow.visible = ar.visible;
  if (ar.visible) { arrow.position.copy(ar.pos); arrow.lookAt(tmpV.copy(ar.pos).add(ar.dir)); arrow.rotateX(ar.wob); }

  // lights
  const tOn = seg(t, E.torchOn, E.torchOn + 0.3);
  torchLights.forEach((l, i) => { l.position.copy(torchPos[i]).add(V(0, 0.15, i < 2 ? 0.25 : -0.25)); l.intensity = tOn * (7 + 1.4 * n1(t * 6, i) + 0.6 * n1(t * 17, i + 5)); });
  torchHead.emissiveIntensity = tOn * 6;
  const te = expTime(t);
  if (te >= 0) {
    expLight.position.copy(EXP).add(V(0, 1.5, 0));
    expLight.intensity = 300 * Math.exp(-(t - E.explode) * 4) + 14 * (0.85 + 0.15 * n1(t * 8, 3)) * Math.min(1, te * 2);
    expLight.position.copy(te < 0.6 ? EXP.clone().add(V(0, 1.5, 0)) : fires[0] ? fires[0].clone().add(V(0, 0.8, 0)) : EXP);
    if (fires[1]) { fireLight.position.copy(fires[Math.min(fires.length - 1, 3)]).add(V(0, 0.8, 0)); fireLight.intensity = 12 * Math.min(1, te * 2) * (0.85 + 0.2 * n1(t * 9, 7)); }
  } else { expLight.intensity = 0; fireLight.intensity = 0; }
  if (en.visible) { endLight.position.set(en.x, en.y + 0.6, en.z); endLight.intensity = 2.0; } else endLight.intensity = 0;

  // camera
  const cm = camFor(t, { sk, en, cr, ar });
  const sh = shakeAt(t);
  camera.position.copy(cm.pos).add(V(n1(t * 22, 1), n1(t * 22, 2), n1(t * 22, 3)).multiplyScalar(sh));
  camera.up.set(0, 1, 0);
  camera.lookAt(cm.look);
  camera.rotateZ(cm.roll + n1(t * 18, 4) * sh * 0.08);
  camera.fov = cm.fov; camera.updateProjectionMatrix();
  sky.position.copy(camera.position);

  // shadow focus
  const focus = cm.look.clone(); const halfSize = cm.shot === 0 || cm.shot === 18 ? 60 : cm.shot === 1 || cm.shot === 13 || cm.shot === 15 ? 32 : 22;
  sc.left = -halfSize; sc.right = halfSize; sc.top = halfSize; sc.bottom = -halfSize; sc.updateProjectionMatrix();
  dir.target.position.copy(focus); dir.position.copy(focus).addScaledVector(ld, 150);
  dir.target.updateMatrixWorld();

  updateDebris(t);
  emitParticles(t, en, sk, cr, ar);
  // shockwave
  if (te >= 0 && te < 0.7) { const r = 0.5 + te * 22; ring.scale.set(r, r, r); ring.position.set(EXP.x, 21.08, EXP.z); ringMat.opacity = Math.pow(1 - te / 0.7, 2) * 0.22; ring.visible = true; } else ring.visible = false;

  // post
  bloom.strength = 0.5 + (te >= 0 ? 0.6 * Math.exp(-(t - E.explode) * 2) : 0);
  const fadeIn = 1 - seg(t, 0, 0.8);
  const fadeOut = seg(t, E.fadeOut[0], E.fadeOut[1]);
  const dip = t > 65.6 && t < 66.6 ? Math.sin(Math.PI * seg(t, 65.6, 66.6)) : 0;
  grade.uniforms.uFade.value = dip;
  grade.uniforms.uFlash.value = t >= E.explode ? 0.85 * Math.exp(-(t - E.explode) * 9) : 0;
  grade.uniforms.uAb.value = (t >= E.explode ? 0.012 * Math.exp(-(t - E.explode) * 1.5) : 0) + (t > E.endScream && t < E.endScreamEnd ? 0.004 : 0);
  grade.uniforms.uTime.value = t;
  grade.uniforms.uTint.value.set(1 + 0.04 * night, 1, 1 + 0.06 * night);
  grade.uniforms.uSat.value = lerp(1.12, 1.0, night);
  return { cm };
}

function drawOverlay(t) {
  octx.clearRect(0, 0, WIDTH, HEIGHT);
  octx.drawImage(canvas, 0, 0);
  const px = WIDTH / 1080;
  if (t > E.titleIn && t < E.titleOut) {
    const a = seg(t, E.titleIn, E.titleIn + 0.3) * (1 - seg(t, E.titleOut - 0.6, E.titleOut));
    drawPixelText(octx, 'THE LAST', WIDTH / 2, HEIGHT * 0.25, 19 * px, { alpha: a, reveal: seg(t, E.titleIn, E.titleIn + 0.8) });
    drawPixelText(octx, 'NIGHT', WIDTH / 2, HEIGHT * 0.25 + 175 * px, 30 * px, { alpha: a, reveal: seg(t, E.titleIn + 0.5, E.titleIn + 1.2), face: ['#ffd28a', '#e08a3a'], shadow: '#3a1a08' });
  }
  if (t > E.endTitleIn && t < E.endTitleOut) {
    const a = seg(t, E.endTitleIn, E.endTitleIn + 0.4) * (1 - seg(t, E.endTitleOut - 0.5, E.endTitleOut));
    drawPixelText(octx, 'SURVIVE', WIDTH / 2, HEIGHT * 0.27, 21 * px, { alpha: a, reveal: seg(t, E.endTitleIn, E.endTitleIn + 0.7) });
    drawPixelText(octx, 'THE NIGHT', WIDTH / 2, HEIGHT * 0.27 + 160 * px, 15 * px, { alpha: a, reveal: seg(t, E.endTitleIn + 0.5, E.endTitleIn + 1.2), face: ['#ffd28a', '#e08a3a'], shadow: '#3a1a08' });
  }
  const f = Math.max(1 - seg(t, 0, 0.8), seg(t, E.fadeOut[0], E.fadeOut[1]));
  if (f > 0) { octx.fillStyle = `rgba(0,0,0,${f})`; octx.fillRect(0, 0, WIDTH, HEIGHT); }
}

window.renderFrame = (t, quality = 0.94) => {
  update(t);
  composer.render();
  drawOverlay(t);
  return overlay.toDataURL('image/jpeg', quality);
};
window.debugInfo = () => ({ cr: [43,48,53].map((t)=>{const c=creeperState(t);return [c.visible,c.x.toFixed(1),c.y.toFixed(1),c.z.toFixed(1)]}), fires: fires.length, exp: expMods.length, debris: debris.length, trunkY: TRUNK.y, pickY, placeY, EN2, P2, calls: renderer.info.render });
window.READY = true;
