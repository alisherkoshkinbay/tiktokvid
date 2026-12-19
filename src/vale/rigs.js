// THE VALE — character rigs. Box-built like the rest of the world, but with knees, elbows, a layered face
// (eye whites, moving irises with a catch-light, blinking lids, brows, swappable mouth shapes) and
// secondary motion (scarf, cloak, hair buns, lantern). All textures are painted procedurally here.
import * as THREE from 'three';
import { mulberry } from '../blocks.js';
import { hr } from '../particles.js';
import { lerp, clamp01, ease, seg, V, n1 } from '../engine/util.js';

const U = 1 / 16;
// ---------------------------------------------------------------- painting helpers
function tex(c) { const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t; }
function canvas(w, h, fn) {
  const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h);
  const ctx = c.getContext('2d'); const img = ctx.createImageData(c.width, c.height);
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const col = fn(x, y) || [255, 0, 255]; const o = (y * c.width + x) * 4; img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = col[3] ?? 255; }
  ctx.putImageData(img, 0, 0); return c;
}
const cl = (v) => Math.max(0, Math.min(255, v));
const sh = (c, f) => [cl(c[0] * f), cl(c[1] * f), cl(c[2] * f)];
const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const RES = 2; // texels per rig unit
const FACES = ['px', 'nx', 'py', 'ny', 'pz', 'nz'];
// painter(face, u, v, fw, fh, R) -> [r,g,b]; u,v in rig units from the face's top-left
function part(w, h, d, painter, o = {}) {
  const R = mulberry(o.seed ?? Math.floor(w * 131 + h * 17 + d * 7));
  const dims = { px: [d, h], nx: [d, h], py: [w, d], ny: [w, d], pz: [w, h], nz: [w, h] };
  const res = o.res ?? RES;
  const mats = FACES.map((f) => {
    const [fw, fh] = dims[f];
    const c = canvas(Math.round(fw * res), Math.round(fh * res), (x, y) => painter(f, (x + 0.5) / res, (y + 0.5) / res, fw, fh, R));
    const m = new THREE.MeshLambertMaterial({ map: tex(c) });
    if (o.emissive) { const e = canvas(Math.round(fw * res), Math.round(fh * res), (x, y) => o.emissive(f, (x + 0.5) / res, (y + 0.5) / res, fw, fh) || [0, 0, 0]); m.emissiveMap = tex(e); m.emissive = new THREE.Color(1, 1, 1); m.emissiveIntensity = o.ei ?? 2; }
    return m;
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats); mesh.castShadow = o.shadow !== false; mesh.receiveShadow = true;
  return mesh;
}
const solid = (col, var_ = 0.06) => (f, u, v, fw, fh, R) => sh(col, 1 - var_ + R() * var_ * 2);
const flat = (col) => new THREE.MeshLambertMaterial({ color: new THREE.Color(col[0] / 255, col[1] / 255, col[2] / 255).convertSRGBToLinear() });
function pivot(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
function put(parent, mesh, x = 0, y = 0, z = 0) { mesh.position.set(x, y, z); parent.add(mesh); return mesh; }
function collect(root) { const out = []; root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (!out.includes(m)) out.push(m); }); return out; }

// ---------------------------------------------------------------- mouth shapes (8x4 texel cards)
const MOUTHS = {
  neutral: ['........', '........', '..dddd..', '........'],
  smile: ['........', '.d....d.', '..dddd..', '........'],
  grin: ['........', '.dttttd.', '..dddd..', '........'],
  half: ['........', '..dddd..', '..dddd..', '........'],
  open: ['..dddd..', '.dttttd.', '.dddddd.', '..drrd..'],
  o: ['........', '...dd...', '..dddd..', '...dd...'],
  frown: ['........', '..dddd..', '.d....d.', '........'],
  fear: ['.dddddd.', '.tttttt.', '.dddddd.', '..dddd..'],
  grit: ['........', '.dddddd.', '.tdtdtd.', '.dddddd.'],
  slack: ['..dddd..', '.dtdtdd.', '.dddddd.', '.dddddd.'],
  wide: ['.dddddd.', 'dttttttd', 'dddddddd', '.drrrrd.'],
};
function mouthTextures(bg, lip) {
  const out = {};
  for (const k in MOUTHS) {
    const rows = MOUTHS[k];
    out[k] = tex(canvas(8, 4, (x, y) => { const ch = rows[y][x]; return ch === 'd' ? lip : ch === 't' ? [236, 232, 220] : ch === 'r' ? [150, 60, 60] : [0, 0, 0, 0]; }));
  }
  return out;
}

// ---------------------------------------------------------------- character looks
// every look: skin, hair, eyes(iris), shirt, jacket?, pants, boots, belt, extras
export const LOOKS = {
  rook: { skin: [196, 146, 104], hair: [28, 22, 20], iris: [120, 74, 30], shirt: [204, 150, 58], jacket: [112, 70, 40], pants: [52, 74, 50], boots: [56, 38, 26], belt: [40, 26, 18], scarf: [178, 40, 36], pack: true, hairStyle: 'messy', brow: [26, 20, 18], lip: [120, 66, 52] },
  mara: { skin: [116, 74, 50], hair: [18, 14, 14], iris: [70, 120, 70], shirt: [228, 216, 188], pants: [84, 84, 92], boots: [48, 34, 28], belt: [70, 44, 28], cloak: [62, 52, 108], hairStyle: 'buns', goggles: true, satchel: true, slim: true, brow: [18, 14, 14], lip: [80, 44, 36], lashes: true },
  oswin: { skin: [214, 170, 140], hair: [226, 226, 222], iris: [80, 110, 150], shirt: [62, 102, 62], pants: [62, 102, 62], boots: [70, 50, 36], belt: [120, 90, 40], robe: true, beard: [232, 232, 228], hairStyle: 'bald', brow: [236, 236, 232], lip: [150, 96, 84] },
  tilda: { skin: [232, 186, 150], hair: [150, 84, 40], iris: [90, 120, 60], shirt: [186, 92, 70], pants: [120, 76, 60], boots: [80, 54, 36], belt: [230, 226, 210], robe: true, apron: [236, 232, 214], hat: 'straw', hairStyle: 'bob', brow: [130, 70, 34], lip: [170, 90, 80], lashes: true },
  pip: { skin: [238, 196, 160], hair: [196, 88, 32], iris: [60, 120, 160], shirt: [86, 140, 72], pants: [120, 92, 60], boots: [90, 60, 38], belt: [70, 44, 28], hairStyle: 'tuft', freckles: true, brow: [170, 76, 30], lip: [180, 100, 90], child: true },
  farmer: { skin: [206, 150, 112], hair: [90, 60, 36], iris: [90, 70, 40], shirt: [150, 160, 180], pants: [80, 70, 56], boots: [60, 44, 30], belt: [50, 34, 22], hat: 'cap', hairStyle: 'short', brow: [80, 52, 30], lip: [140, 80, 66] },
  smith: { skin: [150, 98, 66], hair: [40, 30, 26], iris: [70, 50, 30], shirt: [120, 60, 50], pants: [60, 56, 54], boots: [40, 32, 26], belt: [40, 30, 24], apron: [80, 60, 44], hairStyle: 'short', beard: [44, 32, 26], brow: [40, 30, 26], lip: [100, 60, 50] },
  lantern: { skin: [26, 22, 24], hair: [20, 18, 20], iris: [255, 150, 50], shirt: [34, 30, 36], pants: [30, 28, 32], boots: [22, 20, 20], belt: [60, 46, 30], robe: true, cloak: [30, 27, 36], ember: true, hood: [28, 25, 33], hairStyle: 'bald', brow: [26, 22, 24], lip: [26, 22, 24] },
  hollow: { skin: [170, 184, 158], hair: [60, 70, 50], iris: [160, 255, 236], shirt: [92, 82, 66], pants: [58, 56, 52], boots: [50, 44, 38], belt: [40, 36, 30], hollow: true, hairStyle: 'ragged', brow: [70, 80, 64], lip: [30, 34, 30] },
};

