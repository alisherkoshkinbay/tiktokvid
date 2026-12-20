// Shared helpers: commands, camera driver, actors, gravity effects, FX.
import { system, world, EasingType } from '@minecraft/server';

export const TPS = 20;
export const sec = s => Math.round(s * TPS);
export const v = (x, y, z) => ({ x, y, z });
export const add = (a, b) => v(a.x + b.x, a.y + b.y, a.z + b.z);
export const lerp = (a, b, t) => a + (b - a) * t;
export const lerpV = (a, b, t) => v(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t));
export const clamp01 = t => Math.max(0, Math.min(1, t));
export const smooth = t => t * t * (3 - 2 * t);
export const TAG = 'gv_actor';

/** Global run state. */
export const S = {
  /** @type {import('@minecraft/server').Player | undefined} */ player: undefined,
  base: v(0, 0, 0),
  tick: 0,
  /** @type {import('@minecraft/server').Entity[]} */ actors: [],
  /** @type {any} */ shot: undefined,
  shotStart: 0,
  shotSent: false,
  interval: -1,
  /** @type {number[]} */ timers: [],
  /** @type {import('@minecraft/server').Entity | undefined} */ bob: undefined,
};

export function safe(fn) { try { return fn(); } catch (e) { console.warn(`[gravity] ${e}`); } }

export function cmd(c) {
  const p = S.player;
  if (!p) return;
  try { p.dimension.runCommand(c); } catch (e) { console.warn(`[gravity] command failed: ${c} :: ${e}`); }
}

/** Run fn after `seconds`, cancelled automatically on stop. */
export function after(seconds, fn) {
  const id = system.runTimeout(() => { if (S.player) safe(fn); }, Math.max(1, sec(seconds)));
  S.timers.push(id);
  return id;
}

export function dim() { return S.player.dimension; }

// ---------- building (commands: fast and they cause block updates) ----------
export function builder(o) {
  const ab = (x, y, z) => `${Math.floor(o.x + x)} ${Math.floor(o.y + y)} ${Math.floor(o.z + z)}`;
  return {
    set: (x, y, z, b) => cmd(`setblock ${ab(x, y, z)} ${b}`),
    fill: (x0, y0, z0, x1, y1, z1, b) => cmd(`fill ${ab(x0, y0, z0)} ${ab(x1, y1, z1)} ${b}`),
    // Clear a large box in slices so each /fill stays under the 32768 block limit.
    clear: (x0, y0, z0, x1, y1, z1) => {
      const area = (Math.abs(x1 - x0) + 1) * (Math.abs(z1 - z0) + 1);
      const step = Math.max(1, Math.floor(30000 / area));
      for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y += step)
        cmd(`fill ${ab(x0, y, z0)} ${ab(x1, Math.min(Math.max(y0, y1), y + step - 1), z1)} air`);
    },
  };
}

// ---------- actors ----------
export function spawn(id, pos, opts = {}) {
  const e = safe(() => dim().spawnEntity(id, pos));
  if (!e) return undefined;
  safe(() => e.addTag(TAG));
  if (opts.name) safe(() => { e.nameTag = opts.name; });
  if (opts.actor !== false) {
    // Mobs only: entities like TNT or lightning have no effects.
    if (opts.still) safe(() => e.addEffect('slowness', sec(600), { amplifier: 10, showParticles: false }));
    safe(() => e.addEffect('resistance', sec(600), { amplifier: 4, showParticles: false }));
    S.actors.push(e);
  }
  return e;
}
export function liveActors() { return S.actors.filter(e => e.isValid); }
export function everyone() { return [S.player, ...liveActors()]; }
/** Remove this zone's mobs; Bob travels with the player. */
export function removeActors(keep = []) {
  for (const e of S.actors) if (e.isValid && !keep.includes(e)) safe(() => e.remove());
  S.actors = S.actors.filter(e => e.isValid && keep.includes(e));
}

// ---------- gravity ----------
export function effect(targets, id, seconds, amp = 0) {
  for (const e of targets) if (e && e.isValid) safe(() => e.addEffect(id, Math.max(1, sec(seconds)), { amplifier: amp, showParticles: false }));
}
export function uneffect(targets, ...ids) {
  for (const e of targets) if (e && e.isValid) for (const id of ids) safe(() => e.removeEffect(id));
}
export function normalGravity(targets = everyone()) { uneffect(targets, 'levitation', 'slow_falling', 'jump_boost'); }
/** Push sideways: knockback for players, impulse for mobs. */
export function push(targets, x, z, up = 0) {
  for (const e of targets) if (e && e.isValid) safe(() => {
    if (e.typeId === 'minecraft:player') e.applyKnockback({ x, z }, up);
    else e.applyImpulse(v(x * 0.25, up * 0.5, z * 0.25));
  });
}
/** Pull targets toward a point (used by the gravity machine). */
export function pull(targets, center, strength) {
  for (const e of targets) if (e && e.isValid) safe(() => {
    const l = e.location, dx = center.x - l.x, dz = center.z - l.z, d = Math.hypot(dx, dz) || 1;
    if (e.typeId === 'minecraft:player') e.applyKnockback({ x: dx / d * strength, z: dz / d * strength }, 0.05);
    else e.applyImpulse(v(dx / d * strength * 0.2, 0.03, dz / d * strength * 0.2));
  });
}

