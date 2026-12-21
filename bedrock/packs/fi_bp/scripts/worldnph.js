// "Noob vs Pro vs Hacker: the house": a flat grass stage in front of the player and the three builds,
// each one a list of timed steps (lists of commands) the story runs. Route frame: u forward, w right.
//
//   noob's dirt house      u 16 .. 21, w -28 .. -23   (a pillar of dirt at u 15)
//   pro's two-storey house u 14 .. 26, w  -7 ..  7    (porch and balcony to u 11, garden u 3 .. 10, pond, chimney)
//   hacker's castle        u 20 .. 44, w  18 .. 42    (moat, four round towers with spires, a keep with a beacon)
import { R, fillB, setB, fillNow, setNow, clearQueue } from './world.js';
import { rng } from './core.js';

export const STAGE = { u0: -22, u1: 66, w0: -42, w1: 56, up: 50 };
export const HUT = { u0: 16, u1: 21, w0: -28, w1: -23, door: [16, -26], hole: [17, -24], hole2: [19, -26], pillar: [15, -24] };
export const HOUSE = { u0: 14, u1: 26, w0: -7, w1: 7, c: [20, 0], top: 18 };
export const CASTLE = { u0: 20, u1: 44, w0: 18, w1: 42, c: [32, 30], H: 11, T: 20, K: 26, keep: [27, 37, 25, 35] };

// ---------- directions in the route frame (the frame is always lined up with the world axes) ----------
/** Bedrock stairs facing (weirdo_direction 0 east, 1 west, 2 south, 3 north) so they rise toward route direction (du, dw). */
function stairDir(du, dw) {
  const x = R.f.x * du + R.r.x * dw, z = R.f.z * du + R.r.z * dw;
  return x > 0 ? 0 : x < 0 ? 1 : z > 0 ? 2 : 3;
}
const stairs = (b, du, dw) => `${b} ["weirdo_direction"=${stairDir(du, dw)},"upside_down_bit"=false]`;
/** A log lying along the route's u (or w) axis. */
const logAlong = (b, axis) => { const x = axis === 'u' ? R.f.x !== 0 : R.r.x !== 0; return `${b} ["pillar_axis"="${x ? 'x' : 'z'}"]`; };
const leaves = b => `${b} ["persistent_bit"=true]`;

/** The stage: flat grass, sky cleared, a few trees and flowers at the edges. */
export function buildStage() {
  clearQueue();
  const G = R.GY, S = STAGE, r = rng(77);
  fillB(S.u0, S.u1, S.w0, S.w1, G + 1, G + S.up, 'air');
  fillB(S.u0, S.u1, S.w0, S.w1, G - 3, G - 1, 'dirt');
  fillB(S.u0, S.u1, S.w0, S.w1, G, G, 'grass_block');
  for (let i = 0; i < 420; i++) {
    const u = S.u0 + Math.floor(r() * (S.u1 - S.u0)), w = S.w0 + Math.floor(r() * (S.w1 - S.w0));
    if (busy(u, w, 2)) continue;
    setB(u, w, G + 1, r() < 0.8 ? 'short_grass' : ['poppy', 'dandelion', 'cornflower', 'azure_bluet', 'oxeye_daisy'][Math.floor(r() * 5)]);
  }
  // trees around the edges (out of the builds' and the cameras' way)
  for (const [u, w] of [[58, -34], [60, -12], [58, 10], [60, 52], [44, -38], [52, -22], [-16, 50], [6, 52], [-18, -38]]) tree(u, w, 4 + Math.floor(r() * 2));
}
function busy(u, w, m) {
  const inBox = (a, b, c, d) => u >= a - m && u <= b + m && w >= c - m && w <= d + m;
  return inBox(HUT.u0 - 2, HUT.u1, HUT.w0, HUT.w1) || inBox(2, 28, -14, 10) || inBox(15, 48, 14, 46) || inBox(0, 14, 28, 32);
}
function tree(u, w, h) {
  const G = R.GY;
  fillB(u - 2, u + 2, w - 2, w + 2, G + h - 1, G + h, leaves('oak_leaves'));
  fillB(u - 1, u + 1, w - 1, w + 1, G + h + 1, G + h + 2, leaves('oak_leaves'));
  fillB(u, u, w, w, G + 1, G + h, 'oak_log');
}

