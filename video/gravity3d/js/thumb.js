import * as THREE from "three";
import { initTimeline } from "./lib.js";
import { buildCity, updateCity, focusShadow } from "./world.js";
import * as C from "./chars.js";
const tl = await (await fetch("timeline.json")).json(); initTimeline(tl);
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
R.setSize(1920, 1080); R.setPixelRatio(1);
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
const city = new THREE.Scene(); const W = buildCity(city);
const skyC = document.createElement("canvas"); skyC.width = 4; skyC.height = 256;
{ const c = skyC.getContext("2d"); const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "#0a4fd6"); g.addColorStop(0.55, "#3f8cf0"); g.addColorStop(1, "#a9d4ff"); c.fillStyle = g; c.fillRect(0, 0, 4, 256); }
const skyTex = new THREE.CanvasTexture(skyC); skyTex.colorSpace = THREE.SRGBColorSpace;
const cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.05, 30000);
await new Promise((r) => setTimeout(r, 1500));
window.W = W; window.C = C; window.THREE = THREE;
window.thumb = (cfg) => {
  updateCity(W, cfg.st ?? 150, { detail: true });
  W.sky.visible = false; city.background = skyTex; W.fog.far = 3000;
  W.courier.root.visible = cfg.courier ?? true;
  // Dan
  const d = W.dan;
  W.danPivot.position.set(0, 0, 0); W.danPivot.rotation.set(0, 0, 0);
  d.root.position.set(...cfg.dan.p); d.root.rotation.set(...cfg.dan.r);
  d.root.scale.setScalar(cfg.dan.s ?? 1);
  C.setPose(d, cfg.dan.pose || "panic"); C.setFace(d.face, cfg.dan.expr || "shock", cfg.dan.look || [0, 0], 0);
  d.head.rotation.set(...(cfg.dan.head || [0, 0, 0]));
  if (cfg.mug) { W.mug.position.set(...cfg.mug.p); W.mug.rotation.set(...cfg.mug.r); }
  if (cfg.coffee) { W.coffee.visible = true; W.coffee.position.set(...cfg.coffee.p); W.coffee.scale.setScalar(cfg.coffee.s); C.wobble(W.coffee, 3.3, 0.18); }
  if (cfg.dog) { W.dog.root.position.set(...cfg.dog.p); W.dog.root.rotation.set(...cfg.dog.r); W.dog.root.scale.setScalar(cfg.dog.s ?? 1); C.animDog(W.dog, 1.0, { paddle: 1, bark: 1 }); }
  if (cfg.car) { W.car.root.position.set(...cfg.car.p); W.car.root.rotation.set(...cfg.car.r); }
  if (cfg.cat) { W.cat.root.position.set(...cfg.cat.p); W.cat.root.rotation.set(...cfg.cat.r); }
  city.updateMatrixWorld(true);
  cam.position.set(...cfg.cam.p); cam.fov = cfg.cam.fov || 40; cam.updateProjectionMatrix();
  cam.up.set(Math.sin(cfg.cam.roll || 0), Math.cos(cfg.cam.roll || 0), 0); cam.lookAt(...cfg.cam.l);
  focusShadow(W, ...cfg.focus);
  R.render(city, cam);
  return R.domElement.toDataURL("image/png");
};
window.ready = true;
