// "Starter House": a build video the way a player builds, in the style of the starter-house timelapses.
// On a plot of the player's own world the builder walks in, marks a 10 x 7 outline in stone bricks, digs a
// cellar, lines it, raises the stone base with a cellar door and fills the cellar (chests, workshop,
// carpet); climbs new oak stairs to lay the deck, frames an oak upper storey with log posts and windows,
// climbs a scaffold to lay the attic floor, walks on it to put on a stone-brick and cobblestone roof,
// builds the front gable from a second scaffold, knocks both down, furnishes the room, hangs lanterns
// under the eaves and plants azalea hedges round the base. Villagers wander past. He only ever places
// what is within a player's reach of where he stands.
// Stand on reasonably flat ground (the plot is levelled), facing where the house should go.
import { system } from '@minecraft/server';
import { S, v, add, safe, cmd, dim, after, rng } from './core.js';
import { R, P, B, yawForward, clearQueue, setNow, fillNow, fillB } from './world.js';
import { spawnSteve, face, anim, hold, stevePos, placeSteve, runPath, flyTo, stop, actorMode } from './actor.js';
import { placeSound } from './buildjob.js';
import { shot, fade } from './camera.js';
import { walk, plant } from './mover.js';
import { scanTerrain, groundAt, topAt, setGround } from './storyhill.js';

export const LENGTH_HOUSE = 200;   // safety stop; the story ends itself sooner

const BASE = { u0: 8, u1: 17, w0: -3, w1: 3 };        // the stone base and cellar; the cellar inside is u 9..16, w -2..2
const UP = { u0: 10, u1: 17, w0: -3, w1: 3 };          // the oak upper storey; its room is u 11..16, w -2..2; the porch is u 8..9
const PLOT = { u0: 2, u1: 22, w0: -9, w1: 9 };
const IN_SCAF = [13, -1];                              // the scaffold in the upper room, up to the attic floor
const OUT_SCAF = [8, -2];                              // the one on the porch, for the front gable
const CELLAR_DOOR = 1;                                 // w of the cellar door in the front of the base
const UP_DOOR = -1;                                    // w of the door of the upper storey
let F = 0;                                             // the ground level of the plot

function stairDir(du, dw) { const x = R.f.x * du + R.r.x * dw, z = R.f.z * du + R.r.z * dw; return x > 0 ? 0 : x < 0 ? 1 : z > 0 ? 2 : 3; }
function card(du, dw) { const x = R.f.x * du + R.r.x * dw, z = R.f.z * du + R.r.z * dw; return x > 0 ? 'east' : x < 0 ? 'west' : z > 0 ? 'south' : 'north'; }
const stairs = (b, du, dw) => `${b} ["weirdo_direction"=${stairDir(du, dw)},"upside_down_bit"=false]`;
const axisW = () => (Math.abs(R.r.x) > 0.5 ? 'x' : 'z');
const axisU = () => (Math.abs(R.f.x) > 0.5 ? 'x' : 'z');
const log = (b, ax) => `${b} ["pillar_axis"="${ax}"]`;
const door = (open, upper) => `wooden_door ["minecraft:cardinal_direction"="${card(1, 0)}","upper_block_bit"=${upper},"open_bit"=${open},"door_hinge_bit"=false]`;
const leaves = (flower = false) => `${flower ? 'azalea_leaves_flowered' : 'azalea_leaves'} ["persistent_bit"=true]`;

/** Read the terrain, then level the plot (under the black screen, before the video starts). */
export function buildHouse() {
  clearQueue();
  scanTerrain();
  const hs = [];
  for (let u = BASE.u0; u <= BASE.u1; u++) for (let w = BASE.w0; w <= BASE.w1; w++) hs.push(groundAt(u, w));
  hs.sort((a, b) => a - b);
  F = hs.length ? hs[Math.floor(hs.length / 2)] : R.GY;
  R.GY = F;
  for (let u = PLOT.u0; u <= PLOT.u1; u++) for (let w = PLOT.w0; w <= PLOT.w1; w++) {
    const g = groundAt(u, w), t = Math.max(g, topAt(u, w));
    if (t > F) fillB(u, u, w, w, F + 1, Math.min(t, F + 40), 'air');
    if (g < F) fillB(u, u, w, w, Math.max(g + 1, F - 12), F - 1, 'dirt');
    fillB(u, u, w, w, F - 3, F - 1, 'dirt');
    fillB(u, u, w, w, F, F, 'grass_block');
    setGround(u, w, F);
  }
}

