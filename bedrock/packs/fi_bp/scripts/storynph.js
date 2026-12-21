// NOOB vs PRO vs HACKER — "build a house" (about 48 s, made for TikTok: a title every few seconds, a gag at each end).
// 1 the noob: a lumpy dirt box, block by block, a pillar of dirt to the roof… and through the hole he forgot.
// 2 the pro: a two-storey timber house with a balcony, chimney and garden goes up row by row.
// 3 the hacker: one click, lightning, and a castle with a moat, four spires and a beacon rises out of the ground.
// 4 all three in one sweep: "Which one are you?"
import { S, v, add, safe, cmd, dim, after } from './core.js';
import { R, P, B, yawForward, setNow } from './world.js';
import { HUT, HOUSE, CASTLE, hutBlocks, houseSteps, castleLayers, castleFinish } from './worldnph.js';
import { spawnSteve, runPath, stop, face, anim, hold, placeSteve, stevePos, flyTo } from './actor.js';
import { shake, fade, shot, rel, dolly, orbit } from './camera.js';

export const LENGTH_NPH = 48;

function sound(id, pos, volume = 1) { safe(() => dim().playSound(id, pos || S.steve.location, { volume })); }
function particle(id, pos) { safe(() => dim().spawnParticle(id, pos)); }
function burst(id, c, n, r) { for (let i = 0; i < n; i++) particle(id, add(c, v((Math.random() - 0.5) * r * 2, Math.random() * r, (Math.random() - 0.5) * r * 2))); }
const run = list => { for (const c of list) cmd(c); };
const head = () => add(S.steve.location, v(0, 1.6, 0));
const pt = (u, w) => { const p = P(u + 0.5, w + 0.5, 0); return { x: p.x, z: p.z }; };
function title(text, sub) {
  safe(() => S.player.onScreenDisplay.setTitle(text, { fadeInDuration: 2, stayDuration: 36, fadeOutDuration: 6, subtitle: sub }));
}
/** A builder: the explorer actor with another skin and kit. skin 1 noob, 2 pro, 3 hacker. */
function builder(skin, pos, yaw, item, armor) {
  const e = spawnSteve(pos, yaw);
  if (!e) return;
  safe(() => e.setProperty('fi:skin', skin));
  for (const [slot, it] of [['head', armor && armor[0]], ['chest', armor && armor[1]], ['legs', armor && armor[2]], ['feet', armor && armor[3]]])
    safe(() => e.runCommand(`replaceitem entity @s slot.armor.${slot} 0 ${it || 'air'}`));
  hold(item);
}

