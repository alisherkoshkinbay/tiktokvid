// Tiny voxel ray caster for the mock world: renders what the cinematic camera would frame (composition check only).
import fs from 'fs';
const COL = {
  grass_block: [96, 160, 64], dirt: [134, 96, 67], coarse_dirt: [119, 85, 59], podzol: [91, 63, 30], grass_path: [148, 124, 76], sand: [219, 207, 163],
  stone: [125, 125, 125], mossy_cobblestone: [100, 118, 90], water: [48, 92, 190], jungle_log: [85, 67, 25], jungle_leaves: [48, 124, 30],
  jungle_planks: [160, 115, 80], jungle_slab: [160, 115, 80], jungle_fence: [150, 105, 72], glass_pane: [190, 220, 230], web: [230, 230, 230],
  moss_carpet: [89, 110, 45], short_grass: [110, 170, 70], tall_grass: [110, 170, 70], fern: [90, 150, 60], large_fern: [90, 150, 60], bamboo: [120, 160, 50],
  vine: [60, 120, 30], barrel: [130, 95, 55], chest: [160, 110, 40], lantern: [240, 200, 100], bell: [230, 190, 60], campfire: [90, 70, 50],
  stone_bricks: [122, 121, 122], mossy_stone_bricks: [105, 120, 95], cracked_stone_bricks: [115, 114, 115], chiseled_stone_bricks: [130, 130, 130],
  polished_blackstone_bricks: [48, 42, 49], crying_obsidian: [90, 20, 160], chiseled_tuff: [110, 115, 105], sea_lantern: [210, 240, 235],
  deepslate_tiles: [55, 55, 58], polished_deepslate: [72, 72, 75], polished_blackstone_brick_slab: [48, 42, 49], dark_prismarine: [50, 90, 75],
  prismarine: [100, 160, 150], obsidian: [20, 15, 30], sculk: [12, 40, 50], redstone_lamp: [120, 70, 40], redstone_block: [170, 25, 10],
  flower_pot: [120, 60, 40], crafting_table: [140, 100, 60], lectern: [150, 110, 70], decorated_pot: [150, 80, 60], gravel: [130, 125, 120],
};
const LIT = new Set(['sea_lantern', 'lantern', 'crying_obsidian']);
const SKIP = /air|light_block/;
export function render(file, cam, blockAt, ents, { w = 256, h = 144, fov = 70, glow = false, sky = [150, 190, 230] } = {}) {
  const o = cam.location, f = cam.facingLocation;
  let dx = f.x - o.x, dy = f.y - o.y, dz = f.z - o.z; const dl = Math.hypot(dx, dy, dz); dx /= dl; dy /= dl; dz /= dl;
  let rx = -dz, rz = dx; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl;           // right
  const ux = -rz * dy, uy = rz * dx - rx * dz, uz = rx * dy;                                 // up = right × fwd
  const t = Math.tan(fov * Math.PI / 360);
  const px = Buffer.alloc(w * h * 3);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const sx = (2 * (i + 0.5) / w - 1) * t * w / h, sy = (1 - 2 * (j + 0.5) / h) * t;
    let vx = dx + rx * sx + ux * sy, vy = dy + uy * sy, vz = dz + rz * sx + uz * sy; const vl = Math.hypot(vx, vy, vz); vx /= vl; vy /= vl; vz /= vl;
    let c = trace(o, vx, vy, vz, blockAt, ents, sky, glow);
    const k = (j * w + i) * 3; px[k] = c[0]; px[k + 1] = c[1]; px[k + 2] = c[2];
  }
  fs.writeFileSync(file, Buffer.concat([Buffer.from(`P6 ${w} ${h} 255\n`), px]));
}
function trace(o, vx, vy, vz, blockAt, ents, sky, glow) {
  // entities first (boxes): nearest hit distance
  let eHit = Infinity, eCol;
  for (const e of ents) {
    const [hw, hh, col] = e.box, l = e.location;
    const t = box(o, vx, vy, vz, l.x - hw, l.y, l.z - hw, l.x + hw, l.y + hh, l.z + hw);
    if (t < eHit) { eHit = t; eCol = col; }
  }
  let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z);
  const sx = Math.sign(vx), sy = Math.sign(vy), sz = Math.sign(vz);
  const tdx = Math.abs(1 / vx), tdy = Math.abs(1 / vy), tdz = Math.abs(1 / vz);
  let tx = (sx > 0 ? x + 1 - o.x : o.x - x) * tdx, ty = (sy > 0 ? y + 1 - o.y : o.y - y) * tdy, tz = (sz > 0 ? z + 1 - o.z : o.z - z) * tdz;
  let t = 0, face = 1, waterT = -1;
  for (let n = 0; n < 700 && t < 220; n++) {
    if (t > eHit) return shade(eCol, 1, eHit, sky, 0);
    const b = blockAt(x, y, z);
    if (b === 'water' && waterT < 0) waterT = t;
    if (!SKIP.test(b) && b !== 'water') {
      let c = COL[b] || [200, 0, 200];
      if (glow && !LIT.has(b) && !/lamp|redstone/.test(b)) c = c.map(q => q * 0.55);
      if (glow && LIT.has(b)) c = c.map(q => Math.min(255, q * 1.2));
      const s = shade(c, face, t, sky, LIT.has(b) ? 1 : 0);
      return waterT >= 0 ? mix(s, [48, 92, 190], Math.min(0.85, 0.45 + (t - waterT) * 0.12)) : s;
    }
    if (tx < ty && tx < tz) { t = tx; tx += tdx; x += sx; face = 0.8; } else if (ty < tz) { t = ty; ty += tdy; y += sy; face = sy < 0 ? 1 : 0.5; } else { t = tz; tz += tdz; z += sz; face = 0.65; }
  }
  if (eHit < Infinity) return shade(eCol, 1, eHit, sky, 0);
  return waterT >= 0 ? [48, 92, 190] : sky;
}
const mix = (a, b, k) => a.map((q, i) => Math.round(q * (1 - k) + b[i] * k));
function shade(c, face, t, sky, lit) { const s = lit ? 1 : face; return mix(c.map(q => q * s), sky, Math.min(0.9, Math.max(0, (t - 60) / 170))); }
function box(o, vx, vy, vz, x0, y0, z0, x1, y1, z1) {
  let tmin = 0, tmax = 1e9;
  for (const [p, v, a, b] of [[o.x, vx, x0, x1], [o.y, vy, y0, y1], [o.z, vz, z0, z1]]) {
    if (Math.abs(v) < 1e-9) { if (p < a || p > b) return Infinity; continue; }
    let t1 = (a - p) / v, t2 = (b - p) / v; if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2); if (tmin > tmax) return Infinity;
  }
  return tmin;
}
