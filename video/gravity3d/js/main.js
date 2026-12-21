import * as THREE from "three";
import { initTimeline, TL, tau, rise, clamp, lerp, ease, noise } from "./lib.js";
import { buildCity, updateCity, focusShadow, grabTime } from "./world.js";
import { buildSpace, updateSpace, buildCafe, updateCafe, buildArctic, updateArctic } from "./sets.js";
import { buildShots, proj } from "./shots.js";
import * as O from "./overlay.js";

const tl = await (await fetch("timeline.json")).json();
initTimeline(tl);
await Promise.all([document.fonts.load("40px 'DM Serif'"), document.fonts.load("italic 40px 'DM Serif'"), document.fonts.load("600 40px Inter"), document.fonts.load("800 40px Inter")]);

const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
R.setSize(1920, 1080); R.setPixelRatio(1);
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 0.95;

const city = new THREE.Scene(); const W = buildCity(city);
const space = buildSpace(); const cafe = buildCafe(); const arctic = buildArctic();
const skyC = document.createElement("canvas"); skyC.width = 4; skyC.height = 256;
{ const c = skyC.getContext("2d"); const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "#1f5fbf"); g.addColorStop(0.6, "#5d9be0"); g.addColorStop(1, "#cfe3f5"); c.fillStyle = g; c.fillRect(0, 0, 4, 256); }
const skyTex = new THREE.CanvasTexture(skyC); skyTex.colorSpace = THREE.SRGBColorSpace;
const cam = new THREE.PerspectiveCamera(35, 16 / 9, 0.05, 30000);
const SH = buildShots();
// textures need a moment
await new Promise((r) => setTimeout(r, 1500));

function findShot(t) { for (const s of SH) if (t >= s.t0 && t < s.t1) return s; return SH[SH.length - 1]; }
const wp = (o) => o.getWorldPosition(new THREE.Vector3());

function planeState(t) {
  const k = Math.max(0, t - 133.8);
  const pitch = 0.04 + 0.3 * ease(k / 7);
  W.plane.root.visible = true; W.plane2.root.visible = true;
  W.plane.root.position.set(-150 + 70 * k, 760 + 70 * k * (0.04 + 0.3 * ease(k / 7)) * 0.55, -300);
  W.plane.root.rotation.set(0, 0, pitch);
  W.plane2.root.position.set(-260 + 70 * k, 700 + 70 * k * (0.04 + 0.26 * ease((k - 1) / 7)) * 0.55, -520);
  W.plane2.root.rotation.set(0, 0, pitch * 0.9);
}

function focusFor(s, W) {
  const f = s.focus;
  if (Array.isArray(f)) return f;
  const m = { car: W.car.root, plane: W.plane.root, courier: W.courier.hips, cat: W.cat.root, dog: W.dog.root, redcar: W.loose.find((l) => l.kind === "car" && l.x === -16).o };
  if (f === "fountain") return [38, rise(tau(W._st)) + 1.5, 0.6, 10];
  if (f === "loose") return [14, rise(tau(W._st)) + 1, 1, 10];
  if (f === "plane") { const p = wp(W.plane.root); return [p.x, p.y, p.z, 30]; }
  if (m[f]) { const p = wp(m[f]); return [p.x, p.y, p.z, 9]; }
  const p = wp(W.dan.hips); return [p.x, p.y, p.z, 10];
}

window.renderFrame = (t, frame) => {
  const s = findShot(t);
  const u = clamp((t - s.t0) / (s.t1 - s.t0));
  const st = s.st ? s.st(t) : t;
  let scene, obj;
  if (s.set === "city") {
    W._st = st;
    W.plane.root.visible = W.plane2.root.visible = false;
    W.courier.root.visible = true; W.pbox.visible = true; W.slices.forEach((x) => (x.visible = true));
    updateCity(W, st, { detail: true });
    W.fog.far = s.plane ? 4000 : 900;
    W.sky.visible = !s.plane; city.background = s.plane ? skyTex : null;
    if (s.plane) planeState(st);
    if (s.after) s.after(W, st);
    city.updateMatrixWorld(true);
    scene = city; obj = W;
  } else if (s.set === "space") {
    updateSpace(space, st, s.space ? s.space(t, u) : {}); space.scene.updateMatrixWorld(true); scene = space.scene; obj = space;
  } else if (s.set === "cafe") { updateCafe(cafe, st); scene = cafe.scene; obj = cafe; }
  else { updateArctic(arctic, st, s.arctic ? s.arctic(t, u) : {}); arctic.scene.updateMatrixWorld(true); scene = arctic.scene; obj = arctic; }

  const c = s.cam(t, u, obj);
  let p = new THREE.Vector3(...c.p), l = new THREE.Vector3(...c.l);
  const shk = typeof s.shake === "function" ? s.shake(t) : s.shake || 0;
  // subtle handheld + shake
  const hh = 0.006 + shk;
  const d = p.distanceTo(l);
  const n = (k) => noise(t * (shk > 0.05 ? 9 : 0.9), k);
  l.add(new THREE.Vector3(n(1), n(2), n(3)).multiplyScalar(hh * d * 0.5));
  cam.position.copy(p); cam.fov = c.fov || 35; cam.updateProjectionMatrix();
  cam.up.set(Math.sin(c.roll || 0), Math.cos(c.roll || 0), 0);
  cam.lookAt(l);
  if (shk > 0.05) cam.rotateZ(n(5) * shk * 0.05);
  if (s.set === "city") { const f = focusFor(s, W); focusShadow(W, f[0], f[1], f[2], f[3] || 12); }
  R.render(scene, cam);

  const P = s.post ? s.post(t, u) : {};
  const ctx = O.ctx;
  ctx.save();
  ctx.filter = `contrast(1.06) saturate(${(P.sat ?? 1) * 1.08})`;
  ctx.drawImage(R.domElement, 0, 0);
  ctx.restore();
  if (window.CLEAN) return O.canvas.toDataURL("image/jpeg", 0.95);
  if (s.ov) s.ov(t, u, obj, cam);
  O.finish(frame, { flash: P.flash || 0, tint: P.tint, vignette: P.vignette ?? 1, fade: P.fade ?? 1 });
  O.bars();
  // HUD
  if (s.hud && t >= 25.8 && t < TL.CRASH + 7) {
    const tu = Math.min(Math.max(tau(st), 0), 60);
    const tg = grabTime();
    const alt = st < tg ? rise(tau(st)) : rise(tau(tg));
    const a = clamp((t - 25.8) / 0.4) * clamp((TL.CRASH + 7 - t) / 0.5);
    O.hud(tu, alt, a, t > TL.T60 - 0.05 && t < TL.CRASH + 7 ? "G=ON" : null);
  }
  O.subtitles(t);
  return O.canvas.toDataURL("image/jpeg", 0.92);
};
window.TOTAL = TL.TOTAL;
window.ready = true;