export function playNph() {
  const G = R.GY, yawF = yawForward();
  cmd('weather clear'); cmd('time set 5000');

  // ================= 1. NOOB (0 – 10.2) =================
  const [pu, pw] = HUT.pillar, hc = P(19, -25.5, G + 2.5);
  builder(1, B(pu, pw, G + 1), yawF, 'dirt');
  title('§l§aNOOB', '§fbuilds a house');
  shot(() => ({ pos: P(8, -35, G + 4.2), look: hc }));
  const hut = hutBlocks();
  for (let i = 0; i < hut.length; i += 2) after(0.6 + i * 0.03, () => {
    cmd(hut[i]); if (hut[i + 1]) cmd(hut[i + 1]);
    if (i % 4 === 0) { anim('animation.fi_explorer.swing'); sound('dig.grass', S.steve.location, 0.8); }
  });
  const done = 0.6 + hut.length * 0.03;                         // ≈ 4.3
  after(done + 0.3, () => { face(yawF + 90, -20); sound('random.pop', S.steve.location, 0.6); });
  // the classic: a pillar of dirt to get onto the roof
  after(done + 0.5, () => shot(() => ({ pos: P(8.5, -32.5, G + 3.5), look: P(16, -24, G + 5) })));
  for (let k = 0; k < 5; k++) after(done + 0.8 + k * 0.4, () => {
    const p = stevePos();
    stop();
    placeSteve(v(p.x, G + 2.05 + k, p.z));
    cmd(setNow(pu, pw, G + 1 + k, 'dirt'));
    anim('animation.fi_explorer.swing'); sound('dig.grass', p, 0.9); sound('random.pop', p, 0.3);
  });
  const top = done + 0.8 + 5 * 0.4;                             // ≈ 7.1, standing on the pillar
  after(top + 0.2, () => { face(yawF, 0); shot(() => ({ pos: P(12.5, -30, G + 8.5), look: P(17.5, -24, G + 6) })); });
  // proudly onto the roof… right into the hole he forgot
  after(top + 0.5, () => runPath([pt(HUT.hole[0], HUT.hole[1])], 0.1));
  after(top + 1.5, () => { sound('game.player.hurt', S.steve.location, 1); shake(0.4, 0.25); burst('minecraft:basic_smoke_particle', B(HUT.hole[0], HUT.hole[1], G + 1.5), 10, 0.6); });
  after(top + 1.8, () => title('§l§aNOOB', '§f...oops'));

  // ================= 2. PRO (10.2 – 24) =================
  const H = HOUSE, hcen = P(H.c[0] + 0.5, H.c[1] + 0.5, G + 4);
  after(10, () => fade(0.15, 0.15, 0.3));
  after(10.25, () => {
    builder(2, B(11, -10, G + 1), yawF, 'oak_planks', ['diamond_helmet', 'diamond_chestplate', 'diamond_leggings', 'diamond_boots']);
    title('§l§bPRO', '§fbuilds a house');
    orbit(hcen, 24, 8, 214, 146, 11, 4);
    runPath([pt(11, 10), pt(29, 10), pt(29, -10), pt(11, -10), pt(11, 10), pt(29, 10)], 0.3);
  });
  const steps = houseSteps(), span = steps[steps.length - 1][0], k = 10 / span;   // the whole house in 10 s
  for (const [t, cmds] of steps) after(10.6 + t * k, () => {
    run(cmds);
    anim('animation.fi_explorer.swing');
    sound('dig.wood', S.steve.location, 0.7); sound('dig.stone', hcen, 0.5);
    burst('minecraft:villager_happy', add(hcen, v(0, 2, 0)), 4, 6);
  });
  // hero shot: low, on the path in front of his house
  after(21, () => {
    stop(); placeSteve(B(8, 0, G + 1)); face(yawF + 180, 0);
    shot(t => ({ pos: P(-0.5 - t * 0.8, 0.5, G + 3.4 + t * 0.3), look: P(10, 0.5, G + 4.6 + t * 0.4) }));
    sound('random.levelup', S.steve.location, 0.8);
  });
  after(22, () => { anim('animation.fi_explorer.swing'); burst('minecraft:villager_happy', head(), 10, 1); });

  // ================= 3. HACKER (24 – 40.4) =================
  const C = CASTLE, [cu, cw] = C.c, ccen = P(cu + 0.5, cw + 0.5, G + 12);
  after(23.8, () => fade(0.15, 0.15, 0.3));
  after(24.05, () => {
    builder(3, B(C.u0 - 8, cw, G + 1), yawF, 'command_block');
    title('§l§cHACKER', '§fbuilds a house');
    shot(() => ({ pos: P(C.u0 - 12.5, cw - 3, G + 2.4), look: P(C.u0 - 7, cw + 0.5, G + 2.3) }));
  });
  after(25.3, () => { anim('animation.fi_explorer.reach'); sound('random.click', S.steve.location, 1); sound('beacon.activate', S.steve.location, 0.6); });
  after(25.7, () => {
    safe(() => dim().spawnEntity('minecraft:lightning_bolt', P(cu + 0.5, cw + 0.5, G + 1)));
    sound('ambient.weather.thunder', P(cu, cw, G + 2), 1); shake(1.2, 0.45);
  });
  // low and wide: the castle rises behind him
  after(26, () => shot(t => ({ pos: P(C.u0 - 32 + t * 0.8, cw + 0.5, G + 2 + t * 0.4), look: P(cu + 0.5, cw + 0.5, G + 13) })));
  const layers = castleLayers();
  layers.forEach((cmds, i) => after(26.2 + i * 0.085, () => {
    run(cmds);
    if (i % 3 === 0) { sound('dig.stone', P(C.u0, cw, G + 2 + i), 1); burst('minecraft:large_explosion', P(C.u0 - 2, cw + (Math.random() - 0.5) * 24, G + 1), 2, 4); }
    shake(0.2, 0.18);
  }));
  const built = 26.2 + layers.length * 0.085 + 0.2;                // ≈ 29
  after(built, () => {
    run(castleFinish());
    sound('random.levelup', ccen, 1); sound('random.anvil_land', ccen, 0.4); sound('bucket.empty_water', P(C.u0 - 3, cw, G), 1);
    burst('minecraft:totem_particle', P(cu + 0.5, cw + 0.5, G + C.K + 2), 60, 6);
  });
  // he floats up and onto the keep
  after(built + 1.2, () => {
    shot(() => ({ pos: add(S.steve.location, rel(-6.5, 2, -6.5)), look: head() }));
    flyTo(B(C.u0 - 8, cw, G + C.K + 5), 1.4, () => flyTo(B(C.keep[0] + 2, cw, G + C.K + 1), 1.6, () => face(yawF + 180, 0)));
    sound('mob.phantom.flap', S.steve.location, 0.6);
  });
  const landed = built + 1.2 + 3.2;                                // ≈ 33.4
  after(landed, () => {
    shot(() => ({ pos: P(C.u0 - 2, cw + 0.5, G + C.K + 5), look: head() }));
    for (let j = 0; j < 4; j++) after(j * 0.5, () => {
      burst('minecraft:totem_particle', P(cu + 0.5, cw + 0.5, G + C.K + 6 + j), 30, 3);
      sound('firework.blast', P(cu, cw, G + C.K + 6), 0.9);
    });
  });
  // one slow look at the whole thing
  after(landed + 2.6, () => orbit(P(cu + 0.5, cw + 0.5, G + 8), 50, 16, 186, 222, 4.4, 4));

  // ================= 4. WHICH ONE ARE YOU? (40.4 – 48) =================
  after(40.4, () => {
    dolly(P(3, -26, G + 6), hc, P(-16, 30.5, G + 16), ccen, 6);
    title('§l§eWhich one are you?', '§aNOOB §f· §bPRO §f· §cHACKER');
  });
  after(47.2, () => fade(0.3, 1, 0.4));
}
