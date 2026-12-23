// Series engine: renders any chapter script with the shared voxel world, mobs, FX, sky and post stack.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { buildAtlas, B, tilesFor, tileUV, isCross } from '../blocks.js';
import { World, WorldRenderer, fbm, smooth } from '../world.js';
import { Creeper, Skeleton, Enderman, makeArrow } from '../mobs.js';
import { ParticleLayer, hr } from '../particles.js';
import { drawPixelText } from '../font.js';
import { makePov } from './pov.js';
import { Cast, TYPES } from './actors.js';
import { lerp, clamp01, ease, seg, V, vl, n1, pulse } from './util.js';

const C = (h) => new THREE.Color(h);

export async function boot(series, chIndex, scale = 1) {
  const CH = series.chapters[chIndex];
  const LAND = CH.frame === 'landscape'; // whole video 16:9 (1920x1080)
  const W_ = Math.round((LAND ? 1920 : 1080) * scale), H_ = Math.round((LAND ? 1080 : 1920) * scale);
  // 'game' frame: the 3D view is a 16:9 landscape picture centred in the vertical video, like captured gameplay
  const GAME = CH.frame === 'game';
  const RW = GAME ? Math.round(1440 * scale) : W_, RH = GAME ? Math.round(810 * scale) : H_;
  const GR = GAME ? { x: 0, y: Math.round((H_ - W_ * 9 / 16) / 2), w: W_, h: Math.round(W_ * 9 / 16) } : { x: 0, y: 0, w: W_, h: H_ };
  const offsets = []; { let o = 0; for (const c of series.chapters) { offsets.push(o); o += c.duration; } }
  const OFF = offsets[chIndex];

  // ---------- renderer ----------
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(RW, RH, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, RW / RH, 0.05, 1200);
  scene.fog = new THREE.Fog(0x000000, 30, 150);
  const pov = makePov(scene, camera, CH);

  // ---------- world + persistent events across chapters ----------
  const atlas = buildAtlas();
  const mats = {
    opaque: new THREE.MeshLambertMaterial({ map: atlas.tex, vertexColors: true }),
    cutout: new THREE.MeshLambertMaterial({ map: atlas.tex, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide }),
    glow: new THREE.MeshLambertMaterial({ map: atlas.tex, vertexColors: true, emissiveMap: atlas.tex, emissive: 0xffffff, emissiveIntensity: 0 }),
    water: new THREE.MeshPhongMaterial({ map: atlas.tex, vertexColors: true, transparent: true, opacity: 0.8, shininess: 90, specular: 0x777777, depthWrite: false }),
  };
  // plants/leaves dissolve (dithered) right around the camera so low shots never look through a wall of grass
  mats.cutout.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
      { float cd = length(vViewPosition); float th = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        if (cd < 1.0 + 1.3 * th) discard; }`);
  };
  if (series.types) Object.assign(TYPES, series.types);
  const base = new World(); if (series.buildWorld) series.buildWorld(base); else base.generate(series.world || {});
  const world = base.clone();
  const wr = new WorldRenderer(scene, mats);
  const sim = base.clone();
  const groundCap = series.groundCap ? (x, z) => series.groundCap(base, x, z) : () => 40;
  const simGround = (w) => (x, z) => {
    const fx = x - 0.5, fz = z - 0.5, x0 = Math.floor(fx), z0 = Math.floor(fz);
    const tx = smooth(0.25, 0.75, fx - x0), tz = smooth(0.25, 0.75, fz - z0);
    const h = (a, b) => w.top(a, b, groundCap(a, b)) + 1;
    return lerp(lerp(h(x0, z0), h(x0 + 1, z0), tx), lerp(h(x0, z0 + 1), h(x0 + 1, z0 + 1), tx), tz);
  };
  const groundY = simGround(world);

  // collect world-changing events from every chapter up to this one (global time)
  const terrain = (x, z) => (base.hm[(Math.floor(x) - (-96)) * 192 + (Math.floor(z) - (-96))] ?? 20) + 1;
  const casts = series.chapters.slice(0, chIndex + 1).map((c) => new Cast(c.cast || [], simGround(sim), terrain));
  const evs = [];
  casts.forEach((cast, k) => {
    const off = offsets[k];
    for (const a of cast.all()) for (const o of a.ops) {
      if (o.pick !== undefined) evs.push({ t: off + o.pick, kind: 'pick', b: o.block });
      if (o.place !== undefined) evs.push({ t: off + o.place, kind: 'place', b: o.block, id: o.id ?? B.GRASS });
      if (o.fuse && o.explode !== false) { const p = a.pos(o.fuse[1]); evs.push({ t: off + o.fuse[1], kind: 'exp', at: p, r: o.r ?? 3.4, slowmo: !!o.slowmo, fireFor: o.fireFor ?? 400, fires: o.fires ?? 9, debris: o.debris ?? 150 }); }
    }
    // build: [{ t: [t0, t1], blocks: [[x, y, z, id], ...] }] — blocks appear one after another over the interval
    for (const g of series.chapters[k].build || []) g.blocks.forEach((b, i) => evs.push({ t: off + lerp(g.t[0], g.t[1], g.blocks.length > 1 ? i / (g.blocks.length - 1) : 0), kind: 'block', b }));
    for (const e of series.chapters[k].explosions || []) evs.push({ ...e, t: off + e.t, kind: 'exp', r: e.r ?? 3.4, fireFor: e.fireFor ?? 400, fires: e.fires ?? 9, debris: e.debris ?? 150 });
  });
  evs.sort((a, b) => a.t - b.t);
  const mods = []; // {t, blocks:[[x,y,z,id]]}
  const explosions = [];
  for (const e of evs) {
    if (e.kind === 'pick') { const y = sim.top(e.b[0], e.b[1], groundCap(e.b[0], e.b[1])); const bl = [[e.b[0], y, e.b[1], 0]]; if (isCross(sim.get(e.b[0], y + 1, e.b[1]))) bl.push([e.b[0], y + 1, e.b[1], 0]); for (const m of bl) sim.set(...m); mods.push({ t: e.t, blocks: bl }); }
    else if (e.kind === 'place') { const y = sim.top(e.b[0], e.b[1], groundCap(e.b[0], e.b[1])) + 1; const bl = [[e.b[0], y, e.b[1], e.id]]; sim.set(...bl[0]); mods.push({ t: e.t, blocks: bl }); }
    else if (e.kind === 'block') { sim.set(...e.b); mods.push({ t: e.t, blocks: [e.b] }); }
    else if (e.kind === 'exp') {
      const c = V(e.at[0], 0, e.at[1]); c.y = e.at.length === 3 ? e.at[2] : simGround(sim)(e.at[0], e.at[1]) + 0.6;
      if (e.at.length === 3) { c.set(e.at[0], e.at[1], e.at[2]); }
      const bl = [], removed = [];
      const R = Math.ceil(e.r + 1);
      for (let x = Math.floor(c.x) - R; x <= Math.floor(c.x) + R; x++) for (let z = Math.floor(c.z) - R; z <= Math.floor(c.z) + R; z++) for (let y = Math.floor(c.y) - R; y <= Math.floor(c.y) + R; y++) {
        const b = sim.get(x, y, z); if (!b || b === B.WATER) continue;
        const d = Math.hypot(x + 0.5 - c.x, (y + 0.5 - c.y) * 1.15, z + 0.5 - c.z);
        if (d < e.r + (hr(x * 97 + z * 13, y) - 0.5) * 1.3) { bl.push([x, y, z, 0]); removed.push([x, y, z, b]); }
      }
      for (const m of removed.slice()) { const above = sim.get(m[0], m[1] + 1, m[2]); if (isCross(above) && !bl.some((q) => q[0] === m[0] && q[1] === m[1] + 1 && q[2] === m[2])) { bl.push([m[0], m[1] + 1, m[2], 0]); } }
      for (const m of bl) sim.set(...m);
      mods.push({ t: e.t, blocks: bl });
      const fires = [];
      for (let x = Math.floor(c.x) - 5; x <= Math.floor(c.x) + 5 && fires.length < e.fires; x++) for (let z = Math.floor(c.z) - 5; z <= Math.floor(c.z) + 5 && fires.length < e.fires; z++) {
        const d = Math.hypot(x + 0.5 - c.x, z + 0.5 - c.z); if (d > e.r + 1.2 || d < 1.0) continue;
        if (hr(x * 31 + 7, z * 17 + explosions.length) > 0.33) continue;
        const y = sim.top(x, z, Math.floor(c.y) + 8); if (sim.get(x, y + 1, z) !== 0) continue;
        fires.push(V(x + 0.5, y + 1, z + 0.5));
      }
      const deb = removed.filter((m) => !isCross(m[3]) && hr(m[0] * 7 + m[2], m[1] * 3) < 0.6).slice(0, e.debris);
      explosions.push({ ...e, c, fires, debrisSrc: deb, after: sim.clone(), idx: explosions.length });
    }
  }
  let curKey = -1;
  function applyWorld(tg) {
    let key = 0; while (key < mods.length && mods[key].t <= tg) key++;
    if (key === curKey) return;
    world.data.set(base.data);
    for (let i = 0; i < key; i++) for (const b of mods[i].blocks) world.set(...b);
    if (curKey < 0) wr.buildAll(world);
    else { const lo = Math.min(key, curKey), hi = Math.max(key, curKey); const bl = []; for (let i = lo; i < hi; i++) bl.push(...mods[i].blocks); wr.rebuildAround(world, bl); }
    curKey = key;
  }
  applyWorld(OFF - 0.001);

  // current chapter cast (live ground) — positions use the evolving world
  const cast = new Cast(CH.cast || [], groundY);
  const simCast = casts[chIndex];
  // arrows are precomputed with the deterministic chapter-start world
  const arrows = [];
  for (const a of simCast.all()) a.arrowList().forEach((ar, i) => { const m = makeArrow(); m.visible = false; scene.add(m); arrows.push({ ...ar, i, mesh: m, dir: ar.to.clone().sub(ar.from).normalize() }); });

  // ---------- sky ----------
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uSun: { value: V(0, 1, 0) }, uMoon: { value: V(0, -1, 0) }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color() }, uStars: { value: 0 }, uTime: { value: 0 }, uGround: { value: new THREE.Color() }, uMoonA: { value: 1 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position = p.xyww; }`,
    fragmentShader: `
    varying vec3 vDir; uniform vec3 uSun,uMoon,uZen,uHor,uSunCol,uGround; uniform float uStars,uTime,uMoonA;
    float hash(vec3 p){ p = fract(p*0.3183099+vec3(.1,.2,.3)); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    vec2 proj(vec3 d, vec3 c){ vec3 sx = normalize(cross(c, vec3(0.0,1.0,0.0))); vec3 sy = cross(sx, c); return vec2(dot(d,sx), dot(d,sy)); }
    void main(){
      vec3 d = normalize(vDir); float h = d.y;
      vec3 col = mix(uHor, uZen, pow(clamp(h,0.0,1.0), 0.55));
      float sd = max(dot(d,uSun),0.0); float band = exp(-abs(h)*7.0);
      col += uSunCol * (pow(sd,6.0)*0.45*band + pow(sd,48.0)*0.5 + pow(sd,400.0)*1.5);
      col = mix(col, uGround, smoothstep(0.0,-0.2,h));
      if (dot(d,uSun) > 0.0) { vec2 sp = proj(d,uSun); if (max(abs(sp.x),abs(sp.y)) < 0.045) col = uSunCol*4.0 + vec3(1.2,1.0,0.7); }
      if (dot(d,uMoon) > 0.0) { vec2 mp = proj(d,uMoon); if (max(abs(mp.x),abs(mp.y)) < 0.032) {
        vec2 cell = floor((mp/0.032)*4.0); float cr = hash(vec3(cell, 3.0));
        col = mix(col, vec3(1.25,1.28,1.35)*(cr > 0.7 ? 0.7 : 1.0)*1.6, uMoonA);
      } else col += vec3(0.25,0.3,0.45) * pow(max(dot(d,uMoon),0.0), 300.0) * uMoonA; }
      vec3 q = floor(d*380.0); float s = hash(q);
      if (s > 0.9965 && h > 0.0) col += vec3(0.9,0.95,1.0) * uStars * (0.55 + 0.45*sin(uTime*2.0 + s*500.0)) * smoothstep(0.0,0.2,h) * 1.6;
      gl_FragColor = vec4(col, 1.0);
    }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 16), skyMat); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
  const cloudGeo = (() => {
    const S = 10; const pos = [], nor = [], idx = []; let off = 0;
    for (let i = -40; i < 40; i++) for (let j = -40; j < 40; j++) {
      if (fbm(i / 6, j / 6, 222, 3) < 0.56) continue;
      const g = new THREE.BoxGeometry(S, 3.5, S); g.translate(i * S, 0, j * S);
      pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); idx.push(...Array.from(g.index.array, (k) => k + off)); off += g.attributes.position.count;
    }
    const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); m.setIndex(idx); return m;
  })();
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.82, fog: false, emissive: 0xffffff, emissiveIntensity: 0.3 });
  const clouds = new THREE.Mesh(cloudGeo, cloudMat); clouds.position.y = 78; scene.add(clouds);

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1); scene.add(hemi);
  const dir = new THREE.DirectionalLight(0xffffff, 2);
  dir.castShadow = true; dir.shadow.mapSize.set(4096, 4096); dir.shadow.bias = -0.0004; dir.shadow.normalBias = 0.035;
  const sc = dir.shadow.camera; sc.near = 1; sc.far = 400; scene.add(dir, dir.target);
  const mkPL = (col) => { const l = new THREE.PointLight(col, 0, 0, 2); scene.add(l); return l; };
  const torchPos = series.cabinTorches === false ? [] : [V(-0.5, 22.85, 4.32), V(1.5, 22.85, 4.32), V(1.5, 22.85, -1.7)];
  const torchLights = torchPos.map(() => mkPL(0xffa850));
  const expLight = mkPL(0xff9a40), fireLights = [mkPL(0xff9a48), mkPL(0xff9a48)], endLight = mkPL(0xc040ff);
  const torchStick = new THREE.MeshLambertMaterial({ color: 0x6b4a26 });
  const torchHead = new THREE.MeshLambertMaterial({ color: 0x331a00, emissive: 0xffc060, emissiveIntensity: 0 });
  torchPos.forEach((p, i) => {
    const g = new THREE.Group(); g.position.copy(p);
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.6, 0.125), torchStick); s.position.y = -0.3; g.add(s);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), torchHead); h.position.y = 0.02; g.add(h);
    g.rotation.x = i < 2 ? 0.38 : -0.38; g.position.z += i < 2 ? -0.12 : 0.12; g.position.y -= 0.05; scene.add(g);
  });

  // ---------- mobs ----------
  const rigs = new Map();
  const PL = { add: new ParticleLayer(series.particles?.add ?? 9000, { additive: true }), smoke: new ParticleLayer(series.particles?.smoke ?? 7000, { soft: true }), pix: new ParticleLayer(series.particles?.pix ?? 2500, {}), ...(series.particles?.mist ? { mist: new ParticleLayer(series.particles.mist, { mist: true }) } : {}) };
  const rigCtx = { scene, atlas, mats, world, base, groundY, PL, THREE, series, CH, chIndex };
  const decor = series.decor ? series.decor(rigCtx) : null;
  for (const a of cast.all()) {
    const r = series.rigs?.[a.type] ? series.rigs[a.type](a.spec, rigCtx) : a.type === 'creeper' ? new Creeper() : a.type === 'skeleton' ? new Skeleton() : new Enderman(atlas);
    scene.add(r.root); rigs.set(a.id, r);
  }

  // ---------- debris ----------
  const visibleExps = explosions.filter((e) => e.t < OFF + CH.duration);
  for (const e of visibleExps) {
    e.meshes = {};
    const types = [...new Set(e.debrisSrc.map((m) => m[3]))];
    for (const id of types) {
      const g = new THREE.BoxGeometry(1, 1, 1); const tiles = tilesFor(id); const uv = g.attributes.uv;
      for (let f = 0; f < 6; f++) { const [u0, v0, u1, v1] = tileUV(tiles[f]); for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, lerp(u0, u1, uv.getX(i)), lerp(v0, v1, uv.getY(i))); } }
      const n = e.debrisSrc.filter((m) => m[3] === id).length;
      const mesh = new THREE.InstancedMesh(g, id === B.GLASS || id === B.LEAVES ? mats.cutout : new THREE.MeshLambertMaterial({ map: atlas.tex }), n);
      mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh); e.meshes[id] = { mesh, n: 0 };
    }
    e.debris = e.debrisSrc.map((m, i) => {
      const p = V(m[0] + 0.5, m[1] + 0.5, m[2] + 0.5); const d = p.clone().sub(e.c); d.y = Math.max(d.y, 0) + 1.2; d.normalize();
      const sp = 7 + hr(i + e.idx * 1000, 1) * 12;
      return { id: m[3], p0: p, v0: d.multiplyScalar(sp).add(V((hr(i, 2) - 0.5) * 4, 4 + hr(i, 3) * 8, (hr(i, 4) - 0.5) * 4)), s: 0.32 + hr(i, 5) * 0.5, w: V(hr(i, 6) - 0.5, hr(i, 7) - 0.5, hr(i, 8) - 0.5).multiplyScalar(18) };
    });
  }
  const expTime = (e, tg) => {
    const r = tg - e.t; if (r < 0) return -1;
    if (!e.slowmo) return r;
    if (r < 0.12) return r;
    if (r < 2.2) return 0.12 + (r - 0.12) * 0.22;
    const a = 0.12 + 2.08 * 0.22;
    if (r < 3.2) { const q = r - 2.2; return a + 0.22 * q + 0.39 * q * q; }
    return a + 0.61 + (r - 3.2);
  };
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), eu = new THREE.Euler();
  function updateDebris(tg) {
    for (const e of visibleExps) {
      const te = expTime(e, tg);
      for (const id in e.meshes) e.meshes[id].n = 0;
      const cap = Math.min(te, 9);
      if (te > 9 && e.restCache) { for (const id in e.meshes) e.meshes[id].mesh.visible = true; continue; }
      for (const d of e.debris) {
        const dm = e.meshes[d.id];
        if (te < 0) { dm.mesh.setMatrixAt(dm.n++, m4.makeScale(0, 0, 0)); continue; }
        const p = d.p0.clone(), v = d.v0.clone(), rot = V(0, 0, 0), w = d.w.clone(); const dt = 1 / 90; let rest = false;
        for (let s = 0; s * dt < cap && !rest; s++) {
          v.y -= 22 * dt; v.multiplyScalar(0.995); p.addScaledVector(v, dt); rot.addScaledVector(w, dt);
          const gy = e.after.top(p.x, p.z, Math.floor(p.y + 0.5)) + 1;
          if (p.y - d.s * 0.5 < gy && v.y < 0) { p.y = gy + d.s * 0.5; v.y = -v.y * 0.3; v.x *= 0.55; v.z *= 0.55; w.multiplyScalar(0.5); if (v.length() < 1.2) rest = true; }
        }
        if (rest || te >= 9) { rot.x = Math.round(rot.x / (Math.PI / 2)) * Math.PI / 2; rot.z = Math.round(rot.z / (Math.PI / 2)) * Math.PI / 2; }
        qq.setFromEuler(eu.set(rot.x, rot.y, rot.z)); m4.compose(p, qq, V(d.s, d.s, d.s)); dm.mesh.setMatrixAt(dm.n++, m4);
      }
      for (const id in e.meshes) e.meshes[id].mesh.instanceMatrix.needsUpdate = true;
      if (te > 9) e.restCache = true;
    }
  }

  // ---------- particles ----------
  for (const k in PL) scene.add(PL[k].points);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffe0b0, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64), ringMat); ring.rotation.x = -Math.PI / 2; scene.add(ring);

  // ---------- post ----------
  const rt = new THREE.WebGLRenderTarget(RW, RH, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt); composer.setPixelRatio(1); composer.setSize(RW, RH);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(RW, RH), 0.55, 0.55, 0.92); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uFade: { value: 0 }, uFlash: { value: 0 }, uVig: { value: 0.55 }, uTime: { value: 0 }, uSat: { value: 1.1 }, uCon: { value: 1.06 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uAb: { value: 0 }, uAspect: { value: RW / RH } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uFade,uFlash,uVig,uTime,uSat,uCon,uAb,uAspect; uniform vec3 uTint; varying vec2 vUv;
    float rnd(vec2 c){ return fract(sin(dot(c, vec2(12.9898,78.233)) + uTime*17.0) * 43758.5453); }
    void main(){
      vec2 uv = vUv; vec2 o = (uv-0.5)*uAb;
      vec3 c = vec3(texture2D(tDiffuse, uv+o).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv-o).b);
      float l = dot(c, vec3(0.299,0.587,0.114)); c = mix(vec3(l), c, uSat); c = (c-0.5)*uCon + 0.5; c *= uTint;
      vec2 p = (uv-0.5)*vec2(uAspect*1.25, 1.0); c *= 1.0 - uVig*smoothstep(0.25, 0.85, length(p)*1.15);
      c += (rnd(uv*vec2(1080.0,1920.0)) - 0.5) * 0.028;
      c = mix(c, vec3(1.0,0.97,0.9), uFlash); c *= 1.0 - uFade;
      gl_FragColor = vec4(c, 1.0);
    }`,
  });
  composer.addPass(grade);
  if (CH.raw) { grade.uniforms.uVig.value = 0.12; grade.uniforms.uCon.value = 1.0; } // plain game-capture look
  const overlay = document.createElement('canvas'); overlay.width = W_; overlay.height = H_;
  const octx = overlay.getContext('2d');

  // ---------- environment ----------
  const sunKeys = CH.sun || [[0, -26, 90]];
  function sunAt(t) {
    let k = sunKeys[0];
    if (t <= sunKeys[0][0]) return { e: k[1], a: k[2] };
    for (let i = 0; i < sunKeys.length - 1; i++) {
      const a = sunKeys[i], b = sunKeys[i + 1];
      if (t <= b[0]) { const u = ease((t - a[0]) / (b[0] - a[0])); return { e: lerp(a[1], b[1], u), a: lerp(a[2], b[2], u) }; }
    }
    k = sunKeys[sunKeys.length - 1]; return { e: k[1], a: k[2] };
  }
  const dirFrom = (e, a) => { e = THREE.MathUtils.degToRad(e); a = THREE.MathUtils.degToRad(a); return V(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)); };
  const STOPS = [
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
      if (e <= e1) { const k = (e - e0) / (e1 - e0); const o = {}; for (const key in a) o[key] = a[key].isColor ? a[key].clone().lerp(b[key], k) : lerp(a[key], b[key], k); return o; }
    }
    return STOPS[STOPS.length - 1][1];
  }
  const torchOnAt = CH.torches === true ? -10 : typeof CH.torches === 'number' ? CH.torches : 1e9;

  // ---------- frame context ----------
  function ctxAt(t) {
    const st = new Map(); for (const a of cast.all()) st.set(a.id, a.state(t));
    const X = {
      t, A: (id) => st.get(id),
      body: (id) => { const s = st.get(id); return V(s.x, s.y + cast.get(id).height * 0.5, s.z); },
      head: (id) => { const s = st.get(id); const a = cast.get(id); const r = rigs.get(id); if (r && r.headPos && s.visible) return r.headPos(s); return V(s.x, s.y + a.height - (TYPES[a.type]?.headOff ?? 0.25), s.z); },
      feet: (id) => { const s = st.get(id); return V(s.x, s.y, s.z); },
      arrow: (owner, i) => arrowState(arrows.find((a) => a.owner === owner && a.i === i), t),
      ground: groundY, pov,
    };
    return { st, X };
  }
  function arrowState(a, t) {
    if (!a || t < a.t0) return { visible: false, pos: a ? a.from.clone() : V(0, 0, 0), dir: a ? a.dir : V(1, 0, 0) };
    const L = a.from.distanceTo(a.to); const k = Math.min(1, (t - a.t0) / (a.t1 - a.t0));
    const tip = a.from.clone().addScaledVector(a.dir, L * k);
    const hit = t >= a.t1;
    if (hit && !a.stick) return { visible: false, pos: tip, dir: a.dir, hit, tip };
    const nock = tip.clone().addScaledVector(a.dir, hit ? -0.72 : -1.0);
    const wob = hit ? Math.sin((t - a.t1) * 70) * Math.exp(-(t - a.t1) * 6) * 0.12 : 0;
    return { visible: true, pos: nock, dir: a.dir, wob, hit, tip };
  }
  const shots = CH.shots;
  function shotAt(t) { for (let i = 0; i < shots.length; i++) if (t < shots[i].t[1]) return i; return shots.length - 1; }
  function camAt(t, X) {
    const i = shotAt(t); const s = shots[i]; const u = clamp01((t - s.t[0]) / (s.t[1] - s.t[0]));
    const c = s.cam(u, t, X); c.shot = i; c.shadow = c.shadow ?? s.shadow ?? 24; return c;
  }
  function shakeAt(t, camPos) {
    let a = 0;
    for (const e of explosions) {
      const r = t + OFF - e.t; if (r < -1.2 || r > 6) continue;
      const near = clamp01(16 / (camPos.distanceTo(e.c) + 1));
      if (r >= 0) a += 0.55 * Math.exp(-r * 1.3) * near; else a += 0.02 * seg(r, -1.2, 0);
    }
    for (const [a0, a1, amp] of CH.shake || []) a += amp * pulse(t, a0, a1, 0.1, 0.2);
    return a;
  }

  // ---------- particles ----------
  const tpEvents = [];
  for (const a of simCast.all()) if (a.type === 'enderman') for (const o of a.ops) {
    if (o.tp !== undefined) { tpEvents.push([o.tp - 0.05, a.pos(o.tp - 0.01)]); tpEvents.push([o.tp, o.to]); }
    if (o.fx === 'tp' && o.show !== undefined) tpEvents.push([o.show, o.at || a.pos(o.show + 0.01)]);
    if (o.fx === 'tp' && o.hide !== undefined) tpEvents.push([o.hide - 0.05, a.pos(o.hide - 0.01)]);
  }
  const crumbList = [];
  for (const a of simCast.all()) for (const o of a.ops) {
    if (o.pick !== undefined) crumbList.push([o.pick, o.block, 'grass']);
    if (o.place !== undefined) crumbList.push([o.place, o.block, 'grass']);
  }
  for (const ar of arrows) if (ar.stick) crumbList.push([ar.t1, ar.to, 'wood']); else if (ar.hitActor) crumbList.push([ar.t1, ar.to, 'bone']);
  const poofs = [];
  for (const a of simCast.all()) for (const o of a.ops) if (o.die !== undefined) poofs.push([o.die + 0.9, a]);

  function emit(t, X, camPos) {
    for (const k in PL) PL[k].begin();
    const A = PL.add, S = PL.smoke, Xp = PL.pix;
    const tg = t + OFF;
    const tOn = seg(t, torchOnAt, torchOnAt + 0.3);
    if (tOn > 0) torchPos.forEach((tp, ti) => {
      for (let i = 0; i < 10; i++) {
        const ph = (t * 1.8 + i / 10 + ti * 0.37) % 1; const id = Math.floor(t * 1.8 + i / 10 + ti * 0.37) * 31 + i;
        A.push(tp.x + (hr(id, 1) - 0.5) * 0.06, tp.y + 0.08 + ph * 0.25, tp.z + (hr(id, 2) - 0.5) * 0.06 - (ti < 2 ? 0.04 : -0.04), 1.0, 0.55 - ph * 0.3, 0.15, 0.07 * (1 - ph) * tOn, (1 - ph) * 0.9, id);
      }
      if (t > torchOnAt && t < torchOnAt + 0.6) for (let i = 0; i < 25; i++) { const a = t - torchOnAt; const d = V(hr(i, 3) - 0.5, hr(i, 4), hr(i, 5) - 0.5).multiplyScalar(a * 2.2); A.push(tp.x + d.x, tp.y + d.y, tp.z + d.z, 1, 0.7, 0.3, 0.05, 1 - a / 0.6, i); }
    });
    const night = X.night;
    const FF = series.fireflies || { c: [0, 0], r: 40, n: 90, hole: 5 };
    if (night > 0.05) for (let i = 0; i < FF.n; i++) {
      const cx = FF.c[0] + (hr(i, 11) - 0.5) * FF.r, cz = FF.c[1] + (hr(i, 12) - 0.5) * FF.r; if (Math.hypot(cx - FF.c[0], cz - FF.c[1]) < FF.hole) continue;
      const x = cx + Math.sin(t * 0.4 + i) * 1.2, z = cz + Math.cos(t * 0.33 + i * 2) * 1.2;
      const y = groundY(cx, cz) + 0.4 + hr(i, 13) * 2.2 + Math.sin(t * 0.8 + i * 3) * 0.3;
      const blink = Math.max(0, Math.sin(t * (0.8 + hr(i, 14)) + i * 5));
      A.push(x, y, z, 0.75, 1.0, 0.35, 0.065, night * blink * 0.95, i);
    }
    for (const a of cast.all()) {
      const s = X.A(a.id);
      if (a.type === 'enderman' && s.visible) for (let i = 0; i < 70; i++) {
        const ph = (t * 0.9 + i / 70) % 1; const id = Math.floor(t * 0.9 + i / 70) * 977 + i;
        const ang = hr(id, 1) * Math.PI * 2, rad = 0.4 + hr(id, 2) * 0.7;
        A.push(s.x + Math.cos(ang) * rad * (1 - ph * 0.6), s.y + hr(id, 3) * 2.9 - ph * 0.6, s.z + Math.sin(ang) * rad * (1 - ph * 0.6), 0.75 + hr(id, 4) * 0.25, 0.15, 1.0, 0.09, Math.sin(ph * Math.PI) * 0.9, id);
      }
      if (a.type === 'skeleton' && s.visible && (s.burning || 0) > 0) {
        const k = s.burning;
        for (let i = 0; i < 60; i++) {
          const ph = (t * 2.2 + i / 60) % 1; const id = Math.floor(t * 2.2 + i / 60) * 37 + i; const col = ph < 0.4 ? [2.4, 1.6, 0.4] : [2.0, 0.6, 0.1];
          A.push(s.x + (hr(id, 1) - 0.5) * 0.6, s.y + hr(id, 3) * 2.0 + ph * 0.6, s.z + (hr(id, 2) - 0.5) * 0.45, col[0], col[1], col[2], 0.2 * (1 - ph), k * (1 - ph), id);
        }
        for (let i = 0; i < 20; i++) { const ph = (t * 0.8 + i / 20) % 1; const id = Math.floor(t * 0.8 + i / 20) * 19 + i; S.push(s.x + (hr(id, 1) - 0.5) * 0.5 - ph * 0.8, s.y + 2 + ph * 2.5, s.z + (hr(id, 2) - 0.5) * 0.5, 0.25, 0.24, 0.23, 0.4 + ph, k * (1 - ph) * 0.5, id); }
      }
    }
    tpEvents.forEach(([tt, p], k) => {
      const a = t - tt + 0.35; if (a < 0 || a > 1.6) return;
      const gy = groundY(p[0], p[1]);
      for (let i = 0; i < 160; i++) {
        const st = hr(i, k * 7 + 1) * 0.5; const age = a - st; if (age < 0 || age > 1.0) continue;
        const d = V(hr(i, k * 7 + 2) - 0.5, hr(i, k * 7 + 3) - 0.3, hr(i, k * 7 + 4) - 0.5).normalize(); const r = (1 - Math.exp(-age * 3)) * 1.6;
        A.push(p[0] + d.x * r, gy + 0.2 + hr(i, k * 7 + 5) * 2.8 + d.y * r, p[1] + d.z * r, 0.8, 0.2 + hr(i, 9) * 0.3, 1.0, 0.12 * (1 - age), 1 - age, i);
      }
    });
    crumbList.forEach(([tt, b, kind], k) => {
      const a = t - tt; if (a < 0 || a > 1.4) return;
      const p = b.isVector3 ? b : V(b[0] + 0.5, groundY(b[0] + 0.5, b[1] + 0.5) + 0.2, b[1] + 0.5);
      const cols = kind === 'grass' ? [[0.35, 0.6, 0.2], [0.5, 0.36, 0.25], [0.4, 0.28, 0.2]] : kind === 'wood' ? [[0.45, 0.35, 0.2], [0.35, 0.27, 0.15]] : [[0.4, 0.75, 0.3], [0.85, 0.85, 0.8]];
      for (let i = 0; i < 34; i++) {
        const v = V(hr(i, k + 100) - 0.5, hr(i, k + 101) * 1.2 + 0.4, hr(i, k + 102) - 0.5).multiplyScalar(3.2);
        const y = p.y + v.y * a - 4.9 * a * a; if (y < p.y - 0.6) continue;
        const c = cols[i % cols.length]; Xp.push(p.x + v.x * a, y, p.z + v.z * a, c[0], c[1], c[2], 0.09, 1 - a / 1.4, i + k * 50);
      }
    });
    for (const [pt, a] of poofs) { const age = t - pt; if (age < 0 || age > 1.6) continue; const p = a.pos(pt); const gy = groundY(p[0], p[1]);
      for (let i = 0; i < 40; i++) { const d = V(hr(i, 71) - 0.5, hr(i, 72) * 0.8, hr(i, 73) - 0.5); const u = age / 1.6; S.push(p[0] + d.x * 1.6 * (0.4 + u), gy + 0.3 + d.y * 1.5 + u * 0.8, p[1] + d.z * 1.6 * (0.4 + u), 0.9, 0.9, 0.9, 0.35 + u * 0.4, (1 - u) * 0.85, i); } }
    for (const ar of arrows) { const s = arrowState(ar, t); if (s.visible && !s.hit) for (let i = 0; i < 24; i++) { const back = ar.dir.clone().multiplyScalar(-i * 0.12); A.push(s.tip.x + back.x, s.tip.y + back.y, s.tip.z + back.z, 0.8, 0.85, 1.0, 0.035, 0.5 * (1 - i / 24), i); } }
    // explosions
    for (const e of explosions) {
      const te = expTime(e, tg); if (te < 0) continue;
      const EXP = e.c; const ek = e.idx * 5000;
      if (te < 12) {
        for (let i = 0; i < 260; i++) {
          const st = hr(i + ek, 21) * 0.1, life = 0.35 + hr(i + ek, 22) * 0.75; const age = te - st; if (age < 0 || age > life) continue;
          const d = V(hr(i + ek, 23) - 0.5, hr(i + ek, 24) - 0.25, hr(i + ek, 25) - 0.5).normalize(); const sp = 5 + hr(i + ek, 26) * 11; const r = sp * (1 - Math.exp(-3.2 * age)) / 3.2; const u = age / life;
          const col = u < 0.25 ? [1, 0.95, 0.75] : u < 0.6 ? [1, 0.55, 0.12] : [0.7, 0.18, 0.05];
          A.push(EXP.x + d.x * r, EXP.y + d.y * r + age * 1.5, EXP.z + d.z * r, col[0] * 0.9, col[1] * 0.9, col[2] * 0.9, 0.4 + u * 0.9, (1 - u) * 0.3, i);
        }
        for (let i = 0; i < 40; i++) {
          const st = hr(i + ek, 31) * 0.35, life = 0.5 + hr(i + ek, 32) * 0.6; const age = te - st; if (age < 0 || age > life) continue;
          const d = V(hr(i + ek, 33) - 0.5, hr(i + ek, 34) * 0.8, hr(i + ek, 35) - 0.5); const u = age / life; const g = lerp(0.85, 0.45, u);
          S.push(EXP.x + d.x * 6, EXP.y + d.y * 4 + age * 0.5, EXP.z + d.z * 6, g, g, g * 0.98, lerp(2.8, 1.0, u) * (0.6 + hr(i, 36) * 0.6), (1 - u) * 0.38, i);
        }
        for (let i = 0; i < 550; i++) {
          const st = Math.pow(hr(i + ek, 41), 1.7) * 9.0, life = 3 + hr(i + ek, 42) * 4; const age = te - st; if (age < 0 || age > life) continue;
          const u = age / life; const a0 = hr(i + ek, 43) * Math.PI * 2, r0 = Math.sqrt(hr(i + ek, 44)) * (st < 0.3 ? 2.5 : 2.2);
          const out = st < 0.3 ? (1 - Math.exp(-age * 2)) * 1.5 : 0;
          const x = EXP.x + Math.cos(a0) * (r0 + out) - age * 0.55 + Math.sin(age + i) * 0.3, z = EXP.z + Math.sin(a0) * (r0 + out) - age * 0.35;
          const y = EXP.y - 0.8 + age * (0.9 + hr(i + ek, 45) * 1.4) + (st < 0.3 ? (1 - Math.exp(-age * 2)) * 3 : 0);
          const g = lerp(0.1, 0.2, hr(i + ek, 46)) * (st < 0.3 ? 0.9 : 1);
          S.push(x, y, z, g, g * 0.97, g * 0.95, lerp(1.0, 3.2, u) * (0.7 + hr(i + ek, 47) * 0.6), Math.sin(Math.min(1, u * 6) * Math.PI / 2) * (1 - u) * 0.45, i);
        }
        for (let i = 0; i < 260; i++) {
          const life = 1.2 + hr(i + ek, 51) * 2.2; if (te > life) continue;
          const v = V(hr(i + ek, 52) - 0.5, 0.35 + hr(i + ek, 53), hr(i + ek, 54) - 0.5).normalize().multiplyScalar(6 + hr(i + ek, 55) * 14);
          const y = EXP.y + v.y * te - 7 * te * te; if (y < EXP.y - 1) continue;
          A.push(EXP.x + v.x * te, y, EXP.z + v.z * te, 2.2, 1.0, 0.25, 0.07, 1 - te / life, i);
        }
        for (let i = 0; i < 260; i++) {
          const life = 1.4 + hr(i + ek, 61) * 1.5; if (te > life) continue;
          const a = hr(i + ek, 62) * Math.PI * 2; const r = 2 + (1 - Math.exp(-te * 2.5)) * (4 + hr(i + ek, 63) * 3.5); const u = te / life;
          S.push(EXP.x + Math.cos(a) * r, EXP.y - 0.4 + hr(i, 64) * 0.8 + te * 0.4, EXP.z + Math.sin(a) * r, 0.38, 0.33, 0.27, lerp(0.7, 1.8, u), (1 - u) * 0.5, i);
        }
      }
      // fires
      const fireEnd = e.t + e.fireFor;
      if (tg > fireEnd + 2) continue;
      const fa = Math.min(1, te * 1.5) * (1 - seg(tg, fireEnd - 4, fireEnd));
      e.fires.forEach((fp, fi) => {
        if (fp.distanceTo(camPos) > 70) return;
        for (let i = 0; i < 26; i++) {
          const ph = (t * 1.6 + i / 26 + fi * 0.13) % 1; const id = Math.floor(t * 1.6 + i / 26 + fi * 0.13) * 131 + i + fi * 7 + ek;
          const col = ph < 0.3 ? [2.4, 1.9, 0.6] : ph < 0.65 ? [2.2, 0.9, 0.15] : [1.2, 0.3, 0.05];
          A.push(fp.x + (hr(id, 1) - 0.5) * 0.85, fp.y + ph * (0.9 + hr(id, 3) * 0.5), fp.z + (hr(id, 2) - 0.5) * 0.85, col[0], col[1], col[2], 0.28 * (1 - ph * 0.7), fa * (1 - ph), id);
        }
        for (let i = 0; i < 12; i++) {
          const ph = (t * 0.35 + i / 12 + fi * 0.21) % 1; const id = Math.floor(t * 0.35 + i / 12 + fi * 0.21) * 71 + i + fi * 3 + ek;
          S.push(fp.x + (hr(id, 1) - 0.5) * 0.6 + ph * 1.5, fp.y + 1 + ph * 5, fp.z + (hr(id, 2) - 0.5) * 0.6 + ph * 0.5, 0.2, 0.19, 0.18, 0.6 + ph * 2, fa * Math.sin(ph * Math.PI) * 0.45, id);
        }
      });
    }
    for (const a of cast.all()) { const r = rigs.get(a.id); if (r.emit) { const s = X.A(a.id); if (s.visible) r.emit(t, s, PL, X, camPos); } }
    if (decor && decor.emit) decor.emit(t, X, PL, camPos);
    for (const k in PL) PL[k].end(camera, RH);
  }

  // ---------- frame update ----------
  const tmpV = V(0, 0, 0);
  function update(t) {
    const tg = t + OFF;
    applyWorld(tg);
    const sn = sunAt(t); const env = palette(sn.e);
    const sunDir = dirFrom(sn.e, sn.a);
    const moonDir = dirFrom(Math.max(-12, Math.min(55, -sn.e * 1.7)), sn.a + 180);
    skyMat.uniforms.uSun.value.copy(sunDir); skyMat.uniforms.uMoon.value.copy(moonDir);
    skyMat.uniforms.uZen.value.copy(env.zen); skyMat.uniforms.uHor.value.copy(env.hor); skyMat.uniforms.uSunCol.value.copy(env.sun);
    skyMat.uniforms.uGround.value.copy(env.hor).multiplyScalar(0.35); skyMat.uniforms.uStars.value = env.stars; skyMat.uniforms.uTime.value = tg;
    skyMat.uniforms.uMoonA.value = clamp01(moonDir.y * 8 + 0.3);
    scene.fog.color.copy(env.hor).lerp(env.zen, 0.25);
    const night = env.stars;
    scene.fog.near = lerp(45, 28, night) * (CH.fogScale || 1); scene.fog.far = lerp(190, 120, night) * (CH.fogScale || 1);
    const dayW = smooth(-7, 1, sn.e); const useSun = dayW > 0.5; const ld = useSun ? sunDir : moonDir;
    dir.color.copy(useSun ? env.lc : C('#9db4ff'));
    dir.intensity = useSun ? 3.0 * (2 * dayW - 1) * smooth(-2, 6, sn.e) : 0.9 * (1 - 2 * dayW) * clamp01(moonDir.y * 4);
    hemi.color.copy(env.hs); hemi.groundColor.copy(env.hg); hemi.intensity = env.hi;
    renderer.toneMappingExposure = env.ex * (CH.exposure || 1);
    let cOff = tg * 1.0; for (const [a, b, m] of CH.timelapse || []) cOff += Math.max(0, Math.min(t, b) - a) * m;
    clouds.position.x = cOff % 10;
    cloudMat.color.copy(env.hs).lerp(C('#ffffff'), 0.5 * dayW); cloudMat.emissive.copy(env.hor).multiplyScalar(0.6 + 0.4 * dayW); cloudMat.opacity = lerp(0.55, 0.85, dayW);

    const { st, X } = ctxAt(t); X.night = night * 0.95 * (CH.fireflies === false ? 0 : 1); X.sunE = sn.e; X.nightRaw = night;
    for (const a of cast.all()) { const s = st.get(a.id); const r = rigs.get(a.id); r.update(s, X); if (!r.ownFall) r.root.rotation.z = (s.fall || 0) * Math.PI / 2; }
    for (const ar of arrows) { const s = arrowState(ar, t); ar.mesh.visible = s.visible; if (s.visible) { ar.mesh.position.copy(s.pos); ar.mesh.lookAt(tmpV.copy(s.pos).add(s.dir)); ar.mesh.rotateX(s.wob); } }

    const tOn = seg(t, torchOnAt, torchOnAt + 0.3);
    torchLights.forEach((l, i) => { l.position.copy(torchPos[i]).add(V(0, 0.15, i < 2 ? 0.25 : -0.25)); l.intensity = tOn * (7 + 1.4 * n1(tg * 6, i) + 0.6 * n1(tg * 17, i + 5)); });
    torchHead.emissiveIntensity = tOn * 6;

    const cm = camAt(t, X);
    if (decor && decor.update) decor.update(t, X, { night, env, sun: sn, dayW, camPos: cm.pos, tg, mats });
    // explosion + fire lights
    let flash = 0, ab = 0, bl = 0; expLight.intensity = 0;
    const activeFires = [];
    for (const e of explosions) {
      const r = tg - e.t; if (r < 0) continue;
      if (r < 4) { expLight.position.copy(e.c).add(V(0, 1.5, 0)); expLight.intensity = Math.max(expLight.intensity, 170 * Math.exp(-r * 4)); flash = Math.max(flash, 0.4 * Math.exp(-r * 14) * clamp01(30 / (cm.pos.distanceTo(e.c) + 1))); ab = Math.max(ab, 0.012 * Math.exp(-r * 1.5)); bl = Math.max(bl, 0.3 * Math.exp(-r * 2)); }
      const fa = Math.min(1, (expTime(e, tg)) * 2) * (1 - seg(tg, e.t + e.fireFor - 4, e.t + e.fireFor));
      if (fa > 0) for (const f of e.fires) activeFires.push([f, fa]);
    }
    activeFires.sort((a, b) => a[0].distanceTo(cm.pos) - b[0].distanceTo(cm.pos));
    fireLights.forEach((l, i) => { const f = activeFires[i * 2]; if (!f) { l.intensity = 0; return; } l.position.copy(f[0]).add(V(0, 0.8, 0)); l.intensity = 7 * f[1] * (0.85 + 0.2 * n1(tg * 9, 7 + i)); });
    let nearEnd = null, nd = 1e9;
    for (const a of cast.all()) { const s = st.get(a.id); if (a.type === 'enderman' && s.visible) { const d = cm.pos.distanceTo(V(s.x, s.y, s.z)); if (d < nd) { nd = d; nearEnd = s; } } }
    if (nearEnd) { endLight.position.set(nearEnd.x, nearEnd.y + 0.6, nearEnd.z); endLight.intensity = 0.9; } else endLight.intensity = 0;

    const sh = shakeAt(t, cm.pos);
    const hand = 0.012 * (cm.hand ?? 1);
    camera.position.copy(cm.pos).add(V(n1(tg * 22, 1) * sh + n1(tg * 0.7, 11) * hand, n1(tg * 22, 2) * sh + n1(tg * 0.6, 12) * hand, n1(tg * 22, 3) * sh + n1(tg * 0.8, 13) * hand));
    camera.up.set(0, 1, 0); camera.lookAt(cm.look);
    camera.rotateZ(cm.roll + n1(tg * 18, 4) * sh * 0.08);
    const fs = CH.fovScale || 1; camera.fov = fs === 1 ? cm.fov : Math.min(cm.fov * fs, 66); camera.updateProjectionMatrix();
    sky.position.copy(camera.position);
    const hs = cm.shadow * (CH.fovScale || 1); sc.left = -hs; sc.right = hs; sc.top = hs; sc.bottom = -hs; sc.updateProjectionMatrix();
    dir.target.position.copy(cm.look); dir.position.copy(cm.look).addScaledVector(ld, 150); dir.target.updateMatrixWorld();

    updateDebris(tg);
    emit(t, X, cm.pos);
    if (pov) { const pr = rigs.get(CH.pov.id); if (pr) pr.root.visible = false; pov.update(t, X); }
    ring.visible = false;
    for (const e of explosions) { const te = expTime(e, tg); if (te >= 0 && te < 0.7) { const r = 0.5 + te * 22; ring.scale.set(r, r, r); ring.position.set(e.c.x, e.c.y - 0.5, e.c.z); ringMat.opacity = Math.pow(1 - te / 0.7, 2) * 0.22; ring.visible = true; } }
    bloom.strength = (CH.raw ? 0.22 : 0.5) + bl;
    let dip = 0; for (const d of CH.dips || []) dip = Math.max(dip, t > d - 0.5 && t < d + 0.5 ? Math.sin(Math.PI * seg(t, d - 0.5, d + 0.5)) : 0);
    grade.uniforms.uFade.value = dip; grade.uniforms.uFlash.value = flash; grade.uniforms.uAb.value = ab;
    grade.uniforms.uTime.value = tg;
    grade.uniforms.uTint.value.set(1 + 0.04 * night, 1, 1 + 0.06 * night); grade.uniforms.uSat.value = lerp(1.12, 1.0, night);
    return cm;
  }

  function drawOverlay(t) {
    octx.clearRect(0, 0, W_, H_);
    if (GAME) { octx.fillStyle = '#000'; octx.fillRect(0, 0, W_, H_); octx.imageSmoothingQuality = 'high'; octx.drawImage(canvas, GR.x, GR.y, GR.w, GR.h); } else octx.drawImage(canvas, 0, 0);
    if (pov) pov.hud(octx, t, W_, H_, GR);
    const px = W_ / 1080; const card = CH.card || { t0: 0.8, t1: 5.5 };
    if (CH.title && t > card.t0 && t < card.t1) {
      const a = seg(t, card.t0, card.t0 + 0.4) * (1 - seg(t, card.t1 - 0.6, card.t1));
      drawPixelText(octx, (series.cardLabel || 'CHAPTER') + ' ' + (CH.number ?? chIndex + 1), W_ / 2, H_ * 0.2, 9 * px, { alpha: a * 0.9, reveal: seg(t, card.t0, card.t0 + 0.5) });
      CH.title.forEach((line, i) => drawPixelText(octx, line, W_ / 2, H_ * 0.2 + (110 + i * 150) * px, Math.min(24, Math.floor(150 / line.length)) * px,
        { alpha: a, reveal: seg(t, card.t0 + 0.3 + i * 0.4, card.t0 + 1.0 + i * 0.4), face: i === CH.title.length - 1 ? ['#ffd28a', '#e08a3a'] : ['#f4f4f4', '#bdbdbd'], shadow: i === CH.title.length - 1 ? '#3a1a08' : '#2a2a2a' }));
    }
    for (const c of CH.texts || []) if (t > c.t0 && t < c.t1) {
      const a = seg(t, c.t0, c.t0 + 0.4) * (1 - seg(t, c.t1 - 0.6, c.t1));
      c.lines.forEach((line, i) => drawPixelText(octx, line, W_ / 2, H_ * (c.y ?? 0.22) + i * (c.gap ?? 150) * px, (c.px?.[i] ?? 14) * px, { alpha: a, reveal: seg(t, c.t0 + i * 0.4, c.t0 + 0.7 + i * 0.4), face: c.gold?.[i] ? ['#ffd28a', '#e08a3a'] : ['#f4f4f4', '#bdbdbd'], shadow: c.gold?.[i] ? '#3a1a08' : '#2a2a2a' }));
    }
    const f = Math.max(1 - seg(t, 0, 0.8), seg(t, CH.duration - 1.2, CH.duration - 0.05));
    if (f > 0) { octx.fillStyle = `rgba(0,0,0,${f})`; octx.fillRect(0, 0, W_, H_); }
  }

  window.renderFrame = (t, q = 0.94) => { update(t); composer.render(); drawOverlay(t); return overlay.toDataURL('image/jpeg', q); };

  // ---------- audio cue export ----------
  window.getAudioCues = () => {
    const sfx = [];
    const camInfo = (t, pos) => {
      const { X } = ctxAt(t); const cm = camAt(t, X);
      const fwd = cm.look.clone().sub(cm.pos).normalize(); const right = V(-fwd.z, 0, fwd.x).normalize();
      const d = pos.distanceTo(cm.pos); const rel = pos.clone().sub(cm.pos).normalize();
      return { gain: Math.max(0.1, Math.min(1, 7 / (d + 1.5))), pan: Math.max(-0.8, Math.min(0.8, rel.dot(right))), dist: d };
    };
    const push = (o, pos) => { if (pos) Object.assign(o, camInfo(o.t, pos)); sfx.push(o); };
    for (const a of cast.all()) {
      let last = null;
      for (let t = 0; t < CH.duration; t += 1 / 200) {
        const s = a.state(t); if (!s.visible || s.walkAmt < 0.3) { last = null; continue; }
        const k = Math.floor(s.phase / Math.PI); if (last !== null && k !== last) push({ t: +t.toFixed(3), type: TYPES[a.type]?.step ?? a.type + '_step', run: s.run, actor: a.id }, V(s.x, s.y, s.z)); last = k;
      }
      const P3 = (t) => { const p = a.pos(t); return V(p[0], groundY(p[0], p[1]) + 1.5, p[1]); };
      for (const o of a.ops) {
        if (o.tp !== undefined) { push({ t: o.tp - 0.08, type: 'tp_out' }, P3(o.tp - 0.1)); push({ t: o.tp, type: 'tp_in' }, P3(o.tp + 0.05)); }
        if (o.fx === 'tp' && o.show !== undefined) push({ t: o.show, type: 'tp_in' }, P3(o.show + 0.05));
        if (o.fx === 'tp' && o.hide !== undefined) push({ t: o.hide - 0.08, type: 'tp_out' }, P3(o.hide - 0.1));
        if (o.scream) push({ t: o.scream[0], t1: o.scream[1], type: a.type === 'enderman' ? 'scream' : 'rattle' }, P3(o.scream[0]));
        if (o.pick !== undefined) push({ t: o.pick, type: 'pick' }, P3(o.pick));
        if (o.place !== undefined) push({ t: o.place, type: 'place' }, P3(o.place));
        if (o.fuse) push({ t: o.fuse[0], t1: o.fuse[1], type: 'fuse', explode: o.explode !== false }, P3(o.fuse[0]));
        if (o.burn) push({ t: o.burn[0], t1: o.burn[1], type: 'burn' }, P3(o.burn[0]));
        if (o.knock !== undefined) push({ t: o.knock, type: 'whoosh' }, P3(o.knock));
        if (o.die !== undefined) { push({ t: o.die, type: 'hurt' }, P3(o.die)); push({ t: o.die + 0.9, type: 'poof' }, P3(o.die)); }
        if (o.aim) { let prev = o.aim[0] + 0.35; for (const f of o.fire || []) { push({ t: prev + 0.1, t1: f, type: 'bow_draw' }, P3(f)); prev = f + 0.25; } }
        if (o.growl) for (const g of o.growl) push({ t: g, type: 'growl' }, P3(g));
        if (o.sfx !== undefined) push({ ...o, t: o.sfx, type: o.type, actor: a.id }, P3(o.sfx));
        if (o.talk) push({ t: o.talk[0], t1: o.talk[1], type: 'voice', voice: o.voice ?? a.spec.voice ?? 1, mood: o.mood, actor: a.id }, P3(o.talk[0]));
      }
    }
    for (const ar of arrows) {
      push({ t: ar.t0, type: 'bow_release' }, ar.from);
      push({ t: ar.t0, t1: ar.t1, type: 'arrow_fly' }, ar.from.clone().lerp(ar.to, 0.5));
      push({ t: ar.t1, type: ar.stick ? 'arrow_wood' : 'arrow_mob' }, ar.to);
    }
    for (const e of explosions) { const tl = e.t - OFF; if (tl >= -0.2 && tl < CH.duration) push({ t: tl, type: 'explosion', slowmo: e.slowmo }, e.c); }
    for (const g of CH.build || []) { let last = -1; g.blocks.forEach((b, i) => { const t = lerp(g.t[0], g.t[1], g.blocks.length > 1 ? i / (g.blocks.length - 1) : 0); if (t - last < 0.11) return; last = t; push({ t, type: b[3] ? 'place' : 'pick' }, V(b[0] + 0.5, b[1] + 0.5, b[2] + 0.5)); }); }
    for (const x of CH.sfx || []) sfx.push({ gain: 1, pan: 0, ...x });
    if (decor && decor.sfx) for (const x of decor.sfx(CH)) push(x, x.pos ? V(...x.pos) : null);
    // continuous beds sampled every 0.5 s
    const beds = [];
    for (let t = 0; t < CH.duration; t += 0.5) {
      const { X } = ctxAt(t); const cm = camAt(t, X); const tg = t + OFF;
      let fire = 0;
      for (const e of explosions) { const r = tg - e.t; if (r < 0.3 || r > e.fireFor) continue; for (const f of e.fires) fire += 1 / (1 + f.distanceTo(cm.pos) / 5); }
      const bed = { t, night: palette(sunAt(t).e).stars, fire: Math.min(1.5, fire * 0.25), torch: torchPos.length ? seg(t, torchOnAt, torchOnAt + 0.3) * Math.max(0, 1 - cm.pos.distanceTo(V(0.5, 22, 2)) / 25) : 0, shot: cm.shot };
      if (decor && decor.bed) Object.assign(bed, decor.bed(t, X, cm.pos, bed));
      beds.push(bed);
    }
    return { duration: CH.duration, music: CH.music || [], sfx: sfx.sort((a, b) => a.t - b.t), beds, cuts: shots.map((s) => s.t[0]), cardT: (CH.card || { t0: 0.8 }).t0 };
  };
  window.debugCam = (t) => { const { X, st } = ctxAt(t); const c = camAt(t, X); return { pos: c.pos.toArray(), look: c.look.toArray(), shot: c.shot, actors: [...st.values()].map((s) => [s.id, s.visible, +s.x.toFixed(2), +s.y.toFixed(2), +s.z.toFixed(2), +s.yaw.toFixed(2)]) }; };
  window.scanCams = (step = 0.1) => { const bad = []; for (let t = 0; t < CH.duration; t += step) { applyWorld(t + OFF); const { X, st } = ctxAt(t); const c = camAt(t, X); const p = c.pos; const nan = !isFinite(p.x + p.y + p.z + c.look.x + c.look.y + c.look.z) || [...st.values()].some((s) => !isFinite(s.x + s.y + s.z + s.yaw));
    let hit = 0; for (const [dx, dy, dz] of [[0, 0, 0], [0.15, 0, 0], [-0.15, 0, 0], [0, 0.15, 0], [0, -0.15, 0], [0, 0, 0.15], [0, 0, -0.15]]) { const b = world.get(Math.floor(p.x + dx), Math.floor(p.y + dy), Math.floor(p.z + dz)); if (b && b !== 9 && !isCross(b)) hit = b; }
    if (nan || hit) bad.push([+t.toFixed(2), c.shot, nan ? 'NaN' : 'block' + hit]); } return bad; };
  // top-down walkability map: '#' solid at head height (1.0-1.8 above ground), '~' water, '.' free
  window.mapAt = (x0, x1, z0, z1) => { const rows = []; for (let z = z0; z <= z1; z++) { let r = ''; for (let x = x0; x <= x1; x++) { const g = groundY(x + 0.5, z + 0.5); let c = '.'; for (const dy of [1.0, 1.7]) { const b = world.get(x, Math.floor(g + dy), z); if (b && !isCross(b)) c = b === 9 ? '~' : '#'; } r += c; } rows.push(r); } return rows; };
  window.debugInfo = () => ({ chapter: chIndex + 1, offset: OFF, mods: mods.length, explosions: explosions.map((e) => [+(e.t - OFF).toFixed(2), e.c.toArray().map((v) => +v.toFixed(1)), e.fires.length]), arrows: arrows.map((a) => [a.owner, +a.t0.toFixed(2), +a.t1.toFixed(2), a.stick, a.hitActor]), size: [W_, H_] });
  window.READY = true;
}
