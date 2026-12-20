// Steve: a real mob (vanilla Steve model/texture, walk/run/fall animations) driven along the story.
import { EntityDamageCause } from '@minecraft/server';
import { S, v, add, safe, dim, after, TAG, sec } from './core.js';
import { R, T, trailY } from './world.js';

const A = {
  mode: 'idle',
  /** @type {{x:number,z:number}[]} */ path: [],
  speed: 0.25,
  onArrive: undefined,
  staggerUntil: 0,
  climbTo: 0,
  climbDone: undefined,
  lookPitch: 0,
  lastYaw: 0,
  climbAnimAt: 0,
  /** @type {{x:number,z:number}|undefined} */ climbXZ: undefined,
  free: false, // true while gravity tricks may lift him (levitation scenes)
  stuckRef: undefined,
  stuckAt: 0,
};

export function spawnSteve(pos, yaw) {
  const e = safe(() => dim().spawnEntity('gv:steve', pos));
  if (!e) return undefined;
  safe(() => e.addTag(TAG));
  safe(() => e.addEffect('resistance', sec(900), { amplifier: 4, showParticles: false }));
  safe(() => e.addEffect('fire_resistance', sec(900), { amplifier: 0, showParticles: false }));
  safe(() => e.setRotation({ x: 0, y: yaw }));
  S.steve = e; A.mode = 'idle'; A.path = []; A.lastYaw = yaw;
  return e;
}

const yawOf = (dx, dz) => Math.atan2(-dx, dz) * 180 / Math.PI;
const SOLID_SKIP = /short_grass|tall_grass|fern|flower|poppy|dandelion|vine|torch|snow_layer|sapling|bush|carpet|web|ladder|lantern|rail/;
function solidAt(x, y, z) {
  const b = safe(() => dim().getBlock(v(Math.floor(x), Math.floor(y), Math.floor(z))));
  return !!b && !b.isAir && !b.isLiquid && !SOLID_SKIP.test(b.typeId);
}

/** Run through world points (x, z) at `speed` blocks per tick (0.25 ≈ sprint). */
export function runPath(points, speed = 0.25, onArrive) {
  A.mode = 'run'; A.path = points.slice(); A.speed = speed; A.onArrive = onArrive; A.stuckRef = undefined;
}
/** Allow him above the trail (jumps, flying scenes). */
export function setFree(f) { A.free = f; }
export function stop() { A.mode = 'idle'; A.path = []; }
export function setSpeed(s) { A.speed = s; }
export function face(yaw, pitch = 0) { A.lastYaw = yaw; A.lookPitch = pitch; safe(() => S.steve.setRotation({ x: pitch, y: yaw })); }
export function faceToward(p, pitch = 0) {
  const l = S.steve.location; face(yawOf(p.x - l.x, p.z - l.z), pitch);
}
/** Let physics act (knockback, explosions) for a moment. */
export function stagger(seconds, push) {
  A.staggerUntil = S.tick + sec(seconds);
  if (push) safe(() => { S.steve.clearVelocity(); S.steve.applyImpulse(push); });
}
export function jump(up = 0.55, forward = 0.35) {
  const f = R.f;
  stagger(0.6, v(f.x * forward, up, f.z * forward));
}
export function sidestep(amount = 0.5) {
  stagger(0.35, v(R.r.x * amount, 0.2, R.r.z * amount));
  anim('animation.gv_steve.brace');
}
export function anim(name) { safe(() => S.steve.playAnimation(name)); }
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
    const s = S.steve.location, e = enemy.location, dx = e.x - s.x, dz = e.z - s.z, d = Math.hypot(dx, dz) || 1;
    safe(() => enemy.applyImpulse(v(dx / d * 0.9, 0.38, dz / d * 0.9)));
    safe(() => dim().spawnParticle('minecraft:critical_hit_emitter', add(e, v(0, 1, 0))));
    safe(() => dim().playSound('game.player.attack.strong', e, { volume: 1 }));
  });
}

