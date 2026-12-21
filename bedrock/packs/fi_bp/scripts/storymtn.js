// "Mountain House": a build timelapse. A terraced mountain stands in front of the camera; a builder flies in,
// digs a 16 x 16 x 17 room into its corner, lines it with deepslate, frames two glass walls and fills it with
// a loft, floating stairs, hanging lanterns, storage, an enchanting corner and amethyst. Every block is set by
// the builder, within his reach, in order, so he is always at the spot that changes (sped up, like a timelapse).
// Made to be cut to 9:16 with music and captions in the edit (edit/mountain_cues.json has the times).
import { system } from '@minecraft/server';
import { S, v, add, safe, cmd, dim, after, rng } from './core.js';
import { R, P, B, yawForward, fillB, setB, clearQueue, fillNow, setNow } from './world.js';
import { spawnSteve, face, anim, hold, hover, stevePos, placeSteve } from './actor.js';
import { placeSound } from './buildjob.js';
import { shot, fade } from './camera.js';

export const LENGTH_MTN = 130;   // the story ends itself well before this; this is the safety stop

// the room: carved at u 14..28, w -8..6, y G+1..G+16; lined at u 29 (back), w 7 (right) and y G+17 (ceiling)
const R0 = { u0: 14, u1: 29, w0: -8, w1: 7, h: 17 };
const MTN = { u0: 4, u1: 72, w0: -40, w1: 56 };
/** Height of the mountain above the ground: it rises behind and to the right of the room, and steps down
 *  in front of it and to its left, so the two glass walls face open air. */
const mountainH = (u, w) => {
  const d = Math.hypot(u - 36, (w - 10) / 1.6);
  const n = 1.6 * Math.sin(u * 0.61 + w * 0.23) + 1.2 * Math.cos(w * 0.47 - u * 0.19) + 0.8 * Math.sin((u + w) * 1.13);
  let h = 48 - d * 1.25 + n;
  if (u < 14) h = Math.min(h, (u - 7) * 0.6 + n * 0.4);
  if (w < -12) h = Math.min(h, 4 + (u - 14) * 0.45 - (-12 - w) * 0.35 + n * 0.5);
  return Math.max(0, Math.round(h));
};

/** Bedrock stairs facing so they rise toward route direction (du, dw). */
function stairDir(du, dw) { const x = R.f.x * du + R.r.x * dw, z = R.f.z * du + R.r.z * dw; return x > 0 ? 0 : x < 0 ? 1 : z > 0 ? 2 : 3; }
/** The compass name of route direction (du, dw). */
function card(du, dw) { const x = R.f.x * du + R.r.x * dw, z = R.f.z * du + R.r.z * dw; return x > 0 ? 'east' : x < 0 ? 'west' : z > 0 ? 'south' : 'north'; }
const stairs = (du, dw) => `spruce_stairs ["weirdo_direction"=${stairDir(du, dw)},"upside_down_bit"=false]`;

/** The stage: the terraced mountain (stone inside, dirt under the grass), a few trees on it. */
export function buildMtn() {
  clearQueue();
  const G = R.GY, r = rng(7);
  fillB(MTN.u0 - 30, MTN.u1, MTN.w0 - 10, MTN.w1 + 10, G + 1, G + 30, 'air');
  fillB(MTN.u0 - 30, MTN.u1, MTN.w0 - 10, MTN.w1 + 10, G + 31, G + 50, 'air');
  for (let u = MTN.u0; u <= MTN.u1; u++) for (let w = MTN.w0; w <= MTN.w1; w++) {
    const h = mountainH(u, w);
    if (h < 1) continue;
    if (h > 4) fillB(u, u, w, w, G + 1, G + h - 4, 'stone');
    fillB(u, u, w, w, G + Math.max(1, h - 3), G + h - 1, 'dirt');
    setB(u, w, G + h, 'grass_block');
    // trees on the slopes, away from the room and the camera side
    if (h > 6 && r() < 0.012 && !(u < 34 && w > -16 && w < 14)) {
      fillB(u, u, w, w, G + h + 1, G + h + 4, 'oak_log');
      fillB(u - 2, u + 2, w - 2, w + 2, G + h + 4, G + h + 5, 'oak_leaves ["persistent_bit"=true]');
      fillB(u - 1, u + 1, w - 1, w + 1, G + h + 6, G + h + 6, 'oak_leaves ["persistent_bit"=true]');
    } else if (h > 2 && r() < 0.06) setB(u, w, G + h + 1, 'short_grass');
  }
  // the meadow in front
  for (let u = -24; u < MTN.u0; u += 2) for (let w = -30; w <= 30; w += 3) if (r() < 0.25) setB(u, w, G + 1, r() < 0.2 ? 'poppy' : 'short_grass');
}

