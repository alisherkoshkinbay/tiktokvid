// Voxel world: generation, chunk meshing with face culling + ambient occlusion, modifications.
import * as THREE from 'three';
import { B, mulberry, tilesFor, tileUV, isOpaque, isCross, isCutout, isSolid, isGlow } from './blocks.js';

export const W = { X0: -96, Z0: -96, SX: 192, SZ: 192, SY: 64, CH: 16 };

function hash2(x, z, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export function vnoise(x, z, s) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi, s), b = hash2(xi + 1, zi, s), c = hash2(xi, zi + 1, s), d = hash2(xi + 1, zi + 1, s);
  const ab = a + (b - a) * u, cd = c + (d - c) * u;
  return ab + (cd - ab) * v;
}
export function fbm(x, z, s, o = 4) {
  let f = 0, a = 0.5, fr = 1, n = 0;
  for (let i = 0; i < o; i++) { f += a * vnoise(x * fr, z * fr, s + i * 17); n += a; a *= 0.5; fr *= 2; }
  return f / n;
}
export const smooth = (e0, e1, x) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

export const POND = [-22, 18];
export const ARROW_TREE = [15, -10];
export const H0 = 20;

function distSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az; const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}

export function heightAt(x, z) {
  const r = Math.hypot(x, z);
  const n = fbm(x / 26, z / 26, 1) * 2 - 1;
  const amp = 1.1 + 11 * smooth(16, 70, r);
  let h = H0 + n * amp;
  const m = fbm(x / 30 + 50, z / 30, 7);
  const dirW = smooth(-0.2, 0.6, (-x - z) / (r + 1e-3)); // mountains to the north-west
  h += Math.max(0, m - 0.42) * 70 * smooth(34, 85, r) * (0.35 + 0.65 * dirW);
  const pd = Math.hypot(x - POND[0], z - POND[1]);
  h -= 4.2 * (1 - smooth(2, 9.5, pd));
  h = H0 + (h - H0) * smooth(8.5, 14, r);
  return Math.round(h);
}

export class World {
  constructor() {
    this.data = new Uint8Array(W.SX * W.SY * W.SZ);
    this.trees = [];
  }
  inb(x, y, z) { return x >= W.X0 && x < W.X0 + W.SX && z >= W.Z0 && z < W.Z0 + W.SZ && y >= 0 && y < W.SY; }
  idx(x, y, z) { return ((x - W.X0) * W.SZ + (z - W.Z0)) * W.SY + y; }
  get(x, y, z) { return this.inb(x, y, z) ? this.data[this.idx(x, y, z)] : (y < 18 ? B.STONE : 0); }
  set(x, y, z, v) { if (this.inb(x, y, z)) this.data[this.idx(x, y, z)] = v; }
  top(x, z, below = W.SY - 1) { // y of highest solid block at or below `below`
    x = Math.floor(x); z = Math.floor(z);
    for (let y = Math.min(below, W.SY - 1); y >= 0; y--) { const b = this.get(x, y, z); if (isSolid(b) && b !== B.LEAVES && b !== B.PINE) return y; }
    return 0;
  }
  clone() { const w = new World(); w.data.set(this.data); w.trees = this.trees; return w; }

