// "Starter House": a build video the way a player builds. The builder walks onto a plot of the player's own
// world, marks the outline in stone bricks, raises the foundation, lays the floor, walks inside and puts up
// the walls, furnishes the room, climbs a scaffolding tower to lay the ceiling, walks on it to put on a
// stone-brick roof, jumps down, builds the front gable from a second scaffold, knocks both scaffolds down,
// and finishes the garden. He only ever places what is within a player's reach of where he stands.
// Stand on reasonably flat ground (it is levelled under the plot), facing where the house should go.
import { system } from '@minecraft/server';
import { S, v, add, safe, cmd, dim, after } from './core.js';
import { R, P, B, yawForward, clearQueue, fillNow, setNow, fillB } from './world.js';
import { spawnSteve, face, anim, hold, stevePos, placeSteve, runPath, flyTo, stop, actorMode } from './actor.js';
import { placeSound } from './buildjob.js';
import { shot, fade } from './camera.js';
import { scanTerrain, groundAt, topAt, setGround } from './storyhill.js';

export const LENGTH_HOUSE = 170;   // safety stop; the story ends itself sooner

const H = { u0: 8, u1: 16, w0: -3, w1: 3 };          // the walls; the room inside is u 9..15, w -2..2
const PLOT = { u0: 3, u1: 20, w0: -8, w1: 8 };
const IN_SCAF = [12, -2];                              // the scaffolding inside, to reach the ceiling
const OUT_SCAF = [5, -1];                              // the one outside, for the front gable
let F = 0;                                             // the ground level of the plot

function stairDir(du, dw) { const x = R.f.x * du + R.r.x * dw, z = R.f.z * du + R.r.z * dw; return x > 0 ? 0 : x < 0 ? 1 : z > 0 ? 2 : 3; }
function card(du, dw) { const x = R.f.x * du + R.r.x * dw, z = R.f.z * du + R.r.z * dw; return x > 0 ? 'east' : x < 0 ? 'west' : z > 0 ? 'south' : 'north'; }
const stairs = (b, du, dw) => `${b} ["weirdo_direction"=${stairDir(du, dw)},"upside_down_bit"=false]`;
const axisW = () => (Math.abs(R.r.x) > 0.5 ? 'x' : 'z');
const axisU = () => (Math.abs(R.f.x) > 0.5 ? 'x' : 'z');
const log = (b, ax) => `${b} ["pillar_axis"="${ax}"]`;
const door = (open, upper) => `wooden_door ["minecraft:cardinal_direction"="${card(1, 0)}","upper_block_bit"=${upper},"open_bit"=${open},"door_hinge_bit"=false]`;

/** Read the terrain, then level the plot (under the black screen, before the video starts). */
export function buildHouse() {
  clearQueue();
  scanTerrain();
  const hs = [];
  for (let u = H.u0; u <= H.u1; u++) for (let w = H.w0; w <= H.w1; w++) hs.push(groundAt(u, w));
  hs.sort((a, b) => a - b);
  F = hs.length ? hs[Math.floor(hs.length / 2)] : R.GY;
  R.GY = F;
  for (let u = PLOT.u0; u <= PLOT.u1; u++) for (let w = PLOT.w0; w <= PLOT.w1; w++) {
    const g = groundAt(u, w), t = Math.max(g, topAt(u, w));
    if (t > F) fillB(u, u, w, w, F + 1, Math.min(t, F + 40), 'air');
    if (g < F) fillB(u, u, w, w, Math.max(g + 1, F - 12), F - 1, 'dirt');
    fillB(u, u, w, w, F, F, 'grass_block');
    setGround(u, w, F);
  }
}

