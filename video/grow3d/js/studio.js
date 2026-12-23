// Dark explainer studio: cubes (square-cube law), bone columns, weight/strength bars, femur.
import * as THREE from "three";
import { mat, box, cyl, sphere, canvasTex } from "./chars.js";
import { clamp, lerp, easeOut, easeIO, rng } from "./lib.js";

export function buildStudio() {
  const sc = new THREE.Scene(); const P = { scene: sc };
  const bg = canvasTex(4, 512, (c) => { const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, "#0b0d14"); g.addColorStop(0.6, "#1b2030"); g.addColorStop(1, "#2a2f40"); c.fillStyle = g; c.fillRect(0, 0, 4, 512); });
  bg.colorSpace = THREE.SRGBColorSpace; sc.background = bg;
  const fl = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshStandardMaterial({ color: 0x1d2130, roughness: 0.35, metalness: 0.3 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; sc.add(fl);
  const grid = new THREE.GridHelper(30, 30, 0x3a4260, 0x272c40); grid.position.y = 0.002; sc.add(grid);
  sc.add(new THREE.HemisphereLight(0x9fb4ff, 0x1a1a22, 0.9));
  const key = new THREE.SpotLight(0xfff0dc, 260, 40, 0.6, 0.5, 1.6); key.position.set(4, 9, 6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); sc.add(key); sc.add(key.target); P.key = key;
  const rim = new THREE.DirectionalLight(0x6fa8ff, 1.4); rim.position.set(-6, 4, -6); sc.add(rim);
  // cubes
  P.cube1 = box(1, 1, 1, mat(0xffae34, 0.45), 0, 0.5, 0, true); sc.add(P.cube1);
  P.cubes8 = []; for (let i = 0; i < 8; i++) { const b = box(0.98, 0.98, 0.98, mat(0xffae34, 0.45), 0, 0, 0, true); sc.add(b); P.cubes8.push(b); }
  // bone columns (ivory)
  const ivory = mat(0xf1e6cf, 0.55);
  P.col1 = box(0.5, 2.0, 0.5, ivory, 0, 1, 0); sc.add(P.col1);
  P.cols4 = []; for (let i = 0; i < 4; i++) { const b = box(0.49, 2.0, 0.49, ivory, 0, 1, 0); sc.add(b); P.cols4.push(b); }
  // weight / strength bars
  P.wBlocks = []; P.sBlocks = [];
  for (let i = 0; i < 8; i++) { const b = box(1.2, 0.36, 1.2, mat(0xe63946, 0.5), 0, 0, 0, true); sc.add(b); P.wBlocks.push(b); }
  for (let i = 0; i < 4; i++) { const b = box(1.2, 0.36, 1.2, mat(0x2a9d8f, 0.5), 0, 0, 0, true); sc.add(b); P.sBlocks.push(b); }
  // femur (lathe), split in two halves for the crack
  const pts = []; for (let i = 0; i <= 40; i++) { const y = i / 40; const r = 0.09 + 0.03 * Math.sin(y * Math.PI) * 0 + 0.13 * Math.exp(-(((y - 0.0) / 0.08) ** 2)) + 0.15 * Math.exp(-(((y - 1) / 0.07) ** 2)) + 0.02 * Math.cos(y * 6); pts.push(new THREE.Vector2(Math.max(0.03, r), y * 2.4)); }
  const fGeo = new THREE.LatheGeometry(pts, 32);
  P.femurMat = new THREE.MeshPhysicalMaterial({ color: 0xf1e6cf, roughness: 0.5, clearcoat: 0.3, emissive: 0x000000 });
  const clipA = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1.25), clipB = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.15);
  P.femur = new THREE.Group(); sc.add(P.femur);
  P.fA = new THREE.Group(); P.fB = new THREE.Group(); P.femur.add(P.fA, P.fB);
  const mA = P.femurMat.clone(); mA.clippingPlanes = [clipA]; const mB = P.femurMat.clone(); mB.clippingPlanes = [clipB];
  P.fMats = [mA, mB];
  const a = new THREE.Mesh(fGeo, mA); a.castShadow = true; a.position.y = -1.2; P.fA.add(a); P.fA.position.y = 1.2;
  const b = new THREE.Mesh(fGeo, mB); b.castShadow = true; b.position.y = -1.2; P.fB.add(b); P.fB.position.y = 1.2;
  // head knob
  P.fB.add(sphere(0.17, mB, 0.12, 1.25, 0));
  P.fA.add(sphere(0.13, mA, 0.06, -1.15, 0.05)); P.fA.add(sphere(0.13, mA, -0.08, -1.15, -0.05));
  P.clips = [clipA, clipB];
  return P;
}

