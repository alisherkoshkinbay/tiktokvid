// THE VALE — world builder: a farming village in a river valley, fields to the south, a misty bog with an
// old crypt to the north-west. Everything here is placed deterministically so every episode shot can rely on it.
import { B, mulberry, isCross } from '../blocks.js';
import { W, fbm, smooth } from '../world.js';

export const G = 20;                    // ground block level (walk surface is G + 1)
export const PLAZA = [0, 0];
export const BELL = [0.5, -7.5];        // bell frame centre (bell hangs here)
export const GOLEM = [-7.5, 0.5];       // Bellwright kneels here, facing east
export const WELL = [5.5, 4.5];
export const MILL = [-27, 22];
export const CRYPT = [-38, -40];
export const BOG = [-34, -32];
export const riverX = (z) => 31 + 5 * Math.sin(z / 17) + 2 * Math.sin(z / 7.3 + 1);
export const BRIDGE = { z0: 0, z1: 2 };

// x0,z0 = min corner, w along x, d along z, floors, roof axis, roof block, door side (n/s/e/w)
export const HOUSES = [
  { x0: -16, z0: -17, w: 7, d: 6, fl: 2, ax: 'x', roof: B.ROOF, door: 's', chim: 1 },
  { x0: -4, z0: -19, w: 6, d: 7, fl: 1, ax: 'z', roof: B.SLATE, door: 's' },
  { x0: 8, z0: -17, w: 8, d: 6, fl: 2, ax: 'x', roof: B.ROOF, door: 's', chim: 1 },
  { x0: 13, z0: -6, w: 6, d: 7, fl: 1, ax: 'z', roof: B.ROOF, door: 'w' },
  { x0: 11, z0: 8, w: 7, d: 6, fl: 1, ax: 'x', roof: B.SLATE, door: 'w', chim: 1 },
  { x0: -16, z0: 7, w: 6, d: 8, fl: 2, ax: 'z', roof: B.ROOF, door: 'e' },
  { x0: -18, z0: -6, w: 6, d: 6, fl: 1, ax: 'x', roof: B.SLATE, door: 'e', chim: 1 },
  { x0: -4, z0: 11, w: 9, d: 7, fl: 2, ax: 'x', roof: B.ROOF, door: 'n', chim: 1 }, // the inn
];
// stalls: counter blocks + awning (awning drawn by decor)
export const STALLS = [{ x: 3, z: -3, ax: 'x', col: 0 }, { x: -1, z: 6, ax: 'x', col: 1 }];
export const PEN = { x0: 17, z0: 12, x1: 26, z1: 22 };
export const FIELDS = { x0: -15, z0: 21, x1: 15, z1: 38 };

const hash = (x, z, s) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(s | 0, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function distSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az; const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}
// footpaths (polyline, width)
export const PATHS = [
  { pts: [[0, 0], [8, 1], [20, 1.2], [26, 1], [38, 1], [52, 4], [70, 10]], w: 2.2 },   // main road east over the bridge
  { pts: [[0, 0], [0, 10], [0.5, 20], [1, 40]], w: 1.6 },                              // south to the fields
  { pts: [[0, -2], [-6, -10], [-14, -22], [-24, -28], [-33, -36], [-37, -38]], w: 1.4 }, // north-west to the bog & crypt
  { pts: [[-2, 2], [-12, 10], [-22, 18], [-26, 21]], w: 1.2 },                         // to the windmill
  { pts: [[3, 3], [14, 12], [17, 15]], w: 1.2 },                                       // to the pen
];
const onPath = (x, z) => { let m = 1e9; for (const p of PATHS) for (let i = 1; i < p.pts.length; i++) { const d = distSeg(x, z, ...p.pts[i - 1], ...p.pts[i]) - p.w * 0.5; if (d < m) m = d; } return m; };

export function valeHeight(x, z) {
  const r = Math.hypot(x - 2, z - 2);
  const n = fbm(x / 24, z / 24, 3) * 2 - 1;
  let h = G + n * (1.2 + 3.5 * smooth(26, 60, r));
  // valley walls (west + east beyond the river) and far hills north/south
  const m = fbm(x / 28 + 30, z / 28, 9);
  h += smooth(44, 90, Math.abs(x + 2) + Math.max(0, -x - 30) * 0.4) * (10 + 34 * m);
  h += smooth(70, 96, Math.abs(z)) * (6 + 16 * m);
  // windmill knoll
  h += 3.2 * (1 - smooth(4, 13, Math.hypot(x - MILL[0], z - MILL[1])));
  // bog basin
  h -= 1.6 * (1 - smooth(9, 20, Math.hypot(x - BOG[0], z - BOG[1])));
  // flatten the village + fields
  const flat = Math.max(1 - smooth(20, 27, r), (x > FIELDS.x0 - 3 && x < FIELDS.x1 + 3 && z > FIELDS.z0 - 3 && z < FIELDS.z1 + 3) ? 1 : 0);
  h = h + (G - h) * flat * 0.92;
  // river channel
  const dr = Math.abs(x - riverX(z));
  h = Math.min(h, h - 4.5 * (1 - smooth(2.6, 5.6, dr)));
  return Math.round(h);
}