// ---------- fx ----------
export function sound(id, pos, volume = 1) {
  safe(() => pos ? dim().playSound(id, pos, { volume }) : S.player.playSound(id, { volume }));
}
export function particle(id, pos) { safe(() => dim().spawnParticle(id, pos)); }
export function burst(id, center, count, radius) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.random() * radius;
    particle(id, add(center, v(Math.cos(a) * r, Math.random() * radius * 0.6, Math.sin(a) * r)));
  }
}
export function boom(pos, radius = 3, breaks = false) {
  safe(() => dim().createExplosion(pos, radius, { breaksBlocks: breaks, causesFire: false }));
}
/** Gravity change "pulse": sound + ring of particles around the player. */
export function gravityPulse() {
  const p = S.player.location;
  sound('beacon.power', undefined, 0.8);
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2;
    particle('minecraft:endrod', add(p, v(Math.cos(a) * 1.6, 1, Math.sin(a) * 1.6)));
  }
}
/** Drop gravity blocks from the sky; a block above is set then removed so they start falling. */
export function blockRain(center, count, spread, height, blocks, overSeconds) {
  for (let i = 0; i < count; i++) {
    after((i / count) * overSeconds + 0.05, () => {
      const x = Math.floor(center.x + (Math.random() * 2 - 1) * spread);
      const z = Math.floor(center.z + (Math.random() * 2 - 1) * spread);
      const y = Math.floor(center.y + height + Math.random() * 5);
      cmd(`setblock ${x} ${y + 1} ${z} dirt`);
      cmd(`setblock ${x} ${y} ${z} ${blocks[i % blocks.length]}`);
      after(0.05, () => cmd(`setblock ${x} ${y + 1} ${z} air`));
    });
  }
}

// ---------- camera ----------
// A "shot" maps local time (s) -> { pos, look }. The driver re-sends it every 2 ticks with a
// short linear ease, which makes any path (dolly, orbit, crane, tracking) smooth.
export function shot(fn) { S.shot = fn; S.shotStart = S.tick; S.shotSent = false; }
export const still = (pos, look) => shot(() => ({ pos, look }));
export function dolly(p0, l0, p1, l1, dur, ease = smooth) {
  shot(t => { const k = ease(clamp01(t / dur)); return { pos: lerpV(p0, p1, k), look: lerpV(l0, l1, k) }; });
}
export function orbit(center, radius, height, a0, a1, dur, lookUp = 1) {
  shot(t => {
    const a = (lerp(a0, a1, smooth(clamp01(t / dur)))) * Math.PI / 180;
    return { pos: add(center, v(Math.sin(a) * radius, height, Math.cos(a) * radius)), look: add(center, v(0, lookUp, 0)) };
  });
}
/** Follow an entity from an offset (third-person tracking shot). */
export function follow(getEnt, offset, lookOffset = v(0, 1, 0)) {
  shot(() => { const e = getEnt(); const l = e && e.isValid ? e.location : S.player.location; return { pos: add(l, offset), look: add(l, lookOffset) }; });
}
/** First person: the player's own eyes, looking where they face. */
export function firstPerson(pitch = 0, yaw = 180) {
  S.shot = undefined;
  safe(() => S.player.teleport(S.player.location, { rotation: { x: pitch, y: yaw } }));
  safe(() => S.player.camera.setCamera('minecraft:first_person'));
}
export function fade(inT = 0.3, hold = 0.3, outT = 0.4) {
  safe(() => S.player.camera.fade({ fadeTime: { fadeInTime: inT, holdTime: hold, fadeOutTime: outT }, fadeColor: { red: 0, green: 0, blue: 0 } }));
}
export function driveCamera() {
  if (!S.shot || S.tick % 2 !== 0) return;
  const t = (S.tick - S.shotStart) / TPS;
  const r = safe(() => S.shot(t));
  if (!r) return;
  const opts = { location: r.pos, facingLocation: r.look };
  if (S.shotSent) opts.easeOptions = { easeTime: 0.1, easeType: EasingType.Linear };
  S.shotSent = true;
  safe(() => S.player.camera.setCamera('minecraft:free', opts));
}

export function setTime(ticks) { cmd(`time set ${ticks}`); }
export { world, system };
