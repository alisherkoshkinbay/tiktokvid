// EPISODE 1 — "GRAVITY BREAKS" (about 90 s). Times are seconds from the end of the black pre-roll.
import { S, v, add, safe, cmd, dim, after, sec, TAG } from './core.js';
import { R, U, P, T, B, yawForward, moundH } from './world.js';
import { spawnSteve, runPath, face, stagger, jump, sidestep, anim, climb, punch, nearestEnemy } from './actor.js';
import { track, trackMove, dolly, panFrom, orbit, orbitSteve, shake, fade, shot, rel } from './camera.js';

export const LENGTH = 90.5;

/** Narration and on-screen titles for the edit. */
export const BEATS = [
  [0, 'FOREST', 'Every ten seconds, gravity in this world changes. And tonight… they found me.'],
  [10, 'GRAVITY: OFF', 'Then gravity switched off. Mid-jump.'],
  [20, 'GRAVITY: HEAVY', 'Ten seconds later it came back — ten times heavier. Right into their village.'],
  [30, 'GRAVITY: SIDEWAYS', 'Then the whole world tilted towards the gorge.'],
  [40, 'THE BRIDGE', 'The only way across was an old rope bridge. It didn’t want me on it.'],
  [52, 'GRAVITY: REVERSED', 'The ground gave way — and down there, gravity flipped. They fell… up.'],
  [62, 'THE SUMMIT', 'At the top, the storm was waiting. And so was everyone else.'],
  [78, '…', 'Silence. The storm was gone. Ten seconds… nine… eight…'],
  [86, 'GRAVITY: ON', 'Gravity came back. For all of them. At once.'],
];

// ---------- helpers ----------
const fwdYaw = () => yawForward();
function enemy(id, pos, { speed = 0, still = false } = {}) {
  const e = safe(() => dim().spawnEntity(`minecraft:${id}`, pos));
  if (!e) return undefined;
  safe(() => e.addTag(TAG));
  safe(() => e.addEffect('fire_resistance', sec(600), { amplifier: 0, showParticles: false }));
  if (speed) safe(() => e.addEffect('speed', sec(600), { amplifier: speed, showParticles: false }));
  if (still) safe(() => e.addEffect('slowness', sec(600), { amplifier: 10, showParticles: false }));
  S.enemies.push(e);
  return e;
}
const live = () => S.enemies.filter(e => e.isValid);
function fx(targets, id, seconds, amp = 0) { for (const e of targets) if (e && e.isValid) safe(() => e.addEffect(id, sec(seconds), { amplifier: amp, showParticles: false })); }
function unfx(targets, ...ids) { for (const e of targets) if (e && e.isValid) for (const id of ids) safe(() => e.removeEffect(id)); }
const steveArr = () => (S.steve ? [S.steve] : []);
function sound(id, pos, volume = 1) { safe(() => dim().playSound(id, pos || S.steve.location, { volume })); }
function particle(id, pos) { safe(() => dim().spawnParticle(id, pos)); }
function burst(id, c, n, r) { for (let i = 0; i < n; i++) particle(id, add(c, v((Math.random() - 0.5) * r * 2, Math.random() * r, (Math.random() - 0.5) * r * 2))); }
function boom(pos, radius, breaks = true) { safe(() => dim().createExplosion(pos, radius, { breaksBlocks: breaks, causesFire: false })); }
function lightning(pos) { safe(() => dim().spawnEntity('minecraft:lightning_bolt', pos)); }
function pulse() {
  const s = S.steve.location;
  sound('beacon.power', s, 1); sound('mob.shulker.shoot', s, 0.6);
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; particle('minecraft:endrod', add(s, v(Math.cos(a) * 1.8, 1, Math.sin(a) * 1.8))); }
  shake(0.4, 0.25);
}
function timeRamp(from, to, seconds) {
  const steps = Math.round(seconds * 10);
  for (let i = 0; i <= steps; i++) after(i / 10 + 0.05, () => cmd(`time set ${Math.round(from + (to - from) * i / steps)}`));
}
const trailPts = (u0, u1, step = 6, wiggle = 0) => {
  const pts = [];
  for (let u = u0; u <= u1; u += step) { const w = wiggle ? Math.round(Math.sin(u * 0.7) * wiggle) : 0; const p = T(u, w); pts.push({ x: p.x, z: p.z }); }
  const e = T(u1); pts.push({ x: e.x, z: e.z });
  return pts;
};
/** On a camera cut: if Steve fell behind (or ahead) of the script, put him where the next beat needs him. */
function ensureAt(pos, tol = 6) {
  const s = S.steve;
  if (!s || !s.isValid) return;
  if (Math.hypot(s.location.x - pos.x, s.location.z - pos.z) > tol) safe(() => { s.teleport(pos); s.clearVelocity(); });
}
const pt = (u, w = 0) => { const p = T(u, w); return { x: p.x, z: p.z }; };

