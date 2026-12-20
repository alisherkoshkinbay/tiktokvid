// The episode's route through the real (generated) world, and the set pieces built along it.
// Route frame: u = distance forward from the start, w = sideways, y = world height.
import { S, v, safe, cmd, dim, rng } from './core.js';

export const R = {
  o: v(0, 0, 0),        // start block
  f: { x: 0, z: 1 },    // forward (cardinal)
  r: { x: -1, z: 0 },   // right
  /** @type {number[]} */ y: [], // standing height of the trail at each u (index u + PAD)
  L: 0,                 // level of the village
  Lr: 0,                // level of the gorge, bridge and cave
  Ls: 0,                // base level of the summit
  ladderFacing: 2,
};
const PAD = 20;
export const U = { forestEnd: 62, villageA: 86, villageB: 134, ravineA: 154, ravineB: 168, caveA: 174, caveB: 185, moundC: 224, moundR: 20, end: 250 };

/** World position of route point (u, w) at height y. */
export function P(u, w, y) { return v(R.o.x + R.f.x * u + R.r.x * w, y, R.o.z + R.f.z * u + R.r.z * w); }
/** Standing position on the trail. */
export function T(u, w = 0, up = 0) { return P(u + 0.5, w + 0.5, trailY(u) + up); }
/** The block at route cell (u, w): its centre is P(u + .5, w + .5), so building and standing agree in every direction. */
export function B(u, w, y) { return P(u + 0.5, w + 0.5, y); }
export function trailY(u) { const i = Math.max(0, Math.min(R.y.length - 1, Math.round(u) + PAD)); return R.y[i]; }
export function yawForward() { return Math.atan2(-R.f.x, R.f.z) * 180 / Math.PI; }

export function setupFrame(player) {
  const l = player.location;
  R.o = v(Math.floor(l.x), Math.floor(l.y), Math.floor(l.z));
  const yaw = player.getRotation().y;
  const fx = -Math.sin(yaw * Math.PI / 180), fz = Math.cos(yaw * Math.PI / 180);
  R.f = Math.abs(fx) > Math.abs(fz) ? { x: Math.sign(fx), z: 0 } : { x: 0, z: Math.sign(fz) || 1 };
  R.r = { x: -R.f.z, z: R.f.x };
  // ladder faces away from the wall it hangs on (the wall is "forward" of it): facing = -f
  const back = { x: -R.f.x, z: -R.f.z };
  R.ladderFacing = back.z === -1 ? 2 : back.z === 1 ? 3 : back.x === -1 ? 4 : 5;
}

// ---------- terrain ----------
const SOFT = /leaves|_log|_wood|stem|vine|short_grass|tall_grass|fern|flower|tulip|poppy|dandelion|orchid|allium|bluet|daisy|lily|rose|peony|lilac|bush|sapling|mushroom|snow_layer|sugar_cane|bamboo|azalea|carpet|cocoa|berry|torch|cactus|litter|firefly|pumpkin|melon|hanging|web|dripleaf|spore|lichen/;
/** Height of the first solid, non-plant block at (x, z) (its top surface = returned + 1). */
export function groundY(x, z) {
  const top = safe(() => dim().getTopmostBlock({ x, z }));
  if (!top) return undefined;
  let y = top.location.y;
  for (let i = 0; i < 48; i++) {
    const b = safe(() => dim().getBlock(v(x, y, z)));
    if (!b) return undefined;
    if (!b.isAir && !SOFT.test(b.typeId)) return y;
    y--;
  }
  return y;
}