/** Nearest valid enemy to Steve within `max` blocks. */
export function nearestEnemy(max = 6) {
  let best, bd = max;
  for (const e of S.enemies) if (e.isValid) {
    const d = Math.hypot(e.location.x - S.steve.location.x, e.location.z - S.steve.location.z);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

export function tickActor() {
  const e = S.steve;
  if (!e || !e.isValid || S.tick < A.staggerUntil) return;
  const l = e.location;
  if (A.mode === 'run') {
    let t = A.path[0];
    while (t && Math.hypot(t.x - l.x, t.z - l.z) < 0.7) { A.path.shift(); t = A.path[0]; }
    if (!t) { A.mode = 'idle'; const cb = A.onArrive; A.onArrive = undefined; if (cb) safe(cb); return; }
    const dx = t.x - l.x, dz = t.z - l.z, d = Math.hypot(dx, dz), nx = dx / d, nz = dz / d;
    const vel = e.getVelocity();
    let vy = vel.y;
    // auto jump over one-block steps
    const ahead = safe(() => dim().getBlock(v(Math.floor(l.x + nx * 0.8), Math.floor(l.y + 0.2), Math.floor(l.z + nz * 0.8))));
    const plant = !!ahead && /leaves|_log|_wood|fence|wall/.test(ahead.typeId);
    if (e.isOnGround && !plant && solidAt(l.x + nx * 0.8, l.y + 0.2, l.z + nz * 0.8) && !solidAt(l.x + nx * 0.8, l.y + 1.2, l.z + nz * 0.8)) vy = 0.44;
    // and never rise far above the planned trail while running
    const su0 = (l.x - R.o.x) * R.f.x + (l.z - R.o.z) * R.f.z - 0.5, ty0 = trailY(su0);
    if (ty0 !== undefined && l.y > ty0 + 2.2 && l.y < ty0 + 6 && !A.free) vy = Math.min(vy, -0.2);
    // stuck behind something the planner didn't expect: hop, then nudge through
    if (!A.stuckRef || Math.hypot(l.x - A.stuckRef.x, l.z - A.stuckRef.z) > 0.6 || A.speed < 0.08) { A.stuckRef = { x: l.x, z: l.z }; A.stuckAt = S.tick; }
    const stuck = S.tick - A.stuckAt;
    if (stuck === 14 && e.isOnGround) vy = 0.5;
    if (stuck >= 34) {
      // Never climb onto trees or roofs: put him back on the trail a step ahead (or, off the trail,
      // a step forward at the same height if that spot is free).
      const su = (l.x - R.o.x) * R.f.x + (l.z - R.o.z) * R.f.z - 0.5;
      const ty = trailY(su);
      let to;
      if (ty !== undefined && Math.abs(l.y - ty) < 4) to = T(su + 1.5);
      else if (!solidAt(l.x + nx * 1.2, l.y + 0.2, l.z + nz * 1.2) && !solidAt(l.x + nx * 1.2, l.y + 1.2, l.z + nz * 1.2)) to = v(l.x + nx * 1.2, l.y, l.z + nz * 1.2);
      if (to) safe(() => { e.teleport(to); e.clearVelocity(); });
      A.stuckRef = undefined;
      return;
    }
    const s = Math.min(A.speed, d);
    safe(() => { e.clearVelocity(); e.applyImpulse(v(nx * s, vy, nz * s)); });
    const yaw = yawOf(dx, dz);
    A.lastYaw = A.lastYaw + ((((yaw - A.lastYaw) % 360) + 540) % 360 - 180) * 0.35;
    safe(() => e.setRotation({ x: A.lookPitch, y: A.lastYaw }));
  } else if (A.mode === 'climb') {
    const c = A.climbXZ, hx = c ? Math.max(-0.15, Math.min(0.15, (c.x - l.x) * 0.4)) : R.f.x * 0.01, hz = c ? Math.max(-0.15, Math.min(0.15, (c.z - l.z) * 0.4)) : R.f.z * 0.01;
    safe(() => { e.clearVelocity(); e.applyImpulse(v(hx, 0.3, hz)); });
    if (S.tick >= A.climbAnimAt) { anim('animation.gv_steve.climb'); A.climbAnimAt = S.tick + 12; }
    if (l.y >= A.climbTo) { A.mode = 'idle'; const cb = A.climbDone; A.climbDone = undefined; safe(() => e.applyImpulse(v(R.f.x * 0.3, 0.35, R.f.z * 0.3))); if (cb) safe(cb); }
  } else {
    safe(() => e.setRotation({ x: A.lookPitch, y: A.lastYaw }));
  }
}
