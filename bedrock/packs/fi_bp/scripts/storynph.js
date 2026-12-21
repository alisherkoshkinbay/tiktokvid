// NOOB vs PRO vs HACKER — "build a house", filmed like a real player recording: every block is put in by hand.
// 1 the noob builds a dirt box around himself… with no door, and has to punch his way out.
// 2 the pro: stone and log walls from outside, scaffolding up, the attic floor, a stair roof from on top, the details.
// 3 the hacker: a command for the moat, then he flies round and a castle appears around him (his reach is hacked).
// 4 all three in one sweep: "Which one are you?"
// The cameras cut between a tripod, over-the-shoulder, and his own eyes.
import { S, v, add, sub, safe, cmd, dim, after } from './core.js';
import { R, P, B, yawForward } from './world.js';
import { HUT, HOUSE, CASTLE, noobPlan, proPlan, castleCells, hackerRoute, moatCommands } from './worldnph.js';
import { spawnSteve, face, anim, hold, stevePos, flyTo } from './actor.js';
import { startJob, startNuke, jobTarget, eye } from './buildjob.js';
import { shake, fade, shot, rel, dolly, orbit, orbitSteve, panFrom } from './camera.js';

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
  if (!e) return;
  safe(() => e.setProperty('fi:skin', skin));
  for (const [slot, it] of [['head', armor && armor[0]], ['chest', armor && armor[1]], ['legs', armor && armor[2]], ['feet', armor && armor[3]]])
    safe(() => e.runCommand(`replaceitem entity @s slot.armor.${slot} 0 ${it || 'air'}`));
  hold(item);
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
/** Beside a flier, on the outside of what he flies round (centre c), so the build is behind him. */
function chase(c, out = 7, up = 3) {
  shot(() => {
    const p = stevePos(), d = norm(v(p.x - c.x, 0, p.z - c.z));
    return { pos: v(p.x + d.x * out, p.y + up, p.z + d.z * out), look: add(p, v(0, 0.6, 0)) };
  });
}

/** @param {() => void} end */
export function playNph(end) {
  const G = R.GY, yawF = yawForward();
  cmd('weather clear'); cmd('time set 5000');

  // ================= 1. NOOB =================
  const hc = P(HUT.c[0] + 0.5, HUT.c[1] + 0.5, G + 2);
  builder(1, B(HUT.u0 - 6, HUT.c[1], G + 1), yawF, 'dirt');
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
  }), pro);

  // ================= 2. PRO =================
  function pro() {
    fade(0.15, 0.15, 0.3);
    after(0.25, () => {
      builder(2, B(4, -6, G + 1), yawF, 'oak_planks', ['diamond_helmet', 'diamond_chestplate', 'diamond_leggings', 'diamond_boots']);
      title('§l§bPRO', '§fbuilds a house');
      tripod(P(2.5, -11, G + 3.6), P(16.5, 0.5, G + 2.5));
      const run = c => cmd(c);
      startJob(proPlan({
        run,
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
      }), hacker);
    });
  }

  // ================= 3. HACKER =================
  function hacker() {
    const C = CASTLE, [cu, cw] = C.c, ccen = P(cu + 0.5, cw + 0.5, G + 9);
    fade(0.15, 0.15, 0.3);
    after(0.25, () => {
      builder(3, B(C.u0 - 8, cw, G + 1), yawF, 'command_block');
      title('§l§cHACKER', '§fbuilds a house');
      tripod(P(C.u0 - 18, cw - 4, G + 2.4), P(C.u0 - 7.5, cw + 0.5, G + 2.2));
    });
    after(1.5, () => { anim('animation.fi_explorer.reach'); sound('random.click', stevePos(), 1); sound('beacon.activate', stevePos(), 0.6); });
    after(1.9, () => {
      safe(() => dim().spawnEntity('minecraft:lightning_bolt', P(cu + 0.5, cw + 0.5, G + 1)));
      sound('ambient.weather.thunder', ccen, 1); shake(1, 0.4);
      for (const c of moatCommands()) cmd(c);
      sound('bucket.empty_water', P(C.u0 - 3, cw, G), 1);
      tripod(P(C.u0 - 26, cw - 9, G + 6), P(cu, cw, G + 1));
    });
    after(3.2, () => {
      hold('quartz_bricks');
      const route = hackerRoute();
      let len = 0, prev = stevePos();
      for (const p of route) { len += Math.hypot(p.x - prev.x, p.y - prev.y, p.z - prev.z); prev = p; }
      const speed = 1.5, T = len / speed / 20;
      chase(ccen);
      after(T * 0.22, () => tripod(P(C.u0 - 24, cw + 0.5, G + 2), ccen));
      after(T * 0.45, () => pov());
      after(T * 0.58, () => chase(ccen, 9, 5));
      after(T * 0.78, () => tripod(P(C.u0 - 16, cw - 14, G + 24), P(cu, cw, G + 10)));
      startNuke(castleCells(), route, speed, 11, 40, () => {
        // done: he lands on the keep beside his beacon
        sound('random.levelup', ccen, 1);
        burst('minecraft:totem_particle', P(cu + 0.5, cw + 0.5, G + C.K + 3), 60, 6);
        flyTo(B(C.keep[0] + 2, cw, G + C.K + 1), 1.4, () => face(yawF + 180, 0), 0.8);
        shot(() => ({ pos: P(C.u0 - 3, cw + 0.5, G + C.K + 5), look: head() }));
        after(1.6, () => { anim('animation.fi_explorer.swing'); title('§l§cHACKER', '§fbuilt a house'); });
        for (let j = 0; j < 4; j++) after(1.8 + j * 0.5, () => { burst('minecraft:totem_particle', P(cu + 0.5, cw + 0.5, G + C.K + 6 + j), 30, 3); sound('firework.blast', P(cu, cw, G + C.K + 6), 0.9); });
        after(4.2, () => orbit(P(cu + 0.5, cw + 0.5, G + 6), 44, 15, 186, 222, 4.4, 4));
        after(8.6, final);
      });
    });
  }

  // ================= 4. WHICH ONE ARE YOU? =================
  function final() {
    dolly(P(5, -26, G + 6), P(HUT.c[0] + 0.5, HUT.c[1] + 0.5, G + 2), P(-16, 28.5, G + 15), P(CASTLE.c[0] + 0.5, CASTLE.c[1] + 0.5, G + 10), 6);
    title('§l§eWhich one are you?', '§aNOOB §f· §bPRO §f· §cHACKER');
    after(6.4, () => fade(0.3, 1, 0.4));
    after(7.4, end);
  }
}
