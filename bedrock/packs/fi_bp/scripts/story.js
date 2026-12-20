// THE FORGOTTEN ISLAND — EPISODE 1 (about 128 s). Times are seconds from the end of the black preparation.
// 1 discovery (plane in the clouds, the island appears) · 2 landing in the lagoon · 3 the abandoned village ·
// 4 something is wrong (a shape between the trees) · 5 the gate behind the vines · 6 the doors open ·
// 7 the chamber lights up, something wakes behind him — cut to black.
import { S, v, add, safe, cmd, dim, after, sec, TAG } from './core.js';
import { R, U, P, B, T, yawForward, yawRight, SYMBOLS, DOOR_W, LAMP_WAVES, chamberGlow, setNow, fillNow } from './world.js';
import { spawnSteve, runPath, stop, face, stagger, anim, placeSteve, hold, ride } from './actor.js';
import { track, trackMove, dolly, panFrom, shake, fade, shot, rel } from './camera.js';
import { spawnPlane, spin, seat } from './plane.js';

export const LENGTH = 128;

/** Narration for the edit (nothing is written on screen in-game). [time, who, line] */
export const BEATS = [
  [0.5, 'N', 'Nobody has seen this island in a hundred years.'],
  [6.5, 'N', 'Then, the clouds opened.'],
  [11.5, 'E', "There it is. It's not on any map."],
  [19.5, 'N', 'He landed in a lagoon so quiet, it felt like the island was holding its breath.'],
  [30.5, 'E', 'Hello? Is anyone here?'],
  [37, 'N', 'The jungle had swallowed everything.'],
  [45.5, 'N', 'A village. Empty. Doors open, windows broken… as if everyone left in a single night.'],
  [53.5, 'E', 'Where did everyone go?'],
  [61.5, 'N', 'And then he heard it.'],
  [64, 'E', "Who's there?!"],
  [69, 'N', 'He was not alone on this island.'],
  [75.5, 'N', 'Behind the vines, someone had hidden a door.'],
  [84, 'E', "These symbols… they're glowing."],
  [91.5, 'N', 'It had been waiting for someone to come back.'],
  [99.5, 'N', 'Under the island was something no one was ever supposed to find.'],
  [105.5, 'E', 'What… is this?'],
  [109.5, 'N', 'The island woke up.'],
  [115, 'N', 'And so did the thing that guarded it.'],
  [123, 'N', 'The Forgotten Island. To be continued.'],
];

// ---------- helpers ----------
function sound(id, pos, volume = 1) { safe(() => dim().playSound(id, pos || S.steve.location, { volume })); }
function particle(id, pos) { safe(() => dim().spawnParticle(id, pos)); }
function burst(id, c, n, r) { for (let i = 0; i < n; i++) particle(id, add(c, v((Math.random() - 0.5) * r * 2, Math.random() * r, (Math.random() - 0.5) * r * 2))); }
function mob(id, pos, { still = false } = {}) {
  const e = safe(() => dim().spawnEntity(`minecraft:${id}`, pos));
  if (!e) return undefined;
  safe(() => e.addTag(TAG));
  if (still) safe(() => e.addEffect('slowness', sec(120), { amplifier: 255, showParticles: false }));
  return e;
}
function timeRamp(from, to, t0, seconds) {
  const steps = Math.round(seconds * 2);
  for (let i = 0; i <= steps; i++) after(t0 + i / 2 + 0.05, () => cmd(`time set ${Math.round(from + (to - from) * i / steps)}`));
}
const pt = (u, w = 0) => { const p = P(u + 0.5, w + 0.5, 0); return { x: p.x, z: p.z }; };
/** On a cut: if he drifted from where the beat needs him, put him there. */
function ensureAt(pos, tol = 5) {
  const s = S.steve;
  if (!s || !s.isValid) return;
  if (Math.hypot(s.location.x - pos.x, s.location.z - pos.z) > tol) placeSteve(pos);
}
const head = () => add(S.steve.location, v(0, 1.6, 0));
/** Move an entity along a straight line, tick by tick (kinematic), facing yaw. */
function glide(e, from, to, seconds, yaw) {
  const n = sec(seconds);
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const id = after(i / 20 + 0.05, () => { if (e && e.isValid) safe(() => e.teleport(v(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k, from.z + (to.z - from.z) * k), { rotation: { x: 0, y: yaw } })); });
    void id;
  }
}

