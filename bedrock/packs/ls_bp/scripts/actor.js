// Steve: a scripted actor (vanilla Steve model/texture) moved by the script itself, tick by tick.
// He has no game physics: explosions, arrows and mobs can't throw him around or into the sky.
// The script gives him his own gravity, ground following, step-ups, jumps, knockback and ladder climbing,
// and plays his run / stand / air animations explicitly.
import { EntityDamageCause } from '@minecraft/server';
import { S, v, add, safe, dim, after, TAG, sec } from './core.js';
import { R, T, trailY } from './world.js';

const A = {
  mode: 'idle',
  /** @type {{x:number,z:number}[]} */ path: [],
  speed: 0.25,
  onArrive: undefined,
  pos: v(0, 0, 0),
  vy: 0,                       // vertical speed (up is +)
  knock: v(0, 0, 0),           // horizontal knockback, decays
  onGround: true,
  lockUntil: 0,                // no running control while staggering / jumping
  climbTo: 0,
  climbDone: undefined,
  /** @type {{x:number,z:number}|undefined} */ climbXZ: undefined,
  lookPitch: 0,
  lastYaw: 0,
  climbAnimAt: 0,
  pose: '',
  stuckRef: undefined,
  stuckAt: 0,
};

export function spawnSteve(pos, yaw) {
  const e = safe(() => dim().spawnEntity('gv:steve', pos));
  if (!e) return undefined;
  safe(() => e.addTag(TAG));
  safe(() => e.addEffect('resistance', sec(900), { amplifier: 4, showParticles: false }));
  safe(() => e.addEffect('fire_resistance', sec(900), { amplifier: 0, showParticles: false }));
  S.steve = e; A.mode = 'idle'; A.path = []; A.lastYaw = yaw; A.pos = v(pos.x, pos.y, pos.z);
  A.vy = 0; A.knock = v(0, 0, 0); A.onGround = true; A.pose = '';
  safe(() => e.teleport(A.pos, { rotation: { x: 0, y: yaw } }));
  // the survivor's kit: a diamond sword and iron armour
  for (const [slot, item] of [['slot.weapon.mainhand', 'diamond_sword'], ['slot.armor.chest', 'iron_chestplate'], ['slot.armor.feet', 'iron_boots']])
    safe(() => e.runCommand(`replaceitem entity @s ${slot} 0 ${item}`));
  return e;
}

const yawOf = (dx, dz) => Math.atan2(-dx, dz) * 180 / Math.PI;
const PASS = /air|short_grass|tall_grass|fern|flower|tulip|poppy|dandelion|orchid|allium|bluet|daisy|rose|peony|lilac|lily|vine|torch|snow_layer|sapling|bush|carpet|web|ladder|lantern|rail|button|lever|pressure_plate|sign|banner|water|lava|fire|mushroom|sugar_cane|dead|seagrass|kelp|cobweb|leaf_litter|firefly/;
function blockAt(x, y, z) { return safe(() => dim().getBlock(v(Math.floor(x), Math.floor(y), Math.floor(z)))); }
function solidAt(x, y, z) { const b = blockAt(x, y, z); return !!b && !b.isAir && !b.isLiquid && !PASS.test(b.typeId); }
function topOf(b) { return /grass_path|dirt_path|farmland/.test(b.typeId) ? 0.9375 : /_slab/.test(b.typeId) && !/double/.test(b.typeId) ? 0.5 : 1; }
/** Height of the floor under (x, z), searching down from his feet. */
function floorAt(x, z, y) {
  for (let yy = Math.floor(y + 0.5); yy >= Math.floor(y) - 40; yy--) {
    const b = blockAt(x, yy, z);
    if (!b) return undefined;
    if (!b.isAir && !b.isLiquid && !PASS.test(b.typeId)) return yy + topOf(b);
    if (b.isLiquid && yy < y) return yy + 0.6; // wade on water rather than sink
  }
  return undefined;
}
const blocked = (x, y, z) => solidAt(x, y + 0.3, z) || solidAt(x, y + 1.3, z) || solidAt(x, y + 1.75, z);

