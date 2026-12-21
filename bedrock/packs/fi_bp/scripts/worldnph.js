// "Noob vs Pro vs Hacker: the house": a flat grass stage in front of the player, and the three builds as
// plans a builder works through block by block (see buildjob.js). Route frame: u forward, w right.
//
//   noob's dirt box       u 16 .. 20, w -24 .. -20   (he builds it around himself… and has no door)
//   pro's house           u 14 .. 20, w  -4 ..  4    (stone footing, log corners, windows, an attic floor,
//                                                     a stair roof with gables, porch lanterns, a path)
//   hacker's castle       u 22 .. 42, w  18 .. 38    (moat, four towers with spires, a keep with a beacon)
import { R, fillB, setB, fillNow, setNow, clearQueue, P } from './world.js';
import { rng } from './core.js';

export const STAGE = { u0: -22, u1: 62, w0: -40, w1: 52, up: 46 };
export const HUT = { u0: 16, u1: 20, w0: -24, w1: -20, c: [18, -22], door: [16, -22] };
export const HOUSE = { u0: 14, u1: 20, w0: -4, w1: 4, c: [17, 0], pillar: [17, 5] };
export const CASTLE = { u0: 22, u1: 42, w0: 18, w1: 38, c: [32, 28], H: 8, T: 13, K: 16, keep: [28, 36, 24, 32] };

// ---------- directions in the route frame (always lined up with the world axes) ----------
/** Bedrock stairs facing (weirdo_direction 0 east, 1 west, 2 south, 3 north) so they rise toward route direction (du, dw). */
function stairDir(du, dw) {
  const x = R.f.x * du + R.r.x * dw, z = R.f.z * du + R.r.z * dw;
  return x > 0 ? 0 : x < 0 ? 1 : z > 0 ? 2 : 3;
}
const stairs = (b, du, dw) => `${b} ["weirdo_direction"=${stairDir(du, dw)},"upside_down_bit"=false]`;
const leaves = b => `${b} ["persistent_bit"=true]`;

/** The stage: flat grass, sky cleared, a few trees and flowers at the edges. */
export function buildStage() {
  clearQueue();
  const G = R.GY, S = STAGE, r = rng(77);
  fillB(S.u0, S.u1, S.w0, S.w1, G + 1, G + S.up, 'air');
  fillB(S.u0, S.u1, S.w0, S.w1, G - 3, G - 1, 'dirt');
  fillB(S.u0, S.u1, S.w0, S.w1, G, G, 'grass_block');
  for (let i = 0; i < 380; i++) {
    const u = S.u0 + Math.floor(r() * (S.u1 - S.u0)), w = S.w0 + Math.floor(r() * (S.w1 - S.w0));
    if (busy(u, w)) continue;
    setB(u, w, G + 1, r() < 0.8 ? 'short_grass' : ['poppy', 'dandelion', 'cornflower', 'azure_bluet', 'oxeye_daisy'][Math.floor(r() * 5)]);
  }
  for (const [u, w] of [[56, -32], [58, -12], [56, 8], [56, 46], [40, -36], [50, -22], [-16, 46], [4, 48], [-18, -36]]) tree(u, w, 4 + Math.floor(r() * 2));
}
function busy(u, w) {
  const inBox = (a, b, c, d) => u >= a && u <= b && w >= c && w <= d;
  return inBox(10, 23, -27, -17) || inBox(6, 24, -8, 9) || inBox(14, 48, 12, 44) || inBox(4, 21, 24, 32);
}
function tree(u, w, h) {
  const G = R.GY;
  fillB(u - 2, u + 2, w - 2, w + 2, G + h - 1, G + h, leaves('oak_leaves'));
  fillB(u - 1, u + 1, w - 1, w + 1, G + h + 1, G + h + 2, leaves('oak_leaves'));
  fillB(u, u, w, w, G + 1, G + h, 'oak_log');
}

