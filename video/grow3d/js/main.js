import * as THREE from "three";
import { initTimeline, TL, clamp, lerp, ease, noise } from "./lib.js";
import { buildGrowCity, updateGrowCity, focusShadow } from "./cityg.js";
import { buildHome } from "./home.js";
import { buildHigh, updateHigh } from "./high.js";
import { buildStudio, updateStudio } from "./studio.js";
import { buildSpace2, updateSpace2, buildISS } from "./space2.js";
import { buildShots } from "./shots.js";
import { storyMin, H, clockStr, hStr } from "./grow.js";
import * as O from "./overlay.js";
import { hud2 } from "./ov2.js";
import * as FX from "./fx.js";
import { upgradeAll } from "./upgrade.js";

const tl = await (await fetch("timeline.json")).json();
initTimeline(tl);
await Promise.all([document.fonts.load("40px 'DM Serif'"), document.fonts.load("italic 40px 'DM Serif'"), document.fonts.load("600 40px Inter"), document.fonts.load("800 40px Inter")]);

const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
R.setSize(1920, 1080); R.setPixelRatio(1);
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 0.95;
R.localClippingEnabled = true;

const city = new THREE.Scene(); const W = buildGrowCity(city);
const home = buildHome(); const high = buildHigh(); const studio = buildStudio(); const space = buildSpace2(); const iss = buildISS();
const cam = new THREE.PerspectiveCamera(35, 16 / 9, 0.05, 30000);
const issCam = new THREE.PerspectiveCamera(35, 16 / 9, 0.1, 500);
const SH = buildShots();
const post = FX.makePost(R);
const UP = upgradeAll(R, { city, W, home, high, studio, space, iss });
await new Promise((r) => setTimeout(r, 1500));
window.SHOTS = SH.map((s) => [s.t0, s.t1, s.set]);

function findShot(t) { for (const s of SH) if (t >= s.t0 && t < s.t1) return s; return SH[SH.length - 1]; }
const SETS = { city: { near: 0.1, far: 60000 }, home: { near: 0.03, far: 200 }, high: { near: 5, far: 3e6 }, studio: { near: 0.05, far: 300 }, space: { near: 0.002, far: 5000 } };