  generate(opts = {}) {
    const R = mulberry(777);
    const clearSegs = opts.clearSegs || [], forced = opts.forcedTrees || [];
    const hm = new Int16Array(W.SX * W.SZ);
    for (let x = W.X0; x < W.X0 + W.SX; x++) for (let z = W.Z0; z < W.Z0 + W.SZ; z++) {
      const h = heightAt(x, z);
      hm[(x - W.X0) * W.SZ + (z - W.Z0)] = h;
      const pd = Math.hypot(x - POND[0], z - POND[1]);
      const sandy = pd < 10.5 && h <= H0;
      for (let y = Math.max(0, h - 7); y <= h; y++) {
        let b = B.STONE;
        if (y === h) b = h >= 36 ? B.STONE : sandy ? B.SAND : B.GRASS;
        else if (y >= h - 3) b = h >= 36 ? B.STONE : sandy ? B.SAND : B.DIRT;
        else if (R() < 0.04) b = B.COAL;
        this.set(x, y, z, b);
      }
      if (pd < 10.5) for (let y = h + 1; y <= 19; y++) this.set(x, y, z, B.WATER);
    }
    const H = (x, z) => hm[(x - W.X0) * W.SZ + (z - W.Z0)];
    // trees
    const trees = [];
    const ok = (x, z) => {
      const r = Math.hypot(x, z);
      if (r < 11.5) return false;
      if (Math.hypot(x - POND[0], z - POND[1]) < 12) return false;
      if (distSeg(x, z, 18, 17, 4.8, 1.2) < 3.5) return false; // creeper path
      if (distSeg(x, z, -14, -16, -7, -6.5) < 2.2 && z > -13) return false; // skeleton path
      if (Math.hypot(x - 8, z - 6) < 4 || Math.hypot(x - 7, z + 7) < 5 || Math.hypot(x + 9.5, z + 6) < 4.5 || Math.hypot(x + 5, z + 6) < 3) return false;
      if (distSeg(x, z, -7, -6.5, 15, -9.5) < 1.8) return false; // arrow line
      if (distSeg(x, z, -7, -6.5, 1, -1) < 2) return false;
      if (H(x, z) >= 34) return false;
      for (const [ax, az, bx, bz, w] of clearSegs) if (distSeg(x, z, ax, az, bx, bz) < w) return false;
      for (const t of trees) if (Math.hypot(t[0] - x, t[1] - z) < 3.2) return false;
      return true;
    };
    trees.push([ARROW_TREE[0], ARROW_TREE[1]]);
    for (const f of forced) trees.push(f);
    for (let x = W.X0 + 3; x < W.X0 + W.SX - 3; x++) for (let z = W.Z0 + 3; z < W.Z0 + W.SZ - 3; z++) {
      const forest = x < -5 && z < -4;
      const p = forest ? 0.075 : (x > 25 && z < -20 ? 0.03 : 0.01);
      if (R() < p && ok(x, z) && this.get(x, H(x, z), z) === B.GRASS) trees.push([x, z]);
    }
    for (const [x, z] of trees) this.tree(x, H(x, z), z, R, x === ARROW_TREE[0] && z === ARROW_TREE[1]);
    this.trees = trees.map(([x, z]) => [x, H(x, z), z]);
    // plants
    for (let x = W.X0; x < W.X0 + W.SX; x++) for (let z = W.Z0; z < W.Z0 + W.SZ; z++) {
      const h = H(x, z);
      if (this.get(x, h, z) !== B.GRASS || this.get(x, h + 1, z) !== 0) continue;
      const r = Math.hypot(x, z);
      if (r < 5.5) continue;
      const dens = 0.16 + 0.22 * fbm(x / 9, z / 9, 33);
      const q = R();
      if (q < dens) this.set(x, h + 1, z, B.TGRASS);
      else if (q < dens + 0.018) this.set(x, h + 1, z, B.POPPY);
      else if (q < dens + 0.034) this.set(x, h + 1, z, B.DANDE);
    }
    this.cabin();
    this.hm = hm;
  }

