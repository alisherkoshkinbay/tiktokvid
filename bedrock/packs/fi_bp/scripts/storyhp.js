// "Which mob has the most health?" — every mob's health as a tower, one block for every heart (2 HP),
// with the mob standing on top and its number in big block digits above it. Made to be cut to 9:16 with a
// voice-over and captions added in the edit (bedrock/edit/mobhp_vo.json has the lines and their times).
// Bedrock values (bedrock-samples entities/*.json, minecraft:health): chicken 4, zombie 20, enderman 40,
// iron golem 100, ravager 100, ender dragon 200, warden 500, wither 600.
import { S, v, add, safe, cmd, dim, after } from './core.js';
import { R, P, B, yawForward, fillB, setB, clearQueue, fillNow } from './world.js';
import { spawnSteve, face, anim, placeSteve } from './actor.js';
import { plant } from './mover.js';
import { shot, fade, shake } from './camera.js';

export const LENGTH_HP = 56;
const U = 12;   // the row of towers stands at u = 12, the camera looks at it from the front
/** hearts, column w, mob, how tall the mob is, how high above the tower it floats */
export const MOBS = [
  { id: 'chicken', hearts: 2, w: 0, h: 0.8 },
  { id: 'zombie', hearts: 10, w: 5, h: 2 },
  { id: 'enderman', hearts: 20, w: 10, h: 3 },
  { id: 'iron_golem', hearts: 50, w: 16, h: 2.8 },
  { id: 'ravager', hearts: 50, w: 24, h: 2.3 },
  { id: 'ender_dragon', hearts: 100, w: 33, h: 6, up: 3 },
  { id: 'warden', hearts: 250, w: 44, h: 3 },
  { id: 'wither', hearts: 300, w: 55, h: 3.5, up: 1 },
];
const BLOCK = { chicken: 'white_concrete', zombie: 'green_concrete', enderman: 'black_concrete', iron_golem: 'iron_block', ravager: 'gray_concrete',
  ender_dragon: 'obsidian', warden: 'sculk', wither: 'red_nether_brick' };
const DIGITS = {
  0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '111', '001', '111'],
  4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'], 6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'],
  8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '111'],
};
let SCALE = 1;
/** Tower height in blocks: one per heart, unless the world is too high for the tallest one. */
const height = m => Math.max(1, Math.round(m.hearts * SCALE));

/** The stage: a flat strip of grass in front of the player, the air above it cleared. */
export function buildHp() {
  clearQueue();
  const G = R.GY;
  SCALE = Math.min(1, (318 - (G + 1) - 14) / 300);
  fillB(-30, 24, -10, 64, G + 1, G + 24, 'air');
  fillB(-30, 24, -10, 64, G - 2, G - 1, 'dirt');
  fillB(-30, 24, -10, 64, G, G, 'grass_block');
  for (let w = -10; w <= 64; w += 3) for (const u of [-24, -12, -2]) if ((u * 7 + w * 3) % 5 === 0) setB(u, w, G + 1, 'short_grass');
}

/** Big block digits for n, centred over column w, bottom row at height y, in the plane u. */
function digits(n, w, y, u, block) {
  const s = String(n), wide = s.length * 4 - 1, out = [];
  [...s].forEach((d, i) => DIGITS[d].forEach((row, r) => [...row].forEach((c, k) => {
    if (c === '1') out.push(...fillNow(u, u, w - Math.floor(wide / 2) + i * 4 + k, w - Math.floor(wide / 2) + i * 4 + k, y + 4 - r, y + 4 - r, block));
  })));
  return out;
}

