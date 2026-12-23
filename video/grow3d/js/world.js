// The street set (3D) and its state per time t.
import * as THREE from "three";
import { Sky } from "three/addons/objects/Sky.js";
import * as C from "./chars.js";
import { mat, box, cyl, sphere, canvasTex } from "./chars.js";
import { facadeSet, grainRep } from "./fx.js";
import { clamp, lerp, ease, easeIO, easeIn, easeOut, tau, rise, looseY, fallP, TL, S, E, Wd, rng, noise } from "./lib.js";

export const DAN0 = { x: 7.6, z: 1.0 };
export const LAMP = { x: 9.7, z: 2.5 };
export const ROOF = 33.6;
export const ANT = { x: 7.6, z: -2.0, h: 7.9 };

const R = rng(7);
// ------------------------------------------------------------------ textures
function facadeTex(wall, glass, frame, opts = {}) {
  return canvasTex(256, 256, (c) => {
    c.fillStyle = wall; c.fillRect(0, 0, 256, 256);
    // subtle brick noise
    const rr = rng(opts.seed || 3);
    for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(0,0,0,${rr() * 0.05})`; c.fillRect(rr() * 256, rr() * 256, 14, 6); }
    // window (cell = 3m x 3m), window spans 0.2..0.8
    const x0 = 51, y0 = 51, w = 154, h = 154;
    c.fillStyle = frame; c.fillRect(x0 - 8, y0 - 8, w + 16, h + 16);
    const g = c.createLinearGradient(x0, y0, x0 + w, y0 + h);
    g.addColorStop(0, glass[0]); g.addColorStop(1, glass[1]);
    c.fillStyle = g; c.fillRect(x0, y0, w, h);
    c.fillStyle = "rgba(255,255,255,0.18)"; c.beginPath(); c.moveTo(x0, y0 + h * 0.6); c.lineTo(x0 + w * 0.5, y0); c.lineTo(x0 + w * 0.7, y0); c.lineTo(x0, y0 + h); c.fill();
    c.fillStyle = frame; c.fillRect(x0 + w / 2 - 4, y0, 8, h); c.fillRect(x0, y0 + h * 0.55, w, 8);
    c.fillStyle = "rgba(255,255,255,0.35)"; c.fillRect(x0 - 12, y0 + h + 8, w + 24, 12);  // sill
  });
}
const FACADES = [
  ["#c9705a", ["#9fc5e8", "#4f6f94"], "#f2e6da"], ["#7d8fa6", ["#c4dcf0", "#55708f"], "#e9eef5"], ["#5e9c8f", ["#b9dfe9", "#3d6d80"], "#eef5f2"],
  ["#e0b15a", ["#a9d0ef", "#4a6c8f"], "#fff6e3"], ["#d8d2c4", ["#9ec0de", "#46617f"], "#6b6b6b"], ["#a85b4a", ["#bcd6ee", "#4b6a8c"], "#efe2d2"],
  ["#8e9aaf", ["#cfe3f5", "#5a7593"], "#f4f4f4"], ["#c2a98b", ["#a3c6e4", "#41607f"], "#f7efe3"],
];
const facMats = FACADES.map(([w, g, f], i) => new THREE.MeshStandardMaterial({ ...facadeSet(w, g, f, i + 1), roughness: 1, metalness: 0, emissive: 0xffffff, emissiveIntensity: 0.9 }));
const plainMats = FACADES.map(([w]) => mat(w, 0.85));

// box with world-scaled UVs on its 4 sides (window grid of 3m)
function bldBox(x0, x1, z0, z1, h, mi, y0 = 0) {
  const w = x1 - x0, d = z1 - z0;
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  // faces order: +x, -x, +y, -y, +z, -z (4 verts each)
  for (let f = 0; f < 6; f++) {
    const sx = f < 2 ? d : w, sy = f === 2 || f === 3 ? d : h;
    for (let v = 0; v < 4; v++) {
      const i = f * 4 + v;
      uv.setXY(i, uv.getX(i) * sx / 12, uv.getY(i) * sy / 12);
    }
  }
  
  const roofM = mat(0x6d6875, 0.9);
  const m = new THREE.Mesh(geo, [facMats[mi], facMats[mi], roofM, roofM, facMats[mi], facMats[mi]]);
  m.position.set((x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2);
  m.castShadow = m.receiveShadow = true;
  return m;
}

function cornice(g, x0, x1, z0, z1, y, col) {
  g.add(box(x1 - x0 + 0.5, 0.6, z1 - z0 + 0.5, mat(col, 0.8), (x0 + x1) / 2, y + 0.3, (z0 + z1) / 2));
}

// ------------------------------------------------------------------ build
export function buildCity(scene) {
  const W = {};
  const g = new THREE.Group(); scene.add(g); W.root = g;

  // sky + lights
  const sky = new Sky(); sky.scale.setScalar(20000); scene.add(sky); W.sky = sky;
  const u = sky.material.uniforms;
  u.turbidity.value = 1.3; u.rayleigh.value = 3.0; u.mieCoefficient.value = 0.002; u.mieDirectionalG.value = 0.85;
  W.sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(36), THREE.MathUtils.degToRad(25));
  u.sunPosition.value.copy(W.sunDir);
  const hemi = new THREE.HemisphereLight(0xdde8ff, 0x9a8a76, 1.6); scene.add(hemi); W.hemi = hemi;
  const sun = new THREE.DirectionalLight(0xfff0dc, 3.0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun); scene.add(sun.target); W.sun = sun;
  scene.fog = new THREE.Fog(0xb8cde0, 120, 900); W.fog = scene.fog;

  // ground
  const sidewalkTex = canvasTex(256, 256, (c) => {
    c.fillStyle = "#cfc8bb"; c.fillRect(0, 0, 256, 256);
    c.strokeStyle = "#b5ad9f"; c.lineWidth = 3; c.strokeRect(0, 0, 256, 256);
    const rr = rng(5); for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(0,0,0,${rr() * 0.04})`; c.fillRect(rr() * 256, rr() * 256, 4, 4); }
  });
  sidewalkTex.wrapS = sidewalkTex.wrapT = THREE.RepeatWrapping; sidewalkTex.repeat.set(200, 3);
  const sw = new THREE.Mesh(new THREE.BoxGeometry(400, 0.3, 4.3), new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.82, normalMap: grainRep(160, 2), normalScale: new THREE.Vector2(0.6, 0.6) }));
  sw.position.set(20, -0.15, 1.0); sw.receiveShadow = true; g.add(sw);
  const sw2 = sw.clone(); sw2.position.z = 15.2; g.add(sw2);
  g.add(box(400, 0.32, 0.25, mat(0x8d8577, 0.9), 20, -0.15, 3.2));
  g.add(box(400, 0.32, 0.25, mat(0x8d8577, 0.9), 20, -0.15, 13.0));
  const roadTex = canvasTex(512, 256, (c) => {
    c.fillStyle = "#454a53"; c.fillRect(0, 0, 512, 256);
    const rr = rng(9); for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(255,255,255,${rr() * 0.04})`; c.fillRect(rr() * 512, rr() * 256, 2, 2); }
    c.fillStyle = "#e9e3d0"; c.fillRect(0, 124, 256, 8);
    c.fillStyle = "#f4f1e8"; c.fillRect(0, 10, 512, 4); c.fillRect(0, 242, 512, 4);
  });
  roadTex.wrapS = THREE.RepeatWrapping; roadTex.repeat.set(70, 1);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(420, 9.6), new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.78, normalMap: grainRep(160, 4), normalScale: new THREE.Vector2(0.9, 0.9) }));
  road.rotation.x = -Math.PI / 2; road.position.set(20, -0.28, 8.1); road.receiveShadow = true; g.add(road);
  const far = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ color: 0x9a958c, roughness: 0.95, normalMap: grainRep(900, 900) }));
  far.rotation.x = -Math.PI / 2; far.position.y = -0.31; far.receiveShadow = true; g.add(far);

  // ---------------- Dan's building (x -9..9), with neighbor room at floor 5 (y 12..15, x 6..9)
  const dg = new THREE.Group(); g.add(dg); W.danBld = dg;
  const dm = 0;
  dg.add(bldBox(-9, 9, -15, -5.2, 33, dm));
  dg.add(bldBox(-9, 6, -5.2, -1, 33, dm));
  dg.add(bldBox(6, 9, -5.2, -1, 18, dm));
  dg.add(bldBox(6, 9, -5.2, -1, 12, dm, 21));
  // facade piece around the hole (cell x 6..9, y 12..15): window hole x 6.6..8.4, y 12.6..14.4
  const fm = facMats[dm];
  const shape = new THREE.Shape(); shape.moveTo(6, 18); shape.lineTo(9, 18); shape.lineTo(9, 21); shape.lineTo(6, 21); shape.lineTo(6, 18);
  const hole = new THREE.Path(); hole.moveTo(6.6, 18.6); hole.lineTo(6.6, 20.4); hole.lineTo(8.4, 20.4); hole.lineTo(8.4, 18.6); hole.lineTo(6.6, 18.6); shape.holes.push(hole);
  const sg = new THREE.ShapeGeometry(shape);
  const suv = sg.attributes.uv, sp = sg.attributes.position;
  for (let i = 0; i < suv.count; i++) suv.setXY(i, (sp.getX(i) - 6) / 3, (sp.getY(i) - 18) / 3);
  const facade = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: 0xc9705a, roughness: 0.8 }));
  facade.position.z = -1.0; facade.receiveShadow = true; dg.add(facade);
  // side wall (x=9) of the room
  const side = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3), mat(0xc9705a, 0.85)); side.rotation.y = Math.PI / 2; side.position.set(9, 19.5, -3.1); dg.add(side);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(3, 4.2), mat(0xc9705a, 0.85)); top.rotation.x = Math.PI / 2; top.position.set(7.5, 21, -3.1); dg.add(top);
  // window frame
  const frm = mat(0xf2e6da, 0.6);
  dg.add(box(1.96, 0.08, 0.12, frm, 7.5, 18.56, -0.98)); dg.add(box(1.96, 0.08, 0.12, frm, 7.5, 20.44, -0.98));
  dg.add(box(0.08, 1.9, 0.12, frm, 6.56, 19.5, -0.98)); dg.add(box(0.08, 1.9, 0.12, frm, 8.44, 19.5, -0.98));
  dg.add(box(2.2, 0.1, 0.35, frm, 7.5, 18.5, -0.85));
  // room interior
  const wallTex = canvasTex(256, 256, (c) => { c.fillStyle = "#f6e7c8"; c.fillRect(0, 0, 256, 256); c.fillStyle = "#efd9b0"; for (let i = 0; i < 8; i++) c.fillRect(i * 32 + 12, 0, 8, 256); });
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.repeat.set(3, 2);
  const room = new THREE.Mesh(new THREE.BoxGeometry(2.98, 2.98, 4.15), [new THREE.MeshStandardMaterial({ map: wallTex, side: THREE.BackSide }), new THREE.MeshStandardMaterial({ map: wallTex, side: THREE.BackSide }), mat(0xfaf6ee, 0.9, 0, { side: THREE.BackSide }), mat(0x9c6b43, 0.7, 0, { side: THREE.BackSide }), new THREE.MeshBasicMaterial({ visible: false }), new THREE.MeshStandardMaterial({ map: wallTex, side: THREE.BackSide })]);
  room.position.set(7.5, 19.5, -3.12); room.receiveShadow = true; dg.add(room);
  const roomLight = new THREE.PointLight(0xffe2b0, 6, 6, 1.5); roomLight.position.set(7.5, 20.6, -3); dg.add(roomLight);
  const tb = C.table(0xffffff); tb.position.set(7.2, 18, -2.0); dg.add(tb);
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(0x4cc9f0, 0.3, 0, { side: THREE.DoubleSide }));
  bowl.position.set(7.35, 18.86, -1.9); dg.add(bowl);
  const nb = C.human(C.PAL.neighbor); C.setPose(nb, "sit"); nb.root.position.set(6.6, 18 - 0.45 + 0.02, -2.0); nb.root.rotation.y = Math.PI / 2; dg.add(nb.root); W.neighbor = nb;
  const ch = C.chair(0x8d6748); ch.position.set(6.55, 18, -2.0); ch.rotation.y = Math.PI / 2; dg.add(ch);
  const plant = new THREE.Group(); plant.add(cyl(0.12, 0.25, mat(0xc1666b, 0.7), 0, 0.125, 0)); plant.add(sphere(0.25, mat(0x52b788, 0.9), 0, 0.42, 0)); plant.position.set(8.6, 18, -4.6); dg.add(plant);
  const frame = box(0.8, 0.6, 0.03, mat(0x3a5a40, 0.6), 7.5, 19.8, -5.18); dg.add(frame);
  // cereal (floating) + milk blobs
  W.cereal = [];
  const cm = mat(0xf4a261, 0.7);
  for (let i = 0; i < 26; i++) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.007, 6, 10), cm); c.castShadow = true; dg.add(c); W.cereal.push(c); }
  W.milk = [C.blob(0.035, 0xfdfdfd, { seed: 1, rough: 0.2 }), C.blob(0.025, 0xfdfdfd, { seed: 3, rough: 0.2 })];
  W.milk.forEach((m) => dg.add(m));
  // door + awning
  dg.add(box(1.6, 2.6, 0.2, mat(0x3d2b1f, 0.6), 3, 1.3, -0.95));
  dg.add(box(1.3, 2.35, 0.1, mat(0x8d6748, 0.5), 3, 1.2, -0.82));
  dg.add(sphere(0.05, mat(0xffd166, 0.3, 0.8), 3.45, 1.2, -0.75));
  dg.add(box(2.6, 0.12, 1.2, mat(0x2b2d42, 0.6), 3, 2.9, -0.4));
  cornice(dg, -9, 9, -15, -1, 33, 0x7a3f31);
  // ground floor band
  dg.add(box(18.1, 0.5, 0.15, mat(0x7a3f31, 0.8), 0, 3.0, -0.93));
  // balconies
  for (let f = 2; f < 11; f += 2) for (const x of [-7.5, -1.5, 4.5]) {
    dg.add(box(2.4, 0.12, 0.9, mat(0x5a2f24, 0.7), x, f * 3 + 0.5, -0.55));
    dg.add(box(2.4, 0.7, 0.05, mat(0x2b2d42, 0.5, 0.4, { transparent: true, opacity: 0.85 }), x, f * 3 + 0.9, -0.12));
  }
  // rooftop: water tank + antenna
  const tank = new THREE.Group();
  tank.add(cyl(1.3, 2.2, mat(0x8d6748, 0.8), 0, 2.4, 0));
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.9, 16), mat(0x5a3f2c, 0.8)); cone.position.y = 3.9; tank.add(cone);
  for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) tank.add(cyl(0.06, 1.3, mat(0x333333), x, 0.65, z));
  tank.position.set(-4, ROOF, -8); dg.add(tank);
  dg.add(box(2.2, 2.6, 2.2, mat(0x9d8189, 0.8), 0, ROOF + 1.3, -10));
  // antenna (pivot at base) -- crossbars along z, top bar overhangs the facade
  const ant = new THREE.Group(); ant.position.set(ANT.x, ROOF, ANT.z); dg.add(ant); W.ant = ant;
  const am = mat(0x8a929c, 0.4, 0.7);
  ant.add(cyl(0.06, ANT.h, am, 0, ANT.h / 2, 0));
  for (const [hh, w, z] of [[ANT.h * 0.55, 1.6, 0], [ANT.h * 0.75, 2.0, 0.1], [ANT.h * 0.98, 2.9, 0.75]]) {
    const b = cyl(0.035, w, am, 0, hh, z); b.rotation.x = Math.PI / 2; ant.add(b);
    for (let i = 0; i < 4; i++) { const tine = cyl(0.02, 0.5 - i * 0.08, am, 0, hh + 0.0, z - w / 2 + 0.2 + i * (w - 0.4) / 3); tine.rotation.z = Math.PI / 2; ant.add(tine); }
  }
  const grip = new THREE.Object3D(); grip.position.set(0, ANT.h * 0.98, 0.75 + 1.45 - 0.1); ant.add(grip); W.grip = grip;
  // guy wires
  for (const [dx, dz] of [[-2.5, -1.5], [2.5, -1.5], [0, -3]]) {
    const a = new THREE.Vector3(0, ANT.h * 0.6, 0), b = new THREE.Vector3(dx, 0, dz);
    const l = a.distanceTo(b); const w = cyl(0.01, l, mat(0x555555), (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    w.lookAt(ant.localToWorld(b.clone())); w.rotateX(Math.PI / 2); w.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    w.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(b).normalize());
    ant.add(w);
  }

  // ---------------- café (x 10..20)
  const cg = new THREE.Group(); g.add(cg); W.cafe = cg;
  cg.add(bldBox(10, 20, -14, -1, 8, 4));
  cornice(cg, 10, 20, -14, -1, 8, 0x6b4a32);
  cg.add(box(9.4, 2.8, 0.15, mat(0x43324a, 0.5), 15, 1.6, -0.92));
  const glassM = new THREE.MeshStandardMaterial({ color: 0xf7c873, roughness: 0.15, metalness: 0.1, emissive: 0x8a5a20, emissiveIntensity: 0.35 });
  cg.add(box(8.9, 2.4, 0.1, glassM, 15, 1.6, -0.85));
  const awTex = canvasTex(512, 64, (c) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? "#ffffff" : "#e63946"; c.fillRect(i * 32, 0, 32, 64); } });
  const aw = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.08, 1.9), [mat(0xe63946), mat(0xe63946), new THREE.MeshStandardMaterial({ map: awTex, roughness: 0.8 }), new THREE.MeshStandardMaterial({ map: awTex }), new THREE.MeshStandardMaterial({ map: awTex }), mat(0xe63946)]);
  aw.position.set(15, 3.45, -0.05); aw.rotation.x = 0.28; aw.castShadow = aw.receiveShadow = true; cg.add(aw);
  const fr = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 0.4), new THREE.MeshStandardMaterial({ map: awTex, side: THREE.DoubleSide })); fr.position.set(15, 3.0, 0.88); cg.add(fr);
  const signTex = canvasTex(1024, 192, (c) => {
    c.fillStyle = "#2b2d42"; c.fillRect(0, 0, 1024, 192);
    c.fillStyle = "#ffd166"; c.font = "bold 120px 'DM Serif'"; c.textAlign = "center"; c.fillText("Café Luna", 512, 140);
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(6, 1.1, 0.12), [mat(0x2b2d42), mat(0x2b2d42), mat(0x2b2d42), mat(0x2b2d42), new THREE.MeshStandardMaterial({ map: signTex, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.25 }), mat(0x2b2d42)]);
  sign.position.set(15, 4.6, -0.85); cg.add(sign);
  // street clock on a bracket
  const clk = new THREE.Group(); clk.position.set(19.6, 4.3, 0.2); cg.add(clk); W.clock = clk;
  const arm = box(0.1, 0.1, 1.3, mat(0x2b2d42, 0.4, 0.6), 0, 0.55, -0.6); clk.add(arm);
  const body = cyl(0.55, 0.22, mat(0x2b2d42, 0.4, 0.6), 0, 0, 0); body.rotation.x = Math.PI / 2; clk.add(body);
  const faceTex = canvasTex(256, 256, (c) => {
    c.fillStyle = "#fffaf0"; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill();
    c.fillStyle = "#1c1a24"; c.font = "bold 30px 'DM Serif'"; c.textAlign = "center"; c.textBaseline = "middle";
    for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; c.fillText(String(i), 128 + Math.sin(a) * 98, 128 - Math.cos(a) * 98); }
    for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30; c.fillRect(128 + Math.sin(a) * 118 - 1.5, 128 - Math.cos(a) * 118 - 1.5, 3, 3); }
  });
  for (const s of [1, -1]) {
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.48, 48), new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.4 }));
    f.position.z = s * 0.115; if (s < 0) f.rotation.y = Math.PI; clk.add(f);
  }
  const hand = (len, w, col, z) => { const p = new THREE.Group(); const m = box(w, len, 0.015, mat(col, 0.4), 0, len / 2 - 0.05, 0); p.add(m); p.position.z = z; clk.add(p); return p; };
  W.clockH = [hand(0.25, 0.04, 0x1c1a24, 0.13), hand(0.38, 0.028, 0x1c1a24, 0.135), hand(0.42, 0.012, 0xe63946, 0.14)];
  clk.add(sphere(0.025, mat(0xe63946), 0, 0, 0.145));
  // flower boxes
  for (const x of [11, 19]) { cg.add(box(1.0, 0.4, 0.4, mat(0x6b4a32), x, 0.2, -0.6)); for (let i = 0; i < 5; i++) cg.add(sphere(0.12, mat([0xff6b6b, 0xffd166, 0xf72585][i % 3], 0.8), x - 0.4 + i * 0.2, 0.48, -0.6)); }

  // ---------------- other buildings
  g.add(bldBox(-28, -10, -14, -1, 24, 1)); cornice(g, -28, -10, -14, -1, 24, 0x4a5568);
  g.add(bldBox(21, 30, -14, -1, 18, 2)); cornice(g, 21, 30, -14, -1, 18, 0x2f5d55);
  g.add(bldBox(58, 72, -14, -1, 27, 3)); cornice(g, 58, 72, -14, -1, 27, 0x8a6a2a);
  g.add(bldBox(73, 88, -14, -1, 60, 6)); cornice(g, 73, 88, -14, -1, 60, 0x4a5568); W.tower = [73, 88, 60];
  g.add(bldBox(-50, -29, -14, -1, 15, 5)); g.add(bldBox(89, 104, -14, -1, 21, 7)); g.add(bldBox(-70, -51, -14, -1, 33, 2));
  // opposite side (z 17..30), facing -z
  let x = -70;
  const RR = rng(21);
  while (x < 130) { const w = 10 + RR() * 10; const h = (5 + Math.floor(RR() * 10)) * 3; g.add(bldBox(x, x + w - 0.6, 17.5, 30, h, Math.floor(RR() * 8))); x += w; }
  // far city grid
  for (let i = 0; i < 170; i++) {
    const side = i % 2 ? -1 : 1;
    const bx = -400 + RR() * 800, bz = side > 0 ? 34 + RR() * 500 : -18 - RR() * 500;
    const w = 12 + RR() * 22, d = 12 + RR() * 22, h = 15 + RR() * RR() * 110;
    if (Math.abs(bz) < 20 && bx > -75 && bx < 110) continue;
    g.add(bldBox(bx, bx + w, bz, bz + d, h, Math.floor(RR() * 8)));
  }

  // ---------------- park + fountain + pool
  const grass = box(15, 0.32, 4.2, mat(0x6fa652, 0.95), 38.5, -0.15, 1.0); grass.receiveShadow = true; g.add(grass);
  const grassB = box(15, 0.3, 13, mat(0x6fa652, 0.95), 38.5, -0.15, -7.6); g.add(grassB);
  for (const [tx, tz, s, c] of [[32, -3, 1.1, 0x2f8f5b], [44.5, -2.5, 1.25, 0x3e9b63], [35, -9, 1.3, 0x2f8f5b], [42, -10, 1.0, 0x4a9e5c], [-12, 2.4, 1.0, 0x2f8f5b], [24.5, 2.4, 0.95, 0x3e9b63], [60, 2.4, 0.9, 0x2f8f5b], [-40, 2.4, 1.0, 0x3e9b63]])
    { const t = C.tree(s, c, tx); t.position.set(tx, 0, tz); g.add(t); }
  const fnt = new THREE.Group(); fnt.position.set(38, 0, 0.6); g.add(fnt); W.fountain = fnt;
  const stone = mat(0xb8c4cc, 0.7);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.5, 0.55, 40, 1, true), stone); basin.position.y = 0.27; basin.castShadow = true; fnt.add(basin);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.1, 8, 48), stone); rim.rotation.x = Math.PI / 2; rim.position.y = 0.55; fnt.add(rim);
  const water = new THREE.Mesh(new THREE.CircleGeometry(2.35, 40), new THREE.MeshStandardMaterial({ color: 0x4cc9f0, roughness: 0.05, metalness: 0.3 }));
  water.rotation.x = -Math.PI / 2; water.position.y = 0.45; fnt.add(water); W.fwater = water;
  fnt.add(cyl(0.22, 1.5, stone, 0, 0.75, 0));
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.3, 0.25, 32), stone); dish.position.y = 1.55; fnt.add(dish);
  W.jets = [];
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2;
    const pts = []; for (let j = 0; j <= 12; j++) { const u = j / 12; pts.push(new THREE.Vector3(Math.cos(a) * u * 1.6, 1.7 + 1.5 * (1 - (2 * u - 1) ** 2) * 0.8 - u * 1.25, Math.sin(a) * u * 1.6)); }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.035, 6), new THREE.MeshStandardMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.7, roughness: 0.05 }));
    fnt.add(tube); W.jets.push(tube);
  }
  // pool
  const pg = new THREE.Group(); g.add(pg);
  pg.add(box(10.5, 0.32, 5.6, mat(0xe9ecef, 0.6), 52, -0.15, 0.3));
  const pw = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 3.6), new THREE.MeshPhysicalMaterial({ color: 0x3fa9f5, roughness: 0.05, metalness: 0.1, clearcoat: 1 }));
  pw.rotation.x = -Math.PI / 2; pw.position.set(52, 0.02, 0.3); pg.add(pw); W.pool = pw;
  pg.add(box(8.6, 0.12, 0.15, mat(0xffffff), 52, 0.06, -1.55)); pg.add(box(8.6, 0.12, 0.15, mat(0xffffff), 52, 0.06, 2.15));
  pg.add(box(0.15, 0.12, 3.8, mat(0xffffff), 47.8, 0.06, 0.3)); pg.add(box(0.15, 0.12, 3.8, mat(0xffffff), 56.2, 0.06, 0.3));
  for (let i = 0; i < 2; i++) { const l = C.chair(0xffffff); l.position.set(48.5 + i * 7, 0, -1.9); g.add(l); }
  const ladder = new THREE.Group(); for (const z of [-0.2, 0.2]) { const p = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 8, 16, Math.PI), mat(0xdee2e6, 0.2, 0.9)); p.position.set(0, 0.3, z); p.rotation.y = Math.PI / 2; ladder.add(p); } ladder.position.set(56, 0, 1.5); g.add(ladder);
  const sun_ = box(1.4, 0.1, 0.8, mat(0xffd166, 0.7), 46.8, 0.05, -1.4); g.add(sun_);
  // lampposts, benches, hydrant
  for (const lx of [-4, LAMP.x, 25, 31, 46, 66, -20, -35]) { const l = C.lamppost(); l.position.set(lx, 0, 2.6); l.rotation.y = Math.PI; g.add(l); }
  const bench = new THREE.Group(); bench.add(box(1.8, 0.08, 0.5, mat(0x8d6748, 0.8), 0, 0.45, 0)); bench.add(box(1.8, 0.4, 0.06, mat(0x8d6748, 0.8), 0, 0.75, -0.25)); for (const x of [-0.8, 0.8]) bench.add(box(0.06, 0.45, 0.45, mat(0x2b2d42), x, 0.22, 0)); bench.position.set(34, 0, 2.3); bench.rotation.y = Math.PI; g.add(bench);
  const hyd = new THREE.Group(); hyd.add(cyl(0.13, 0.6, mat(0xe63946, 0.5), 0, 0.3, 0)); hyd.add(sphere(0.14, mat(0xe63946, 0.5), 0, 0.62, 0)); hyd.position.set(-1.5, 0, 2.6); g.add(hyd);
  // parked/other cars (bolted? no – loose)
  // clouds
  W.clouds = [];
  const cTex = canvasTex(256, 256, (c) => { const gr = c.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,0.95)"); gr.addColorStop(0.5, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(0, 0, 256, 256); });
  const cM = new THREE.SpriteMaterial({ map: cTex, depthWrite: false, fog: false });
  const RC = rng(33);
  for (let i = 0; i < 60; i++) {
    const cx = -800 + RC() * 1600, cz = -900 + RC() * 1400, cy = 260 + RC() * 300;
    for (let j = 0; j < 6; j++) { const s = new THREE.Sprite(cM); s.position.set(cx + (RC() - 0.5) * 90, cy + (RC() - 0.5) * 18, cz + (RC() - 0.5) * 40); s.scale.setScalar(50 + RC() * 60); g.add(s); W.clouds.push(s); }
  }
  // high clouds near the plane path (x ~ -200..200, y 700..900, z -300)
  for (let i = 0; i < 40; i++) { const s = new THREE.Sprite(cM); s.position.set(-300 + RC() * 900, 430 + RC() * 200, -360 - RC() * 300); s.scale.setScalar(60 + RC() * 90); g.add(s); W.clouds.push(s); }

  buildActors(W, g);
  return W;
}

// ------------------------------------------------------------------ actors
function buildActors(W, g) {
  W.dan = C.human(C.PAL.dan); W.danPivot = new THREE.Group(); g.add(W.danPivot); W.danPivot.add(W.dan.root);
  W.mug = C.mug(); g.add(W.mug);
  W.coffee = C.blob(0.06, 0x6f4518, { seed: 1.3, rough: 0.05 }); g.add(W.coffee);
  W.dog = C.dog(); g.add(W.dog.root);
  W.ball = C.ball(); g.add(W.ball);
  W.cat = C.cat(); W.cat.root.scale.setScalar(1.3); g.add(W.cat.root);
  W.pigeon = C.pigeon(); W.pigeon.root.scale.setScalar(1.3); g.add(W.pigeon.root);
  W.pigeon2 = C.pigeon(); W.pigeon2.root.scale.setScalar(1.3); g.add(W.pigeon2.root);
  W.courier = C.human(C.PAL.courier); W.courPivot = new THREE.Group(); g.add(W.courPivot); W.courPivot.add(W.courier.root);
  W.pbox = C.pizzaBox(); g.add(W.pbox);
  W.slices = []; for (let i = 0; i < 6; i++) { const s = C.pizzaSlice(); s.scale.setScalar(1.25); g.add(s); W.slices.push(s); }
  W.car = C.car(0x3a86ff, true); g.add(W.car.root);
  W.loose = [];
  const add = (o, x, y, z, ev, spin, kind) => { g.add(o); W.loose.push({ o, x, y, z, ev, spin, kind, seed: W.loose.length }); };
  for (const [x, z, c] of [[11.2, 0.6, 0x2a9d8f], [12.4, 1.4, 0x2a9d8f], [16.2, 0.7, 0x2a9d8f], [17.4, 1.5, 0x2a9d8f]]) { add(C.chair(c), x, 0, z, 0.05 + (x % 3) * 0.04, 0.4 - (x % 2) * 0.7, "chair"); }
  add(C.table(), 11.8, 0, 1.0, 0.06, 0.25, "table"); add(C.table(), 16.8, 0, 1.1, 0.03, -0.3, "table");
  add(C.trashcan(), -2.6, 0, 2.6, 0.08, -0.2, "trash");
  add(C.bike(), 21.5, 0, 2.2, 0.04, 0.25, "bike");
  add(C.newspaper(), 4.5, 0.02, 1.4, 0.2, 0.9, "paper"); add(C.newspaper(), 23, 0.02, 1.0, 0.15, -0.7, "paper");
  const cr = C.car(0xe63946, false); add(cr.root, -16, -0.28, 4.4, 0.03, 0.05, "car");
  const cg = C.car(0x2a9d8f, false); cg.root.rotation.y = Math.PI; add(cg.root, 27, -0.28, 4.4, 0.06, -0.06, "car");
  const cy = C.car(0xffd166, false); add(cy.root, 70, -0.28, 11.6, 0.045, 0.08, "car");
  const cw = C.car(0xf8f9fa, false); add(cw.root, -45, -0.28, 4.4, 0.02, -0.05, "car");
  for (let i = 0; i < 4; i++) { const m = C.mug([0xffffff, 0x90e0ef, 0xffadad, 0xcaffbf][i]); m.scale.setScalar(1.3); add(m, 11 + i * 2, 0.8, 0.9 + (i % 2) * 0.5, 0.1 + i * 0.03, 0.6, "mug"); }
  // fountain water balls
  W.water = [];
  const RW = rng(77);
  for (let i = 0; i < 18; i++) {
    const r = 0.08 + RW() * 0.28;
    const b = C.blob(r, 0x9ad9ff, { seed: i, trans: 0.9, rough: 0.02 });
    g.add(b);
    W.water.push({ o: b, x: 38 + (RW() - 0.5) * 4, y: 0.6 + RW() * 2.2, z: 0.6 + (RW() - 0.5) * 3, ev: 0.04 + RW() * 0.3, r, s: RW() * 6 });
  }
  // leaves
  const lm = new THREE.MeshStandardMaterial({ color: 0x6a994e, side: THREE.DoubleSide, roughness: 0.8 });
  const lg = new THREE.PlaneGeometry(0.16, 0.09);
  W.leaves = [];
  const RL = rng(55);
  for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(lg, lm); g.add(m); W.leaves.push({ o: m, x: -20 + RL() * 90, y: RL() * 5, z: -1 + RL() * 4, ev: 0.02 + RL() * 0.3, s: RL() * 6 }); }
  // extra floating people far away (city-wide shot)
  W.extras = [];
  const RX = rng(91);
  const pals = [C.PAL.driver, C.PAL.courier, C.PAL.neighbor, { ...C.PAL.dan, hoodie: 0x4cc9f0, hoodie2: 0x3aa0c0 }, { ...C.PAL.dan, hoodie: 0x80b918, hoodie2: 0x5f8a12 }];
  for (let i = 0; i < 5; i++) {
    const h = C.human(pals[i]); g.add(h.root);
    W.extras.push({ h, x: [-30, 28, 44, -14, 62][i], z: [2, 14.5, 1.5, 15, 2.2][i], ev: 0.05 + RX() * 0.15, s: RX() * 6 });
  }
  W.plane = C.plane(); W.plane.root.visible = false; g.add(W.plane.root);
  W.plane2 = C.plane(); W.plane2.root.visible = false; W.plane2.root.scale.setScalar(0.8); g.add(W.plane2.root);
  W.ripples = [];
  for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 6, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 })); r.rotation.x = Math.PI / 2; g.add(r); W.ripples.push(r); }
  // dust (after crash)
  const dTex = canvasTex(128, 128, (c) => { const gr = c.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, "rgba(220,210,190,0.7)"); gr.addColorStop(1, "rgba(220,210,190,0)"); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); });
  W.dustM = new THREE.SpriteMaterial({ map: dTex, depthWrite: false, transparent: true, opacity: 0.0 });
  W.dust = [];
  const RD = rng(13);
  for (let i = 0; i < 110; i++) { const s = new THREE.Sprite(W.dustM); s.userData = { x: -30 + RD() * 100, z: -0.5 + RD() * 14, s: 3 + RD() * 6, v: 0.3 + RD() }; g.add(s); W.dust.push(s); }
}

// ------------------------------------------------------------------ story state
export const grabTime = () => Wd("vo4", 14, "grabs");

export function updateCity(W, t, opts = {}) {
  const tu = tau(t), T0 = TL.T0, T60 = TL.T60, CRASH = TL.CRASH;
  const flying = tu > 0 && t < CRASH;

  // clock
  const secs = t < T0 ? 7 * 3600 + 41 * 60 + 38 + Math.max(0, t - 18.3 + 0) * (t < 18.3 ? 0 : 22 / (T0 - 18.3)) * 0 + clamp((t - 8) / (T0 - 8)) * 22 : 7 * 3600 + 42 * 60 + Math.max(0, tu);
  const s = secs % 60, m = (secs / 60) % 60, h = (secs / 3600) % 12;
  W.clockH[0].rotation.z = -h / 12 * Math.PI * 2; W.clockH[1].rotation.z = -m / 60 * Math.PI * 2; W.clockH[2].rotation.z = -Math.floor(s) / 60 * Math.PI * 2;

  // fountain
  const on = tu < 0;
  W.jets.forEach((j, i) => { j.visible = on; j.material.opacity = 0.55 + 0.2 * Math.sin(t * 8 + i); });
  W.water.forEach((w) => {
    w.o.visible = flying;
    if (!flying) return;
    w.o.position.set(w.x + 0.3 * Math.sin(t * 0.6 + w.s), looseY(t, w.y, w.ev), w.z + 0.3 * Math.cos(t * 0.5 + w.s));
    if (opts.detail) C.wobble(w.o, t + w.s, 0.1);
  });
  W.fwater.position.y = tu > 0 && t < CRASH ? 0.2 : 0.45;

  // leaves
  W.leaves.forEach((l) => {
    l.o.visible = tu > 0;
    l.o.position.set(l.x + 0.4 * Math.sin(t * 0.7 + l.s), tu > 0 ? looseY(t, l.y, l.ev) : 0, l.z);
    l.o.rotation.set(t * 0.8 + l.s, t * 0.6, l.s);
  });

  // loose objects
  for (const L of W.loose) {
    const y = looseY(t, L.y, L.ev, 0, L.y);
    L.o.position.set(L.x + (L.kind === "paper" ? 0.06 * Math.max(0, tu) : 0), y, L.z);
    let r = tu > 0 ? L.spin * Math.min(tu, 60) * 0.12 : 0;
    if (t > T60) r = lerp(L.spin * 7.2, 0, fallP(t));
    L.o.rotation.set(r * 0.6, L.kind === "car" ? L.o.rotation.y : r * 0.3, r);
    if (t >= CRASH && (L.kind === "chair" || L.kind === "trash" || L.kind === "bike")) L.o.rotation.set(0, L.seed, 1.45 * (L.seed % 2 ? 1 : -1));
    if (t >= CRASH && L.kind === "paper") L.o.rotation.set(-Math.PI / 2, 0, L.seed);
    if (L.kind === "car") { L.o.rotation.z = t >= CRASH ? (L.seed % 2 ? 0.0 : 0.04) : r * 0.25; }
  }

  // extras
  W.extras.forEach((e, i) => {
    const y = looseY(t, 0, e.ev);
    e.h.root.position.set(e.x, y, e.z);
    e.h.root.rotation.set(0.3 * Math.sin(t * 0.3 + e.s) * (flying ? 1 : 0), e.s, (flying ? 0.4 : 0) * Math.sin(t * 0.25 + e.s));
    C.setPose(e.h, flying ? C.blendPose("float", "panic", 0.5 + 0.5 * Math.sin(t * 2 + e.s)) : "stand");
    C.setFace(e.h.face, flying ? "shock" : "content");
  });

  // car (moving)
  const tt = Math.min(Math.max(tu, -10), 60);
  let cx = -20 + 3.5 * (t < T0 ? (t - T0) : tt), cy = looseY(t, -0.28), crot = tt > 16 ? 0.05 * (tt - 16) : 0;
  if (t < T0 && t < 6) cx = -20 + 3.5 * (6 - T0);
  if (t > T60) { cx = -20 + 3.5 * 60; crot = lerp(0.05 * 44, Math.PI * 2, fallP(t)); }
  W.car.root.position.set(cx, cy, 6.6);
  W.car.root.rotation.set(0, 0, t >= CRASH ? 0 : crot);
  W.car.wheels.forEach((w) => { w.rotation.z = -(t < T0 ? (t - T0) * 3.5 / 0.38 : tu < 13.7 ? tt * 3.5 / 0.38 : 13.7 * 3.5 / 0.38); });
  if (W.car.drv) {
    const tb = Wd("vo3", 3, "slams");
    C.setFace(W.car.drv.face, t < tb - 0.3 ? (tu > 0 ? "surprised" : "content") : t < Wd("vo3", 4, "nothing") ? "determined" : "shock", [0.3, 0]);
  }

  updateDan(W, t);
  updateDog(W, t);
  updateCourier(W, t);
  updateCat(W, t);
  updatePigeons(W, t);
  updateNeighbor(W, t);

  // ripples around the dog in the pool
  W.ripples.forEach((r, i) => {
    const k = t - CRASH; r.visible = k > 0;
    if (!r.visible) return;
    const ph = ((k * 0.6 + i / 4) % 1);
    r.position.set(W.dog.root.position.x + 0.1, 0.04, W.dog.root.position.z); r.scale.setScalar(0.3 + ph * 2.2); r.material.opacity = 0.6 * (1 - ph);
  });
  // dust
  const da = t > CRASH ? clamp((t - CRASH) / 0.3) * (1 - clamp((t - CRASH - 2) / 7)) : 0;
  W.dustM.opacity = 0.95 * da;
  W.dust.forEach((d) => { const k = Math.max(0, t - CRASH); d.visible = da > 0.01; d.position.set(d.userData.x + k * 0.4 * d.userData.v, 0.4 + k * 0.35 * d.userData.v, d.userData.z); d.scale.setScalar(d.userData.s * (0.6 + 0.25 * k)); });
}

function danPose(t) {
  const tu = tau(t);
  const T0 = TL.T0;
  if (t < T0) {
    if (t < 10.2) return { x: 3.0, z: -0.3, y: 0, pose: "hold", expr: "content", ry: 0.0 };
    if (t < 13.3) { const u = (t - 10.2) / 3.1; return { x: lerp(3.0, DAN0.x, easeIO(u)), z: lerp(-0.3, DAN0.z, easeIO(u)), y: 0, pose: C.walkPose(u * 15), expr: "happy", ry: Math.PI / 2 * (1 - ease((u - 0.8) / 0.2)) * 0.8 }; }
    return { x: DAN0.x, z: DAN0.z, y: 0, pose: "hold", expr: t > 21 ? "content" : "happy", ry: 0.0 };
  }
  const y = rise(tu);
  let pose, expr;
  if (tu < 2.5) { pose = "hold"; expr = tu < 0.6 ? "blank" : "surprised"; }
  else if (tu < 10) { pose = C.blendPose("hold", "float", ease((tu - 2.5) / 5)); expr = "worried"; }
  else if (tu < 30) { pose = C.blendPose("float", "panic", 0.5 + 0.5 * Math.sin(t * 2.2)); expr = tu < 20 ? "shock" : "worried"; }
  else if (tu < 42) { pose = C.blendPose("float", "hug", 0.25 + 0.15 * Math.sin(t * 1.5)); expr = tu > 38 ? "determined" : "worried"; }
  else { pose = C.blendPose("float", "reach", ease((tu - 42) / 2)); expr = "determined"; }
  const dz = lerp(DAN0.z, -0.25, easeIO((tu - 30) / 14));
  const rx = tu > 5 && tu < 42 ? 0.12 * Math.sin(tu * 0.35) : 0;
  return { x: DAN0.x, z: dz, y, pose, expr, ry: 0.15 * Math.sin(tu * 0.2), rz: rx };
}

export function updateDan(W, t) {
  const tu = tau(t), tg = grabTime();
  const d = W.dan;
  const blink = (t * 0.31) % 1 < 0.035 ? 1 : 0;
  const F0 = TL.T_FALL - 0.6;
  W.ant.rotation.x = (t > tg ? 0.05 * easeOut((t - tg) / 0.3) : 0) + (t > F0 + 0.6 ? 0.2 * easeOut((t - F0 - 0.6) / 0.4) + 0.03 * Math.sin((t - F0) * 5) * Math.exp(-(t - F0) * 0.7) : 0);
  W.ant.updateMatrixWorld(true);
  // mug
  if (t >= tg) {
    // hanging from the antenna grip
    W.danPivot.position.copy(W.grip.getWorldPosition(new THREE.Vector3()));
    C.setPose(d, "hang");
    d.root.position.set(0, 0, 0); d.root.rotation.set(0, 0, 0);
    d.root.updateMatrixWorld(true);
    const hw = new THREE.Vector3(); d.arms.R.hand.getWorldPosition(hw);
    const off = hw.sub(W.danPivot.position);
    // root such that hand sits at pivot (pivot rotation applies around the hand)
    W.danPivot.rotation.set(0, 0, 0); W.danPivot.updateMatrixWorld(true);
    d.root.updateMatrixWorld(true); const hl = new THREE.Vector3(); d.arms.R.hand.getWorldPosition(hl); W.danPivot.worldToLocal(hl);
    d.root.position.set(-hl.x, -hl.y, -hl.z);
    // swing angle: after grab, the body keeps rising -> swings over the bar (inverted) ; at T60 swings back down
    let ang;
    const t50 = S("vo5", 0) - 0.5;
    const F0 = TL.T_FALL - 0.6;
    if (t < F0) {
      const u = clamp((t - tg) / (t50 - tg));
      ang = Math.PI * easeIO(u) + 0.08 * Math.sin((t - tg) * 1.6) * u;
    } else {
      const k = t - F0;
      const fall = easeIn(clamp(k / 1.2));
      ang = Math.PI * (1 - fall);
      if (k > 1.2) ang = 0.5 * Math.sin((k - 1.2) * 2.4) * Math.exp(-(k - 1.2) * 0.35);
    }
    W.danPivot.rotation.set(0, 0.0, ang);
    let expr = t > E("vo4", 14) + 0.5 ? "relieved" : "determined";
    if (t > S("vo5", 0)) expr = "content";
    if (t > TL.T60 - 4.5 && t < TL.CRASH + 3) expr = t < TL.T60 ? "worried" : "shock";
    if (t > S("vo6", 0) - 0.5) expr = "relieved";
    C.setFace(d.face, expr, [0, -0.3], blink);
    d.head.rotation.x = 0;
    W.mug.visible = true;
  } else {
    W.danPivot.position.set(0, 0, 0); W.danPivot.rotation.set(0, 0, 0);
    const P = danPose(t);
    C.setPose(d, P.pose);
    d.root.position.set(P.x, P.y, P.z);
    d.root.rotation.set(0, P.ry || 0, P.rz || 0);
    let look = [0.0, 0.0];
    if (tu > 38) look = [0, 0.9];
    C.setFace(d.face, P.expr, look, blink);
    d.head.rotation.x = tu > 38 ? -0.35 : 0;
    W.mug.visible = true;
  }
  // mug & coffee
  W.dan.root.updateMatrixWorld(true);
  const hand = C.handWorld(d, "R");
  const holdMug = t < TL.T0 || (tu < 9.5);
  if (holdMug && t < tg) {
    W.mug.position.set(hand.x, hand.y + 0.02, hand.z + 0.05);
    W.mug.rotation.set(0, 0, 0);
  } else {
    // released at tau 9.5: floats nearby
    const rel = 9.5;
    const base = new THREE.Vector3(DAN0.x + 0.25, rise(rel) + 1.12, DAN0.z + 0.35);
    const k = Math.max(0, Math.min(tu, 60) - rel);
    W.mug.position.set(base.x + 0.03 * k, looseY(t, 1.12, 0.035) + (t < TL.T60 ? 0 : 0), base.z + 0.01 * k);
    if (t > TL.T60) W.mug.position.y = lerp(rise(60) + 1.12 + 0.035 * 60, 0.06, fallP(t));
    W.mug.rotation.set(0.4 * k * 0.1, 0, 0.6 * k * 0.1);
    if (t >= TL.CRASH) { W.mug.position.y = 0.05; W.mug.rotation.set(0, 0.4, Math.PI / 2); W.mug.position.x = DAN0.x + 1.6; }
  }
  W.mug.userData.coffee.visible = tu < 0.15;
  // coffee blob
  const cf = W.coffee;
  cf.visible = tu > 0.1 && t < TL.CRASH;
  if (cf.visible) {
    const u = clamp((tu - 0.1) / 2.2);
    const mp = holdMug ? W.mug.position : new THREE.Vector3(DAN0.x + 0.25, rise(9.5) + 1.12, DAN0.z + 0.35);
    const lift = 0.06 + 0.3 * easeOut(u) + 0.015 * Math.max(0, tu - 2.2);
    const yb = (holdMug ? mp.y : rise(Math.min(tu, 60)) + 1.12) + lift;
    cf.position.set(mp.x + 0.015 * Math.max(0, tu - 2), t > TL.T60 ? lerp(rise(60) + 1.6, 0.1, fallP(t)) : yb, mp.z);
    const sc = 0.045 * (0.35 + 0.65 * easeOut(u * 1.5));
    cf.scale.set(sc * (1 + 0.15 * Math.sin(t * 3)), sc * (1 - 0.12 * Math.sin(t * 3)), sc);
    C.wobble(cf, t, 0.14);
  }
}

function updateDog(W, t) {
  const tu = tau(t), T0 = TL.T0, T60 = TL.T60, CRASH = TL.CRASH;
  const tj = Wd("vo3", 1, "jumps"), tjt = tau(tj);
  const d = W.dog;
  let x, y, z = 1.7, rot = 0, ry = -0.3, paddle = 0, bark = 0;
  if (t < T0) {
    x = t < 10 ? 3.8 : lerp(3.8, 6.4, ease((t - 10) / 3)); y = 0;
    ry = t < 15 ? -0.9 : 0.7;   // barks at the pigeon (to the right)
    if ((t > 15.3 && t < 18.4) || t < 8) bark = Math.max(0, Math.sin(t * 13));
    if (t >= 10 && t < 13) paddle = 0.5;
  } else if (t < tj) {
    x = 6.4; y = looseY(t, 0); rot = 0.15 * Math.sin(t); paddle = tu > 1 ? 0.3 : 0; ry = 0.3;
  } else {
    const k = Math.max(0, Math.min(tu, 60) - tjt);
    x = 6.4 + 0.8 * k; y = looseY(t, 0, 0.55, tjt); rot = 0.25 * Math.sin(t * 0.8) + (k < 1 ? -0.4 * k : -0.4); paddle = 1; ry = -0.2;
    if (t > T60) { const p = fallP(t); x = lerp(6.4 + 0.8 * (60 - tjt), 52, p); y = lerp(rise(60) + 0.55 * (60 - tjt), -0.25, p); z = lerp(1.7, 0.4, p); }
    if (t >= CRASH) { x = 52 + 0.1 * Math.sin(t); y = -0.32 + 0.03 * Math.sin(t * 3); z = 0.4; rot = 0; ry = -0.6; paddle = 1; }
    if (t > S("vo6", 3) - 0.6) bark = Math.max(0, Math.sin(t * 9)) * (t < E("vo6", 3) + 1 ? 1 : 0);
  }
  d.root.position.set(x, y, z);
  d.root.rotation.set(0, ry, rot);
  C.animDog(d, t, { bark, paddle, wag: 1 });
  // ball: dog's target
  const b = W.ball;
  if (t < tj) { b.position.set(9.0, t < T0 ? 0.13 : looseY(t, 0.13), 1.9); }
  else { const k = Math.max(0, Math.min(tu, 60) - tjt); b.position.set(9.0 + 0.25 * k, looseY(t, 0.13, 0.62, tjt), 1.9); }
  b.rotation.set(t * 0.3, t * 0.5, 0);
  b.visible = t < CRASH;
}

function updateCourier(W, t) {
  const tu = tau(t), T0 = TL.T0, T60 = TL.T60, CRASH = TL.CRASH;
  const c = W.courier;
  const tgrab = T0 + 2.6;
  const blink = (t * 0.27 + 0.3) % 1 < 0.035 ? 1 : 0;
  const boxOpen = tu > 2 ? clamp((tu - 2) / 2) : 0;
  if (t < tgrab) {
    W.courPivot.position.set(0, 0, 0); W.courPivot.rotation.set(0, 0, 0);
    C.setPose(c, { ...C.POSES.hold, shL: [30, 10], elL: 80 });
    c.root.position.set(LAMP.x + 0.75, tu > 0 ? rise(tu) : 0, LAMP.z - 0.6);
    c.root.rotation.set(0, -0.5, 0);
    C.setFace(c.face, tu > 0 ? "surprised" : "content", [0.3, tu > 0 ? 0.5 : 0], blink);
  } else {
    // grabbed the lamppost with the right hand at 2.3 m; body floats out sideways like a flag
    const gp = new THREE.Vector3(LAMP.x + 0.12, 2.35, LAMP.z);
    W.courPivot.position.copy(gp);
    C.setPose(c, { ...C.POSES.hang, shL: [40, 60], elL: 70 });
    c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); W.courPivot.rotation.set(0, 0, 0); W.courPivot.updateMatrixWorld(true);
    const hl = new THREE.Vector3(); c.arms.R.hand.getWorldPosition(hl); W.courPivot.worldToLocal(hl);
    c.root.position.set(-hl.x, -hl.y, -hl.z);
    let ang = Math.PI * 0.55 * easeIO((t - tgrab) / 6) + 0.06 * Math.sin(t * 1.3);
    const F0 = TL.T_FALL - 0.6;
    if (t > F0) ang = lerp(Math.PI * 0.55, 0, easeIn(clamp((t - F0) / 1.0)));
    if (t > F0 + 1.0) ang = 0.25 * Math.sin((t - F0 - 1) * 3) * Math.exp(-(t - F0 - 1) * 0.8);
    W.courPivot.rotation.set(0, -1.2, -ang);
    C.setFace(c.face, tu < 20 ? "shock" : tu < 58 ? "blank" : t < CRASH + 1 ? "worried" : "surprised", [0.4, 0.3], blink);
  }
  // pizza box in the left hand
  W.courPivot.updateMatrixWorld(true);
  const hand = C.handWorld(c, "L");
  W.pbox.position.set(hand.x, hand.y - 0.05, hand.z);
  W.pbox.rotation.set(0, -0.5, 0);
  W.pbox.userData.lid.rotation.x = -1.9 * (t >= CRASH ? 1 : boxOpen);
  // slices
  W.slices.forEach((s, i) => {
    const inBox = new THREE.Vector3(hand.x + (i % 3 - 1) * 0.12, hand.y + 0.0 + Math.floor(i / 3) * 0.022, hand.z + (i < 3 ? -0.07 : 0.07));
    if (tu < 1.5) { s.position.copy(inBox); s.rotation.set(-Math.PI / 2, 0, i); s.visible = tu > 0.5 || t < T0 ? true : true; return; }
    const a = i * 1.047 + t * 0.2;
    const rr = 0.25 + 1.3 * clamp((tu - 1.5) / 14);
    const fl = new THREE.Vector3(hand.x + rr * Math.cos(a), hand.y + 0.25 + 0.6 * clamp((tu - 1.5) / 14) + 0.25 * Math.sin(a * 1.3) + 0.05 * (i + 1) * Math.max(0, Math.min(tu, 60) - 2), hand.z + rr * Math.sin(a) * 0.6);
    if (t <= T60) { s.position.copy(fl); s.rotation.set(a * 2, a, a * 1.5); }
    else {
      // slices fall back exactly into the box, one by one
      const k = clamp((t - T60 - 0.4 - i * 0.18) / 0.9);
      const tStory = S("vo6", 5) - 0.8 + i * 0.28;
      const p = t < CRASH ? 0 : clamp((t - tStory) / 0.45);
      const hold = new THREE.Vector3(hand.x + 1.0 * Math.cos(i * 1.047), hand.y + 1.6 + 0.2 * i, hand.z + 0.5 * Math.sin(i * 1.047));
      if (t < CRASH) s.position.copy(fl.clone().lerp(hold, ease(k)));
      else s.position.copy(hold.clone().lerp(inBox, easeIn(p)));
      const rf = p >= 1 ? 0 : 1;
      s.rotation.set(-Math.PI / 2 + rf * (a * 2), 0, i + rf * a);
    }
  });
}

function updateCat(W, t) {
  const tu = tau(t), CRASH = TL.CRASH;
  const c = W.cat;
  const y = looseY(t, 3.72, 0.02, 0, 3.72);
  c.root.position.set(14 + (tu > 0 && t < CRASH ? 0.02 * Math.max(0, tu) : 0), y, -0.15);
  c.root.rotation.set(0, -0.3, tu > 0 && t < CRASH ? 0.15 * Math.sin(t * 0.5) : 0);
  C.animCat(c, t, 0.5 + 0.5 * Math.sin(t * 4));
}

function updatePigeons(W, t) {
  const tu = tau(t);
  const p = W.pigeon;
  const y = looseY(t, 0.55, 0.015);
  p.root.position.set(36.6 + 0.04 * Math.max(0, tu), y, 1.4);
  p.root.rotation.set(0, 0.4 * Math.sin(t * 0.8), tu > 0 && t < TL.CRASH ? 0.5 * Math.sin(t * 2.3) : 0);
  C.animPigeon(p, t, tu > 0 && t < TL.CRASH ? 1 : 0);
  // pigeon2: on the sidewalk near Dan (target of the barking), flies off at T0
  const p2 = W.pigeon2;
  if (t < TL.T0) { p2.root.position.set(8.6, 0, 2.2); p2.root.rotation.set(0, Math.PI + 0.4, 0); C.animPigeon(p2, t, t > 15.4 && t < 18 ? 0.3 : 0); }
  else { const k = t - TL.T0; p2.root.position.set(8.6 - k * 1.5, rise(tu) + k * 0.9, 2.2 + k * 0.6); p2.root.rotation.set(0, Math.PI + 0.4, 0.3); C.animPigeon(p2, t, 1); }
}

function updateNeighbor(W, t) {
  const tu = tau(t);
  const n = W.neighbor;
  const look = t > S("vo4", 2) - 0.3 && t < E("vo4", 3) + 2.5 ? [1, 0.3] : [0.4, 0];
  const sp = 0.5 + 0.5 * Math.sin(t * 2.4);
  C.setPose(n, { ...C.POSES.sit, shR: [55 + 50 * sp, 10], elR: 100 - 30 * sp });
  C.setFace(n.face, tu > 25 ? "content" : tu > 0 ? "surprised" : "content", look, (t * 0.29) % 1 < 0.035 ? 1 : 0);
  n.root.position.y = 18 - 0.45 + 0.02 + (tu > 0 && t < TL.CRASH ? 0.12 + 0.04 * Math.sin(t) : 0);
  const R = rng(4);
  W.cereal.forEach((c, i) => {
    const a = i * 0.7 + t * 0.25, rr = 0.15 + R() * 0.3;
    const on = tu > 0.5 && t < TL.CRASH;
    c.position.set(7.4 + rr * Math.cos(a), on ? 19.0 + 0.3 * Math.sin(a * 1.3) + R() * 0.35 : 18.88, -1.9 + rr * Math.sin(a) * 0.8);
    if (!on) c.position.set(7.35 + (R() - 0.5) * 0.12, 18.9, -1.9 + (R() - 0.5) * 0.12);
    c.rotation.set(a, a * 1.3, 0);
  });
  W.milk.forEach((m, i) => { m.visible = tu > 1 && t < TL.CRASH; m.position.set(7.5 + 0.2 * Math.sin(t * 0.4 + i * 2), 19.2 + 0.15 * i + 0.08 * Math.sin(t * 0.7 + i), -1.85); C.wobble(m, t + i, 0.15); });
}

// put the shadow camera around a focus point
export function focusShadow(W, fx, fy, fz, size = 22) {
  const s = W.sun;
  s.position.set(fx + W.sunDir.x * 80, fy + W.sunDir.y * 80, fz + W.sunDir.z * 80);
  s.target.position.set(fx, fy, fz);
  const c = s.shadow.camera;
  c.left = -size; c.right = size; c.top = size; c.bottom = -size; c.near = 1; c.far = 260;
  c.updateProjectionMatrix();
}