// ================= the noob =================
/** Ring cells of a rectangle, going round from (u0, w-start). */
function ring(u0, u1, w0, w1) {
  const out = [];
  for (let w = w0; w <= w1; w++) out.push([u0, w]);
  for (let u = u0 + 1; u <= u1; u++) out.push([u, w1]);
  for (let w = w1 - 1; w >= w0; w--) out.push([u1, w]);
  for (let u = u1 - 1; u > u0; u--) out.push([u, w0]);
  return out;
}
/** The noob's plan: he stands in the middle and builds the walls around himself, then the roof over his head. */
export function noobPlan(hooks) {
  const G = R.GY, H = HUT, r = rng(9), st = [H.c[0], H.c[1], G + 1], s = [];
  const put = (u, w, y, b, dt = 3) => s.push({ t: 'place', u, w, y, b, dt, stand: st });
  s.push({ t: 'go', stand: st, speed: 0.13 });
  s.push({ t: 'call', fn: hooks.start });
  // the first block: placed, looked at, broken, placed again
  put(H.u0, H.c[1], G + 1, 'dirt', 8);
  s.push({ t: 'break', u: H.u0, w: H.c[1], y: G + 1, hits: 2, stand: st });
  s.push({ t: 'wait', s: 0.3 });
  const walls = ring(H.u0, H.u1, H.w0, H.w1);
  for (let y = G + 1; y <= G + 3; y++) {
    walls.forEach(([u, w], i) => {
      const k = r();
      put(u, w, y, k < 0.1 ? 'cobblestone' : k < 0.15 ? 'oak_log' : k < 0.18 ? 'gravel' : 'dirt', k < 0.05 ? 10 : 3);
      if (y === G + 1 && i === 7) s.push({ t: 'look', u: H.u0 - 4, w: H.c[1] - 3, y: G + 4 }, { t: 'wait', s: 0.5 });
    });
    if (y === G + 1) s.push({ t: 'call', fn: hooks.layer1 });
    if (y === G + 2) s.push({ t: 'call', fn: hooks.layer2 });
  }
  s.push({ t: 'call', fn: hooks.roof });
  // the roof: outside in, the last block right over his head
  for (const [u, w] of [...ring(H.u0, H.u1, H.w0, H.w1), ...ring(H.u0 + 1, H.u1 - 1, H.w0 + 1, H.w1 - 1), [H.c[0], H.c[1]]]) put(u, w, G + 4, r() < 0.12 ? 'oak_planks' : 'dirt', 3);
  s.push({ t: 'wait', s: 0.8 }, { t: 'call', fn: hooks.dark });
  // …and no door. He looks round, then punches his way out
  s.push({ t: 'look', u: H.u1, w: H.c[1], y: G + 2 }, { t: 'wait', s: 0.6 }, { t: 'look', u: H.c[0], w: H.w0, y: G + 2 }, { t: 'wait', s: 0.5 },
    { t: 'look', u: H.c[0], w: H.w1, y: G + 2 }, { t: 'wait', s: 0.5 }, { t: 'look', u: H.u0, w: H.c[1], y: G + 2 }, { t: 'wait', s: 0.6 });
  s.push({ t: 'call', fn: hooks.punch });
  s.push({ t: 'break', u: H.u0, w: H.c[1], y: G + 2, hits: 4, stand: st }, { t: 'break', u: H.u0, w: H.c[1], y: G + 1, hits: 4, stand: st });
  s.push({ t: 'go', stand: [H.u0 - 4, H.c[1], G + 1], speed: 0.13 }, { t: 'look', u: H.c[0], w: H.c[1], y: G + 3 });
  s.push({ t: 'call', fn: hooks.out }, { t: 'wait', s: 2.6 });
  return s;
}