// ---------------------------------------------------------------- humanoid
export class Humanoid {
  constructor(spec, ctx) {
    const L = { ...LOOKS[spec.look || spec.type], ...(spec.lookOver || {}) };
    this.L = L; this.spec = spec; this.ctx = ctx; this.id = spec.id; this.seed = hr(spec.id.length * 31 + spec.id.charCodeAt(0), 7);
    const R = mulberry(Math.floor(this.seed * 1e6));
    const sc = (spec.scale ?? 1) * U;
    this.root = new THREE.Group(); ctx.scene.add(this.root);
    this.rig = pivot(this.root); this.rig.scale.setScalar(sc);
    const slim = L.slim ? 3 : 4;
    const skin = L.skin, hollow = !!L.hollow;
    const moss = [70, 112, 48];
    const skinP = (f, u, v, fw, fh, R2) => {
      let c = sh(skin, 0.95 + R2() * 0.08);
      if (hollow) { const m = hr(Math.floor(u * 2) + Math.floor(v * 2) * 17, Math.floor(this.seed * 100) + fw * 3 + (f.charCodeAt(1) || 0)); const big = hr(Math.floor(u / 2.5) + Math.floor(v / 2.5) * 37, Math.floor(this.seed * 100) + (f.charCodeAt(1) || 0)); if (big < 0.18 && m < 0.7) c = sh(moss, 0.85 + R2() * 0.3); else if (m < 0.05) c = sh(skin, 0.72); }
      return c;
    };
    const cloth = (col, opts = {}) => (f, u, v, fw, fh, R2) => {
      let c = sh(col, 0.92 + R2() * 0.12);
      if (opts.seam && f === 'pz' && Math.abs(u - fw / 2) < 0.3) c = sh(col, 0.75);
      if (hollow) { const tear = hr(Math.floor(u / 1.6) * 7 + Math.floor(v / 1.6) * 13, fw * 11 + (f.charCodeAt(1) || 0) + Math.floor(this.seed * 50)); const hem = v > fh - 1.2 - hr(Math.floor(u), fw + 3) * 1.4; if (tear < 0.07 || hem && fh > 5) c = skinP(f, u, v, fw, fh, R2); else if (tear > 0.94) c = sh(moss, 0.8 + R2() * 0.3); else c = sh(c, 0.85 + 0.15 * hr(Math.floor(v * 2), 3)); }
      return c;
    };
    // --- legs (thigh + shin with boot) ---
    const legH = 6;
    this.legs = [-2, 2].map((x, i) => {
      const hip = pivot(this.rig, x, 12, 0);
      put(hip, part(4, legH, 4, cloth(L.pants), { seed: 11 + i }), 0, -legH / 2, 0);
      const knee = pivot(hip, 0, -legH, 0);
      put(knee, part(3.9, legH, 3.9, (f, u, v, fw, fh, R2) => (v > fh - 2.2 ? sh(L.boots, 0.9 + R2() * 0.15) : v > fh - 2.6 ? sh(L.boots, 0.7) : cloth(L.pants)(f, u, v, fw, fh, R2)), { seed: 21 + i }), 0, -legH / 2, 0);
      const toe = put(knee, part(3.9, 1.4, 1.4, solid(sh(L.boots, 0.9))), 0, -legH + 0.7, 2.4);
      return { hip, knee, toe };
    });
    // --- torso ---
    this.hips = pivot(this.rig, 0, 12, 0);
    this.torso = pivot(this.hips, 0, 0, 0);
    this.chest = pivot(this.torso, 0, 0, 0);
    const torsoP = (f, u, v, fw, fh, R2) => {
      if (v > fh - 1.6 && v < fh - 0.4) return sh(L.belt, 0.9 + R2() * 0.15); // belt
      if (v >= fh - 0.4) return cloth(L.pants)(f, u, v, fw, fh, R2);
      if (L.jacket) { const open = f === 'pz' && Math.abs(u - fw / 2) < 1.6; if (!open) return cloth(L.jacket)(f, u, v, fw, fh, R2); if (Math.abs(u - fw / 2) > 1.3) return sh(L.jacket, 0.7); }
      if (L.apron && f === 'pz' && v > 3 && Math.abs(u - fw / 2) < 3) return sh(L.apron, 0.95 + R2() * 0.08);
      if (L.robe && f === 'pz' && Math.abs(u - fw / 2) < 0.5) return sh(L.shirt, 0.75);
      const c = cloth(L.shirt, { seam: !L.robe })(f, u, v, fw, fh, R2);
      if (f === 'pz' && !L.robe && v < 1.2 && Math.abs(u - fw / 2) < 1.2) return skinP(f, u, v, fw, fh, R2); // collar opening
      return c;
    };
    put(this.chest, part(8, 12, 4, torsoP, { seed: 31 }), 0, 6, 0);
    // robe skirt (villagers in robes/dresses) hangs from the waist and follows the legs
    if (L.robe) {
      this.skirt = pivot(this.hips, 0, 0.2, 0);
      put(this.skirt, part(8.8, 8.6, 5, (f, u, v, fw, fh, R2) => (L.apron && f === 'pz' && Math.abs(u - fw / 2) < 3 && v < fh - 0.8 ? sh(L.apron, 0.95 + R2() * 0.08) : v > fh - 0.8 ? sh(L.shirt, 0.7) : cloth(L.shirt)(f, u, v, fw, fh, R2)), { seed: 37 }), 0, -4.3, 0);
    }
    // --- arms (upper + forearm with hand) ---
    const aw = slim;
    this.arms = [-1, 1].map((sgn, i) => {
      const sx = sgn * (4 + aw / 2);
      const sho = pivot(this.chest, sx, 11.2, 0);
      const sleeve = L.jacket || L.shirt;
      put(sho, part(aw, 6.2, aw, cloth(sleeve), { seed: 41 + i }), 0, -2.6, 0);
      const elbow = pivot(sho, 0, -5.6, 0);
      put(elbow, part(aw - 0.1, 6, aw - 0.1, (f, u, v, fw, fh, R2) => (v > fh - 2.2 ? skinP(f, u, v, fw, fh, R2) : v > fh - 2.7 ? sh(sleeve, 0.7) : cloth(sleeve)(f, u, v, fw, fh, R2)), { seed: 51 + i }), 0, -3, 0);
      const hand = pivot(elbow, 0, -6, 0);
      return { sho, elbow, hand, sgn };
    });
    // --- head ---
    this.neck = pivot(this.chest, 0, 12, 0);
    this.head = pivot(this.neck, 0, 0, 0);
    const headS = L.child ? 1.22 : 1;
    this.head.scale.setScalar(headS);
    const headP = (f, u, v, fw, fh, R2) => {
      let c = skinP(f, u, v, fw, fh, R2);
      if (f === 'pz') {
        if (v > 6.6) c = sh(c, 0.92); // jaw shadow
        if (L.freckles && v > 3.8 && v < 5 && (Math.abs(u - 1.6) < 1 || Math.abs(u - 6.4) < 1) && R2() < 0.35) c = sh(skin, 0.78);
        if (L.child && v > 4.2 && v < 5.2 && (Math.abs(u - 1.4) < 0.8 || Math.abs(u - 6.6) < 0.8)) c = mix(c, [230, 120, 110], 0.35);
        if (hollow && v > 2.6 && v < 5.2 && (Math.abs(u - 2.2) < 1.6 || Math.abs(u - 5.8) < 1.6)) c = sh(c, 0.6); // sunken eye sockets
      }
      return c;
    };
    this.headBox = put(this.head, part(8, 8, 8, headP, { seed: 61 }), 0, 4, 0);
    this.buildHair(L, R);
    this.buildFace(L);
    this.buildExtras(L, R);
    this.items = {};
    this.mats = collect(this.root);
    this.stride = spec.stride ?? 1.5;
    this.h = (spec.scale ?? 1);
  }

  buildHair(L, R) {
    const hc = L.hair; const hp = (f, u, v, fw, fh, R2) => sh(hc, 0.85 + R2() * 0.25);
    const H = this.head;
    const box = (w, h, d, x, y, z, seed) => put(H, part(w, h, d, hp, { seed }), x, y, z);
    if (L.hairStyle === 'bald') { box(1.0, 3.2, 6.5, -4.3, 4.6, -0.6, 1); box(1.0, 3.2, 6.5, 4.3, 4.6, -0.6, 2); box(8.4, 3, 1, 0, 4.8, -4.3, 3); return; }
    if (L.hairStyle === 'ragged') { box(8.4, 1.2, 8.4, 0, 8.4, 0, 1); for (let i = 0; i < 5; i++) box(1.4, 1.5 + hr(i, 3) * 3, 1, -3.4 + i * 1.7, 6.8 - hr(i, 4), -4.3, 10 + i); box(1, 4, 6, -4.3, 6, -1, 4); return; }
    box(8.6, 1.5, 8.6, 0, 8.55, 0, 1);              // crown
    box(8.6, L.hairStyle === 'bob' ? 7 : 5.5, 1.2, 0, L.hairStyle === 'bob' ? 4.6 : 5.4, -4.3, 2); // back
    box(1.1, 4, 8.6, -4.35, 6.2, 0, 3); box(1.1, 4, 8.6, 4.35, 6.2, 0, 4); // sides
    if (L.hairStyle === 'messy') {
      for (let i = 0; i < 7; i++) { const x = -3.6 + i * 1.2; box(1.3, 1 + hr(i, 1) * 1.8, 1, x, 7.6 - hr(i, 1) * 0.6, 4.2, 20 + i); }
      for (let i = 0; i < 6; i++) box(1.6, 1.2, 1.6, -3 + hr(i, 5) * 6, 9.3 + hr(i, 6) * 0.5, -3 + hr(i, 7) * 6, 30 + i);
    } else if (L.hairStyle === 'buns') {
      box(8.6, 1.2, 1, 0, 7.8, 4.2, 20);
      this.buns = [-1, 1].map((s, i) => { const p = pivot(H, s * 3.2, 9.0, -1.2); put(p, part(3.2, 3.2, 3.2, hp, { seed: 40 + i }), 0, 1.4, 0); return p; });
    } else if (L.hairStyle === 'bob') {
      box(8.6, 1.4, 1, 0, 7.8, 4.25, 20); box(1.2, 6.5, 3, -4.4, 4.4, 2.4, 21); box(1.2, 6.5, 3, 4.4, 4.4, 2.4, 22);
    } else if (L.hairStyle === 'tuft') {
      box(8.6, 1.3, 1, 0, 7.8, 4.25, 20); box(2, 2.6, 2, 0.6, 10, 0.5, 21); box(1.4, 1.6, 1.4, -1.2, 9.8, 1.5, 22);
    } else { box(8.6, 1.2, 1, 0, 7.9, 4.25, 20); }
  }