  tree(x, h, z, R, tall) {
    const th = tall ? 6 : 4 + Math.floor(R() * 2.6);
    for (let y = h + 1; y <= h + th; y++) this.set(x, y, z, B.LOG);
    this.set(x, h + 1, z, B.LOG);
    const put = (a, y, c) => { const b = this.get(a, y, c); if (b === 0 || isCross(b)) this.set(a, y, c, B.LEAVES); };
    for (const dy of [th - 2, th - 1]) for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
      if (Math.abs(dx) === 2 && Math.abs(dz) === 2 && R() < 0.6) continue;
      put(x + dx, h + 1 + dy, z + dz);
    }
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      if (Math.abs(dx) === 1 && Math.abs(dz) === 1 && R() < 0.5) continue;
      put(x + dx, h + 1 + th, z + dz);
    }
    put(x, h + 2 + th, z); put(x + 1, h + 2 + th, z); put(x - 1, h + 2 + th, z); put(x, h + 2 + th, z + 1); put(x, h + 2 + th, z - 1);
  }

  cabin() {
    for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) for (let y = 21; y < 34; y++) this.set(x, y, z, 0);
    for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) this.set(x, 20, z, B.COBBLE);
    for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) {
      const edge = Math.abs(x) === 3 || Math.abs(z) === 3;
      if (!edge) continue;
      const corner = Math.abs(x) === 3 && Math.abs(z) === 3;
      for (let y = 21; y <= 23; y++) this.set(x, y, z, corner ? B.LOG : B.PLANKS);
    }
    this.set(0, 21, 3, B.DOORB); this.set(0, 22, 3, B.DOORT);
    for (const [x, z] of [[3, -1], [3, 1], [-3, -1], [-3, 1], [-1, -3], [1, -3], [-2, 3], [2, 3]]) this.set(x, 22, z, B.GLASS);
    for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) this.set(x, 24, z, Math.abs(x) === 4 || Math.abs(z) === 4 ? B.DARK : B.PLANKS);
    for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) this.set(x, 25, z, B.DARK);
    for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) this.set(x, 26, z, B.DARK);
    for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) this.set(x, 27, z, B.DARK);
    this.set(-2, 21, -2, B.CRAFT); this.set(-1, 21, -2, B.FURN);
    // little path of gravel to door
    for (let z = 4; z <= 8; z++) { if (this.get(0, 21, z) !== 0) this.set(0, 21, z, 0); this.set(0, 20, z, B.GRAVEL); }
  }
}

