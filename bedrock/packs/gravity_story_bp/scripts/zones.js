// Six locations, built with vanilla blocks around a zone origin (ground level = y 0, floor at y -1).
import { builder, add, v, S, cmd } from './lib.js';

export const ZONE_GAP = 110;
export const ZONES = ['meadow', 'mountain', 'tnt', 'aquarium', 'sky', 'machine'];
export function zoneOrigin(i) { return add(S.base, v(i * ZONE_GAP, 0, 0)); }

/** Keep the zone's chunks loaded so it can be built before the player arrives. */
export function preload(i) {
  const o = zoneOrigin(i);
  cmd(`tickingarea add circle ${Math.floor(o.x)} ${Math.floor(o.y)} ${Math.floor(o.z + 6)} 4 gv_zone${i}`);
}
export function unload(i) { cmd(`tickingarea remove gv_zone${i}`); }

function ground(b, top = 'grass_block') {
  b.clear(-22, 0, -18, 22, 48, 32);
  b.fill(-22, -1, -18, 22, -1, 32, top);
}

const BUILD = {
  meadow(b) {
    ground(b);
    // house
    b.fill(5, 0, 4, 10, 3, 9, 'oak_planks'); b.fill(6, 0, 5, 9, 3, 8, 'air');
    for (const [x, z] of [[5, 4], [10, 4], [5, 9], [10, 9]]) b.fill(x, 0, z, x, 3, z, 'oak_log');
    b.fill(4, 4, 3, 11, 4, 10, 'spruce_planks'); b.fill(5, 5, 4, 10, 5, 9, 'spruce_planks'); b.fill(6, 6, 5, 9, 6, 8, 'spruce_planks');
    b.fill(7, 0, 4, 7, 1, 4, 'air'); b.set(6, 1, 4, 'glass_pane'); b.set(9, 1, 4, 'glass_pane');
    b.set(7, 2, 3, 'lantern');
    // trees
    for (const [x, z] of [[-6, 6], [-13, -2], [14, 14]]) {
      b.fill(x - 2, 3, z - 2, x + 2, 4, z + 2, 'oak_leaves'); b.fill(x - 1, 5, z - 1, x + 1, 6, z + 1, 'oak_leaves');
      b.fill(x, 0, z, x, 5, z, 'oak_log');
    }
    b.fill(-9, -1, -9, -3, -1, -4, 'water'); // pond
    for (const [x, z] of [[2, -3], [-2, 2], [3, 3], [-1, -5], [12, -2], [-10, 1], [0, 8]]) b.set(x, 0, z, 'poppy');
    for (const [x, z] of [[1, 5], [-3, 6], [13, 2], [-11, -6], [4, -6]]) b.set(x, 0, z, 'dandelion');
    b.fill(-5, -1, 18, 5, -1, 28, 'slime'); // bounce pad
    b.fill(-6, 0, 17, 6, 0, 17, 'oak_fence');
  },
  mountain(b) {
    ground(b);
    // stepped stone mountain, peak at (0, 27, 10)
    for (let h = 0; h <= 26; h++) {
      const r = Math.max(2, 13 - Math.floor(h / 2.2));
      b.fill(-r, h, 10 - r, r, h, 10 + r, h % 5 === 4 ? 'andesite' : 'stone');
    }
    b.fill(-2, 27, 8, 2, 27, 12, 'grass_block');
    b.set(0, 28, 12, 'poppy');
    b.fill(-3, 0, -3, 3, 3, -2, 'air'); // cave mouth facing the camera side
    b.fill(-2, 0, -2, 2, 2, 2, 'air');
    b.set(-2, 2, -3, 'torch'); b.set(2, 2, -3, 'torch');
    b.fill(-20, -1, -18, 20, -1, -8, 'coarse_dirt');
  },
  tnt(b) {
    ground(b, 'smooth_stone');
    // grid of TNT blocks that will chain-react
    for (let x = -12; x <= 12; x += 3) for (let z = 4; z <= 20; z += 3) b.set(x, 0, z, 'tnt');
    // a watch tower of stone bricks to stand on
    b.fill(-17, 0, -6, -13, 8, -2, 'stone_bricks'); b.fill(-16, 0, -5, -14, 8, -3, 'air');
    b.fill(-17, 9, -6, -13, 9, -2, 'spruce_planks');
    b.fill(18, 0, 8, 18, 4, 8, 'oak_log'); b.fill(-20, 0, 8, -20, 4, 8, 'oak_log');
  },
  aquarium(b) {
    ground(b, 'sand');
    b.fill(-20, -3, 8, 20, -1, 30, 'water'); // lagoon
    // glass water tower
    b.fill(-5, 0, -5, 5, 15, 5, 'glass'); b.fill(-4, 0, -4, 4, 15, 4, 'water');
    b.fill(-4, -1, -4, 4, -1, 4, 'sea_lantern');
    // sandstone pillars topped with sand by the lagoon
    for (const [x, z] of [[-14, 10], [-8, 14], [9, 12], [15, 16]]) {
      b.fill(x, 0, z, x + 1, 6, z + 1, 'sandstone'); b.fill(x, 7, z, x + 1, 10, z + 1, 'sand');
    }
    for (const [x, z] of [[12, -8], [-12, -6]]) { b.fill(x, 0, z, x, 4, z, 'jungle_log'); b.fill(x - 2, 5, z - 2, x + 2, 5, z + 2, 'jungle_leaves'); }
  },
  sky(b) {
    ground(b);
    b.fill(-22, -1, -18, 22, -1, 32, 'grass_block');
    const island = (cx, cy, cz, r, tree) => {
      b.fill(cx - r, cy, cz - r, cx + r, cy, cz + r, 'grass_block');
      b.fill(cx - r + 1, cy - 1, cz - r + 1, cx + r - 1, cy - 1, cz + r - 1, 'dirt');
      b.fill(cx - r + 2, cy - 3, cz - r + 2, cx + r - 2, cy - 2, cz + r - 2, 'stone');
      b.fill(cx - 1, cy - 5, cz - 1, cx + 1, cy - 4, cz + 1, 'stone');
      if (tree) { b.fill(cx - 2, cy + 4, cz - 2, cx + 2, cy + 5, cz + 2, 'azalea_leaves'); b.fill(cx, cy + 1, cz, cx, cy + 5, cz, 'oak_log'); }
    };
    island(0, 30, 0, 4, false);      // A: start
    island(14, 33, 8, 3, true);      // B
    island(-4, 36, 20, 5, true);     // C: big
    island(10, 40, 26, 2, false);    // D: tiny, highest
    b.fill(-4, 37, 20, -4, 39, 20, 'lightning_rod');
  },
  machine(b) {
    ground(b, 'deepslate');
    b.fill(-14, -1, -2, 14, -1, 26, 'polished_blackstone');
    // the gravity machine: obsidian monolith with crying obsidian veins
    b.fill(-2, 0, 10, 2, 14, 14, 'obsidian');
    for (let y = 1; y <= 13; y += 3) { b.fill(-2, y, 10, 2, y, 10, 'crying_obsidian'); b.fill(-2, y, 14, 2, y, 14, 'crying_obsidian'); }
    b.set(0, 15, 12, 'lodestone'); b.set(0, 16, 12, 'beacon');
    b.fill(-1, 0, 9, 1, 2, 9, 'respawn_anchor');
    // four pillars for end crystals
    for (const [x, z] of [[-9, 3], [9, 3], [-9, 21], [9, 21]]) { b.fill(x, 0, z, x, 7, z, 'obsidian'); b.set(x, 8, z, 'bedrock'); }
    // ring of end rods
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; b.set(Math.round(Math.cos(a) * 7), 0, 12 + Math.round(Math.sin(a) * 7), 'end_rod'); }
    // hidden TNT under the monolith for the finale
    b.fill(-2, -1, 10, 2, -1, 14, 'tnt');
  },
};

export function buildZone(i) { BUILD[ZONES[i]](builder(zoneOrigin(i))); }