// o: { cubes:u (0 = 1 cube, 1 = assembled 2x2x2), cubesX, cols:u, colsX, bars:{w,s}, barsX, femur:{crack, upgrade, x, rot}, show:{...} }
export function updateStudio(P, t, o) {
  const show = (x, v) => (x.visible = !!v);
  // cubes
  const cu = o.cubes;
  show(P.cube1, cu != null); P.cubes8.forEach((b) => show(b, cu != null && cu > 0));
  if (cu != null) {
    const X = o.cubesX ?? 0;
    P.cube1.position.set(X - 2.2, 0.5, 0);
    P.cubes8.forEach((b, i) => {
      const gx = i & 1, gy = (i >> 1) & 1, gz = (i >> 2) & 1;
      const k = clamp(cu * 8 - i * 0.85) / 1; const e = easeOut(clamp(k));
      const tgt = new THREE.Vector3(X + 1.0 + gx, 0.5 + gy, -0.5 + gz);
      const src = new THREE.Vector3(X - 2.2, 0.5 + 3.5, 0);
      b.position.lerpVectors(src, tgt, e); b.position.y += Math.sin(e * Math.PI) * 1.2;
      b.rotation.set((1 - e) * 2, (1 - e) * 3, 0); b.visible = k > 0;
    });
  }
  const cl = o.cols;
  show(P.col1, cl != null); P.cols4.forEach((b) => show(b, cl != null && cl > 0));
  if (cl != null) {
    const X = o.colsX ?? 0, hgt = o.colH ?? 1;
    P.col1.position.set(X - 1.6, hgt, 0); P.col1.scale.y = hgt;
    P.cols4.forEach((b, i) => { const gx = i & 1, gz = (i >> 1) & 1; const e = easeOut(clamp(cl * 4 - i * 0.8)); b.visible = e > 0; b.position.set(X + 1.0 + gx * 0.5 + (1 - e) * 1.5, hgt * 2 * 0.5 + (1 - e) * 2, -0.25 + gz * 0.5); b.scale.y = hgt * 2 * 0.5 / 1; b.position.y = hgt; b.scale.y = hgt; });
  }
  const br = o.bars;
  P.wBlocks.forEach((b, i) => { b.visible = !!br && i < br.w; if (b.visible) { const e = easeOut(clamp(br.w - i)); b.position.set((o.barsX ?? 0) - 1.2, 0.2 + i * 0.38 + (1 - e) * 2, 0); b.scale.setScalar(Math.max(0.01, e)); } });
  P.sBlocks.forEach((b, i) => { b.visible = !!br && i < br.s; if (b.visible) { const e = easeOut(clamp(br.s - i)); b.position.set((o.barsX ?? 0) + 1.2, 0.2 + i * 0.38 + (1 - e) * 2, 0); b.scale.setScalar(Math.max(0.01, e)); } });
  const f = o.femur;
  P.femur.visible = !!f;
  if (f) {
    P.femur.position.set(f.x ?? 0, 0.6, 0); P.femur.rotation.set(0, f.rot ?? 0, f.tilt ?? 0.12);
    // planes are in world space: keep at femur mid height
    const mid = 0.6 + 1.2;
    P.clips[0].constant = mid + 0.04; P.clips[1].constant = -(mid - 0.04);
    const c = f.crack || 0;
    P.fB.rotation.z = -0.5 * easeOut(c); P.fB.position.x = 0.12 * easeOut(c); P.fB.position.y = 1.2 + 0.1 * easeOut(c);
    P.fA.rotation.z = 0.25 * easeOut(c);
    const up = f.upgrade || 0;
    P.fMats.forEach((m) => { m.color.setHex(up > 0 ? 0xb8d8ff : 0xf1e6cf); m.metalness = 0.9 * up; m.roughness = 0.5 - 0.3 * up; m.emissive.setRGB(0.05 * up, 0.25 * up, 0.5 * up); });
  }
  P.key.target.position.set(o.keyX ?? 0, 0.8, 0);
}