  buildFace(L) {
    const H = this.head; const hollow = !!L.hollow;
    const F = this.face = {};
    const ember = !!L.ember; const white = hollow ? [26, 30, 26] : ember ? [14, 12, 14] : [238, 234, 228];
    F.eyes = [-1, 1].map((s) => {
      const g = pivot(H, s * 1.85, 3.6, 4.0);
      put(g, part(2.1, 1.8, 0.12, solid(white, 0.02), { shadow: false }), 0, 0, 0.06);
      const iris = new THREE.Group(); g.add(iris);
      const ic = L.iris;
      const im = part(1.1, 1.5, 0.1, (f, u, v) => { const px = Math.floor(u * 4), py = Math.floor(v * 4); if (hollow) return ic; if (px === 0 && py === 0) return [255, 255, 255]; if (py >= 1 && py <= 2 && px >= 1 && px <= 2) return [16, 12, 12]; return py === 0 ? sh(ic, 0.7) : ic; },
        { shadow: false, res: 3.7, emissive: hollow || ember ? () => ic : null, ei: ember ? 4 : 2.4 });
      put(iris, im, 0, -0.05, 0.14);
      const lidP = pivot(g, 0, 0.95, 0.22);
      const lid = put(lidP, part(2.3, 1, 0.14, (f, u, v, fw, fh) => (L.lashes && v > fh - 0.3 ? sh(L.hair, 1) : sh(L.skin, hollow ? 0.62 : 0.97)), { shadow: false, res: 4 }), 0, -0.5, 0);
      const brow = pivot(H, s * 1.9, 5.25, 4.12);
      put(brow, part(2.5, 0.6, 0.3, solid(L.brow, 0.05), { shadow: false }), 0, 0, 0);
      return { g, iris, lidP, lid, brow, s };
    });
    put(H, part(1.0, 1.1, 0.45, solid(sh(L.skin, hollow ? 0.85 : 0.97), 0.03)), 0, 2.8, 4.2); // nose
    if (L.beard) {
      put(H, part(6.4, 3.6, 1.2, solid(L.beard, 0.08)), 0, 0.6, 4.3);
      put(H, part(8.4, 2.4, 1, solid(L.beard, 0.08)), 0, 1.4, 3.9);
    }
    this.mouthTex = mouthTextures(L.beard ? sh(L.beard, 0.98) : sh(L.skin, hollow ? 0.9 : 0.97), L.lip);
    this.mouthMat = new THREE.MeshLambertMaterial({ map: this.mouthTex.neutral, alphaTest: 0.5 });
    this.mouth = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), this.mouthMat); this.mouth.receiveShadow = true;
    put(H, this.mouth, 0, 1.35, L.beard ? 4.92 : 4.02);
  }

  buildExtras(L, R) {
    const H = this.head;
    if (L.scarf) {
      const sp = (f, u, v, fw, fh, R2) => { const st = Math.floor(v * 1.2) % 3 === 0; return sh(L.scarf, (st ? 0.82 : 0.98) + R2() * 0.08); };
      put(this.chest, part(9, 2.2, 5.2, sp, { seed: 71 }), 0, 11.6, 0);
      this.scarfTail = pivot(this.chest, 2.2, 11.2, -2.6);
      put(this.scarfTail, part(2.2, 5, 0.8, sp, { seed: 72 }), 0, -2.5, 0);
      this.scarfTail2 = pivot(this.scarfTail, 0, -5, 0);
      put(this.scarfTail2, part(2.2, 3.6, 0.8, sp, { seed: 73 }), 0, -1.8, 0);
    }
    if (L.pack) {
      const pk = [118, 86, 50];
      put(this.chest, part(6.4, 7.4, 3, (f, u, v, fw, fh, R2) => (v < 1 || (f === 'nz' && Math.abs(v - 4) < 0.4) ? sh(pk, 0.7) : sh(pk, 0.9 + R2() * 0.15)), { seed: 81 }), 0, 6.2, -3.4);
      put(this.chest, part(7.4, 2, 2, solid([150, 132, 96], 0.1), { seed: 82 }), 0, 10.6, -3.6); // bedroll
      for (const x of [-2.6, 2.6]) put(this.chest, part(0.8, 11.6, 4.4, solid(sh(L.belt, 1.1), 0.08)), x, 6, 0); // straps
    }
    if (L.cloak) {
      const ck = L.cloak; const cp = (f, u, v, fw, fh, R2) => (v > fh - 0.6 ? sh(ck, 0.7) : sh(ck, 0.9 + R2() * 0.14 - (Math.floor(u * 1.5) % 2) * 0.05));
      this.hood = put(this.neck, part(9.6, 4.2, 4.2, cp, { seed: 91 }), 0, 1.0, -3.8);
      this.cape = pivot(this.chest, 0, 11.6, -2.2);
      put(this.cape, part(15.2, 15.5, 0.9, cp, { seed: 92 }), 0, -7.7, -0.45);
      for (const sgn of [-1, 1]) put(this.cape, part(0.9, 14, 3.6, cp, { seed: 94 }), sgn * 7.2, -7.4, 1.4);
      put(this.chest, part(9.4, 1.6, 4.8, cp, { seed: 93 }), 0, 11.4, 0.1); // shoulder mantle
      const clasp = put(this.chest, part(1.2, 1.2, 0.4, solid([214, 176, 80], 0.05)), 0, 11.0, 2.6); clasp.castShadow = false;
    }
    if (L.satchel) {
      put(this.chest, part(9.2, 1, 4.6, solid([92, 60, 34], 0.08)), 0, 6.5, 0).rotation.z = 0.6;
      put(this.hips, part(3.6, 3.2, 2, (f, u, v, fw, fh, R2) => (v < 0.8 ? sh([110, 72, 40], 0.75) : sh([110, 72, 40], 0.92 + R2() * 0.12))), -5.2, 0.4, 0.4);
    }
    if (L.goggles) {
      put(H, part(8.8, 1.1, 8.8, solid([60, 44, 34], 0.08)), 0, 6.8, 0);
      for (const s of [-1, 1]) {
        put(H, part(2.6, 2.2, 1.2, solid([150, 120, 70], 0.08)), s * 1.75, 6.9, 4.5);
        put(H, part(1.8, 1.4, 0.3, solid([120, 200, 210], 0.04), { emissive: () => [40, 70, 80], ei: 1 }), s * 1.75, 6.9, 5.12);
      }
    }
    if (L.hat === 'straw') {
      const st = [214, 182, 100]; const sp = (f, u, v, fw, fh, R2) => sh(st, ((Math.floor(u * 2) + Math.floor(v * 2)) % 2 ? 0.9 : 1.02) + R2() * 0.06);
      put(H, part(13, 0.7, 13, sp, { seed: 101 }), 0, 8.6, 0.4);
      put(H, part(8.6, 3, 8.6, sp, { seed: 102 }), 0, 10.3, 0);
      put(H, part(8.8, 0.9, 8.8, solid([170, 60, 50], 0.05)), 0, 9.3, 0);
    }
    if (L.hat === 'cap') { put(H, part(8.8, 2.4, 8.8, solid([110, 90, 60], 0.1)), 0, 8.8, 0); put(H, part(8.8, 0.6, 3, solid([96, 78, 52], 0.1)), 0, 8.0, 5.2); }
    if (L.hood) {
      const hp = solid(L.hood, 0.1);
      put(H, part(10, 1.4, 10, hp, { seed: 121 }), 0, 9.0, -0.2); put(H, part(10, 10, 1.4, hp, { seed: 122 }), 0, 4.6, -4.9);
      for (const s of [-1, 1]) put(H, part(1.4, 10, 10, hp, { seed: 123 }), s * 4.9, 4.6, -0.2);
      put(H, part(10, 2.2, 1.6, hp, { seed: 124 }), 0, 8.0, 4.6); put(this.neck, part(10.4, 2.6, 6, hp, { seed: 125 }), 0, 0.2, -1.6);
    }
    if (L.hollow) {
      const mp = (f, u, v, fw, fh, R2) => sh([66, 108, 44], 0.8 + R2() * 0.4);
      put(this.chest, part(3, 1.6, 3, mp, { seed: 111 }), 3.4, 12.2, 0.4); put(this.chest, part(2, 1.2, 2.2, mp, { seed: 112 }), -3.6, 12.0, -1);
      put(H, part(3, 1.2, 3, mp, { seed: 113 }), -1.6, 9.0, 0.6);
      const vine = put(this.chest, part(0.6, 5, 0.6, mp, { seed: 114 }), 3.6, 9, 2.3); vine.castShadow = false;
    }
  }

  // held items: built lazily
  item(name) {
    if (this.items[name]) return this.items[name];
    const g = new THREE.Group(); g.visible = false; this.root.add(g);
    const it = { g, name };
    if (name === 'lantern') {
      const iron = flat([40, 38, 40]);
      const glass = new THREE.MeshLambertMaterial({ color: 0x3a2a10, emissive: 0xffb050, emissiveIntensity: 0 });
      const holder = new THREE.Group(); g.add(holder);
      const add = (w, h, d, x, y, z, m) => { const ms = new THREE.Mesh(new THREE.BoxGeometry(w * U, h * U, d * U), m); ms.position.set(x * U, y * U, z * U); ms.castShadow = true; holder.add(ms); return ms; };
      add(0.6, 2.4, 0.6, 0, -1.2, 0, iron); add(5, 0.8, 5, 0, -2.8, 0, iron); add(5, 0.8, 5, 0, -8.6, 0, iron); add(3, 1, 3, 0, -2.2, 0, iron);
      for (const [x, z] of [[2.2, 2.2], [-2.2, 2.2], [2.2, -2.2], [-2.2, -2.2]]) add(0.6, 5.2, 0.6, x, -5.7, z, iron);
      const core = add(3.6, 4.6, 3.6, 0, -5.7, 0, glass); core.castShadow = false;
      it.glass = glass; it.light = new THREE.PointLight(0xffa850, 0, 16, 1.6); it.light.position.set(0, -5.7 * U, 0); holder.add(it.light);
      it.core = core; it.hang = true;
    } else if (name === 'sword') {
      const steel = new THREE.MeshPhongMaterial({ color: 0xb8bcc4, specular: 0x999999, shininess: 70 });
      const add = (w, h, d, x, y, z, m) => { const ms = new THREE.Mesh(new THREE.BoxGeometry(w * U, h * U, d * U), m); ms.position.set(x * U, y * U, z * U); ms.castShadow = true; g.add(ms); return ms; };
      add(1, 3, 1, 0, 0, 0, flat([70, 44, 26])); add(4.4, 0.8, 1.2, 0, -1.8, 0, flat([160, 130, 60])); add(1.4, 12, 0.5, 0, -8.2, 0, steel); add(0.8, 1, 0.4, 0, -14.6, 0, steel);
      g.rotation.x = Math.PI; // blade points forward/up from the fist
    } else if (name === 'staff') {
      const add = (w, h, d, x, y, z, m) => { const ms = new THREE.Mesh(new THREE.BoxGeometry(w * U, h * U, d * U), m); ms.position.set(x * U, y * U, z * U); ms.castShadow = true; g.add(ms); return ms; };
      add(1, 26, 1, 0, -3.5, 0, flat([96, 66, 38])); add(1.6, 2, 1.6, 0, 9.5, 0, flat([80, 52, 30])); it.hang = true; it.tilt = 0.12;
    } else if (name === 'pitchfork') {
      const add = (w, h, d, x, y, z, m) => { const ms = new THREE.Mesh(new THREE.BoxGeometry(w * U, h * U, d * U), m); ms.position.set(x * U, y * U, z * U); ms.castShadow = true; g.add(ms); return ms; };
      add(0.9, 26, 0.9, 0, -3, 0, flat([120, 86, 50])); it.hang = true; it.tilt = 0.18; add(4.6, 0.7, 0.7, 0, 10, 0, flat([80, 80, 86])); for (const x of [-2, 0, 2]) add(0.5, 4, 0.5, x, 12.2, 0, flat([90, 90, 96]));
    } else if (name === 'torch') {
      const add = (w, h, d, x, y, z, m) => { const ms = new THREE.Mesh(new THREE.BoxGeometry(w * U, h * U, d * U), m); ms.position.set(x * U, y * U, z * U); ms.castShadow = true; g.add(ms); return ms; };
      add(1.2, 12, 1.2, 0, 2, 0, flat([100, 70, 40])); const h = add(2, 2, 2, 0, 8.6, 0, new THREE.MeshLambertMaterial({ color: 0x331a00, emissive: 0xffa040, emissiveIntensity: 4 }));
      it.flame = V(0, 9.5 * U, 0); it.light = new THREE.PointLight(0xff9a48, 0, 14, 1.6); it.light.position.copy(it.flame); g.add(it.light); it.torch = true;
    }
    this.items[name] = it; return it;
  }

  // ---- pose evaluation ------------------------------------------------------------
  update(s, X) {
    this.root.visible = s.visible; if (!s.visible) { for (const k in this.items) { const it = this.items[k]; if (it.light) it.light.intensity = 0; } return; }
    const t = s.t, L = this.L, sd = this.seed, hollow = !!L.hollow;
    const acts = s.acts || {}; const at = s.actT || {};
    const A = (k) => acts[k] || 0;
    this.root.position.set(s.x, s.y, s.z); this.root.rotation.set(0, s.yaw, 0);
    // ---------- locomotion ----------
    const run = s.run ? 1 : 0; const wa = Math.min(1.35, s.walkAmt);
    let ph = s.phase; if (hollow) ph = ph + 0.35 * Math.sin(ph); // limping, uneven gait
    const amp = lerp(0.52, 0.95, run) * Math.min(1, wa);
    const J = { // joint targets (radians); x = pitch (negative = forward)
      rootY: 0, hipsX: 0, hipsZ: 0, torsoX: 0, torsoY: 0, torsoZ: 0, headX: 0, headY: 0, headZ: 0,
      lLegX: 0, lLegZ: 0, rLegX: 0, rLegZ: 0, lKnee: 0, rKnee: 0,
      lArmX: 0, lArmY: 0, lArmZ: 0, rArmX: 0, rArmY: 0, rArmZ: 0, lElb: 0, rElb: 0,
    };
    const sL = Math.sin(ph), cL = Math.cos(ph);
    J.lLegX = -amp * sL; J.rLegX = amp * sL;
    J.lKnee = wa > 0.01 ? Math.min(1, wa) * (0.08 + lerp(0.85, 1.5, run) * Math.max(0, cL)) : 0;
    J.rKnee = wa > 0.01 ? Math.min(1, wa) * (0.08 + lerp(0.85, 1.5, run) * Math.max(0, -cL)) : 0;
    const armAmp = amp * (hollow ? 0.25 : 0.85);
    J.lArmX = armAmp * sL; J.rArmX = -armAmp * sL;
    J.lElb = -(0.15 + Math.min(1, wa) * lerp(0.25, 1.35, run) * (0.6 + 0.4 * Math.max(0, sL)));
    J.rElb = -(0.15 + Math.min(1, wa) * lerp(0.25, 1.35, run) * (0.6 + 0.4 * Math.max(0, -sL)));
    J.torsoY = 0.09 * sL * Math.min(1, wa); J.hipsZ = 0.03 * sL * Math.min(1, wa);
    J.torsoX = (s.lean || 0) + run * 0.12;
    const bob = Math.min(1, wa) * (1 - Math.abs(Math.cos(ph))) * lerp(0.55, 1.1, run);
    J.rootY = bob - Math.min(1, wa) * 0.2;
    // ---------- idle life ----------
    const idle = 1 - Math.min(1, wa);
    const br = Math.sin(t * (hollow ? 1.3 : 2.1) + sd * 9);
    J.lArmZ = -0.06 - 0.02 * br * idle; J.rArmZ = 0.06 + 0.02 * br * idle;
    J.headY += n1(t * 0.35, sd * 40) * 0.1 * idle; J.headX += n1(t * 0.3, sd * 41) * 0.05 * idle;
    J.hipsZ += 0.025 * Math.sin(t * 0.45 + sd * 5) * idle;
    if (hollow) { // hunched, arms half raised, head lolling, twitches
      J.torsoX += 0.32; J.headX -= 0.25; J.headZ += 0.18 * Math.sin(sd * 20) + 0.06 * Math.sin(t * 0.9 + sd);
      J.lArmX += -0.95 + 0.1 * Math.sin(t * 1.1 + sd); J.rArmX += -0.75 + 0.12 * Math.sin(t * 0.9 + sd * 3); J.lElb = -0.35; J.rElb = -0.55;
      const tw = Math.pow(Math.max(0, Math.sin(t * 0.7 + sd * 13)), 30); J.headY += tw * 0.6 * Math.sin(t * 30); J.headZ += tw * 0.3;
      J.lKnee += 0.15; J.rKnee += 0.15; J.rootY -= 0.4;
    }
    // ---------- held item base poses ----------
    const hold = s.hold;
    if (hold === 'lantern') { J.lArmX = lerp(J.lArmX, -0.55, 0.85); J.lElb = lerp(J.lElb, -0.6, 0.85); J.lArmZ = -0.12; }
    if (hold === 'sword') { J.rArmX = lerp(J.rArmX, -0.35, 0.6); J.rElb = -0.8; }
    if (hold === 'staff') { J.rArmX = lerp(J.rArmX, -0.25, 0.8); J.rElb = -0.6; J.rArmZ = 0.1; }
    if (hold === 'torch' || hold === 'pitchfork') { J.rArmX = lerp(J.rArmX, -0.5, 0.8); J.rElb = -0.9; }
    // ---------- acts (blended target poses) ----------
    const blend = (k, tgt) => { if (k <= 0) return; for (const j in tgt) J[j] = lerp(J[j], tgt[j], k); };
    if (A('lift')) blend(A('lift'), { lArmX: -2.5, lElb: -0.2, lArmZ: -0.15, headX: -0.25 }); // raise lantern high
    if (A('wave')) { const w = Math.sin(at.wave * 9); blend(A('wave'), { rArmX: -2.7, rArmZ: 0.3 + 0.25 * w, rElb: -0.3 - 0.25 * w }); }
    if (A('point')) blend(A('point'), { rArmX: -1.55, rArmY: 0.15, rElb: -0.05, headY: 0.1 });
    if (A('pointL')) blend(A('pointL'), { lArmX: -1.55, lArmY: -0.15, lElb: -0.05 });
    if (A('cheer')) { const w = Math.sin(at.cheer * 7) * 0.15; blend(A('cheer'), { lArmX: -2.9 + w, rArmX: -2.9 - w, lArmZ: -0.35, rArmZ: 0.35, lElb: -0.2, rElb: -0.2, headX: -0.3 }); }
    if (A('cower')) blend(A('cower'), { lArmX: -2.1, rArmX: -2.2, lElb: -1.9, rElb: -1.8, lArmZ: 0.3, rArmZ: -0.3, torsoX: 0.45, headX: 0.4, lKnee: 0.9, rKnee: 0.9, lLegX: -0.5, rLegX: -0.5, rootY: -2.2 });
    if (A('crouch')) blend(A('crouch'), { torsoX: 0.4, lKnee: 1.3, rKnee: 1.1, lLegX: -0.9, rLegX: -0.5, rootY: -2.8, headX: -0.3 });
    if (A('hips')) blend(A('hips'), { lArmZ: -0.7, rArmZ: 0.7, lElb: -1.9, rElb: -1.9, lArmY: 0.6, rArmY: -0.6, lArmX: 0.2, rArmX: 0.2 });
    if (A('think')) blend(A('think'), { rArmX: -1.1, rElb: -2.2, rArmY: 0.6, headX: 0.15, headZ: 0.1 });
    if (A('nod')) blend(A('nod'), { headX: 0.25 * Math.sin(at.nod * 8) + 0.1 });
    if (A('shake')) blend(A('shake'), { headY: 0.3 * Math.sin(at.shake * 9) });
    if (A('shrug')) blend(A('shrug'), { lArmZ: -0.5, rArmZ: 0.5, lElb: -1.4, rElb: -1.4, lArmX: -0.3, rArmX: -0.3, headZ: 0.15 });
    if (A('look')) blend(A('look'), { headX: -0.35 });
    if (A('lookDown')) blend(A('lookDown'), { headX: 0.45, torsoX: 0.1 });
    if (A('reach')) blend(A('reach'), { lArmX: -1.5, rArmX: -1.45, lElb: -0.15, rElb: -0.2, torsoX: 0.25 });
    if (A('brace')) blend(A('brace'), { lLegX: -0.55, rLegX: 0.45, lKnee: 0.5, rKnee: 0.25, torsoX: 0.2, rootY: -1, rArmX: -1.0, rElb: -1.0, lArmX: -0.7, lElb: -1.2 });
    if (A('pull')) { const c = 0.5 + 0.5 * Math.sin(at.pull * 2 * Math.PI / 1.6 - 1.2); blend(A('pull'), { lArmX: lerp(-2.9, -1.4, c), rArmX: lerp(-2.8, -1.3, c), lElb: lerp(-0.2, -0.9, c), rElb: lerp(-0.2, -0.9, c), torsoX: lerp(-0.1, 0.35, c), lKnee: c * 0.8, rKnee: c * 0.8, lLegX: -c * 0.4, rLegX: -c * 0.4, rootY: -c * 1.8, headX: lerp(-0.5, 0.1, c) }); }
    if (A('swing')) { const p = (at.swing * 1.25) % 1; const up = p < 0.45 ? ease(p / 0.45) : 1 - ease((p - 0.45) / 0.2); blend(A('swing'), { rArmX: lerp(-0.6, -2.8, up) + (p > 0.45 && p < 0.7 ? 0.9 * Math.sin((p - 0.45) / 0.25 * Math.PI) : 0), rElb: lerp(-0.5, -0.9, up), torsoY: lerp(-0.35, 0.3, up), torsoX: lerp(0.25, -0.1, up), lArmX: -0.6, lElb: -1.0 }); }
    if (A('stagger')) { const p = at.stagger; blend(A('stagger'), { torsoX: -0.35 + 0.1 * Math.sin(p * 9), headX: -0.3, lArmX: -1.0, rArmX: -0.4, lArmZ: -0.5, rArmZ: 0.6, lLegX: 0.3, rKnee: 0.4 }); }
    if (A('sit')) blend(A('sit'), { lLegX: -1.55, rLegX: -1.5, lKnee: 1.55, rKnee: 1.5, rootY: -5.8, lArmX: -0.5, rArmX: -0.5, lElb: -0.7, rElb: -0.7 });
    if (A('kneel')) blend(A('kneel'), { lLegX: -1.5, lKnee: 1.55, rLegX: 0.1, rKnee: 1.55, rootY: -5.2, torsoX: 0.2 });
    if (A('fallen')) blend(A('fallen'), {});
    if (A('lunge')) { const p = clamp01(at.lunge / 0.5); blend(A('lunge'), { torsoX: 0.5, lArmX: -1.7 - 0.4 * p, rArmX: -1.6 - 0.4 * p, lElb: -0.1, rElb: -0.1, headX: -0.4, lLegX: -0.6, rLegX: 0.5, lKnee: 0.5 }); }
    if (A('carry')) blend(A('carry'), { lArmX: -1.0, rArmX: -1.0, lElb: -0.9, rElb: -0.9, lArmZ: 0.25, rArmZ: -0.25 });
    if (A('hug')) blend(A('hug'), { lArmX: -1.3, rArmX: -1.3, lArmZ: 0.7, rArmZ: -0.7, lElb: -0.9, rElb: -0.9, headX: 0.15 });
    if (A('laugh')) { const w = Math.sin(at.laugh * 14); blend(A('laugh'), { torsoX: -0.12 + 0.04 * w, headX: -0.25 + 0.05 * w, chestK: 1 }); }
    if (A('scared')) { const w = Math.sin(t * 31) * 0.03; blend(A('scared'), { torsoX: -0.15, headX: -0.1 + w, lArmX: -0.6, rArmX: -0.6, lElb: -1.6, rElb: -1.6, lArmZ: 0.25, rArmZ: -0.25, lKnee: 0.25, rKnee: 0.25, rootY: -0.5 }); }
    // head look ops (from actors: headYaw/headPitch)
    J.headY += s.headYaw || 0; J.headX += s.headPitch || 0;
    // ---------- apply ----------
    this.rig.position.y = J.rootY * U * (this.spec.scale ?? 1) * 1;
    this.hips.rotation.set(J.hipsX, 0, J.hipsZ);
    this.torso.rotation.set(J.torsoX, J.torsoY, J.torsoZ);
    const breath = 1 + 0.018 * br + (acts.laugh ? 0.03 * Math.abs(Math.sin(at.laugh * 14)) : 0);
    this.chest.scale.set(1, breath, 1 + 0.01 * br);
    this.neck.rotation.set(J.headX * 0.35, J.headY * 0.3, J.headZ * 0.3);
    this.head.rotation.set(J.headX * 0.65, J.headY * 0.7, J.headZ * 0.7);
    const [lg, rg] = this.legs;
    lg.hip.rotation.set(J.lLegX, 0, J.lLegZ - 0.02); rg.hip.rotation.set(J.rLegX, 0, J.rLegZ + 0.02);
    lg.knee.rotation.x = J.lKnee; rg.knee.rotation.x = J.rKnee;
    const [la, ra] = this.arms;
    la.sho.rotation.set(J.lArmX, J.lArmY, J.lArmZ); ra.sho.rotation.set(J.rArmX, J.rArmY, J.rArmZ);
    la.elbow.rotation.x = J.lElb; ra.elbow.rotation.x = J.rElb;
    if (this.skirt) this.skirt.rotation.x = (J.lLegX + J.rLegX) * 0.5 + 0.06 * Math.abs(J.lLegX - J.rLegX) * 0;
    if (this.skirt) this.skirt.scale.set(1 + Math.abs(J.lLegX - J.rLegX) * 0.12, 1, 1 + Math.abs(J.lLegX - J.rLegX) * 0.25);
    // secondary motion: scarf, cape, buns
    const speed = wa * lerp(1, 1.7, run);
    if (this.scarfTail) { const fl = Math.sin(t * 7 + sd) * 0.12 * speed; this.scarfTail.rotation.set(0.25 + speed * 0.55 + fl - J.torsoX * 0.6, 0, 0.1 * Math.sin(t * 3)); this.scarfTail2.rotation.x = 0.2 + speed * 0.4 + Math.sin(t * 9 + 1) * 0.15 * speed; }
    if (this.cape) this.cape.rotation.x = 0.08 + speed * 0.45 + Math.sin(t * 5.3 + sd) * 0.05 * (0.4 + speed) - Math.min(0, J.torsoX) * 0.2 + Math.max(0, J.torsoX) * -0.6;
    if (this.buns) this.buns.forEach((b, i) => { b.rotation.z = Math.sin(t * 9 + i) * 0.04 * speed; });
    // ---------- face ----------
    const e = s.emote, ek = s.emoteK || 0;
    let browY = 0, browR = 0, lidC = 0.12, mouth = 'neutral', pupS = 1, eyeW = 0;
    const EM = {
      smile: { browY: 0.3, browR: 0.05, lid: 0.3, m: 'smile' }, happy: { browY: 0.45, lid: 0.35, m: 'grin' }, grin: { browY: 0.4, lid: 0.3, m: 'grin' },
      surprise: { browY: 1.0, lid: -0.2, m: 'o' }, fear: { browY: 0.8, browR: -0.35, lid: -0.25, m: 'fear' }, angry: { browY: -0.45, browR: 0.4, lid: 0.35, m: 'grit' },
      determined: { browY: -0.3, browR: 0.3, lid: 0.25, m: 'neutral' }, sad: { browY: 0.25, browR: -0.4, lid: 0.45, m: 'frown' }, worry: { browY: 0.45, browR: -0.3, lid: 0.15, m: 'frown' },
      shout: { browY: -0.2, browR: 0.3, lid: 0, m: 'wide' }, awe: { browY: 0.8, lid: -0.15, m: 'half' }, smirk: { browY: 0.1, browR: 0.1, lid: 0.35, m: 'smile' }, sleepy: { browY: 0, lid: 0.8, m: 'neutral' },
    };
    if (e && EM[e]) { const d = EM[e]; browY = (d.browY || 0) * ek; browR = (d.browR || 0) * ek; lidC = lerp(lidC, 0.12 + (d.lid ?? 0) * 1.0, ek); if (ek > 0.45) mouth = d.m; }
    if (hollow) { mouth = s.talk > 0.2 ? 'wide' : 'slack'; browR = 0.2; lidC = 0.1; }
    if (L.ember) { mouth = 'neutral'; lidC = 0.25; browR = 0.3; }
    // talking flaps the mouth through open shapes
    if (s.talk > 0.05 && !hollow) { const k = s.talk; if (k > 0.7) mouth = (e === 'shout' || e === 'fear') ? 'wide' : e === 'smile' || e === 'happy' ? 'grin' : 'open'; else if (k > 0.35) mouth = e === 'smile' || e === 'happy' ? 'grin' : 'half'; }
    // blinking: deterministic schedule from the actor's seed
    const bp = (t + sd * 7) / (2.6 + sd * 2.2); const bf = bp - Math.floor(bp); const blink = bf < 0.05 ? Math.sin(bf / 0.05 * Math.PI) : 0;
    const lid = clamp01(Math.max(lidC, blink * (hollow || L.ember ? 0 : 1)));
    // eye direction: follow head-turn intention + small saccades
    const sac = n1(Math.floor(t * 2.3 + sd * 10), sd * 30) * 0.28;
    const ex = clamp01(0.5 + (s.eyeX ?? 0) + (s.headYaw || 0) * 0.4 + sac * 0.6) - 0.5, ey = clamp01(0.5 + (s.headPitch || 0) * -0.5 + n1(Math.floor(t * 1.7 + sd * 3), sd * 31) * 0.08) - 0.5;
    for (const E of this.face.eyes) {
      E.iris.position.set(ex * 0.85, ey * 0.45, 0);
      E.lidP.scale.y = 1; E.lid.scale.y = Math.max(0.02, lid * 1.95); E.lid.position.y = -E.lid.scale.y * 0.5;
      E.lid.visible = lid > 0.02;
      E.brow.position.y = 5.25 + browY; E.brow.rotation.z = browR * -E.s;
    }
    this.mouthMat.map = this.mouthTex[mouth] || this.mouthTex.neutral;
    // ---------- items ----------
    for (const k in this.items) this.items[k].g.visible = false;
    if (hold) {
      const it = this.item(hold); it.g.visible = true;
      const hand = hold === 'lantern' ? la.hand : ra.hand;
      this.root.updateMatrixWorld(true);
      hand.getWorldPosition(it.g.position); this.root.worldToLocal(it.g.position);
      if (it.hang) { it.g.rotation.set((it.tilt ? -it.tilt * 0.5 : 0) + Math.sin(t * 2.2 + sd) * (it.tilt ? 0.03 : 0.08) * (0.3 + speed), 0, (it.tilt ? -it.tilt : 0) + Math.sin(t * 1.7) * (it.tilt ? 0.02 : 0.06) * (0.3 + speed)); }
      else { const q = new THREE.Quaternion(); hand.getWorldQuaternion(q); const rq = new THREE.Quaternion(); this.root.getWorldQuaternion(rq); it.g.quaternion.copy(rq.invert().multiply(q)); if (hold === 'sword') it.g.rotateX(-Math.PI / 2); if (hold === 'torch') it.g.rotateX(-1.3); if (hold === 'staff' || hold === 'pitchfork') it.g.rotateX(-Math.PI / 2 + 0.2); }
      const lit = acts.lit ?? 0;
      if (it.glass) { const fl = 1 + 0.06 * n1(t * 8, sd * 3) + 0.03 * n1(t * 21, sd); it.glass.emissiveIntensity = lit * 2.4 * fl; it.light.intensity = lit * (3.5 + 4.5 * (X?.nightRaw ?? 1)) * fl * (1 + (acts.lift || 0) * 0.25); }
      if (it.torch) { const fl = 1 + 0.12 * n1(t * 9, sd * 3); it.light.intensity = 10 * fl; }
    }
    // ---------- hurt flash ----------
    if (this._hurt !== s.hurt) { for (const m of this.mats) { if (m.emissiveMap) continue; m.emissive.setRGB(1, 0.15, 0.1); m.emissiveIntensity = (s.hurt || 0) * 0.45; } this._hurt = s.hurt; }
  }
  headPos(s) { this.update(s); this.root.updateMatrixWorld(true); const p = V(0, 0, 0); this.face.eyes[0].g.getWorldPosition(p); const q = V(0, 0, 0); this.face.eyes[1].g.getWorldPosition(q); return p.lerp(q, 0.5); }
  emit(t, s, PL, X, camPos) {
    if (this.L.hollow && (X.nightRaw ?? 0) > 0.2) { // faint eye glints
      this.root.updateMatrixWorld(true);
      for (const E of this.face.eyes) { const p = V(0, 0, 0); E.iris.getWorldPosition(p); if (p.distanceTo(camPos) > 40) continue; PL.add.push(p.x, p.y, p.z, 0.55, 1.0, 0.92, 0.09, 0.55 * X.nightRaw, 3); }
    }
    const it = s.hold && this.items[s.hold];
    if (it && it.torch && it.g.visible) { const p = it.flame.clone(); it.g.localToWorld(p); for (let i = 0; i < 18; i++) { const ph = (t * 2 + i / 18) % 1; const id = Math.floor(t * 2 + i / 18) * 37 + i; PL.add.push(p.x + (hr(id, 1) - 0.5) * 0.12, p.y + ph * 0.5, p.z + (hr(id, 2) - 0.5) * 0.12, 2.2, 1.0 - ph * 0.5, 0.25, 0.14 * (1 - ph), 1 - ph, id); } }
  }
}