// ---------- the noob's house: dirt (and whatever else was in his pockets), block by block ----------
/** Single setblock commands in build order (walls layer by layer, then the roof with two holes). */
export function hutBlocks() {
  const G = R.GY, H = HUT, out = [], r = rng(5);
  const ring = [];
  for (let u = H.u0; u <= H.u1; u++) ring.push([u, H.w1]);
  for (let w = H.w1 - 1; w >= H.w0; w--) ring.push([H.u1, w]);
  for (let u = H.u1 - 1; u >= H.u0; u--) ring.push([u, H.w0]);
  for (let w = H.w0 + 1; w < H.w1; w++) ring.push([H.u0, w]);
  for (let y = G + 1; y <= G + 4; y++) for (const [u, w] of ring) {
    if (u === H.door[0] && w === H.door[1] && y <= G + 2) continue;               // the doorway
    if (u === H.u0 && w === H.w1 - 1 && y === G + 2) { out.push(setNow(u, w, y, 'glass')); continue; }   // one lonely window
    if (u === H.u0 + 3 && w === H.w0 && y === G + 3) continue;                     // a hole for a window
    const k = r();
    out.push(setNow(u, w, y, k < 0.12 ? 'cobblestone' : k < 0.18 ? 'oak_log' : k < 0.22 ? 'sand' : 'dirt'));
  }
  for (let u = H.u0; u <= H.u1; u++) for (let w = H.w1; w >= H.w0; w--) {
    if ((u === H.hole[0] && w === H.hole[1]) || (u === H.hole2[0] && w === H.hole2[1])) continue;   // forgot two blocks
    out.push(setNow(u, w, G + 5, r() < 0.15 ? 'oak_planks' : 'dirt'));
  }
  // a "chimney": one column of dirt with a torch on top
  out.push(setNow(H.u1 - 1, H.w0 + 1, G + 6, 'dirt'), setNow(H.u1 - 1, H.w0 + 1, G + 7, 'dirt'), setNow(H.u1 - 1, H.w0 + 1, G + 8, 'torch'));
  return out;
}

