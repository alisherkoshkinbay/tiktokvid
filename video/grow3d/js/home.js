// Hallway interior: kitchen corner at the back, front door at z = +3 (opening 1.0 x 2.1 m).
import * as THREE from "three";
import * as C from "./chars.js";
import { mat, box, cyl, sphere, canvasTex } from "./chars.js";
import { rng } from "./lib.js";
export const DOOR = { z: 3.0, h: 2.1, w: 1.0, x: 0 };

export function buildHome() {
  const sc = new THREE.Scene(); const P = { scene: sc };
  sc.background = new THREE.Color(0x1a1410);
  const wall = canvasTex(512, 512, (c) => { c.fillStyle = "#e8d6b4"; c.fillRect(0, 0, 512, 512); c.fillStyle = "#dcc59c"; for (let i = 0; i < 16; i++) c.fillRect(i * 32 + 10, 0, 10, 512); for (let y = 16; y < 512; y += 64) for (let x = 0; x < 512; x += 32) { c.fillStyle = "#c9ae7e"; c.beginPath(); c.arc(x + 15, y + (x / 32 % 2) * 32, 3, 0, 7); c.fill(); } });
  wall.wrapS = wall.wrapT = THREE.RepeatWrapping; wall.repeat.set(3, 1.6);
  const floorT = canvasTex(512, 512, (c) => { const R = rng(4); for (let i = 0; i < 8; i++) { c.fillStyle = ["#9c6b43", "#a8754a", "#8f603b", "#b07c4f"][i % 4]; c.fillRect(0, i * 64, 512, 64); c.fillStyle = "rgba(0,0,0,0.25)"; c.fillRect(0, i * 64, 512, 2); c.fillRect(((i * 197) % 512), i * 64, 2, 64); for (let k = 0; k < 40; k++) { c.fillStyle = `rgba(60,30,10,${R() * 0.12})`; c.fillRect(R() * 512, i * 64 + R() * 64, 30 + R() * 80, 1.5); } } });
  floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(1.5, 3);
  const wm = new THREE.MeshStandardMaterial({ map: wall, roughness: 0.9 });
  const W2 = 3.2, L = 7.0, HH = 2.75;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W2, L), new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.6 })); floor.rotation.x = -Math.PI / 2; floor.position.z = -0.5; floor.receiveShadow = true; sc.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W2, L), mat(0xf6efe2, 0.95)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, HH, -0.5); sc.add(ceil);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(L, HH), wm); w.rotation.y = -s * Math.PI / 2; w.position.set(s * W2 / 2, HH / 2, -0.5); w.receiveShadow = true; sc.add(w); }
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W2, HH), wm); back.position.set(0, HH / 2, -4); sc.add(back);
  // front wall with door opening
  const sh = new THREE.Shape(); sh.moveTo(-W2 / 2, 0); sh.lineTo(W2 / 2, 0); sh.lineTo(W2 / 2, HH); sh.lineTo(-W2 / 2, HH); sh.lineTo(-W2 / 2, 0);
  const hole = new THREE.Path(); hole.moveTo(-0.5, 0); hole.lineTo(-0.5, DOOR.h); hole.lineTo(0.5, DOOR.h); hole.lineTo(0.5, 0); hole.lineTo(-0.5, 0); sh.holes.push(hole);
  const fg = new THREE.ShapeGeometry(sh); const uv = fg.attributes.uv, ps = fg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / 1.07, ps.getY(i) / 1.7);
  const front = new THREE.Mesh(fg, wm); front.rotation.y = Math.PI; front.position.z = DOOR.z; sc.add(front);
  const fr = mat(0xf4efe6, 0.5);
  sc.add(box(1.2, 0.12, 0.2, fr, 0, DOOR.h + 0.06, DOOR.z - 0.02)); for (const s of [-1, 1]) sc.add(box(0.1, DOOR.h, 0.2, fr, s * 0.55, DOOR.h / 2, DOOR.z - 0.02));
  // height marks on the frame
  const marks = canvasTex(64, 512, (c) => { c.fillStyle = "#f4efe6"; c.fillRect(0, 0, 64, 512); c.strokeStyle = "#555"; c.fillStyle = "#555"; c.font = "bold 14px Inter"; for (const [y, l] of [[440, "4"], [380, "7"], [300, "12"], [200, "15"], [150, "18"]]) { c.fillRect(6, y, 40, 3); c.fillText(l, 10, y - 4); } });
  const mk = new THREE.Mesh(new THREE.PlaneGeometry(0.1, DOOR.h), new THREE.MeshStandardMaterial({ map: marks })); mk.rotation.y = Math.PI / 2 * 0 + Math.PI; mk.position.set(-0.55, DOOR.h / 2, DOOR.z - 0.125); sc.add(mk);
  // open door leaf
  const leaf = new THREE.Group(); leaf.position.set(0.5, 0, DOOR.z + 0.02); sc.add(leaf);
  leaf.add(box(0.96, DOOR.h - 0.02, 0.05, mat(0x2a9d8f, 0.5), -0.48, DOOR.h / 2, 0)); leaf.add(sphere(0.04, mat(0xffd166, 0.3, 0.8), -0.85, 1.0, -0.05)); leaf.rotation.y = 2.0;
  // outside: bright morning
  const outT = canvasTex(512, 512, (c) => { const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, "#bfe1ff"); g.addColorStop(0.55, "#fff3d6"); g.addColorStop(0.62, "#9cc97a"); g.addColorStop(1, "#6fa652"); c.fillStyle = g; c.fillRect(0, 0, 512, 512); c.fillStyle = "#3e8f5b"; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(30 + i * 60, 300, 40, 0, 7); c.fill(); } });
  const out = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), new THREE.MeshBasicMaterial({ map: outT })); out.position.set(0, 2.5, DOOR.z + 5); out.rotation.y = Math.PI; sc.add(out);
  // props: kitchen counter + coffee machine at back, coat rack, picture frames, plant, rug
  sc.add(box(1.6, 0.9, 0.6, mat(0xf1f1f1, 0.4), -0.7, 0.45, -3.65)); sc.add(box(1.7, 0.05, 0.65, mat(0x5a4a3a, 0.4), -0.7, 0.92, -3.65));
  sc.add(box(0.3, 0.42, 0.3, mat(0x2b2d42, 0.3, 0.4), -0.3, 1.16, -3.7)); sc.add(sphere(0.03, mat(0xff4d4d, 0.2, 0, { emissive: 0xff2020, emissiveIntensity: 1 }), -0.2, 1.3, -3.54));
  for (const [x, y, c] of [[-1.58, 1.6, 0x3a5a40], [-1.58, 1.4, 0xe76f51]]) { const f = box(0.04, 0.5, 0.7, mat(0x5a3f2c, 0.6), x, y, -1.5 + (y - 1.5) * 4); sc.add(f); sc.add(box(0.05, 0.4, 0.6, mat(c, 0.7), x + 0.01, y, -1.5 + (y - 1.5) * 4)); }
  const rack = new THREE.Group(); rack.add(cyl(0.03, 1.8, mat(0x5a3f2c), 0, 0.9, 0)); rack.add(cyl(0.2, 0.03, mat(0x5a3f2c), 0, 0.02, 0)); rack.add(sphere(0.2, mat(0xd62839, 0.9), 0.08, 1.5, 0, 0.7, 1.4, 0.6)); rack.position.set(1.3, 0, 2.2); sc.add(rack);
  const plant = new THREE.Group(); plant.add(cyl(0.16, 0.35, mat(0xc1666b, 0.7), 0, 0.17, 0)); plant.add(sphere(0.32, mat(0x52b788, 0.9), 0, 0.6, 0)); plant.position.set(1.2, 0, -3.5); sc.add(plant);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 3.2), mat(0x8d3b4a, 0.95)); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.005, 0.2); rug.receiveShadow = true; sc.add(rug);
  sc.add(new THREE.HemisphereLight(0xfff1dc, 0x6b4a32, 1.0));
  const pl = new THREE.PointLight(0xffd8a8, 9, 9, 1.4); pl.position.set(0, 2.5, -1.5); pl.castShadow = true; sc.add(pl);
  const pl2 = new THREE.PointLight(0xffffff, 6, 7, 1.4); pl2.position.set(0, 2.2, 4.0); sc.add(pl2);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 12), mat(0xfff1d0, 0.4, 0, { emissive: 0xffe8b0, emissiveIntensity: 1.2 })); lamp.position.set(0, 2.6, -1.5); sc.add(lamp);
  P.dan = C.human(C.PAL.dan); sc.add(P.dan.root);
  P.mug = C.mug(); sc.add(P.mug);
  // bonk stars
  const st = canvasTex(64, 64, (c) => { c.fillStyle = "#ffd166"; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 12 : 30; c.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } c.fill(); });
  P.stars = []; for (let i = 0; i < 5; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, transparent: true, depthWrite: false })); s.scale.setScalar(0.09); sc.add(s); P.stars.push(s); }
  return P;
}
