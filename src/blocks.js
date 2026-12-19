// Block definitions + procedural 16x16 pixel texture atlas (all original, generated in code).
import * as THREE from 'three';

export function mulberry(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const B = {
  AIR: 0, GRASS: 1, DIRT: 2, STONE: 3, COBBLE: 4, LOG: 5, LEAVES: 6, PLANKS: 7, SAND: 8,
  WATER: 9, GLASS: 10, COAL: 11, DOORB: 12, DOORT: 13, CRAFT: 14, FURN: 15, TGRASS: 16,
  POPPY: 17, DANDE: 18, GRAVEL: 19, DARK: 20,
  // --- Vale universe ---
  SBRICK: 21, MOSSY: 22, PLASTER: 23, ROOF: 24, SLATE: 25, HAY: 26, FARM: 27, WHEAT: 28, PATH: 29, BRICK: 30,
  LITWIN: 31, BLUEF: 32, REED: 33, MUD: 34, DEADG: 35, BEAM: 36, WOOL: 37, CARROT: 38, LILAC: 39, MOSSB: 40,
  // --- the northern forest ---
  SPRUCE: 41, PINE: 42, FERN: 43, CRAG: 44,
};

// tile indices
const T = {
  grass_top: 0, grass_side: 1, dirt: 2, stone: 3, cobble: 4, log_side: 5, log_top: 6, leaves: 7,
  planks: 8, sand: 9, water: 10, glass: 11, coal: 12, door_b: 13, door_t: 14, craft_top: 15,
  craft_side: 16, furn_front: 17, furn_side: 18, tgrass: 19, poppy: 20, dande: 21, gravel: 22, dark: 23,
  sbrick: 24, mossy: 25, plaster: 26, roof: 27, slate: 28, hay_side: 29, hay_top: 30, farm_top: 31, wheat: 32,
  path_top: 33, path_side: 34, brick: 35, litwin: 36, bluef: 37, reed: 38, mud: 39, deadg: 40, beam: 41, wool: 42,
  carrot: 43, lilac: 44, mossb: 45,
  spruce_side: 46, spruce_top: 47, pine: 48, fern: 49, crag: 50,
};
export const TILES = T;

const COLS = 16, CELL = 32, PAD = 8, ROWS = 4;
export const ATLAS_W = COLS * CELL, ATLAS_H = ROWS * CELL;

export function isOpaque(id) {
  return id !== 0 && id !== B.LEAVES && id !== B.PINE && id !== B.WATER && id !== B.GLASS && !isCross(id);
}
const CROSS = new Set([16, 17, 18, 28, 32, 33, 35, 38, 39, 43]);
export function isCross(id) { return CROSS.has(id); }
export function isCutout(id) { return id === B.LEAVES || id === B.PINE || id === B.GLASS || isCross(id); }
export function isGlow(id) { return id === B.LITWIN; }
export function isSolid(id) { return id !== 0 && id !== B.WATER && !isCross(id); }

// face order: px, nx, py, ny, pz, nz
export function tilesFor(id) {
  const all = (t) => [t, t, t, t, t, t];
  switch (id) {
    case B.GRASS: return [T.grass_side, T.grass_side, T.grass_top, T.dirt, T.grass_side, T.grass_side];
    case B.DIRT: return all(T.dirt);
    case B.STONE: return all(T.stone);
    case B.COBBLE: return all(T.cobble);
    case B.LOG: return [T.log_side, T.log_side, T.log_top, T.log_top, T.log_side, T.log_side];
    case B.LEAVES: return all(T.leaves);
    case B.PLANKS: return all(T.planks);
    case B.SAND: return all(T.sand);
    case B.WATER: return all(T.water);
    case B.GLASS: return all(T.glass);
    case B.COAL: return all(T.coal);
    case B.DOORB: return [T.planks, T.planks, T.planks, T.planks, T.door_b, T.door_b];
    case B.DOORT: return [T.planks, T.planks, T.planks, T.planks, T.door_t, T.door_t];
    case B.CRAFT: return [T.craft_side, T.craft_side, T.craft_top, T.planks, T.craft_side, T.craft_side];
    case B.FURN: return [T.furn_side, T.furn_side, T.furn_side, T.furn_side, T.furn_front, T.furn_side];
    case B.TGRASS: return all(T.tgrass);
    case B.POPPY: return all(T.poppy);
    case B.DANDE: return all(T.dande);
    case B.GRAVEL: return all(T.gravel);
    case B.DARK: return all(T.dark);
    case B.SBRICK: return all(T.sbrick);
    case B.MOSSY: return all(T.mossy);
    case B.PLASTER: return all(T.plaster);
    case B.ROOF: return all(T.roof);
    case B.SLATE: return all(T.slate);
    case B.HAY: return [T.hay_side, T.hay_side, T.hay_top, T.hay_top, T.hay_side, T.hay_side];
    case B.FARM: return [T.dirt, T.dirt, T.farm_top, T.dirt, T.dirt, T.dirt];
    case B.WHEAT: return all(T.wheat);
    case B.PATH: return [T.path_side, T.path_side, T.path_top, T.dirt, T.path_side, T.path_side];
    case B.BRICK: return all(T.brick);
    case B.LITWIN: return all(T.litwin);
    case B.BLUEF: return all(T.bluef);
    case B.REED: return all(T.reed);
    case B.MUD: return all(T.mud);
    case B.DEADG: return all(T.deadg);
    case B.BEAM: return [T.beam, T.beam, T.log_top, T.log_top, T.beam, T.beam];
    case B.WOOL: return all(T.wool);
    case B.CARROT: return all(T.carrot);
    case B.LILAC: return all(T.lilac);
    case B.MOSSB: return all(T.mossb);
    case B.SPRUCE: return [T.spruce_side, T.spruce_side, T.spruce_top, T.spruce_top, T.spruce_side, T.spruce_side];
    case B.PINE: return all(T.pine);
    case B.FERN: return all(T.fern);
    case B.CRAG: return all(T.crag);
  }
  return all(T.stone);
}

export function tileUV(t) {
  const col = t % COLS, row = Math.floor(t / COLS);
  const u0 = (col * CELL + PAD) / ATLAS_W, u1 = (col * CELL + PAD + 16) / ATLAS_W;
  const v1 = 1 - (row * CELL + PAD) / ATLAS_H, v0 = 1 - (row * CELL + PAD + 16) / ATLAS_H;
  return [u0, v0, u1, v1];
}

const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
function shade(c, f) { return [clamp(c[0] * f), clamp(c[1] * f), clamp(c[2] * f), c[3] ?? 255]; }

function painters() {
  const P = {};
  const R = mulberry(1234);
  const noisy = (base, amt) => () => shade(base, 1 - amt + R() * amt * 2);
  P.grass_top = (x, y) => { const r = R(); return shade([92, 158, 54], r < 0.15 ? 0.78 : r > 0.88 ? 1.15 : 0.9 + R() * 0.15); };
  const dirt = (x, y) => { const r = R(); if (r < 0.12) return shade([96, 67, 45], 1); if (r > 0.9) return shade([158, 116, 84], 1); return shade([134, 96, 67], 0.9 + R() * 0.15); };
  P.dirt = dirt;
  const gEdge = [];
  for (let x = 0; x < 16; x++) gEdge[x] = 3 + (R() < 0.5 ? 1 : 0) + (R() < 0.2 ? 1 : 0);
  P.grass_side = (x, y) => (y < gEdge[x] ? shade([86, 150, 50], 0.85 + R() * 0.25) : dirt(x, y));
  const stone = (x, y) => { const r = R(); return shade([124, 124, 124], r < 0.1 ? 0.8 : r > 0.92 ? 1.12 : 0.93 + R() * 0.1); };
  P.stone = stone;
  // cobble: voronoi
  const pts = []; for (let i = 0; i < 9; i++) pts.push([R() * 16, R() * 16, 0.75 + R() * 0.4]);
  P.cobble = (x, y) => {
    let d1 = 99, d2 = 99, k = 0;
    for (const p of pts) for (const ox of [-16, 0, 16]) for (const oy of [-16, 0, 16]) {
      const d = Math.hypot(x + 0.5 - p[0] - ox, y + 0.5 - p[1] - oy);
      if (d < d1) { d2 = d1; d1 = d; k = p[2]; } else if (d < d2) d2 = d;
    }
    if (d2 - d1 < 1.1) return shade([70, 70, 70], 0.9 + R() * 0.2);
    return shade([128, 128, 128], k * (0.92 + R() * 0.12));
  };
  const colOff = []; for (let x = 0; x < 16; x++) colOff[x] = R() < 0.25 ? 0.75 : 0.92 + R() * 0.16;
  P.log_side = (x, y) => shade([104, 82, 50], colOff[x] * (0.92 + R() * 0.12));
  P.log_top = (x, y) => {
    const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
    if (d > 6.5) return shade([104, 82, 50], 0.9 + R() * 0.15);
    const ring = Math.floor(d) % 2;
    return shade(ring ? [176, 142, 88] : [152, 120, 72], 0.94 + R() * 0.1);
  };
  P.leaves = (x, y) => { if (R() < 0.2) return [0, 0, 0, 0]; const r = R(); return shade([58, 122, 38], r < 0.2 ? 0.7 : r > 0.85 ? 1.2 : 0.85 + R() * 0.2); };
  const plankOff = [0, 6, 3, 10];
  P.planks = (x, y) => {
    const row = Math.floor(y / 4);
    if (y % 4 === 3) return shade([112, 86, 52], 1);
    if ((x + plankOff[row]) % 16 === 0) return shade([120, 92, 56], 1);
    return shade([162, 130, 79], 0.9 + R() * 0.14);
  };
  P.dark = (x, y) => {
    const row = Math.floor(y / 4);
    if (y % 4 === 3) return shade([58, 40, 24], 1);
    if ((x + plankOff[row] + 4) % 16 === 0) return shade([62, 44, 26], 1);
    return shade([104, 76, 46], 0.9 + R() * 0.14);
  };
  P.sand = noisy([220, 208, 164], 0.06);
  P.water = (x, y) => shade([52, 98, 210], 0.85 + R() * 0.25);
  P.glass = (x, y) => {
    if (x === 0 || y === 0 || x === 15 || y === 15) return [222, 238, 242, 255];
    if ((x - y === 3 || x - y === 4) && x > 3 && x < 10) return [235, 245, 250, 140];
    if (x - y === -6 && x > 7) return [235, 245, 250, 140];
    return [0, 0, 0, 0];
  };
  const coalSpots = (x, y) => ((x * 7 + y * 13) % 11 < 2 && R() < 0.8);
  P.coal = (x, y) => (coalSpots(x, y) ? shade([30, 30, 30], 0.8 + R() * 0.4) : stone(x, y));
  P.door_b = (x, y) => {
    if (x === 0 || x === 15 || y === 15 || y === 0) return shade([96, 70, 40], 1);
    if (x === 7 || x === 8) return shade([110, 82, 48], 1);
    if (x === 12 && y === 2) return [40, 40, 40, 255];
    return shade([146, 110, 64], 0.9 + R() * 0.12);
  };
  P.door_t = (x, y) => {
    if (x === 0 || x === 15 || y === 0) return shade([96, 70, 40], 1);
    if (y >= 3 && y <= 8 && ((x >= 2 && x <= 6) || (x >= 9 && x <= 13))) return [255, 196, 110, 255];
    if (x === 7 || x === 8) return shade([110, 82, 48], 1);
    return shade([146, 110, 64], 0.9 + R() * 0.12);
  };
  P.craft_top = (x, y) => {
    if (x === 0 || y === 0 || x === 15 || y === 15) return shade([110, 80, 46], 1);
    if (x === 5 || x === 10 || y === 5 || y === 10) return shade([96, 68, 38], 1);
    return shade([172, 136, 84], 0.9 + R() * 0.12);
  };
  P.craft_side = (x, y) => {
    if (y < 3) return shade([110, 80, 46], 0.9 + R() * 0.1);
    if (x >= 3 && x <= 5 && y >= 5 && y <= 12) return shade([160, 160, 160], 0.9 + R() * 0.2); // saw
    if (x >= 9 && x <= 12 && y === 6) return shade([90, 60, 30], 1);
    if (x === 10 && y > 6 && y < 13) return shade([90, 60, 30], 1);
    return P.planks(x, y);
  };
  P.furn_side = (x, y) => shade([118, 118, 118], (x === 0 || y === 0 || x === 15 || y === 15 ? 0.8 : 0.92) + R() * 0.1);
  P.furn_front = (x, y) => {
    if (y >= 9 && y <= 13 && x >= 4 && x <= 11) return y > 11 ? [255, 160, 40, 255] : [255, 110, 20, 255];
    if (y >= 3 && y <= 5 && x >= 4 && x <= 11) return [40, 40, 40, 255];
    return P.furn_side(x, y);
  };
  const blades = []; for (let i = 0; i < 7; i++) blades.push([1 + Math.floor(R() * 14), 4 + Math.floor(R() * 10), R() < 0.5 ? -1 : 1]);
  P.tgrass = (x, y) => {
    for (const [bx, h, dir] of blades) {
      const yy = 15 - y; if (yy > h) continue;
      const off = Math.round(dir * (yy / h) * (yy / h) * 2);
      if (x === bx + off) return shade([80, 148, 46], 0.75 + (yy / h) * 0.45);
    }
    return [0, 0, 0, 0];
  };
  P.poppy = (x, y) => {
    if (y >= 3 && y <= 6 && x >= 6 && x <= 9) return (x === 7 || x === 8) && (y === 4 || y === 5) ? [60, 20, 10, 255] : shade([200, 30, 30], 0.85 + R() * 0.3);
    if (y > 6 && (x === 7 || x === 8 && y > 9)) return shade([60, 130, 40], 1);
    if (y === 10 && x === 9) return shade([70, 140, 40], 1);
    return [0, 0, 0, 0];
  };
  P.dande = (x, y) => {
    if (y >= 5 && y <= 7 && x >= 6 && x <= 9) return shade([250, 220, 40], 0.85 + R() * 0.3);
    if (y > 7 && x === 7) return shade([60, 130, 40], 1);
    if (y === 11 && (x === 6 || x === 8)) return shade([70, 140, 40], 1);
    return [0, 0, 0, 0];
  };
  P.gravel = (x, y) => { const r = R(); return shade(r < 0.3 ? [100, 92, 90] : r < 0.6 ? [140, 132, 128] : [120, 112, 108], 0.9 + R() * 0.2); };

  // ---------------- Vale universe tiles (own RNG so the original tiles stay identical) ----------------
  const Q = mulberry(4321);
  P.sbrick = (x, y) => {
    const row = Math.floor(y / 4), off = row % 2 ? 4 : 0;
    if (y % 4 === 3 || (x + off) % 8 === 7) return shade([88, 88, 92], 0.9 + Q() * 0.15);
    const r = Q(); return shade([140, 140, 146], r < 0.12 ? 0.86 : r > 0.92 ? 1.08 : 0.95 + Q() * 0.08);
  };
  const mossMask = []; for (let i = 0; i < 256; i++) mossMask.push(Q());
  P.mossy = (x, y) => { const c = P.cobble(x, y); const m = mossMask[y * 16 + x] + (y < 6 ? 0.25 : 0); return m > 0.62 ? shade([74, 116, 46], 0.8 + Q() * 0.35) : c; };
  P.mossb = (x, y) => { const c = P.sbrick(x, y); const m = mossMask[((y + 5) % 16) * 16 + x] + (y < 5 ? 0.3 : 0); return m > 0.66 ? shade([70, 112, 44], 0.8 + Q() * 0.35) : c; };
  P.plaster = (x, y) => { const r = Q(); return shade([226, 216, 192], r < 0.08 ? 0.9 : 0.96 + Q() * 0.06); };
  P.beam = (x, y) => { const g = (x * 3 + y * 7) % 13 === 0; return shade([92, 62, 36], (g ? 0.8 : 0.92) + Q() * 0.12); };
  P.roof = (x, y) => {
    const row = Math.floor(y / 4), off = row % 2 ? 2 : 0;
    if (y % 4 === 3) return shade([96, 40, 26], 1);
    if ((x + off) % 4 === 0) return shade([126, 52, 34], 1);
    return shade([170, 72, 46], 0.88 + Q() * 0.18 - (y % 4) * 0.03);
  };
  P.slate = (x, y) => {
    const row = Math.floor(y / 3), off = row % 2 ? 3 : 0;
    if (y % 3 === 2) return shade([46, 52, 64], 1);
    if ((x + off) % 6 === 0) return shade([58, 64, 78], 1);
    return shade([84, 94, 112], 0.88 + Q() * 0.18);
  };
  P.hay_side = (x, y) => { if (y === 4 || y === 11) return shade([140, 96, 30], 0.9 + Q() * 0.1); return shade([214, 172, 64], (x % 3 === 0 ? 0.85 : 0.97) + Q() * 0.12); };
  P.hay_top = (x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return shade([200, 158, 56], (Math.floor(d) % 2 ? 0.86 : 1.0) + Q() * 0.1); };
  P.farm_top = (x, y) => { if (y % 4 === 0) return shade([80, 52, 34], 0.9 + Q() * 0.1); return shade([104, 70, 46], 0.88 + Q() * 0.16); };
  const stalks = []; for (let i = 0; i < 6; i++) stalks.push([1 + i * 2.6 + Q(), 9 + Math.floor(Q() * 5)]);
  P.wheat = (x, y) => {
    for (const [sx, h] of stalks) {
      const yy = 15 - y; const bx = Math.round(sx); if (yy > h) continue;
      if (x === bx && yy < h - 4) return shade([118, 140, 52], 0.85 + Q() * 0.2);
      if (Math.abs(x - bx) <= (yy % 2 ? 1 : 0) && yy >= h - 4) return shade([232, 196, 92], 0.82 + Q() * 0.25);
    }
    return [0, 0, 0, 0];
  };
  P.carrot = (x, y) => {
    for (let i = 0; i < 4; i++) { const bx = 2 + i * 4; const yy = 15 - y; if (yy < 7 && Math.abs(x - bx - ((yy % 3) - 1)) < 1) return shade([70, 150, 50], 0.8 + Q() * 0.3); }
    if (y >= 13 && (x % 4 === 2 || x % 4 === 3)) return shade([236, 130, 40], 0.9 + Q() * 0.15);
    return [0, 0, 0, 0];
  };
  P.path_top = (x, y) => { const r = Q(); return shade(r < 0.15 ? [118, 92, 60] : r > 0.9 ? [168, 140, 98] : [148, 118, 78], 0.92 + Q() * 0.12); };
  P.path_side = (x, y) => (y < 2 ? P.path_top(x, y) : dirt(x, y));
  P.brick = (x, y) => {
    const row = Math.floor(y / 4), off = row % 2 ? 4 : 0;
    if (y % 4 === 3 || (x + off) % 8 === 7) return shade([176, 168, 156], 0.9 + Q() * 0.1);
    return shade([150, 70, 52], 0.85 + Q() * 0.2);
  };
  P.litwin = (x, y) => {
    if (x === 0 || y === 0 || x === 15 || y === 15 || x === 7 || x === 8 || y === 7 || y === 8) return shade([84, 58, 34], 0.9 + Q() * 0.12);
    const g = 1 - Math.hypot(x - 7.5, y - 9) / 14;
    return shade([255, 196, 108], 0.75 + g * 0.35 + Q() * 0.06);
  };
  const flower = (petal, center) => (x, y) => {
    if (y >= 3 && y <= 6 && x >= 5 && x <= 10 && !((x === 5 || x === 10) && (y === 3 || y === 6))) return (x === 7 || x === 8) && (y === 4 || y === 5) ? center : shade(petal, 0.85 + Q() * 0.3);
    if (y > 6 && x === 7) return shade([60, 130, 40], 1);
    if (y === 10 && (x === 8 || x === 6)) return shade([70, 140, 40], 1);
    return [0, 0, 0, 0];
  };
  P.bluef = flower([70, 110, 230], [240, 230, 140, 255]);
  P.lilac = (x, y) => {
    if (y >= 1 && y <= 8 && Math.abs(x - 7.5) < 3.2 - y * 0.25 && Q() < 0.85) return shade([186, 120, 214], 0.8 + Q() * 0.35);
    if (y > 8 && (x === 7 || x === 8)) return shade([64, 120, 44], 1);
    if (y === 11 && (x === 5 || x === 10)) return shade([70, 136, 44], 1);
    return [0, 0, 0, 0];
  };
  P.reed = (x, y) => {
    for (const [bx, top] of [[4, 2], [9, 4], [12, 1]]) {
      if (x === bx && y >= top + 4) return shade([92, 120, 56], 0.85 + Q() * 0.2);
      if ((x === bx || x === bx + 1) && y >= top && y < top + 4) return shade([98, 62, 34], 0.85 + Q() * 0.2);
    }
    return [0, 0, 0, 0];
  };
  P.mud = (x, y) => { const r = Q(); return shade(r < 0.2 ? [52, 42, 34] : [72, 58, 44], 0.88 + Q() * 0.16); };
  P.deadg = (x, y) => {
    for (const [bx, h, dir] of blades) { const yy = 15 - y; if (yy > h) continue; const off = Math.round(dir * (yy / h) * 2.5); if (x === bx + off) return shade([128, 116, 72], 0.7 + (yy / h) * 0.4); }
    return [0, 0, 0, 0];
  };
  P.wool = (x, y) => shade([234, 232, 226], ((x + y) % 3 === 0 ? 0.9 : 0.98) + Q() * 0.06);

  // ---------------- northern forest tiles (own RNG again) ----------------
  const Z = mulberry(9876);
  const furrow = []; for (let x = 0; x < 16; x++) furrow[x] = Z() < 0.3 ? 0.62 : 0.84 + Z() * 0.18;
  P.spruce_side = (x, y) => shade([74, 52, 36], furrow[x] * (0.9 + Z() * 0.14) * ((y + x * 5) % 7 === 0 ? 0.82 : 1));
  P.spruce_top = (x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); if (d > 6.5) return shade([74, 52, 36], 0.9 + Z() * 0.15); return shade(Math.floor(d) % 2 ? [150, 112, 70] : [128, 94, 58], 0.94 + Z() * 0.1); };
  P.pine = (x, y) => {
    // needle clusters: dark blue-green with diagonal strokes, small gaps
    if (Z() < 0.14) return [0, 0, 0, 0];
    const st = (x + y * 2) % 5 === 0 || (x * 2 - y + 32) % 6 === 0;
    const r = Z(); return shade([38, 74, 50], st ? 1.25 + Z() * 0.15 : r < 0.25 ? 0.62 : 0.8 + Z() * 0.22);
  };
  P.fern = (x, y) => {
    for (const [bx, dir, top] of [[7, 0, 1], [3, -1, 5], [12, 1, 4], [5, -0.5, 8], [10, 0.6, 7]]) {
      if (y <= top) continue;
      const k = (y - top) / (16 - top); const cx = Math.round(bx + dir * (1 - k) * 3);
      if (x === cx) return shade([58, 112, 48], 0.75 + k * 0.3);
      const dx = Math.abs(x - cx); if (dx > 0 && dx <= 2 - Math.round(k * 1.2) && (y + x) % 2 === 0 && y < 14) return shade([74, 136, 56], 0.8 + Z() * 0.3);
    }
    return [0, 0, 0, 0];
  };
  P.crag = (x, y) => {
    // weathered grey rock: layered strata, cracks and a little lichen
    const band = Math.floor((y + Math.floor(x / 5)) / 4) % 2;
    if ((x * 7 + y * 3) % 23 === 0 || (y === 7 && x % 9 < 5)) return shade([70, 70, 74], 0.9 + Z() * 0.1);
    if (Z() < 0.04) return shade([140, 150, 96], 0.9 + Z() * 0.2);
    return shade(band ? [118, 118, 122] : [104, 104, 110], 0.9 + Z() * 0.14);
  };
  return P;
}

