// A builder at work, the way a player builds: he walks (or jumps, or pillars up) to a spot within reach,
// turns to the block, swings, and the block appears where he looks, with its sound. One block at a time.
// The hacker's "nuker" mode: he flies a route and every block within his (hacked) reach appears around him.
//
// A job is a list of steps, run one after another, tick by tick:
//   { t: 'place', u, w, y, b, item?, dt?, stand? }   put block b at cell (u, w, y); stand = [u, w, y] where he stands for it
//   { t: 'break', u, w, y, hits?, stand? }           punch a block out (drops like a player's)
//   { t: 'go', stand, hop?, speed? }                 walk (or hop if the level changes) to a spot
//   { t: 'pillar', n, b, item }                      jump and place a block under himself, n times
//   { t: 'look', u, w, y }                           turn to a point
//   { t: 'wait', s }                                 seconds
//   { t: 'call', fn }                                story hooks (camera cuts, titles)
import { S, v, add, safe, cmd, dim } from './core.js';
import { B } from './world.js';
import { runPath, stop, face, anim, hold, placeSteve, stevePos, flyTo, hover, actorMode } from './actor.js';

const J = {
  /** @type {any[]} */ steps: [], i: 0, wait: 0, moving: 0, held: '',
  /** @type {{x:number,y:number,z:number}|undefined} */ target: undefined,
  /** @type {(() => void)|undefined} */ done: undefined,
  /** @type {any} */ nuke: undefined,
  placed: 0,
};

/** Where the builder is looking (the block he works on), for the cameras. */
export function jobTarget() { return J.target; }
export function jobPlaced() { return J.placed; }
export function eye() { const p = stevePos(); return v(p.x, p.y + 1.62, p.z); }

export function startJob(steps, done) { J.steps = steps; J.i = 0; J.wait = 0; J.moving = 0; J.done = done; J.nuke = undefined; }
export function stopJob() { J.steps = []; J.done = undefined; J.nuke = undefined; J.target = undefined; J.held = ''; }
/** A new builder has the controls: forget what was in the old one's hand. */
export function newBuilder() { J.held = ''; J.target = undefined; }

const cellXYZ = (u, w, y) => { const c = B(u, w, y); return `${Math.floor(c.x)} ${y} ${Math.floor(c.z)}`; };
const cellCentre = (u, w, y) => { const c = B(u, w, y); return v(c.x, y + 0.5, c.z); };
/** Turn head and body to a point. */
function lookAt(p) {
  const e = eye(), dx = p.x - e.x, dz = p.z - e.z, dh = Math.hypot(dx, dz);
  face(Math.atan2(-dx, dz) * 180 / Math.PI, Math.max(-60, Math.min(75, Math.atan2(e.y - p.y, dh) * 180 / Math.PI)));
}
/** The sound a block makes when it is placed. */
export function placeSound(b) {
  return /glass|pane/.test(b) ? 'dig.stone'
    : /plank|log|wood|fence|stairs|slab|scaffold|chest|crafting|bookshelf|door|trapdoor/.test(b) && !/stone|deepslate|brick|quartz|blackstone|prismarine/.test(b) ? 'dig.wood'
    : /dirt|grass|path|gravel|sand/.test(b) ? 'dig.gravel'
    : /leaves|flower|poppy|dandelion|tulip|bluet|daisy|allium|lily|cornflower/.test(b) ? 'dig.grass'
    : 'dig.stone';
}
const sound = (id, p, vol = 1) => safe(() => dim().playSound(id, p, { volume: vol }));

