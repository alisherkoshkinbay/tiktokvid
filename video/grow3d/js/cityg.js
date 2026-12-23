// City for the growing story: static street, giant "you", curtains, giraffe, car alarms, pedestrians.
import * as THREE from "three";
import * as C from "./chars.js";
import { mat, box, cyl, sphere, canvasTex } from "./chars.js";
import { buildCity } from "./world.js";
import { clamp, lerp, ease, easeOut, rng, noise } from "./lib.js";

export function buildGrowCity(scene) {
  const W = buildCity(scene);
  const g = W.root;
  // curtains in the neighbor's window (inside the room, z = -1.25)
  const ct = canvasTex(128, 256, (c) => { c.fillStyle = "#e9c46a"; c.fillRect(0, 0, 128, 256); for (let x = 0; x < 128; x += 16) { const gr = c.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, "rgba(0,0,0,0.18)"); gr.addColorStop(0.5, "rgba(255,255,255,0.12)"); gr.addColorStop(1, "rgba(0,0,0,0.18)"); c.fillStyle = gr; c.fillRect(x, 0, 16, 256); } c.fillStyle = "#c1666b"; for (let y = 20; y < 256; y += 40) for (let x = 8; x < 128; x += 32) { c.beginPath(); c.arc(x + (y / 40 % 2) * 16, y, 4, 0, 7); c.fill(); } });
  W.curtains = [];
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 2.05), new THREE.MeshStandardMaterial({ map: ct, side: THREE.DoubleSide, roughness: 0.9 }));
    m.position.set(7.5 + s * 0.8, 19.45, -1.25); g.add(m); W.curtains.push({ m, s });
  }
  g.add(box(2.3, 0.04, 0.04, mat(0x5a3f2c, 0.5), 7.5, 20.5, -1.22));
  // giraffe
  W.giraffe = giraffe(); W.giraffe.visible = false; g.add(W.giraffe);
  // car alarm flashers on parked cars
  const fl = canvasTex(64, 64, (c) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,240,200,1)"); gr.addColorStop(0.3, "rgba(255,170,40,0.9)"); gr.addColorStop(1, "rgba(255,140,0,0)"); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); });
  W.flash = [];
  const flm = new THREE.SpriteMaterial({ map: fl, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }); flm.color.setRGB(2.6, 2.6, 2.6);
  W.loose.filter((l) => l.kind === "car").forEach((l, i) => { for (const dx of [-2.15, 2.15]) for (const dz of [-0.65, 0.65]) { const s = new THREE.Sprite(flm.clone()); s.scale.setScalar(1.6); g.add(s); W.flash.push({ s, l, dx, dz, ph: i * 0.37 }); } });
  // extra parked cars along the street for the 60 m scene
  W.extraCars = [];
  const R = rng(5);
  for (let i = 0; i < 14; i++) { const c = C.car([0xe63946, 0x2a9d8f, 0xffd166, 0xf8f9fa, 0x3a86ff, 0x6c757d][i % 6], false); c.root.position.set(30 + i * 7.5, -0.28, i % 2 ? 4.4 : 11.6); if (i % 2 == 0) c.root.rotation.y = Math.PI; g.add(c.root); W.extraCars.push(c); W.loose.push({ o: c.root, x: c.root.position.x, y: -0.28, z: c.root.position.z, kind: "car2" }); for (const dx of [-2.15, 2.15]) for (const dz of [-0.65, 0.65]) { const s = new THREE.Sprite(flm.clone()); s.scale.setScalar(1.6); g.add(s); W.flash.push({ s, l: { o: c.root }, dx, dz, ph: R() * 6 }); } }
  // crowd looking up
  W.crowd = [];
  const pals = [C.PAL.driver, C.PAL.courier, C.PAL.neighbor, { ...C.PAL.dan, hoodie: 0x4cc9f0, hoodie2: 0x3aa0c0 }, { ...C.PAL.dan, hoodie: 0x80b918, hoodie2: 0x5f8a12 }, { ...C.PAL.driver, hoodie: 0x9d4edd }];
  for (let i = 0; i < 12; i++) { const h = C.human(pals[i % pals.length]); g.add(h.root); W.crowd.push({ h, x: -14 + i * 3.1 + R() * 1.5, z: i % 3 === 0 ? 15 : i % 3 === 1 ? 1.8 : 14.2, s: R() * 6 }); }
  W.danShadowSize = 20;
  return W;
}