export function buildVale(world) {
  const R = mulberry(2024);
  const hm = new Int16Array(W.SX * W.SZ);
  const HI = (x, z) => (x - W.X0) * W.SZ + (z - W.Z0);
  for (let x = W.X0; x < W.X0 + W.SX; x++) for (let z = W.Z0; z < W.Z0 + W.SZ; z++) {
    const h = valeHeight(x, z); hm[HI(x, z)] = h;
    const dr = Math.abs(x - riverX(z)), db = Math.hypot(x - BOG[0], z - BOG[1]);
    const bank = dr < 5.2 && h <= G; const bog = db < 19;
    const rocky = h >= 38;
    for (let y = Math.max(0, h - 7); y <= h; y++) {
      let b = B.STONE;
      if (y === h) b = rocky ? B.STONE : bank ? (dr < 3.8 ? B.GRAVEL : B.SAND) : bog ? (fbm(x / 4, z / 4, 61) > 0.5 ? B.MUD : B.GRASS) : B.GRASS;
      else if (y >= h - 3) b = rocky ? B.STONE : bank ? B.SAND : bog ? B.MUD : B.DIRT;
      else if (R() < 0.035) b = B.COAL;
      world.set(x, y, z, b);
    }
    if (h < G && dr < 6) for (let y = h + 1; y <= G - 1; y++) world.set(x, y, z, B.WATER);
    // bog pools
    if (bog && h <= G - 1 && fbm(x / 6, z / 6, 77) > 0.47) { world.set(x, h, z, B.MUD); for (let y = h; y <= G - 1; y++) world.set(x, y, z, B.WATER); world.set(x, h - 1, z, B.MUD); }
  }
  const H = (x, z) => hm[HI(Math.floor(x), Math.floor(z))];
  const top = (x, z) => H(x, z);
  const setTop = (x, z, b) => world.set(x, top(x, z), z, b);

  // ---- paths ----
  for (let x = -45; x < 75; x++) for (let z = -45; z < 45; z++) {
    const d = onPath(x + 0.5, z + 0.5);
    if (d < 0) { const y = top(x, z); const b = world.get(x, y, z); if (b === B.GRASS || b === B.MUD || b === B.DIRT) world.set(x, y, z, hash(x, z, 5) < 0.12 && d < -0.5 ? B.GRAVEL : B.PATH); }
  }
  // ---- plaza: cobble ring with path centre ----
  for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) {
    const r = Math.hypot(x + 0.5, z + 0.5); if (r > 7.2) continue;
    world.set(x, G, z, r < 2.2 ? B.SBRICK : (hash(x, z, 9) < 0.18 ? B.MOSSY : hash(x, z, 8) < 0.5 ? B.COBBLE : B.SBRICK));
  }
  // ---- bridge over the river ----
  for (let x = 22; x < 42; x++) for (let z = BRIDGE.z0 - 1; z <= BRIDGE.z1 + 1; z++) {
    if (Math.abs(x + 0.5 - riverX(z + 0.5)) > 5.6) continue;
    for (let y = G; y < G + 4; y++) world.set(x, y, z, 0);
    world.set(x, G, z, z === BRIDGE.z0 - 1 || z === BRIDGE.z1 + 1 ? B.BEAM : B.PLANKS);
    hm[HI(x, z)] = G;
    if ((x % 4 === 0) && (z === BRIDGE.z0 - 1 || z === BRIDGE.z1 + 1)) for (let y = G - 1; y >= G - 6; y--) { if (world.get(x, y, z) === B.STONE || world.get(x, y, z) === B.DIRT) break; world.set(x, y, z, B.LOG); }
  }

  // ---- houses ----
  for (const h of HOUSES) house(world, h, hm, HI);
  // ---- bell frame ----
  {
    const [bx, bz] = [0, -8];
    for (let x = -3; x <= 3; x++) for (let z = -2; z <= 1; z++) world.set(bx + x, G, bz + z, B.SBRICK);
    for (const x of [-2, 2]) { for (let y = G + 1; y <= G + 5; y++) world.set(bx + x, y, bz, B.BEAM); world.set(bx + x, G + 1, bz - 1, B.BEAM); world.set(bx + x, G + 1, bz + 1, B.BEAM); }
    for (let x = -3; x <= 3; x++) world.set(bx + x, G + 6, bz, B.BEAM);
    for (let x = -2; x <= 2; x++) world.set(bx + x, G + 7, bz, B.SLATE);
  }
  // ---- well ----
  {
    const [wx, wz] = [5, 4];
    for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) { const edge = x || z; world.set(wx + x, G + 1, wz + z, edge ? (hash(x, z, 3) < 0.4 ? B.MOSSY : B.COBBLE) : B.WATER); world.set(wx + x, G, wz + z, edge ? B.COBBLE : B.WATER); world.set(wx + x, G - 1, wz + z, edge ? B.COBBLE : B.WATER); }
    for (const [x, z] of [[-1, -1], [1, 1]]) for (let y = G + 2; y <= G + 3; y++) world.set(wx + x, y, wz + z, B.BEAM);
    for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) world.set(wx + x, G + 4, wz + z, B.ROOF);
  }
  // ---- market stalls (counters) ----
  for (const s of STALLS) for (let k = -1; k <= 1; k++) { const x = Math.floor(s.x) + (s.ax === 'x' ? k : 0), z = Math.floor(s.z) + (s.ax === 'x' ? 0 : k); world.set(x, G + 1, z, k === 0 ? B.CRAFT : B.PLANKS); }
  // a few barrels/crates and hay around
  for (const [x, z, b] of [[-5, -4, B.HAY], [-5, -5, B.HAY], [-4, -5, B.HAY], [8, -4, B.PLANKS], [16, 4, B.HAY], [17, 4, B.HAY], [16, 5, B.HAY], [-10, 4, B.PLANKS], [7, 9, B.HAY]]) { const y = top(x, z); world.set(x, y + 1, z, b); }
  world.set(-5, G + 2, -5, B.HAY);

  // ---- fields: farmland plots with irrigation channels ----
  for (let x = FIELDS.x0; x <= FIELDS.x1; x++) for (let z = FIELDS.z0; z <= FIELDS.z1; z++) {
    if (Math.abs(x) <= 1) continue; // the south path runs through
    const plot = Math.floor((z - FIELDS.z0) / 6), cx = x < 0 ? 0 : 1;
    if ((z - FIELDS.z0) % 6 === 5) { world.set(x, G, z, B.WATER); world.set(x, G - 1, z, B.DIRT); continue; }
    world.set(x, G, z, B.FARM);
    const crop = (plot + cx) % 3 === 2 ? B.CARROT : B.WHEAT;
    if (hash(x, z, 41) < 0.94) world.set(x, G + 1, z, crop);
  }
  for (let z = FIELDS.z0; z <= FIELDS.z1; z++) for (const x of [FIELDS.x0 - 1, FIELDS.x1 + 1]) world.set(x, G, z, B.PATH);
  // hay bales at the field edge
  for (const [x, z, n] of [[-18, 24, 2], [-18, 25, 1], [18, 30, 2], [17, 30, 1], [18, 31, 1]]) for (let k = 0; k < n; k++) world.set(x, G + 1 + k, z, B.HAY);

  // ---- windmill ----
  {
    const [mx, mz] = MILL; const y0 = top(mx, mz);
    for (let y = y0 - 2; y <= y0 + 11; y++) {
      const r = y < y0 + 5 ? 2 : y < y0 + 9 ? 2 : 1;
      for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) {
        const edge = Math.abs(x) === r || Math.abs(z) === r; const corner = Math.abs(x) === r && Math.abs(z) === r;
        if (!edge && y > y0) { world.set(mx + x, y, mz + z, 0); continue; }
        world.set(mx + x, y, mz + z, y <= y0 + 1 ? B.SBRICK : corner ? B.BEAM : (y === y0 + 5 || y === y0 + 9) ? B.BEAM : B.PLASTER);
      }
    }
    for (let k = 0; k < 4; k++) for (let x = -2 + k; x <= 2 - k; x++) for (let z = -2 + k; z <= 2 - k; z++) world.set(mx + x, y0 + 12 + k, mz + z, B.ROOF);
    world.set(mx + 2, y0 + 1, mz, B.DOORB); world.set(mx + 2, y0 + 2, mz, B.DOORT);
    world.set(mx + 2, y0 + 7, mz, B.LITWIN); world.set(mx, y0 + 7, mz + 2, B.LITWIN);
    // the hub faces south-east towards the village; blades are decor
    world.set(mx + 2, y0 + 10, mz, B.BEAM); world.set(mx + 3, y0 + 10, mz, B.BEAM);
    world.meta = { ...(world.meta || {}), millHub: [mx + 4.15, y0 + 10.5, mz + 0.5], millBase: y0 };
    for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) { if (top(mx + x + 3, mz + z) < y0) world.set(mx + x + 3, y0, mz + z, B.PATH); }
  }

  // ---- the crypt at the bog's far edge: crumbling mossy stone, a dark doorway ----
  {
    const [cx, cz] = CRYPT; const y0 = Math.max(top(cx, cz), G - 1);
    for (let x = -4; x <= 4; x++) for (let z = -4; z <= 3; z++) {
      for (let y = y0; y <= y0 + 6; y++) {
        const wall = Math.abs(x) === 4 || z === -4 || z === 3;
        const roofY = y0 + 5 + (Math.abs(x) <= 2 ? 1 : 0) - (Math.abs(x) === 4 ? 1 : 0);
        let b = 0;
        if (y === y0) b = B.MOSSB;
        else if (wall && y < roofY) b = hash(x * 3 + y, z, 17) < 0.45 ? B.MOSSB : hash(x, z + y, 18) < 0.6 ? B.SBRICK : B.MOSSY;
        else if (y === roofY && Math.abs(x) <= 3) b = B.MOSSB;
        // ruin: break chunks off
        if (b && y > y0 + 1 && hash(x * 7, z * 5 + y, 21) < (x > 1 && z < 0 ? 0.55 : 0.12)) b = 0;
        world.set(cx + x, y, cz + z, b);
      }
    }
    // doorway facing south-east (towards the village)
    for (let y = y0 + 1; y <= y0 + 3; y++) for (const x of [-1, 0, 1]) world.set(cx + x, y, cz + 3, 0);
    world.set(cx, y0 + 4, cz + 3, 0);
    for (let x = -1; x <= 1; x++) for (let z = 4; z <= 6; z++) world.set(cx + x, y0, cz + z, B.MOSSB);
    // broken pillars
    for (const [px, pz, ph] of [[-3, 7, 3], [3, 7, 2], [-6, 2, 4], [6, -1, 1], [-7, -6, 2]]) for (let y = 1; y <= ph; y++) world.set(cx + px, top(cx + px, cz + pz) + 1, cz + pz, hash(px, y, 4) < 0.5 ? B.MOSSB : B.SBRICK);
  }

  // ---- trees ----
  const trees = [];
  const okTree = (x, z) => {
    if (Math.hypot(x - 1, z - 1) < 24) return false;
    if (onPath(x, z) < 2.5) return false;
    if (Math.abs(x - riverX(z)) < 6.5) return false;
    if (x > FIELDS.x0 - 4 && x < FIELDS.x1 + 4 && z > FIELDS.z0 - 4 && z < FIELDS.z1 + 4) return false;
    if (x > PEN.x0 - 3 && x < PEN.x1 + 3 && z > PEN.z0 - 3 && z < PEN.z1 + 3) return false;
    if (Math.hypot(x - MILL[0], z - MILL[1]) < 8) return false;
    if (Math.hypot(x - CRYPT[0], z - CRYPT[1]) < 8) return false;
    if (H(x, z) >= 46) return false;
    const b = world.get(x, H(x, z), z); if (b !== B.GRASS && b !== B.MUD) return false;
    for (const t of trees) if (Math.hypot(t[0] - x, t[1] - z) < (t[2] ? 2.5 : 3.6)) return false;
    return true;
  };
  for (let x = W.X0 + 3; x < W.X0 + W.SX - 3; x++) for (let z = W.Z0 + 3; z < W.Z0 + W.SZ - 3; z++) {
    const r = Math.hypot(x, z); const db = Math.hypot(x - BOG[0], z - BOG[1]);
    const bog = db < 19;
    const p = bog ? 0.03 : 0.012 + 0.07 * smooth(30, 55, r) * (0.5 + fbm(x / 14, z / 14, 51));
    if (R() < p && okTree(x, z)) trees.push([x, z, bog]);
  }
  // a few framing trees in and around the village
  for (const f of [[-22, -10], [20, -12], [22, 6], [-21, 3], [-9, 21], [9, 19], [-30, 8], [27, -16], [-12, -27]]) trees.push([f[0], f[1], false]);
  for (const [x, z, dead] of trees) {
    const h = H(x, z);
    if (dead) deadTree(world, x, h, z, R); else oak(world, x, h, z, R);
  }
  northForest(world, H, trees);
  world.trees = trees.map(([x, z]) => [x, H(x, z), z]);

  // ---- ground cover: grass, flowers, bog reeds ----
  for (let x = W.X0; x < W.X0 + W.SX; x++) for (let z = W.Z0; z < W.Z0 + W.SZ; z++) {
    const h = H(x, z); const b = world.get(x, h, z); if (world.get(x, h + 1, z) !== 0) continue;
    const db = Math.hypot(x - BOG[0], z - BOG[1]); const q = hash(x, z, 77);
    if (b === B.GRASS) {
      if (Math.hypot(x, z) < 8.5) continue;
      if (db < 19) { if (q < 0.5) world.set(x, h + 1, z, B.DEADG); else if (q < 0.56) world.set(x, h + 1, z, B.REED); continue; }
      const dens = 0.18 + 0.25 * fbm(x / 9, z / 9, 33);
      const meadow = fbm(x / 16, z / 16, 88) > 0.58;
      if (q < dens) world.set(x, h + 1, z, B.TGRASS);
      else if (q < dens + (meadow ? 0.09 : 0.012)) world.set(x, h + 1, z, [B.POPPY, B.DANDE, B.BLUEF, B.LILAC][Math.floor(hash(x, z, 78) * 4)]);
    } else if (b === B.MUD) { if (q < 0.3) world.set(x, h + 1, z, B.REED); else if (q < 0.55) world.set(x, h + 1, z, B.DEADG); }
    else if (b === B.SAND && q < 0.12) world.set(x, h + 1, z, B.REED);
  }
  // reeds standing in the shallow bog water
  for (let x = BOG[0] - 20; x < BOG[0] + 20; x++) for (let z = BOG[1] - 20; z < BOG[1] + 20; z++) { const y = G - 1; if (world.get(x, y, z) === B.WATER && world.get(x, y + 1, z) === 0 && hash(x, z, 91) < 0.1 && world.get(x, y - 1, z) === B.MUD) world.set(x, y + 1, z, B.REED); }
  // ferns + needle litter under the northern pines
  for (let x = W.X0; x < W.X0 + W.SX; x++) for (let z = W.Z0; z < -42; z++) {
    const h = H(x, z); if (world.get(x, h, z) !== B.GRASS) continue; const ab = world.get(x, h + 1, z); if (ab !== 0 && ab !== B.TGRASS) continue;
    const k = smooth(42, 52, -z); const q = hash(x, z, 95);
    if (ab === B.TGRASS && (hash(x, z, 96) < 0.7 * k || distTrail(x, z) < 2.2 || inClearing(x, z, -1.5))) world.set(x, h + 1, z, 0);
    if (q < 0.13 * k && distTrail(x, z) > 1.8 && !inClearing(x, z, -1.0) && !inApron(x, z)) world.set(x, h + 1, z, B.FERN);
  }
  northCliff(world, hm, HI, H);
  world.hm = hm;
}