/** The steps, in order. */
function plan(hooks) {
  const s = [], AW = axisW(), AU = axisU();
  const place = (u, w, y, b, stand, dt = 2) => s.push({ k: 'place', u, w, y, b, stand, dt });
  const call = fn => s.push({ k: 'call', fn });
  const go = (...path) => s.push({ k: 'go', path });
  const ring = (u0, u1, w0, w1) => {
    const r = [];
    for (let w = w0; w <= w1; w++) r.push([u0, w]);
    for (let u = u0 + 1; u <= u1; u++) r.push([u, w1]);
    for (let w = w1 - 1; w >= w0; w--) r.push([u1, w]);
    for (let u = u1 - 1; u > u0; u--) r.push([u, w0]);
    return r;
  };
  /** Outside the walls, two steps out from cell (u, w), on the ground. */
  const outside = (u, w) => {
    const du = u <= H.u0 ? -2 : u >= H.u1 ? 2 : 0, dw = w <= H.w0 ? -2 : w >= H.w1 ? 2 : 0;
    return [u + du, w + dw, F + 1];
  };
  /** Inside the room, on the floor, as close as fits to cell (u, w). */
  const inside = (u, w) => [Math.max(9.5, Math.min(14.5, u)), Math.max(-1.5, Math.min(1.5, w)), F + 2];

  call(hooks.start);
  go([-2, -1, F + 1], [5, -2, F + 1]);
  call(hooks.outline);
  // 1. the outline, walked round, in stone bricks set into the grass
  for (const [u, w] of ring(H.u0, H.u1, H.w0, H.w1)) place(u, w, F, 'stone_bricks', outside(u, w), 1);
  // 2. the foundation course on top of it
  call(hooks.foundation);
  for (const [u, w] of ring(H.u0, H.u1, H.w0, H.w1)) place(u, w, F + 1, u === H.u0 && w === 0 ? stairs('stone_brick_stairs', 1, 0) : 'stone_bricks', outside(u, w), 1);
  // the front step
  place(7, 0, F + 1, stairs('stone_brick_stairs', 1, 0), [5, 0, F + 1], 3);
  // 3. the floor, from the front step back, row by row
  call(hooks.floor);
  for (let u = 9; u <= 15; u++) for (let w = -2; w <= 2; w++) place(u, w, F + 1, 'oak_planks', [u - 1.2, Math.max(-1.5, Math.min(1.5, w)), F + 2], 1);
  // 4. the walls, from inside: log corners, plank walls, windows, a doorway at the front
  call(hooks.walls);
  const corner = (u, w) => (u === H.u0 || u === H.u1) && (w === H.w0 || w === H.w1);
  const wallBlock = (u, w, y) => {
    if (corner(u, w)) return log('oak_log', 'y');
    if (u === H.u0 && w === 0) return y <= F + 3 ? null : 'oak_planks';
    const front = u === H.u0 && Math.abs(w) === 2, back = u === H.u1 && Math.abs(w) <= 1, side = (w === H.w0 || w === H.w1) && (u === 10 || u === 11 || u === 13 || u === 14);
    if ((front || back || side) && (y === F + 3 || y === F + 4)) return 'glass_pane';
    return y === F + 2 ? 'stripped_oak_log ["pillar_axis"="y"]' : 'oak_planks';
  };
  for (let y = F + 2; y <= F + 5; y++) for (const [u, w] of ring(H.u0, H.u1, H.w0, H.w1)) {
    const b = wallBlock(u, w, y);
    if (b) place(u, w, y, b, inside(u, w), 1);
  }
  // the top beam, oak logs lying along each wall
  for (const [u, w] of ring(H.u0, H.u1, H.w0, H.w1)) place(u, w, F + 6, corner(u, w) ? log('oak_log', 'y') : log('oak_log', u === H.u0 || u === H.u1 ? AW : AU), inside(u, w), 1);
  place(H.u0, 0, F + 2, door(false, false), [10, 0, F + 2], 3);
  s.push({ k: 'set', c: [setNow(H.u0, 0, F + 3, door(false, true))] });
  // 5. the room: storage, a workshop corner, a rug
  call(hooks.room);
  place(15, 2, F + 2, `chest ["minecraft:cardinal_direction"="${card(-1, 0)}"]`, [13.5, 1, F + 2], 4);
  place(15, 1, F + 2, `chest ["minecraft:cardinal_direction"="${card(-1, 0)}"]`, [13.5, 1, F + 2], 4);
  place(15, -1, F + 2, `furnace ["minecraft:cardinal_direction"="${card(-1, 0)}"]`, [13.5, -0.5, F + 2], 4);
  place(15, -2, F + 2, 'crafting_table', [13.5, -0.5, F + 2], 4);
  place(9, 2, F + 2, 'barrel ["facing_direction"=1,"open_bit"=false]', [10.5, 1, F + 2], 4);
  place(9, -2, F + 2, 'azalea', [10.5, -1, F + 2], 4);
  for (let u = 11; u <= 13; u++) for (let w = -1; w <= 1; w++) place(u, w, F + 2, 'red_carpet', [10.2, 0, F + 2], 2);
  // 6. up the scaffolding, lay the ceiling around himself
  call(hooks.ceiling);
  go([IN_SCAF[0], IN_SCAF[1], F + 2]);
  s.push({ k: 'pillar', n: 5, b: 'scaffolding' });
  const ceil = [];
  for (let u = 9; u <= 15; u++) for (let w = -2; w <= 2; w++) if (!(u === IN_SCAF[0] && w === IN_SCAF[1])) ceil.push([u, w]);
  ceil.sort((a, b) => Math.hypot(a[0] - IN_SCAF[0], a[1] - IN_SCAF[1]) - Math.hypot(b[0] - IN_SCAF[0], b[1] - IN_SCAF[1]));
  for (const [u, w] of ceil) place(u, w, F + 6, 'spruce_planks', [IN_SCAF[0], IN_SCAF[1], F + 7], 1);
  // 7. the roof, walking on the ceiling: stone brick stairs from the eaves up, cobblestone on the ridge
  call(hooks.roof);
  for (let k = 0; k <= 4; k++) {
    const y = F + 7 + k, row = [];
    for (let u = H.u0 - 1; u <= H.u1 + 1; u++) row.push(u);
    if (k % 2) row.reverse();
    const at = u => [Math.max(9, Math.min(15, u)), 0, F + 7];
    if (k === 4) { for (const u of row) place(u, 0, y, 'cobblestone', at(u), 1); continue; }
    for (const u of row) place(u, -4 + k, y, stairs('stone_brick_stairs', 0, 1), at(u), 1);
    for (const u of row.slice().reverse()) place(u, 4 - k, y, stairs('stone_brick_stairs', 0, -1), at(u), 1);
  }
  // the back gable, from inside the attic
  const gable = u => { const c = []; for (let y = F + 7; y <= F + 10; y++) { const h = 3 - (y - F - 7); for (let w = -h; w <= h; w++) c.push([u, w, y]); } return c; };
  for (const [u, w, y] of gable(H.u1)) place(u, w, y, Math.abs(w) === 3 - (y - F - 7) ? log('oak_log', 'y') : 'oak_planks', [14.5, 0, F + 7], 2);
  // 8. out through the open front, down to the grass; a scaffold for the front gable
  call(hooks.jump);
  s.push({ k: 'jump', to: [4, 0.5, F + 1] });
  s.push({ k: 'wait', s: 0.4 });
  go([OUT_SCAF[0], OUT_SCAF[1], F + 1]);
  s.push({ k: 'pillar', n: 6, b: 'scaffolding' });
  call(hooks.gable);
  for (const [u, w, y] of gable(H.u0)) place(u, w, y, Math.abs(w) === 3 - (y - F - 7) ? log('oak_log', 'y') : y === F + 8 && w === 0 ? 'glass_pane' : 'oak_planks', [OUT_SCAF[0], OUT_SCAF[1], F + 7], 3);
  // down again; knock the scaffold out at its foot and it all comes down
  s.push({ k: 'jump', to: [3.5, -2.5, F + 1] });
  s.push({ k: 'break', u: OUT_SCAF[0], w: OUT_SCAF[1], y: F + 1, hits: 2, stand: [3.5, -2.5, F + 1], c: fillNow(OUT_SCAF[0], OUT_SCAF[0], OUT_SCAF[1], OUT_SCAF[1], F + 1, F + 7, 'air') });
  // 9. back in through the door, the inside scaffold the same way, lanterns from the ceiling
  call(hooks.back);
  s.push({ k: 'set', c: [setNow(H.u0, 0, F + 2, door(true, false)), setNow(H.u0, 0, F + 3, door(true, true))], snd: 'random.door_open' });
  go([6, 0, F + 1], [9.5, 0, F + 2], [11, -0.8, F + 2]);
  s.push({ k: 'set', c: [setNow(H.u0, 0, F + 2, door(false, false)), setNow(H.u0, 0, F + 3, door(false, true))], snd: 'random.door_close' });
  s.push({ k: 'break', u: IN_SCAF[0], w: IN_SCAF[1], y: F + 2, hits: 2, stand: [11, -0.8, F + 2], c: fillNow(IN_SCAF[0], IN_SCAF[0], IN_SCAF[1], IN_SCAF[1], F + 2, F + 5, 'air') });
  for (const [u, w] of [[10, 0], [14, 0]]) place(u, w, F + 5, 'lantern ["hanging"=true]', [12, 0, F + 2], 4);
  // 10. the garden: hedges along the front, lanterns by the step, flowers, a path
  call(hooks.garden);
  s.push({ k: 'set', c: [setNow(H.u0, 0, F + 2, door(true, false)), setNow(H.u0, 0, F + 3, door(true, true))], snd: 'random.door_open' });
  go([9.5, 0, F + 2], [5.5, 0, F + 1], [5.5, -3, F + 1]);
  s.push({ k: 'set', c: [setNow(H.u0, 0, F + 2, door(false, false)), setNow(H.u0, 0, F + 3, door(false, true))], snd: 'random.door_close' });
  for (const w of [-3, -2, -1]) place(7, w, F + 1, 'azalea_leaves_flowered ["persistent_bit"=true]', [5.5, -2.5, F + 1], 3);
  for (const w of [-3, -2, -1]) place(7, w, F + 2, 'azalea_leaves ["persistent_bit"=true]', [5.5, -2.5, F + 1], 3);
  place(6, -1, F + 1, 'lantern', [5.5, -2.5, F + 1], 3);
  for (const w of [1, 2, 3]) place(7, w, F + 1, 'azalea_leaves_flowered ["persistent_bit"=true]', [5.5, 2.5, F + 1], 3);
  for (const w of [1, 2, 3]) place(7, w, F + 2, 'azalea_leaves ["persistent_bit"=true]', [5.5, 2.5, F + 1], 3);
  place(6, 1, F + 1, 'lantern', [5.5, 2.5, F + 1], 3);
  for (const [u, w, f] of [[9, 5, 'poppy'], [11, 5, 'cornflower'], [13, 5, 'poppy'], [15, 5, 'oxeye_daisy'], [17, 4, 'cornflower']]) place(u, w, F + 1, f, [u, 6.5, F + 1], 3);
  for (let u = 6; u >= -4; u--) { const y = u >= PLOT.u0 ? F : groundAt(u, 0); if (Math.abs(y - F) <= 3) place(u, 0, y, 'grass_path', [u - 1.5, 0.8, y + 1], 2); }
  call(hooks.done);
  return s;
}