// ---------------------------------------------------------------- BELLWRIGHT (mossy stone guardian)
export class Bellwright {
  constructor(spec, ctx) {
    this.spec = spec; this.ownFall = false;
    this.root = new THREE.Group(); ctx.scene.add(this.root);
    this.rig = pivot(this.root); this.rig.scale.setScalar(U * (spec.scale ?? 1));
    const stoneC = [128, 126, 118];
    const stone = (f, u, v, fw, fh, R) => {
      const fk = fw * 5 + fh + (f.charCodeAt(1) || 0) * 3;
      const plate = hr(Math.floor(u / 3) * 13 + Math.floor(v / 3) * 7, fk);           // big stone plates
      let c = sh(stoneC, 0.86 + plate * 0.16 + R() * 0.05);
      const edge = (u % 3 < 0.35 && hr(Math.floor(u / 3) + 5, Math.floor(v / 3) + fk) < 0.5) || (v % 3 < 0.35 && hr(Math.floor(v / 3) + 9, Math.floor(u / 3) + fk) < 0.5);
      if (edge) c = sh(stoneC, 0.62);                                                 // seams / cracks
      const ragged = 1.4 + hr(Math.floor(u * 1.5), fk + 77) * 1.6;
      const mossTop = f === 'py' || (f !== 'ny' && v < ragged);
      const patch = hr(Math.floor(u / 2.5) * 31 + Math.floor(v / 2.5) * 3, fk + 11) < 0.1;
      if (mossTop || patch) c = sh([78, 122, 52], 0.8 + R() * 0.3);
      if (!mossTop && hr(Math.floor(u / 2) * 7 + Math.floor(v / 2), fk + 19) > 0.96) c = sh([176, 172, 120], 0.95); // lichen
      return c;
    };
    const P = (w, h, d, seed, o) => part(w, h, d, stone, { seed, res: 1.5, ...o });
    // legs: thigh + shin, thick
    this.legs = [-6, 6].map((x, i) => {
      const hip = pivot(this.rig, x, 22, 0); put(hip, P(9, 11, 9, 1 + i), 0, -5.5, 0);
      const knee = pivot(hip, 0, -11, 0); put(knee, P(10, 11, 10, 3 + i), 0, -5.5, 0.4); put(knee, P(10, 3, 4, 5 + i), 0, -9.5, 5.8);
      return { hip, knee };
    });
    this.hips = pivot(this.rig, 0, 22, 0);
    this.torso = pivot(this.hips, 0, 0, 0);
    put(this.torso, P(18, 6, 12, 10), 0, 3, 0); // pelvis block
    // chest as a frame around the bell cavity
    put(this.torso, P(24, 6, 13, 11), 0, 18, 0);       // upper chest / shoulders bar
    put(this.torso, P(6, 10, 13, 12), -9, 10.5, 0); put(this.torso, P(6, 10, 13, 13), 9, 10.5, 0);
    put(this.torso, P(12, 10, 6, 14), 0, 10.5, -3.5);   // back of the cavity
    put(this.torso, P(13, 2, 13, 15), 0, 6.5, 0);       // cavity floor
    // the bell heart
    const bronze = new THREE.MeshPhongMaterial({ color: 0xa8742c, specular: 0x9a7a40, shininess: 60, emissive: 0xff9a30, emissiveIntensity: 0 });
    this.bronze = bronze;
    this.bellP = pivot(this.torso, 0, 14.8, 1);
    const prof = [[3, 1.2], [4.4, 1.3], [5.2, 1.3], [6, 1.3], [7.2, 1.2], [8.2, 1]]; let yy = 0;
    for (const [w, h] of prof) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), bronze); m.position.y = yy - h / 2; m.castShadow = true; this.bellP.add(m); yy -= h; }
    this.heartLight = new THREE.PointLight(0xffb060, 0, 9, 2); this.heartLight.position.set(0, -3, 3); this.bellP.add(this.heartLight);
    // shoulders, arms, fists
    this.arms = [-1, 1].map((sgn, i) => {
      const sho = pivot(this.torso, sgn * 14.5, 18, 0);
      put(sho, P(10, 9, 11, 20 + i), sgn * 0.5, 0.5, 0);
      put(sho, P(7, 13, 7, 22 + i), 0, -9, 0);
      const elbow = pivot(sho, 0, -15, 0);
      put(elbow, P(8, 12, 8, 24 + i), 0, -6, 0.5);
      const fist = put(elbow, P(10, 8, 10, 26 + i), 0, -15.5, 0.8);
      return { sho, elbow, fist, sgn };
    });
    // head: small, sunk between the shoulders, brow ridge and ember eyes
    this.neck = pivot(this.torso, 0, 21, 2.5);
    this.head = pivot(this.neck);
    put(this.head, P(10, 8, 9, 30), 0, 3.5, 0);
    put(this.head, P(11, 2.2, 3, 31), 0, 6, 4.4);
    const eyeMat = new THREE.MeshLambertMaterial({ color: 0x201810, emissive: 0xffa030, emissiveIntensity: 0 });
    this.eyeMat = eyeMat;
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.3, 0.4), eyeMat); e.position.set(s * 2.4, 4.3, 4.55); this.head.add(e); }
    put(this.head, P(5, 2, 1.5, 32), 0, 1.4, 4.4); // jaw plate
    // moss mantle, vines and tiny flowers
    const mossP = (f, u, v, fw, fh, R) => sh([70, 114, 46], 0.75 + R() * 0.45);
    put(this.torso, part(26, 2, 14, mossP, { seed: 40 }), 0, 21.6, 0); put(this.torso, part(12, 2.5, 10, mossP, { seed: 41 }), 0, 23, -1);
    put(this.head, part(9, 1.5, 8, mossP, { seed: 42 }), 0.5, 8.2, -0.5);
    for (const sgn of [-1, 1]) put(this.arms[sgn < 0 ? 0 : 1].sho, part(10.5, 2, 11.5, mossP, { seed: 43 }), sgn * 0.5, 5.4, 0);
    this.vines = [];
    for (let i = 0; i < 9; i++) { const p = pivot(this.torso, -11 + i * 2.8, 21, (i % 2 ? 6.6 : -6.6)); put(p, part(0.8, 5 + hr(i, 2) * 8, 0.8, mossP, { seed: 50 + i }), 0, -(2.5 + hr(i, 2) * 4), 0); this.vines.push(p); }
    const flowerCols = [[230, 120, 170], [240, 220, 90], [130, 160, 240], [250, 250, 245]];
    for (let i = 0; i < 14; i++) { const c = flowerCols[i % 4]; const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), flat(c)); const sgn = i % 2 ? 1 : -1; m.position.set(sgn * (6 + hr(i, 4) * 6), 22.8 + hr(i, 5) * 0.8, (hr(i, 6) - 0.5) * 11); this.torso.add(m); }
    this.mats = collect(this.root);
    this.h = 3.4;
  }
  update(s, X) {
    this.root.visible = s.visible; if (!s.visible) { this.heartLight.intensity = 0; return; }
    const t = s.t, acts = s.acts || {}, at = s.actT || {}; const A = (k) => acts[k] || 0;
    this.root.position.set(s.x, s.y, s.z); this.root.rotation.set(0, s.yaw, 0);
    const wa = Math.min(1, s.walkAmt), ph = s.phase;
    const J = { rootY: 0, torsoX: 0.08, torsoY: 0, torsoZ: 0, headX: 0, headY: 0, lLegX: 0, rLegX: 0, lKnee: 0, rKnee: 0, lArmX: 0, rArmX: 0, lArmZ: -0.12, rArmZ: 0.12, lElb: -0.25, rElb: -0.25, lArmY: 0, rArmY: 0 };
    const amp = 0.45 * wa; J.lLegX = -amp * Math.sin(ph); J.rLegX = amp * Math.sin(ph);
    J.lKnee = wa * (0.1 + 0.7 * Math.max(0, Math.cos(ph))); J.rKnee = wa * (0.1 + 0.7 * Math.max(0, -Math.cos(ph)));
    J.lArmX = 0.35 * wa * Math.sin(ph); J.rArmX = -0.35 * wa * Math.sin(ph);
    J.torsoZ = 0.05 * wa * Math.sin(ph); J.torsoY = 0.08 * wa * Math.sin(ph);
    J.rootY = -wa * 1.2 * Math.abs(Math.sin(ph)); // heavy: drops onto each step
    const br = Math.sin(t * 0.9); J.torsoX += 0.01 * br;
    const blend = (k, tgt) => { if (k <= 0) return; for (const j in tgt) J[j] = lerp(J[j], tgt[j], k); };
    // dormant: kneeling on one knee, slumped, head bowed, a fist resting on the ground
    if (A('kneel')) blend(A('kneel'), { rootY: -11, lLegX: -1.45, lKnee: 1.5, rLegX: 0.35, rKnee: 1.95, torsoX: 0.42, headX: 0.3, lArmX: -0.55, lElb: -0.9, rArmX: 0.15, rElb: -0.15, rArmZ: 0.3, lArmZ: -0.1 });
    if (A('rise')) { const p = at.rise; const sh_ = Math.sin(p * 40) * 0.02 * (1 - clamp01(p / 2.5)); blend(A('rise'), { torsoZ: sh_, headX: -0.25 }); }
    if (A('roar')) blend(A('roar'), { headX: -0.5, torsoX: -0.2, lArmZ: -0.7, rArmZ: 0.7, lArmX: -0.6, rArmX: -0.6, lElb: -1.2, rElb: -1.2 });
    if (A('smash')) { const p = at.smash; const up = p < 0.55 ? ease(p / 0.55) : 1 - ease((p - 0.55) / 0.18); blend(A('smash'), { lArmX: lerp(-0.4, -2.9, up), rArmX: lerp(-0.4, -2.9, up), lElb: lerp(-0.3, -0.5, up), rElb: lerp(-0.3, -0.5, up), torsoX: lerp(0.65, -0.25, up), headX: lerp(0.3, -0.3, up), rootY: lerp(-3, 0, up), lLegX: -0.3, rLegX: 0.35, lKnee: lerp(0.6, 0.1, up) }); }
    if (A('swipe')) { const p = at.swipe; const k = p < 0.4 ? ease(p / 0.4) : 1; const sw = p < 0.4 ? 0 : ease((p - 0.4) / 0.25); blend(A('swipe'), { rArmX: lerp(-0.4, -1.4, k), rArmZ: lerp(0.12, 1.1, k) - sw * 1.6, rArmY: -0.4 + sw * 1.6, rElb: -0.3, torsoY: lerp(0.4, -0.6, sw), torsoX: 0.25 }); }
    if (A('shield')) blend(A('shield'), { lArmX: -1.6, lArmY: 0.9, lElb: -1.3, rArmX: -1.5, rArmY: -0.9, rElb: -1.3, torsoX: 0.3, rootY: -2 });
    if (A('look')) blend(A('look'), { headX: -0.3 });
    if (A('nod')) blend(A('nod'), { headX: 0.3 * Math.sin(at.nod * 4) + 0.2 });
    J.headY += s.headYaw || 0; J.headX += s.headPitch || 0;
    this.rig.position.y = J.rootY * U;
    this.torso.rotation.set(J.torsoX, J.torsoY, J.torsoZ);
    this.head.rotation.set(J.headX, J.headY, 0);
    const [lg, rg] = this.legs; lg.hip.rotation.x = J.lLegX; rg.hip.rotation.x = J.rLegX; lg.knee.rotation.x = J.lKnee; rg.knee.rotation.x = J.rKnee;
    const [la, ra] = this.arms; la.sho.rotation.set(J.lArmX, J.lArmY, J.lArmZ); ra.sho.rotation.set(J.rArmX, J.rArmY, J.rArmZ); la.elbow.rotation.x = J.lElb; ra.elbow.rotation.x = J.rElb;
    for (let i = 0; i < this.vines.length; i++) this.vines[i].rotation.set(Math.sin(t * 1.3 + i) * 0.08 + wa * 0.2 * Math.sin(ph + i), 0, Math.sin(t * 0.9 + i * 2) * 0.06);
    // eyes ignite with the 'eyes' act; the bell heart glows and swings when it 'rings'
    const eyes = A('eyes'); const ring = A('ring');
    this.eyeMat.emissiveIntensity = eyes * (3.2 + 0.4 * n1(t * 6, 3)) + A('flare') * 4;
    this.bronze.emissiveIntensity = 0.05 * eyes + ring * 0.5 * (0.6 + 0.4 * Math.abs(Math.sin(at.ring * Math.PI / 0.8 || 0))) + A('flare') * 0.6;
    this.heartLight.intensity = (eyes * 0.8 + ring * 1.6 + A('flare') * 4) * (1 + 0.1 * n1(t * 5, 9));
    this.bellP.rotation.x = Math.sin((at.ring || 0) * 2 * Math.PI / 0.8) * 0.25 * ring + wa * 0.06 * Math.sin(ph * 2);
  }
  headPos(s) { this.update(s); this.root.updateMatrixWorld(true); const p = V(0, 4 * U * 16 / 16, 0); return this.head.localToWorld(V(0, 4.3, 4)); }
  emit(t, s, PL, X, camPos) {
    const acts = s.acts || {}, at = s.actT || {};
    // stone dust + moss bits shaken loose as it rises
    if (acts.rise) {
      const p = at.rise; if (p < 4) for (let i = 0; i < 160; i++) {
        const st = hr(i, 801) * 2.5, age = p - st; if (age < 0 || age > 1.6) continue;
        const a = hr(i, 802) * Math.PI * 2, r = 0.6 + hr(i, 803) * 1.2;
        const y0 = s.y + 0.5 + hr(i, 804) * 2.6;
        const u = age / 1.6;
        if (i % 3) PL.smoke.push(s.x + Math.cos(a) * (r + age * 0.6), y0 - age * 0.6 + age * age * 0.2, s.z + Math.sin(a) * (r + age * 0.6), 0.36, 0.34, 0.3, 0.2 + u * 0.45, (1 - u) * 0.3 * acts.rise, i);
        else PL.pix.push(s.x + Math.cos(a) * r * (1 + age), y0 + 1.2 * age - 6 * age * age, s.z + Math.sin(a) * r * (1 + age), i % 2 ? 0.35 : 0.45, i % 2 ? 0.5 : 0.44, i % 2 ? 0.25 : 0.4, 0.08, 1 - u, i);
      }
    }
    // ground shockwave when a smash lands (impact ~0.73 s into the act)
    if (acts.smash !== undefined && at.smash > 0.7 && at.smash < 2.6) {
      const a = at.smash - 0.72; this.root.updateMatrixWorld(true);
      const f = V(Math.sin(s.yaw), 0, Math.cos(s.yaw)); const c = V(s.x, s.y, s.z).addScaledVector(f, 2.6);
      for (let i = 0; i < 220; i++) { const ang = hr(i, 811) * Math.PI * 2, sp = 3 + hr(i, 812) * 5; const r = sp * (1 - Math.exp(-a * 2.5)) / 2.5 + 0.4; const u = a / 1.9;
        PL.smoke.push(c.x + Math.cos(ang) * r, c.y + 0.15 + hr(i, 813) * 0.6 + a * 0.3, c.z + Math.sin(ang) * r, 0.42, 0.4, 0.35, 0.3 + u * 0.7, (1 - u) * 0.45, i); }
      for (let i = 0; i < 90; i++) { const v = V(hr(i, 821) - 0.5, 0.6 + hr(i, 822), hr(i, 823) - 0.5).normalize().multiplyScalar(4 + hr(i, 824) * 5); const y = c.y + v.y * a - 9 * a * a; if (y < c.y - 0.2) continue;
        const col = i % 3 ? [0.42, 0.4, 0.38] : [0.3, 0.45, 0.22]; PL.pix.push(c.x + v.x * a, y, c.z + v.z * a, col[0], col[1], col[2], 0.1, 1, i); }
    }
    // ember motes from the eyes once awake
    if ((acts.eyes || 0) > 0.3) {
      this.root.updateMatrixWorld(true);
      const e = this.head.localToWorld(V(0, 4.3, 4.6));
      if (e.distanceTo(camPos) < 40) for (let i = 0; i < 10; i++) { const ph = (t * 1.2 + i / 10) % 1; const id = Math.floor(t * 1.2 + i / 10) * 17 + i; PL.add.push(e.x + (hr(id, 1) - 0.5) * 0.5, e.y + ph * 0.5, e.z + (hr(id, 2) - 0.5) * 0.3, 1.4, 0.7, 0.2, 0.06 * (1 - ph), acts.eyes * (1 - ph) * 0.8, id); }
    }
  }
}

