// THE LAST SURVIVOR — EPISODE 1 (about 91 s). Times are seconds from the end of the black preparation.
// One night, one survivor, wave after wave: forest ambush, creepers, rooftop archers, surrounded,
// a collapsing bridge, a ravager in the dark, the final attack on the summit — and the sunrise.
import { S, v, add, safe, cmd, dim, after, sec, TAG } from './core.js';
import { R, U, P, T, B, yawForward, moundH, trailY } from './world.js';
import { spawnSteve, runPath, stop, face, stagger, jump, sidestep, anim, climb, punch, nearestEnemy } from './actor.js';
import { track, trackMove, dolly, panFrom, orbit, orbitSteve, shake, fade, shot, rel } from './camera.js';

export const LENGTH = 91;

/** Narration and chapter cards for the edit (the cards are also shown in-game as titles). */
export const BEATS = [
  [0, 'THE LAST SURVIVOR', 'They said nobody survived the first night. They were almost right.'],
  [1.5, 'PART 1 — THE FOREST', 'They came out of the trees. All of them.'],
  [10, 'CREEPER! LOOK BEHIND YOU!', 'Then I heard it. That hiss.'],
  [20, 'ARCHERS ON THE ROOFTOPS', 'The village was no safer. Arrows from every roof.'],
  [32, 'SECOND WAVE — SURROUNDED', 'Second wave. Eight of them. One of me.'],
  [41, 'THE BRIDGE', 'The only way out was across the gorge.'],
  [49, 'SOMETHING IS COMING…', 'And then the ground started shaking.'],
  [62, 'FINAL ATTACK — SURVIVE', 'The last attack. Everything they had left.'],
  [78, '…', 'And then… the sun came up.'],
  [85, 'TO BE CONTINUED…', 'Episode 2 — The Cave.'],
];

// ---------- helpers ----------
const SOFTB = /air|short_grass|tall_grass|fern|flower|vine|snow_layer|sapling|bush|carpet|torch|lantern|web|leaves|ladder|fence|water|lava/;
const isSoft = p => { const b = safe(() => dim().getBlock(v(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)))); return !b || SOFTB.test(b.typeId); };
/** Put a spawn point on the nearest real floor (never inside a block, never in mid-air). */
function onFloor(pos) {
  for (let dy = 3; dy >= -14; dy--) {
    const p = v(pos.x, Math.floor(pos.y) + dy, pos.z);
    if (!isSoft(v(p.x, p.y - 1, p.z)) && isSoft(p) && isSoft(v(p.x, p.y + 1, p.z))) return v(pos.x, p.y + 0.05, pos.z);
  }
  return pos;
}
function enemy(id, pos, { speed = 0, still = false, burn = false, air = false } = {}) {
  const at = air ? pos : onFloor(pos);
  const e = safe(() => dim().spawnEntity(`minecraft:${id}`, at));
  if (!e) return undefined;
  safe(() => e.addTag(TAG));
  if (!burn) safe(() => e.addEffect('fire_resistance', sec(600), { amplifier: 0, showParticles: false }));
  if (speed) safe(() => e.addEffect('speed', sec(600), { amplifier: speed, showParticles: false }));
  if (still) safe(() => e.addEffect('slowness', sec(600), { amplifier: 10, showParticles: false }));
  S.enemies.push(e);
  return e;
}
const live = () => S.enemies.filter(e => e.isValid);
function unfx(targets, ...ids) { for (const e of targets) if (e && e.isValid) for (const id of ids) safe(() => e.removeEffect(id)); }
function sound(id, pos, volume = 1) { safe(() => dim().playSound(id, pos || S.steve.location, { volume })); }
function particle(id, pos) { safe(() => dim().spawnParticle(id, pos)); }
function burst(id, c, n, r) { for (let i = 0; i < n; i++) particle(id, add(c, v((Math.random() - 0.5) * r * 2, Math.random() * r, (Math.random() - 0.5) * r * 2))); }
function boom(pos, radius, breaks = true) { safe(() => dim().createExplosion(pos, radius, { breaksBlocks: breaks, causesFire: false })); }
function lightning(pos) { safe(() => dim().spawnEntity('minecraft:lightning_bolt', pos)); }
/** Chapter card. Durations in seconds. */
function card(title, subtitle, stay = 2.2) {
  safe(() => S.player.onScreenDisplay.setTitle(title, { fadeInDuration: 5, stayDuration: Math.round(stay * 20), fadeOutDuration: 10, subtitle }));
}
function timeRamp(from, to, seconds) {
  const steps = Math.round(seconds * 10);
  for (let i = 0; i <= steps; i++) after(i / 10 + 0.05, () => cmd(`time set ${Math.round(from + (to - from) * i / steps)}`));
}
const pt = (u, w = 0) => { const p = T(u, w); return { x: p.x, z: p.z }; };
const trailPts = (u0, u1, step = 6, wiggle = 0) => {
  const pts = [];
  for (let u = u0; u <= u1; u += step) pts.push(pt(u, wiggle ? Math.round(Math.sin(u * 0.7) * wiggle) : 0));
  pts.push(pt(u1));
  return pts;
};
/** On a camera cut: if Steve fell behind (or ahead) of the script, put him where the next beat needs him. */
function ensureAt(pos, tol = 6) {
  const s = S.steve;
  if (!s || !s.isValid) return;
  if (Math.hypot(s.location.x - pos.x, s.location.z - pos.z) > tol) safe(() => { s.teleport(pos); s.clearVelocity(); });
}
const steveRel = (fwd, up, side) => add(S.steve.location, rel(fwd, up, side));