/** Run through world points (x, z) at `speed` blocks per tick (0.25 ≈ sprint). */
export function runPath(points, speed = 0.25, onArrive) {
  A.mode = 'run'; A.path = points.slice(); A.speed = speed; A.onArrive = onArrive; A.stuckRef = undefined;
}
export function stop() { A.mode = 'idle'; A.path = []; }
export function setSpeed(s) { A.speed = s; }
export function setFree() {}
export function face(yaw, pitch = 0) { A.lastYaw = yaw; A.lookPitch = pitch; }
export function faceToward(p, pitch = 0) {
  const l = A.pos; face(yawOf(p.x - l.x, p.z - l.z), pitch);
}
/** Knockback / dodge: a push (x, z horizontal, y up) and a short loss of control. */
export function stagger(seconds, push) {
  A.lockUntil = S.tick + sec(seconds);
  if (push) { A.knock = v(push.x, 0, push.z); if (push.y > 0) { A.vy = push.y; A.onGround = false; } }
}
export function jump(up = 0.55, forward = 0.35) { stagger(0.5, v(R.f.x * forward, up, R.f.z * forward)); }
export function sidestep(amount = 0.5) {
  stagger(0.3, v(R.r.x * amount, 0.18, R.r.z * amount));
  anim('animation.gv_steve.brace');
}
/** One-shot gesture on top of whatever he is doing (swing, brace, climb). */
export function anim(name) { safe(() => S.steve.playAnimation(name, { controller: 'gv_action' })); }
function pose(name) {
  if (A.pose === name) return;
  A.pose = name;
  safe(() => S.steve.playAnimation(`animation.gv_steve.${name}`, { controller: 'gv_pose', stopExpression: '0' }));
}
/** Climb straight up (ladder) to height toY, held on the column at xz. */
export function climb(toY, done, xz) { A.mode = 'climb'; A.climbTo = toY; A.climbDone = done; A.climbXZ = xz; }

/** Punch an enemy: swing, damage, knockback. */
export function punch(enemy) {
  if (!enemy || !enemy.isValid || !S.steve) return;
  faceToward(enemy.location);
  anim('animation.gv_steve.swing');
  after(0.12, () => {
    if (!enemy.isValid) return;
    safe(() => enemy.applyDamage(6, { cause: EntityDamageCause.entityAttack, damagingEntity: S.steve }));
    const s = A.pos, e = enemy.location, dx = e.x - s.x, dz = e.z - s.z, d = Math.hypot(dx, dz) || 1;
    safe(() => enemy.applyImpulse(v(dx / d * 0.8, 0.3, dz / d * 0.8)));
    safe(() => dim().spawnParticle('minecraft:critical_hit_emitter', add(e, v(0, 1, 0))));
    safe(() => dim().playSound('game.player.attack.strong', e, { volume: 1 }));
  });
}