// ---------------------------------------------------------------- animals
export class Sheep {
  constructor(spec, ctx) {
    this.spec = spec; this.root = new THREE.Group(); ctx.scene.add(this.root);
    this.rig = pivot(this.root); this.rig.scale.setScalar(U * (spec.scale ?? 1)); this.seed = hr(spec.id.length * 7 + spec.id.charCodeAt(spec.id.length - 1), 3);
    const wool = spec.wool || [236, 230, 214];
    const wp = (f, u, v, fw, fh, R) => sh(wool, 0.86 + R() * 0.2 - ((Math.floor(u * 1.4) + Math.floor(v * 1.4)) % 2) * 0.05);
    const face = [70, 58, 50];
    this.legs = [[-2.5, 4.5], [2.5, 4.5], [-2.5, -4.5], [2.5, -4.5]].map(([x, z], i) => { const p = pivot(this.rig, x, 7, z); put(p, part(2.6, 7, 2.6, (f, u, v, fw, fh, R) => (v < 2 ? wp(f, u, v, fw, fh, R) : sh(face, 0.9 + R() * 0.2)), { seed: 200 + i }), 0, -3.5, 0); return p; });
    this.body = pivot(this.rig, 0, 7, 0);
    put(this.body, part(9, 8, 13, wp, { seed: 210 }), 0, 4.5, 0);
    this.head = pivot(this.body, 0, 7, 6.5);
    put(this.head, part(6, 5.6, 5.8, wp, { seed: 211 }), 0, 1.2, 0.2);
    put(this.head, part(5, 4.6, 3.8, (f, u, v) => (f === 'pz' && v > 1.2 && v < 2.2 && (Math.abs(u - 1) < 0.5 || Math.abs(u - 4) < 0.5) ? [20, 18, 16] : f === 'pz' && v > 3.4 && Math.abs(u - 2.5) < 0.6 ? [40, 30, 28] : sh(face, 1)), { seed: 212 }), 0, 0.2, 3.6);
    this.ears = [-1, 1].map((s) => { const p = pivot(this.head, s * 3, 1.6, 1.8); put(p, part(2.4, 1, 1.4, solid(face)), s * 1.1, 0, 0); return p; });
    this.mats = collect(this.root); this.h = 1.0;
  }
  update(s) {
    this.root.visible = s.visible; if (!s.visible) return;
    const t = s.t; this.root.position.set(s.x, s.y, s.z); this.root.rotation.y = s.yaw;
    const a = Math.sin(s.phase) * 0.6 * Math.min(1, s.walkAmt);
    this.legs[0].rotation.x = a; this.legs[3].rotation.x = a; this.legs[1].rotation.x = -a; this.legs[2].rotation.x = -a;
    const graze = (s.acts?.graze || 0); const chew = Math.sin(t * 9) * 0.06 * graze;
    this.head.rotation.x = lerp(0.1 * Math.sin(t * 0.7 + this.seed * 9), 1.05, graze) + chew + (s.headPitch || 0);
    this.head.rotation.y = (s.headYaw || 0) + 0.15 * Math.sin(t * 0.4 + this.seed * 4) * (1 - graze);
    this.body.position.y = 7 + Math.abs(Math.sin(s.phase)) * 0.5 * s.walkAmt + Math.sin(t * 1.8 + this.seed) * 0.08;
    const tw = Math.pow(Math.max(0, Math.sin(t * 1.3 + this.seed * 17)), 40); this.ears.forEach((e, i) => { e.rotation.z = (i ? -1 : 1) * (0.3 + tw * 0.4); });
  }
}
export class Chicken {
  constructor(spec, ctx) {
    this.spec = spec; this.root = new THREE.Group(); ctx.scene.add(this.root);
    this.rig = pivot(this.root); this.rig.scale.setScalar(U * (spec.scale ?? 1)); this.seed = hr(spec.id.length * 13 + spec.id.charCodeAt(spec.id.length - 1), 5);
    const fc = spec.feathers || [240, 236, 226];
    const fp = (f, u, v, fw, fh, R) => sh(fc, 0.88 + R() * 0.16);
    const leg = [230, 170, 50];
    this.legs = [-1.2, 1.2].map((x) => { const p = pivot(this.rig, x, 3.5, 0); put(p, part(0.7, 3.5, 0.7, solid(leg)), 0, -1.75, 0); put(p, part(1.6, 0.5, 2, solid(leg)), 0, -3.3, 0.5); return p; });
    this.body = pivot(this.rig, 0, 3.5, 0);
    put(this.body, part(5, 4.4, 6, fp, { seed: 300 }), 0, 2.4, 0);
    put(this.body, part(4, 3, 1.6, fp, { seed: 301 }), 0, 4.4, -3.4); // tail
    this.wings = [-1, 1].map((s) => { const p = pivot(this.body, s * 2.6, 3.8, 0); put(p, part(0.6, 3, 4.4, (f, u, v, fw, fh, R) => sh(fc, 0.8 + R() * 0.12)), 0, -1.4, 0); return p; });
    this.head = pivot(this.body, 0, 4.4, 2.4);
    put(this.head, part(3, 4, 3, fp, { seed: 302 }), 0, 2, 0.6);
    put(this.head, part(1.6, 0.9, 1.4, solid([236, 170, 40])), 0, 2.4, 2.6);
    put(this.head, part(1.2, 1.6, 0.8, solid([200, 40, 36])), 0, 1.2, 2.3);
    put(this.head, part(0.9, 1.4, 2.4, solid([210, 40, 36])), 0, 4.5, 0.6);
    for (const s of [-1, 1]) put(this.head, part(0.2, 0.7, 0.7, solid([16, 14, 12])), s * 1.55, 2.9, 1.3);
    this.mats = collect(this.root); this.h = 0.6;
  }
  update(s) {
    this.root.visible = s.visible; if (!s.visible) return;
    const t = s.t; this.root.position.set(s.x, s.y, s.z); this.root.rotation.y = s.yaw;
    const a = Math.sin(s.phase) * 0.8 * Math.min(1, s.walkAmt); this.legs[0].rotation.x = a; this.legs[1].rotation.x = -a;
    const peck = s.acts?.peck || 0; const pp = Math.pow(Math.max(0, Math.sin(t * 5 + this.seed * 20)), 6);
    this.head.position.z = 2.4 + Math.sin(s.phase * 2) * 0.6 * s.walkAmt;
    this.head.rotation.x = peck * (0.3 + pp * 1.1) + (s.headPitch || 0);
    this.head.rotation.y = (s.headYaw || 0) + (1 - peck) * 0.5 * Math.sign(Math.sin(t * 0.8 + this.seed * 9)) * Math.pow(Math.abs(Math.sin(t * 0.8 + this.seed * 9)), 0.2) * 0.5;
    this.body.rotation.x = peck * 0.25 * pp;
    const flap = s.acts?.flap || 0; this.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * flap * (0.4 + 0.6 * Math.abs(Math.sin(t * 22))); });
  }
}

// registry: types the actors module knows the size/gait of, and rig factories
export const VALE_TYPES = {
  rook: { height: 1.95, stride: 1.55, step: 'boot_step' }, mara: { height: 1.95, stride: 1.5, step: 'boot_step' },
  villager: { height: 1.9, stride: 1.4, step: 'soft_step' }, hollow: { height: 1.75, stride: 1.1, step: 'hollow_step' },
  bellwright: { height: 3.5, stride: 2.6, step: 'golem_step' }, sheep: { height: 1.0, stride: 1.0, step: 'none' }, chicken: { height: 0.6, stride: 0.45, step: 'none' },
};
export const RIGS = {
  rook: (spec, ctx) => new Humanoid({ look: 'rook', ...spec }, ctx),
  mara: (spec, ctx) => new Humanoid({ look: 'mara', ...spec }, ctx),
  villager: (spec, ctx) => new Humanoid(spec, ctx),
  hollow: (spec, ctx) => new Humanoid({ look: 'hollow', ...spec }, ctx),
  bellwright: (spec, ctx) => new Bellwright(spec, ctx),
  sheep: (spec, ctx) => new Sheep(spec, ctx),
  chicken: (spec, ctx) => new Chicken(spec, ctx),
};
