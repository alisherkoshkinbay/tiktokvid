// "Noob vs Pro vs Hacker: the house": a flat grass stage in front of the player and the three builds,
// each one a list of timed steps (lists of commands) the story runs. Route frame: u forward, w right.
//
//   noob's dirt hut      u 15 .. 18, w -18 .. -15
//   pro's house          u 15 .. 21, w  -3 ..  3   (roof overhang u 14 .. 22, w -4 .. 4)
//   hacker's castle      u 19 .. 33, w  15 .. 29   (towers at the corners)
import { R, fillB, setB, fillNow, setNow, clearQueue } from './world.js';
import { rng } from './core.js';

export const STAGE = { u0: -16, u1: 52, w0: -36, w1: 42, up: 34 };
export const HUT = { u0: 15, u1: 18, w0: -18, w1: -15, door: [15, -17], hole: [16, -16], pillar: [14, -16] };
export const HOUSE = { u0: 15, u1: 21, w0: -3, w1: 3, c: [18, 0] };
export const CASTLE = { u0: 20, u1: 32, w0: 16, w1: 28, c: [26, 22], H: 12 };

/** The stage: flat grass, sky cleared, a few trees and flowers at the edges. */
export function buildStage() {
  clearQueue();
  const G = R.GY, S = STAGE, r = rng(77);
  fillB(S.u0, S.u1, S.w0, S.w1, G + 1, G + S.up, 'air');
  fillB(S.u0, S.u1, S.w0, S.w1, G - 3, G - 1, 'dirt');
  fillB(S.u0, S.u1, S.w0, S.w1, G, G, 'grass_block');
  for (let i = 0; i < 260; i++) {
    const u = S.u0 + Math.floor(r() * (S.u1 - S.u0)), w = S.w0 + Math.floor(r() * (S.w1 - S.w0));
    if (busy(u, w, 3)) continue;
    setB(u, w, G + 1, r() < 0.8 ? 'short_grass' : ['poppy', 'dandelion', 'cornflower', 'azure_bluet', 'oxeye_daisy'][Math.floor(r() * 5)]);
  }
  // trees along the far edge and the sides (out of the builds' way)
  for (const [u, w] of [[46, -30], [48, -12], [47, 6], [44, 36], [30, -32], [2, -33], [6, 38], [40, -22], [-8, 30], [-10, -28]]) tree(u, w, 4 + Math.floor(r() * 2));
}
function busy(u, w, m) {
  const inBox = (a, b, c, d) => u >= a - m && u <= b + m && w >= c - m && w <= d + m;
  return inBox(HUT.u0 - 2, HUT.u1, HUT.w0, HUT.w1) || inBox(HOUSE.u0 - 6, HOUSE.u1 + 1, HOUSE.w0 - 1, HOUSE.w1 + 1) ||
    inBox(CASTLE.u0 - 6, CASTLE.u1 + 1, CASTLE.w0 - 1, CASTLE.w1 + 1) || (u < 12 && Math.abs(w) < 40 && u > -4);
}
function tree(u, w, h) {
  const G = R.GY;
  fillB(u - 2, u + 2, w - 2, w + 2, G + h - 1, G + h, 'oak_leaves ["persistent_bit"=true]');
  fillB(u - 1, u + 1, w - 1, w + 1, G + h + 1, G + h + 2, 'oak_leaves ["persistent_bit"=true]');
  fillB(u, u, w, w, G + 1, G + h, 'oak_log');
}

