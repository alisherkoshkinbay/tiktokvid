// Space: Earth (from sets.js) + giant lying on the land + ghost standing + Karman ring; ISS in its own overlay scene.
import * as THREE from "three";
import * as C from "./chars.js";
import { mat, box, cyl, sphere, canvasTex } from "./chars.js";
import { buildSpace, updateSpace, ER, llLocal } from "./sets.js";
export const KM = ER / 6371;      // scene units per km
export const SPOT = { lat: 47, lon: 12 };

export function buildSpace2() {
  const P = buildSpace();
  const tangentFrame = (lat, lon) => {
    const p = llLocal(lat, lon, ER), n = p.clone().normalize();
    const north = llLocal(lat + 0.5, lon, ER).sub(p).normalize();
    const y = north, z = n, x = new THREE.Vector3().crossVectors(y, z);
    const m = new THREE.Matrix4().makeBasis(x, y, z);
    return { p, n, q: new THREE.Quaternion().setFromRotationMatrix(m) };
  };
  P.frame = tangentFrame(SPOT.lat, SPOT.lon);
  // lying giant: holder at the spot, oriented to the tangent frame; human lies along local -y? (head north)
  P.holder = new THREE.Group(); P.holder.position.copy(P.frame.p); P.holder.quaternion.copy(P.frame.q); P.spin.add(P.holder);
  P.dan = C.human(C.PAL.dan); P.holder.add(P.dan.root);
  // standing ghost (head out of the atmosphere)
  P.ghost = C.human(C.PAL.dan);
  P.ghost.root.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.55; o.material.depthWrite = false; o.castShadow = false; } });
  P.holder.add(P.ghost.root);
  // karman ring (always placed on the visible limb)
  P.karman = new THREE.Mesh(new THREE.TorusGeometry(1, 0.0025, 6, 400), new THREE.MeshBasicMaterial({ color: 0xffae34, transparent: true, opacity: 0 }));
  P.scene.add(P.karman);
  return P;
}

// o: spin, tilt, dan:{h, alpha}, ghost:{h, alpha}, karman:alpha, atmScale
export function updateSpace2(P, t, o, cam) {
  updateSpace(P, t, { spin: o.spin, tilt: o.tilt ?? 0, atmK: o.atmK ?? 1 });
  P.atm.scale.setScalar(o.atmScale ?? 1);
  const d = o.dan; P.dan.root.visible = !!d;
  if (d) {
    const s = d.h / 1.95 * KM / 1000;
    P.dan.root.scale.setScalar(s);
    // lying on the back, head toward local +y (north): body axis along y, face toward +z (up)
    P.dan.root.rotation.set(0, 0, 0); P.dan.root.position.set(0, -d.h * KM / 1000 * 0.5, 0.17 * s);
    C.setPose(P.dan, "stand"); C.setFace(P.dan.face, d.expr || "content", [0, 0]);
    // the human stands along +y with face +z already: that is "lying on its back" in the tangent frame (z = up)
  }
  const g = o.ghost; P.ghost.root.visible = !!g;
  if (g) {
    const s = g.h / 1.95 * KM / 1000;
    P.ghost.root.scale.setScalar(s); P.ghost.root.rotation.set(Math.PI / 2, 0, 0); P.ghost.root.position.set(0, 0, 0);
    C.setPose(P.ghost, "stand"); C.setFace(P.ghost.face, "surprised", [0, 0]);
    P.ghost.root.traverse((x) => { if (x.isMesh) x.material.opacity = 0.55 * (g.alpha ?? 1); });
  }
  const k = o.karman || 0; P.karman.visible = k > 0;
  if (k > 0 && cam) {
    const r = ER + 100 * KM, D = cam.position.length();
    const dir = cam.position.clone().normalize();
    P.karman.position.copy(dir).multiplyScalar(r * r / D);
    P.karman.scale.setScalar(r * Math.sqrt(Math.max(0, 1 - (r / D) ** 2)));
    P.karman.lookAt(cam.position); P.karman.material.opacity = k;
  }
}
// world position of the spot (after spin)
export function spotWorld(P, altKm = 0) {
  P.scene.updateMatrixWorld(true);
  return P.holder.localToWorld(new THREE.Vector3(0, 0, altKm * KM));
}
export function spotNormal(P) { P.scene.updateMatrixWorld(true); return P.holder.localToWorld(new THREE.Vector3(0, 0, 1)).sub(P.holder.localToWorld(new THREE.Vector3())).normalize(); }
export function spotNorth(P) { P.scene.updateMatrixWorld(true); return P.holder.localToWorld(new THREE.Vector3(0, 1, 0)).sub(P.holder.localToWorld(new THREE.Vector3())).normalize(); }

// ------------------------------------------------------------------ ISS (own scene, drawn over the Earth)
export function buildISS() {
  const sc = new THREE.Scene(); const P = { scene: sc };
  sc.add(new THREE.AmbientLight(0x334466, 0.8));
  const sun = new THREE.DirectionalLight(0xffffff, 3); sun.position.set(-0.75, 0.25, 0.6); sc.add(sun);
  const g = new THREE.Group(); sc.add(g); P.iss = g;
  const metal = mat(0xd9dde3, 0.35, 0.6), dark = mat(0x5a606b, 0.5, 0.5);
  g.add(box(10, 0.35, 0.35, metal));
  for (const x of [-4.6, -3.2, 3.2, 4.6]) for (const s of [-1, 1]) {
    const pTex = canvasTex(64, 256, (c) => { c.fillStyle = "#c9a227"; c.fillRect(0, 0, 64, 256); c.fillStyle = "#1d2a52"; for (let y = 4; y < 256; y += 16) for (let xx = 4; xx < 64; xx += 15) c.fillRect(xx, y, 12, 13); });
    const pn = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 3.6), new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.35, metalness: 0.4 }));
    pn.position.set(x, 0, s * 2.05); g.add(pn);
  }
  const mods = new THREE.Group(); g.add(mods);
  const m1 = cyl(0.45, 5.2, metal, 0, -0.6, 0); m1.rotation.x = Math.PI / 2; mods.add(m1);
  const m2 = cyl(0.42, 2.0, metal, 1.3, -0.6, 0); m2.rotation.z = Math.PI / 2; mods.add(m2);
  const m3 = cyl(0.42, 2.0, metal, -1.3, -0.6, 0); m3.rotation.z = Math.PI / 2; mods.add(m3);
  for (const s of [-1, 1]) { const r = box(0.7, 0.02, 1.2, mat(0xf0f0f0, 0.6), s * 1.6, -0.2, 1.8); mods.add(r); }
  // cupola window glow
  mods.add(sphere(0.28, mat(0x9ec5e8, 0.05, 0.5, { emissive: 0x334466 }), 0, -1.05, 0.9));
  g.scale.setScalar(1);
  return P;
}
