// ISLAND OF SECRETS — PART 2: THE ESCAPE (about 87 s). Starts where part 1 ended: the guardian is awake.
// 1 the standoff, he takes the crystal, the lights fail · 2 escape through the hall (a sonic boom shatters a pillar) ·
// 3 rocks seal the gate… and the warden blasts through · 4 chase through the jungle and the village ·
// 5 into the seaplane, the turn, the take-off under fire · 6 a beam of light from the hill — and an answer from the sea.
import { S, v, add, safe, cmd, dim, after, sec, TAG } from './core.js';
import { R, U, P, T, yawForward, yawRight, LAMP_OFF, LAMP_WAVES, chamberDark, chamberGlow, fillNow, hillTop, hillBeaconOn, seaBeaconOn, SEA_BEACON } from './world.js';
import { spawnSteve, runPath, stop, face, stagger, anim, hold, ride } from './actor.js';
import { track, panFrom, shake, fade, shot, rel } from './camera.js';
import { spawnPlane, spin, seat, flyPlane, planePos } from './plane.js';
import { walk, plant, lookAt, clearMovers } from './mover.js';

export const LENGTH2 = 87;

/** Beats for the edit (nothing is written on screen in-game). */
export const BEATS2 = [
  [0.3, 'The guardian is awake.'], [4.6, 'He takes the crystal.'], [8, 'Run.'], [10.5, 'Sonic boom!'], [15.2, 'The gate collapses…'],
  [19, '…not for long.'], [20.2, 'The chase.'], [26.6, 'It destroys a house.'], [38, 'Into the plane.'], [44.5, 'Shot at the lagoon.'],
  [55.5, 'Take-off.'], [62, 'A beam from the island.'], [76, 'Something answers from the sea.'], [82.5, 'To be continued…'],
];

function sound(id, pos, volume = 1) { safe(() => dim().playSound(id, pos || S.steve.location, { volume })); }
function particle(id, pos) { safe(() => dim().spawnParticle(id, pos)); }
function burst(id, c, n, r) { for (let i = 0; i < n; i++) particle(id, add(c, v((Math.random() - 0.5) * r * 2, Math.random() * r, (Math.random() - 0.5) * r * 2))); }
function boom(pos, radius) { safe(() => dim().createExplosion(pos, radius, { breaksBlocks: true, causesFire: false })); }
const pt = (u, w = 0) => { const p = P(u + 0.5, w + 0.5, 0); return { x: p.x, z: p.z }; };
const head = () => add(S.steve.location, v(0, 1.6, 0));
function timeRamp(from, to, t0, seconds) {
  const steps = Math.round(seconds * 2);
  for (let i = 0; i <= steps; i++) after(t0 + i / 2 + 0.05, () => cmd(`time set ${Math.round(from + (to - from) * i / steps)}`));
}
/** The warden's sonic boom: a line of rings from its chest to the target, then the hit. */
function sonicBoom(from, to, hit) {
  sound('mob.warden.sonic_charge', from, 1);
  after(0.9, () => {
    for (let i = 1; i <= 8; i++) particle('minecraft:sonic_explosion', v(from.x + (to.x - from.x) * i / 8, from.y + (to.y - from.y) * i / 8, from.z + (to.z - from.z) * i / 8));
    sound('mob.warden.sonic_boom', from, 1); shake(0.8, 0.35);
    if (hit) hit();
  });
}

