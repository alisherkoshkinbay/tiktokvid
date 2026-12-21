// NOOB vs PRO, Part 1: the base — filmed like a real player recording: every block is put in by hand.
// 1 the noob builds a dirt box around himself… with no door, and has to punch his way out.
// 2 the pro: stone and log walls from outside, scaffolding up, the attic floor, a stair roof from on top, the details.
// 3 the noob's pit trap (he falls in) and his "wall"; the pro's fence, lanterns, iron golem, pit trap and TNT trap.
// 4 night falls: a zombie walks into the noob's house, another into the pro's pit, a creeper onto his TNT.
// The cameras cut between a tripod, over-the-shoulder, and the builder's own eyes. (Part 2, the hacker, comes later.)
import { S, v, add, sub, safe, cmd, dim, after } from './core.js';
import { R, P, B, yawForward } from './world.js';
import { HUT, noobPlan, proPlan, noobTrapPlan, proYardPlan, NOOB_PIT, PIT, TNT, GOLEM, trapdoor } from './worldnph.js';
import { walk, release, moverPos } from './mover.js';
import { spawnSteve, anim, hold, stevePos, placeSteve, takeControl } from './actor.js';
import { startJob, jobTarget, eye, newBuilder } from './buildjob.js';
import { shake, fade, shot, rel, dolly, orbitSteve, panFrom } from './camera.js';
import { EntityDamageCause } from '@minecraft/server';

export const LENGTH_NPH = 240;   // a safety stop: the video ends itself when the last scene is done

const sound = (id, pos, volume = 1) => safe(() => dim().playSound(id, pos || S.steve.location, { volume }));
const particle = (id, pos) => safe(() => dim().spawnParticle(id, pos));
function burst(id, c, n, r) { for (let i = 0; i < n; i++) particle(id, add(c, v((Math.random() - 0.5) * r * 2, Math.random() * r, (Math.random() - 0.5) * r * 2))); }
const head = () => add(stevePos(), v(0, 1.6, 0));
const norm = a => { const l = Math.hypot(a.x, a.y, a.z) || 1; return v(a.x / l, a.y / l, a.z / l); };
function title(text, sub2) {
  safe(() => S.player.onScreenDisplay.setTitle(text, { fadeInDuration: 2, stayDuration: 50, fadeOutDuration: 8, subtitle: sub2 }));
}
/** A builder: the explorer actor with another skin and kit. skin 1 noob, 2 pro, 3 hacker. */
function builder(skin, pos, yaw, item, armor) {
  const e = spawnSteve(pos, yaw);
  if (!e) return undefined;
  newBuilder();
  safe(() => e.setProperty('fi:skin', skin));
  for (const [slot, it] of [['head', armor && armor[0]], ['chest', armor && armor[1]], ['legs', armor && armor[2]], ['feet', armor && armor[3]]])
    safe(() => e.runCommand(`replaceitem entity @s slot.armor.${slot} 0 ${it || 'air'}`));
  hold(item);
  return e;
}

// ---------- cameras ----------
const target = () => jobTarget() || add(eye(), rel(3, -0.6, 0));
/** Through his eyes, looking at the block he is placing. */
function pov() {
  shot(() => {
    const e = eye(), t = target();
    let d = v(t.x - e.x, 0, t.z - e.z);
    if (Math.hypot(d.x, d.z) < 0.3) { const y = (safe(() => S.steve.getRotation().y) || 0) * Math.PI / 180; d = v(-Math.sin(y), 0, Math.cos(y)); }
    d = norm(d);
    return { pos: add(e, v(d.x * 0.42, 0.04, d.z * 0.42)), look: t, snap: true };
  });
}
/** Over his shoulder, looking where he works. */
function shoulder(back = 3.2, up = 1.0, side = 1.1) {
  shot(() => {
    const e = eye(), t = target(), d = norm(v(t.x - e.x, 0, t.z - e.z));
    return { pos: v(e.x - d.x * back - d.z * side, e.y + up, e.z - d.z * back + d.x * side), look: v(e.x + (t.x - e.x) * 0.6, e.y + (t.y - e.y) * 0.6, e.z + (t.z - e.z) * 0.6) };
  });
}
const tripod = (pos, look) => shot(() => ({ pos, look }));