// ================= the pro =================
/** The pro's plan: walls from outside, scaffolding up, attic floor, roof from on top, then the details. */
export function proPlan(hooks) {
  const G = R.GY, H = HOUSE, s = [];
  const corner = (u, w) => (u === H.u0 || u === H.u1) && (w === H.w0 || w === H.w1);
  const wallBlock = (u, w, y) => {
    if (u === H.u0 && w === 0 && y <= G + 2) return null;                                   // the doorway
    if (corner(u, w)) return 'oak_log';
    if (y === G + 1) return 'cobblestone';
    if (y === G + 4) return 'spruce_planks';
    const win = (u === H.u0 && Math.abs(w) === 2) || (u === H.u1 && Math.abs(w) <= 2 && w !== -1 && w !== 1) || (Math.abs(w) === 4 && (u === 16 || u === 18));
    return win && y <= G + 3 ? 'glass_pane' : 'oak_planks';
  };
  /** A stretch of wall built from one spot: bottom row first, then up. */
  const group = (cells, stand) => { for (let y = G + 1; y <= G + 4; y++) for (const [u, w] of cells) { const b = wallBlock(u, w, y); if (b) s.push({ t: 'place', u, w, y, b, dt: 2, stand }); } };
  const g1 = G + 1;
  s.push({ t: 'go', stand: [11, -3, g1], speed: 0.26 });
  s.push({ t: 'call', fn: hooks.walls });
  // front (u 14), right (w 4), back (u 20), left (w -4)
  group([[14, -4], [14, -3], [14, -2]], [12, -3, g1]);
  group([[14, -1], [14, 0], [14, 1]], [12, 0, g1]);
  group([[14, 2], [14, 3], [14, 4]], [12, 3, g1]);
  s.push({ t: 'go', stand: [12, 6, g1], speed: 0.26 }, { t: 'call', fn: hooks.side });
  group([[15, 4], [16, 4], [17, 4]], [16, 6, g1]);
  group([[18, 4], [19, 4], [20, 4]], [19, 6, g1]);
  s.push({ t: 'go', stand: [22, 6, g1], speed: 0.26 });
  group([[20, 3], [20, 2], [20, 1]], [22, 2, g1]);
  group([[20, 0], [20, -1], [20, -2]], [22, -1, g1]);
  group([[20, -3], [20, -4]], [22, -3, g1]);
  s.push({ t: 'go', stand: [22, -6, g1], speed: 0.26 }, { t: 'call', fn: hooks.left });
  group([[19, -4], [18, -4], [17, -4]], [18, -6, g1]);
  group([[16, -4], [15, -4]], [15, -6, g1]);
  // scaffolding up beside the right wall
  const [pu, pw] = H.pillar, top = G + 6;
  s.push({ t: 'go', stand: [12, -6, g1], speed: 0.26 }, { t: 'go', stand: [12, 6, g1], speed: 0.26 }, { t: 'go', stand: [pu, pw, g1], speed: 0.2 });
  s.push({ t: 'call', fn: hooks.pillar }, { t: 'look', u: pu, w: 0, y: G + 5 });
  s.push({ t: 'pillar', n: 5, b: 'scaffolding', item: 'scaffolding' });
  // the attic floor, row by row from the scaffolding inward, standing on what he has just placed
  s.push({ t: 'call', fn: hooks.floor });
  for (let w = H.w1; w >= H.w0; w--) {
    const stand = w >= 3 ? [pu, pw, top] : [pu, w + 2, top];
    for (let u = H.u0; u <= H.u1; u++) s.push({ t: 'place', u, w, y: G + 5, b: 'dark_oak_planks', dt: 1, stand });
  }
  // the roof: front rows, back rows, ridge, all along w in three stretches
  s.push({ t: 'call', fn: hooks.roof });
  // each row in two stretches, snaking back and forth so he never walks back empty-handed
  let flip = false;
  const row = (u, y, b, su) => {
    const st = flip ? [[5, 1, 2], [0, -5, -2]] : [[-5, 0, -2], [1, 5, 2]];
    flip = !flip;
    for (const [a, z, ws] of st) for (let w = a; a <= z ? w <= z : w >= z; w += a <= z ? 1 : -1) s.push({ t: 'place', u, w, y, b, dt: 2, stand: [su, ws, top] });
  };
  for (let k = 0; k < 4; k++) row(H.u0 - 1 + k, G + 5 + k, stairs('spruce_stairs', 1, 0), k < 2 ? 16 : 17);
  s.push({ t: 'call', fn: hooks.roofBack });
  for (let k = 0; k < 4; k++) row(H.u1 + 1 - k, G + 5 + k, stairs('spruce_stairs', -1, 0), k < 2 ? 18 : 17);
  s.push({ t: 'call', fn: hooks.ridge });
  row(H.c[0], G + 9, 'dark_oak_planks', 17);
  // the gables; the right one keeps a gap to climb out by
  const gable = (w, skip, stand) => {
    for (const [u, y] of [[15, 6], [16, 6], [17, 6], [18, 6], [19, 6], [16, 7], [17, 7], [18, 7], [17, 8]]) {
      if (skip && u === 17) continue;
      s.push({ t: 'place', u, w, y: G + y, b: u === 17 && y === 7 ? 'glass_pane' : 'oak_planks', dt: 2, stand });
    }
  };
  gable(H.w0, false, [17, -2, top]);
  gable(H.w1, true, [17, 2, top]);
  s.push({ t: 'go', stand: [17, 4, top], speed: 0.14 }, { t: 'go', stand: [pu, pw, top], speed: 0.14 });
  s.push({ t: 'place', u: 17, w: 4, y: G + 6, b: 'oak_planks', dt: 3, stand: [pu, pw, top] }, { t: 'place', u: 17, w: 4, y: G + 7, b: 'glass_pane', dt: 3 },
    { t: 'place', u: 17, w: 4, y: G + 8, b: 'oak_planks', dt: 4 });
  // down, and the scaffolding comes away
  s.push({ t: 'call', fn: hooks.down }, { t: 'go', stand: [pu, 7, g1], hop: true });
  s.push({ t: 'break', u: pu, w: pw, y: g1, hits: 1 }, { t: 'call', fn: () => { for (const c of fillNow(pu, pu, pw, pw, G + 2, G + 5, 'air destroy')) hooks.run(c); } });
  // the details: a path dug with the shovel, lantern posts, flowers, furniture inside
  s.push({ t: 'go', stand: [10, 2, g1], speed: 0.26 }, { t: 'call', fn: hooks.details });
  for (let u = 8; u <= 13; u++) s.push({ t: 'place', u, w: 0, y: G, b: 'grass_path', item: 'iron_shovel', dt: 3, stand: [10, 2, g1] });
  s.push({ t: 'place', u: 13, w: -2, y: g1, b: 'spruce_fence', dt: 3, stand: [11, 0, g1] }, { t: 'place', u: 13, w: -2, y: G + 2, b: 'lantern', dt: 4 },
    { t: 'place', u: 13, w: 2, y: g1, b: 'spruce_fence', dt: 3 }, { t: 'place', u: 13, w: 2, y: G + 2, b: 'lantern', dt: 4 });
  const fl = ['poppy', 'dandelion', 'azure_bluet', 'cornflower', 'oxeye_daisy', 'allium'];
  [[12, -1], [10, -1], [8, -1], [12, 1], [10, 1], [8, 1]].forEach(([u, w], i) => s.push({ t: 'place', u, w, y: g1, b: fl[i], dt: 3, stand: [10, w * 2, g1] }));
  s.push({ t: 'place', u: 15, w: -3, y: g1, b: 'crafting_table', dt: 4, stand: [13, 0, g1] }, { t: 'place', u: 15, w: 3, y: g1, b: 'chest', dt: 4 },
    { t: 'place', u: 15, w: -2, y: g1, b: 'furnace', dt: 4 });
  s.push({ t: 'go', stand: [9, 0, g1], speed: 0.2 }, { t: 'look', u: 14, w: 0, y: G + 4 }, { t: 'call', fn: hooks.hero }, { t: 'wait', s: 3 });
  return s;
}