// ---------------------------------------------------------------- the northern forest (Episode 2: Wolfsong)
// A deer trail runs north from where the Lantern Man vanished, through dark spruce, to a moonlit clearing of
// standing stones (the Howling Stones); beyond it a crag rises with a cave mouth leading into the Deep.
export const TRAIL = [[5.2, -41], [4.4, -45], [6.8, -50.5], [6.2, -55.5]];
export const STONES = { c: [6.5, -63], r: 6.6 };
export const GLADE = { c: [6.4, -51.4], r: 5.4 };       // the moonlit glade where the pack finds them
export const CAVE = { x: 6, fy: 22, mouthZ: -80, z1: -93 };   // floor block y, mouth face z, back wall z
export const cliffZ = (x) => -79.5 - 1.4 * Math.sin(x / 4.3) - 0.8 * Math.sin(x / 1.9 + 2);
function distTrail(x, z) { let m = 1e9; for (let i = 1; i < TRAIL.length; i++) m = Math.min(m, distSeg(x, z, ...TRAIL[i - 1], ...TRAIL[i])); return m; }
const inClearing = (x, z, pad = 0) => Math.hypot(x - STONES.c[0], z - STONES.c[1]) < STONES.r + 2.4 + pad || Math.hypot(x - GLADE.c[0], z - GLADE.c[1]) < GLADE.r + pad;
const inApron = (x, z) => z < -68 && z > -82 && Math.abs(x - CAVE.x) < 9 + (z + 68) * -0.25; // open ground before the crag

