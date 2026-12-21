// "Hillside Cabin": a build timelapse on the player's own terrain. Stand at the foot of a hill or mountain,
// facing the slope, with open ground behind you. The builder flies in, digs a notch into the hill, lays a
// foundation, raises a spruce-and-cobblestone cabin with an A-frame roof and a porch, and furnishes it
// (fireplace, bookshelves, kitchen corner, table, rug, lanterns). If there is no hill there, the same cabin
// simply stands on the ground. Every block is set by the builder within his reach, in order.
import { system } from '@minecraft/server';
import { S, v, add, safe, cmd, dim, after } from './core.js';
import { R, P, B, yawForward, clearQueue, fillNow, setNow } from './world.js';
import { spawnSteve, face, anim, hold, hover, stevePos, placeSteve } from './actor.js';
import { placeSound } from './buildjob.js';
import { shot, fade } from './camera.js';

export const LENGTH_CABIN = 140;   // safety stop; the story ends itself sooner

// the cabin: walls at u 8 (front) .. 21 (back), w -7 .. 7; the floor level F is found on the terrain
const H0 = { u0: 8, u1: 21, w0: -7, w1: 7, wall: 7 };
const DIG = { u0: 0, u1: 23, w0: -10, w1: 10 };
const SCAN = { u0: -40, u1: 26, w0: -30, w1: 30 };
const NOT_GROUND = /air|leaves|log|wood|grass$|short_grass|tall_grass|fern|flower|poppy|dandelion|tulip|orchid|allium|bluet|daisy|rose|bush|vine|snow_layer|sapling|mushroom|sugar_cane|pumpkin|melon|bamboo|azalea|carpet|leaf_litter|firefly|dead/;
const T = { ground: new Map(), top: new Map(), F: 0 };
const key = (u, w) => `${u},${w}`;

function stairDir(du, dw) { const x = R.f.x * du + R.r.x * dw, z = R.f.z * du + R.r.z * dw; return x > 0 ? 0 : x < 0 ? 1 : z > 0 ? 2 : 3; }
function card(du, dw) { const x = R.f.x * du + R.r.x * dw, z = R.f.z * du + R.r.z * dw; return x > 0 ? 'east' : x < 0 ? 'west' : z > 0 ? 'south' : 'north'; }
const stairs = (b, du, dw) => `${b} ["weirdo_direction"=${stairDir(du, dw)},"upside_down_bit"=false]`;
const axisW = () => (Math.abs(R.r.x) > 0.5 ? 'x' : 'z');
const axisU = () => (Math.abs(R.f.x) > 0.5 ? 'x' : 'z');
const log = (b, ax) => `${b} ["pillar_axis"="${ax}"]`;

/** Height of the solid ground (ignoring trees and plants) and of the topmost block, at route cell (u, w). */
function probe(u, w) {
  const p = B(u, w, 0), x = Math.floor(p.x), z = Math.floor(p.z);
  const top = safe(() => dim().getTopmostBlock({ x, z }));
  if (!top) return undefined;
  let y = top.location.y;
  for (let i = 0; i < 48; i++) {
    const b = safe(() => dim().getBlock(v(x, y, z)));
    if (!b) break;
    if (!b.isAir && (b.isLiquid || !NOT_GROUND.test(b.typeId.replace('minecraft:', '')))) break;
    y--;
  }
  return { ground: y, top: top.location.y };
}
export const groundAt = (u, w) => T.ground.has(key(u, w)) ? T.ground.get(key(u, w)) : R.GY;
export const topAt = (u, w) => T.top.has(key(u, w)) ? T.top.get(key(u, w)) : R.GY;

/** Read the terrain (called once its chunks are loaded) and choose the floor level. */
/** Read the terrain around the player into the height maps. */
export function scanTerrain() {
  T.ground.clear(); T.top.clear();
  for (let u = SCAN.u0; u <= SCAN.u1; u++) for (let w = SCAN.w0; w <= SCAN.w1; w++) {
    const r = probe(u, w);
    if (r) { T.ground.set(key(u, w), r.ground); T.top.set(key(u, w), r.top); }
  }
}
/** Record that cell (u, w) now has its ground, and nothing above it, at y. */
export function setGround(u, w, y) { T.ground.set(key(u, w), y); T.top.set(key(u, w), y); }