// ================= the hacker =================
/** A round tower layer: the ring (or the whole disc) of a 7x7 square with its corners cut. */
function towerCells(cu, cw, r, solid) {
  const out = [];
  for (let du = -r; du <= r; du++) for (let dw = -r; dw <= r; dw++) {
    if (Math.abs(du) === r && Math.abs(dw) === r && r >= 3) continue;
    const edge = Math.abs(du) === r || Math.abs(dw) === r || (r >= 3 && Math.abs(du) === r - 1 && Math.abs(dw) === r - 1);
    if (solid || edge) out.push([cu + du, cw + dw]);
  }
  return out;
}
export function towers() { const C = CASTLE; return [[C.u0, C.w0], [C.u0, C.w1], [C.u1, C.w0], [C.u1, C.w1]]; }

/** Every block of the castle, bottom up: [{u, w, y, b}]. */
export function castleCells() {
  const G = R.GY, C = CASTLE, [k0, k1, k2, k3] = C.keep, [cu, cw] = C.c, m = new Map();
  const set = (u, w, y, b) => m.set(`${u},${w},${y}`, { u, w, y, b });
  // the curtain wall
  for (const [u, w] of ring(C.u0, C.u1, C.w0, C.w1)) for (let h = 1; h <= C.H; h++) set(u, w, G + h, h <= 2 ? 'deepslate_bricks' : h === C.H - 1 ? 'gold_block' : 'quartz_bricks');
  for (const [u, w] of ring(C.u0, C.u1, C.w0, C.w1)) if ((u + w) % 2 === 0) set(u, w, G + C.H + 1, 'quartz_bricks');
  // the keep
  for (const [u, w] of ring(k0, k1, k2, k3)) for (let h = 1; h <= C.K; h++) set(u, w, G + h, h <= 2 ? 'deepslate_bricks' : h % 5 === 0 ? 'gold_block' : 'quartz_bricks');
  for (let u = k0 + 1; u < k1; u++) for (let w = k2 + 1; w < k3; w++) set(u, w, G + C.K, Math.abs(u - cu) <= 1 && Math.abs(w - cw) <= 1 ? 'diamond_block' : 'polished_andesite');
  for (const [u, w] of ring(k0, k1, k2, k3)) if ((u + w) % 2 === 0) set(u, w, G + C.K + 1, 'quartz_bricks');
  for (const w of [k2 + 2, cw, k3 - 2]) { for (let h = 9; h <= 13; h++) set(k0, w, G + h, 'light_blue_stained_glass'); set(k0, w, G + 14, 'sea_lantern'); }
  set(cu, cw, G + C.K + 1, 'beacon'); set(cu, cw, G + C.K + 2, 'light_blue_stained_glass');
  // the towers, with spires
  for (const [u, w] of towers()) {
    for (let h = 1; h <= C.T; h++) for (const [a, b] of towerCells(u, w, 3, false)) set(a, b, G + h, h <= 2 ? 'deepslate_bricks' : h === C.T ? 'gold_block' : 'quartz_bricks');
    for (const [du, dw] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) for (const h of [5, 6, 7, 10, 11]) set(u + du, w + dw, G + h, 'light_blue_stained_glass');
    for (const [a, b] of towerCells(u, w, 4, true)) set(a, b, G + C.T + 1, 'dark_prismarine');
    for (let k = 0; k < 4; k++) for (const [a, b] of towerCells(u, w, 3 - k, true)) set(a, b, G + C.T + 2 + k, k % 2 ? 'prismarine_bricks' : 'dark_prismarine');
    set(u, w, G + C.T + 6, 'gold_block'); set(u, w, G + C.T + 7, 'gold_block'); set(u, w, G + C.T + 8, 'end_rod');
  }
  // the gate: a hole in the front wall with bars and a gold lintel
  for (let w = cw - 2; w <= cw + 2; w++) { for (let h = 1; h <= 4; h++) m.delete(`${C.u0},${w},${G + h}`); set(C.u0, w, G + 5, 'iron_bars'); }
  for (let w = cw - 3; w <= cw + 3; w++) set(C.u0, w, G + 6, 'gold_block');
  for (const w of [C.w0 + 5, C.w0 + 8, C.w1 - 8, C.w1 - 5]) { for (let h = 3; h <= 6; h++) set(C.u0, w, G + h, 'light_blue_stained_glass'); set(C.u0, w, G + 7, 'sea_lantern'); }
  return [...m.values()].sort((a, b) => a.y - b.y);
}
/** The hacker's flight: three laps round the walls, rising, then two round the keep. */
export function hackerRoute() {
  const G = R.GY, C = CASTLE, [k0, k1, k2, k3] = C.keep, out = [];
  const lap = (u0, u1, w0, w1, y, startW) => { out.push(P(u0 + 0.5, startW + 0.5, y), P(u0 + 0.5, w1 + 0.5, y), P(u1 + 0.5, w1 + 0.5, y), P(u1 + 0.5, w0 + 0.5, y), P(u0 + 0.5, w0 + 0.5, y), P(u0 + 0.5, startW + 0.5, y)); };
  const o = 4, cw = C.c[1];
  lap(C.u0 - o, C.u1 + o, C.w0 - o, C.w1 + o, G + 4, cw);
  lap(C.u0 - o, C.u1 + o, C.w0 - o, C.w1 + o, G + 10, cw);
  lap(C.u0 - o, C.u1 + o, C.w0 - o, C.w1 + o, G + 17, cw);
  lap(k0 - 3, k1 + 3, k2 - 3, k3 + 3, G + 12, cw);
  lap(k0 - 3, k1 + 3, k2 - 3, k3 + 3, G + 20, cw);
  out.push(P(C.c[0] + 0.5, cw + 0.5, G + C.K + 7));
  return out;
}
/** The hacker's one command before he takes off: the moat and the bridge. */
export function moatCommands() {
  const G = R.GY, C = CASTLE, cw = C.c[1];
  return [...fillNow(C.u0 - 4, C.u1 + 4, C.w0 - 4, C.w1 + 4, G - 2, G - 2, 'stone_bricks'), ...fillNow(C.u0 - 4, C.u1 + 4, C.w0 - 4, C.w1 + 4, G - 1, G, 'water'),
    ...fillNow(C.u0 - 2, C.u1 + 2, C.w0 - 2, C.w1 + 2, G - 2, G, 'grass_block'), ...fillNow(C.u0 + 1, C.u1 - 1, C.w0 + 1, C.w1 - 1, G, G, 'grass_block'),
    ...fillNow(C.u0 - 5, C.u0 - 1, cw - 2, cw + 2, G, G, 'dark_oak_planks'), ...fillNow(C.u0 - 14, C.u0 - 6, cw - 1, cw + 1, G, G, 'polished_blackstone_bricks'),
    ...fillNow(C.u0 + 1, C.keep[0] - 1, cw - 1, cw + 1, G, G, 'polished_blackstone_bricks')];
}

