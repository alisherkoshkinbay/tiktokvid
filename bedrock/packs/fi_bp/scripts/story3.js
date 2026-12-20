// THE WARDEN'S ISLAND — PART 3: THE SUNKEN GATE (about 91 s). Night, out at sea, towards the purple beam.
// 1 the night flight · 2 landing at the ring in the sea · 3 the crystal in the beacon: the sea inside the ring drains away ·
// 4 down the spiral stair to a sealed door · 5 the warden has followed: the bridge falls, the sea pours back in ·
// 6 into the tunnel, the door shuts behind him, and the lights go on, deeper down.
import { S, v, add, safe, cmd, dim, after, sec, TAG } from './core.js';
import { R, P, yawForward, yawRight } from './world.js';
import { C3, floorY, PILLARS, POURS, drainLayer, glassCyan, pillarLight, doorOpen, doorShut, bridgeBreak, tunnelLamp, pour, polar, stairPath } from './world3.js';
import { spawnSteve, runPath, stop, face, stagger, anim, hold, ride, placeSteve } from './actor.js';
import { track, trackMove, panFrom, shake, fade, shot, rel } from './camera.js';
import { spawnPlane, spin, seat } from './plane.js';
import { plant, lookAt } from './mover.js';

export const LENGTH3 = 91;

/** Beats for the edit (nothing is written on screen in-game). */
export const BEATS3 = [
  [0.5, 'The purple beam.'], [10, 'A ring in the middle of the sea.'], [18.8, 'Landing.'], [29, 'An ancient gate under the waves.'],
  [43.6, 'The crystal goes in.'], [47, 'The sea drains away.'], [55, 'Down.'], [68, 'A sealed door.'], [70.4, 'It opens.'],
  [72.4, 'It followed him.'], [76, 'The bridge falls.'], [77, 'The sea comes back.'], [80, 'Run!'], [82.6, 'Shut.'], [85, 'Deeper…'],
];

function sound(id, pos, volume = 1) { safe(() => dim().playSound(id, pos || S.steve.location, { volume })); }
function particle(id, pos) { safe(() => dim().spawnParticle(id, pos)); }
function burst(id, c, n, r) { for (let i = 0; i < n; i++) particle(id, add(c, v((Math.random() - 0.5) * r * 2, Math.random() * r, (Math.random() - 0.5) * r * 2))); }
const pt = (u, w = 0) => { const p = P(u + 0.5, w + 0.5, 0); return { x: p.x, z: p.z }; };
const head = () => add(S.steve.location, v(0, 1.6, 0));
const run = list => { for (const c of list) cmd(c); };
function timeRamp(from, to, t0, seconds) {
  const steps = Math.round(seconds * 2);
  for (let i = 0; i <= steps; i++) after(t0 + i / 2 + 0.05, () => cmd(`time set ${Math.round(from + (to - from) * i / steps)}`));
}
function sonicBoom(from, to, hit) {
  sound('mob.warden.sonic_charge', from, 1);
  after(0.9, () => {
    for (let i = 1; i <= 10; i++) particle('minecraft:sonic_explosion', v(from.x + (to.x - from.x) * i / 10, from.y + (to.y - from.y) * i / 10, from.z + (to.z - from.z) * i / 10));
    sound('mob.warden.sonic_boom', from, 1); shake(0.9, 0.35);
    if (hit) hit();
  });
}