export function playHouse(end) {
  const yawF = yawForward();
  cmd('weather clear'); cmd('time set 2500'); cmd('gamerule mobgriefing false');
  const IN = (u, w, y) => P(u, w, F + y);
  const HOUSE = IN(12, 0, 5);
  const start = P(-14, -4, groundAt(-14, -4) + 1);
  const e = spawnSteve(start, yawF);
  if (e) {
    safe(() => e.setProperty('fi:skin', 3));
    for (const slot of ['head', 'chest', 'legs', 'feet']) safe(() => e.runCommand(`replaceitem entity @s slot.armor.${slot} 0 air`));
  }
  placeSteve(start);

  // ---------- cameras ----------
  const toRoute = p => { const d = { x: p.x - R.o.x, z: p.z - R.o.z }; return { u: d.x * R.f.x + d.z * R.f.z, w: d.x * R.r.x + d.z * R.r.z }; };
  const blocked = (a, b) => {
    for (let i = 1; i < 40; i++) {
      const t = i / 40, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t, r = toRoute({ x, z });
      const u = Math.floor(r.u), w = Math.floor(r.w);
      if (u >= PLOT.u0 && u <= PLOT.u1 && w >= PLOT.w0 && w <= PLOT.w1) continue;
      if (y < topAt(u, w) + 1.2) return true;
    }
    return false;
  };
  const clear = (pos, look) => { let p = pos; for (let k = 0; k < 30 && blocked(p, look); k++) p = v(p.x, p.y + 1, p.z); return p; };
  const C = (u, w, y) => P(u, w, Math.max(F + y, topAt(Math.floor(u), Math.floor(w)) + 2));
  const tripod = (pos, look) => { const p = clear(pos, look); shot(() => ({ pos: p, look })); };
  const pushRaw = (p0, p1, look, secs) => shot(t => { const k = Math.min(1, t / secs), e2 = k * k * (3 - 2 * k); return { pos: v(p0.x + (p1.x - p0.x) * e2, p0.y + (p1.y - p0.y) * e2, p0.z + (p1.z - p0.z) * e2), look }; });
  const push = (a, b, look, secs) => pushRaw(clear(a, look), clear(b, look), look, secs);
  const follow = (pos, up = 1) => { const p = clear(pos, HOUSE); shot(() => ({ pos: p, look: add(stevePos(), v(0, up, 0)) })); };
  /** Straight down onto the plot, like a map. */
  const top = (h, du = 0) => shot(() => ({ pos: IN(12 + du, 0, h), look: IN(12.05 + du, 0, 0) }));
  let cut = 0;
  const every = (secs, list) => { const my = ++cut; let i = 0; const next = () => { if (my !== cut) return; safe(list[i % list.length]); i++; after(secs, next); }; next(); };

  const hooks = {
    start: () => { cut++; pushRaw(IN(6, 0, 34), IN(9, 0, 26), IN(9.05, 0, 0), 4); },
    outline: () => every(3.5, [() => top(22), () => follow(C(1, -9, 4), 1), () => top(18)]),
    foundation: () => every(3.5, [() => tripod(C(0, -10, 6), IN(12, 0, 1)), () => follow(C(20, 9, 4), 1)]),
    floor: () => every(3.2, [() => top(16), () => tripod(C(2, 8, 5), IN(12, 0, 1))]),
    walls: () => every(3.4, [
      () => tripod(C(-1, -11, 7), IN(12, 0, 3)),
      () => top(20),
      () => tripod(C(3, 10, 6), IN(12, 0, 3)),
      () => tripod(C(24, -8, 8), IN(12, 0, 3)),
    ]),
    room: () => { cut++; top(14); after(3, () => tripod(IN(10, 2, 5.4), IN(15, -1, 2))); },
    ceiling: () => every(3.4, [() => tripod(C(0, -10, 10), IN(12, 0, 6)), () => top(22)]),
    roof: () => every(3.4, [
      () => tripod(C(-2, -12, 12), IN(12, 0, 8)),
      () => follow(C(4, 11, 13), 1),
      () => top(26),
      () => tripod(C(22, -10, 11), IN(12, 0, 8)),
    ]),
    jump: () => { cut++; tripod(C(-4, -4, 3), IN(7, 0, 5)); },
    gable: () => every(3.4, [() => tripod(C(-2, -7, 5), IN(7, 0, 8)), () => follow(C(-3, 6, 9), 1)]),
    back: () => { cut++; tripod(C(-3, 4, 3), IN(8, 0, 2.5)); after(2.6, () => tripod(IN(14.5, 1.5, 3.2), IN(11, -1, 2.5))); },
    garden: () => every(3.2, [() => tripod(C(1, -7, 2.4), IN(7, 0, 1.6)), () => follow(C(2, 7, 3), 0.8), () => top(26, -3)]),
    done: () => {
      cut++;
      face(yawF + 180, -10);
      push(C(-16, -18, 10), C(-8, -9, 5), HOUSE, 5);
      after(5, () => top(30));
      after(5, () => pushRaw(IN(12, 0, 30), IN(12, 0, 20), IN(12.05, 0, 0), 3));
      after(8, () => push(C(-7, -8, 4.5), C(-6.5, -7.5, 4.4), IN(12, 0, 4.5), 5));
      after(13, () => fade(0.4, 1, 0.5));
      after(14.1, end);
    },
  };
  const steps = plan(hooks);

  // ---------- the builder ----------
  const W = { i: 0, wait: 0, moving: 0, held: '', /** @type {any} */ to: undefined };
  const REACH = 6;
  const cellC = (u, w, y) => { const c = B(u, w, y); return v(c.x, y + 0.5, c.z); };
  const onPlot = (u, w) => u >= PLOT.u0 && u <= PLOT.u1 && w >= PLOT.w0 && w <= PLOT.w1;
  /** A stand's feet position; off the plot he stands on the ground as it is. */
  const standP = st => { const u = Math.floor(st[0] + 0.5), w = Math.floor(st[1] + 0.5); return B(st[0], st[1], onPlot(u, w) ? st[2] : groundAt(u, w) + 1); };
  const lookAt = p => { const q = stevePos(), ex = q.x, ey = q.y + 1.62, ez = q.z, dx = p.x - ex, dz = p.z - ez; face(Math.atan2(-dx, dz) * 180 / Math.PI, Math.max(-60, Math.min(80, Math.atan2(ey - p.y, Math.hypot(dx, dz)) * 180 / Math.PI))); };
  const holdIt = it => { if (it !== W.held) { W.held = it; hold(it); } };
  const sound = (id, p, vol = 0.9) => safe(() => dim().playSound(id, p, { volume: vol, pitch: 0.9 + Math.random() * 0.25 }));
  /** Head for a spot: walk if it is on his level, jump if it is not. True once there. */
  function goTo(want) {
    const p = stevePos(), dh = Math.hypot(want.x - p.x, want.z - p.z), dy = want.y - p.y;
    if (W.moving && W.to && Math.hypot(W.to.x - want.x, W.to.y - want.y, W.to.z - want.z) > 0.3) W.moving = 0;   // a new goal
    W.to = want;
    if (dh < 0.45 && (Math.abs(dy) < 0.6 || (Math.abs(dy) <= 1.1 && actorMode() === 'idle' && W.moving && S.tick - W.moving > 10))) { if (W.moving) { if (actorMode() === 'run') stop(); W.moving = 0; } return true; }
    if (!W.moving) {
      W.moving = S.tick;
      if (Math.abs(dy) <= 1.05) runPath([{ x: want.x, z: want.z }], 0.27);
      else flyTo(want, Math.max(0.4, Math.hypot(dh, dy) * 0.09), undefined, dy > 0 ? 0.7 : 0.5);
    } else if (S.tick - W.moving > 90 || (actorMode() === 'idle' && S.tick - W.moving > 25)) {
      if (globalThis.__JOBDBG) console.log('SNAP', W.i, dh.toFixed(2), dy.toFixed(2));
      stop(); placeSteve(want); W.moving = 0;
    }
    return false;
  }

  const run = system.runInterval(() => {
    if (!S.player) return;
    if (W.wait > 0) { W.wait--; return; }
    const st = steps[W.i];
    if (!st) { safe(() => system.clearRun(run)); return; }
    switch (st.k) {
      case 'call': if (globalThis.__JOBDBG) console.log('PHASE', W.i, (S.tick / 20).toFixed(1)); safe(st.fn); break;
      case 'wait': W.wait = Math.round(st.s * 20); break;
      case 'set': for (const c of st.c) cmd(c); if (st.snd) sound(st.snd, stevePos()); W.wait = 4; break;
      case 'go': {
        st.j = st.j || 0;
        if (!goTo(standP(st.path[st.j]))) return;
        if (++st.j < st.path.length) return;
        break;
      }
      case 'jump': {
        if (!st.started) { st.started = true; stop(); flyTo(standP(st.to), 0.9, undefined, 1.2); W.moving = 0; return; }
        if (actorMode() === 'fly') return;
        placeSteve(standP(st.to));
        break;
      }
      case 'pillar': {
        st.n0 = st.n0 || 0;
        if (st.n0 < st.n) {
          const p = stevePos(), y = Math.floor(p.y + 0.01);
          holdIt(st.b);
          face(yawF, 85);
          placeSteve(v(p.x, y + 1, p.z));
          cmd(`setblock ${Math.floor(p.x)} ${y} ${Math.floor(p.z)} ${st.b}`);
          anim('animation.fi_explorer.swing'); sound('dig.wood', v(p.x, y, p.z));
          st.n0++; W.wait = 5; return;
        }
        break;
      }
      case 'break': {
        const c = cellC(st.u, st.w, st.y);
        if (!goTo(standP(st.stand))) return;
        lookAt(c); holdIt('iron_pickaxe');
        st.hit = (st.hit || 0) + 1;
        anim('animation.fi_explorer.swing');
        if (st.hit < (st.hits || 1)) { sound('dig.wood', c, 0.6); safe(() => dim().spawnParticle('minecraft:basic_crit_particle', c)); W.wait = 5; return; }
        for (const x of st.c) cmd(x);
        sound('dig.wood', c); W.wait = 6;
        break;
      }
      case 'place': {
        const c = cellC(st.u, st.w, st.y), p = stevePos();
        const eye = v(p.x, p.y + 1.62, p.z), d = Math.hypot(c.x - eye.x, c.y - eye.y, c.z - eye.z);
        const want = standP(st.stand);
        // close enough already (and on the right level)? place it; else go to where it can be reached
        const level = Math.abs(want.y - p.y) < 0.6;
        if (!(d <= REACH && level && (!W.moving || actorMode() === 'run'))) { if (!goTo(want)) return; }
        lookAt(c); holdIt(st.b.split(' ')[0]);
        cmd(setNow(st.u, st.w, st.y, st.b));
        anim('animation.fi_explorer.swing'); sound(placeSound(st.b), c);
        W.wait = st.dt - 1;
        break;
      }
    }
    W.i++;
  }, 1);
  S.timers.push(run);
}