export function buildAtlas() {
  const P = painters();
  const c = document.createElement('canvas');
  c.width = ATLAS_W; c.height = ATLAS_H;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(ATLAS_W, ATLAS_H);
  const tilePix = {};
  for (const [name, idx] of Object.entries(T)) {
    const pix = [];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) pix.push(P[name](x, y));
    tilePix[idx] = pix;
    const col = idx % COLS, row = Math.floor(idx / COLS);
    const transparentGutter = ['leaves', 'pine', 'glass', 'tgrass', 'poppy', 'dande', 'wheat', 'bluef', 'reed', 'deadg', 'carrot', 'lilac', 'fern'].includes(name);
    for (let yy = 0; yy < CELL; yy++) for (let xx = 0; xx < CELL; xx++) {
      const sx = ((xx - PAD) % 16 + 16) % 16, sy = ((yy - PAD) % 16 + 16) % 16;
      const inside = xx >= PAD && xx < PAD + 16 && yy >= PAD && yy < PAD + 16;
      let p = pix[sy * 16 + sx];
      if (!inside && transparentGutter && (name !== 'leaves' && name !== 'pine')) {
        // clamp instead of wrap for sprites
        const cx = Math.min(15, Math.max(0, xx - PAD)), cy = Math.min(15, Math.max(0, yy - PAD));
        p = pix[cy * 16 + cx];
      }
      const o = ((row * CELL + yy) * ATLAS_W + col * CELL + xx) * 4;
      img.data[o] = p[0]; img.data[o + 1] = p[1]; img.data[o + 2] = p[2]; img.data[o + 3] = p[3] ?? 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapLinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, canvas: c, tilePix };
}

// canvas with a single block face (for mob-held blocks)
export function tileCanvas(atlas, t) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 16;
  const ctx = c.getContext('2d');
  const col = t % COLS, row = Math.floor(t / COLS);
  ctx.drawImage(atlas.canvas, col * CELL + PAD, row * CELL + PAD, 16, 16, 0, 0, 16, 16);
  return c;
}