export function buildCabin() {
  clearQueue();
  scanTerrain();
  // the floor sits on the lowest ground under the front of the cabin, so the hill rises behind it
  let F = Infinity;
  for (let u = 6; u <= 9; u++) for (let w = -3; w <= 3; w++) F = Math.min(F, groundAt(u, w));
  T.F = Number.isFinite(F) ? F : R.GY;
  R.GY = T.F;
}

/** The work list, in build order. */
function plan() {
  const F = T.F, ops = [];
  const op = (u, w, y, b, opt = {}) => ops.push({ u, w, y, b, at: B(u, w, y), c: [setNow(u, w, y, b)], ...opt });
  const phase = name => ops.push({ phase: name });
  const AW = axisW(), AU = axisU();

  // 1. dig the notch: everything above the floor, top down, row by row
  phase('dig');
  let maxTop = F;
  for (let u = DIG.u0; u <= DIG.u1; u++) for (let w = DIG.w0; w <= DIG.w1; w++) maxTop = Math.max(maxTop, topAt(u, w));
  for (let y = Math.min(maxTop, F + 40), k = 0; y >= F + 1; y--) {
    const rows = [];
    for (let u = DIG.u0; u <= DIG.u1; u++) {
      let w0 = Infinity, w1 = -Infinity;
      for (let w = DIG.w0; w <= DIG.w1; w++) if (topAt(u, w) >= y) { w0 = Math.min(w0, w); w1 = Math.max(w1, w); }
      if (w1 >= w0) rows.push([u, w0, w1]);
    }
    if (k++ % 2) rows.reverse();
    for (const [u, w0, w1] of rows) ops.push({ u, w: (w0 + w1) / 2, y, b: 'air', dig: true, at: B(u, (w0 + w1) / 2, y), c: fillNow(u, u, w0, w1, y, y, 'air') });
  }

  // 2. the foundation (fills any dip under the porch and the cabin) and the floor
  phase('floor');
  for (let u = 2; u <= H0.u1; u++) ops.push({ u, w: 0, y: F - 1, b: 'cobblestone', at: B(u, 0, F - 1), c: fillNow(u, u, -9, 9, F - 8, F - 1, 'cobblestone replace air') });
  for (let u = H0.u0; u <= H0.u1; u++) for (let w = H0.w0; w <= H0.w1; w++) {
    const edge = u === H0.u0 || u === H0.u1 || w === H0.w0 || w === H0.w1;
    op(u, w, F, edge ? 'stone_bricks' : 'spruce_planks');
  }
  // the porch
  for (let u = 3; u <= 7; u++) for (let w = -5; w <= 5; w++) op(u, w, F, u === 3 || w === -5 || w === 5 ? 'stripped_spruce_log ["pillar_axis"="y"]' : 'spruce_planks');
  for (let w = -1; w <= 1; w++) op(2, w, F, stairs('spruce_stairs', 1, 0));
  for (let u = -6; u <= 1; u++) { const g = groundAt(u, 0); if (g < F && g > F - 6) op(u, 0, g, 'grass_path'); }

  // 3. the walls: logs at the corners and beside the openings, cobblestone at the foot, spruce boards between
  phase('walls');
  const front = w => w === -7 || w === -3 || w === 3 || w === 7 || w === -1 || w === 1;
  const side = u => u === 8 || u === 13 || u === 16 || u === 21 || u === 10 || u === 19;
  const win = (along, y) => y >= F + 3 && y <= F + 5 && along;
  for (let y = F + 1; y <= F + H0.wall; y++) {
    const top = y === F + H0.wall;
    // front: a doorway at w 0, windows at w -6..-4 and 4..6
    for (let w = H0.w0; w <= H0.w1; w++) {
      const post = front(w);
      let b = post ? log('spruce_log', 'y') : y === F + 1 ? (w % 2 ? 'mossy_cobblestone' : 'cobblestone') : 'spruce_planks';
      if (!post && top) b = log('stripped_spruce_log', AW);
      if (w === 0 && y <= F + 3) b = 'air';
      if (w === 0 && y === F + 4) b = log('stripped_spruce_log', AW);
      if (!post && win(Math.abs(w) >= 4 && Math.abs(w) <= 6, y)) b = 'glass_pane';
      op(H0.u0, w, y, b);
    }
    // the two sides, front to back
    for (const w of [H0.w0, H0.w1]) for (let u = H0.u0 + 1; u <= H0.u1; u++) {
      const post = side(u);
      let b = post ? log('spruce_log', 'y') : y === F + 1 ? (u % 2 ? 'mossy_cobblestone' : 'cobblestone') : 'spruce_planks';
      if (!post && top) b = log('stripped_spruce_log', AU);
      if (!post && win((u >= 11 && u <= 12) || (u >= 17 && u <= 18), y)) b = 'glass_pane';
      op(u, w, y, b);
    }
    // the back, with the chimney in the middle
    for (let w = H0.w0 + 1; w <= H0.w1 - 1; w++) {
      let b = Math.abs(w) <= 1 ? 'stone_bricks' : y === F + 1 ? (w % 2 ? 'mossy_cobblestone' : 'cobblestone') : top ? log('stripped_spruce_log', AW) : 'spruce_planks';
      if (Math.abs(w) === 4 && y >= F + 3 && y <= F + 5) b = 'glass_pane';
      op(H0.u1, w, y, b);
    }
  }
  // tie beams across the room
  for (const u of [12, 17]) for (let w = H0.w0 + 1; w <= H0.w1 - 1; w++) op(u, w, F + H0.wall, log('stripped_spruce_log', AW));

  // 4. the A-frame roof: dark oak stairs from the eaves to the ridge, overhanging front and back
  phase('roof');
  for (let k = 0; k <= 8; k++) {
    const y = F + H0.wall + k, row = [];
    for (let u = H0.u0 - 1; u <= H0.u1 + 1; u++) row.push(u);
    if (k % 2) row.reverse();
    if (k === 8) { for (const u of row) op(u, 0, y, 'dark_oak_planks'); continue; }
    for (const u of row) op(u, -8 + k, y, stairs('dark_oak_stairs', 0, 1));
    for (const u of row.slice().reverse()) op(u, 8 - k, y, stairs('dark_oak_stairs', 0, -1));
  }
  // the gables: boards, a round window in the front one
  phase('gables');
  for (const u of [H0.u0, H0.u1]) for (let y = F + H0.wall + 1; y <= F + H0.wall + 7; y++) {
    const half = 7 - (y - F - H0.wall);
    for (let w = -half; w <= half; w++) {
      const window = u === H0.u0 && y >= F + 10 && y <= F + 12 && Math.abs(w) <= 1 && !(Math.abs(w) === 1 && y !== F + 11);
      op(u, w, y, window ? 'glass_pane' : Math.abs(w) === half ? log('stripped_spruce_log', 'y') : 'spruce_planks');
    }
  }
  // the chimney through the roof
  for (let y = F + H0.wall + 1; y <= F + 18; y++) op(H0.u1, 0, y, y === F + 18 ? 'cobblestone_wall' : 'stone_bricks');

  // 5. the porch: railings, lantern posts, plants
  phase('porch');
  for (let u = 3; u <= 7; u++) for (const w of [-5, 5]) op(u, w, F + 1, 'spruce_fence');
  for (let w = -4; w <= 4; w++) if (Math.abs(w) > 1) op(3, w, F + 1, 'spruce_fence');
  for (const w of [-5, 5]) { op(3, w, F + 2, 'spruce_fence'); op(3, w, F + 3, 'lantern'); }
  for (const w of [-2, 2]) op(7, w, F + 1, 'lantern');
  for (const [u, w] of [[4, -4], [4, 4], [7, -4], [7, 4]]) op(u, w, F + 1, 'flowering_azalea');

  // 6. inside: the fireplace, the reading corner, the kitchen corner, the table, the lights
  phase('fireplace');
  for (const w of [-1, 1]) for (let y = F + 1; y <= F + 3; y++) op(H0.u1 - 1, w, y, 'stone_bricks');
  op(H0.u1 - 1, 0, F + 3, 'stone_bricks');
  op(H0.u1 - 1, 0, F + 1, `campfire ["minecraft:cardinal_direction"="${card(-1, 0)}","extinguished"=false]`);
  for (let y = F + 4; y <= F + H0.wall - 1; y++) op(H0.u1 - 1, 0, y, 'stone_bricks');
  phase('books');
  for (let u = 16; u <= 20; u++) for (let y = F + 1; y <= F + 3; y++) op(u, -6, y, 'bookshelf');
  op(19, -5, F + 1, stairs('spruce_stairs', 0, -1));
  op(17, -5, F + 1, 'lantern');
  phase('kitchen');
  op(20, 6, F + 1, `furnace ["minecraft:cardinal_direction"="${card(-1, 0)}"]`);
  op(20, 5, F + 1, `furnace ["minecraft:cardinal_direction"="${card(-1, 0)}"]`);
  op(20, 4, F + 1, 'crafting_table');
  op(19, 6, F + 1, `chest ["minecraft:cardinal_direction"="${card(0, -1)}"]`);
  op(18, 6, F + 1, `chest ["minecraft:cardinal_direction"="${card(0, -1)}"]`);
  op(17, 6, F + 1, 'barrel ["facing_direction"=1,"open_bit"=false]');
  op(17, 6, F + 2, 'barrel ["facing_direction"=1,"open_bit"=false]');
  phase('table');
  for (let u = 11; u <= 15; u++) for (let w = -4; w <= 2; w++) op(u, w, F + 1, 'red_carpet');
  for (const u of [12, 14]) { op(u, -1, F + 1, 'spruce_fence'); op(u, -1, F + 2, 'spruce_pressure_plate'); }
  op(13, -1, F + 1, 'spruce_fence'); op(13, -1, F + 2, 'spruce_pressure_plate');
  for (const u of [12, 14]) { op(u, -3, F + 1, stairs('spruce_stairs', 0, -1)); op(u, 1, F + 1, stairs('spruce_stairs', 0, 1)); }
  for (const [u, w] of [[9, -6], [9, 6], [15, 6]]) op(u, w, F + 1, 'azalea');
  phase('lights');
  for (const [u, n] of [[10, 6], [14, 7], [18, 5]]) {
    for (let k = 1; k < n; k++) op(u, 0, F + 14 - k + 1, 'iron_chain ["pillar_axis"="y"]');
    op(u, 0, F + 15 - n, 'lantern ["hanging"=true]');
  }
  for (const u of [12, 17]) for (const w of [-5, 5]) op(u, w, F + H0.wall - 1, 'lantern ["hanging"=true]');
  return ops;
}