// ---------------- meshing ----------------
const FACES = [
  { n: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
  { n: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { n: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
];
const AO = [0.5, 0.66, 0.82, 1.0];

class Buf {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; this.v = 0; }
  geom() {
    if (!this.i.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    return g;
  }
}

export function buildChunk(world, cx, cz) {
  const bufs = { opaque: new Buf(), cutout: new Buf(), water: new Buf(), glow: new Buf() };
  const x0 = cx * W.CH, z0 = cz * W.CH;
  const occ = (x, y, z) => (isOpaque(world.get(x, y, z)) ? 1 : 0);
  for (let x = x0; x < x0 + W.CH; x++) for (let z = z0; z < z0 + W.CH; z++) for (let y = 1; y < W.SY; y++) {
    const id = world.get(x, y, z);
    if (!id) continue;
    if (isCross(id)) {
      const b = bufs.cutout; const t = tilesFor(id)[0]; const [u0, v0, u1, v1] = tileUV(t);
      const hsh = hash2(x, z, 91); const ox = (hsh - 0.5) * 0.3, oz = (hash2(z, x, 92) - 0.5) * 0.3;
      const s = 0.45, hgt = id === B.TGRASS ? 0.85 + hsh * 0.3 : 1.0;
      for (const [dx, dz] of [[1, 1], [1, -1]]) {
        const cxp = x + 0.5 + ox, czp = z + 0.5 + oz;
        const pts = [[cxp - dx * s, y, czp - dz * s], [cxp + dx * s, y, czp + dz * s], [cxp + dx * s, y + hgt, czp + dz * s], [cxp - dx * s, y + hgt, czp - dz * s]];
        const uvs = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
        for (let k = 0; k < 4; k++) { b.p.push(...pts[k]); b.n.push(0, 1, 0); b.uv.push(...uvs[k]); const g = k < 2 ? 0.75 : 1.0; b.c.push(g, g, g); }
        b.i.push(b.v, b.v + 1, b.v + 2, b.v, b.v + 2, b.v + 3); b.v += 4;
      }
      continue;
    }
    const tiles = tilesFor(id);
    const water = id === B.WATER;
    const b = water ? bufs.water : isCutout(id) ? bufs.cutout : isGlow(id) ? bufs.glow : bufs.opaque;
    for (let f = 0; f < 6; f++) {
      const F = FACES[f];
      const nx = x + F.n[0], ny = y + F.n[1], nz = z + F.n[2];
      const nb = world.get(nx, ny, nz);
      if (isOpaque(nb)) continue;
      if (nb === id && (id === B.WATER || id === B.GLASS || id === B.LEAVES || id === B.PINE)) continue;
      if (water && f !== 2 && nb !== 0 && !isCross(nb)) continue;
      if (f === 3 && y <= 1) continue;
      const [u0, v0, u1, v1] = tileUV(tiles[f]);
      const uvs = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
      const ax = [0, 1, 2].filter((a) => F.n[a] === 0);
      const aos = [];
      for (let k = 0; k < 4; k++) {
        const c = F.c[k];
        let px = x + c[0], py = y + c[1], pz = z + c[2];
        if (water && c[1] === 1 && world.get(x, y + 1, z) !== B.WATER) py -= 0.125;
        b.p.push(px, py, pz); b.n.push(...F.n); b.uv.push(...uvs[k]);
        let ao = 3;
        if (!water && !isCutout(id)) {
          const base = [nx, ny, nz];
          const d1 = [0, 0, 0], d2 = [0, 0, 0];
          d1[ax[0]] = c[ax[0]] * 2 - 1; d2[ax[1]] = c[ax[1]] * 2 - 1;
          const s1 = occ(base[0] + d1[0], base[1] + d1[1], base[2] + d1[2]);
          const s2 = occ(base[0] + d2[0], base[1] + d2[1], base[2] + d2[2]);
          const cc = occ(base[0] + d1[0] + d2[0], base[1] + d1[1] + d2[1], base[2] + d1[2] + d2[2]);
          ao = s1 && s2 ? 0 : 3 - (s1 + s2 + cc);
        }
        aos.push(ao);
        const sh = AO[ao];
        b.c.push(sh, sh, sh);
      }
      const v = b.v;
      if (aos[0] + aos[2] < aos[1] + aos[3]) b.i.push(v + 1, v + 2, v + 3, v + 1, v + 3, v);
      else b.i.push(v, v + 1, v + 2, v, v + 2, v + 3);
      b.v += 4;
    }
  }
  return { opaque: bufs.opaque.geom(), cutout: bufs.cutout.geom(), water: bufs.water.geom(), glow: bufs.glow.geom() };
}

export class WorldRenderer {
  constructor(scene, mats) {
    this.scene = scene; this.mats = mats; this.meshes = new Map();
    this.group = new THREE.Group(); scene.add(this.group);
  }
  buildAll(world) { for (let cx = W.X0 / W.CH; cx < (W.X0 + W.SX) / W.CH; cx++) for (let cz = W.Z0 / W.CH; cz < (W.Z0 + W.SZ) / W.CH; cz++) this.rebuild(world, cx, cz); }
  rebuild(world, cx, cz) {
    const key = cx + ',' + cz;
    const old = this.meshes.get(key);
    if (old) for (const m of old) { this.group.remove(m); m.geometry.dispose(); }
    const g = buildChunk(world, cx, cz);
    const list = [];
    for (const k of ['opaque', 'cutout', 'water', 'glow']) {
      if (!g[k]) continue;
      const m = new THREE.Mesh(g[k], this.mats[k] || this.mats.opaque);
      m.castShadow = k !== 'water'; m.receiveShadow = true;
      if (k === 'water') m.renderOrder = 2;
      this.group.add(m); list.push(m);
    }
    this.meshes.set(key, list);
  }
  rebuildAround(world, blocks) {
    const set = new Set();
    for (const [x, , z] of blocks) for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) set.add(Math.floor((x + dx) / W.CH) + ',' + Math.floor((z + dz) / W.CH));
    for (const k of set) { const [cx, cz] = k.split(',').map(Number); this.rebuild(world, cx, cz); }
  }
}
