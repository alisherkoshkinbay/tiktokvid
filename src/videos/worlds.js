// Worlds a standalone video can use, and the wrapper that turns one video file into a one-chapter series.
//   world: 'plains'  open meadow with scattered trees, nothing built: best for building videos
//   world: 'cabin'   the Last Night world: cabin at the origin, pond, forest, mountains
//   world: 'vale'    the Vale: village, bridge, windmill, crypt, spruce forest, cave
// setup(world, B) may place or remove blocks before the video starts.
import { B, mulberry } from '../blocks.js';
import { W, fbm, smooth } from '../world.js';
import valeSeries from '../vale/series.js';

export const GROUND = 20; // plains: grass block level near the origin; first free block is y = 21
const FLAT = 22; // plains: radius that is perfectly flat and tree-free

function buildPlains(world, video) {
  const R = mulberry(video.seed ?? 4242), hm = new Int16Array(W.SX * W.SZ);
  const idx = (x, z) => (x - W.X0) * W.SZ + (z - W.Z0);
  for (let x = W.X0; x < W.X0 + W.SX; x++) for (let z = W.Z0; z < W.Z0 + W.SZ; z++) {
    const r = Math.hypot(x, z);
    const h = Math.round(GROUND + (fbm(x / 28, z / 28, 5) * 2 - 1) * 12 * smooth(FLAT, 80, r));
    hm[idx(x, z)] = h;
    for (let y = Math.max(0, h - 9); y <= h; y++) world.set(x, y, z, y === h ? B.GRASS : y >= h - 3 ? B.DIRT : B.STONE);
  }
  const trees = [];
  for (let x = W.X0 + 4; x < W.X0 + W.SX - 4; x++) for (let z = W.Z0 + 4; z < W.Z0 + W.SZ - 4; z++) {
    if (Math.hypot(x, z) < FLAT || R() > 0.014 || trees.some((t) => Math.hypot(t[0] - x, t[1] - z) < 4)) continue;
    trees.push([x, z]); world.tree(x, hm[idx(x, z)], z, R, false);
  }
  world.trees = trees.map(([x, z]) => [x, hm[idx(x, z)], z]);
  for (let x = W.X0; x < W.X0 + W.SX; x++) for (let z = W.Z0; z < W.Z0 + W.SZ; z++) {
    const h = hm[idx(x, z)]; if (world.get(x, h + 1, z) !== 0) continue;
    const q = R(); const near = Math.hypot(x, z) < 14 ? 0.35 : 1;
    if (q < 0.16 * near) world.set(x, h + 1, z, B.TGRASS); else if (q < 0.175 * near) world.set(x, h + 1, z, B.POPPY); else if (q < 0.19 * near) world.set(x, h + 1, z, B.DANDE);
  }
  world.hm = hm;
}
const hmCap = (up) => (base, x, z) => (base.hm[(Math.floor(x) - W.X0) * W.SZ + (Math.floor(z) - W.Z0)] ?? GROUND) + up;

export function toSeries(video) {
  const kind = video.world ?? 'plains';
  const withSetup = (gen) => (world) => { gen(world); if (video.setup) video.setup(world, B); };
  const shared = { name: 'VIDEO', types: valeSeries.types, rigs: valeSeries.rigs, particles: valeSeries.particles, chapters: [video] };
  if (kind === 'vale') return { ...valeSeries, ...shared, buildWorld: withSetup(valeSeries.buildWorld) };
  if (kind === 'cabin') return { ...shared, buildWorld: withSetup((w) => w.generate({ clearSegs: video.clearSegs, forcedTrees: video.forcedTrees })) };
  if (kind === 'plains') return { ...shared, cabinTorches: false, groundCap: hmCap(1), buildWorld: withSetup((w) => buildPlains(w, video)) };
  throw new Error(`unknown world: ${kind}`);
}

// ---- block-list helpers for `build` ----
export const sortBuild = (blocks) => blocks.slice().sort((a, b) => a[1] - b[1]); // bottom layer first (stable)
export function box(x0, y0, z0, x1, y1, z1, id, { hollow = false } = {}) {
  const out = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) if (!hollow || x === x0 || x === x1 || z === z0 || z === z1) out.push([x, y, z, id]);
  return out;
}
// later lists win where blocks overlap, so windows and doors can be laid over walls
export function merge(...lists) {
  const m = new Map(); for (const l of lists) for (const b of l) m.set(b.slice(0, 3).join(), b); return sortBuild([...m.values()]);
}