function giraffe() {
  const g = new THREE.Group();
  const spots = canvasTex(256, 256, (c) => { c.fillStyle = "#f2c46d"; c.fillRect(0, 0, 256, 256); c.fillStyle = "#a0602a"; const R = rng(3); for (let i = 0; i < 40; i++) { c.beginPath(); const x = R() * 256, y = R() * 256; for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28; c.lineTo(x + Math.cos(a) * (12 + R() * 8), y + Math.sin(a) * (12 + R() * 8)); } c.fill(); } });
  spots.wrapS = spots.wrapT = THREE.RepeatWrapping;
  const m = new THREE.MeshStandardMaterial({ map: spots, roughness: 0.8 });
  const body = sphere(1, m, 0, 2.7, 0, 1.25, 0.75, 0.65); g.add(body);
  for (const [x, z] of [[0.8, 0.35], [0.8, -0.35], [-0.8, 0.35], [-0.8, -0.35]]) { const l = cyl(0.11, 2.4, m, x, 1.2, z); g.add(l); g.add(cyl(0.13, 0.15, mat(0x3a2a1a), x, 0.07, z)); }
  const neck = new THREE.Group(); neck.position.set(0.9, 3.0, 0); neck.rotation.z = -0.38; g.add(neck);
  neck.add(cyl(0.22, 2.6, m, 0, 1.3, 0));
  const head = new THREE.Group(); head.position.set(0, 2.65, 0); neck.add(head);
  head.add(sphere(0.32, m, 0.25, 0, 0, 1.5, 0.75, 0.8));
  for (const s of [-1, 1]) { head.add(cyl(0.04, 0.35, mat(0xa0602a), 0, 0.35, s * 0.12)); head.add(sphere(0.06, mat(0x5a3020), 0, 0.53, s * 0.12)); head.add(sphere(0.06, mat(0x15121c, 0.2), 0.35, 0.1, s * 0.2)); }
  head.rotation.z = 0.38 - 0.25;
  g.userData.head = head;
  return g;
}