export function playHp(end) {
  const G = R.GY, yawF = yawForward(), back = yawF + 180;
  cmd('weather clear'); cmd('time set 6000'); cmd('gamerule mobgriefing false'); cmd('difficulty easy');
  const tops = MOBS.map(m => G + height(m));
  const centre = (m, y) => P(U + 0.5, m.w + 0.5, y);
  /** Raise tower i over `seconds`, a rising note per few blocks; then the mob and its number appear. */
  function rise(i, seconds) {
    const m = MOBS[i], n = height(m), ticks = Math.max(1, Math.round(seconds * 20)), per = n / ticks, b = BLOCK[m.id];
    let done = 0;
    for (let k = 1; k <= ticks; k++) after(k * 0.05, () => {
      const to = Math.round(k * per);
      if (to > done) {
        for (const c of fillNow(U - 1, U + 1, m.w - 1, m.w + 1, G + 1 + done, G + to, b)) cmd(c);
        if (k % 2 === 0 || ticks < 10) safe(() => dim().playSound('note.pling', centre(m, G + to), { volume: 0.7, pitch: 0.6 + 1.4 * k / ticks }));
        done = to;
      }
    });
    after(seconds + 0.15, () => {
      const top = tops[i];
      const e = safe(() => dim().spawnEntity(`minecraft:${m.id}`, centre(m, top + 1 + (m.up || 0))));
      if (e) {
        safe(() => e.addTag('fi_ep1'));
        // nobody dies on camera: no damage, no fire; the zombie gets a cap so the sun does not burn it
        safe(() => e.addEffect('resistance', 20 * 120, { amplifier: 255, showParticles: false }));
        safe(() => e.addEffect('fire_resistance', 20 * 120, { amplifier: 0, showParticles: false }));
        if (m.id === 'zombie') safe(() => e.runCommand('replaceitem entity @s slot.armor.head 0 leather_helmet'));
        plant(e, centre(m, top + 1 + (m.up || 0)), back);
      }
      for (const c of digits(m.hearts, m.w, top + 2 + (m.up || 0) + Math.ceil(m.h), U, 'gold_block')) cmd(c);
      safe(() => dim().playSound('random.levelup', centre(m, top), { volume: 0.8 }));
      for (let j = 0; j < 12; j++) safe(() => dim().spawnParticle('minecraft:villager_happy', centre(m, top + 1 + Math.random() * 2)));
    });
  }
  /** A camera at u (in front of the row), column w, height y, looking at column lw, height ly. */
  const cam = (u, w, y, lw, ly) => shot(() => ({ pos: P(u, w + 0.5, y), look: P(U + 0.5, lw + 0.5, ly) }));
  /** A crane that keeps the top of a rising tower in frame. */
  const crane = (i, dist, over, seconds) => {
    const m = MOBS[i], n = height(m);
    shot(t => { const y = G + 1 + n * Math.min(1, t / seconds); return { pos: P(U - dist, m.w + 0.5, y + over), look: P(U + 0.5, m.w + 0.5, y) }; });
  };

  // the narrator: Steve, at the foot of the row
  const st = spawnSteve(B(6, -3, G + 1), yawF);
  if (st) for (const slot of ['weapon.mainhand', 'armor.head', 'armor.chest', 'armor.feet']) safe(() => st.runCommand(`replaceitem entity @s slot.${slot} 0 air`));
  placeSteve(B(6, -3, G + 1));
  const lookUpAt = (w, y) => { const p = P(U + 0.5, w + 0.5, y), s = B(6, -3, G + 2.6); face(Math.atan2(-(p.x - s.x), p.z - s.z) * 180 / Math.PI, -Math.atan2(y - s.y, Math.hypot(p.x - s.x, p.z - s.z)) * 180 / Math.PI); };
  lookUpAt(0, G + 2);

  // 0 — "Every mob in Minecraft has health. So I stacked it up: one block for every heart."
  shot(t => ({ pos: P(2.6 - t * 0.25, -2.2, G + 2.3 + t * 0.1), look: P(6.5, -2.5, G + 2.4) }));
  // 3.6 — chicken: 2
  after(3.6, () => { cam(4, 0, G + 3.6, 0, G + 4.6); anim('animation.fi_explorer.reach'); rise(0, 0.5); });
  // 7 — zombie: 10
  after(7, () => { cam(2, 5, G + 6, 5, G + 8); lookUpAt(5, G + 10); rise(1, 1.2); });
  // 10.6 — enderman: 20
  after(10.6, () => { cam(-1, 10, G + 12, 10, G + 17); lookUpAt(10, G + 20); rise(2, 1.6); });
  // 14.6 — iron golem 50… 18 — and the ravager: exactly the same
  after(14.6, () => { cam(-12, 16, G + 30, 16, G + 42); lookUpAt(16, G + 50); rise(3, 2.2); });
  after(18.2, () => { cam(-16, 20, G + 34, 20, G + 46); rise(4, 1.4); });
  // 21.6 — the ender dragon, the final boss: 100
  after(21.6, () => { crane(5, 26, 5, 2.6); lookUpAt(33, G + 100); rise(5, 2.6); });
  after(25, () => cam(-18, 33, tops[5] + 5, 33, tops[5] + 6));
  // 27.4 — "But it's not even close to the strongest."
  after(27.4, () => shot(t => ({ pos: P(-22 - t, 38, tops[5] - 6 + t * 7), look: P(U + 0.5, 38, tops[5] + 2 + t * 12) })));
  // 30.6 — the warden: 250
  after(30.6, () => { crane(6, 20, 6, 4.2); lookUpAt(44, G + 200); rise(6, 4.2); });
  after(35.2, () => cam(-12, 44, tops[6] + 3, 44, tops[6] + 4));
  // 37.8 — the wither: 300 (600 health — double the Java wither)
  after(37.8, () => { crane(7, 22, 6, 4.6); lookUpAt(55, G + 250); rise(7, 4.6); });
  after(42.8, () => cam(-12, 55, tops[7] + 3, 55, tops[7] + 4.5));
  after(45.4, () => shake(0.6, 0.2));
  // 48 — "So which one would you fight first?" — the whole row from the ground, looking up
  after(48, () => shot(t => ({ pos: P(-20 - t * 1.5, 26, G + 2 + t * 0.5), look: P(U + 0.5, 30, G + 90 + t * 15) })));
  after(51, () => shot(t => { const k = Math.min(1, t / 3), e = k * k * (3 - 2 * k), mid = (G + tops[7] + 14) / 2;
    return { pos: P(-50 - e * 140, 27, G + 30 + e * (mid - G - 30)), look: P(U + 0.5, 27, G + 70 + e * (mid - G - 70)) }; }));
  after(54.6, () => fade(0.3, 1, 0.4));
  after(55.6, end);
}
export { v, add, setB };