export function play3() {
  const SW = R.SW, F = floorY(), yawF = yawForward(), yawR = yawRight();
  cmd('weather clear'); cmd('time set 14000'); timeRamp(14000, 15500, 0, 88);
  cmd(`fog @a push ${R.makeSea ? 'fi:mist' : 'fi:haze'} fi_ep1`);

  // ================= 1. THE NIGHT FLIGHT (0 – 17) =================
  spawnPlane([[0, -40, 0.5, 24], [6, 14, 0.5, 23], [11, 58, 0.5, 16], [15, 86, 0.5, 5], [17.5, 100, 0.5, 1.4],
    [19, 108, 0.5, 0], [22, 117, 0.5, 0], [25, 122, 0.5, 0], [27, 124.5, 0.5, 0]]);
  spin(true);
  const s0 = seat();
  spawnSteve(s0.pos, yawF);
  ride(seat);
  hold('nether_star');
  // A: over his shoulder: far ahead, the purple beam stands out of the sea
  track(-3.8, 3.3, 1.0, 1.4, 16);
  after(0.4, () => sound('elytra.loop', S.steve.location, 0.5));
  // B: in front of the plane, low on its left, looking back at it
  after(5, () => trackMove([9, 1.4, -5], [7, 0.6, -4], 5, 0.4));
  after(7.2, () => { safe(() => dim().spawnEntity('minecraft:lightning_bolt', P(40, -30, SW + 1))); sound('ambient.weather.thunder', S.steve.location, 0.8); });
  // C: from the ring itself: the plane comes in under the beam
  after(10, () => shot(() => ({ pos: P(141.5, -9.5, SW + 4.2), look: add(S.steve.location, v(0, 0.6, 0)) })));
  after(12.6, () => sound('elytra.loop', S.steve.location, 0.4));
  // D: low over the water as it touches down
  after(14.6, () => panFrom(P(109, -9, SW + 2.4), 0.4));

  // ================= 2. LANDING AT THE RING (17 – 36) =================
  after(18.8, () => {
    const c = S.steve.location;
    for (const side of [-1.2, 1.2]) burst('minecraft:water_splash_particle', add(c, rel(-0.5, -1.2, side)), 14, 1.6);
    sound('random.splash', c, 1); shake(0.6, 0.25);
  });
  for (const t of [19.4, 20.2, 21.0, 22.0]) after(t, () => burst('minecraft:water_splash_particle', add(S.steve.location, rel(-1.5, -1.1, 0)), 8, 1.5));
  after(18, () => track(-10, 2.2, 3.5, 0.8, 6));
  // E: from the pier: it glides in and stops beside it
  after(22.5, () => panFrom(P(131.5, 8.5, SW + 3.8), 0.6));
  after(26, () => spin(false));
  after(27.6, () => face(yawR + 180));
  after(28.3, () => { stop(); stagger(0.7, v(-R.r.x * 0.75, 0.5, -R.r.z * 0.75)); });
  after(29.2, () => { face(yawF); runPath([pt(126, -3), pt(136, -3), pt(138, -1), pt(140, 0), pt(147, 0)], 0.14, () => face(yawF, -12)); });
  // F: on the ring, in front of him: he walks up the pier toward us, the ring and the beam behind us
  after(28.4, () => panFrom(P(138.5, -3.5, SW + 3.6), 1.4));
  // G: up and over: the whole ring, the bridge, the beam (crane from behind him)
  after(33, () => shot(t => {
    const k = Math.min(1, t / 6), s = S.steve.location;
    return { pos: add(s, rel(-5 - 3 * k, 2 + 10 * k * k * (3 - 2 * k), 2)), look: add(s, rel(12, 0.5 - 2 * k, 0)) };
  }));
  // H: low, beside the bridge: he walks to the beacon
  after(38.6, () => shot(() => ({ pos: P(143.5, 6.5, SW + 2.6), look: add(S.steve.location, v(0, 1.2, 0)) })));

  // ================= 3. THE CRYSTAL (41 – 54) =================
  // I: over his shoulder, the beam rising out of the beacon
  after(41.6, () => shot(() => ({ pos: add(S.steve.location, rel(-2.4, 2.2, -1.3)), look: P(C3.u + 0.5, C3.w + 0.5, SW + 4) })));
  after(42.8, () => anim('animation.fi_explorer.reach'));
  after(43.6, () => {
    hold('air');
    const b = P(C3.u + 0.5, C3.w + 0.5, SW + 1.5);
    burst('minecraft:totem_particle', b, 30, 1.2); sound('beacon.power', b, 1); sound('random.levelup', b, 0.7);
    run(glassCyan()); shake(0.6, 0.2);
  });
  after(44.2, () => anim('animation.fi_explorer.brace'));
  // J: high, circling: the pillars light one by one, the ring trembles
  after(44.8, () => shot(t => {
    const a = (200 + t * 9) * Math.PI / 180, c = P(C3.u + 0.5, C3.w + 0.5, SW);
    return { pos: add(c, rel(Math.cos(a) * 24, 13, Math.sin(a) * 24)), look: add(c, v(0, -2, 0)) };
  }));
  PILLARS.forEach((a, i) => after(45 + i * 0.25, () => { run(pillarLight(a)); sound('block.end_portal_frame.fill', P(C3.u, 0, SW + 4), 0.8); }));
  after(46.2, () => { sound('ambient.cave', P(C3.u, 0, SW), 1); shake(2.5, 0.2); });
  // the sea inside the ring drains away, top layer first
  for (let i = 0; i <= C3.DEPTH; i++) after(47 + i * 0.32, () => {
    run(drainLayer(SW - i));
    if (i % 3 === 0) { sound('random.splash', polar(8, i * 47, SW - i), 0.9); sound('bucket.fill_water', polar(6, i * 83, SW - i), 1); }
    for (let k = 0; k < 6; k++) particle('minecraft:water_splash_particle', polar(10.8, k * 60 + i * 13, SW - i + 0.5));
  });
  // K: straight down from above: the water level drops
  after(48.6, () => shot(() => ({ pos: P(C3.u - 6.5, C3.w + 0.5, SW + 30), look: P(C3.u + 1, C3.w + 0.5, SW - 12) })));
  // L: from the platform's edge, down the wall into the shaft
  after(52, () => shot(() => ({ pos: add(S.steve.location, rel(-1.2, 2.6, 2.4)), look: P(C3.u - 1, C3.w + 7.5, F + 2) })));

  // ================= 4. DOWN (54 – 70) =================
  after(54.5, () => { face(yawF + 180); runPath([pt(140, 0), ...stairPath()], 0.18, () => face(yawR, 5)); });
  after(54.5, () => track(-3.6, 2.0, 1.4, 1.2));
  // M: from across the shaft, mid-height: the stair winding down the wall
  after(58.5, () => shot(() => ({ pos: P(C3.u + 8.5, C3.w - 2.5, SW - 6), look: head() })));
  // N: from the bottom, looking up: him on the stair, the bridge and the beam above
  after(62.5, () => shot(() => ({ pos: polar(5.2, 120, F + 1.4), look: head() })));
  // O: behind him on the last steps, the sealed door ahead
  after(66.2, () => track(-3.2, 1.6, 1.2, 1.3));
  // P: low behind him, facing the door
  after(68.2, () => shot(() => ({ pos: polar(5.6, 70, F + 1.3), look: P(C3.u + 0.5, C3.DOOR_W, F + 2.5) })));
  after(69.9, () => anim('animation.fi_explorer.reach'));
  after(70.6, () => {
    run(doorOpen());
    sound('random.door_open', P(C3.u, C3.DOOR_W, F + 1), 1); sound('block.end_portal.spawn', P(C3.u, C3.DOOR_W, F + 1), 0.6); shake(1.2, 0.25);
    burst('minecraft:portal_reverse_particle', P(C3.u + 0.5, C3.DOOR_W + 1.5, F + 2), 40, 1.5);
  });

  // ================= 5. IT FOLLOWED HIM (72 – 82) =================
  const rim = P(C3.u + 12.5, C3.w + 0.5, SW + 1);
  let warden;
  after(72.2, () => {
    warden = safe(() => dim().spawnEntity('minecraft:warden', rim));
    if (warden) {
      safe(() => warden.addTag(TAG));
      safe(() => warden.addEffect('slowness', sec(60), { amplifier: 255, showParticles: false }));
      plant(warden, rim, yawF + 180); lookAt(warden, S.steve.location);
    }
    sound('mob.warden.roar', S.steve.location, 1); shake(1.4, 0.4);
    face(yawF, -35); anim('animation.fi_explorer.brace');
  });
  // Q: from the bottom, up at the rim: the guardian against the sky
  after(72.4, () => shot(() => ({ pos: polar(6, 20, F + 1.5), look: add(rim, v(0, 2, 0)) })));
  // R: the bridge goes: a sonic boom from the rim
  after(74.6, () => shot(() => ({ pos: polar(8, 240, SW - 7), look: P(C3.u - 7, C3.w + 0.5, SW) })));
  after(74.8, () => sonicBoom(add(rim, v(0, 1.8, 0)), P(C3.u - 7, C3.w + 0.5, SW + 0.5), () => {
    run(bridgeBreak());
    sound('random.explode', P(C3.u - 7, 0, SW), 0.8);
    burst('minecraft:basic_smoke_particle', P(C3.u - 7, 0.5, SW + 0.5), 24, 3);
  }));
  // …and the sea pours back in over the rim
  POURS.forEach((a, i) => after(76.6 + i * 0.12, () => { run(pour(a)); sound('random.splash', polar(11, a, SW), 1); }));
  after(76.8, () => { sound('liquid.water', polar(6, 220, SW - 8), 1); shake(3, 0.2); });
  // S: from the doorway, across the floor: the waterfalls, him turning to run
  after(77.4, () => shot(() => ({ pos: P(C3.u + 0.5, C3.DOOR_W - 0.2, F + 2.2), look: polar(7, 210, F + 7) })));
  after(79.2, () => { face(yawR); runPath([pt(C3.u, C3.DOOR_W), pt(C3.u, C3.DOOR_W + 4), pt(C3.u, C3.DOOR_W + 9)], 0.25, () => face(yawR + 180, 0)); });

  // ================= 6. THE TUNNEL (80 – 91) =================
  // T: deep in the tunnel, facing the door: he runs at us, the water crashing behind him
  after(79.8, () => shot(() => ({ pos: P(C3.u + 0.5, C3.DOOR_W + 13.5, F + 2.6), look: P(C3.u + 0.5, C3.DOOR_W + 2.5, F + 2.2) })));
  after(82.6, () => {
    run(doorShut());
    sound('random.door_close', P(C3.u, C3.DOOR_W, F + 1), 1); sound('random.explode', P(C3.u, C3.DOOR_W, F + 1), 0.3); shake(1, 0.3);
    burst('minecraft:basic_smoke_particle', P(C3.u + 0.5, C3.DOOR_W + 2.5, F + 2), 20, 1.5);
  });
  after(83.6, () => sound('mob.warden.heartbeat', S.steve.location, 0.5));
  // U: his face, in the purple glow
  after(84, () => shot(() => ({ pos: add(S.steve.location, rel(0.4, 1.7, -2.6)), look: head() })));
  // V: he turns: the lamps go on, one after another, down the tunnel
  after(85.4, () => { face(yawR, 0); });
  after(85.6, () => shot(() => ({ pos: add(S.steve.location, rel(-0.9, 2.1, -2.2)), look: P(C3.u + 0.5, C3.TUN_END, F + 2) })));
  for (let w = C3.DOOR_W + 3, i = 0; w <= C3.TUN_END; w += 3, i++) after(86 + i * 0.35, () => { run(tunnelLamp(w)); sound('block.end_portal_frame.fill', P(C3.u, w, F + 4), 0.6); });
  after(88.6, () => sound('mob.warden.roar', S.steve.location, 0.3));
  after(88.8, () => fade(0.2, 2.5, 0.4));
  void placeSteve; void yawR;
}