/** Nearest valid enemy to Steve within `max` blocks. */
export function nearestEnemy(max = 6) {
  let best, bd = max;
  for (const e of S.enemies) if (e.isValid) {
    const d = Math.hypot(e.location.x - A.pos.x, e.location.z - A.pos.z);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

/** Teleport him (story cuts). */
export function placeSteve(pos) { A.pos = v(pos.x, pos.y, pos.z); A.vy = 0; A.knock = v(0, 0, 0); A.onGround = true; }
export function stevePos() { return A.pos; }

export function tickActor() {
  const e = S.steve;
  if (!e || !e.isValid) return;
  const p = A.pos;
  let hx = 0, hz = 0, moving = false;

  if (A.mode === 'climb') {
    const c = A.climbXZ;
    p.x += c ? Math.max(-0.12, Math.min(0.12, (c.x - p.x) * 0.4)) : 0;
    p.z += c ? Math.max(-0.12, Math.min(0.12, (c.z - p.z) * 0.4)) : 0;
    p.y += 0.2; A.vy = 0;
    if (S.tick >= A.climbAnimAt) { anim('animation.gv_steve.climb'); A.climbAnimAt = S.tick + 12; }
    pose('stand');
    if (p.y >= A.climbTo) {
      A.mode = 'idle'; p.x += R.f.x * 0.9; p.z += R.f.z * 0.9; p.y = A.climbTo + 0.3;
      const cb = A.climbDone; A.climbDone = undefined; if (cb) safe(cb);
    }
    safe(() => e.teleport(p, { rotation: { x: A.lookPitch, y: A.lastYaw } }));
    return;
  }

  if (A.mode === 'run' && S.tick >= A.lockUntil) {
    let t = A.path[0];
    while (t && Math.hypot(t.x - p.x, t.z - p.z) < 0.5) { A.path.shift(); t = A.path[0]; }
    if (!t) { A.mode = 'idle'; const cb = A.onArrive; A.onArrive = undefined; if (cb) safe(cb); }
    else {
      const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz), s = Math.min(A.speed, d);
      hx = dx / d * s; hz = dz / d * s; moving = true;
      const yaw = yawOf(dx, dz);
      A.lastYaw = A.lastYaw + ((((yaw - A.lastYaw) % 360) + 540) % 360 - 180) * 0.3;
      // stuck: put him back on the trail a step ahead
      if (!A.stuckRef || Math.hypot(p.x - A.stuckRef.x, p.z - A.stuckRef.z) > 0.6) { A.stuckRef = { x: p.x, z: p.z }; A.stuckAt = S.tick; }
      if (S.tick - A.stuckAt > 30) {
        const su = (p.x - R.o.x) * R.f.x + (p.z - R.o.z) * R.f.z - 0.5, ty = trailY(su);
        if (ty !== undefined && Math.abs(p.y - ty) < 4) { const q = T(su + 1.5); placeSteve(q); }
        A.stuckRef = undefined;
      }
    }
  }
  // knockback
  hx += A.knock.x; hz += A.knock.z;
  A.knock = v(A.knock.x * 0.78, 0, A.knock.z * 0.78);

  // horizontal move with block collision and 1-block step-up
  if (hx || hz) {
    const nx = p.x + hx, nz = p.z + hz;
    if (!blocked(nx, p.y, nz)) { p.x = nx; p.z = nz; }
    else if (A.onGround && !blocked(nx, p.y + 1, nz)) { p.x = nx; p.z = nz; p.y += 1; }      // step up a block
    else if (!blocked(nx, p.y, p.z)) p.x = nx;
    else if (!blocked(p.x, p.y, nz)) p.z = nz;
  }
  // vertical: own gravity, land on the floor
  const floor = floorAt(p.x, p.z, p.y);
  if (A.onGround && floor !== undefined && floor <= p.y + 0.01 && p.y - floor <= 0.6) { p.y = floor; A.vy = 0; } // follow small drops
  else {
    A.vy = Math.max(-1.6, (A.vy - 0.08) * 0.98);
    let ny = p.y + A.vy;
    if (A.vy > 0 && solidAt(p.x, ny + 1.8, p.z)) { A.vy = 0; ny = p.y; }
    if (floor !== undefined && ny <= floor) { ny = floor; A.vy = 0; A.onGround = true; } else A.onGround = false;
    p.y = ny;
  }
  if (floor !== undefined && p.y < floor - 0.01 && floor - p.y < 1.2) p.y = floor; // never inside the ground

  pose(!A.onGround && A.vy < -0.5 ? 'air' : moving ? 'run' : 'stand');
  safe(() => e.teleport(p, { rotation: { x: A.lookPitch, y: A.lastYaw } }));
}