/** The work list, in build order: each op is the cell the builder works on and what it becomes. */
function plan() {
  const G = R.GY, ops = [];
  const op = (u, w, y, b, opt = {}) => ops.push({ u, w, y, b, at: B(u, w, y), c: [setNow(u, w, y, b)], ...opt });
  const phase = name => ops.push({ phase: name });

  // 1. dig: the room and the ledge in front and to the left, from the top down, row by row
  phase('dig');
  const top = G + 40;
  for (let y = top, k = 0; y >= G + 1; y--) {
    const rows = [];
    for (let u = 10; u <= 29; u++) rows.push([u, -12, u < R0.u0 ? 8 : u < R0.u1 && y <= G + 16 ? 6 : -9]);
    if (k++ % 2) rows.reverse();
    for (const [u, w0, w1] of rows) {
      let any = false;
      for (let w = w0; w <= w1; w++) if (mountainH(u, w) >= y - G) any = true;
      if (!any) continue;
      ops.push({ u, w: (w0 + w1) / 2, y, b: 'air', dig: true, at: B(u, (w0 + w1) / 2, y), c: fillNow(u, u, w0, w1, y, y, 'air') });
    }
  }
  // the bare floor of the ledge becomes grass again
  phase('ledge');
  for (let u = 10; u <= 13; u++) ops.push({ u, w: -2, y: G, b: 'grass_block', at: B(u, -2, G), c: fillNow(u, u, -12, 8, G, G, 'grass_block') });
  for (let u = 14; u <= 29; u += 1) ops.push({ u, w: -10.5, y: G, b: 'grass_block', at: B(u, -10.5, G), c: fillNow(u, u, -12, -9, G, G, 'grass_block') });

  // 2. the floor: a deepslate frame, oak boards inside
  phase('floor');
  for (let u = R0.u0; u <= R0.u1; u++) for (let w = R0.w0; w <= R0.w1; w++) {
    const edge = u === R0.u0 || u === R0.u1 || w === R0.w0 || w === R0.w1;
    op(u, w, G, edge ? 'deepslate_bricks' : 'oak_planks');
  }

  // 3. the back and right walls lined with deepslate bricks, polished pillars every five
  phase('walls');
  for (let y = G + 1; y <= G + 16; y++) {
    for (let w = R0.w0 + 1; w <= R0.w1; w++) op(R0.u1, w, y, (w - R0.w0) % 5 === 0 || y === G + 8 ? 'polished_deepslate' : 'deepslate_bricks');
    for (let u = R0.u1 - 1; u >= R0.u0 + 1; u--) op(u, R0.w1, y, (R0.u1 - u) % 5 === 0 || y === G + 8 ? 'polished_deepslate' : 'deepslate_bricks');
  }
  // the ceiling: spruce boards between deepslate beams
  phase('ceiling');
  for (let u = R0.u1; u >= R0.u0; u--) for (let w = R0.w0; w <= R0.w1; w++)
    op(u, w, G + R0.h, (u - R0.u0) % 5 === 0 || (w - R0.w0) % 5 === 0 ? 'deepslate_bricks' : 'spruce_planks');

  // 4. the two glass walls: pillars, beams, then the panes, bottom up
  phase('frame');
  const front = [], side = [];
  for (let w = R0.w0; w <= R0.w1 - 1; w++) front.push([R0.u0, w, (w - R0.w0) % 5 === 0]);
  for (let u = R0.u0 + 1; u <= R0.u1 - 1; u++) side.push([u, R0.w0, (u - R0.u0) % 5 === 0]);
  const faces = [...front, ...side];
  for (const [u, w, pillar] of faces) if (pillar) for (let y = G + 1; y <= G + 16; y++) op(u, w, y, 'polished_deepslate');
  for (let y = G + 1; y <= G + 16; y++) op(R0.u0, R0.w1, y, 'polished_deepslate');
  for (let y = G + 1; y <= G + 16; y++) op(R0.u1, R0.w0, y, 'polished_deepslate');
  for (const y of [G + 1, G + 8, G + 16]) for (const [u, w, pillar] of faces) if (!pillar) op(u, w, y, 'deepslate_bricks');
  phase('glass');
  for (let y = G + 2; y <= G + 15; y++) if (y !== G + 8) for (const [u, w, pillar] of faces) if (!pillar) op(u, w, y, 'glass_pane');

  // 5. inside: the loft over the back right, its railing, the floating stairs up the right wall
  phase('loft');
  for (let u = 23; u <= 28; u++) for (let w = 0; w <= 6; w++) op(u, w, G + 8, 'spruce_slab ["minecraft:vertical_half"="top"]');
  for (let w = 0; w <= 5; w++) op(22, w, G + 9, 'spruce_fence');
  for (let u = 23; u <= 28; u++) op(u, -1, G + 9, 'spruce_fence');
  phase('stairs');
  for (let i = 0; i <= 7; i++) op(15 + i, 6, G + 1 + i, stairs(1, 0));

  // lanterns hanging on chains from the ceiling
  phase('lanterns');
  const LAMPS = [[17, -6, 6], [17, -1, 8], [17, 3, 5], [20, -4, 4], [20, 1, 7], [21, -7, 9], [24, -5, 6], [25, -2, 5], [26, 2, 3], [27, 5, 2], [16, 5, 3], [23, -7, 7]];
  for (const [u, w, n] of LAMPS) {
    for (let k = 1; k < n; k++) op(u, w, G + R0.h - k, 'iron_chain ["pillar_axis"="y"]');
    op(u, w, G + R0.h - n, 'lantern ["hanging"=true]');
  }

  // storage along the back wall, left of the loft: chests two high, barrels on top, flowering azalea between
  phase('storage');
  const chest = `chest ["minecraft:cardinal_direction"="${card(-1, 0)}"]`;
  for (let w = -7; w <= -2; w++) {
    if (w === -7 || w === -4) { for (let y = G + 1; y <= G + 4; y++) op(28, w, y, 'azalea_leaves_flowered ["persistent_bit"=true]'); continue; }
    op(28, w, G + 1, chest); op(28, w, G + 2, chest); op(28, w, G + 3, 'barrel ["facing_direction"=1,"open_bit"=false]');
  }

  // the enchanting corner under the loft: a bookshelf pyramid, the table, amethyst in the floor
  phase('library');
  for (let y = 0; y < 4; y++) for (let w = y; w <= 6 - y; w++) op(28, w, G + 1 + y, 'bookshelf');
  for (const w of [0, 6]) { op(27, w, G + 1, 'bookshelf'); op(27, w, G + 2, 'bookshelf'); }
  op(25, 3, G + 1, 'enchanting_table');
  for (const [u, w] of [[24, 1], [24, 2], [25, 1], [26, 2], [26, 4], [25, 5], [24, 4], [23, 3], [22, 2], [26, 1], [23, 5], [22, 4]]) op(u, w, G, 'amethyst_block');
  for (const [u, w] of [[24, 1], [26, 4], [22, 4], [23, 3]]) op(u, w, G + 1, 'amethyst_cluster ["minecraft:block_face"="up"]');

  // a sitting corner by the glass: a rug, a table, two chairs, plants
  phase('lounge');
  for (let u = 17; u <= 20; u++) for (let w = -6; w <= -2; w++) op(u, w, G + 1, 'brown_carpet');
  op(18, -4, G + 1, 'spruce_fence'); op(18, -4, G + 2, 'spruce_pressure_plate');
  op(19, -4, G + 1, 'spruce_fence'); op(19, -4, G + 2, 'spruce_pressure_plate');
  op(18, -6, G + 1, stairs(0, -1)); op(19, -6, G + 1, stairs(0, -1));
  op(18, -2, G + 1, stairs(0, 1)); op(19, -2, G + 1, stairs(0, 1));
  for (const [u, w] of [[15, -7], [15, 4], [21, -7], [27, -7], [15, -1]]) op(u, w, G + 1, u === 15 && w === -1 ? 'flowering_azalea' : 'azalea');
  for (const [u, w] of [[12, -10], [12, 6], [16, -11], [24, -11], [11, -3]]) op(u, w, G + 1, 'flowering_azalea');
  return ops;
}