function northForest(world, H, trees) {
  const R = mulberry(777);
  // 1) clear the old oaks off the trail, out of the clearing and the apron before the crag
  for (let i = trees.length - 1; i >= 0; i--) {
    const [x, z] = trees[i];
    if (!(distTrail(x, z) < 2.8 || inClearing(x, z, 1.5) || inApron(x, z) || z < -44 - 5 * hash(x, z, 31))) continue; // oaks give way to spruce in the north
    const h = H(x, z);
    for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) for (let y = h + 1; y <= h + 14; y++) { const b = world.get(x + dx, y, z + dz); if (b === B.LOG || b === B.LEAVES) world.set(x + dx, y, z + dz, 0); }
    world.set(x, h, z, B.GRASS); trees.splice(i, 1);
  }
  // 2) tall spruces filling the northern woods, thickest along the trail so it feels like a corridor
  const trunks = trees.map(([x, z]) => [x, z]);
  for (let x = -44; x <= 46; x++) for (let z = -90; z <= -40; z++) {
    const k = smooth(40, 50, -z); if (k <= 0) continue;
    const dT = distTrail(x, z);
    if (dT < 2.6 || inClearing(x, z) || inApron(x, z) || z < cliffZ(x) - 1) continue;
    if (Math.abs(x - riverX(z)) < 7) continue;
    const h = H(x, z); if (h >= 44 || world.get(x, h, z) !== B.GRASS || world.get(x, h + 1, z) === B.LOG) continue;
    const p = k * (0.16 + 0.1 * fbm(x / 11, z / 11, 52)) * (dT < 6 ? 1.5 : 1);
    if (R() > p) continue;
    let ok = true; for (const t of trunks) if (Math.abs(t[0] - x) < 4 && Math.abs(t[1] - z) < 4 && Math.hypot(t[0] - x, t[1] - z) < 2.9) { ok = false; break; }
    if (!ok) continue;
    trunks.push([x, z]); spruce(world, x, h, z, R);
  }
  // 3) a few fallen logs along the trail
  for (const [x, z, ax, n] of [[1, -47, 'x', 4], [9, -53, 'z', 3], [2, -58, 'x', 3], [11, -44, 'z', 4]]) {
    const h = H(x, z); for (let i = 0; i < n; i++) { const xx = ax === 'x' ? x + i : x, zz = ax === 'z' ? z + i : z; if (world.get(xx, h + 1, zz) === 0 || isCross(world.get(xx, h + 1, zz))) world.set(xx, H(xx, zz) + 1, zz, B.SPRUCE); }
  }
  // 4) boulders + the alpha's rock at the edge of the trail
  const rock = (cx, cz, r, hgt) => { for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) { const d = Math.hypot(dx, dz); if (d > r + 0.3) continue; const hh = Math.round(hgt * (1 - (d / (r + 0.6)) ** 2)); const g = H(cx + dx, cz + dz); for (let y = g + 1; y <= g + hh; y++) world.set(cx + dx, y, cz + dz, hash(cx + dx, y, cz + dz) < 0.25 ? B.MOSSY : B.CRAG); } };
  rock(10, -48, 1.6, 3); rock(-1, -53, 1.2, 2); rock(13, -58, 1.4, 2); rock(-2, -66, 1.3, 2);
}
function spruce(world, x, h, z, R) {
  const th = 8 + Math.floor(R() * 5); const maxR = 2.4 + R() * 1.0;
  for (let y = h + 1; y <= h + th; y++) world.set(x, y, z, B.SPRUCE);
  world.set(x, h, z, B.DIRT);
  const put = (a, y, c) => { const b = world.get(a, y, c); if (b === 0 || isCross(b)) world.set(a, y, c, B.PINE); };
  const y0 = h + 3, y1 = h + th + 1;
  for (let y = y0; y <= y1; y++) {
    const k = (y - y0) / (y1 - y0); const tier = (y - y0) % 3;
    const rr = maxR * (1 - k) * (tier === 0 ? 1.0 : tier === 1 ? 0.78 : 0.55) + 0.35;
    const ri = Math.ceil(rr);
    for (let dx = -ri; dx <= ri; dx++) for (let dz = -ri; dz <= ri; dz++) { const q = Math.hypot(dx, dz) + (R() - 0.5) * 0.5; if (q <= rr && !(dx === 0 && dz === 0 && y <= h + th)) put(x + dx, y, z + dz); }
  }
  put(x, y1 + 1, z);
}
function northCliff(world, hm, HI, H) {
  const { x: cx, fy, z1 } = CAVE;
  // the crag: a wall of rock rising out of the hillside
  for (let x = -16; x <= 28; x++) {
    const ez = Math.round(cliffZ(x));
    for (let z = ez; z >= -95; z--) {
      const back = ez - z; const g = H(x, z);
      const topY = Math.max(g, Math.round(28 + 2.2 * fbm(x / 6, z / 6, 41) + Math.min(6, back * 0.8)) - (Math.abs(x - cx) > 16 ? Math.abs(x - cx) - 16 : 0));
      for (let y = Math.min(g, fy - 2); y <= topY; y++) world.set(x, y, z, y === topY && back > 1 ? B.GRASS : (y >= topY - 1 && back > 1 ? B.DIRT : (hash(x, y, z) < 0.2 ? B.MOSSY : hash(x, y, z + 7) < 0.35 ? B.STONE : B.CRAG)));
      if (topY === topY && world.get(x, topY + 1, z) !== 0) world.set(x, topY + 1, z, 0);
      hm[HI(x, z)] = topY;
    }
  }
  // the apron before the mouth: a gentle ramp up to the cave floor
  for (let x = cx - 6; x <= cx + 6; x++) for (let z = -76; z >= Math.round(cliffZ(x)) + 1; z--) {
    const u = smooth(-76, -79, z); const g = H(x, z); const want = Math.round(lerpN(g, fy, u * (1 - smooth(4, 6.5, Math.abs(x - cx)))));
    if (want > g) for (let y = g + 1; y <= want; y++) world.set(x, y, z, y === want ? B.GRASS : B.DIRT);
    if (want < g) for (let y = want + 1; y <= g + 2; y++) world.set(x, y, z, 0), world.set(x, want, z, B.GRASS);
    hm[HI(x, z)] = want;
  }
  // tunnel + chamber
  const ez = Math.round(cliffZ(cx));
  for (let x = cx - 7; x <= cx + 7; x++) for (let z = ez + 1; z >= z1; z--) {
    const dx = x - cx + 0.5 - 0.5;
    let hgt = 0;
    if (z > -86) { const w = 2.6 + (z > ez - 1 ? 0.6 : 0); if (Math.abs(dx) <= w) hgt = Math.round(4.2 - (Math.abs(dx) / w) ** 2 * 1.6); }
    else { const ex = (dx / 6.2) ** 2 + ((z + 89.5) / 4.2) ** 2; if (ex <= 1) hgt = Math.round(8 * Math.sqrt(1 - ex) + 1); }
    if (hgt <= 0) continue;
    for (let y = fy + 1; y <= fy + hgt; y++) world.set(x, y, z, 0);
    world.set(x, fy, z, hash(x, z, 5) < 0.45 ? B.GRAVEL : B.STONE);
    hm[HI(x, z)] = fy;
  }
  // a few stalagmites and rubble in the chamber
  for (const [x, z, h] of [[1, -88, 2], [11, -90, 3], [2, -92, 1], [10, -87, 1], [4, -85, 1]]) for (let y = fy + 1; y <= fy + h; y++) if (world.get(x, y, z) === 0) world.set(x, y, z, B.CRAG);
}
const lerpN = (a, b, k) => a + (b - a) * k;