// ---------- the pro's house: two storeys, row by row ----------
/** Steps: [seconds from the start of the build, commands]. */
export function houseSteps() {
  const G = R.GY, H = HOUSE, s = [];
  let t = 0;
  const at = (dt, cmds) => { t += dt; s.push([t, cmds]); };
  const F = (u0, u1, w0, w1, y0, y1, b) => fillNow(u0, u1, w0, w1, y0, y1, b);
  const postsU = [14, 18, 22, 26], postsW = [-7, -3, 3, 7];
  const ringAt = (y, b) => [...F(H.u0, H.u0, H.w0, H.w1, y, y, b), ...F(H.u1, H.u1, H.w0, H.w1, y, y, b),
    ...F(H.u0, H.u1, H.w0, H.w0, y, y, b), ...F(H.u0, H.u1, H.w1, H.w1, y, y, b)];
  const beam = y => [...F(H.u0, H.u0, H.w0, H.w1, y, y, logAlong('dark_oak_log', 'w')), ...F(H.u1, H.u1, H.w0, H.w1, y, y, logAlong('dark_oak_log', 'w')),
    ...F(H.u0 + 1, H.u1 - 1, H.w0, H.w0, y, y, logAlong('dark_oak_log', 'u')), ...F(H.u0 + 1, H.u1 - 1, H.w1, H.w1, y, y, logAlong('dark_oak_log', 'u'))];
  const posts = (y0, y1, b) => [...postsU.flatMap(u => [H.w0, H.w1].flatMap(w => F(u, u, w, w, y0, y1, b))),
    ...postsW.flatMap(w => [H.u0, H.u1].flatMap(u => F(u, u, w, w, y0, y1, b)))];
  const windows = (y0, y1) => [
    ...[[-6, -4], [4, 6]].flatMap(([a, b]) => [H.u0, H.u1].flatMap(u => F(u, u, a, b, y0, y1, 'glass_pane'))),
    ...F(H.u1, H.u1, -1, 1, y0, y1, 'glass_pane'),
    ...[[15, 17], [19, 21], [23, 25]].flatMap(([a, b]) => [H.w0, H.w1].flatMap(w => F(a, b, w, w, y0, y1, 'glass_pane'))),
  ];

  // foundation, row by row, and the porch
  for (let u = H.u0; u <= H.u1; u++) at(0.06, F(u, u, H.w0, H.w1, G, G, 'stone_bricks'));
  at(0.12, [...F(H.u0 + 1, H.u1 - 1, H.w0 + 1, H.w1 - 1, G, G, 'spruce_planks'), ...F(11, 13, -4, 4, G, G, 'polished_andesite')]);
  // ground floor: stone
  for (let y = G + 1; y <= G + 4; y++) {
    const b = y === G + 1 ? 'cobblestone' : 'stone_bricks';
    at(0.1, [...F(H.u0, H.u0, H.w0, H.w1, y, y, b), ...F(H.u1, H.u1, H.w0, H.w1, y, y, b)]);
    at(0.1, [...F(H.u0, H.u1, H.w0, H.w0, y, y, b), ...F(H.u0, H.u1, H.w1, H.w1, y, y, b)]);
  }
  at(0.15, posts(G + 1, G + 4, 'stripped_dark_oak_log'));
  at(0.15, [...windows(G + 2, G + 3), ...F(H.u0, H.u0, -1, 1, G + 1, G + 3, 'air')]);
  // the beam and the floor between the storeys
  at(0.15, [...beam(G + 5), ...F(H.u0 + 1, H.u1 - 1, H.w0 + 1, H.w1 - 1, G + 5, G + 5, 'dark_oak_planks')]);
  // upper floor: timber frame
  for (let y = G + 6; y <= G + 9; y++) at(0.1, ringAt(y, 'birch_planks'));
  at(0.15, posts(G + 6, G + 9, 'dark_oak_log'));
  at(0.15, [...windows(G + 7, G + 8), ...F(H.u0, H.u0, -1, 1, G + 6, G + 8, 'glass_pane')]);
  at(0.15, beam(G + 10));
  // the roof: deepslate tile stairs up both slopes, gable ends in planks
  const half = (H.u1 - H.u0) / 2 + 1;                       // 7 rows a side (eaves one block out)
  for (let k = 0; k < half; k++) {
    const y = G + 11 + k, uf = H.u0 - 1 + k, ub = H.u1 + 1 - k, cmds = [];
    cmds.push(...F(uf, uf, H.w0 - 1, H.w1 + 1, y, y, stairs('deepslate_tile_stairs', 1, 0)));
    cmds.push(...F(ub, ub, H.w0 - 1, H.w1 + 1, y, y, stairs('deepslate_tile_stairs', -1, 0)));
    if (ub - uf > 1) cmds.push(...[H.w0, H.w1].flatMap(w => F(uf + 1, ub - 1, w, w, y, y, 'spruce_planks')));
    at(0.22, cmds);
  }
  const ridge = G + 11 + half - 1;
  at(0.2, [...F(H.c[0], H.c[0], H.w0 - 1, H.w1 + 1, ridge, ridge, 'deepslate_tiles'), ...F(H.c[0], H.c[0], H.w0 - 1, H.w1 + 1, ridge + 1, ridge + 1, 'deepslate_tile_slab'),
    ...[H.w0, H.w1].flatMap(w => F(H.c[0] - 1, H.c[0] + 1, w, w, G + 12, G + 13, 'glass_pane'))]);
  // the balcony over the porch, held up by two posts
  at(0.2, [...F(12, 13, -3, 3, G + 5, G + 5, 'dark_oak_planks'), ...[-3, 3].flatMap(w => F(12, 12, w, w, G + 1, G + 4, 'dark_oak_log'))]);
  at(0.2, [...F(12, 12, -3, 3, G + 6, G + 6, 'spruce_fence'), ...F(13, 13, -3, -3, G + 6, G + 6, 'spruce_fence'), ...F(13, 13, 3, 3, G + 6, G + 6, 'spruce_fence'),
    setNow(12, -3, G + 7, 'lantern'), setNow(12, 3, G + 7, 'lantern'), setNow(13, 0, G + 4, 'lantern ["hanging"=true]')]);
  // the chimney on the side
  for (let y = G + 1; y <= G + 19; y += 7) at(0.12, F(22, 23, H.w1 + 1, H.w1 + 2, y, Math.min(G + 19, y + 6), 'stone_bricks'));
  at(0.15, [setNow(22, H.w1 + 1, G + 20, 'campfire'), setNow(23, H.w1 + 2, G + 20, 'campfire')]);
  // inside: lights and furniture you see through the windows
  at(0.2, [...[[16, -5], [16, 5], [24, -5], [24, 5], [20, 0]].flatMap(([u, w]) => [setNow(u, w, G + 4, 'lantern ["hanging"=true]'), setNow(u, w, G + 9, 'lantern ["hanging"=true]')]),
    ...F(25, 25, -6, -4, G + 1, G + 3, 'bookshelf'), ...F(25, 25, 4, 6, G + 1, G + 3, 'bookshelf'),
    setNow(15, -6, G + 1, 'crafting_table'), setNow(15, 6, G + 1, 'furnace'), setNow(15, 5, G + 1, 'chest'), setNow(20, -6, G + 6, 'bookshelf'), setNow(20, 6, G + 6, 'bookshelf')]);
  // the garden: path, hedges, flowers, lamp posts, a pond
  at(0.2, F(3, 10, -1, 1, G, G, 'grass_path'));
  at(0.2, [...F(3, 10, -5, -5, G + 1, G + 1, leaves('azalea_leaves')), ...F(3, 10, 5, 5, G + 1, G + 1, leaves('azalea_leaves')),
    ...F(H.u0, H.u1, H.w0 - 1, H.w0 - 1, G + 1, G + 1, leaves('azalea_leaves_flowered')), ...F(H.u0, H.u1, H.w1 + 3, H.w1 + 3, G + 1, G + 1, leaves('azalea_leaves_flowered'))]);
  const fl = ['poppy', 'dandelion', 'cornflower', 'azure_bluet', 'allium', 'oxeye_daisy', 'red_tulip', 'lily_of_the_valley'];
  at(0.2, [3, 4, 5, 6, 7, 8, 9, 10].flatMap((u, i) => [setNow(u, -3, G + 1, fl[i]), setNow(u, 3, G + 1, fl[(i + 3) % 8]), setNow(u, -4, G + 1, fl[(i + 5) % 8]), setNow(u, 4, G + 1, fl[(i + 1) % 8])]));
  at(0.2, [[4, -2], [4, 2], [9, -2], [9, 2]].flatMap(([u, w]) => [...F(u, u, w, w, G + 1, G + 2, 'spruce_fence'), setNow(u, w, G + 3, 'lantern')]));
  at(0.2, [...F(3, 8, -13, -9, G - 1, G, 'water'), ...F(2, 9, -14, -14, G, G, 'mossy_cobblestone'), ...F(2, 9, -8, -8, G, G, 'mossy_cobblestone'),
    ...F(2, 2, -13, -9, G, G, 'mossy_cobblestone'), ...F(9, 9, -13, -9, G, G, 'mossy_cobblestone')]);
  at(0.15, [setNow(4, -12, G + 1, 'waterlily'), setNow(6, -10, G + 1, 'waterlily'), setNow(7, -12, G + 1, 'waterlily')]);
  return s;
}