// ---------- the noob's hut: dirt, block by block ----------
/** Single setblock commands in build order (walls layer by layer, then the roof with two holes). */
export function hutBlocks() {
  const G = R.GY, H = HUT, out = [];
  const ring = [];
  for (let u = H.u0; u <= H.u1; u++) ring.push([u, H.w1]);
  for (let w = H.w1 - 1; w >= H.w0; w--) ring.push([H.u1, w]);
  for (let u = H.u1 - 1; u >= H.u0; u--) ring.push([u, H.w0]);
  for (let w = H.w0 + 1; w < H.w1; w++) ring.push([H.u0, w]);
  for (let y = G + 1; y <= G + 3; y++) for (const [u, w] of ring) {
    if (u === H.door[0] && w === H.door[1] && y <= G + 2) continue;          // the doorway
    if (u === 17 && w === H.w0 && y === G + 2) continue;                       // a window
    out.push(setNow(u, w, y, 'dirt'));
  }
  for (let u = H.u0; u <= H.u1; u++) for (let w = H.w1; w >= H.w0; w--) {
    if ((u === H.hole[0] && w === H.hole[1]) || (u === 17 && w === -17)) continue;   // forgot two blocks
    out.push(setNow(u, w, G + 4, 'dirt'));
  }
  return out;
}

// ---------- the pro's house: fast, row by row ----------
/** Steps: [seconds from the start of the build, commands]. */
export function houseSteps() {
  const G = R.GY, H = HOUSE, s = [];
  let t = 0;
  const at = (dt, cmds) => { t += dt; s.push([t, cmds]); };
  for (let u = H.u0; u <= H.u1; u++) at(0.07, fillNow(u, u, H.w0, H.w1, G, G, 'cobblestone'));
  at(0.1, fillNow(H.u0 + 1, H.u1 - 1, H.w0 + 1, H.w1 - 1, G, G, 'oak_planks'));
  for (let y = G + 1; y <= G + 4; y++) {
    at(0.12, [...fillNow(H.u0, H.u0, H.w0, H.w1, y, y, 'oak_planks'), ...fillNow(H.u1, H.u1, H.w0, H.w1, y, y, 'oak_planks')]);
    at(0.12, [...fillNow(H.u0, H.u1, H.w0, H.w0, y, y, 'oak_planks'), ...fillNow(H.u0, H.u1, H.w1, H.w1, y, y, 'oak_planks')]);
  }
  at(0.15, [H.u0, H.u1].flatMap(u => [H.w0, H.w1].flatMap(w => fillNow(u, u, w, w, G + 1, G + 4, 'stripped_spruce_log'))));
  at(0.15, [
    ...fillNow(H.u0, H.u0, 0, 0, G + 1, G + 2, 'air'),                                        // doorway
    ...[-2, 2].flatMap(w => fillNow(H.u0, H.u0, w, w, G + 2, G + 3, 'glass')),
    ...[17, 19].flatMap(u => [H.w0, H.w1].flatMap(w => fillNow(u, u, w, w, G + 2, G + 3, 'glass'))),
    ...fillNow(H.u1, H.u1, -1, 1, G + 2, G + 3, 'glass'),
  ]);
  // stepped roof
  for (let k = 0; k <= 4; k++) at(0.22, fillNow(H.u0 - 1 + k, H.u1 + 1 - k, H.w0 - 1 + k, H.w1 + 1 - k, G + 5 + k, G + 5 + k, k % 2 ? 'spruce_planks' : 'dark_oak_planks'));
  at(0.2, [...fillNow(H.u1 - 1, H.u1 - 1, 2, 2, G + 5, G + 9, 'cobblestone'), setNow(H.u1 - 1, 2, G + 10, 'campfire')]);
  // the finishing touches
  at(0.2, [setNow(H.u0 - 1, -2, G + 1, 'lantern'), setNow(H.u0 - 1, 2, G + 1, 'lantern'),
    ...fillNow(H.u0 - 5, H.u0 - 1, 0, 0, G, G, 'grass_path')]);
  at(0.2, [-3, -2, 2, 3].map((w, i) => setNow(H.u0 - 2, w, G + 1, ['poppy', 'dandelion', 'cornflower', 'azure_bluet'][i])));
  at(0.15, [setNow(H.u0 + 1, -2, G + 1, 'crafting_table'), setNow(H.u0 + 1, 2, G + 1, 'furnace'), setNow(H.u1 - 1, -2, G + 1, 'chest')]);
  return s;
}