window.renderFrame = (t, frame) => {
  const s = findShot(t);
  const u = clamp((t - s.t0) / (s.t1 - s.t0));
  const st = s.state ? s.state(t, u) : {};
  let scene, obj;
  if (s.set === "city") { updateGrowCity(W, t, st); city.updateMatrixWorld(true); scene = city; obj = W; }
  else if (s.set === "home") { s.home && s.home(home, t, u); home.scene.updateMatrixWorld(true); scene = home.scene; obj = home; }
  else if (s.set === "high") { updateHigh(high, t, st); high.scene.updateMatrixWorld(true); scene = high.scene; obj = high; }
  else if (s.set === "studio") { updateStudio(studio, t, st); studio.scene.updateMatrixWorld(true); scene = studio.scene; obj = studio; }
  else { scene = space.scene; obj = space; updateSpace2(space, t, st, null); space.scene.updateMatrixWorld(true); }

  const c = s.cam(t, u, obj);
  let p = new THREE.Vector3(...c.p), l = new THREE.Vector3(...c.l);
  const shk = typeof s.shake === "function" ? s.shake(t) : s.shake || 0;
  const d = p.distanceTo(l);
  const hh = 0.005 + shk;
  const n = (k) => noise(t * (shk > 0.05 ? 9 : 0.8), k);
  l.add(new THREE.Vector3(n(1), n(2), n(3)).multiplyScalar(hh * d * 0.5));
  cam.position.copy(p); cam.fov = c.fov || 35;
  const SD = SETS[s.set];
  cam.near = c.near ?? (s.set === "high" ? Math.max(2, d * 0.004) : s.set === "city" ? Math.max(0.1, d * 0.004) : SD.near); cam.far = c.far ?? SD.far;
  cam.updateProjectionMatrix();
  cam.up.set(Math.sin(c.roll || 0), Math.cos(c.roll || 0), 0);
  cam.lookAt(l);
  if (shk > 0.05) cam.rotateZ(n(5) * shk * 0.05);
  if (s.set === "space") { updateSpace2(space, t, st, cam); space.scene.updateMatrixWorld(true); }
  if (s.set === "city") {
    const f = st.focus || [st.dan ? st.dan.x : 8, st.dan ? st.dan.h * 0.5 : 1, st.dan ? st.dan.z : 1, st.dan ? Math.max(12, st.dan.h * 0.9) : 14];
    focusShadow(W, f[0], f[1], f[2], f[3]);
    W.fog.near = Math.max(140, d * 1.5); W.fog.far = Math.max(1000, d * 9);
  }
  FX.U.time.value = t;
  UP.frame(s.set, t, st, obj, cam);
  const sunDir = s.set === "city" ? W.sunDir : s.set === "high" ? high.sunDir : s.set === "space" ? space.sunDir : null;
  let issPair = null;
  if (c.iss) {
    issCam.quaternion.copy(cam.quaternion); issCam.fov = cam.fov;
    const v = new THREE.Vector3(...c.iss).applyQuaternion(cam.quaternion);
    issCam.position.copy(v.negate()); issCam.updateProjectionMatrix();
    iss.iss.rotation.set(0, c.issRy || 0, 0); iss.scene.updateMatrixWorld(true);
    issPair = [iss.scene, issCam];
  }
  post.render(scene, cam, { look: s.set, sunDir, iss: issPair, ...(s.fx ? s.fx(t, u) : {}) });
  const P = s.post ? s.post(t, u) : {};
  const ctx = O.ctx;
  ctx.save(); ctx.filter = `saturate(${P.sat ?? 1})`; ctx.drawImage(R.domElement, 0, 0); ctx.restore();
  if (window.CLEAN) return O.canvas.toDataURL("image/jpeg", 0.95);
  if (s.ov) s.ov(t, u, obj, cam);
  O.finish(frame, { flash: P.flash || 0, tint: P.tint, vignette: P.vignette ?? 1, fade: P.fade ?? 1 });
  O.bars();
  if (s.hud !== false) {
    const m = s.clock ? s.clock(t) : storyMin(t);
    const tv7 = TL.LINES.find((L) => L.seg === "vo7").start;
    const shrinking = t > tv7 + 1.2;
    const cm = t > tv7 - 2.5 ? 121 + Math.max(0, t - tv7) / 12 : Math.min(m, 120);
    hud2(clockStr(cm), hStr(H(m)), s.hudA ? s.hudA(t) : 1, shrinking ? "v" : "^");
  }
  O.subtitles(t);
  return O.canvas.toDataURL("image/jpeg", 0.92);
};