/** Scan the ground along the route and plan the trail heights. Returns false if chunks aren't loaded yet. */
export function planTrail() {
  const raw = [];
  for (let u = -PAD; u <= U.end + PAD; u++) {
    const p = B(u, 0, 0);
    const g = groundY(Math.floor(p.x), Math.floor(p.z));
    if (g === undefined) return false;
    raw.push(g + 1);
  }
  // Every set piece sits on the real ground around it (no floating platforms): the village, the gorge
  // and the summit each get their own level, and the trail climbs or descends gently between them.
  const avg = (u0, u1) => { const a = raw.slice(u0 + PAD, u1 + PAD + 1).sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const y = raw.slice();
  // forest: follow the ground, at most one block up or down per block
  for (let i = 1; i <= U.forestEnd + PAD; i++) y[i] = Math.max(y[i - 1] - 1, Math.min(y[i - 1] + 1, raw[i]));
  const yFE = y[U.forestEnd + PAD];
  R.L = clamp(avg(U.villageA, U.villageB), yFE - 20, yFE + 20);
  R.Lr = clamp(avg(U.ravineA - 4, U.caveB + 4), R.L - 15, R.L + 15);
  R.Ls = clamp(avg(U.moundC - U.moundR, U.moundC + U.moundR), R.Lr - 12, R.Lr + 12);
  const level = (from, to, a, b) => { for (let u = a; u <= b; u++) y[u + PAD] = Math.round(from + (to - from) * (u - a) / Math.max(1, b - a)); };
  level(yFE, R.L, U.forestEnd, U.villageA);
  level(R.L, R.L, U.villageA, U.villageB);
  level(R.L, R.Lr, U.villageB, U.ravineA - 5);
  level(R.Lr, R.Lr, U.ravineA - 5, U.caveB + 4);
  level(R.Lr, R.Ls, U.caveB + 4, U.moundC - U.moundR);
  level(R.Ls, R.Ls, U.moundC - U.moundR, U.end + PAD);
  // summit: the mound raises the trail
  for (let u = U.moundC - U.moundR; u <= U.moundC + U.moundR; u++) y[u + PAD] = R.Ls + moundH(u, 0);
  R.y = y;
  return true;
}

export function moundH(u, w) {
  const d = Math.hypot(u - U.moundC, w) / U.moundR;
  return d >= 1 ? 0 : Math.round(10 * (1 - d * d));
}

// ---------- build queue (commands are spread over ticks so the game never freezes) ----------
const queue = [];
export function queued() { return queue.length; }
export function runQueue(perTick = 120) { for (let i = 0; i < perTick && queue.length; i++) cmd(queue.shift()); }
export function clearQueue() { queue.length = 0; }
const xyz = p => `${Math.floor(p.x)} ${Math.floor(p.y)} ${Math.floor(p.z)}`;
function setB(u, w, y, block) { queue.push(`setblock ${xyz(B(u, w, y))} ${block}`); }
/** Fill a box given in route coordinates, split so each /fill stays under 32768 blocks. */
function fillB(u0, u1, w0, w1, y0, y1, block) {
  const ua = Math.min(u0, u1), ub = Math.max(u0, u1), wa = Math.min(w0, w1), wb = Math.max(w0, w1);
  const ya = Math.min(y0, y1), yb = Math.max(y0, y1);
  const area = (ub - ua + 1) * (wb - wa + 1);
  const step = Math.max(1, Math.floor(32000 / area));
  for (let y = ya; y <= yb; y += step)
    queue.push(`fill ${xyz(B(ua, wa, y))} ${xyz(B(ub, wb, Math.min(yb, y + step - 1)))} ${block}`);
}

// ---------- set pieces ----------
/** The trail: a path on solid ground. Where the ground is lower it becomes a grassy embankment
 *  (only air is filled, so nothing natural is destroyed); where it is higher, a cutting open to the sky. */
function trail(uA, uB) {
  for (let u = uA; u <= uB; u++) {
    const y = trailY(u);
    fillB(u, u, -2, 2, y, y + 7, 'air');
    for (const side of [-1, 1]) for (let k = 3; k <= 10; k++) fillB(u, u, side * k, side * k, y + k - 2, y + 26, 'air');
    fillB(u, u, -2, 2, y + 8, y + 26, 'air');
    for (const side of [-1, 1]) for (let k = 3; k <= 10; k++) fillB(u, u, side * k, side * k, y + k - 3, y + k - 3, 'grass_block replace dirt');
    fillB(u, u, -1, 1, y - 4, y - 2, 'dirt');
    fillB(u, u, -2, 2, y - 18, y - 2, 'dirt keep');
    for (const side of [-1, 1]) for (let k = 2; k <= 6; k++) {
      fillB(u, u, side * k, side * k, y - 18, y - k, 'dirt keep');
      setB(u, side * k, y - k + 1, 'grass_block keep');
    }
    fillB(u, u, -1, 1, y - 1, y - 1, (u % 7 === 3) ? 'coarse_dirt' : 'grass_path');
  }
}

let treeFeature = null;
const TREE_FEATURES = ['minecraft:roofed_tree_feature', 'minecraft:oak_tree_feature', 'minecraft:spruce_tree_feature'];
function tree(u, w, rnd) {
  const p = B(u, w, 0);
  const g = groundY(Math.floor(p.x), Math.floor(p.z));
  if (g === undefined) return;
  const at = v(Math.floor(p.x), g + 1, Math.floor(p.z));
  // Use the game's own tree generator when available, otherwise build a dark oak style tree.
  if (treeFeature !== false) {
    for (const f of treeFeature ? [treeFeature] : TREE_FEATURES) {
      const ok = safe(() => dim().placeFeature(f, at, false));
      if (ok) { treeFeature = f; return; }
    }
    if (!treeFeature) treeFeature = false;
  }
  const h = 6 + Math.floor(rnd() * 4), log = rnd() < 0.5 ? 'dark_oak_log' : 'spruce_log', leaves = log === 'dark_oak_log' ? 'dark_oak_leaves' : 'spruce_leaves';
  const yb = g + 1;
  queue.push(`fill ${xyz(v(at.x - 2, yb + h - 3, at.z - 2))} ${xyz(v(at.x + 2, yb + h - 1, at.z + 2))} ${leaves}`);
  queue.push(`fill ${xyz(v(at.x - 1, yb + h, at.z - 1))} ${xyz(v(at.x + 1, yb + h, at.z + 1))} ${leaves}`);
  queue.push(`fill ${xyz(at)} ${xyz(v(at.x, yb + h - 1, at.z))} ${log}`);
}

function forest() {
  const rnd = rng(11);
  trail(-6, U.forestEnd + 4);
  for (let u = -4; u <= U.forestEnd; u += 3) {
    for (const side of [-1, 1]) {
      const w = side * (5 + Math.floor(rnd() * 8));
      if (rnd() < 0.85) tree(u + Math.floor(rnd() * 2), w, rnd);
    }
  }
  // the tree the creeper will blow up, right next to the trail
  tree(31, 4, rnd);
  // open sky above the take-off and glide (gravity switches off around u 45)
  for (let u = 40; u < U.villageA; u++) fillB(u, u, -3, 3, trailY(u), trailY(u) + 14, 'air');
}

function house(u0, u1, w0, w1, rnd, roofBlock = 'spruce_planks') {
  const y = R.L;
  fillB(u0, u1, w0, w1, y - 1, y - 1, 'cobblestone');
  fillB(u0, u1, w0, w1, y, y + 3, 'oak_planks');
  fillB(u0 + 1, u1 - 1, w0 + 1, w1 - 1, y, y + 3, 'air');
  for (const [u, w] of [[u0, w0], [u0, w1], [u1, w0], [u1, w1]]) fillB(u, u, w, w, y, y + 3, 'oak_log');
  fillB(u0, u1, w0, w1, y + 4, y + 4, roofBlock);
  fillB(u0 + 1, u1 - 1, w0 + 1, w1 - 1, y + 5, y + 5, roofBlock);
  // ruin it: holes in walls and roof, moss, webs
  for (let u = u0; u <= u1; u++) for (let w = w0; w <= w1; w++) {
    const edge = u === u0 || u === u1 || w === w0 || w === w1;
    if (edge && rnd() < 0.22) setB(u, w, y + 1 + Math.floor(rnd() * 3), 'air');
    if (rnd() < 0.3) setB(u, w, y + 4 + (rnd() < 0.5 ? 1 : 0), 'air');
    if (edge && rnd() < 0.12) setB(u, w, y - 1, 'mossy_cobblestone');
  }
  setB(Math.floor((u0 + u1) / 2), w0 + 1, y + 2, 'web');
  setB(u0 + 1, w1 - 1, y + 3, 'web');
}

function village() {
  const rnd = rng(23), y = R.L, a = U.villageA, b = U.villageB;
  fillB(a, b, -16, 16, y, y + 18, 'air');
  fillB(a, b, -16, 16, y - 5, y - 2, 'dirt');
  fillB(a - 4, b + 4, -20, 20, y - 22, y - 6, 'dirt keep');
  fillB(a, b, -16, 16, y - 1, y - 1, 'grass_block');
  for (let u = a; u <= b; u++) fillB(u, u, -2, 2, y - 1, y - 1, rnd() < 0.3 ? 'gravel' : 'grass_path');
  house(91, 97, 5, 11, rnd);
  house(99, 106, -12, -5, rnd);
  house(110, 117, 5, 12, rnd, 'oak_planks');   // the one that collapses
  house(121, 128, -12, -5, rnd);
  // lamp posts, hay, campfire, a broken cart of barrels
  for (const [u, w] of [[95, 3], [108, -3], [119, 3], [130, -3]]) { fillB(u, u, w, w, y, y + 2, 'oak_fence'); setB(u, w, y + 3, 'lantern'); }
  for (const [u, w] of [[103, 4], [104, 4], [103, 5]]) setB(u, w, y, 'hay_block');
  setB(125, 4, y, 'campfire'); setB(126, 5, y, 'barrel'); setB(126, 6, y, 'barrel');
  for (const [u, w] of [[89, -8], [131, 9]]) tree(u, w, rnd);
}

function ravine() {
  const y = R.Lr, a = U.ravineA, b = U.ravineB;
  // solid cliffs on both sides, then cut the gorge with a river at the bottom
  fillB(a - 4, a - 1, -30, 30, y - 19, y - 2, 'stone');
  fillB(b + 1, b + 4, -30, 30, y - 19, y - 2, 'stone');
  fillB(a - 4, b + 4, -31, 31, y - 26, y - 20, 'stone keep');
  for (const w of [-31, 31]) fillB(a, b, w, w, y - 20, y - 12, 'stone');
  fillB(a - 4, b + 4, -30, 30, y, y + 12, 'air');
  fillB(a - 4, a - 1, -30, 30, y - 1, y - 1, 'grass_block');
  fillB(b + 1, b + 4, -30, 30, y - 1, y - 1, 'grass_block');
  fillB(a, b, -30, 30, y - 16, y + 10, 'air');
  fillB(a, b, -30, 30, y - 20, y - 19, 'stone');
  fillB(a, b, -30, 30, y - 18, y - 17, 'water');
  for (let w = -30; w <= 30; w += 6) { setB(a, w, y - 6, 'andesite'); setB(b, w + 3, y - 9, 'tuff'); }
  // rope bridge
  fillB(a - 1, b + 1, -1, 1, y - 1, y - 1, 'oak_planks');
  fillB(a, b, -2, -2, y, y, 'oak_fence'); fillB(a, b, 2, 2, y, y, 'oak_fence');
  for (const u of [a - 1, b + 1]) for (const w of [-2, 2]) { fillB(u, u, w, w, y, y + 2, 'oak_log'); setB(u, w, y + 3, 'lantern'); }
}

function cave() {
  const y = R.Lr, a = U.caveA, b = U.caveB;
  fillB(a - 1, b + 1, -8, 8, y - 17, y - 2, 'stone');
  fillB(a, b, -7, 7, y - 15, y - 4, 'air');
  fillB(a, b, -7, 7, y - 16, y - 16, 'cobbled_deepslate');
  fillB(a + 1, a + 3, 3, 6, y - 16, y - 16, 'lava');
  for (const [u, w] of [[a + 2, -5], [b - 2, 5], [a + 6, 0]]) setB(u, w, y - 4, 'glowstone');
  for (const [u, w] of [[a + 4, -7], [b - 3, 7]]) setB(u, w, y - 10, 'iron_ore');
  setB(a + 8, -7, y - 12, 'diamond_ore');
  // the way out: a ladder up the far wall into an open shaft
  fillB(b, b, -1, 1, y - 4, y - 1, 'air');
  for (let yy = y - 15; yy <= y - 1; yy++) setB(b, 0, yy, `ladder ["facing_direction"=${R.ladderFacing}]`);
}

function summit() {
  const rnd = rng(37), y = R.Ls, c = U.moundC, rr = U.moundR;
  // clear the hill top and give the mound a foundation down to the real ground
  for (let u = c - rr; u <= c + rr + 2; u++) {
    const half = Math.floor(Math.sqrt(Math.max(0, (rr + 2) ** 2 - (u - c) ** 2)));
    fillB(u, u, -half, half, y + moundH(u, 0), y + 26, 'air');
    fillB(u, u, -half, half, y - 20, y - 2, 'dirt keep');
    fillB(u, u, -half, half, y - 1, y - 1, 'grass_block replace dirt');
  }
  for (let u = c - rr; u <= c + rr; u++) for (let w = -rr; w <= rr; w++) {
    const h = moundH(u, w);
    if (h <= 0) continue;
    fillB(u, u, w, w, y - 1, y - 2 + h, rnd() < 0.15 ? 'andesite' : 'stone');
    setB(u, w, y - 1 + h, rnd() < 0.2 ? 'coarse_dirt' : 'grass_block');
  }
  // ruined watchtower on the top
  const top = y + moundH(c, 0);
  fillB(c - 3, c + 3, -3, 3, top, top + 9, 'stone_bricks');
  fillB(c - 2, c + 2, -2, 2, top, top + 9, 'air');
  fillB(c - 3, c - 3, -1, 1, top, top + 2, 'air'); // door
  for (let u = c - 3; u <= c + 3; u++) for (let w = -3; w <= 3; w++) {
    const edge = Math.abs(u - c) === 3 || Math.abs(w) === 3;
    if (!edge) continue;
    if (rnd() < 0.3) setB(u, w, top + 1 + Math.floor(rnd() * 8), rnd() < 0.5 ? 'mossy_stone_bricks' : 'cracked_stone_bricks');
    if (rnd() < 0.45) setB(u, w, top + 10, 'stone_bricks');
    if (rnd() < 0.15) setB(u, w, top + 6 + Math.floor(rnd() * 3), 'air');
  }
}

/** Queue the whole set. Call after planTrail() succeeded. */
export function buildAll() {
  forest();
  trail(U.forestEnd + 5, U.villageA - 1);
  village();
  trail(U.villageB + 1, U.ravineA - 1);
  trail(U.ravineB + 1, U.moundC - U.moundR);
  ravine();
  cave();
  summit();
}

/** Keep the whole route loaded (ticking areas of radius 4 chunks, every 60 blocks). */
export function loadRoute(add = true) {
  for (let i = 0; i <= 4; i++) {
    const p = P(i * 60, 0, R.o.y);
    cmd(add ? `tickingarea add circle ${xyz(p)} 4 ls_ep1_${i}` : `tickingarea remove ls_ep1_${i}`);
  }
}
export { setB as queueBlock, fillB as queueFill };