// ================= Part 1, after the houses: traps and defences =================
/** Bedrock "direction" for gates and the like (0 south, 1 west, 2 north, 3 east) facing route direction (du, dw). */
function cardinal(du, dw) {
  const x = R.f.x * du + R.r.x * dw, z = R.f.z * du + R.r.z * dw;
  return z > 0 ? 0 : x < 0 ? 1 : z < 0 ? 2 : 3;
}
export const NOOB_PIT = [14, -22];
export const YARD = { u0: 7, u1: 23, w0: -7, w1: 7, gate: [7, 0] };
export const PIT = [[3, 0], [4, 0]];
export const TNT = [3, -9];
export const GOLEM = [10, -4];
export const gateBlock = open => `fence_gate ["direction"=${cardinal(-1, 0)},"open_bit"=${open},"in_wall_bit"=false]`;
export const trapdoor = open => `spruce_trapdoor ["direction"=${cardinal(0, 1) === 0 ? 0 : 1},"open_bit"=${open},"upside_down_bit"=true]`;

/** The noob digs a pit trap, falls into it, climbs out on a dirt pillar (filling it in), then builds a "wall" and goes to bed. */
export function noobTrapPlan(hooks) {
  const G = R.GY, [tu, tw] = NOOB_PIT, st = [tu - 2, tw, G + 1], s = [];
  s.push({ t: 'call', fn: hooks.start });
  s.push({ t: 'break', u: tu, w: tw, y: G, hits: 4, item: 'air', snd: 'dig.grass', stand: st });
  s.push({ t: 'break', u: tu, w: tw, y: G - 1, hits: 4, snd: 'dig.gravel', stand: st });
  s.push({ t: 'look', u: tu, w: tw, y: G - 1 }, { t: 'wait', s: 0.6 }, { t: 'call', fn: hooks.proud }, { t: 'wait', s: 1.2 });
  // he turns to go home… straight over it
  s.push({ t: 'look', u: HUT.u0, w: tw, y: G + 2 }, { t: 'wait', s: 0.3 });
  s.push({ t: 'go', stand: [tu, tw, G - 1], walk: true, speed: 0.12 }, { t: 'call', fn: hooks.fell }, { t: 'wait', s: 1.4 });
  s.push({ t: 'look', u: tu - 2, w: tw, y: G + 2 }, { t: 'wait', s: 0.5 }, { t: 'call', fn: hooks.climb });
  s.push({ t: 'pillar', n: 2, b: 'dirt', item: 'dirt' }, { t: 'wait', s: 0.4 }, { t: 'look', u: tu, w: tw, y: G }, { t: 'wait', s: 0.8 });
  // "defences": a row of dirt and one torch
  s.push({ t: 'go', stand: [10, tw, G + 1], speed: 0.13 }, { t: 'call', fn: hooks.wall });
  for (let w = -24; w <= -20; w++) s.push({ t: 'place', u: 12, w, y: G + 1, b: 'dirt', dt: 5, stand: [10, tw, G + 1] });
  s.push({ t: 'place', u: 12, w: tw, y: G + 2, b: 'torch', dt: 8 }, { t: 'look', u: 12, w: tw, y: G + 2 }, { t: 'wait', s: 1 }, { t: 'call', fn: hooks.done }, { t: 'wait', s: 1.6 });
  return s;
}