/** Called every tick from the main loop. */
export function tickJob() {
  if (J.nuke) { tickNuke(); return; }
  if (!J.steps.length || !S.steve) return;
  if (J.wait > 0) { J.wait--; return; }
  const s = J.steps[J.i];
  if (!s) { const d = J.done; J.steps = []; J.done = undefined; if (d) safe(d); return; }

  // first get to where he can reach it
  if (s.stand) {
    const want = B(s.stand[0], s.stand[1], s.stand[2]), p = stevePos();
    const dh = Math.hypot(want.x - p.x, want.z - p.z), dy = want.y - p.y;
    if (dh > 0.55 || Math.abs(dy) > 0.6) {
      if (!J.moving) {
        J.moving = S.tick;
        if ((Math.abs(dy) <= 1.05 || s.walk) && !s.hop) runPath([{ x: want.x, z: want.z }], s.speed || 0.22);
        else flyTo(want, Math.max(0.35, Math.hypot(dh, dy) * 0.11), undefined, dy > 0 ? 0.6 : 0.4);
      } else if (S.tick - J.moving > 100) { if (globalThis.__JOBDBG) console.log('STUCK', J.i, JSON.stringify(s.stand), JSON.stringify(p)); stop(); placeSteve(want); J.moving = 0; }
      else if (actorMode() === 'idle' && S.tick - J.moving > (s.walk ? 30 : 1)) { if (globalThis.__JOBDBG) console.log('SNAP', J.i, S.tick - J.moving, JSON.stringify(s.stand), dh.toFixed(2), dy.toFixed(2)); placeSteve(want); J.moving = 0; }
      return;
    }
    if (J.moving) { if (globalThis.__JOBDBG) console.log('MOVE', J.i, S.tick - J.moving, JSON.stringify(s.stand)); if (actorMode() === 'run') stop(); J.moving = 0; }
  }

  switch (s.t) {
    case 'place': {
      const c = cellCentre(s.u, s.w, s.y);
      J.target = c; lookAt(c);
      const item = s.item || s.b.split(' ')[0];
      if (item !== J.held) { hold(item); J.held = item; }
      cmd(`setblock ${cellXYZ(s.u, s.w, s.y)} ${s.b}`);
      anim('animation.fi_explorer.swing');
      sound(placeSound(s.b), c, 0.9);
      J.placed++;
      J.wait = (s.dt === undefined ? 2 : s.dt) - 1;           // dt ticks from this block to the next
      break;
    }
    case 'break': {
      const c = cellCentre(s.u, s.w, s.y);
      J.target = c; lookAt(c);
      const hits = s.hits || 1;
      if (s.item && s.item !== J.held) { hold(s.item); J.held = s.item; }
      if ((s.k = (s.k || 0) + 1) < hits) {           // a few punches first
        anim('animation.fi_explorer.swing'); sound(s.snd || 'dig.gravel', c, 0.5);
        safe(() => dim().spawnParticle('minecraft:basic_crit_particle', c));
        J.wait = 4; return;
      }
      cmd(`setblock ${cellXYZ(s.u, s.w, s.y)} air destroy`);
      anim('animation.fi_explorer.swing');
      J.wait = 4;
      break;
    }
    case 'go': break;                                 // the stand did it
    case 'pillar': {
      if ((s.k = (s.k || 0)) < s.n) {
        const p = stevePos(), y = Math.floor(p.y + 0.01);
        if (s.item && s.item !== J.held) { hold(s.item); J.held = s.item; }
        face(J.target ? Math.atan2(-(J.target.x - p.x), J.target.z - p.z) * 180 / Math.PI : 0, 80);
        placeSteve(v(p.x, y + 1, p.z));
        cmd(`setblock ${Math.floor(p.x)} ${y} ${Math.floor(p.z)} ${s.b}`);
        anim('animation.fi_explorer.swing'); sound(placeSound(s.b), v(p.x, y, p.z), 0.9);
        J.placed++;
        s.k++; J.wait = 6; return;
      }
      break;
    }
    case 'look': { const c = cellCentre(s.u, s.w, s.y); J.target = c; lookAt(c); break; }
    case 'wait': J.wait = Math.round(s.s * 20); break;
    case 'call': safe(s.fn); break;
  }
  J.i++;
}

// ---------- the hacker: flies a route, everything within reach appears around him ----------
/**
 * cells: [{u, w, y, b}] in build order (bottom up); route: world points he flies through;
 * speed: blocks per tick; reach: blocks; cap: blocks per tick.
 */
export function startNuke(cells, route, speed, reach, cap, done) {
  J.steps = []; J.done = done;
  J.nuke = { cells: cells.map(c => ({ ...c, p: cellCentre(c.u, c.w, c.y), on: false })), left: cells.length, route: route.slice(), speed, reach, cap, n: 0 };
  hover(stevePos());
}
function tickNuke() {
  const N = J.nuke, p = stevePos();
  // fly on
  let pos = p;
  const t = N.route[0];
  if (t) {
    const d = v(t.x - p.x, t.y - p.y, t.z - p.z), l = Math.hypot(d.x, d.y, d.z);
    if (l <= N.speed) { pos = v(t.x, t.y, t.z); N.route.shift(); }
    else pos = v(p.x + d.x / l * N.speed, p.y + d.y / l * N.speed, p.z + d.z / l * N.speed);
    if (l > 0.01) face(Math.atan2(-d.x, d.z) * 180 / Math.PI, 25);
  }
  hover(pos);
  // place what is in reach: lowest first
  const e = add(pos, v(0, 1.6, 0)), r2 = N.reach * N.reach;
  let k = 0, last;
  for (const c of N.cells) {
    if (c.on) continue;
    if (!N.route.length || ((c.p.x - e.x) ** 2 + (c.p.y - e.y) ** 2 + (c.p.z - e.z) ** 2 <= r2 && c.p.y <= e.y + 5)) {
      cmd(`setblock ${cellXYZ(c.u, c.w, c.y)} ${c.b}`);
      c.on = true; N.left--; J.placed++; last = c.p;
      if (++k >= N.cap) break;
    }
  }
  if (last) {
    J.target = last;
    N.n++;
    if (N.n % 3 === 0) { anim('animation.fi_explorer.swing'); sound(placeSound(N.cells[0].b), last, 0.7); }
    if (N.n % 2 === 0) safe(() => dim().spawnParticle('minecraft:basic_crit_particle', last));
  }
  if (!N.route.length && N.left <= 0) { J.nuke = undefined; const d = J.done; J.done = undefined; if (d) safe(d); }
}
