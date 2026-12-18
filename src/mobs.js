// Blocky mob rigs (Creeper, Skeleton, Enderman) built from boxes with procedural pixel skins.
import * as THREE from 'three';
import { mulberry, tileCanvas, TILES } from './blocks.js';

function canvasTex(c) {
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function paintCanvas(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); const img = ctx.createImageData(w, h);
  let any = false;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const col = fn(x, y); const o = (y * w + x) * 4;
    if (col) { img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = col[3] ?? 255; any = true; }
  }
  ctx.putImageData(img, 0, 0);
  return any ? c : null;
}
const FN = ['px', 'nx', 'py', 'ny', 'pz', 'nz'];
// painter(face, x, y, fw, fh) -> [r,g,b] ; emissive(face,x,y,fw,fh) -> [r,g,b] | null
function part(w, h, d, painter, opts = {}) {
  const dims = { px: [d, h], nx: [d, h], py: [w, d], ny: [w, d], pz: [w, h], nz: [w, h] };
  const mats = FN.map((f) => {
    const [fw, fh] = dims[f];
    const c = paintCanvas(fw, fh, (x, y) => painter(f, x, y, fw, fh));
    const m = new THREE.MeshLambertMaterial({ map: canvasTex(c) });
    if (opts.emissive) {
      const e = paintCanvas(fw, fh, (x, y) => opts.emissive(f, x, y, fw, fh) || [0, 0, 0]);
      m.emissiveMap = canvasTex(e); m.emissive = new THREE.Color(1, 1, 1); m.emissiveIntensity = opts.emissiveIntensity ?? 3;
    }
    return m;
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}
const sh = (c, f) => [Math.min(255, c[0] * f), Math.min(255, c[1] * f), Math.min(255, c[2] * f)];

function pivot(parent, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
function collectMats(root) { const out = []; root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (!out.includes(m)) out.push(m); }); return out; }

// ---------------- CREEPER ----------------
export class Creeper {
  constructor() {
    const R = mulberry(51);
    const greens = [[13, 160, 12], [40, 190, 36], [90, 220, 84], [26, 128, 24], [150, 230, 140], [70, 110, 60]];
    const skin = () => { const r = R(); return greens[r < 0.3 ? 0 : r < 0.55 ? 1 : r < 0.72 ? 2 : r < 0.88 ? 3 : r < 0.95 ? 4 : 5]; };
    this.root = new THREE.Group();
    this.rig = pivot(this.root, 0, 0, 0); this.rig.scale.setScalar(1 / 16);
    const legPos = [[-2, 4], [2, 4], [-2, -4], [2, -4]];
    this.legs = legPos.map(([x, z]) => {
      const p = pivot(this.rig, x, 6, z);
      const m = part(4, 6, 4, (f, px, py) => (f === 'pz' && py >= 4 ? sh(skin(), 0.6) : skin()));
      m.position.y = -3; p.add(m); return p;
    });
    this.body = pivot(this.rig, 0, 6, 0);
    const bm = part(8, 12, 4, () => skin()); bm.position.y = 6; this.body.add(bm);
    this.head = pivot(this.body, 0, 12, 0);
    const face = (x, y) => {
      const eye = (y === 2 || y === 3) && (x === 1 || x === 2 || x === 5 || x === 6);
      const mouth = ((y >= 4 && y <= 6) && (x === 3 || x === 4)) || ((y === 5 || y === 6 || y === 7) && (x === 2 || x === 5));
      if (eye) return (y === 3 && (x === 2 || x === 5)) ? [10, 10, 10] : [30, 30, 30];
      if (mouth) return [y === 4 ? 26 : 12, 18, 12];
      return null;
    };
    const hm = part(8, 8, 8, (f, x, y) => (f === 'pz' ? face(x, y) || skin() : skin()));
    hm.position.y = 4; this.head.add(hm);
    this.mats = collectMats(this.root);
  }
  update(s) {
    this.root.visible = s.visible;
    if (!s.visible) return;
    this.root.position.set(s.x, s.y, s.z);
    this.root.rotation.y = s.yaw;
    const a = Math.sin(s.phase) * 0.55 * s.walkAmt;
    this.legs[0].rotation.x = a; this.legs[3].rotation.x = a; this.legs[1].rotation.x = -a; this.legs[2].rotation.x = -a;
    this.head.rotation.y = s.headYaw || 0; this.head.rotation.x = s.headPitch || 0;
    this.body.rotation.z = Math.sin(s.phase) * 0.02 * s.walkAmt;
    const sw = s.swell || 0;
    this.rig.scale.set((1 + sw * 0.28) / 16, (1 + sw * 0.12) / 16, (1 + sw * 0.28) / 16);
    for (const m of this.mats) { if (s.hurt > 0) { m.emissive.setRGB(1, 0.1, 0.1); m.emissiveIntensity = s.hurt * 0.5; } else { m.emissive.setRGB(1, 1, 1); m.emissiveIntensity = s.flash || 0; } }
  }
}

// ---------------- SKELETON ----------------
export class Skeleton {
  constructor() {
    const R = mulberry(77);
    const bone = () => { const r = R(); return sh([196, 196, 192], r < 0.2 ? 0.82 : r > 0.9 ? 1.08 : 0.94 + R() * 0.06); };
    const boneDark = () => sh([150, 150, 146], 0.9 + R() * 0.15);
    this.root = new THREE.Group();
    this.rig = pivot(this.root, 0, 0, 0); this.rig.scale.setScalar(1 / 16);
    this.legs = [-2, 2].map((x) => { const p = pivot(this.rig, x, 12, 0); const m = part(2, 12, 2, (f, a, y) => (y === 6 ? boneDark() : bone())); m.position.y = -6; p.add(m); return p; });
    this.torso = pivot(this.rig, 0, 12, 0);
    const addBox = (w, h, d, x, y, z, dark) => { const m = part(w, h, d, () => (dark ? boneDark() : bone())); m.position.set(x, y, z); this.torso.add(m); return m; };
    addBox(2, 12, 2, 0, 6, -0.5, true);  // spine
    addBox(8, 2, 3, 0, 11, 0);  // shoulders
    addBox(8, 1, 3, 0, 8.5, 0); addBox(7, 1, 3, 0, 6.5, 0); addBox(6, 1, 3, 0, 4.5, 0);
    addBox(6, 2, 3, 0, 1, 0, true); // pelvis
    this.arms = [-5, 5].map((x) => { const p = pivot(this.torso, x, 11, 0); const m = part(2, 12, 2, () => bone()); m.position.y = -5; p.add(m); return p; });
    this.head = pivot(this.torso, 0, 12, 0);
    const face = (x, y) => {
      if ((y === 3 || y === 4) && (x === 1 || x === 2 || x === 5 || x === 6)) return (y === 4 && (x === 2 || x === 5)) ? [18, 18, 18] : [44, 44, 44];
      if (y === 5 && (x === 3 || x === 4)) return [80, 80, 80];
      if (y === 6 && x >= 1 && x <= 6) return x % 2 ? [60, 60, 60] : [120, 120, 118];
      if (y === 7 && x >= 2 && x <= 5) return [90, 90, 88];
      return null;
    };
    const hm = part(8, 8, 8, (f, x, y) => (f === 'pz' ? face(x, y) || bone() : (f === 'ny' ? boneDark() : bone())));
    hm.position.y = 4; this.head.add(hm);
    // bow in right arm (x=-5)
    this.bow = new THREE.Group(); this.arms[0].add(this.bow); this.bow.position.set(0, -10.5, 0);
    const wood = new THREE.MeshLambertMaterial({ color: 0x7a5228 });
    const woodL = new THREE.MeshLambertMaterial({ color: 0x9a6a36 });
    for (let i = -7; i <= 7; i++) {
      const zz = i, bulge = 2.4 * (1 - (i / 7.5) ** 2);
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1.2, 1.2), Math.abs(i) < 2 ? woodL : wood);
      m.position.set(0, -bulge, zz); m.castShadow = true; this.bow.add(m);
    }
    const strMat = new THREE.MeshBasicMaterial({ color: 0xdddddd });
    this.str1 = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1, 0.25), strMat);
    this.str2 = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1, 0.25), strMat);
    this.bow.add(this.str1, this.str2);
    this.nocked = makeArrow(); this.nocked.scale.setScalar(16); this.bow.add(this.nocked);
    this.mats = collectMats(this.root).filter((m) => m !== strMat);
  }
  setString(pull) { // pull: 0..1
    const back = 0.3 + pull * 7; // toward +y (toward body)
    const ends = [[0, 0, -7.2], [0, 0, 7.2]];
    const mid = new THREE.Vector3(0, back, 0);
    [this.str1, this.str2].forEach((s, i) => {
      const e = new THREE.Vector3(...ends[i]);
      const len = e.distanceTo(mid);
      s.position.copy(e).add(mid).multiplyScalar(0.5);
      s.scale.y = len;
      s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), mid.clone().sub(e).normalize());
    });
    // arrow lies along -y (pointing away from body), its nock at the string
    this.nocked.position.set(0, back, 0);
    this.nocked.rotation.set(Math.PI / 2, 0, 0); // arrow local +z -> -y
  }
  update(s) {
    this.root.visible = s.visible; if (!s.visible) return;
    this.root.position.set(s.x, s.y, s.z); this.root.rotation.y = s.yaw;
    const a = Math.sin(s.phase) * 0.7 * s.walkAmt;
    this.legs[0].rotation.x = a; this.legs[1].rotation.x = -a;
    const aim = s.aim || 0;
    // idle arms: hang slightly forward (skeletons hold arms out)
    const idleX = -0.25 - a * 0.4;
    this.arms[0].rotation.set(THREE.MathUtils.lerp(idleX, -Math.PI / 2 - 0.05, aim), THREE.MathUtils.lerp(0, 0.1, aim), 0);
    this.arms[1].rotation.set(THREE.MathUtils.lerp(-0.25 + a * 0.4, -Math.PI / 2, aim), THREE.MathUtils.lerp(0, 0.75 - (s.pull || 0) * 0.2, aim), 0);
    this.torso.rotation.y = THREE.MathUtils.lerp(0, -0.35, aim) + (s.torsoYaw || 0);
    this.torso.rotation.x = s.lean || 0;
    this.head.rotation.y = (s.headYaw || 0) + aim * 0.35; this.head.rotation.x = s.headPitch || 0;
    this.torso.position.y = 12 + Math.abs(Math.sin(s.phase)) * 0.5 * s.walkAmt;
    this.setString(s.pull || 0);
    this.nocked.visible = !!s.nocked;
    this.bow.rotation.set(0, 0, 0);
    if (s.wave) { const r1 = this.arms[1].rotation; r1.x = THREE.MathUtils.lerp(r1.x, -Math.PI + 0.35 + Math.sin(s.wavePh || 0) * 0.3, s.wave); r1.z = THREE.MathUtils.lerp(r1.z, -0.3, s.wave); }
    for (const m of this.mats) { if (s.hurt > 0) { m.emissive.setRGB(1, 0.1, 0.1); m.emissiveIntensity = s.hurt * 0.5; } else { m.emissive.setRGB(1, 0.35, 0.05); m.emissiveIntensity = s.burn || 0; } }
  }
}