const ring = (u0, u1, w0, w1) => {
  const r = [];
  for (let w = w0; w <= w1; w++) r.push([u0, w]);
  for (let u = u0 + 1; u <= u1; u++) r.push([u, w1]);
  for (let w = w1 - 1; w >= w0; w--) r.push([u1, w]);
  for (let u = u1 - 1; u > u0; u--) r.push([u, w0]);
  return r;
};

/** The steps, in order. */
function plan(hooks) {
  const s = [], AW = axisW(), AU = axisU(), r = rng(11);
  const place = (u, w, y, b, stand, dt = 1) => s.push({ k: 'place', u, w, y, b, stand, dt });
  const call = fn => s.push({ k: 'call', fn });
  const go = (...path) => s.push({ k: 'go', path });
  const set = (c, snd) => s.push({ k: 'set', c, snd });
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  /** On the grass outside the base, two steps out from cell (u, w). */
  const outside = (u, w) => [u <= BASE.u0 ? u - 2 : u >= BASE.u1 ? u + 2 : u, w <= BASE.w0 ? w - 2 : w >= BASE.w1 ? w + 2 : w, F + 1];
  /** In the cellar, on its floor. */
  const cellar = (u, w) => [clamp(u, 9.5, 15.5), clamp(w, -1.5, 1.5), F - 1];
  /** In the upper room, on the deck. */
  const room = (u, w) => [clamp(u, 11.5, 15.5), clamp(w, -1.5, 1.5), F + 4];

  call(hooks.start);
  go([-3, -2, F + 1], [5, -3, F + 1]);
  // 1. the outline, walked round, stone bricks set into the grass
  call(hooks.outline);
  for (const [u, w] of ring(BASE.u0, BASE.u1, BASE.w0, BASE.w1)) place(u, w, F, 'stone_bricks', outside(u, w));
  // 2. the cellar: dug two deep with a shovel from the edge, then he drops in
  call(hooks.dig);
  // row by row from the front, standing in what he has already dug
  for (const y of [F, F - 1]) for (let u = 9; u <= 16; u++) {
    const row = []; for (let w = -2; w <= 2; w++) row.push(w);
    if (u % 2) row.reverse();
    const su = u - 1.6, inPit = su >= 8.5;
    for (const w of row) place(u, w, y, 'air', [inPit ? su : 6.5, 0, inPit ? y : F + 1]);
  }
  go([12.5, 0, F - 1]);
  // lined with stone bricks, an oak floor
  call(hooks.cellar);
  for (const y of [F - 2, F - 1]) for (const [u, w] of ring(BASE.u0, BASE.u1, BASE.w0, BASE.w1)) place(u, w, y, 'stone_bricks', cellar(u, w));
  for (let u = 9; u <= 16; u++) for (let w = -2; w <= 2; w++) place(u, w, F - 2, 'oak_planks', cellar(u + 1.5, w));
  // 3. the base walls, from inside: a door opening at the front
  for (const y of [F + 1, F + 2]) for (const [u, w] of ring(BASE.u0, BASE.u1, BASE.w0, BASE.w1)) {
    if (u === BASE.u0 && w === CELLAR_DOOR) continue;
    place(u, w, y, y === F + 2 && (u === BASE.u0 || u === BASE.u1) && (w === BASE.w0 || w === BASE.w1) ? 'chiseled_stone_bricks' : r() < 0.18 ? 'cracked_stone_bricks' : r() < 0.15 ? 'mossy_stone_bricks' : 'stone_bricks', cellar(u, w));
  }
  // steps up to the door
  place(9, CELLAR_DOOR, F - 1, 'stone_bricks', [11.5, CELLAR_DOOR, F - 1], 3);
  place(10, CELLAR_DOOR, F - 1, stairs('stone_brick_stairs', -1, 0), [12, CELLAR_DOOR, F - 1], 3);
  place(9, CELLAR_DOOR, F, stairs('stone_brick_stairs', -1, 0), [12, CELLAR_DOOR, F - 1], 3);
  // 4. the cellar's stores: chests along the back, a workshop corner, a rug, a lantern on a barrel
  call(hooks.stores);
  for (const w of [-2, -1, 0, 1]) place(16, w, F - 1, `chest ["minecraft:cardinal_direction"="${card(-1, 0)}"]`, [14, 0, F - 1], 3);
  place(16, 2, F - 1, 'barrel ["facing_direction"=1,"open_bit"=false]', [14, 1, F - 1], 3);
  place(16, 2, F, 'lantern', [14, 1, F - 1], 3);
  place(14, 2, F - 1, 'crafting_table', [13, 0.5, F - 1], 3);
  place(13, 2, F - 1, `furnace ["minecraft:cardinal_direction"="${card(0, -1)}"]`, [12, 0.5, F - 1], 3);
  place(12, 2, F - 1, `smoker ["minecraft:cardinal_direction"="${card(0, -1)}"]`, [11, 0.5, F - 1], 3);
  for (let u = 11; u <= 14; u++) for (const w of [-2, -1, 0]) place(u, w, F - 1, 'red_carpet', [12.5, 0.5, F - 1], 1);
  // up the steps and out
  go([11.5, CELLAR_DOOR, F - 1], [10, CELLAR_DOOR, F], [9, CELLAR_DOOR, F + 1], [6, CELLAR_DOOR, F + 1], [5, -1.5, F + 1]);
  // 5. oak stairs up the front, and the deck over the cellar, laid row by row from the front
  call(hooks.deck);
  for (const w of [-3, -2, -1]) {
    place(6, w, F + 1, 'stone_bricks', [4, -2, F + 1]); place(7, w, F + 1, 'stone_bricks', [4, -2, F + 1]); place(7, w, F + 2, 'stone_bricks', [4, -2, F + 1]);
  }
  for (const [u, y] of [[5, F + 1], [6, F + 2], [7, F + 3]]) for (const w of [-3, -2, -1]) place(u, w, y, stairs('oak_stairs', 1, 0), [3.5, -2, F + 1], 2);
  for (let u = BASE.u0; u <= BASE.u1; u++) for (let w = BASE.w0; w <= BASE.w1; w++) {
    const edge = u === BASE.u0 || u === BASE.u1 || w === BASE.w0 || w === BASE.w1;
    const landing = u === BASE.u0 && w <= -1;
    place(u, w, F + 3, edge && !landing ? 'stone_bricks' : 'oak_planks', [u === BASE.u0 ? 7 : u - 1.2, u === BASE.u0 ? -2 : clamp(w, -2.5, 2.5), F + 4]);
  }
  // 6. the oak storey: log posts, plank walls with windows, a door, a log beam round the top
  call(hooks.upper);
  go([9, -2, F + 4], [12.5, 0, F + 4]);
  const post = (u, w) => (u === UP.u0 || u === UP.u1) && (w === UP.w0 || w === UP.w1) || (u === UP.u0 && w === 0) || ((w === UP.w0 || w === UP.w1) && u === 13);
  const upWall = (u, w, y) => {
    if (post(u, w)) return log('oak_log', 'y');
    if (u === UP.u0 && w === UP_DOOR) return y <= F + 5 ? null : 'oak_planks';
    const win = (u === UP.u0 && (w === 1 || w === 2)) || (u === UP.u1 && Math.abs(w) <= 1) || ((w === UP.w0 || w === UP.w1) && (u === 11 || u === 12 || u === 15 || u === 16));
    if (win && (y === F + 5 || y === F + 6)) return 'glass_pane';
    return y === F + 4 ? 'stripped_oak_log ["pillar_axis"="y"]' : 'oak_planks';
  };
  for (const [u, w] of ring(UP.u0, UP.u1, UP.w0, UP.w1)) if (post(u, w)) for (let y = F + 4; y <= F + 7; y++) place(u, w, y, log('oak_log', 'y'), room(u, w));
  for (let y = F + 4; y <= F + 7; y++) for (const [u, w] of ring(UP.u0, UP.u1, UP.w0, UP.w1)) { if (post(u, w)) continue; const b = upWall(u, w, y); if (b) place(u, w, y, b, room(u, w)); }
  for (const [u, w] of ring(UP.u0, UP.u1, UP.w0, UP.w1)) place(u, w, F + 8, (u === UP.u0 || u === UP.u1) && (w === UP.w0 || w === UP.w1) ? log('oak_log', 'y') : log('stripped_oak_log', u === UP.u0 || u === UP.u1 ? AW : AU), room(u, w));
  place(UP.u0, UP_DOOR, F + 4, door(false, false), [12, UP_DOOR, F + 4], 3);
  set([setNow(UP.u0, UP_DOOR, F + 5, door(false, true))]);
  // 7. up the scaffold: the attic floor round him
  call(hooks.attic);
  go([IN_SCAF[0], IN_SCAF[1], F + 4]);
  s.push({ k: 'pillar', n: 4, b: 'scaffolding' });
  const att = [];
  for (let u = 11; u <= 16; u++) for (let w = -2; w <= 2; w++) if (!(u === IN_SCAF[0] && w === IN_SCAF[1])) att.push([u, w]);
  att.sort((a, b) => Math.hypot(a[0] - IN_SCAF[0], a[1] - IN_SCAF[1]) - Math.hypot(b[0] - IN_SCAF[0], b[1] - IN_SCAF[1]));
  for (const [u, w] of att) place(u, w, F + 8, 'spruce_planks', [IN_SCAF[0], IN_SCAF[1], F + 8]);
  // 8. the roof, walked on the attic floor: stone brick eaves, cobblestone higher up, a cobblestone ridge
  call(hooks.roof);
  for (let k = 0; k <= 4; k++) {
    const y = F + 8 + k, row = [];
    for (let u = UP.u0 - 1; u <= UP.u1 + 1; u++) row.push(u);
    if (k % 2) row.reverse();
    const at = u => [clamp(u, 11, 16), 0, F + 9];
    const mat = k < 2 ? 'stone_brick_stairs' : 'stone_stairs';
    if (k === 4) { for (const u of row) place(u, 0, y, 'cobblestone', at(u)); continue; }
    for (const u of row) place(u, -4 + k, y, stairs(mat, 0, 1), at(u));
    for (const u of row.slice().reverse()) place(u, 4 - k, y, stairs(mat, 0, -1), at(u));
  }
  // the back gable from inside
  const gable = u => { const c = []; for (let y = F + 9; y <= F + 11; y++) { const h = 2 - (y - F - 9); for (let w = -h; w <= h; w++) c.push([u, w, y]); } return c; };
  for (const [u, w, y] of gable(UP.u1)) place(u, w, y, Math.abs(w) === 2 - (y - F - 9) ? log('oak_log', 'y') : 'oak_planks', [15.5, 0, F + 9], 2);
  // 9. out over the front onto the porch; a scaffold there for the front gable
  call(hooks.jump);
  s.push({ k: 'jump', to: [8.5, 1.5, F + 4] });
  go([OUT_SCAF[0], OUT_SCAF[1], F + 4]);
  s.push({ k: 'pillar', n: 5, b: 'scaffolding' });
  call(hooks.gable);
  for (const [u, w, y] of gable(UP.u0)) place(u, w, y, Math.abs(w) === 2 - (y - F - 9) ? log('oak_log', 'y') : y === F + 10 && w === 0 ? 'glass_pane' : 'oak_planks', [OUT_SCAF[0], OUT_SCAF[1], F + 9], 3);
  s.push({ k: 'jump', to: [8.5, 1.5, F + 4] });
  s.push({ k: 'break', u: OUT_SCAF[0], w: OUT_SCAF[1], y: F + 4, hits: 2, stand: [8.5, 0.5, F + 4], c: fillNow(OUT_SCAF[0], OUT_SCAF[0], OUT_SCAF[1], OUT_SCAF[1], F + 4, F + 8, 'air') });
  // lanterns under the front eaves
  place(9, -4, F + 7, 'lantern ["hanging"=true]', [8.5, -2.5, F + 4], 4);
  place(9, 4, F + 7, 'lantern ["hanging"=true]', [8.5, 2.5, F + 4], 4);
  // 10. in through the door: the inside scaffold down, the hole in the attic floor closed, the room furnished
  call(hooks.room);
  set([setNow(UP.u0, UP_DOOR, F + 4, door(true, false)), setNow(UP.u0, UP_DOOR, F + 5, door(true, true))], 'random.door_open');
  go([9, UP_DOOR, F + 4], [11.5, UP_DOOR, F + 4], [12, 0.5, F + 4]);
  set([setNow(UP.u0, UP_DOOR, F + 4, door(false, false)), setNow(UP.u0, UP_DOOR, F + 5, door(false, true))], 'random.door_close');
  s.push({ k: 'break', u: IN_SCAF[0], w: IN_SCAF[1], y: F + 4, hits: 2, stand: [12, 0.5, F + 4], c: fillNow(IN_SCAF[0], IN_SCAF[0], IN_SCAF[1], IN_SCAF[1], F + 4, F + 7, 'air') });
  place(IN_SCAF[0], IN_SCAF[1], F + 8, 'spruce_planks', [12, 0.5, F + 4], 3);
  for (const [u, w] of [[13, 1], [15, -1]]) place(u, w, F + 7, 'lantern ["hanging"=true]', [13.5, 0, F + 4], 3);
  for (const u of [14, 15, 16]) for (const y of [F + 4, F + 5]) place(u, -2, y, 'bookshelf', [14.5, 0, F + 4], 2);
  place(16, 2, F + 4, `chest ["minecraft:cardinal_direction"="${card(-1, 0)}"]`, [14.5, 0.5, F + 4], 3);
  place(16, 1, F + 4, 'barrel ["facing_direction"=1,"open_bit"=false]', [14.5, 0.5, F + 4], 3);
  place(11, 2, F + 4, 'azalea', [13, 0.5, F + 4], 3);
  for (let u = 12; u <= 15; u++) for (const w of [0, 1]) place(u, w, F + 4, 'white_carpet', [13, -0.5, F + 4], 1);
  // 11. outside again: the cellar door, its lanterns and awning, hedges round the base, back lanterns, flowers, paths
  call(hooks.garden);
  set([setNow(UP.u0, UP_DOOR, F + 4, door(true, false)), setNow(UP.u0, UP_DOOR, F + 5, door(true, true))], 'random.door_open');
  go([11.5, UP_DOOR, F + 4], [9, UP_DOOR, F + 4], [8.5, -2, F + 4], [7, -2, F + 4], [5, -2, F + 2], [3.5, -2, F + 1], [5, 1, F + 1]);
  set([setNow(UP.u0, UP_DOOR, F + 4, door(false, false)), setNow(UP.u0, UP_DOOR, F + 5, door(false, true))]);
  place(BASE.u0, CELLAR_DOOR, F + 1, door(false, false), [5.5, CELLAR_DOOR, F + 1], 3);
  set([setNow(BASE.u0, CELLAR_DOOR, F + 2, door(false, true))]);
  for (const w of [CELLAR_DOOR - 1, CELLAR_DOOR + 1]) { place(7, w, F + 1, 'oak_fence', [5.5, CELLAR_DOOR, F + 1], 2); place(7, w, F + 2, 'lantern', [5.5, CELLAR_DOOR, F + 1], 2); }
  for (let w = CELLAR_DOOR - 1; w <= CELLAR_DOOR + 1; w++) place(7, w, F + 3, 'oak_slab ["minecraft:vertical_half"="bottom"]', [5.5, CELLAR_DOOR, F + 1], 2);
  // the hedge, walked round: front right, right side, back, left side
  const hedge = [];
  for (let w = 3; w <= 4; w++) hedge.push([7, w]);
  for (let u = 8; u <= 18; u++) hedge.push([u, 4]);
  for (let w = 3; w >= -4; w--) hedge.push([18, w]);
  for (let u = 17; u >= 8; u--) hedge.push([u, -4]);
  hedge.push([7, -4]);
  const hstand = (u, w) => [u === 7 ? 5.5 : u === 18 ? 19.8 : u, w === 4 ? 5.8 : w === -4 ? -5.8 : w, F + 1];
  for (const [u, w] of hedge) {
    place(u, w, F + 1, leaves(r() < 0.35), hstand(u, w), 1);
    if (r() < 0.4) place(u, w, F + 2, leaves(true), hstand(u, w), 1);
    if (u === 18 && Math.abs(w) === 4) place(u, w, F + 7, 'lantern ["hanging"=true]', hstand(u, w), 3);
    // flowers just outside the hedge as he passes
    const fl = ['poppy', 'cornflower', 'oxeye_daisy', 'dandelion', 'allium'];
    if (r() < 0.3 && u !== 7) place(u === 18 ? 19 : u, w === 4 ? 5 : w === -4 ? -5 : w, F + 1, fl[Math.floor(r() * fl.length)], hstand(u, w), 1);
  }
  // grass and gravel paths to the cellar door and the stairs
  for (let u = 6; u >= -3; u--) { const y = u >= PLOT.u0 ? F : groundAt(u, CELLAR_DOOR); if (Math.abs(y - F) <= 3) place(u, CELLAR_DOOR, y, 'grass_path', [u - 1.5, CELLAR_DOOR + 0.8, y + 1]); }
  for (let u = 4; u >= -1; u--) for (const w of [-3, -2, -1]) { const y = u >= PLOT.u0 ? F : groundAt(u, w); if (Math.abs(y - F) <= 3 && r() < 0.45) place(u, w, y, 'gravel', [u - 1.5, -2, y + 1]); }
  go([1, -6, F + 1]);
  call(hooks.done);
  return s;
}