export function play() {
  const L = R.L, yaw = fwdYaw(), back = yaw + 180;

  // ================= 0–10  FOREST CHASE (storm, night) =================
  cmd('weather thunder'); cmd('time set 14200');
  cmd(`fog @a push gv:storm gv_ep1`);
  spawnSteve(T(-2), yaw);
  for (let i = 0; i < 5; i++) enemy(i === 4 ? 'husk' : 'zombie', T(-9 - i * 1.6, (i % 3) - 1), { speed: 3 });
  enemy('skeleton', T(18, -9), { still: true });
  enemy('skeleton', T(27, 8), { still: true });
  const creeper = enemy('creeper', T(31, 2), { still: true });
  runPath(trailPts(0, 60, 6, 1), 0.27);
  track(5, 0.5, 0.6, 1.4);
  after(1.5, () => lightning(T(20, -11)));
  after(3, () => trackMove([0, 1.3, 4.5], [-2, 1.7, 4], 2.4));
  after(4.2, () => creeper && creeper.isValid && safe(() => creeper.triggerEvent('minecraft:start_exploding_forced')));
  after(5.3, () => panFrom(T(37, -6, 0.8), 1.1));
  after(5.6, () => {
    if (creeper && creeper.isValid) { const c = creeper.location; boom(c, 3.2); burst('minecraft:huge_explosion_emitter', c, 1, 0); safe(() => creeper.remove()); }
    shake(1.0, 0.5); stagger(0.45, add(rel(0.45, 0, 0), v(0, 0.32, 0)));
  });
  after(6.8, () => track(-6, 3, 1.5, 1.2, 4));
  after(7.2, () => lightning(T(46, 9)));
  after(8.4, () => track(0, 1.2, -4));
  after(9.3, () => jump(0.5, 0.42));

  // ================= 10–20  GRAVITY: OFF =================
  after(10, () => {
    pulse();
    fx([...steveArr(), ...live()], 'levitation', 6, 0);
    runPath([pt(U.villageA + 2)], 0.26);
    track(2.6, 0.2, 0.8, 1.5);
  });
  after(12, () => shot(t => {
    const k = Math.min(1, t / 4), e = k * k * (3 - 2 * k), s = S.steve.location;
    return { pos: add(s, rel(-3 - 11 * e, 1 + 13 * e, 2 + 4 * e)), look: add(s, rel(6 + 10 * e, 1 - 5 * e, 0)) };
  }));
  after(16, () => { unfx(steveArr(), 'levitation'); fx(steveArr(), 'slow_falling', 4.2); unfx(live(), 'levitation'); track(0, 0.5, -5); });
  after(17.5, () => {
    // village defenders
    enemy('zombie', T(97, 1), { speed: 1 }); enemy('zombie', T(101, -1), { speed: 1 });
    enemy('zombie', T(104, 1), { speed: 1 }); enemy('husk', T(108, 0), { speed: 1 });
    enemy('skeleton', P(102.5, -8.5, L + 6), { still: true }); enemy('skeleton', P(124.5, -8.5, L + 6), { still: true });
  });
  after(18.5, () => { ensureAt(T(84, 0, 5), 8); panFrom(T(100, -6, 1.5), 1); });

  // ================= 20–30  GRAVITY: HEAVY — the village =================
  after(20, () => { pulse(); unfx(steveArr(), 'slow_falling'); fx(steveArr(), 'slowness', 0.8, 1); panFrom(T(92, 2, 0.3), 1); });
  after(20.7, () => { shake(0.7, 0.45); anim('animation.gv_steve.brace'); sound('random.anvil_land'); burst('minecraft:critical_hit_emitter', S.steve.location, 8, 1.5); });
  after(21.3, () => { runPath([pt(96)], 0.2); track(-4.5, 1.8, 1.2); });
  after(22.4, () => { punch(nearestEnemy(6)); track(0.5, 1.5, 3); shake(0.2, 0.2); });
  after(23.2, () => sidestep(0.55));
  after(23.8, () => { punch(nearestEnemy(6)); shake(0.2, 0.2); });
  after(24.6, () => { punch(nearestEnemy(6)); shake(0.2, 0.2); });
  after(25.2, () => { runPath(trailPts(98, U.villageB, 6), 0.24); panFrom(T(108, -6, 2), 1.4); });
  for (let i = 0; i < 7; i++) after(25.8 + i * 0.22, () => {
    const p = P(110.5 + i, 5.5, L + 1 + (i % 3)); boom(p, 2.3); burst('minecraft:large_explosion', p, 2, 1);
    if (i === 3) shake(0.9, 0.45);
  });
  after(27.5, () => track(4.5, 0.8, 0.8));

  // ================= 30–40  GRAVITY: SIDEWAYS — towards the gorge =================
  after(29.5, () => { for (let i = 0; i < 4; i++) enemy('zombie', T(120 + i * 2, (i % 2) * 2 - 1), { speed: 2 }); });
  after(30, () => { ensureAt(T(U.villageB - 2), 8); pulse(); runPath([pt(U.ravineA - 2)], 0.24); track(0, 2, -7); });
  for (let i = 0; i < 24; i++) after(30.2 + i * 0.3, () => {
    for (const e of live()) safe(() => e.applyImpulse(add(rel(0.33, 0, 0), v(0, 0.06, 0))));
  });
  after(32.5, () => panFrom(T(146, 3, 0.5), 1.2));
  after(33.2, () => { stagger(0.5, add(rel(0.7, 0, 0), v(0, 0.15, 0))); anim('animation.gv_steve.brace'); });
  after(35, () => dolly(T(U.ravineA - 2, -7, 3), P(160, 0, L - 14), T(U.ravineA - 3, -5, 2.5), add(T(U.ravineA - 2), v(0, 1.2, 0)), 3));
  after(36.5, () => { face(yaw, 0); anim('animation.gv_steve.brace'); });
  after(38, () => face(yaw, 35));

  // ================= 40–52  THE BRIDGE =================
  after(40, () => { ensureAt(T(U.ravineA - 2), 3); face(yaw, 0); runPath([pt(U.ravineB + 4)], 0.24); track(-5, 1.6, 0.8); });
  for (let u = U.ravineA; u <= U.ravineB - 3; u++) after(40.7 + (u - U.ravineA + 1) / 4, () => {
    const p = P(u + 0.5, 0.5, L - 1); boom(p, 1.6); sound('dig.wood', p, 1); burst('minecraft:large_explosion', p, 1, 0.5);
  });
  const farCreepers = [];
  after(40.2, () => { farCreepers.push(enemy('creeper', T(U.ravineB + 3, -3), { still: true }), enemy('creeper', T(U.ravineB + 3, 3), { still: true })); });
  after(41.6, () => panFrom(P(160.5, 7, L - 12), 1));
  after(42.2, () => { for (const c of farCreepers) c && c.isValid && safe(() => c.triggerEvent('minecraft:start_exploding_forced')); });
  after(43.0, () => { track(0.5, 0.8, 3.5); });
  after(42.4, () => { jump(0.58, 0.52); anim('animation.gv_steve.brace'); });
  after(43.4, () => {
    boom(P(U.ravineB - 3.5, 0.5, L), 2.6); shake(1.0, 0.5);
    for (const c of farCreepers) if (c && c.isValid) { burst('minecraft:huge_explosion_emitter', c.location, 1, 0); safe(() => c.remove()); }
  });
  after(44.2, () => runPath([pt(U.ravineB + 4)], 0.12));
  after(44.6, () => panFrom(T(U.ravineB + 8, 5, 2), 1.2));
  after(44.8, () => { for (let i = 0; i < 3; i++) enemy('zombie', T(U.ravineA - 2, i * 2 - 2), { still: true }); });
  after(46, () => { face(back, 5); track(-1.9, 1.5, 0.3, 1.6); });
  after(48.5, () => panFrom(T(U.ravineB + 9, -8, 6), 1));
  after(50.5, () => { ensureAt(T(U.ravineB + 4), 4); face(yaw, 0); runPath([pt(179.4)], 0.22); track(-4, 1.5, -1.5); });

  // ================= 52–62  GRAVITY: REVERSED — the cave =================
  after(49.5, () => {
    /** @type {[number, number, string][]} */
    const cave = [[176, -4, 'spider'], [182, 4, 'spider'], [177, 3, 'zombie'], [181, -3, 'zombie'], [183, -5, 'zombie']];
    for (const [u, w, id] of cave) enemy(id, P(u + 0.5, w + 0.5, L - 15), { speed: 1 });
  });
  after(52.3, () => {
    cmd(`fill ${[B(178, -1, L - 3), B(180, 1, L - 1)].map(p => `${Math.floor(p.x)} ${p.y} ${Math.floor(p.z)}`).join(' ')} air`);
    burst('minecraft:large_explosion', T(179), 4, 1.5); sound('random.explode'); shake(0.6, 0.4);
    shot(() => ({ pos: P(179.5, 0.5, L + 9), look: S.steve.location }));
  });
  after(53.6, () => panFrom(P(175.5, -5.5, L - 14), 1));
  after(54.2, () => { shake(0.5, 0.4); anim('animation.gv_steve.brace'); });
  after(55.5, () => {
    pulse();
    fx(live().filter(e => e.location.y < L - 5), 'levitation', 5, 2);
    const ladder = pt(U.caveB);
    runPath([ladder], 0.2, () => { face(yaw, -20); climb(L + 0.2, () => runPath([pt(192)], 0.22), ladder); track(-2.2, 0.5, 1.6, 1.2); });
    dolly(P(179.5, -5.5, L - 14), P(179.5, 0.5, L + 2), P(179.5, -5.5, L - 6), P(179.5, 0.5, L + 6), 2);
  });
    after(60.3, () => { unfx(live(), 'levitation'); panFrom(T(190, 2, 1), 1); });

  // ================= 62–78  THE SUMMIT =================
  after(60, () => {
    const c = U.moundC;
    const ring = (n, r0, id, opts) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.3; const u = c + Math.cos(a) * (r0 + (i % 3)); const w = Math.sin(a) * (r0 + (i % 3)); enemy(id, P(u + 0.5, w + 0.5, L + moundH(Math.round(u), Math.round(w)) + 0.2), opts); } };
    ring(10, 11, 'zombie', { speed: 1 }); ring(3, 15, 'skeleton', { still: true }); ring(3, 8, 'creeper', { still: true });
  });
  after(62, () => { ensureAt(T(192), 6); runPath(trailPts(194, U.moundC - 4, 5), 0.25); track(-8, 5, 3, 1, 6); });
  [63, 65, 66.5, 69.5, 71, 73.5, 75.5].forEach((t, i) => after(t, () => lightning(T(U.moundC + ((i * 7) % 13) - 6, ((i * 5) % 11) - 5, moundH(U.moundC, 0)))));
  after(64.5, () => track(5, 0.4, -1));
  after(66.5, () => orbit(T(U.moundC), 22, 9, -60, 10, 3));
  after(68, () => { pulse(); fx(live(), 'levitation', 1.2, 3); });
  after(69.2, () => { punch(nearestEnemy(7)); track(0.3, 1.4, 3.2); shake(0.25, 0.25); });
  after(70, () => { pulse(); fx(live(), 'slow_falling', 2); });
  after(70.4, () => { punch(nearestEnemy(7)); shake(0.25, 0.25); });
  after(71.6, () => { punch(nearestEnemy(7)); sidestep(-0.5); shake(0.25, 0.25); });
  after(72, () => { pulse(); unfx(live(), 'slow_falling', 'levitation'); shake(0.8, 0.5); });
  after(72.5, () => panFrom(T(U.moundC - 10, -3, 0.2), 1.5));
  after(74, () => { pulse(); fx(live(), 'levitation', 2, 6); panFrom(T(U.moundC - 26, -14, 14), 4); });
  after(75, () => {
    for (const e of live()) if (e.typeId === 'minecraft:creeper') { const p = e.location; boom(p, 3, false); burst('minecraft:huge_explosion_emitter', p, 1, 0); safe(() => e.remove()); }
    const top = T(U.moundC, 0, 9); boom(top, 3.2); burst('minecraft:large_explosion', top, 4, 2); shake(1.2, 0.6);
  });
  after(76, () => { fx(live(), 'levitation', 12, 0); track(1.8, 1.5, 0.4, 1.6); });

  // ================= 78–90  ENDING =================
  after(78, () => { ensureAt(T(U.moundC - 4, 0, 1), 6); cmd('weather clear'); cmd('fog @a remove gv_ep1'); timeRamp(14200, 23200, 3); orbitSteve(4.5, 1.4, 200, 250, 4); face(yaw, 0); });
  after(81, () => { face(yaw, -45); track(-3, 0.3, 1.2, 7, 4); });
  [83, 84, 85].forEach(t => after(t, () => sound('note.bass', S.steve.location, 1)));
  after(85.6, () => { pulse(); unfx(live(), 'levitation'); });
  after(86, () => { face(back, 0); runPath([pt(U.moundC - 12), pt(U.moundC - 30)], 0.28); track(-5, 0.6, 0.5, 1.4); });
  for (let i = 0; i < 6; i++) after(86.8 + i * 0.3, () => {
    const s = S.steve.location, p = add(s, v((Math.random() - 0.5) * 9, 0, (Math.random() - 0.5) * 9));
    boom(p, 2.2); burst('minecraft:huge_explosion_emitter', p, 1, 0); shake(0.5, 0.45);
  });
  after(88.8, () => fade(0.8, 1.6, 0.6));
}