// ---------- the hacker's castle: it rises out of the ground ----------
/** A round-ish tower layer: (2r+1) square around (cu, cw) without its corners. */
function towerFills(cu, cw, r, y, b) {
  return [...fillNow(cu - r + 1, cu + r - 1, cw - r, cw + r, y, y, b), ...fillNow(cu - r, cu + r, cw - r + 1, cw + r - 1, y, y, b)];
}
export function towers() { const C = CASTLE; return [[C.u0, C.w0], [C.u0, C.w1], [C.u1, C.w0], [C.u1, C.w1]]; }

/** One list of commands per layer, from the moat to the tips of the spires. */
export function castleLayers() {
  const G = R.GY, C = CASTLE, [k0, k1, k2, k3] = C.keep, layers = [];
  // first the moat is dug (the water comes in the finish)
  layers.push([...fillNow(C.u0 - 4, C.u1 + 4, C.w0 - 4, C.w1 + 4, G - 1, G, 'air'), ...fillNow(C.u0 - 4, C.u1 + 4, C.w0 - 4, C.w1 + 4, G - 2, G - 2, 'stone_bricks'),
    ...fillNow(C.u0 - 2, C.u1 + 2, C.w0 - 2, C.w1 + 2, G - 1, G, 'grass_block')]);
  for (let y = G + 1; y <= G + C.T + 8; y++) {
    const cmds = [], h = y - G;
    if (h <= C.H) {
      const b = h <= 2 ? 'deepslate_bricks' : h === C.H - 1 ? 'gold_block' : 'quartz_bricks';
      cmds.push(...fillNow(C.u0, C.u0, C.w0, C.w1, y, y, b), ...fillNow(C.u1, C.u1, C.w0, C.w1, y, y, b),
        ...fillNow(C.u0, C.u1, C.w0, C.w0, y, y, b), ...fillNow(C.u0, C.u1, C.w1, C.w1, y, y, b));
    }
    if (h <= C.K) cmds.push(...fillNow(k0, k1, k2, k3, y, y, h <= 2 ? 'deepslate_bricks' : h % 6 === 0 ? 'gold_block' : 'quartz_bricks'));
    for (const [u, w] of towers()) {
      if (h <= C.T) cmds.push(...towerFills(u, w, 3, y, h <= 2 ? 'deepslate_bricks' : h === C.T ? 'gold_block' : 'quartz_bricks'));
      else if (h === C.T + 1) cmds.push(...towerFills(u, w, 4, y, 'dark_prismarine'));          // the eaves of the spire
      else if (h <= C.T + 5) { const r = C.T + 5 - h; cmds.push(...fillNow(u - r, u + r, w - r, w + r, y, y, h % 2 ? 'dark_prismarine' : 'prismarine_bricks')); }
      else if (h <= C.T + 7) cmds.push(setNow(u, w, y, 'gold_block'));
      else cmds.push(setNow(u, w, y, 'end_rod'));
    }
    layers.push(cmds);
  }
  return layers;
}
/** Everything that appears in one flash once the walls are up. */
export function castleFinish() {
  const G = R.GY, C = CASTLE, [cu, cw] = C.c, [k0, k1, k2, k3] = C.keep, out = [];
  const F = (u0, u1, w0, w1, y0, y1, b) => out.push(...fillNow(u0, u1, w0, w1, y0, y1, b));
  // the moat and the bridge over it
  F(C.u0 - 4, C.u1 + 4, C.w0 - 4, C.w1 + 4, G - 1, G, 'water');
  F(C.u0 - 2, C.u1 + 2, C.w0 - 2, C.w1 + 2, G - 1, G, 'grass_block');
  F(C.u0 - 6, C.u0 - 1, cw - 2, cw + 2, G, G, 'dark_oak_planks');
  F(C.u0 - 6, C.u0 - 1, cw - 3, cw - 3, G + 1, G + 1, 'dark_oak_fence'); F(C.u0 - 6, C.u0 - 1, cw + 3, cw + 3, G + 1, G + 1, 'dark_oak_fence');
  F(C.u0 - 18, C.u0 - 7, cw - 1, cw + 1, G, G, 'polished_blackstone_bricks');
  // the walk on top of the walls, battlements, and the keep's roof
  F(C.u0 + 1, C.u1 - 1, C.w0 + 1, C.w0 + 2, G + C.H, G + C.H, 'polished_andesite'); F(C.u0 + 1, C.u1 - 1, C.w1 - 2, C.w1 - 1, G + C.H, G + C.H, 'polished_andesite');
  F(C.u0 + 1, C.u0 + 2, C.w0 + 1, C.w1 - 1, G + C.H, G + C.H, 'polished_andesite'); F(C.u1 - 2, C.u1 - 1, C.w0 + 1, C.w1 - 1, G + C.H, G + C.H, 'polished_andesite');
  for (let k = 0; k <= C.u1 - C.u0; k += 2) {
    out.push(setNow(C.u0 + k, C.w0, G + C.H + 1, 'quartz_bricks'), setNow(C.u0 + k, C.w1, G + C.H + 1, 'quartz_bricks'));
    out.push(setNow(C.u0, C.w0 + k, G + C.H + 1, 'quartz_bricks'), setNow(C.u1, C.w0 + k, G + C.H + 1, 'quartz_bricks'));
  }
  for (let k = 0; k <= k1 - k0; k += 2) {
    out.push(setNow(k0 + k, k2, G + C.K + 1, 'quartz_bricks'), setNow(k0 + k, k3, G + C.K + 1, 'quartz_bricks'));
    out.push(setNow(k0, k2 + k, G + C.K + 1, 'quartz_bricks'), setNow(k1, k2 + k, G + C.K + 1, 'quartz_bricks'));
  }
  F(k0 + 1, k1 - 1, k2 + 1, k3 - 1, G + C.K, G + C.K, 'polished_andesite');
  // the beacon on the keep, its beam blue
  F(cu - 1, cu + 1, cw - 1, cw + 1, G + C.K, G + C.K, 'diamond_block');
  out.push(setNow(cu, cw, G + C.K + 1, 'beacon'), setNow(cu, cw, G + C.K + 2, 'light_blue_stained_glass'));
  // the gate: an arch with a gold lintel and a portcullis half up
  F(C.u0, C.u0, cw - 2, cw + 2, G + 1, G + 5, 'air');
  F(C.u0, C.u0, cw - 3, cw + 3, G + 6, G + 6, 'gold_block');
  F(C.u0, C.u0, cw - 2, cw + 2, G + 5, G + 5, 'iron_bars');
  out.push(setNow(C.u0 - 1, cw - 3, G + 3, 'soul_lantern'), setNow(C.u0 - 1, cw + 3, G + 3, 'soul_lantern'));
  // windows: tall blue glass in the walls, the keep and the towers, sea lanterns over them
  for (const w of [C.w0 + 5, C.w0 + 8, C.w1 - 8, C.w1 - 5]) { F(C.u0, C.u0, w, w, G + 4, G + 8, 'light_blue_stained_glass'); out.push(setNow(C.u0, w, G + 9, 'sea_lantern')); }
  for (const w of [k2 + 2, cw, k3 - 2]) { F(k0, k0, w, w, G + C.H + 3, G + C.K - 3, 'light_blue_stained_glass'); out.push(setNow(k0, w, G + C.K - 2, 'sea_lantern')); }
  for (const [u, w] of towers()) for (const [du, dw] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) {
    F(u + du, u + du, w + dw, w + dw, G + 6, G + 9, 'light_blue_stained_glass');
    F(u + du, u + du, w + dw, w + dw, G + 14, G + 17, 'light_blue_stained_glass');
  }
  // the courtyard path, lanterns on the walls
  F(C.u0 + 1, k0 - 1, cw - 1, cw + 1, G, G, 'polished_blackstone_bricks');
  for (const [u, w] of [[C.u0 + 4, C.w0], [C.u0 + 4, C.w1], [C.u0 + 8, C.w0], [C.u0 + 8, C.w1]]) out.push(setNow(u, w, G + C.H + 2, 'soul_lantern'));
  return out;
}