export function play() {
  const L = R.L, Lr = R.Lr, Ls = R.Ls, yaw = yawForward(), back = yaw + 180;

  // ================= 0–10  PART 1: THE FOREST =================
  cmd('weather thunder'); cmd('time set 18000');
  cmd('fog @a push gv:storm ls_ep1');
  spawnSteve(T(-2), yaw);
  for (let i = 0; i < 4; i++) enemy('zombie', T(-10 - i * 1.7, (i % 3) - 1), { speed: 3 });
  runPath(trailPts(0, 56, 6, 1), 0.26);
  card('§cTHE LAST SURVIVOR', '§7Episode 1', 2.6);
  // crane down from the treetops onto the running survivor
  dolly(T(6, 4, 16), T(0, 0, 0), T(9, 1, 1.2), T(0, 0, 1.3), 3);
  after(1.4, () => {
    for (const [u, w] of [[14, -8], [16, 8], [21, -9], [23, 9], [28, 8]]) enemy(u === 23 ? 'husk' : 'zombie', T(u, w), { speed: 1 });
    enemy('spider', T(25, -6, 5), { speed: 1, air: true });
    sound('mob.zombie.say', T(16, 8)); sound('mob.spider.say', T(25, -6));
  });
  after(3.1, () => track(4.5, 0.5, 0.6, 1.4));
  after(4.6, () => { punch(nearestEnemy(4)); shake(0.25, 0.25); });
  after(5.0, () => trackMove([0.4, 1.4, 3.6], [-2.5, 1.8, 3.6], 2.4));
  after(6.1, () => sidestep(-0.5));
  after(6.9, () => { punch(nearestEnemy(4)); shake(0.25, 0.25); });
  after(7.2, () => lightning(T(30, -7)));
  after(8.0, () => panFrom(T(42, -6, 0.8), 1.1));

  // ================= 10–20  CREEPER! LOOK BEHIND YOU! =================
  const creepers = [];
  after(9.6, () => {
    for (const side of [-1.6, 1.6]) creepers.push(enemy('creeper', steveRel(-4.5, 0.2, side), { speed: 2 }));
    sound('random.fuse', steveRel(-4, 0, 0), 0.6);
  });
  after(10, () => { card(' ', '§4CREEPER! LOOK BEHIND YOU!', 1.8); stop(); face(back, 10); anim('animation.gv_steve.brace'); track(1.7, 1.55, 0.5, 1.6); });
  after(10.9, () => { for (const c of creepers) if (c && c.isValid) safe(() => c.triggerEvent('minecraft:start_exploding_forced')); track(-1.8, 1.4, -0.3, 1.2, -3); });
  after(11.5, () => { face(yaw, 0); runPath(trailPts(60, U.villageA + 4, 6), 0.3); track(5, 0.6, -0.8, 1.3); });
  after(12.3, () => {
    for (const c of creepers) if (c && c.isValid) { const p = c.location; boom(p, 3.4); burst('minecraft:huge_explosion_emitter', p, 1, 0); safe(() => c.remove()); }
    // the blast tears through the trees on both sides
    for (const w of [-6, 6]) { const p = add(steveRel(-6, 4, 0), rel(0, 0, w)); boom(p, 3); burst('minecraft:large_explosion', p, 2, 1); }
    shake(1.2, 0.6); stagger(0.8, add(rel(0.75, 0, 0), v(0, 0.55, 0)));
  });
  after(12.6, () => panFrom(add(steveRel(3, 1, -7), v(0, 0, 0)), 1.2));
  after(14.5, () => trackMove([-6, 4, 1.5], [-4, 1.6, 1], 2.5));
  after(17.0, () => lightning(T(70, 7)));
  after(17.5, () => track(3.5, 0.4, -1.2, 1.5));
  after(18.2, () => {
    enemy('skeleton', P(102.5, -8.5, L + 6), { still: true }); enemy('skeleton', P(124.5, -8.5, L + 6), { still: true });
    enemy('skeleton', P(93.5, 7.5, L + 6), { still: true });
    for (const [u, w] of [[97, 1], [101, -1], [104, 1], [108, 0]]) enemy(u === 108 ? 'husk' : 'zombie', T(u, w), { speed: 1 });
    enemy('creeper', P(113.5, 8.5, L), { still: true });
  });

  // ================= 20–32  ARCHERS ON THE ROOFTOPS =================
  after(19.8, () => { ensureAt(T(U.villageA + 1), 8); card(' ', '§eARCHERS ON THE ROOFTOPS', 1.8); panFrom(T(99, -10, 8), 1); });
  after(21.3, () => { runPath([pt(96)], 0.24); track(-4.5, 1.8, 1.2); });
  after(22.4, () => { punch(nearestEnemy(6)); track(0.5, 1.5, 3); shake(0.2, 0.2); });
  after(23.2, () => sidestep(0.55));
  after(23.8, () => { punch(nearestEnemy(6)); shake(0.2, 0.2); });
  after(24.6, () => { punch(nearestEnemy(6)); shake(0.2, 0.2); });
  after(25.2, () => { runPath(trailPts(98, U.villageB, 6), 0.26); panFrom(T(108, -6, 2), 1.4); });
  for (let i = 0; i < 7; i++) after(25.8 + i * 0.22, () => {
    const p = P(110.5 + i, 7.5, L + 1 + (i % 3)); boom(p, 2.4); burst('minecraft:large_explosion', p, 2, 1);
    if (i === 3) shake(0.9, 0.45);
  });
  after(27.6, () => track(4.5, 0.8, 0.8));
  after(29.5, () => trackMove([-5, 2.5, -2], [-3, 1.5, 2], 2.5));

  // ================= 32–41  SECOND WAVE — SURROUNDED =================
  const ringC = 146;
  after(30.8, () => runPath([pt(ringC)], 0.27));
  after(31.6, () => {
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2, u = ringC + Math.cos(a) * 10, w = Math.sin(a) * 9;
      enemy('zombie', P(u + 0.5, w + 0.5, trailY(ringC) + 0.1), { speed: 1 });
    }
    enemy('witch', P(ringC + 12.5, 0.5, trailY(ringC + 12) + 0.1));
    sound('mob.zombie.say', T(ringC));
  });
  after(32.4, () => { ensureAt(T(ringC), 5); card(' ', '§6SECOND WAVE — SURROUNDED!', 2); orbitSteve(6, 2.2, 180, 470, 7); });
  after(33.0, () => { stop(); face(yaw + 90, 0); anim('animation.gv_steve.brace'); });
  after(34.4, () => { punch(nearestEnemy(5)); shake(0.25, 0.25); });
  after(35.3, () => lightning(T(ringC + 4, -8)));
  after(35.6, () => { punch(nearestEnemy(5)); shake(0.25, 0.25); });
  after(36.4, () => sidestep(-0.55));
  after(37.0, () => { punch(nearestEnemy(5)); shake(0.25, 0.25); });
  after(37.8, () => { punch(nearestEnemy(5)); });
  after(38.2, () => dolly(T(ringC - 6, 6, 3), T(ringC, 0, 1), T(ringC - 2, 2, 16), T(ringC + 2, 0, 0), 2.2));
  after(39.6, () => { punch(nearestEnemy(5)); runPath([pt(U.ravineA - 2)], 0.28); track(-4, 1.4, 1.2); });

  // ================= 41–49  THE BRIDGE =================
  after(41.2, () => {
    ensureAt(T(U.ravineA - 2), 2); card(' ', '§fTHE BRIDGE', 1.4); face(yaw, 0); track(-5, 1.6, 0.8);
    // jump where the deck ends, whatever the exact timing turned out to be
    runPath([pt(U.ravineB - 4)], 0.24, () => {
      jump(0.58, 0.52); anim('animation.gv_steve.brace'); track(0.5, 0.8, 3.5);
      after(0.3, () => { boom(P(U.ravineB - 5.5, 0.5, Lr), 2.6, false); shake(1.0, 0.5); });
      runPath([pt(U.ravineB + 4)], 0.22);
    });
  });
  // the deck blows apart right behind Steve (paced by where he really is, so it never catches him)
  let deckU = U.ravineA;
  for (let k = 0; k < 40; k++) after(41.9 + k * 0.2, () => {
    const l = S.steve.location, su = (l.x - R.o.x) * R.f.x + (l.z - R.o.z) * R.f.z;
    if (deckU > U.ravineB - 3 || deckU > su - 3.2) return;
    const p = P(deckU + 0.5, 0.5, Lr - 1); boom(p, 1.6); sound('dig.wood', p, 1); burst('minecraft:large_explosion', p, 1, 0.5);
    deckU += 1;
  });
  after(42.8, () => panFrom(P(160.5, 7, Lr - 12), 1));
  after(45.8, () => panFrom(T(U.ravineB + 8, 5, 2), 1.2));
  after(46.6, () => { face(back, 5); track(-1.9, 1.5, 0.3, 1.6); });
  after(47.4, () => lightning(P(U.ravineA - 3.5, 2.5, Lr)));

  // ================= 49–62  SOMETHING IS COMING… (ravager) → the cave =================
  let ravager;
  after(48.4, () => {
    ravager = enemy('ravager', T(198, 0), { speed: 0 });
    for (const w of [-6, 6]) enemy('enderman', T(190, w));
    /** @type {[number, number, string][]} */
    const cave = [[176, -4, 'spider'], [182, 4, 'spider'], [177, 3, 'zombie'], [181, -3, 'zombie'], [183, -5, 'zombie']];
    for (const [u, w, id] of cave) enemy(id, P(u + 0.5, w + 0.5, Lr - 15), { speed: 1 });
  });
  after(49.2, () => { face(yaw, 0); card(' ', '§5SOMETHING IS COMING…', 2); sound('mob.ravager.roar', T(196), 1); sound('mob.endermen.scream', T(190, 6), 1); shake(1.2, 0.2); panFrom(T(176, 3, 0.4), 1.4); });
  after(51.0, () => { if (ravager && ravager.isValid) track(-2.2, 1.6, 0.8, 1.6, 4); runPath([pt(179.4)], 0.2); });
  // the ravager charges; Steve dives aside at the last moment
  after(51.2, () => {
    if (!ravager || !ravager.isValid) return;
    const r = ravager.location, st = S.steve.location, d = Math.hypot(st.x - r.x, st.z - r.z) || 1;
    if (d > 14) safe(() => ravager.teleport(add(st, rel(9, 0.2, 0))));
    const r2 = ravager.location, d2 = Math.hypot(st.x - r2.x, st.z - r2.z) || 1;
    safe(() => ravager.applyImpulse(v((st.x - r2.x) / d2 * 1.6, 0.25, (st.z - r2.z) / d2 * 1.6)));
    sound('mob.ravager.roar', r2, 1);
  });
  after(51.8, () => { anim('animation.gv_steve.brace'); sidestep(0.45); shake(0.8, 0.45); });
  after(52.4, () => {
    cmd(`fill ${[B(178, -1, Lr - 3), B(180, 1, Lr - 1)].map(p => `${Math.floor(p.x)} ${p.y} ${Math.floor(p.z)}`).join(' ')} air`);
    burst('minecraft:large_explosion', T(179), 4, 1.5); sound('random.explode'); shake(0.6, 0.4);
    ensureAt(T(179.4), 1.5);
    shot(() => ({ pos: P(179.5, 0.5, Lr + 9), look: S.steve.location }));
  });
  after(53.7, () => panFrom(P(175.5, -5.5, Lr - 14), 1));
  after(54.3, () => { shake(0.5, 0.4); anim('animation.gv_steve.brace'); });
  after(55.4, () => {
    const ladder = pt(U.caveB);
    runPath([ladder], 0.22, () => { face(yaw, -20); climb(Lr + 0.2, () => runPath([pt(192)], 0.24), ladder); track(-2.2, 0.5, 1.6, 1.2); });
    trackMove([-5, 1, -2], [-2.5, 0.8, 2], 2);
  });
  after(55.9, () => { punch(nearestEnemy(3)); });
  after(60.4, () => panFrom(T(190, 2, 1), 1));

  // ================= 62–78  FINAL ATTACK — SURVIVE =================
  after(60, () => {
    const c = U.moundC;
    const ring = (n, r0, id, opts) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.3; const u = c + Math.cos(a) * (r0 + (i % 3)); const w = Math.sin(a) * (r0 + (i % 3)); enemy(id, P(u + 0.5, w + 0.5, Ls + moundH(Math.round(u), Math.round(w)) + 0.2), opts); } };
    ring(10, 11, 'zombie', { speed: 1, burn: true }); ring(3, 15, 'skeleton', { still: true, burn: true }); ring(3, 8, 'creeper', { still: true });
  });
  after(62, () => { ensureAt(T(192), 6); card(' ', '§cFINAL ATTACK — SURVIVE!', 2); runPath(trailPts(194, U.moundC - 4, 5), 0.25); track(-8, 5, 3, 1, 6); });
  // lightning hunts the horde: each strike lands on one of the attackers
  [63, 65, 66.5, 69.5, 71, 73.5, 75.5].forEach((t, i) => after(t, () => {
    const targets = live().filter(e => e.typeId !== 'minecraft:creeper' && Math.hypot(e.location.x - S.steve.location.x, e.location.z - S.steve.location.z) > 3.5);
    const e = targets[(i * 3) % Math.max(1, targets.length)];
    lightning(e ? e.location : T(U.moundC + ((i * 7) % 13) - 6, ((i * 5) % 11) - 5, moundH(U.moundC, 0)));
  }));
  after(64.5, () => track(5, 0.4, -1));
  after(66.5, () => orbit(T(U.moundC), 22, 9, -60, 10, 3));
  after(69.2, () => { punch(nearestEnemy(7)); track(0.3, 1.4, 3.2); shake(0.25, 0.25); });
  after(70.4, () => { punch(nearestEnemy(7)); shake(0.25, 0.25); });
  after(71.0, () => sidestep(0.5));
  after(71.6, () => { punch(nearestEnemy(7)); shake(0.25, 0.25); });
  after(72.5, () => panFrom(T(U.moundC - 10, -3, 0.2), 1.5));
  after(73.0, () => { punch(nearestEnemy(7)); });
  after(74, () => panFrom(T(U.moundC - 26, -14, 14), 4));
  after(75, () => {
    for (const e of live()) if (e.typeId === 'minecraft:creeper') { const p = e.location; boom(p, 3, false); burst('minecraft:huge_explosion_emitter', p, 1, 0); safe(() => e.remove()); }
    const top = T(U.moundC, 0, 9); boom(top, 3.2); burst('minecraft:large_explosion', top, 4, 2); shake(1.2, 0.6);
  });
  after(76.2, () => { track(1.8, 1.5, 0.4, 1.6); punch(nearestEnemy(7)); });
  // last stand: a shockwave throws the horde back
  after(77.3, () => {
    ensureAt(T(U.moundC - 4, 0, 1), 6);
    anim('animation.gv_steve.swing'); boom(add(S.steve.location, v(0, 0.5, 0)), 4, false);
    for (const e of live()) {
      const s = S.steve.location, d = Math.hypot(e.location.x - s.x, e.location.z - s.z) || 1;
      if (d < 14) safe(() => e.applyImpulse(v((e.location.x - s.x) / d * 1.3, 0.35, (e.location.z - s.z) / d * 1.3)));
    }
    shake(1.4, 0.7); orbitSteve(5, 1.2, 200, 240, 2);
  });

  // ================= 78–91  SUNRISE → TO BE CONTINUED =================
  after(78.5, () => { cmd('weather clear'); cmd('fog @a remove ls_ep1'); timeRamp(18000, 24800, 4); face(yaw, 0); trackMove([-3, 1.4, 2.5], [-4.5, 2.2, 3.5], 4); });
  after(80, () => { unfx(live(), 'fire_resistance'); });
  after(82.5, () => { face(yaw, -10); orbitSteve(4.5, 1.4, 120, 220, 4); });
  after(85, () => { card('§cTO BE CONTINUED…', '§eEPISODE 2 — THE CAVE', 4); dolly(steveRel(-3, 1.6, 1), steveRel(0, 1.5, 0), steveRel(-12, 14, 6), steveRel(8, 0, 0), 5); });
  after(89.6, () => fade(0.8, 1.2, 0.4));
}