export function play2() {
  const SW = R.SW, GY = R.GY, yawF = yawForward(), yawR = yawRight();
  cmd('weather clear'); cmd('time set 12300'); timeRamp(12300, 13900, 0, 80);
  cmd(`fog @a push ${R.makeSea ? 'fi:mist' : 'fi:haze'} fi_ep1`);

  // the set as part 1 left it
  spawnPlane([[0, U.plane + 0.5, 0.5, 0]]); spin(false);
  const crystal = safe(() => dim().spawnEntity('minecraft:ender_crystal', P(U.pedestal + 0.5, 0.5, GY - 1)));
  if (crystal) safe(() => crystal.addTag(TAG));
  const warden = safe(() => dim().spawnEntity('minecraft:warden', P(U.pit + 0.5, 0.5, GY - 3)));
  if (warden) {
    safe(() => warden.addTag(TAG));
    safe(() => warden.addEffect('slowness', sec(120), { amplifier: 255, showParticles: false }));
    plant(warden, P(U.pit + 0.5, 0.5, GY - 3), yawF);
  }
  const W = () => (warden && warden.isValid ? warden.location : P(U.pit + 0.5, 0.5, GY - 3));
  spawnSteve(T(248, 0), yawF + 180); face(yawF + 180, 0); hold('torch');

  // ================= 1. THE STANDOFF (0 – 8) =================
  shot(() => ({ pos: P(250.6, -2.0, GY - 0.2), look: add(W(), v(0, 2.2, 0)) }));
  after(0.3, () => { sound('mob.warden.roar', W(), 1); shake(1.4, 0.4); safe(() => S.player.addEffect('darkness', sec(3), { amplifier: 0, showParticles: false })); anim('animation.fi_explorer.brace'); });
  for (let i = 0; i < 4; i++) after(1.6 + i * 0.8, () => sound('mob.warden.heartbeat', W(), 0.9));
  // he turns, and takes the crystal
  after(3.3, () => face(yawF, -10));
  after(3.5, () => shot(() => ({ pos: P(248.2, 5.2, GY + 0.2), look: P(249.4, 0.5, GY - 0.6) })));
  after(4.0, () => anim('animation.fi_explorer.reach'));
  after(4.6, () => {
    const c = P(U.pedestal + 0.5, 0.5, GY);
    burst('minecraft:totem_particle', c, 24, 1.5); sound('random.levelup', c, 0.8);
    if (crystal && crystal.isValid) safe(() => crystal.remove());
    hold('nether_star');
  });
  // the hall's power fails: the lights flicker
  const off = () => { for (const w of LAMP_OFF) for (const c of w) cmd(c); for (const c of chamberDark()) cmd(c); };
  const on = () => { for (const w of LAMP_WAVES) for (const c of w) cmd(c); for (const c of chamberGlow()) cmd(c); };
  after(5.8, () => { off(); sound('beacon.deactivate', P(U.pedestal, 0.5, GY), 1); });
  after(6.2, on); after(6.6, off); after(6.9, on);
  after(6.6, () => { sound('mob.warden.roar', W(), 1); shake(1, 0.3); });
  if (warden) after(5, () => lookAt(warden, S.steve.location));

  // ================= 2. ESCAPE THROUGH THE HALL (8 – 15) =================
  after(7.6, () => face(yawF + 90, 0));
  after(8.0, () => runPath([pt(245, 5), pt(239, 5), pt(238, 2), pt(237, 0), pt(230, 0), pt(223, 0), pt(214, 0)], 0.24, () => face(yawF, 0)));
  // wide, from high in the back corner
  after(7.4, () => shot(() => ({ pos: P(261.5, 11.5, GY + 8.5), look: P(240, 2, GY - 2) })));
  if (warden) after(8.4, () => lookAt(warden, S.steve.location));
  after(9.6, () => sonicBoom(add(W(), v(0, 1.8, 0)), P(236.5, 8.5, GY - 1), () => {
    boom(P(236.5, 8.5, GY - 1), 2.2);
    for (const c of fillNow(236, 236, 8, 8, GY - 2, GY + 2, 'air destroy')) cmd(c);
    stagger(0.3, v(-R.r.x * 0.3, 0.15, -R.r.z * 0.3));
  }));
  // the warden follows: up the stairs, into the corridor
  if (warden) after(11.6, () => walk(warden, [T(237, 0), T(233, 0), T(230, 0), T(228, 0), T(224, 0)].map(p => v(p.x, p.y, p.z)), 0.15));
  // into the corridor, from outside the gate
  after(12, () => shot(() => ({ pos: P(217.5, 1.5, GY + 2.4), look: head() })));

  // ================= 3. THE GATE (15 – 20) =================
  after(14.8, () => panFromLook(P(210.5, -6.5, GY + 2.5), P(222, 0.5, GY + 3)));
  after(15.2, () => {
    // rocks come down over the doorway
    for (const c of fillNow(U.gate, U.gate, -2, 2, GY + 4, GY + 7, 'gravel')) cmd(c);
    for (const c of fillNow(U.gate - 1, U.gate - 1, -2, 2, GY + 6, GY + 9, 'gravel')) cmd(c);
    for (const c of fillNow(U.gate, U.gate, -2, 2, GY + 1, GY + 3, 'cobblestone')) cmd(c);
    burst('minecraft:basic_smoke_particle', P(U.gate - 1, 0.5, GY + 3), 30, 3);
    sound('dig.gravel', P(U.gate, 0.5, GY + 3), 1); sound('random.explode', P(U.gate, 0.5, GY + 3), 0.4); shake(1.2, 0.3);
  });
  after(16.4, () => face(yawF, 0));
  after(17.6, () => { sound('mob.warden.angry', P(U.gate + 2, 0.5, GY + 2), 1); shake(0.5, 0.2); });
  after(19.0, () => {
    boom(P(U.gate + 0.5, 0.5, GY + 2.5), 3);
    for (const c of fillNow(U.gate - 1, U.gate, -2, 2, GY + 1, GY + 9, 'air destroy')) cmd(c);
    sound('mob.warden.roar', P(U.gate, 0.5, GY + 2), 1); shake(1.4, 0.5);
    stagger(0.6, v(-R.f.x * 0.5, 0.3, -R.f.z * 0.5)); anim('animation.fi_explorer.brace');
  });

  // ================= 4. THE CHASE (20 – 38) =================
  const back = [pt(205, 0), pt(196, 0), pt(181, 0), pt(166, 0), pt(150, 0), pt(140, 0), pt(137, -3), pt(135, -3), pt(126, -3)];
  after(20.2, () => { face(yawF + 180); runPath(back, 0.26); });
  if (warden) after(19.3, () => walk(warden, [T(218, 0), T(205, 0), T(196, 0), T(181, 0), T(166, 0), T(150, 0), T(140, 0),
    P(137.5, -2.5, SW + 2), P(135.5, -2.5, SW + 2), P(129.5, -2.5, SW + 2)].map(p => v(p.x, p.y, p.z)), 0.23));
  // in front of him, the warden behind
  after(20.2, () => track(-4.6, 1.4, 1.2, 1.4));
  // high over the village: a sonic boom smashes a house
  after(24.3, () => panFrom(P(186, -15, GY + 13), 1));
  after(25.7, () => sonicBoom(add(W(), v(0, 1.8, 0)), P(182.5, 10.5, GY + 2), () => { boom(P(182.5, 10.5, GY + 2), 3); burst('minecraft:basic_smoke_particle', P(182.5, 10.5, GY + 2), 20, 3); }));
  // from behind the warden's head
  after(28.6, () => shot(() => ({ pos: add(W(), add(v(0, 3.3, 0), rel(2.2, 0, 0.8))), look: head() })));
  // the beach and the jetty
  after(32, () => panFrom(P(131.5, 4.5, SW + 3), 1.2));

  // ================= 5. INTO THE PLANE, TAKE-OFF (38 – 59) =================
  after(37.6, () => panFrom(P(124.5, 8.5, SW + 2.8), 1));
  after(38.0, () => { stop(); face(yawR); stagger(0.6, v(R.r.x * 0.55, 0.45, R.r.z * 0.55)); });
  after(38.55, () => ride(seat));
  after(39.3, () => spin(true));
  after(40, () => flyPlane([[0, 124.5, 0.5, 0], [2.5, 122, 4.5, 0], [5, 117, 7, 0], [7.5, 111, 4.5, 0], [10, 104, 0.5, 0], [13, 92, 0.5, 0.2],
    [15.5, 80, 0.5, 3], [18, 64, 0.5, 10], [23, 20, 0.5, 24], [33, -15, 0.5, 30], [45, -60, 0.5, 34], [60, -120, 0.5, 38]]));
  if (warden) after(42.0, () => { lookAt(warden, planePos()); sound('mob.warden.roar', W(), 1); shake(0.8, 0.25); });
  // the guardian on the jetty, the plane turning away
  after(41.5, () => shot(() => ({ pos: P(137, -0.5, SW + 5), look: add(planePos(), v(0, 1, 0)) })));
  after(43.6, () => sonicBoom(add(W(), v(0, 1.8, 0)), P(116.5, 3.5, SW + 0.6), () => {
    burst('minecraft:water_splash_particle', P(116.5, 3.5, SW + 1), 40, 2.5); sound('random.splash', P(116.5, 3.5, SW + 1), 1);
  }));
  after(45.5, () => track(0, 1.2, 7, 0.8));
  after(49, () => shot(() => { const s = S.steve.location; return { pos: add(s, rel(10, 3, 2.5)), look: add(s, rel(-12, 0.5, 0)) }; }));
  after(54, () => panFrom(P(80, -9, SW + 2.5), 0.5));
  // out of the lens from here on (it would dig back down into the ground on its own after a minute)
  if (warden) after(53.9, () => { clearMovers(); safe(() => warden.remove()); });
  after(55.4, () => { const c = S.steve.location; burst('minecraft:water_splash_particle', add(c, v(0, -1, 0)), 20, 2); sound('random.splash', c, 0.8); });

  // ================= 6. THE BEAMS (59 – 87) =================
  // he looks back at the island; on the hilltop the beacon wakes
  after(59, () => shot(() => { const s = S.steve.location; return { pos: add(s, rel(-6.5, 4.6, 2.6)), look: add(s, rel(30, -9, 0)) }; }));
  after(59.5, () => { for (const c of hillBeaconOn()) cmd(c); sound('beacon.activate', P(U.hill, 0.5, hillTop() + 2), 1); });
  // the island from the sea: a beam of light stands over the hill
  after(64, () => { const top = hillTop(); panFromLook(P(196, -46, top + 4), P(U.hill, 0.5, top + 14)); });
  after(65.2, () => { safe(() => dim().spawnEntity('minecraft:lightning_bolt', P(U.hill + 6, 6, hillTop() + 1))); sound('ambient.weather.thunder', P(U.hill, 0, hillTop()), 1); });
  after(70, () => { for (const c of seaBeaconOn()) cmd(c); });
  // his face
  after(71, () => shot(() => ({ pos: add(S.steve.location, rel(-2.2, 3.1, 0.7)), look: head() })));
  // ahead, out at sea: a purple beam answers
  after(75.5, () => shot(() => { const s = S.steve.location; return { pos: add(s, rel(7, 4, -3)), look: P(SEA_BEACON.u, SEA_BEACON.w, SW + 22) }; }));
  after(76.5, () => sound('beacon.activate', P(SEA_BEACON.u, SEA_BEACON.w, SW + 5), 1));
  after(80.2, () => sound('mob.warden.roar', S.steve.location, 0.35));
  after(82.5, () => fade(0.15, 4, 0.4));
}

function panFromLook(pos, look) { shot(() => ({ pos, look })); }