// o: { dan:{x,z,y,h,ry,pose,expr,look,headRx,blink,talk}, dog:{x,z,ry,bark,look}, curtains:u, giraffe:{x,z,ry}, alarm:t|null, crowd:"up"|"confused"|null, neighbor:{...} }
export function updateGrowCity(W, t, o) {
  // static loose objects
  for (const L of W.loose) { L.o.position.set(L.x, L.y, L.z); if (L.kind !== "car" && L.kind !== "car2") L.o.rotation.set(0, 0, 0); }
  W.water.forEach((w) => (w.o.visible = false)); W.leaves.forEach((l) => (l.o.visible = false)); W.dust.forEach((d) => (d.visible = false)); W.ripples.forEach((r) => (r.visible = false));
  W.jets.forEach((j, i) => { j.visible = true; j.material.opacity = 0.55 + 0.2 * Math.sin(t * 8 + i); });
  W.coffee.visible = false; W.mug.visible = false; W.ball.visible = false; W.pbox.visible = false; W.slices.forEach((s) => (s.visible = false));
  W.plane.root.visible = W.plane2.root.visible = false;
  W.courier.root.visible = false; W.cat.root.visible = true; W.cat.root.position.set(14, 3.72, -0.15); C.animCat(W.cat, t, 0);
  W.pigeon.root.position.set(36.6, 0.55, 1.4); C.animPigeon(W.pigeon, t, 0); W.pigeon2.root.position.set(8.6, 0, 2.6);
  // clock
  const mins = o.clockMin ?? 0; const hh = (7 + mins / 60) % 12, mm = mins % 60;
  W.clockH[0].rotation.z = -hh / 12 * Math.PI * 2; W.clockH[1].rotation.z = -mm / 60 * Math.PI * 2; W.clockH[2].rotation.z = -((t * 6) % 60) / 60 * Math.PI * 2;
  // you
  const d = o.dan, Y = W.dan;
  W.danPivot.position.set(0, 0, 0); W.danPivot.rotation.set(0, 0, 0);
  Y.root.visible = !!d;
  if (d) {
    Y.root.scale.setScalar(d.h / 1.95); Y.root.position.set(d.x, d.y || 0, d.z); Y.root.rotation.set(d.rx || 0, d.ry || 0, 0);
    C.setPose(Y, d.pose || "stand"); C.setFace(Y.face, d.expr || "content", d.look || [0, 0], d.blink || 0, d.talk || 0);
    Y.head.rotation.set(d.headRx || 0, d.headRy || 0, 0);
  }
  // dog
  const dg = o.dog; W.dog.root.visible = !!dg;
  if (dg) { W.dog.root.position.set(dg.x, 0, dg.z); W.dog.root.rotation.set(0, dg.ry || 0, 0); C.animDog(W.dog, t, { bark: dg.bark || 0, wag: dg.wag ?? 1, look: dg.look || 0, paddle: dg.paddle || 0 }); }
  // curtains: 0 open, 1 closed
  const cu = o.curtains || 0;
  W.curtains.forEach(({ m, s }) => { const w = lerp(0.28, 0.98, cu); m.scale.x = w; m.position.x = 7.5 + s * (1.05 - w / 2); });
  // neighbor
  const n = W.neighbor, no = o.neighbor || {};
  C.setPose(n, no.pose || { ...C.POSES.sit, shR: [55 + 30 * Math.max(0, Math.sin(t * 2.4)), 10], elR: 100 });
  C.setFace(n.face, no.expr || "content", no.look || [0.4, 0], (t * 0.29) % 1 < 0.035 ? 1 : 0);
  n.head.rotation.set(0, no.headRy || 0, 0);
  n.root.position.y = 18 - 0.45 + 0.02;
  const R = rng(4);
  W.cereal.forEach((c) => { c.position.set(7.35 + (R() - 0.5) * 0.12, 18.9, -1.9 + (R() - 0.5) * 0.12); c.rotation.set(R() * 3, R() * 3, 0); });
  W.milk.forEach((m) => (m.visible = false));
  // giraffe
  const gf = o.giraffe; W.giraffe.visible = !!gf;
  if (gf) { W.giraffe.position.set(gf.x, 0, gf.z); W.giraffe.rotation.y = gf.ry || 0; W.giraffe.userData.head.rotation.y = 0.3 * Math.sin(t * 0.7); }
  // car alarms
  const al = o.alarm;
  W.flash.forEach((f) => { const on = al != null && Math.sin((t + f.ph) * 9) > 0.2; f.s.visible = on; if (on) { const p = f.l.o.position, ry = f.l.o.rotation.y; const c = Math.cos(ry), s = Math.sin(ry); f.s.position.set(p.x + c * f.dx + s * f.dz, p.y + 1.0, p.z - s * f.dx + c * f.dz); f.s.scale.setScalar(1.6 * (o.flashScale || 1)); } });
  // crowd
  const cr = o.crowd;
  W.crowd.forEach((c, i) => {
    c.h.root.visible = !!cr && !(d && Math.hypot(c.x - d.x, c.z - d.z) < d.h * 0.25 + 1.5); if (!c.h.root.visible) return;
    c.h.root.position.set(c.x, 0, c.z);
    const tx = (d ? d.x : 0) - c.x, tz = (d ? d.z : 0) - c.z;
    if (cr === "up") { c.h.root.rotation.set(0, Math.atan2(tx, tz), 0); C.setPose(c.h, i % 3 ? "stand" : { ...C.POSES.stand, shR: [150, 20], elR: 30 }); C.setFace(c.h.face, i % 2 ? "shock" : "surprised", [0, 1]); c.h.head.rotation.x = -0.5; }
    else { c.h.root.rotation.set(0, c.s + 0.6 * Math.sin(t * 0.8 + c.s), 0); C.setPose(c.h, { ...C.POSES.stand, shL: [10, 30], shR: [10, 30] }); C.setFace(c.h.face, "worried", [Math.sin(t * 1.3 + c.s), 0]); c.h.head.rotation.x = 0; }
  });
  W.extras.forEach((e) => (e.h.root.visible = false));
  // drop the moving car out of the way
  W.car.root.position.set(-30, -0.28, 6.6); W.car.root.rotation.set(0, 0, 0);
  if (o.carX != null) { W.car.root.position.x = o.carX; W.car.wheels.forEach((w) => (w.rotation.z = -o.carX / 0.38)); }
}

export function focusShadow(W, fx, fy, fz, size = 22) {
  const s = W.sun, off = Math.max(80, size * 3);
  s.position.set(fx + W.sunDir.x * off, fy + W.sunDir.y * off, fz + W.sunDir.z * off);
  s.target.position.set(fx, fy, fz);
  const c = s.shadow.camera; c.left = -size; c.right = size; c.top = size; c.bottom = -size; c.near = 1; c.far = off * 3;
  c.updateProjectionMatrix();
}
