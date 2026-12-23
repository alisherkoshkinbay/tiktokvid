// Big-scale world: patchwork countryside, home city, next town, clouds, mountains, plane.
import * as THREE from "three";
import { Sky } from "three/addons/objects/Sky.js";
import * as C from "./chars.js";
import { mat, box, cyl, sphere, canvasTex } from "./chars.js";
import { clamp, lerp, rng, noise } from "./lib.js";
import { ridged, fbmCPU } from "./fx.js";

export const TOWN = { x: 2500, z: 16500 };
export const EVEREST = { x: -18000, z: -8000 };

function fieldTex() {
  return canvasTex(2048, 2048, (c) => {
    const R = rng(11);
    c.fillStyle = "#6d8f4a"; c.fillRect(0, 0, 2048, 2048);
    const cols = ["#7aa055", "#8db15e", "#a9b866", "#c9b977", "#5f8a45", "#9cab5c", "#b6a36a", "#6f9b50", "#d0c58a", "#869e52"];
    for (let i = 0; i < 1400; i++) {
      c.save(); c.translate(R() * 2048, R() * 2048); c.rotate((R() - 0.5) * 0.5 + (R() < 0.5 ? 0 : Math.PI / 2));
      c.fillStyle = cols[Math.floor(R() * cols.length)]; const w = 40 + R() * 160, h = 30 + R() * 120; c.fillRect(-w / 2, -h / 2, w, h);
      if (R() < 0.3) { c.strokeStyle = "rgba(60,80,40,0.35)"; c.lineWidth = 1; for (let k = -w / 2; k < w / 2; k += 6) { c.beginPath(); c.moveTo(k, -h / 2); c.lineTo(k, h / 2); c.stroke(); } }
      c.restore();
    }
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${40 + R() * 20},${70 + R() * 30},${35},0.85)`; const x = R() * 2048, y = R() * 2048; for (let k = 0; k < 14; k++) { c.beginPath(); c.arc(x + (R() - 0.5) * 50, y + (R() - 0.5) * 50, 4 + R() * 9, 0, 7); c.fill(); } }
    c.strokeStyle = "rgba(200,195,180,0.7)"; c.lineWidth = 2.2;
    for (let i = 0; i < 18; i++) { c.beginPath(); let x = R() * 2048, y = R() * 2048; c.moveTo(x, y); for (let k = 0; k < 12; k++) { x += (R() - 0.5) * 300; y += (R() - 0.3) * 260; c.lineTo(x, y); } c.stroke(); }
    c.strokeStyle = "rgba(70,120,170,0.9)"; c.lineWidth = 5;
    c.beginPath(); let x = 0, y = 600; c.moveTo(x, y); while (x < 2048) { x += 40; y += (R() - 0.5) * 60; c.lineTo(x, y); } c.stroke();
    // a few villages
    for (let i = 0; i < 25; i++) { const vx = R() * 2048, vy = R() * 2048; for (let k = 0; k < 40; k++) { c.fillStyle = ["#b9a99a", "#a0928a", "#c48a6a", "#8f8f8f"][k % 4]; c.fillRect(vx + (R() - 0.5) * 60, vy + (R() - 0.5) * 60, 4, 4); } }
  });
}

export function buildHigh() {
  const sc = new THREE.Scene();
  const P = { scene: sc };
  const sky = new Sky(); sky.scale.setScalar(2e6); sc.add(sky); P.sky = sky;
  const u = sky.material.uniforms;
  u.turbidity.value = 1.6; u.rayleigh.value = 2.6; u.mieCoefficient.value = 0.003; u.mieDirectionalG.value = 0.85;
  P.sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(52), THREE.MathUtils.degToRad(35));
  u.sunPosition.value.copy(P.sunDir);
  sc.add(new THREE.HemisphereLight(0xdde8ff, 0x7a8a5a, 1.5));
  const sun = new THREE.DirectionalLight(0xfff0dc, 3.0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
  sc.add(sun); sc.add(sun.target); P.sun = sun;
  sc.fog = new THREE.Fog(0xbfd3e6, 20000, 300000); P.fog = sc.fog;
  // ground
  const ft = fieldTex(); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(80, 80); ft.anisotropy = 16;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1.2e6, 1.2e6), new THREE.MeshStandardMaterial({ map: ft, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; sc.add(ground); P.ground = ground;
  // cities
  const cityBase = (x, z, r) => {
    const t = canvasTex(512, 512, (c) => { const g = c.createRadialGradient(256, 256, 30, 256, 256, 256); g.addColorStop(0, "rgba(150,148,145,1)"); g.addColorStop(0.75, "rgba(150,148,140,0.9)"); g.addColorStop(1, "rgba(150,148,140,0)"); c.fillStyle = g; c.fillRect(0, 0, 512, 512); c.strokeStyle = "rgba(90,90,95,0.8)"; c.lineWidth = 2; for (let i = 0; i < 512; i += 24) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 512); c.moveTo(0, i); c.lineTo(512, i); c.stroke(); } });
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 64), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 1, z); m.receiveShadow = true; sc.add(m);
  };
  const blocks = (x0, z0, r, n, hmax, seed) => {
    const R = rng(seed);
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.8 }), n);
    const M = new THREE.Matrix4(), col = new THREE.Color();
    const pal = [0xc9705a, 0x7d8fa6, 0x5e9c8f, 0xe0b15a, 0xd8d2c4, 0xa85b4a, 0x8e9aaf, 0xc2a98b, 0xe9ecef];
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2, d = r * Math.sqrt(R());
      const gx = Math.round((x0 + Math.cos(a) * d) / 70) * 70, gz = Math.round((z0 + Math.sin(a) * d) / 70) * 70;
      const k = 1 - d / r;
      const h = 8 + R() * R() * hmax * (0.25 + k);
      const w = 18 + R() * 34, dd = 18 + R() * 34;
      M.compose(new THREE.Vector3(gx + (R() - 0.5) * 20, 0, gz + (R() - 0.5) * 20), new THREE.Quaternion(), new THREE.Vector3(w, h, dd));
      im.setMatrixAt(i, M); im.setColorAt(i, col.setHex(pal[Math.floor(R() * pal.length)]));
    }
    im.castShadow = im.receiveShadow = true; sc.add(im); return im;
  };
  cityBase(0, 0, 3600); P.city = blocks(0, 0, 3300, 5200, 160, 5);
  cityBase(TOWN.x, TOWN.z, 1800); P.town = blocks(TOWN.x, TOWN.z, 1600, 1500, 60, 9);
  cityBase(-21000, 9000, 1500); blocks(-21000, 9000, 1300, 800, 50, 13);
  cityBase(19000, -6000, 1400); blocks(19000, -6000, 1200, 700, 50, 17);
  // mountains
  const mg = new THREE.PlaneGeometry(70000, 70000, 300, 300); mg.rotateX(-Math.PI / 2);
  const pos = mg.attributes.position; const cols = [];
  const peaks = [[12000, 0, 8848, 9000], [3000, 6000, 7600, 8000], [1000, -4000, 7900, 9000], [7000, -12000, 7200, 8000], [-5000, 3000, 6500, 8000], [9000, 9000, 6800, 7000], [-8000, -8000, 6600, 9000]];
  const hs = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    let base = 0;
    for (const [px, pz, ph, pr] of peaks) { const d = Math.hypot(x - px, z - pz) / pr; base = Math.max(base, ph * Math.exp(-d * d * 1.25)); }
    const r = ridged(x * 0.00012 + 3.1, z * 0.00012 + 7.7, 6);           // noise displacement: ridged multifractal
    const warp = fbmCPU(x * 0.00005, z * 0.00005, 3);
    let y = base * (0.5 + 0.62 * r) + 1400 * r * r * clamp(base / 1500) + 260 * warp;
    const edge = Math.min(1, (35000 - Math.max(Math.abs(x), Math.abs(z))) / 9000); y *= clamp(edge) ** 1.5;
    hs[i] = y; pos.setY(i, y - 30);
  }
  mg.computeVertexNormals();
  const nrm = mg.attributes.normal, cc = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = hs[i], slope = 1 - nrm.getY(i), x = pos.getX(i), z = pos.getZ(i);
    const snowLine = 4700 + 500 * fbmCPU(x * 0.0004, z * 0.0004, 3);
    if (y > snowLine && slope < 0.45) cc.setHex(0xf2f5fa);
    else if (slope > 0.35 || y > 3200) cc.setHex(0x7a7268).offsetHSL(0, 0, (fbmCPU(x * 0.002, z * 0.002, 2)) * 0.08);
    else if (y > 1200) cc.setHex(0x4f6b3a);
    else cc.setHex(0x6d8f4a);
    cols.push(cc.r, cc.g, cc.b);
  }
  mg.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  const mt = new THREE.Mesh(mg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
  mt.position.set(EVEREST.x - 12000, 0, EVEREST.z); mt.receiveShadow = true; mt.castShadow = true; sc.add(mt); P.mountains = mt;
  // clouds
  const cTex = canvasTex(256, 256, (c) => { const rr = rng(2); for (let k = 0; k < 14; k++) { const x = 70 + rr() * 116, y = 80 + rr() * 96, r = 30 + rr() * 50; const g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, "rgba(255,255,255,0.9)"); g.addColorStop(0.6, "rgba(250,250,252,0.5)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 256, 256); } });
  P.cloudMat = new THREE.SpriteMaterial({ map: cTex, depthWrite: false, fog: true, transparent: true });
  P.clouds = [];
  const RC = rng(21);
  for (let i = 0; i < 520; i++) {
    const a = RC() * Math.PI * 2, d = 300 + 26000 * Math.sqrt(RC());
    const s = new THREE.Sprite(P.cloudMat); s.position.set(Math.cos(a) * d, 520 + RC() * 420, Math.sin(a) * d); s.scale.setScalar(260 + RC() * 520); sc.add(s); P.clouds.push(s);
  }
  for (let i = 0; i < 380; i++) {
    const a = RC() * Math.PI * 2, d = 20000 + 160000 * Math.sqrt(RC());
    const s = new THREE.Sprite(P.cloudMat); s.position.set(Math.cos(a) * d, 900 + RC() * 1500, Math.sin(a) * d); s.scale.setScalar(2500 + RC() * 4000); sc.add(s); P.clouds.push(s);
  }
  // you
  P.dan = C.human(C.PAL.dan); sc.add(P.dan.root);
  P.dan.root.traverse((o) => { if (o.isMesh) o.material = o.material; });
  // plane + contrails
  P.plane = C.plane(); P.plane.root.scale.setScalar(2.4); sc.add(P.plane.root);
  const trTex = canvasTex(256, 16, (c) => { const g = c.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, "rgba(255,255,255,0.9)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 256, 16); });
  P.trails = [];
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: trTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true }));
    sc.add(m); P.trails.push({ m, s });
  }
  // snow around the head
  const N = 700, sp = new Float32Array(N * 3); P.snowSeed = []; const RS = rng(6);
  for (let i = 0; i < N; i++) P.snowSeed.push([RS() - 0.5, RS(), RS() - 0.5, RS()]);
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const flake = canvasTex(32, 32, (c) => { const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 32, 32); });
  P.snow = new THREE.Points(sg, new THREE.PointsMaterial({ map: flake, size: 6, sizeAttenuation: false, transparent: true, depthWrite: false })); P.snow.frustumCulled = false; sc.add(P.snow);
  // radar ring around head (ATC)
  P.ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 8, 160), new THREE.MeshBasicMaterial({ color: 0xff4d4d, transparent: true, opacity: 0 })); P.ring.rotation.x = Math.PI / 2; sc.add(P.ring);
  return P;
}

// o: { dan:{x,y,z,h,rx,ry,pose,expr,look,blink,headRx}, plane:{x,y,z,ry,roll,trail}, snow:{alpha}, fog:[near,far], focus:[x,y,z,size] }
export function updateHigh(P, t, o) {
  const d = o.dan;
  if (d) {
    const s = d.h / 1.95;
    P.dan.root.visible = true; P.dan.root.scale.setScalar(s);
    P.dan.root.position.set(d.x || 0, d.y || 0, d.z || 0);
    P.dan.root.rotation.set(d.rx || 0, d.ry || 0, d.rz || 0, "YXZ");
    C.setPose(P.dan, d.pose || "stand");
    C.setFace(P.dan.face, d.expr || "content", d.look || [0, 0], d.blink || 0);
    P.dan.head.rotation.set(d.headRx || 0, d.headRy || 0, 0);
  } else P.dan.root.visible = false;
  const p = o.plane;
  P.plane.root.visible = !!p; P.trails.forEach((tr) => (tr.m.visible = !!(p && p.trail)));
  if (p) {
    P.plane.root.position.set(p.x, p.y, p.z); P.plane.root.rotation.set(p.roll || 0, p.ry || 0, p.pitch || 0, "YZX");
    if (p.trail) {
      P.plane.root.updateMatrixWorld(true);
      P.trails.forEach((tr) => {
        const eng = new THREE.Vector3(-1.5, -0.95, tr.s * 3.4).applyMatrix4(P.plane.root.matrixWorld);
        const back = new THREE.Vector3(-1, 0, 0).applyQuaternion(P.plane.root.quaternion);
        const L = p.trail;
        tr.m.position.copy(eng).addScaledVector(back, L / 2);
        tr.m.scale.set(L, 3.5, 1);
        tr.m.quaternion.copy(P.plane.root.quaternion); tr.m.rotateY(Math.PI); tr.m.rotateX(Math.PI / 2);
      });
    }
  }
  // snow
  const sn = o.snow;
  P.snow.visible = !!sn;
  if (sn) {
    const a = P.snow.geometry.attributes.position;
    P.snowSeed.forEach(([x, y, z, v], i) => { const yy = (y - t * (0.05 + 0.05 * v)) % 1; a.setXYZ(i, sn.x + x * sn.r * 2 + Math.sin(t + i) * sn.r * 0.05, sn.y + ((yy + 1) % 1 - 0.5) * sn.r * 2, sn.z + z * sn.r * 2); });
    a.needsUpdate = true; P.snow.material.opacity = sn.alpha ?? 1;
  }
  const rg = o.ring;
  P.ring.material.opacity = rg ? rg.alpha : 0;
  if (rg) { P.ring.position.set(rg.x, rg.y, rg.z); P.ring.scale.setScalar(rg.r); }
  P.clouds.forEach((c, i) => { c.material.rotation = 0; });
  if (o.fog) { P.fog.near = o.fog[0]; P.fog.far = o.fog[1]; }
  const f = o.focus || [0, 0, 0, 2000];
  const sz = f[3];
  P.sun.position.set(f[0] + P.sunDir.x * sz * 4, f[1] + P.sunDir.y * sz * 4, f[2] + P.sunDir.z * sz * 4);
  P.sun.target.position.set(f[0], f[1], f[2]);
  const c = P.sun.shadow.camera; c.left = -sz; c.right = sz; c.top = sz; c.bottom = -sz; c.near = sz * 0.5; c.far = sz * 9; c.updateProjectionMatrix();
}
