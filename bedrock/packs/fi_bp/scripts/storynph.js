// NOOB vs PRO vs HACKER — "build a house" (about 36 s, made for TikTok: a title every few seconds, a gag at each end).
// 1 the noob: a dirt box, block by block, a pillar of dirt to the roof… and through the hole he forgot.
// 2 the pro: a proper house goes up row by row while he walks around it.
// 3 the hacker: one click, lightning, and a castle rises out of the ground; he floats up onto it.
// 4 all three in one sweep: "Which one are you?"
import { S, v, add, safe, cmd, dim, after } from './core.js';
import { R, P, B, yawForward, setNow } from './world.js';
import { HUT, HOUSE, CASTLE, hutBlocks, houseSteps, castleLayers, castleFinish } from './worldnph.js';
import { spawnSteve, runPath, stop, face, anim, hold, placeSteve, stevePos, flyTo } from './actor.js';
import { panFrom, shake, fade, shot, rel, dolly, orbit } from './camera.js';

export const LENGTH_NPH = 36;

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

  // ================= 1. NOOB (0 – 9.4) =================
  const [pu, pw] = HUT.pillar;
  builder(1, B(pu, pw, G + 1), yawF, 'dirt');
  title('§l§aNOOB', '§fbuilds a house');
  shot(() => ({ pos: P(9.6, -22.6, G + 3.4), look: P(16.5, -16, G + 2) }));
  const hut = hutBlocks();
  hut.forEach((c, i) => after(0.6 + i * 0.075, () => {
    cmd(c);
    if (i % 2 === 0) { anim('animation.fi_explorer.swing'); sound('dig.grass', S.steve.location, 0.8); }
  }));
  const done = 0.6 + hut.length * 0.075;                        // ≈ 4.2
  after(done + 0.3, () => { face(yawF + 90, -20); sound('random.pop', S.steve.location, 0.6); });
  // the classic: a pillar of dirt to get onto the roof
  after(done + 0.5, () => shot(() => ({ pos: P(8.6, -23.6, G + 3), look: P(15.5, -16, G + 4.5) })));
  for (let k = 0; k < 4; k++) after(done + 0.8 + k * 0.42, () => {
    const p = stevePos();
    stop();
    placeSteve(v(p.x, G + 2.05 + k, p.z));
    cmd(setNow(pu, pw, G + 1 + k, 'dirt'));
    anim('animation.fi_explorer.swing'); sound('dig.grass', p, 0.9); sound('random.pop', p, 0.3);
  });
  const top = done + 0.8 + 4 * 0.42;                            // ≈ 6.7, standing on the pillar
  after(top + 0.2, () => { face(yawF, 0); shot(() => ({ pos: P(12.6, -20.6, G + 6.8), look: P(16.5, -16, G + 5) })); });
  // proudly onto the roof… right into the hole he forgot
  after(top + 0.5, () => runPath([pt(HUT.hole[0], HUT.hole[1])], 0.1));
  after(top + 1.6, () => { sound('game.player.hurt', S.steve.location, 1); shake(0.4, 0.25); burst('minecraft:basic_smoke_particle', B(HUT.hole[0], HUT.hole[1], G + 1.5), 10, 0.6); });
  after(top + 1.9, () => title('§l§aNOOB', '§f...oops'));

  // ================= 2. PRO (9.4 – 19) =================
  const H = HOUSE;
  after(9.2, () => fade(0.15, 0.15, 0.3));
  after(9.45, () => {
    builder(2, B(H.u0 - 2, H.w0 - 2, G + 1), yawF, 'oak_planks', ['diamond_helmet', 'diamond_chestplate', 'diamond_leggings', 'diamond_boots']);
    title('§l§bPRO', '§fbuilds a house');
    orbit(P(H.c[0] + 0.5, H.c[1] + 0.5, G + 3), 17, 6, 205, 255, 6.5, 0);
    runPath([pt(H.u0 - 2, H.w1 + 2), pt(H.u1 + 2, H.w1 + 2), pt(H.u1 + 2, H.w0 - 2), pt(H.u0 - 2, H.w0 - 2), pt(H.u0 - 3, 0)], 0.2, () => face(yawF + 180, 0));
  });
  for (const [t, cmds] of houseSteps()) after(9.9 + t, () => {
    run(cmds);
    anim('animation.fi_explorer.swing');
    sound('dig.wood', S.steve.location, 0.7);
    burst('minecraft:villager_happy', P(H.c[0] + 0.5, H.c[1] + 0.5, G + 3), 4, 3);
  });
  // hero shot: low, in front of his house
  after(16.2, () => {
    stop(); placeSteve(B(H.u0 - 3, 0, G + 1)); face(yawF + 180, 0);
    shot(() => ({ pos: P(H.u0 - 6.8, -1.8, G + 1.5), look: P(H.u0 - 2.5, 0.5, G + 3.2) }));
    sound('random.levelup', S.steve.location, 0.8);
  });
  after(17.2, () => { anim('animation.fi_explorer.swing'); burst('minecraft:villager_happy', head(), 10, 1); });

  // ================= 3. HACKER (19 – 29.6) =================
  const C = CASTLE, [cu, cw] = C.c;
  after(18.8, () => fade(0.15, 0.15, 0.3));
  after(19.05, () => {
    builder(3, B(C.u0 - 5, cw, G + 1), yawF, 'command_block');
    title('§l§cHACKER', '§fbuilds a house');
    shot(() => ({ pos: P(C.u0 - 9.5, cw - 3, G + 2.4), look: P(C.u0 - 4, cw + 0.5, G + 2.3) }));
  });
  after(20.2, () => { anim('animation.fi_explorer.reach'); sound('random.click', S.steve.location, 1); sound('beacon.activate', S.steve.location, 0.6); });
  after(20.6, () => {
    safe(() => dim().spawnEntity('minecraft:lightning_bolt', P(cu + 0.5, cw + 0.5, G + 1)));
    sound('ambient.weather.thunder', P(cu, cw, G + 2), 1); shake(1.2, 0.45);
  });
  // low and wide: the castle rises behind him
  after(20.9, () => shot(() => ({ pos: P(C.u0 - 14, cw + 0.5, G + 1.6), look: P(cu + 0.5, cw + 0.5, G + 8.5) })));
  castleLayers().forEach((cmds, i) => after(21.1 + i * 0.09, () => {
    run(cmds);
    if (i % 3 === 0) { sound('dig.stone', P(cu, cw, G + 2 + i), 1); burst('minecraft:large_explosion', P(cu + 0.5, C.w0 - 0.5, G + 1), 2, 6); }
    shake(0.2, 0.18);
  }));
  after(22.9, () => {
    run(castleFinish());
    sound('random.levelup', P(cu, cw, G + 6), 1); sound('random.anvil_land', P(cu, cw, G + 6), 0.4);
    burst('minecraft:totem_particle', P(cu + 0.5, cw + 0.5, G + C.H + 2), 60, 6);
  });
  // he floats up and onto the roof
  after(24.2, () => {
    shot(() => ({ pos: add(S.steve.location, rel(-5.5, 1.8, -5.5)), look: head() }));
    flyTo(B(C.u0 - 5, cw, G + C.H + 4), 1.3, () => flyTo(B(C.u0 + 3, cw, G + C.H + 1), 1.4, () => face(yawF + 180, 0)));
    sound('mob.phantom.flap', S.steve.location, 0.6);
  });
  after(27.2, () => {
    shot(() => ({ pos: P(C.u0 - 7, cw + 0.5, G + C.H + 6), look: head() }));
    for (let k = 0; k < 4; k++) after(k * 0.5, () => {
      burst('minecraft:totem_particle', P(cu + 0.5, cw + 0.5, G + C.H + 8 + k), 30, 3);
      sound('firework.blast', P(cu, cw, G + C.H + 8), 0.9);
    });
  });

  // ================= 4. WHICH ONE ARE YOU? (29.6 – 36) =================
  after(29.6, () => {
    dolly(P(1, HUT.w0 + 2, G + 5.5), P(HUT.u0 + 1.5, HUT.w0 + 2.5, G + 2), P(3, cw, G + 10), P(cu + 0.5, cw + 0.5, G + 9), 5);
    title('§l§eWhich one are you?', '§aNOOB §f· §bPRO §f· §cHACKER');
  });
  after(35.2, () => fade(0.3, 1, 0.4));
}