/** Ring of cells (u, w) round a rectangle from the gate, going left. */
function yardRing() {
  const Y = YARD, out = [];
  for (let w = -1; w >= Y.w0; w--) out.push([Y.u0, w, 'front']);
  for (let u = Y.u0 + 1; u <= Y.u1; u++) out.push([u, Y.w0, 'left']);
  for (let w = Y.w0 + 1; w <= Y.w1; w++) out.push([Y.u1, w, 'back']);
  for (let u = Y.u1 - 1; u >= Y.u0; u--) out.push([u, Y.w1, 'right']);
  for (let w = Y.w1 - 1; w >= 1; w--) out.push([Y.u0, w, 'front']);
  return out;
}
/** The pro: a fence round the yard with lanterns, an iron golem, then two traps outside the gate. */
export function proYardPlan(hooks) {
  const G = R.GY, Y = YARD, g1 = G + 1, s = [];
  const inward = (u, w, side) => side === 'front' ? [u + 2, w] : side === 'back' ? [u - 2, w] : side === 'left' ? [u, w + 2] : [u, w - 2];
  s.push({ t: 'go', stand: [9, -1, g1], speed: 0.24 }, { t: 'call', fn: hooks.fence });
  // the gate first, open
  s.push({ t: 'place', u: Y.gate[0], w: Y.gate[1], y: g1, b: gateBlock(true), item: 'fence_gate', dt: 4, stand: [9, 0, g1] });
  const ring = yardRing();
  let stand = inward(...ring[0]);
  ring.forEach(([u, w, side], i) => {
    if (i % 4 === 0) { const [su, sw] = inward(...(ring[Math.min(ring.length - 1, i + 1)])); stand = [su, sw]; }
    if (i === 30) s.push({ t: 'call', fn: hooks.fenceBack });
    s.push({ t: 'place', u, w, y: g1, b: 'oak_fence', dt: 2, stand: [stand[0], stand[1], g1] });
  });
  // lanterns on the corner posts and by the gate
  s.push({ t: 'call', fn: hooks.lanterns });
  for (const [u, w, su, sw] of [[7, 1, 9, 2], [7, -1, 9, -2], [7, -7, 9, -5], [23, -7, 21, -5], [23, 7, 21, 5], [7, 7, 9, 5]])
    s.push({ t: 'place', u, w, y: G + 2, b: 'lantern', dt: 4, stand: [su, sw, g1] });
  // an iron golem: four iron blocks and a pumpkin
  const [gu, gw] = GOLEM, gst = [gu - 2, gw, g1];
  s.push({ t: 'call', fn: hooks.golem });
  s.push({ t: 'place', u: gu, w: gw, y: g1, b: 'iron_block', dt: 4, stand: gst }, { t: 'place', u: gu, w: gw, y: G + 2, b: 'iron_block', dt: 4 },
    { t: 'place', u: gu, w: gw - 1, y: G + 2, b: 'iron_block', dt: 4 }, { t: 'place', u: gu, w: gw + 1, y: G + 2, b: 'iron_block', dt: 4 },
    { t: 'place', u: gu, w: gw, y: G + 3, b: 'carved_pumpkin', dt: 6 }, { t: 'call', fn: hooks.golemUp }, { t: 'wait', s: 1.6 });
  // out of the gate: a pit trap on the path, and a TNT trap under a pressure plate
  s.push({ t: 'go', stand: [9, 0, g1], speed: 0.24 }, { t: 'go', stand: [5, 0, g1], speed: 0.2 }, { t: 'call', fn: hooks.pit });
  for (const [u, w] of PIT) for (const y of [G, G - 1, G - 2])
    s.push({ t: 'break', u, w, y, hits: 1, item: 'iron_shovel', snd: y === G ? 'dig.grass' : 'dig.gravel', stand: [u, 1, g1] });
  for (const [u, w] of PIT) s.push({ t: 'place', u, w, y: G - 2, b: 'web', dt: 4, stand: [u, 1, g1] });
  for (const [u, w] of PIT) s.push({ t: 'place', u, w, y: G, b: trapdoor(false), item: 'spruce_trapdoor', dt: 4, stand: [u, 1, g1] });
  s.push({ t: 'call', fn: hooks.pitDone }, { t: 'wait', s: 0.8 });
  const [tu, tw] = TNT, tst = [tu, tw + 2, g1];
  s.push({ t: 'go', stand: tst, speed: 0.22 }, { t: 'call', fn: hooks.tnt });
  s.push({ t: 'break', u: tu, w: tw, y: G, hits: 1, item: 'iron_shovel', snd: 'dig.grass', stand: tst }, { t: 'break', u: tu, w: tw, y: G - 1, hits: 1, snd: 'dig.gravel' });
  s.push({ t: 'place', u: tu, w: tw, y: G - 1, b: 'tnt', dt: 6 }, { t: 'place', u: tu, w: tw, y: G, b: 'grass_block', dt: 5 },
    { t: 'place', u: tu, w: tw, y: g1, b: 'stone_pressure_plate', dt: 6 }, { t: 'call', fn: hooks.tntDone }, { t: 'wait', s: 1 });
  // back in, gate shut, and wait for the night at the door
  s.push({ t: 'go', stand: [5, 0, g1], speed: 0.24 }, { t: 'go', stand: [9, 0, g1], speed: 0.24 });
  s.push({ t: 'place', u: Y.gate[0], w: Y.gate[1], y: g1, b: gateBlock(false), item: 'fence_gate', dt: 6, stand: [9, 0, g1] });
  s.push({ t: 'go', stand: [12, 0, g1], speed: 0.2 }, { t: 'look', u: 4, w: 0, y: G + 2 }, { t: 'call', fn: hooks.ready }, { t: 'wait', s: 1.5 });
  return s;
}