function house(world, h, hm, HI) {
  const { x0, z0, w, d, fl } = h; const x1 = x0 + w - 1, z1 = z0 + d - 1;
  const wallTop = G + 1 + fl * 4 - 1; // floor at G+1? walls rise from G+1
  // clear the volume and lay the foundation
  for (let x = x0 - 2; x <= x1 + 2; x++) for (let z = z0 - 2; z <= z1 + 2; z++) for (let y = G + 1; y < G + 22; y++) world.set(x, y, z, 0);
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { for (let y = G - 3; y <= G; y++) world.set(x, y, z, B.SBRICK); world.set(x, G + 1, z, (x === x0 || x === x1 || z === z0 || z === z1) ? B.SBRICK : B.PLANKS); }
  for (let y = G + 2; y <= wallTop; y++) {
    const level = (y - (G + 2)) % 4; // 0,1,2 wall rows, 3 = beam band
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const ex = x === x0 || x === x1, ez = z === z0 || z === z1; if (!ex && !ez) continue;
      const corner = ex && ez;
      let b = corner ? B.BEAM : level === 3 ? B.BEAM : B.PLASTER;
      // mid-wall posts every 3
      const along = ex ? z - z0 : x - x0, len = ex ? d : w;
      if (!corner && level !== 3 && along % 3 === 0 && along > 0 && along < len - 1) b = B.BEAM;
      // windows on row 1
      if (!corner && level === 1 && b === B.PLASTER && along > 0 && along < len - 1) b = hash(x * 3 + y, z, 2) < 0.7 ? B.LITWIN : B.GLASS;
      world.set(x, y, z, b);
    }
  }
  // door in the middle of the chosen side
  const mx = Math.floor((x0 + x1) / 2), mz = Math.floor((z0 + z1) / 2);
  const dp = h.door === 's' ? [mx, z1] : h.door === 'n' ? [mx, z0] : h.door === 'e' ? [x1, mz] : [x0, mz];
  world.set(dp[0], G + 2, dp[1], B.DOORB); world.set(dp[0], G + 3, dp[1], B.DOORT);
  const out = h.door === 's' ? [0, 1] : h.door === 'n' ? [0, -1] : h.door === 'e' ? [1, 0] : [-1, 0];
  world.set(dp[0] + out[0], G + 1, dp[1] + out[1], B.COBBLE); // doorstep
  h.doorPos = [dp[0] + 0.5 + out[0] * 1.2, dp[1] + 0.5 + out[1] * 1.2];
  // a pair of lit windows either side of the door
  for (const k of [-1, 1]) { const wx = dp[0] + (out[0] ? 0 : k * 2), wz = dp[1] + (out[1] ? 0 : k * 2); if (world.get(wx, G + 3, wz) === B.PLASTER) world.set(wx, G + 3, wz, B.LITWIN); }
  // gable roof with 1-block overhang
  const along = h.ax; const span = along === 'x' ? d : w; const half = Math.ceil(span / 2) + 1;
  for (let k = 0; k <= half; k++) {
    const y = wallTop + 1 + k;
    if (along === 'x') {
      for (let x = x0 - 1; x <= x1 + 1; x++) for (const z of [z0 - 1 + k, z1 + 1 - k]) if (z <= z1 + 1 - k && z >= z0 - 1 + k) world.set(x, y, z, h.roof);
      // gable ends
      for (let z = z0 + k; z <= z1 - k; z++) for (const x of [x0, x1]) world.set(x, y, z, k % 2 ? B.BEAM : B.PLASTER);
      if (k === 0) for (let z = z0; z <= z1; z++) for (const x of [x0, x1]) world.set(x, y, z, B.BEAM);
    } else {
      for (let z = z0 - 1; z <= z1 + 1; z++) for (const x of [x0 - 1 + k, x1 + 1 - k]) if (x <= x1 + 1 - k && x >= x0 - 1 + k) world.set(x, y, z, h.roof);
      for (let x = x0 + k; x <= x1 - k; x++) for (const z of [z0, z1]) world.set(x, y, z, k % 2 ? B.BEAM : B.PLASTER);
      if (k === 0) for (let x = x0; x <= x1; x++) for (const z of [z0, z1]) world.set(x, y, z, B.BEAM);
    }
  }
  // gable windows on the upper floor
  if (fl === 2) for (const [x, z] of along === 'x' ? [[x0, mz], [x1, mz]] : [[mx, z0], [mx, z1]]) world.set(x, wallTop + 2, z, B.LITWIN);
  // chimney
  if (h.chim) { const cx = along === 'x' ? x1 - 1 : mx + 1, cz = along === 'x' ? mz + 1 : z1 - 1; for (let y = G + 2; y <= wallTop + half + 2; y++) world.set(cx, y, cz, B.BRICK); h.chimTop = [cx + 0.5, wallTop + half + 3, cz + 0.5]; }
  // keep the height map at street level
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) hm[HI(x, z)] = G + 1;
}