export function playHouse(end) {
  const yawF = yawForward();
  cmd('weather clear'); cmd('time set 2500'); cmd('gamerule mobgriefing false');
  const IN = (u, w, y) => P(u, w, F + y);
  const HOUSE = IN(12.5, 0, 5);
  const start = P(-14, -4, groundAt(-14, -4) + 1);
  const e = spawnSteve(start, yawF);
  if (e) {
    safe(() => e.setProperty('fi:skin', 3));
    for (const slot of ['head', 'chest', 'legs', 'feet']) safe(() => e.runCommand(`replaceitem entity @s slot.armor.${slot} 0 air`));
  }
  placeSteve(start);

  // villagers stroll past, a wolf sits by the path
  const npc = (id, u, w) => { const x = safe(() => dim().spawnEntity(id, P(u, w, groundAt(u, w) + 1))); if (x) safe(() => x.addTag('fi_ep1')); return x; };
  const strolls = [[[3, 7], [20, 7]], [[21, -7], [2, -7]]];
  strolls.forEach(([a, b], i) => {
    const x = npc('minecraft:villager_v2', a[0], a[1]);
    if (!x) return;
    plant(x, P(a[0], a[1], F + 1), yawF);
    let there = false;
    const stroll = () => { const [p, q] = there ? [b, a] : [a, b]; there = !there; walk(x, [P(p[0], p[1], F + 1), P(q[0], q[1], F + 1)], 0.05); after(19 + i * 3, stroll); };
    after(2 + i * 5, stroll);
  });
  const dog = npc('minecraft:wolf', 4, 3);
  if (dog) plant(dog, P(4, 3, F + 1), yawF + 150);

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
  // Vertical (9:16) framing: the phone records wide, the edit keeps only the centre strip
  // (about ±17° across). Back the camera off until the house fits that strip, and let the
  // aim lean toward Steve so whatever he is placing stays inside it.
  const STRIP = 0.29;
  const fit = (pos, look, half = 6.2) => {
    const dx = pos.x - look.x, dz = pos.z - look.z, hd = Math.hypot(dx, dz), need = half / STRIP;
    if (hd >= need || hd < 0.5) return pos;
    const k = Math.min(1.7, need / hd);
    return v(look.x + dx * k, look.y + (pos.y - look.y) * k, look.z + dz * k);
  };
  const lean = (look, w = 0.35) => { const s = add(stevePos(), v(0, 1, 0)); return v(look.x + (s.x - look.x) * w, look.y + (s.y - look.y) * w, look.z + (s.z - look.z) * w); };
  const tripod = (pos, look, half) => { const p = clear(fit(pos, look, half), look); shot(() => ({ pos: p, look: lean(look) })); };
  const pushRaw = (p0, p1, look, secs) => shot(t => { const k = Math.min(1, t / secs), e2 = k * k * (3 - 2 * k); return { pos: v(p0.x + (p1.x - p0.x) * e2, p0.y + (p1.y - p0.y) * e2, p0.z + (p1.z - p0.z) * e2), look }; });
  const push = (a, b, look, secs) => pushRaw(clear(fit(a, look), look), clear(fit(b, look), look), look, secs);
  const follow = (pos, up = 1) => { const p = clear(pos, HOUSE); shot(() => ({ pos: p, look: add(stevePos(), v(0, up, 0)) })); };
  /** Straight down onto the plot, like a map. */
  const top = (h, du = 0) => shot(() => ({ pos: IN(12.5 + du, 0, h), look: IN(12.55 + du, 0, 0) }));
  let cut = 0;
  const every = (secs, list) => { const my = ++cut; let i = 0; const next = () => { if (my !== cut) return; safe(list[i % list.length]); i++; after(secs, next); }; next(); };

  const hooks = {
    start: () => { cut++; pushRaw(IN(6, 0, 34), IN(10, 0, 24), IN(10.05, 0, 0), 4); },
    outline: () => every(3.5, [() => top(14), () => follow(C(1, -9, 4), 1), () => top(13.5)]),
    dig: () => every(3.2, [() => tripod(C(2, -9, 6), IN(12.5, 0, 0), 4.2), () => top(13.5), () => follow(C(21, 8, 5), 0.8)]),
    cellar: () => every(3.4, [() => top(13.5), () => tripod(C(4, 8, 7), IN(12.5, 0, -1), 4.2), () => tripod(C(22, -7, 8), IN(12.5, 0, -1), 4.2)]),
    stores: () => every(3, [() => tripod(IN(10, -1.5, 2.5), IN(16, 1, -0.5), 0), () => top(14.5)]),
    deck: () => every(3.4, [() => tripod(C(-1, -9, 5), IN(9, -1, 3), 5), () => top(18), () => tripod(C(2, 9, 6), IN(12, 0, 3), 5)]),
    upper: () => every(3.4, [
      () => tripod(C(-2, -10, 8), IN(13, 0, 5)),
      () => top(20),
      () => tripod(C(2, 10, 7), IN(13, 0, 5)),
      () => tripod(C(25, -8, 9), IN(13, 0, 5)),
    ]),
    attic: () => every(3.4, [() => tripod(C(0, -10, 12), IN(13, 0, 8)), () => top(22)]),
    roof: () => every(3.4, [
      () => tripod(C(-3, -12, 13), IN(13, 0, 9)),
      () => follow(C(4, 11, 14), 1),
      () => top(28),
      () => tripod(C(24, -10, 12), IN(13, 0, 9)),
    ]),
    jump: () => { cut++; tripod(C(-3, 6, 6), IN(9, 0, 7)); },
    gable: () => every(3.4, [() => tripod(C(-2, -7, 7), IN(9, 0, 9)), () => follow(C(-3, 6, 10), 1)]),
    room: () => { cut++; tripod(C(-2, -5, 5), IN(10, -1, 5), 0); after(3, () => tripod(IN(11.5, 2, 6.4), IN(15.5, -1, 4.5), 0)); },
    garden: () => every(3.2, [() => tripod(C(1, 6, 2.6), IN(7, 1, 2), 0), () => tripod(C(-2, -9, 5), IN(10, 0, 2)), () => top(30), () => tripod(C(23, 9, 4), IN(15, 0, 2))]),
    done: () => {
      cut++;
      face(yawF + 180, -10);
      push(C(-16, -18, 11), C(-7, -9, 5), HOUSE, 5);
      after(5, () => pushRaw(IN(12.5, 0, 32), IN(12.5, 0, 22), IN(12.55, 0, 0), 3));
      after(8, () => push(C(-6, -8, 4), C(-5.5, -7.5, 3.9), IN(12.5, 0, 5), 5));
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
    if (globalThis.__JOBDBG && S.tick % 20 === 0) { const q = steps[W.i]; console.log('AT', (S.tick / 20).toFixed(0), W.i, q && q.k, q && q.b, actorMode(), JSON.stringify(stevePos())); }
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
        lookAt(c);
        if (st.b === 'air') {   // digging
          holdIt('iron_shovel');
          cmd(setNow(st.u, st.w, st.y, 'air'));
          anim('animation.fi_explorer.swing'); sound('dig.gravel', c);
          safe(() => dim().spawnParticle('minecraft:basic_crit_particle', c));
        } else {
          holdIt(st.b.split(' ')[0]);
          cmd(setNow(st.u, st.w, st.y, st.b));
          anim('animation.fi_explorer.swing'); sound(placeSound(st.b), c);
        }
        W.wait = st.dt - 1;
        break;
      }
    }
    W.i++;
  }, 1);
  S.timers.push(run);
}