// ---------------------------------------------------------------- 3D thumbnail (real scene, staged step by step)
const _envCache = {};
window.renderThumb = (o) => {
  const t = o.t ?? 205;
  const sd = high.sunDir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - o.sun[0]), THREE.MathUtils.degToRad(o.sun[1]));
  high.sky.material.uniforms.sunPosition.value.copy(sd);
  Object.assign(high.sky.material.uniforms.turbidity, { value: o.turbidity ?? 3 }); high.sky.material.uniforms.rayleigh.value = o.rayleigh ?? 2.2;
  const k = o.sun.join(",");
  if (!_envCache[k]) _envCache[k] = FX.skyEnv(R, sd, { ground: 0x6d8f4a, turbidity: o.turbidity ?? 3, rayleigh: o.rayleigh ?? 2.2 });
  high.scene.environment = _envCache[k];
  high.sun.color.set(o.sunColor ?? 0xffd2a0); high.sun.intensity = o.sunI ?? 4.5;
  FX.U.time.value = t;
  if (o.cloudSea && !high.sea) { const RC = new Function("return " + "(" + (() => {}).toString() + ")")(); const cl = []; let sd2 = 7; const rnd = () => ((sd2 = (sd2 * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 130; i++) { const a = rnd() * 6.283, d = 2500 + 38000 * Math.sqrt(rnd()); cl.push([Math.cos(a) * d, o.cloudSea[0] + rnd() * o.cloudSea[1], Math.sin(a) * d, 700 + rnd() * 1100]); }
    high.sea = FX.puffClouds(cl, { seed: 9, detail: 4, shadow: true, amp: 0.3, freq: 1.1, emissiveIntensity: 0.12, emissive: 0xffc9a0 }); high.scene.add(high.sea); }
  if (high.sea) high.sea.visible = !!o.cloudSea;
  high.clouds.forEach((c, i) => (c.visible = o.cloudSea ? false : i >= 520));
  updateHigh(high, t, o.state);
  if (o.dome && !high.dome) {
    const lin = (h) => new THREE.Color(h);
    high.dome = new THREE.Mesh(new THREE.SphereGeometry(2.5e6, 64, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { zen: { value: lin(o.dome[0]) }, mid: { value: lin(o.dome[1]) }, hor: { value: lin(o.dome[2]) }, sunC: { value: lin(o.dome[3]) }, sunD: { value: new THREE.Vector3() }, k: { value: o.domeK ?? 1.6 } },
      vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 zen, mid, hor, sunC, sunD; uniform float k; varying vec3 vD;
        void main(){ float h = max(vD.y, 0.0); vec3 c = mix(hor, mid, smoothstep(0.0, 0.12, h)); c = mix(c, zen, smoothstep(0.1, 0.7, h));
          float s = max(dot(vD, sunD), 0.0); c += sunC * (pow(s, 8.0) * 0.6 + pow(s, 400.0) * 30.0);
          if (vD.y < 0.0) c = hor; gl_FragColor = vec4(c * k, 1.0); }` }));
    high.dome.renderOrder = -10; high.scene.add(high.dome);
  }
  if (high.dome) { high.dome.visible = !!o.dome; high.sky.visible = !o.dome; high.dome.material.uniforms.sunD.value.copy(sd); high.dome.position.copy(new THREE.Vector3(...o.cam.p)); }
  if (o.dome) high.scene.fog.color.set(o.dome[2]);
  high.scene.updateMatrixWorld(true);
  cam.position.set(...o.cam.p); cam.fov = o.cam.fov; cam.near = o.cam.near ?? 5; cam.far = 3e6; cam.up.set(0, 1, 0); cam.updateProjectionMatrix(); cam.lookAt(new THREE.Vector3(...o.cam.l));
  const mode = o.mode || "final";
  const sc = high.scene, saved = [];
  const lights = []; sc.traverse((x) => { if (x.isLight) lights.push([x, x.intensity, x.castShadow]); });
  R.shadowMap.enabled = true;
  const bg0 = sc.background; if (mode === "clay") { if (high.dome) high.dome.visible = false; high.sky.visible = false; sc.background = new THREE.Color(0x3a3d42); }
  if (mode === "clay") sc.overrideMaterial = new THREE.MeshStandardMaterial({ color: 0xbdbdbd, roughness: 0.9 });
  if (mode === "color") sc.traverse((x) => { if (x.isMesh && x.material && !x.material.isShaderMaterial && x.material.color && !Array.isArray(x.material)) { saved.push([x, x.material]); x.material = new THREE.MeshBasicMaterial({ color: x.material.color, map: x.material.map || null, vertexColors: x.material.vertexColors }); } });
  if (mode === "clay" || mode === "color" || mode === "material") { lights.forEach(([l]) => { l.castShadow = false; if (l.isDirectionalLight) l.intensity = 0; if (l.isHemisphereLight) l.intensity = 2.2; }); if (mode === "material") sc.environmentIntensity = 1.2; }
  if (mode === "light" || mode === "final") { lights.forEach(([l]) => { if (l.isHemisphereLight) l.intensity = o.hemi ?? 0.5; }); sc.environmentIntensity = o.env ?? 0.35; }
  if (mode === "light") lights.forEach(([l]) => (l.castShadow = false));
  if (o.planeScale) high.plane.root.scale.setScalar(o.planeScale);
  sc.traverse((x) => { if (x.material) x.material.needsUpdate = true; });
  const post_ = mode === "final" ? { look: "high", sunDir: sd, ...(o.post || {}) } : { look: "high", sunDir: sd, god: 0, bloom: [0, 0, 10] };
  post.render(sc, cam, post_);
  const url = R.domElement.toDataURL("image/png");
  sc.background = bg0; sc.overrideMaterial = null; saved.forEach(([x, m]) => (x.material = m)); lights.forEach(([l, i, c]) => { l.intensity = i; l.castShadow = c; }); sc.environmentIntensity = 0.6;
  sc.traverse((x) => { if (x.material) x.material.needsUpdate = true; });
  return url;
};
window.TOTAL = TL.TOTAL;
window.ready = true;