/** @param {() => void} end */
export function playNph(end) {
  const G = R.GY, yawF = yawForward();
  cmd('weather clear'); cmd('time set 5000');
  /** @type {any} */ let noob, pro;
  const control = e => { takeControl(e); newBuilder(); };

  // ================= 0. the empty field =================
  title('§l§aNOOB §fvs §bPRO', '§fPart 1 · the base');
  shot(t => ({ pos: P(-6 + t * 0.8, -8, G + 6 - t * 0.3), look: P(16, -10, G + 1) }));
  after(3, noobHouse);

  // ================= 1. NOOB: the house =================
  function noobHouse() {
    const hc = P(HUT.c[0] + 0.5, HUT.c[1] + 0.5, G + 2);
    noob = builder(1, B(HUT.u0 - 6, HUT.c[1], G + 1), yawF, 'dirt');
    title('§l§aNOOB', '§fbuilds a house');
    tripod(P(8.5, -29, G + 3.3), hc);
    startJob(noobPlan({
      start: () => pov(),
      layer1: () => panFrom(P(12.5, -26.5, G + 4.6), 1.4),
      layer2: () => tripod(P(13.5, -24, G + 8.5), P(18.5, -21.5, G + 1.5)),
      roof: () => pov(),
      dark: () => { tripod(P(10.5, -27.5, G + 3.5), P(18.5, -21.5, G + 2.5)); title('§l§aNOOB', '§f...wait'); },
      punch: () => { tripod(P(12, -23.6, G + 2.2), P(16.5, -21.5, G + 1.6)); },
      out: () => { title('§l§aNOOB', '§f...forgot the door'); orbitSteve(4.5, 1.6, 200, 150, 2.8); },
    }), proHouse);
  }

  // ================= 2. PRO: the house =================
  function proHouse() {
    fade(0.15, 0.15, 0.3);
    after(0.25, () => {
      pro = builder(2, B(4, -6, G + 1), yawF, 'oak_planks', ['diamond_helmet', 'diamond_chestplate', 'diamond_leggings', 'diamond_boots']);
      title('§l§bPRO', '§fbuilds a house');
      tripod(P(2.5, -11, G + 3.6), P(16.5, 0.5, G + 2.5));
      startJob(proPlan({
        run: c => cmd(c),
        walls: () => shoulder(3.4, 0.9, 1.2),
        side: () => panFrom(P(9.5, 11.5, G + 1.8), 1.3),
        left: () => pov(),
        pillar: () => panFrom(P(12.5, 12.5, G + 2.5), 1.0),
        floor: () => pov(),
        roof: () => tripod(P(8.5, -9.5, G + 10.5), P(17.5, 0.5, G + 6)),
        roofBack: () => shoulder(3.0, 1.3, -1.1),
        ridge: () => orbitSteve(6.5, 3, 270, 330, 7),
        down: () => panFrom(P(12.5, 12, G + 3.5), 1.0),
        details: () => shoulder(3.0, 0.8, 1.0),
        hero: () => {
          shot(t => ({ pos: P(1.5 - t * 0.5, 0.5, G + 2 + t * 0.2), look: P(14, 0.5, G + 3.8 + t * 0.3) }));
          sound('random.levelup', stevePos(), 0.8);
          anim('animation.fi_explorer.swing'); burst('minecraft:villager_happy', head(), 10, 1);
          title('§l§bPRO', '§fbuilt a house');
        },
      }), noobTrap);
    });
  }

  // ================= 3a. NOOB: a trap and a wall =================
  function noobTrap() {
    fade(0.15, 0.15, 0.3);
    after(0.25, () => {
      control(noob);
      const [tu, tw] = NOOB_PIT, pit = P(tu + 0.5, tw + 0.5, G);
      tripod(P(9, -26.5, G + 2.6), P(14, -21.5, G + 1));
      startJob(noobTrapPlan({
        start: () => { title('§l§aNOOB', '§fbuilds a trap'); shoulder(3, 1, 1); },
        proud: () => tripod(P(10.5, -25.5, G + 2), pit),
        fell: () => {
          sound('game.player.hurt', stevePos(), 1); shake(0.4, 0.25); burst('minecraft:basic_smoke_particle', pit, 8, 0.5);
          tripod(P(tu - 1.5, tw - 2.5, G + 4.2), P(tu + 0.5, tw + 0.5, G - 0.5));
          title('§l§aNOOB', '§f...oops');
        },
        climb: () => pov(),
        wall: () => { title('§l§aNOOB', '§fbuilds defences'); tripod(P(6.5, -27, G + 2.4), P(12.5, -21.5, G + 1.4)); },
        done: () => orbitSteve(4, 1.8, 160, 210, 2.6),
      }), proYard);
    });
  }

  // ================= 3b. PRO: fence, lanterns, golem, traps =================
  function proYard() {
    fade(0.15, 0.15, 0.3);
    after(0.25, () => {
      control(pro);
      const [gu, gw] = GOLEM;
      tripod(P(2, -12, G + 5), P(14, 0.5, G + 1.5));
      startJob(proYardPlan({
        fence: () => { title('§l§bPRO', '§fbuilds defences'); pov(); after(4, () => panFrom(P(1.5, -12.5, G + 3.2), 1.2)); },
        fenceBack: () => tripod(P(1, -15, G + 10), P(15, 0.5, G + 1)),
        lanterns: () => pov(),
        golem: () => { title('§l§bPRO', '§fbuilds an iron golem'); tripod(P(gu - 4, gw - 5, G + 2.4), P(gu + 0.5, gw + 0.5, G + 2)); },
        golemUp: () => {
          for (const [u, w, y] of [[gu, gw, G + 1], [gu, gw, G + 2], [gu, gw - 1, G + 2], [gu, gw + 1, G + 2], [gu, gw, G + 3]]) cmd(`setblock ${xyz(B(u, w, y))} air`);
          safe(() => dim().spawnEntity('minecraft:iron_golem', B(gu, gw, G + 1)));
          burst('minecraft:villager_happy', P(gu + 0.5, gw + 0.5, G + 1.5), 20, 1.5);
          sound('random.anvil_use', B(gu, gw, G + 2), 0.8);
        },
        pit: () => { title('§l§bPRO', '§fbuilds traps'); shoulder(3, 1.2, -1); },
        pitDone: () => pov(),
        tnt: () => tripod(P(TNT[0] - 4, TNT[1] - 3, G + 2), P(TNT[0] + 0.5, TNT[1] + 0.5, G + 0.5)),
        tntDone: () => {},
        ready: () => { tripod(P(9, -2.5, G + 2), P(12.5, 0.5, G + 2.4)); title('§l§bPRO', '§fready for the night'); },
      }), night);
    });
  }

  // ================= 4. NIGHT =================
  function night() {
    fade(0.2, 0.3, 0.4);
    after(0.3, () => {
      control(noob);
      placeSteve(B(HUT.c[0], HUT.c[1], G + 1));
      shot(t => ({ pos: P(-9 - t * 0.2, -11, G + 7 + t * 0.1), look: P(13, -9, G + 2) }));
      title('§l§9NIGHT', '§fwill the bases survive?');
    });
    for (let k = 0; k < 180; k++) after(0.3 + k * 0.05, () => cmd(`time set ${5050 + k * 50}`));
    after(9.8, mobs);
  }
  /** @param {string} id @param {number[]} from */
  function mob(id, from) {
    const e = safe(() => dim().spawnEntity(id, B(from[0], from[1], G + 1)));
    if (e) safe(() => e.addTag('fi_ep1'));
    return e;
  }
  const path = pts => pts.map(([u, w]) => B(u, w, G + 1));
  function mobs() {
    // a zombie for the noob
    const z1 = mob('minecraft:zombie', [2, -28]);
    if (z1) walk(z1, path([[2, -28], [14, -26], [15, -22], [16, -22], [17, -22]]), 0.09);
    shot(() => ({ pos: P(4, -33, G + 2.2), look: add(moverPos(z1) || B(10, -26, G + 1), v(0, 1.4, 0)) }));
    after(4.5, () => tripod(P(9, -30, G + 2.5), P(15.5, -22.5, G + 1.6)));
    // he sees it in his doorway…
    after(8.6, () => {
      title('§l§aNOOB', '§f...HELP');
      shot(() => ({ pos: add(eye(), rel(-0.42, 0.04, 0)), look: add(moverPos(z1) || B(16, -22, G + 1), v(0, 1.5, 0)), snap: true }));
      startJob([
        { t: 'look', u: 16, w: -22, y: G + 2 }, { t: 'wait', s: 0.6 },
        { t: 'call', fn: () => tripod(P(28.5, -25, G + 2.2), P(20.5, -21.5, G + 1.6)) },
        { t: 'break', u: HUT.u1, w: -22, y: G + 2, hits: 2, item: 'air', stand: [HUT.c[0], HUT.c[1], G + 1] },
        { t: 'break', u: HUT.u1, w: -22, y: G + 1, hits: 2 },
        { t: 'go', stand: [25, -22, G + 1], speed: 0.27 },
        { t: 'call', fn: () => { title('§l§aNOOB', '§fRUN!'); panFrom(P(31, -19, G + 2.4), 1.2); } },
        { t: 'go', stand: [38, -32, G + 1], speed: 0.27 },
      ]);
      after(3, () => { if (z1 && z1.isValid) walk(z1, path([[20, -22], [25, -22], [38, -32]]), 0.11); });
    });
    // a zombie for the pro: straight down the path… onto the trapdoors
    after(12, () => {
      const z2 = mob('minecraft:zombie', [-12, 0]);
      if (!z2) return;
      walk(z2, path([[-12, 0], [3, 0]]), 0.1);
      after(4, () => tripod(P(-1, 3.5, G + 1.4), P(3.5, 0.5, G + 1.2)));
      after(7.6, () => {
        for (const [u, w] of PIT) cmd(`setblock ${xyz(B(u, w, G))} ${trapdoor(true)}`);
        sound('random.door_open', B(3, 0, G), 1);
        release(z2);
        safe(() => z2.applyImpulse(v(0, -0.3, 0)));
        tripod(P(1.5, -1.5, G + 3.4), P(3.5, 0.5, G - 1.2));
      });
      after(9, () => title('§l§bPRO', '§ftrap 1: the pit'));
    });
    // a creeper onto the pressure plate
    after(22, () => {
      const [tu, tw] = TNT;
      const c = mob('minecraft:creeper', [-10, -13]);
      if (!c) return;
      walk(c, path([[-10, -13], [tu, tw]]), 0.09);
      after(3, () => tripod(P(tu - 5, tw - 6, G + 2.2), P(tu + 0.5, tw + 0.5, G + 1)));
      after(7.6, () => { sound('random.click', B(tu, tw, G + 1), 1); sound('random.fuse', B(tu, tw, G + 1), 1); });
      after(8.4, () => {
        cmd(`setblock ${xyz(B(tu, tw, G - 1))} air`);
        safe(() => dim().createExplosion(P(tu + 0.5, tw + 0.5, G - 0.5), 3, { breaksBlocks: true }));
        safe(() => c.applyDamage(60, { cause: EntityDamageCause.entityExplosion }));
        shake(1, 0.5);
        title('§l§bPRO', '§ftrap 2: TNT');
      });
    });
    // the pro at his door, his lanterns lit
    after(34, () => {
      control(pro);
      tripod(P(8.5, -2.5, G + 2), P(12.5, 0.5, G + 2.5));
      title('§l§bPRO', '§fsafe and sound');
    });
    after(37.5, () => {
      dolly(P(30, -36, G + 9), P(36, -30, G + 1.5), P(-4, -4, G + 12), P(15, -6, G + 2), 6);
      title('§l§eNOOB or PRO?', '§fPart 2: §cHACKER');
    });
    after(44, () => fade(0.3, 1, 0.4));
    after(45, end);
  }
}
const xyz = p => `${Math.floor(p.x)} ${Math.floor(p.y)} ${Math.floor(p.z)}`;