export function playMtn(end) {
  const G = R.GY, yawF = yawForward();
  cmd('weather clear'); cmd('time set 4000'); cmd('gamerule mobgriefing false');
  const ops = plan();
  const ROOM = P(21.5, -0.5, G + 6);
  const e = spawnSteve(P(-20, -30, G + 14), yawF);
  if (e) {
    safe(() => e.setProperty('fi:skin', 3));
    for (const slot of ['head', 'chest', 'legs', 'feet']) safe(() => e.runCommand(`replaceitem entity @s slot.armor.${slot} 0 air`));
  }
  hover(P(-20, -30, G + 14));
  const W = { i: 0, n: 0, item: '', speed: 0.9, rate: 3, gap: 1, reach: 7.5, phase: '', onPhase: {}, done: false };

  /** Where he hovers to work on an op: outside the mountain while digging and framing, inside the room after. */
  function standFor(o) {
    const p = o.at;
    if (o.dig) return v(p.x - R.f.x * 2.5, p.y + 1.2, p.z - R.f.z * 2.5);
    if (W.phase === 'ledge' || W.phase === 'frame' || W.phase === 'glass') {
      // in front of the glass walls, a little out from them
      const out = o.u === R0.u0 || o.u < R0.u0 ? v(-R.f.x * 3, 0, -R.f.z * 3) : v(-R.r.x * 3, 0, -R.r.z * 3);
      return v(p.x + out.x, p.y - 0.6, p.z + out.z);
    }
    // inside: two and a half blocks from the cell toward the middle of the room, kept inside its walls
    const d = v(ROOM.x - p.x, 0, ROOM.z - p.z), l = Math.hypot(d.x, d.z) || 1, s = Math.min(2.5, l);
    const q = v(p.x + d.x / l * s, Math.min(G + 14.2, Math.max(G + 1.2, p.y - 0.6)), p.z + d.z / l * s);
    return q;
  }
  const itemOf = b => b === 'air' ? 'netherite_pickaxe' : b.split(' ')[0];
  // per phase: blocks per step, steps every `gap` ticks, flying speed (blocks a tick), reach
  const CFG = {
    dig: [4, 1, 1.8, 10], ledge: [4, 1, 1.8, 10], floor: [12, 1, 1.5, 9], walls: [12, 1, 1.8, 10], ceiling: [14, 1, 1.8, 10],
    frame: [6, 1, 1.6, 9], glass: [10, 1, 1.8, 10], loft: [1, 1, 0.6, 6], stairs: [1, 5, 0.5, 5], lanterns: [1, 1, 0.7, 6],
    storage: [1, 2, 0.6, 5], library: [1, 2, 0.6, 5], lounge: [1, 1, 0.6, 5],
  };

  const run = system.runInterval(() => {
    if (!S.player || W.done) return;
    // phase markers start camera moves
    while (W.i < ops.length && ops[W.i].phase) { W.phase = ops[W.i].phase; [W.rate, W.gap, W.speed, W.reach] = CFG[W.phase] || [3, 1, 0.9, 7]; if (globalThis.__JOBDBG) console.log('PHASE', W.phase, (S.tick / 20).toFixed(1), W.i); const f = W.onPhase[W.phase]; W.i++; if (f) safe(f); }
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
  const C = (u, w, y) => P(u, w, G + y);
  const HOUSE = C(21.5, -0.5, 8);
  const tripod = (pos, look) => shot(() => ({ pos, look }));
  const push = (p0, p1, look, secs) => shot(t => { const k = Math.min(1, t / secs), e2 = k * k * (3 - 2 * k); return { pos: v(p0.x + (p1.x - p0.x) * e2, p0.y + (p1.y - p0.y) * e2, p0.z + (p1.z - p0.z) * e2), look }; });
  /** A fixed lens that turns to keep the builder in frame. */
  const follow = (pos, up = 1) => shot(() => ({ pos, look: add(stevePos(), v(0, up, 0)) }));
  let cut = 0;
  const every = (secs, list) => { const my = ++cut; let i = 0; const next = () => { if (my !== cut) return; safe(list[i % list.length]); i++; after(secs, next); }; next(); };

  // establishing: the mountain, the builder flying in
  push(C(-34, -30, 18), C(-28, -25, 16), C(22, -2, 14), 4);
  W.onPhase.dig = () => after(3.5, () => every(3.2, [
    () => tripod(C(-20, -22, 13), C(21, -2, 10)),
    () => tripod(C(-6, -20, 9), C(20, -1, 9)),
    () => tripod(C(-14, 4, 11), C(21, -2, 9)),
  ]));
  W.onPhase.floor = () => { cut++; tripod(C(-8, -16, 12), C(22, 0, 3)); };
  W.onPhase.walls = () => every(3.4, [
    () => tripod(C(-6, -17, 10), C(22, 0, 8)),
    () => follow(C(15.5, -7.5, 3), 1),
    () => tripod(C(-12, -10, 14), C(22, 0, 9)),
  ]);
  W.onPhase.ceiling = () => { cut++; tripod(C(15, -7.5, 2), C(23, 1, 16)); };
  W.onPhase.frame = () => every(3.2, [
    () => tripod(C(-8, -20, 9), HOUSE),
    () => follow(C(4, -16, 4), 1),
    () => tripod(C(-14, -2, 10), HOUSE),
  ]);
  W.onPhase.glass = () => every(3.4, [
    () => tripod(C(-4, -18, 8), HOUSE),
    () => push(C(-18, -24, 10), C(-12, -18, 9), HOUSE, 3.4),
  ]);
  W.onPhase.loft = () => every(3, [
    () => tripod(C(16, -6.5, 2.2), C(25, 3, 7)),
    () => follow(C(15.5, -6.5, 9), 1),
  ]);
  W.onPhase.stairs = () => { cut++; tripod(C(16, -5, 1.4), C(19.5, 6, 4.5)); };
  W.onPhase.lanterns = () => every(3, [
    () => tripod(C(16.5, -5.5, 1.6), C(23, 0, 12)),
    () => follow(C(26, -6.5, 2), 1.2),
    () => tripod(C(27, 5, 3), C(17, -5, 9)),
  ]);
  W.onPhase.storage = () => { cut++; tripod(C(22, -3, 2.5), C(28, -4.5, 2)); };
  W.onPhase.library = () => { cut++; tripod(C(19, 0, 2.2), C(27, 3, 2.4)); };
  W.onPhase.lounge = () => { cut++; tripod(C(23, 0, 2.8), C(18, -4.5, 1.6)); };

  // done: a walk-through of the room, then the house from outside, then the reveal
  W.onDone = () => {
    cut++;
    placeSteve(C(20.5, -3.5, 1));
    hover(C(20.5, -3.5, 1));
    face(yawF + 160, 0);
    hold('air');
    shot(t => ({ pos: C(15.6 + t * 0.8, -0.5 + t * 0.3, 2.4 + t * 0.1), look: C(27, 3, 3.5 + t * 0.5) }));
    after(4, () => shot(t => ({ pos: C(18, 4, 12 - t * 0.6), look: C(25, -4, 3) })));
    after(7, () => push(C(-22, -26, 13), C(-8, -15, 10.5), C(21.5, -0.5, 7), 5));
    after(12, () => push(C(-8, -15, 10.5), C(-7, -14, 10.2), C(21.5, -0.5, 7), 4.5));
    after(16.5, () => fade(0.4, 1, 0.5));
    after(17.6, end);
  };
}
export { add, setB };