export function makeArrow() { // in block units, points to +z, nock at origin
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.95), new THREE.MeshLambertMaterial({ color: 0x8a6a3a }));
  shaft.position.z = 0.475; g.add(shaft);
  const tip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.14), new THREE.MeshLambertMaterial({ color: 0x999999 }));
  tip.position.z = 0.98; g.add(tip);
  const fl = new THREE.MeshLambertMaterial({ color: 0xeeeeee });
  const f1 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.16, 0.22), fl); f1.position.z = 0.1; g.add(f1);
  const f2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.22), fl); f2.position.z = 0.1; g.add(f2);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ---------------- ENDERMAN ----------------
export class Enderman {
  constructor(atlas) {
    const R = mulberry(99);
    const blk = () => { const r = R(); const v = r < 0.6 ? 10 + R() * 8 : r < 0.92 ? 22 + R() * 10 : 40 + R() * 10; return [v, v * 0.9, v * 1.05]; };
    this.root = new THREE.Group();
    this.rig = pivot(this.root, 0, 0, 0); this.rig.scale.setScalar(0.93 / 16);
    this.legs = [-2, 2].map((x) => { const p = pivot(this.rig, x, 30, 0); const m = part(2, 30, 2, () => blk()); m.position.y = -15; p.add(m); return p; });
    this.torso = pivot(this.rig, 0, 30, 0);
    const bm = part(8, 12, 4, () => blk()); bm.position.y = 6; this.torso.add(bm);
    this.arms = [-5, 5].map((x) => { const p = pivot(this.torso, x, 11, 0); const m = part(2, 30, 2, () => blk()); m.position.y = -14; p.add(m); return p; });
    this.head = pivot(this.torso, 0, 12, 0);
    const eyeCol = (x, y) => {
      if (y !== 4) return null;
      if (x <= 2) return x === 1 ? [255, 120, 255] : [210, 60, 250];
      if (x >= 5) return x === 6 ? [255, 120, 255] : [210, 60, 250];
      return null;
    };
    this.headTop = part(8, 8, 8, (f, x, y) => (f === 'pz' ? eyeCol(x, y) || blk() : blk()),
      { emissive: (f, x, y) => (f === 'pz' ? eyeCol(x, y) : null), emissiveIntensity: 2.6 });
    this.headTop.position.y = 4; this.head.add(this.headTop);
    this.jaw = part(7.6, 3, 7.6, (f, x, y) => (f === 'pz' && y < 1 ? [120, 20, 40] : blk()));
    this.jaw.position.y = 1.5; this.head.add(this.jaw);
    // carried grass block
    const side = tileCanvas(atlas, TILES.grass_side), top = tileCanvas(atlas, TILES.grass_top), dirt = tileCanvas(atlas, TILES.dirt);
    const bmats = [side, side, top, dirt, side, side].map((c) => new THREE.MeshLambertMaterial({ map: canvasTex(c) }));
    this.block = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), bmats); this.block.castShadow = true;
    this.torso.add(this.block); this.block.position.set(0, -11, 13);
    this.mats = collectMats(this.root);
  }
  update(s) {
    this.root.visible = s.visible; if (!s.visible) return;
    const jit = s.jitter || 0;
    this.root.position.set(s.x + jit * (Math.random() - 0.5) * 0.12, s.y, s.z + jit * (Math.random() - 0.5) * 0.12);
    this.root.rotation.y = s.yaw;
    const a = Math.sin(s.phase) * 0.45 * s.walkAmt;
    this.legs[0].rotation.x = a; this.legs[1].rotation.x = -a;
    const carry = s.carry ? 1 : 0;
    const bend = s.bend || 0;
    this.torso.rotation.x = bend * 0.55;
    const armBase = carry ? -0.55 : -a * 0.6;
    this.arms[0].rotation.set(armBase - bend * 0.7 + (s.sway || 0), 0, carry ? 0.05 : 0.04);
    this.arms[1].rotation.set((carry ? -0.55 : a * 0.6) - bend * 0.7 - (s.sway || 0), 0, carry ? -0.05 : -0.04);
    this.block.visible = carry;
    this.head.rotation.y = s.headYaw || 0; this.head.rotation.x = s.headPitch || 0;
    const lift = s.mouth || 0;
    this.headTop.position.y = 4 + lift * 3.5 + jit * (Math.random() - 0.5) * 0.8;
    this.root.scale.set(1 - (s.squash || 0) * 0.6, 1 + (s.squash || 0) * 0.8, 1 - (s.squash || 0) * 0.6);
  }
}