export function play() {
  const SW = R.SW, GY = R.GY, yawF = yawForward(), yawR = yawRight();

  // ================= 1. DISCOVERY (0 – 17) =================
  cmd('weather clear'); cmd('time set 7000'); timeRamp(7000, 11300, 0, 75); timeRamp(11300, 12300, 75, 17);
  cmd(`fog @a push ${R.makeSea ? 'fi:mist' : 'fi:haze'} fi_ep1`);  // over a made sea, mist hides the cut land at its edges cmd('fog @a push fi:cloud fi_cloud');
  spawnPlane([[0, -40, 0.5, 30], [6, 14, 0.5, 29], [11, 58, 0.5, 22], [15, 86, 0.5, 8], [17.5, 100, 0.5, 1.4],
    [19, 108, 0.5, 0], [22, 117, 0.5, 0], [25, 122, 0.5, 0], [27, 124.5, 0.5, 0]]);
  const s0 = seat();
  spawnSteve(s0.pos, yawF);
  ride(seat);
  // A: in the clouds, beside the plane
  track(3, 0.6, -9, 0.4, 2);
  after(0.6, () => sound('elytra.loop', S.steve.location, 0.6));
  // B: over his shoulder; the clouds open and there it is
  after(4.8, () => track(-3.8, 3.3, 1.0, 1.4, 16));
  after(6.3, () => { cmd('fog @a remove fi_cloud'); sound('elytra.loop', S.steve.location, 0.5); });
  // C: chase from high behind: the plane in front, the island ahead
  after(9, () => trackMove([-20, 8, -12], [-13, 4, -7], 5, 0.5));
  // D: from the lagoon, the plane comes in low over the water
  after(13.5, () => panFrom(P(111, -9, SW + 2.6), 0.4));

  // ================= 2. LANDING (17 – 36) =================
  after(18.8, () => {
    const c = S.steve.location;
    for (const side of [-1.2, 1.2]) burst('minecraft:water_splash_particle', add(c, rel(-0.5, -1.2, side)), 14, 1.6);
    sound('random.splash', c, 1); shake(0.6, 0.25);
  });
  for (const t of [19.4, 20.2, 21.0, 22.0]) after(t, () => burst('minecraft:water_splash_particle', add(S.steve.location, rel(-1.5, -1.1, 0)), 8, 1.5));
  // E: chase low behind on the water
  after(17, () => track(-10, 2.2, 3.5, 0.8, 6));
  // F: from the jetty, it glides in and stops
  after(22.5, () => panFrom(P(131.5, 7.5, SW + 3.8), 0.6));
  after(26, () => spin(false));
  // he climbs out onto the jetty and walks to the beach
  after(27.6, () => face(yawR + 180));
  after(28.3, () => { stop(); stagger(0.7, v(-R.r.x * 0.75, 0.5, -R.r.z * 0.75)); });
  after(29.2, () => { face(yawF); runPath([pt(126, -3), pt(135, -3), pt(137, -3), pt(140, 0)], 0.14); });
  // G: low in front, on the beach: he walks off the jetty toward us
  after(28, () => panFrom(P(140.5, 1.5, SW + 5.3), 1.4));
  after(33.6, () => { face(yawF, -18); sound('ambient.cave', S.steve.location, 0.3); });
  // H: behind him, the jungle and the hill beyond
  after(33.8, () => { ensureAt(T(140, 0)); track(-3.2, 1.3, 1.4, 2.6, 12); });

  // ================= 3. THE ABANDONED VILLAGE (36 – 60) =================
  after(36, () => {
    face(yawF, 0);
    runPath([pt(146, 0), pt(156, 0), pt(166, 0)], 0.14);
    for (const w of [-3, 3, 6]) mob('parrot', P(150.5, w + 0.5, GY + 8));
    mob('ocelot', P(160.5, 7.5, GY + 1));
    sound('mob.parrot.idle', P(150, 0, GY + 6), 0.8);
  });
  // I: side tracking along the jungle trail
  after(36, () => trackMove([2, 1.4, 3.6], [-1, 1.7, 3.6], 5, 1.3));
  // J: crane up over him: the ruins appear ahead
  after(41, () => shot(t => {
    const k = Math.min(1, t / 4.5), s = S.steve.location;
    return { pos: add(s, rel(-5 - 2 * k, 2 + 9 * k * k * (3 - 2 * k), 1.5)), look: add(s, rel(16, 0.5 + 2 * k, 0)) };
  }));
  after(45.3, () => { ensureAt(T(166, 0)); runPath([pt(168, 0), pt(176, 2), pt(179, 5), pt(181, 6)], 0.14, () => { face(yawR, 0); }); });
  // K: the village, wide, from its far side
  after(45.5, () => panFrom(P(195, -7, GY + 5.5), 1.2));
  // L: close, walking among the ruins
  after(49, () => track(3, 1.5, 1.6, 1.4));
  // M: from inside the hut, through the broken window
  after(51.6, () => {
    ensureAt(T(181, 6), 2.5); face(yawR, 5);
    shot(() => ({ pos: P(181.5, 13.6, GY + 2.7), look: head() }));
  });
  after(53.8, () => face(yawR + 25, 10));
  after(55, () => face(yawR - 20, 0));
  // N: on through the village, past the well and the bell
  after(56, () => {
    face(yawF); runPath([pt(186, 2), pt(196, 0), pt(200, 0)], 0.16);
    trackMove([-4, 3.5, -3], [-3, 2.5, -2.5], 4, 1.3);
  });
  after(58.5, () => sound('block.bell.hit', P(186.5, 4.5, GY + 2), 0.7));

  // ================= 4. SOMETHING IS WRONG (60 – 75) =================
  // O: close in front of him as he walks, then stops
  after(60, () => track(2.6, 1.5, -0.8, 1.5));
  after(61.6, () => { sound('ambient.cave', S.steve.location, 0.9); sound('mob.endermen.idle', P(200, 14, GY + 2), 0.6); });
  after(63, () => { ensureAt(T(200, 0), 3); stop(); face(yawR, 0); anim('animation.fi_explorer.brace'); });
  // P: over his shoulder into the trees… something tall crosses between the trunks
  after(63, () => shot(() => {
    const s = S.steve.location;
    return { pos: add(s, rel(-1.6, 2.2, -2.6)), look: add(s, rel(2.5, 1.9, 15)) };
  }));
  after(63.4, () => {
    const from = P(193.5, 12.5, GY + 1), to = P(212.5, 12.5, GY + 1);
    const e = mob('enderman', from, { still: true });
    if (!e) return;
    glide(e, from, to, 3.8, yawF);
    after(1.2, () => sound('mob.endermen.idle', from, 0.7));
    after(3.9, () => { burst('minecraft:portal_reverse_particle', add(to, v(0, 1.5, 0)), 20, 1.5); sound('mob.endermen.portal', to, 1); if (e.isValid) safe(() => e.remove()); });
  });
  // Q: his face; he slowly turns back
  after(68, () => track(2.2, 1.55, 0.6, 1.55));
  after(68.6, () => face(yawR - 45, 0));
  after(69.2, () => face(yawF, 0));
  after(70.4, () => runPath([pt(205, 0), pt(212, 0), pt(219, 0)], 0.24));
  // R: from inside the notch: he runs out of the jungle toward the hill
  after(70.4, () => panFrom(P(219.5, 5.5, GY + 1.7), 1.2));

  // ================= 5. THE SECRET ENTRANCE (75 – 91) =================
  after(75, () => {
    ensureAt(T(219, 0), 2.5); face(yawF, -12);
    dolly(P(210.5, -3.5, GY + 2.2), P(222, 0.5, GY + 6), P(214.5, -2.5, GY + 3.2), P(222, 0.5, GY + 6), 4);
  });
  after(77, () => runPath([pt(220, 0)], 0.1));
  after(78.5, () => { face(yawF, -5); anim('animation.fi_explorer.reach'); });
  // he pulls the curtain of vines down, from the middle outward
  for (let i = 0; i <= 9; i++) after(79 + i * 0.13, () => {
    for (const w of i === 0 ? [0] : [-i, i]) for (const c of fillNow(U.gate - 1, U.gate - 1, w, w, GY + 1, GY + 12, 'air destroy')) cmd(c);
  });
  // T: over his shoulder at the stone face
  after(79, () => shot(() => ({ pos: add(S.steve.location, rel(-3.4, 1.9, -1.6)), look: P(222.5, 0.5, GY + 5) })));
  // the carved symbols wake up, one by one
  SYMBOLS.forEach(([u, w, y], i) => after(83.2 + i * 0.22, () => {
    cmd(setNow(u, w, y, 'sea_lantern'));
    sound('block.end_portal_frame.fill', B(u, w, y), 0.7);
  }));
  after(86.2, () => sound('beacon.activate', P(222, 0.5, GY + 4), 1));
  // U: low angle up at the gate
  after(83, () => panFromLook(P(218.6, 3.2, GY + 1.3), P(222.5, 0.5, GY + 8)));
  // V: his face, lit by the symbols
  after(87.5, () => { face(yawF, -20); shot(() => ({ pos: P(221.6, 0.8, GY + 2.6), look: head() })); });

  // ================= 6. THE DOORS OPEN (91 – 107) =================
  after(91, () => {
    face(yawF, -8);
    sound('ambient.weather.thunder', P(222, 0.5, GY + 3), 0.35); shake(3.2, 0.18);
    shot(() => ({ pos: P(214.8, 0.9, GY + 2.4), look: P(222.5, 0.5, GY + 3.8) }));
  });
  DOOR_W.forEach((w, i) => after(91.6 + i, () => {
    for (const c of fillNow(U.gate, U.gate, -w, w, GY + 1, GY + 7, 'air destroy')) cmd(c);
    burst('minecraft:basic_smoke_particle', P(U.gate + 0.5, 0.5, GY + 3), 16, 2.5);
    sound('random.door_open', P(U.gate, 0.5, GY + 2), 1);
  }));
  after(94.2, () => {
    for (let i = 0; i < 5; i++) mob('bat', P(226.5 + i * 0.4, 0.5 + (i - 2) * 0.6, GY + 3.5));
    sound('mob.bat.takeoff', P(224, 0.5, GY + 3), 1);
  });
  after(95, () => {
    hold('torch');
    const cr = safe(() => dim().spawnEntity('minecraft:ender_crystal', P(U.pedestal + 0.5, 0.5, GY - 1)));
    if (cr) safe(() => cr.addTag(TAG));
    runPath([pt(223, 0), pt(229, 0), pt(237, 0), pt(246, 0)], 0.12, () => face(yawF, -10));
  });
  // X: following him into the dark corridor
  after(95, () => track(-3, 1.6, 0.4, 1.3, 4));
  // Y: the chamber, from high at its far end
  after(99, () => { ensureAt(T(228, 0), 3); panFrom(P(261, 0.5, GY + 8), 1.2); });
  // Z: low, past the pedestal, as he comes closer
  after(103.6, () => shot(() => ({ pos: P(253.6, 2.6, GY - 1.6), look: head() })));

  // ================= 7. THE CHAMBER WAKES — CLIFFHANGER (107 – 128) =================
  after(107.4, () => { ensureAt(T(246, 0), 2); stop(); face(yawF, -10); anim('animation.fi_explorer.reach'); });
  after(108, () => sound('beacon.power', P(U.pedestal, 0.5, GY - 1), 1));
  LAMP_WAVES.forEach((wave, i) => after(108.6 + i * 0.35, () => {
    for (const c of wave) cmd(c);
    sound('random.click', P(U.chamberA + 4 + i * 4, 0, GY + 2), 0.8);
  }));
  after(109, () => { for (const c of chamberGlow()) cmd(c); });
  // AA: wide from the back corner while the lights run down the hall
  after(108, () => shot(() => ({ pos: P(261.5, 11.5, GY + 8.5), look: P(240, 0.5, GY - 2) })));
  // BB: close on his face; a heartbeat starts
  after(112.5, () => shot(() => ({ pos: P(248.4, 0.7, GY - 1.3), look: head() })));
  for (let i = 0; i < 9; i++) after(112.6 + i * 0.85, () => sound('mob.warden.heartbeat', P(U.pit, 0.5, GY - 3), 1));
  // the guardian rises out of the floor behind him
  after(114, () => {
    const from = P(U.pit + 0.5, 0.5, GY - 6.6), to = P(U.pit + 0.5, 0.5, GY - 3);
    const w = mob('warden', from, { still: true });
    if (!w) return;
    sound('mob.warden.emerge', to, 1);
    glide(w, from, to, 3.5, yawF);
    for (let i = 0; i < 7; i++) after(i * 0.5, () => burst('minecraft:basic_smoke_particle', add(to, v(0, 0.2, 0)), 6, 1.3));
    after(3.6, () => glide(w, to, to, 10, yawF));               // keep it planted there
  });
  // CC: from beside the crystal, past him, at what is rising
  after(116, () => shot(() => ({ pos: P(249.4, 1.7, GY - 1.1), look: P(241, 0.5, GY - 1.2) })));
  after(118, () => face(yawF + 60, 0));
  after(118.6, () => face(yawF + 120, 0));
  after(119.2, () => face(yawF + 180, -12));
  // DD: over his shoulder, face to face with it
  after(119.5, () => shot(() => ({ pos: P(248.4, -1.2, GY - 0.9), look: P(U.pit + 0.5, 0.5, GY - 0.6) })));
  after(120.3, () => {
    sound('mob.warden.roar', P(U.pit, 0.5, GY - 2), 1); shake(1.6, 0.45);
    safe(() => S.player.addEffect('darkness', sec(6), { amplifier: 0, showParticles: false }));
    anim('animation.fi_explorer.brace');
  });
  // cut to black
  after(122.4, () => fade(0.15, 5.5, 0.4));
}

function panFromLook(pos, look) { shot(() => ({ pos, look })); }