function oak(world, x, h, z, R) {
  const th = 4 + Math.floor(R() * 3); const big = R() < 0.35;
  for (let y = h + 1; y <= h + th; y++) world.set(x, y, z, B.LOG);
  world.set(x, h, z, B.DIRT);
  const put = (a, y, c) => { const b = world.get(a, y, c); if (b === 0 || isCross(b)) world.set(a, y, c, B.LEAVES); };
  const r0 = big ? 3 : 2;
  for (let dy = -2; dy <= 2; dy++) {
    const rr = dy === 2 ? r0 - 1.5 : dy === -2 ? r0 - 0.5 : r0 + 0.3;
    for (let dx = -r0; dx <= r0; dx++) for (let dz = -r0; dz <= r0; dz++) {
      const q = Math.hypot(dx, dz) + (R() - 0.5) * 0.8; if (q > rr) continue;
      put(x + dx, h + th + dy, z + dz);
    }
  }
  if (big) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (R() < 0.5) world.set(x + dx, h + th - 2, z + dz, B.LOG);
}
function deadTree(world, x, h, z, R) {
  const th = 3 + Math.floor(R() * 4);
  for (let y = h + 1; y <= h + th; y++) world.set(x, y, z, B.LOG);
  for (let k = 0; k < 3; k++) {
    const a = R() * Math.PI * 2, y0 = h + th - Math.floor(R() * 3); let px = x, pz = z;
    for (let s = 1; s <= 2 + Math.floor(R() * 2); s++) { px = Math.round(x + Math.cos(a) * s); pz = Math.round(z + Math.sin(a) * s); world.set(px, y0 + Math.floor(s / 2), pz, B.LOG); }
  }
}