export function playCabin(end) {
  const F = T.F, yawF = yawForward();
  cmd('weather clear'); cmd('time set 1500'); cmd('gamerule mobgriefing false');
  const ops = plan();
  const ROOM = P(14.5, 0.5, F + 3);
  /** A camera point at route (u, w), at least `y` above the floor and clear of the ground under it. */
  const C = (u, w, y) => P(u, w, Math.max(F + y, groundAt(Math.floor(u), Math.floor(w)) + 2.2));
  const IN = (u, w, y) => P(u, w, F + y);
  const start = C(-22, -26, 14);
  const e = spawnSteve(start, yawF);
  if (e) {
    safe(() => e.setProperty('fi:skin', 2));
    for (const slot of ['head', 'chest', 'legs', 'feet']) safe(() => e.runCommand(`replaceitem entity @s slot.armor.${slot} 0 air`));
  }
  hover(start);
  const W = { i: 0, n: 0, item: '', speed: 0.9, rate: 3, gap: 1, reach: 7.5, phase: '', onPhase: {}, done: false };
  const OUTSIDE = { porch: 1, roof: 1, gables: 1 };

  function standFor(o) {
    const p = o.at;
    if (o.dig) return v(p.x - R.f.x * 2.5, p.y + 1.2, p.z - R.f.z * 2.5);
    if (OUTSIDE[W.phase] || o.u < H0.u0) {
      // roof and gables from above and in front; the porch from just above it
      if (W.phase === 'roof') return v(p.x - R.f.x * 1.5, p.y + 2.2, p.z - R.f.z * 1.5);
      if (W.phase === 'gables') return v(p.x - R.f.x * (o.u === H0.u0 ? 3 : -3), p.y - 0.6, p.z - R.f.z * (o.u === H0.u0 ? 3 : -3));
      return v(p.x - R.f.x * 2, Math.max(p.y + 0.4, F + 1.4), p.z - R.f.z * 2);
    }
    if (W.phase === 'walls' || W.phase === 'floor') {
      // inside the walls, toward the middle
      const d = v(ROOM.x - p.x, 0, ROOM.z - p.z), l = Math.hypot(d.x, d.z) || 1, s = Math.min(3, l);
      return v(p.x + d.x / l * s, Math.max(F + 1.2, p.y - 0.6), p.z + d.z / l * s);
    }
    const d = v(ROOM.x - p.x, 0, ROOM.z - p.z), l = Math.hypot(d.x, d.z) || 1, s = Math.min(2.2, l);
    return v(p.x + d.x / l * s, Math.min(F + 9, Math.max(F + 1.1, p.y - 0.8)), p.z + d.z / l * s);
  }
  const itemOf = b => b === 'air' ? 'netherite_pickaxe' : b.split(' ')[0];
  // per phase: blocks per step, steps every `gap` ticks, flying speed (blocks a tick), reach
  const CFG = {
    dig: [4, 1, 1.6, 10], floor: [8, 1, 1.4, 9], walls: [6, 1, 1.2, 8], roof: [5, 1, 1.2, 8], gables: [5, 1, 1.2, 8],
    porch: [1, 1, 0.6, 6], fireplace: [1, 2, 0.5, 5], books: [1, 2, 0.5, 5], kitchen: [1, 3, 0.5, 5], table: [2, 2, 0.5, 5], lights: [1, 2, 0.6, 7],
  };

  const run = system.runInterval(() => {
    if (!S.player || W.done) return;
    while (W.i < ops.length && ops[W.i].phase) {
      W.phase = ops[W.i].phase; [W.rate, W.gap, W.speed, W.reach] = CFG[W.phase] || [3, 1, 0.9, 7];
      if (globalThis.__JOBDBG) console.log('PHASE', W.phase, (S.tick / 20).toFixed(1), W.i);
      const f = W.onPhase[W.phase]; W.i++; if (f) safe(f);
    }
    if (W.i >= ops.length) { if (globalThis.__JOBDBG) console.log('PHASE done', (S.tick / 20).toFixed(1)); W.done = true; safe(() => system.clearRun(run)); if (W.onDone) safe(W.onDone); return; }
    const o = ops[W.i], to = standFor(o), p = stevePos();
    const d = v(to.x - p.x, to.y - p.y, to.z - p.z), l = Math.hypot(d.x, d.y, d.z);
    const pos = l <= W.speed ? to : v(p.x + d.x / l * W.speed, p.y + d.y / l * W.speed, p.z + d.z / l * W.speed);
    hover(pos);
    const eye = add(pos, v(0, 1.6, 0));
    let k = 0, last;
    while (S.tick % W.gap === 0 && k < W.rate && W.i < ops.length && !ops[W.i].phase) {
      const c = ops[W.i];
      if (Math.hypot(c.at.x - eye.x, c.at.y - eye.y, c.at.z - eye.z) > W.reach) break;
      for (const x of c.c) cmd(x);
      if (c.dig && W.n % 2 === 0) safe(() => dim().spawnParticle('minecraft:basic_smoke_particle', c.at));
      last = c; W.i++; k++;
    }
    const look = last ? last.at : o.at, dx = look.x - eye.x, dz = look.z - eye.z;
    face(Math.atan2(-dx, dz) * 180 / Math.PI, -Math.atan2(look.y - eye.y, Math.hypot(dx, dz)) * 180 / Math.PI);
    if (last) {
      W.n++;
      const it = itemOf(last.b);
      if (it !== W.item) { W.item = it; hold(it); }
      if (W.n % 3 === 1) anim('animation.fi_explorer.swing');
      if (W.n % 2 === 1) safe(() => dim().playSound(last.dig ? 'dig.stone' : placeSound(last.b), last.at, { volume: 0.8, pitch: 0.9 + Math.random() * 0.3 }));
    }
  }, 1);
  S.timers.push(run);

  // ---------- cameras ----------
  const HOUSE = IN(14.5, 0, 7);
  /** Raise an outside camera until the terrain and trees between it and what it looks at no longer hide it. */
  const toRoute = p => { const d = { x: p.x - R.o.x, z: p.z - R.o.z }; return { u: d.x * R.f.x + d.z * R.f.z, w: d.x * R.r.x + d.z * R.r.z }; };
  const blocked = (a, b) => {
    for (let i = 1; i < 40; i++) {
      const t = i / 40, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t, r = toRoute({ x, z });
      const u = Math.floor(r.u), w = Math.floor(r.w);
      if (u >= DIG.u0 - 1 && u <= DIG.u1 && w >= DIG.w0 - 1 && w <= DIG.w1) continue;   // dug away, or the cabin itself
      if (y < topAt(u, w) + 1.2) return true;
    }
    return false;
  };
  const clear = (pos, look) => { let p = pos; for (let k = 0; k < 30 && blocked(p, look); k++) p = v(p.x, p.y + 1, p.z); return p; };
  const tripod = (pos, look) => { const p = clear(pos, look); shot(() => ({ pos: p, look })); };
  const push = (a, b, look, secs) => { const p0 = clear(a, look), p1 = clear(b, look); pushRaw(p0, p1, look, secs); };
  const pushRaw = (p0, p1, look, secs) => shot(t => { const k = Math.min(1, t / secs), e2 = k * k * (3 - 2 * k); return { pos: v(p0.x + (p1.x - p0.x) * e2, p0.y + (p1.y - p0.y) * e2, p0.z + (p1.z - p0.z) * e2), look }; });
  const follow = (pos, up = 1) => { const p = clear(pos, HOUSE); shot(() => ({ pos: p, look: add(stevePos(), v(0, up, 0)) })); };
  let cut = 0;
  const every = (secs, list) => { const my = ++cut; let i = 0; const next = () => { if (my !== cut) return; safe(list[i % list.length]); i++; after(secs, next); }; next(); };

  // establishing: the hill as it is, the builder flying in
  push(C(-30, -24, 16), C(-24, -19, 14), IN(16, 0, 8), 4);
  W.onPhase.dig = () => after(3.5, () => every(3.2, [
    () => tripod(C(-16, -16, 11), IN(15, 0, 6)),
    () => tripod(C(-12, 12, 9), IN(15, 0, 5)),
    () => tripod(C(-20, -4, 13), IN(15, 0, 6)),
  ]));
  W.onPhase.floor = () => { cut++; tripod(C(-10, -12, 12), IN(13, 0, 0)); };
  W.onPhase.walls = () => every(3.4, [
    () => tripod(C(-8, -14, 9), IN(14, 0, 3)),
    () => follow(C(-2, 9, 5), 1),
    () => tripod(C(-12, 4, 11), IN(14, 0, 3)),
  ]);
  W.onPhase.roof = () => every(3.4, [
    () => tripod(C(-12, -16, 14), IN(15, 0, 10)),
    () => follow(C(2, -12, 12), 1),
  ]);
  W.onPhase.gables = () => { cut++; tripod(C(-10, -6, 12), IN(8, 0, 10)); };
  W.onPhase.porch = () => every(3, [
    () => tripod(C(-3, -7, 4), IN(5, 0, 1.5)),
    () => follow(C(-1, 6, 3), 0.8),
  ]);
  W.onPhase.fireplace = () => { cut++; tripod(IN(12, 2, 2.4), IN(20, 0, 2)); };
  W.onPhase.books = () => { cut++; tripod(IN(13, -2, 2.6), IN(18, -6, 2)); };
  W.onPhase.kitchen = () => { cut++; tripod(IN(14, 3, 2.6), IN(19, 6, 1.6)); };
  W.onPhase.table = () => { cut++; tripod(IN(10, 4, 3.2), IN(13, -1, 1.2)); };
  W.onPhase.lights = () => { cut++; tripod(IN(9.5, -5, 1.6), IN(16, 1, 6)); };

  W.onDone = () => {
    cut++;
    placeSteve(IN(13.5, -2.5, 1));
    hover(IN(15.5, -5.5, 1));
    face(yawF - 90, 0);
    hold('book');
    shot(t => ({ pos: IN(9.5 + t * 0.8, 3.5, 2.4 + t * 0.15), look: IN(20, -1, 2.5 + t * 0.3) }));
    after(4.5, () => push(C(-4, -2, 2.5), C(0, -1, 2.2), IN(9, 0, 2.2), 3));
    after(7.5, () => push(C(-30, -24, 16), C(-8, -9, 8), HOUSE, 5));
    after(12.5, () => push(C(-8, -9, 8), C(-7, -8, 7.8), HOUSE, 4.5));
    after(16.5, () => fade(0.4, 1, 0.5));
    after(17.6, end);
  };
}
