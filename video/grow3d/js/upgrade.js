// Applies the rendering upgrade to every set: environment maps (PBR), water, foliage, clouds,
// particles, volumetric light, emissive accents, sharper shadows.
import * as THREE from "three";
import * as FX from "./fx.js";
import { rng } from "./lib.js";
import { TOWN, EVEREST } from "./high.js";
import { DOOR } from "./home.js";

export function upgradeAll(R, S) {
  const { city, W, home, high, studio, space, iss } = S;
  const room = FX.roomEnv(R);

  // ---------------------------------------------------------------- CITY
  city.environment = FX.skyEnv(R, W.sunDir, { ground: 0x8a857c }); city.environmentIntensity = 0.75;
  W.hemi.intensity = 0.95;
  city.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { o.shadow.mapSize.set(4096, 4096); o.shadow.map?.dispose(); o.shadow.map = null; } });
  // water: fountain basin + pool
  W.fwater.material = FX.waterMaterial({ scale: 2.2, amp: 0.35, deep: 0x1d6f8f, shallow: 0x58c4dc, spec: 5, shin: 300, sun: W.sunDir, speed: 1.4 });
  W.pool.material = FX.waterMaterial({ scale: 1.4, amp: 0.25, deep: 0x1d8fc4, shallow: 0x7fe0f0, spec: 5, shin: 400, sun: W.sunDir, speed: 0.7 });
  // fountain spray (looping GPU particles)
  const fpos = new THREE.Vector3(); W.fountain.getWorldPosition(fpos);
  const spray = new FX.Particles(900, { loop: [fpos.x - 0.25, fpos.y + 1.65, fpos.z - 0.25, fpos.x + 0.25, fpos.y + 1.7, fpos.z + 0.25], life: 1.25, speed: 2.4, up: 1.4, gravity: -4.2, size: 0.05, grow: 0.6, color: 0xe8f6ff, opacity: 0.7, seed: 21 });
  city.add(spray.points);
  // instanced grass on the park lawns
  city.add(FX.instancedGrass([[31.2, 45.8, -1.0, 3.0, 0.01], [31.2, 45.8, -14.0, -1.15, 0.0]], 55, { wind: 0.5 }));
  // dust bursts from giant footsteps
  const dust = new FX.Particles(1800, { life: 3.8, speed: 0.75, up: 0.3, gravity: 0.08, size: 0.07, grow: 2.0, color: 0xcdbfa6, opacity: 0.32, per: 150, ring: 0.18, seed: 33 });
  city.add(dust.points);

  // ---------------------------------------------------------------- HIGH (1 km .. 25 km)
  high.scene.environment = FX.skyEnv(R, high.sunDir, { ground: 0x6d8f4a, turbidity: 1.6, rayleigh: 2.6 }); high.scene.environmentIntensity = 0.6;
  high.scene.traverse((o) => { if (o.isHemisphereLight) o.intensity = 1.0; });
  high.sun.shadow.mapSize.set(4096, 4096);
  // noise-displaced puffy cloud belt replaces the flat sprites of the belt
  const RC = rng(21); const clusters = [];
  for (let i = 0; i < 150; i++) { const a = RC() * Math.PI * 2, d = 500 + 24000 * Math.sqrt(RC()); clusters.push([Math.cos(a) * d, 560 + RC() * 360, Math.sin(a) * d, 170 + RC() * 230]); }
  high.clouds.slice(0, 520).forEach((c) => (c.visible = false));
  high.puffs = FX.puffClouds(clusters, { seed: 5, detail: 3, shadow: true, amp: 0.4, freq: 1.4 }); high.scene.add(high.puffs);
  // lake + river (water shader)
  const lakeC = { x: 7800, z: 7600 };
  const ls = new THREE.Shape(); const RL = rng(3);
  for (let i = 0; i <= 64; i++) { const a = (i / 64) * Math.PI * 2; const r = 2300 * (1 + 0.22 * Math.sin(a * 3 + 1) + 0.12 * Math.sin(a * 7 + 2) + 0.05 * RL()); const x = Math.cos(a) * r * 1.3, y = Math.sin(a) * r; i ? ls.lineTo(x, y) : ls.moveTo(x, y); }
  const waterHigh = FX.waterMaterial({ scale: 0.012, amp: 0.5, deep: 0x2b5670, shallow: 0x5d8fa3, spec: 9, shin: 600, sun: high.sunDir, speed: 0.25, skyH: 0xd5e6f3, skyZ: 0x6c9bd0 });
  const lake = new THREE.Mesh(new THREE.ShapeGeometry(ls, 6), waterHigh); lake.rotation.x = -Math.PI / 2; lake.position.set(lakeC.x, 2, lakeC.z); lake.receiveShadow = true; high.scene.add(lake);
  const shore = new THREE.Mesh(new THREE.ShapeGeometry(ls, 6), new THREE.MeshStandardMaterial({ color: 0xc9b98f, roughness: 1 })); shore.rotation.x = -Math.PI / 2; shore.scale.setScalar(1.05); shore.position.set(lakeC.x, 1.2, lakeC.z); high.scene.add(shore);
  {
    const pts = []; let x = lakeC.x + 2800, z = lakeC.z - 1200, dir = -0.5; const RR = rng(8);
    for (let i = 0; i < 90; i++) { pts.push(new THREE.Vector2(x, z)); dir += (RR() - 0.5) * 0.5; dir = Math.max(-1.2, Math.min(0.3, dir)); x += Math.cos(dir) * 700; z += Math.sin(dir) * 700; }
    const pos = [], idx = []; const w = 260;
    pts.forEach((p, i) => { const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)]; const t = new THREE.Vector2(q.x - o.x, q.y - o.y).normalize(); const n = new THREE.Vector2(-t.y, t.x); const ww = w * (0.8 + 0.4 * Math.sin(i * 0.7)); pos.push(p.x + n.x * ww, 1.8, p.y + n.y * ww, p.x - n.x * ww, 1.8, p.y - n.y * ww); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const river = new THREE.Mesh(g, waterHigh); river.material.side = THREE.DoubleSide; high.scene.add(river);
  }
  // instanced forests (procedural placement by fbm mask)
  {
    const RT = rng(14); const pts = []; const cols = [0x3f6b34, 0x4b7a3a, 0x355e2e, 0x5a8540, 0x2f5530];
    const cities = [[0, 0, 3900], [TOWN.x, TOWN.z, 2100], [-21000, 9000, 1800], [19000, -6000, 1700], [lakeC.x, lakeC.z, 3400]];
    for (let i = 0; i < 160000 && pts.length < 26000; i++) {
      const x = (RT() - 0.5) * 52000, z = (RT() - 0.5) * 52000;
      if (FX.fbmCPU(x / 5200 + 11, z / 5200 - 4, 4) < 0.1) continue;
      if (cities.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)) continue;
      pts.push([x, z, 24 + RT() * 22, cols[Math.floor(RT() * cols.length)]]);
    }
    high.forest = FX.instancedTrees(pts, { seed: 3, wind: 0.0, shadow: true }); high.scene.add(high.forest);
  }
  // plane: emissive navigation lights + strobe
  const navM = (c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(8), toneMapped: true });
  high.nav = [];
  for (const [x, y, z, c, strobe] of [[-1.5, 0.15, -9.3, 0xff2020, 0], [-1.5, 0.15, 9.3, 0x20ff40, 0], [-7.6, 3.6, 0, 0xffffff, 1], [-0.5, -1.2, 0, 0xff3030, 2]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), navM(c)); m.position.set(x, y, z); high.plane.root.children[0].add(m); high.nav.push({ m, strobe });
  }

  // ---------------------------------------------------------------- HOME
  home.scene.environment = room; home.scene.environmentIntensity = 0.22;
  home.scene.traverse((o) => { if (o.isMesh && o.material?.map && o.geometry?.parameters?.width === 3.2 && o.rotation.x < 0) { o.material.roughness = 0.32; o.material.normalMap = FX.grainRep(3, 6); o.material.normalScale = new THREE.Vector2(0.25, 0.25); } });
  // volumetric sun shaft through the open door + dust motes inside it
  {
    const shaft = FX.lightCone(4.2, 0.62, 1.15, 0xfff0d0, 0.16, { noise: 0.8 });
    shaft.geometry = new THREE.CylinderGeometry(0.62, 1.15, 4.2, 4, 12, true); shaft.geometry.rotateY(Math.PI / 4);
    shaft.scale.set(1, 1, 1.6);
    const from = new THREE.Vector3(0, 1.25, DOOR.z + 0.4), to = new THREE.Vector3(0.15, 0.1, DOOR.z - 3.4);
    shaft.position.copy(from).lerp(to, 0.5);
    shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), to.clone().sub(from).normalize());
    home.scene.add(shaft); home.shaft = shaft;
    const motes = new FX.Particles(500, { loop: [-0.6, 0.1, DOOR.z - 3.2, 0.6, 2.0, DOOR.z], life: 9, speed: 0.02, up: 0.2, gravity: 0.0, drift: [0.01, 0.012, -0.015], size: 0.006, grow: 0, color: 0xfff1d0, opacity: 0.9, additive: true, twinkle: 0.5, seed: 4 });
    home.scene.add(motes.points);
  }

  // ---------------------------------------------------------------- STUDIO
  studio.scene.environment = room; studio.scene.environmentIntensity = 0.35;
  {
    const k = studio.key; const tgt = k.target.position.clone();
    const len = k.position.distanceTo(tgt) * 1.05;
    const cone = FX.lightCone(len, 0.12, Math.tan(k.angle) * len * 0.9, 0xfff0dc, 0.16, { noise: 0.7 });
    cone.position.copy(k.position).lerp(tgt, 0.5); cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), tgt.clone().sub(k.position).normalize());
    studio.scene.add(cone); studio.cone = cone; studio.coneTgt = tgt;
    // emissive neon floor rings
    const neon = (r, c, k2) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.025, 8, 200), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k2) })); m.rotation.x = Math.PI / 2; m.position.y = 0.01; studio.scene.add(m); return m; };
    studio.neon = [neon(7.5, 0x39c6ff, 3.2), neon(7.62, 0x39c6ff, 1.2), neon(12, 0xffae34, 2.2)];
    const motes = new FX.Particles(700, { loop: [-5, 0.2, -5, 6, 7, 6], life: 12, speed: 0.03, up: 0.3, gravity: 0.0, drift: [0.02, 0.01, 0.0], size: 0.012, grow: 0, color: 0xdfe8ff, opacity: 0.7, additive: true, twinkle: 0.6, seed: 9 });
    studio.scene.add(motes.points);
  }

  // ---------------------------------------------------------------- SPACE / ISS
  space.scene.environment = room; space.scene.environmentIntensity = 0.25;
  iss.scene.environment = room; iss.scene.environmentIntensity = 0.6;

  return {
    frame(set, t, st, obj, cam) {
      if (set === "home" && home.shaft) home.shaft.visible = cam.position.z < DOOR.z - 0.1;
      if (set === "city") dust.set(st.dust || []);
      if (set === "high") high.nav.forEach(({ m, strobe }) => { if (strobe === 1) m.visible = (t % 1.2) < 0.08; else if (strobe === 2) m.visible = (t % 1.0) < 0.5; });
      if (set === "studio" && studio.cone) studio.cone.visible = studio.key.intensity > 1;
    },
  };
}