// ---------- the hacker's castle: it rises out of the ground ----------
export function castleLayers() {
  const G = R.GY, C = CASTLE, layers = [];
  const towers = [[C.u0 - 1, C.w0 - 1], [C.u0 - 1, C.w1 - 1], [C.u1 - 1, C.w0 - 1], [C.u1 - 1, C.w1 - 1]];
  for (let y = G + 1; y <= G + C.H + 5; y++) {
    const cmds = [];
    if (y <= G + C.H) {
      const b = y === G + C.H ? 'chiseled_stone_bricks' : y % 4 === 0 ? 'mossy_stone_bricks' : 'stone_bricks';
      cmds.push(...fillNow(C.u0, C.u0, C.w0, C.w1, y, y, b), ...fillNow(C.u1, C.u1, C.w0, C.w1, y, y, b),
        ...fillNow(C.u0, C.u1, C.w0, C.w0, y, y, b), ...fillNow(C.u0, C.u1, C.w1, C.w1, y, y, b));
    }
    for (const [u, w] of towers) cmds.push(...fillNow(u, u + 2, w, w + 2, y, y, y === G + C.H + 5 ? 'polished_blackstone_bricks' : 'deepslate_bricks'));
    layers.push(cmds);
  }
  return layers;
}
/** Everything that appears in one flash once the walls are up. */
export function castleFinish() {
  const G = R.GY, C = CASTLE, [cu, cw] = C.c, out = [];
  out.push(...fillNow(C.u0 + 1, C.u1 - 1, C.w0 + 1, C.w1 - 1, G + C.H, G + C.H, 'polished_andesite'));           // the roof
  for (let k = 0; k <= C.u1 - C.u0; k += 2) {                                                                     // battlements
    out.push(setNow(C.u0 + k, C.w0, G + C.H + 1, 'stone_bricks'), setNow(C.u0 + k, C.w1, G + C.H + 1, 'stone_bricks'));
    out.push(setNow(C.u0, C.w0 + k, G + C.H + 1, 'stone_bricks'), setNow(C.u1, C.w0 + k, G + C.H + 1, 'stone_bricks'));
  }
  for (const [u, w] of [[C.u0 - 1, C.w0 - 1], [C.u0 - 1, C.w1 - 1], [C.u1 - 1, C.w0 - 1], [C.u1 - 1, C.w1 - 1]]) {
    out.push(...fillNow(u, u + 2, w, w + 2, G + C.H + 6, G + C.H + 6, 'purple_stained_glass'), setNow(u + 1, w + 1, G + C.H + 7, 'sea_lantern'));
    out.push(...fillNow(u + 1, u + 1, w + 1, w + 1, G + 4, G + 9, 'glass'));
  }
  out.push(...fillNow(C.u0, C.u0, cw - 1, cw + 1, G + 1, G + 5, 'air'), ...fillNow(C.u0, C.u0, cw - 2, cw + 2, G + 6, G + 6, 'gold_block'));   // the gate
  for (const w of [C.w0 + 3, C.w1 - 3]) out.push(...fillNow(C.u0, C.u0, w, w, G + 6, G + 9, 'light_blue_stained_glass'));
  out.push(...fillNow(C.u0, C.u1, C.w0, C.w1, G + C.H - 1, G + C.H - 1, 'gold_block replace stone_bricks'));
  out.push(...fillNow(cu - 1, cu + 1, cw - 1, cw + 1, G + C.H, G + C.H, 'diamond_block'), setNow(cu, cw, G + C.H + 1, 'beacon'));
  out.push(...fillNow(C.u0 - 4, C.u0 - 1, cw - 1, cw + 1, G, G, 'polished_blackstone_bricks'));                    // a path to the gate
  out.push(setNow(C.u0 - 1, cw - 2, G + 1, 'soul_lantern'), setNow(C.u0 - 1, cw + 2, G + 1, 'soul_lantern'));
  return out;
}
