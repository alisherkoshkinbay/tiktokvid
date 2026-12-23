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
window.TOTAL = TL.TOTAL;
window.ready = true;
