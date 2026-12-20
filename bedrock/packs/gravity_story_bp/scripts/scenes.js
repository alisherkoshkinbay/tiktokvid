// The story: 16 scenes across 6 locations. Each scene's run() schedules its own events with after().
import {
  S, v, add, after, spawn, liveActors, everyone, effect, uneffect, normalGravity, push, pull,
  sound, particle, burst, boom, gravityPulse, blockRain, still, dolly, orbit, follow, firstPerson,
  fade, cmd, setTime, safe, dim,
} from './lib.js';

const P = () => S.player;
const bob = () => S.bob;
const here = () => S.player.location;

function place(ent, pos, yaw = 0) { if (ent && ent.isValid) safe(() => ent.teleport(pos, { rotation: { x: 0, y: yaw } })); }
/** @param {any[][]} l @returns {any[][]} */
const list = l => l;
function mobsOnly() { return liveActors().filter(e => e !== S.bob); }

/** @type {{zone:number, dur:number, title:string, line:string, run:(O:(x:number,y:number,z:number)=>{x:number,y:number,z:number})=>void}[]} */
export const SCENES = [
  // ===================== MEADOW =====================
  {
    zone: 0, dur: 12, title: 'GRAVITY: OFF',
    line: 'In this world, gravity changes every ten seconds. And the first time… it just switched off.',
    run(O) {
      place(P(), O(0.5, 0, 0.5), 180);
      for (const [id, x, z] of list([['sheep', 3, 2], ['sheep', -3, 3], ['cow', 4, -2], ['pig', -3, -2], ['chicken', 1, 3], ['chicken', -1, 4], ['cow', -5, 1]]))
        spawn(`minecraft:${id}`, O(x + 0.5, 0, z + 0.5), { still: true });
      S.bob = spawn('minecraft:villager_v2', O(2.5, 0, 0.5), { name: 'Bob', still: true });
      dolly(O(-8, 3, -10), O(0.5, 1.4, 0.5), O(0.5, 1.7, -4), O(0.5, 1.5, 0.5), 3);
      after(3, () => { gravityPulse(); effect(everyone(), 'levitation', 9, 0); sound('mob.shulker.shoot'); });
      after(3.3, () => follow(P, v(-4, 0.4, -5)));
      after(7, () => firstPerson(65, 180));
      after(10, () => follow(P, v(0, 2, -12)));
    },
  },
  {
    zone: 0, dur: 14, title: 'GRAVITY: HEAVY',
    line: 'Then it came back. Way too strong. And it wasn’t just me falling — the sky started falling too.',
    run(O) {
      normalGravity(); gravityPulse();
      still(O(3, 0.6, -4), O(0.5, 8, 0.5));
      after(1.6, () => { sound('random.anvil_land'); burst('minecraft:critical_hit_emitter', here(), 6, 1.5); });
      after(2, () => dolly(O(14, 7, -12), O(0, 0, 2), O(16, 9, -4), O(0, 0, 3), 7));
      after(2.5, () => blockRain(O(0, 0, 2), 90, 13, 18, ['sand', 'gravel', 'red_sand', 'sand', 'anvil'], 7));
      after(9, () => follow(bob, v(2.5, 1, -3), v(0, 1.6, 0)));
      after(11, () => firstPerson(-60, 180));
    },
  },
  {
    zone: 0, dur: 12, title: 'GRAVITY: REVERSED',
    line: 'Ten seconds later, down became up. Everything shot straight into the sky.',
    run(O) {
      gravityPulse(); sound('mob.ghast.fireball');
      effect(everyone(), 'levitation', 6, 3);
      still(O(0.5, 28, 4), O(0.5, 0, 0.5));
      after(6, () => { uneffect(everyone(), 'levitation'); effect(everyone(), 'slow_falling', 30, 0); follow(P, v(5, -1.5, -5), v(0, 1.8, 0)); });
      after(9, () => orbit(here(), 7, 0.5, 200, 260, 3));
    },
  },
  {
    zone: 0, dur: 12, title: 'GRAVITY: SIDEWAYS',
    line: 'Then gravity decided to go… sideways. We drifted right over my house.',
    run(O) {
      gravityPulse();
      follow(P, v(0, 1.5, -10));
      for (let i = 0; i < 22; i++) after(0.2 + i * 0.5, () => push(everyone(), 1.3, 0.35, 0.02));
      after(6, () => follow(P, v(-7, 3, -7)));
      after(9.5, () => firstPerson(45, 270));
    },
  },
  {
    zone: 0, dur: 14, title: 'GRAVITY: BOUNCY',
    line: 'Next, the ground turned bouncy. Every landing launched us right back up.',
    run(O) {
      fade(0.15, 0.25, 0.35);
      after(0.2, () => {
        normalGravity();
        place(P(), O(0.5, 14, 23.5), 180);
        mobsOnly().forEach((m, i) => place(m, O(-3 + (i % 4) * 2 + 0.5, 11 + i, 20 + (i % 3) * 2 + 0.5)));
        place(bob(), O(2.5, 16, 22.5));
        uneffect(mobsOnly(), 'slowness');
        still(O(-12, 2, 16), O(0, 4, 23));
      });
      after(4, () => dolly(O(-12, 2, 16), O(0, 4, 23), O(-9, 1, 29), O(0, 3, 23), 4));
      after(7, () => { effect(everyone(), 'levitation', 0.5, 7); sound('mob.slime.big'); });
      after(9, () => still(O(0.5, 0.4, 13), O(0.5, 6, 23)));
      after(12, () => follow(P, v(3, 1, -4)));
    },
  },
  // ===================== MOUNTAIN =====================
  {
    zone: 1, dur: 16, title: 'GRAVITY: MOON',
    line: 'The next bounce threw me across the map — onto a mountain. And now gravity felt like the moon.',
    run(O) {
      place(P(), O(0.5, 28, 9.5), 180);
      place(bob(), O(5.5, 0, -12.5), 0);
      orbit(O(0, 14, 10), 32, 10, 200, 250, 6);
      after(3, () => { gravityPulse(); effect([P()], 'slow_falling', 14, 0); push([P()], 0, -0.9, 0.45); });
      after(6, () => follow(P, v(0, -3, -6), v(0, 1.5, 0)));
      after(10, () => firstPerson(40, 180));
      after(13, () => still(O(6, 1.2, -14), add(here(), v(0, 1, 0))));
    },
  },
  {
    zone: 1, dur: 16, title: 'MOBS: NO GRAVITY',
    line: 'But down here, gravity only stopped working for the monsters. That was… a problem.',
    run(O) {
      setTime(12600);
      place(P(), O(0.5, 0, -13.5), 180);
      for (const [id, x, z] of list([['husk', -1, -3], ['husk', 2, -4], ['husk', 0, -1], ['spider', -3, -5], ['creeper', 1, -6], ['creeper', -2, -7]]))
        spawn(`minecraft:${id}`, O(x + 0.5, 0, z + 0.5), { still: true });
      still(O(0.5, 2, -10), O(0.5, 1.2, -3));
      after(2, () => { gravityPulse(); effect(mobsOnly().filter(m => m.typeId !== 'minecraft:villager_v2'), 'levitation', 14, 1); sound('mob.endermen.portal'); });
      after(4, () => orbit(O(0.5, 4, -4), 10, 2, 160, 220, 6));
      after(8, () => {
        for (const c of mobsOnly().filter(m => m.typeId === 'minecraft:creeper')) {
          for (let i = 0; i < 8; i++) after(i * 0.3, () => pull([c], here(), 0.6));
          safe(() => c.triggerEvent('minecraft:start_exploding_forced'));
        }
      });
      after(8.5, () => still(O(-6, 3, -18), O(0.5, 5, -7)));
      after(11, () => {
        for (const c of mobsOnly().filter(m => m.typeId === 'minecraft:creeper')) {
          const l = c.location; boom(l, 2.5, false); burst('minecraft:large_explosion', l, 5, 1.5); safe(() => c.remove());
        }
      });
      after(12.5, () => dolly(O(-6, 3, -18), O(0.5, 5, -7), O(0.5, 1.6, -18), O(0.5, 8, -5), 3.5));
    },
  },
  // ===================== TNT FIELD =====================
  {
    zone: 2, dur: 16, title: 'GRAVITY: UPWARD',
    line: 'Then I landed in a TNT field. And gravity started pulling things up. Including the TNT.',
    run(O) {
      setTime(6000);
      place(P(), O(-14.5, 10, -3.5), 0);
      place(bob(), O(-13.5, 10, -4.5), 0);
      still(O(-16, 12, -9), O(-4, 4, 8));
      const tnts = [];
      after(1, () => { for (let x = -8; x <= 8; x += 4) { const t = spawn('minecraft:tnt', O(x + 0.5, 0, -4.5), { actor: false }); if (t) tnts.push(t); } sound('random.fuse'); });
      after(1.6, () => gravityPulse());
      for (let i = 0; i < 10; i++) after(1.7 + i * 0.25, () => { for (const t of tnts) if (t.isValid) safe(() => t.applyImpulse(v(0, 0.35, 0))); });
      after(2, () => dolly(O(-16, 12, -9), O(-4, 4, 8), O(-16, 12, -9), O(0, 18, 0), 2.5));
      after(5, () => {
        for (let i = 0; i < 5; i++) after(i * 0.2, () => { const p = O(-8 + i * 4, 20 + Math.random() * 4, -3); boom(p, 3); burst('minecraft:huge_explosion_emitter', p, 1, 0); });
        for (let i = 0; i < 6; i++) after(0.3 + i * 0.25, () => spawn('minecraft:fireworks_rocket', O(-10 + i * 4, 0, 0), { actor: false }));
      });
      after(5.2, () => still(O(0.5, 1, -18), O(0.5, 18, -2)));
      after(9, () => orbit(O(0.5, 10, -3), 18, 2, 170, 230, 7));
    },
  },
  {
    zone: 2, dur: 16, title: 'GRAVITY: HEAVY x10',
    line: 'Ten seconds later it flipped to heavy — and everything that went up came crashing down.',
    run(O) {
      gravityPulse();
      still(O(24, 14, -6), O(0, 0, 12));
      after(0.5, () => { for (const [x, z] of [[-6, 9], [6, 12], [0, 16], [-3, 6]]) spawn('minecraft:tnt', O(x + 0.5, 26, z + 0.5), { actor: false }); sound('random.fuse'); });
      after(4.6, () => still(O(26, 18, -10), O(0, 0, 12)));
      after(8, () => orbit(O(0, 0, 12), 24, 10, 90, 30, 6));
      after(13, () => { place(P(), O(-14.5, 10, -3.5), 0); firstPerson(35, -30); });
    },
  },
  // ===================== AQUARIUM =====================
  {
    zone: 3, dur: 14, title: 'GRAVITY: REVERSED (WATER)',
    line: 'The blast sent me flying into a water tower. Then gravity reversed. Underwater.',
    run(O) {
      place(P(), O(0.5, 0, 0.5), 180);
      place(bob(), O(-7.5, 0, -8.5), 0);
      effect([P()], 'water_breathing', 30, 0);
      for (const [id, x, y, z] of list([['squid', -2, 3, 2], ['cod', 2, 2, -2], ['cod', -1, 5, -2], ['cod', 3, 6, 1], ['axolotl', -3, 1, -3], ['axolotl', 2, 1, 3]]))
        spawn(`minecraft:${id}`, O(x + 0.5, y, z + 0.5));
      dolly(O(0.5, 4, -14), O(0.5, 6, 0.5), O(0.5, 3, -8), O(0.5, 2, 0.5), 3);
      after(2.5, () => { gravityPulse(); effect(everyone().filter(e => e !== S.bob), 'levitation', 12, 1); });
      after(5, () => follow(P, v(0, 0.5, -7.5)));
      after(10, () => dolly(O(0.5, 12, -9), here(), O(0.5, 24, -10), add(here(), v(0, 6, 0)), 4));
    },
  },
  {
    zone: 3, dur: 14, title: 'BLOCKS: HEAVY',
    line: 'Then gravity went after the blocks. The sand towers collapsed — and the tower cracked open.',
    run(O) {
      normalGravity();
      place(P(), O(0.5, 0, -11.5), 0);
      place(bob(), O(2.5, 0, -11.5), 0);
      still(O(-18, 8, -14), O(0, 4, 8));
      gravityPulse();
      [[-14, 10], [-8, 14], [9, 12], [15, 16]].forEach(([x, z], i) => after(1 + i * 0.6, () => { boom(O(x + 1, 1, z + 1), 2.5, true); }));
      after(2, () => blockRain(O(0, 0, 18), 50, 16, 14, ['sand', 'gravel', 'sand'], 5));
      after(5.5, () => still(O(10, 3, -7), O(4, 3, 0)));
      after(6, () => { boom(O(5.5, 2, 0.5), 3, true); boom(O(-4.5, 1, 0.5), 3, true); sound('random.glass'); });
      after(9, () => orbit(O(0.5, 4, 0.5), 15, 5, 200, 140, 5));
    },
  },
  // ===================== SKY ISLANDS =====================
  {
    zone: 4, dur: 16, title: 'GRAVITY: SIDEWAYS',
    line: 'The flood washed me out… and the next reverse threw me all the way up to the sky islands.',
    run(O) {
      setTime(9000);
      place(P(), O(0.5, 31, 0.5), 30);
      place(bob(), O(14.5, 34, 8.5), 200);
      dolly(O(0.5, 20, -14), O(0.5, 31, 0.5), O(-10, 36, -10), O(0.5, 31, 0.5), 3);
      after(3, () => { gravityPulse(); effect([P()], 'slow_falling', 13, 0); });
      for (let i = 0; i < 8; i++) after(3.2 + i * 0.4, () => push([P()], 1.0, 0.6, i === 0 ? 0.5 : 0.02));
      after(6, () => follow(P, v(-6, 2, -6)));
      after(11, () => firstPerson(70, 30));
      after(13, () => still(O(-20, 38, -8), O(4, 34, 14)));
    },
  },
  {
    zone: 4, dur: 16, title: 'GRAVITY: CHAOS',
    line: 'Then a storm rolled in — and the changes got faster. Every two seconds. Something was causing this.',
    run(O) {
      setTime(13000); cmd('weather thunder');
      orbit(O(5, 33, 14), 26, 6, -40, 40, 8);
      const modes = [
        () => effect([P()], 'levitation', 1.2, 2),
        () => { uneffect([P()], 'levitation'); effect([P()], 'slow_falling', 2, 0); },
        () => push([P()], -0.8, 0.8, 0.3),
        () => effect([P()], 'levitation', 1, 4),
        () => normalGravity([P()]),
        () => effect([P()], 'slow_falling', 6, 0),
      ];
      modes.forEach((m, i) => after(1 + i * 2, () => { gravityPulse(); m(); }));
      [1.5, 3, 4.2, 6, 7.5, 9, 11.5, 13].forEach((t, i) => after(t, () => {
        const spots = [[-4, 37, 20], [14, 34, 8], [0, 31, 0], [10, 41, 26], [-8, 36, 16], [16, 33, 12]];
        const [x, y, z] = spots[i % spots.length]; spawn('minecraft:lightning_bolt', O(x, y, z), { actor: false });
      }));
      after(8, () => follow(P, v(0, 0.5, -3.5)));
      after(12, () => still(O(-4, 24, 12), O(-4, 40, 22)));
    },
  },
  // ===================== THE MACHINE =====================
  {
    zone: 5, dur: 16, title: 'THE SOURCE',
    line: 'Then I found it. A machine, made of obsidian… pulling everything towards it.',
    run(O) {
      setTime(13500); cmd('weather thunder');
      place(P(), O(0.5, 0, -6.5), 0);
      place(bob(), O(3.5, 0, -7.5), 0);
      for (const [x, z] of [[-9, 3], [9, 3], [-9, 21], [9, 21]]) spawn('minecraft:ender_crystal', O(x + 0.5, 9, z + 0.5), { actor: false });
      for (const [id, x, z] of list([['cow', -12, 0], ['sheep', 12, 2], ['pig', -11, 8], ['chicken', 12, 10], ['sheep', -6, -4]])) spawn(`minecraft:${id}`, O(x + 0.5, 0, z + 0.5));
      dolly(O(0.5, 1, -22), O(0.5, 8, 12), O(0.5, 2, -12), O(0.5, 7, 12), 6);
      after(2, () => { sound('beacon.activate'); burst('minecraft:portal_directional', O(0.5, 7, 12), 40, 4); });
      after(6, () => dolly(O(12, 3, 4), O(0, 14, 12), O(12, 18, 8), O(0, 14, 12), 3));
      for (let i = 0; i < 18; i++) after(9 + i * 0.3, () => pull(everyone(), O(0.5, 0, 12), 0.5));
      after(9, () => follow(P, v(0, 2, -5), v(0, 1.5, 4)));
      after(13, () => firstPerson(-25, 0));
    },
  },
  {
    zone: 5, dur: 18, title: 'BOOM',
    line: 'So I did the only thing that made sense. I blew it up.',
    run(O) {
      place(P(), O(0.5, 0, -8.5), 0);
      still(O(-3, 1.8, -12), O(0.5, 5, 12));
      after(0.5, () => { for (const [x, z] of [[-3, 9], [3, 9], [-3, 15], [3, 15]]) spawn('minecraft:tnt', O(x + 0.5, 0, z + 0.5), { actor: false }); sound('random.fuse'); });
      after(1.5, () => still(O(3.5, 1, 6.5), O(0, 0.5, 9.5)));
      after(3.4, () => still(O(0.5, 10, -28), O(0.5, 6, 12)));
      after(4.6, () => {
        for (let i = 0; i < 6; i++) after(i * 0.35, () => { const p = O(-4 + Math.random() * 9, 2 + Math.random() * 12, 10 + Math.random() * 5); boom(p, 4, true); burst('minecraft:huge_explosion_emitter', p, 1, 0); });
      });
      after(5, () => dolly(O(0.5, 10, -28), O(0.5, 6, 12), O(0.5, 6, -18), O(0.5, 4, 12), 5));
      after(8, () => { spawn('minecraft:lightning_bolt', O(0.5, 0, 12), { actor: false }); sound('ambient.weather.thunder'); });
      after(11, () => {
        normalGravity(); cmd('weather clear'); sound('beacon.deactivate');
        place(P(), O(0.5, 0, -8.5), 0); place(bob(), O(2.5, 0, -8.5), 0);
        still(O(1.5, 1.6, -4.5), O(1.5, 1.4, -8.5));
      });
      after(14, () => orbit(O(1.5, 0, -8.5), 5, 1.2, 180, 230, 4));
    },
  },
  {
    zone: 5, dur: 20, title: '…FOREVER',
    line: 'Gravity was back to normal. Finally. … Then the clock ticked again. The machine wasn’t breaking gravity — it was holding it.',
    run(O) {
      setTime(18000);
      firstPerson(-75, 0);
      [3, 4, 5].forEach(t => after(t, () => sound('note.bass')));
      after(6, () => {
        gravityPulse(); sound('mob.wither.spawn', undefined, 0.5);
        burst('minecraft:sonic_explosion', here(), 3, 2);
        for (let i = 0; i < 12; i++) {
          const a = i / 12 * Math.PI * 2, id = ['cow', 'sheep', 'pig', 'chicken'][i % 4];
          spawn(`minecraft:${id}`, O(0.5 + Math.cos(a) * 7, 0, -8.5 + Math.sin(a) * 7));
        }
        after(0.1, () => effect(everyone(), 'levitation', 30, 0));
      });
      after(6.5, () => follow(P, v(0, -4, -4), v(0, 2, 0)));
      after(11, () => dolly(O(0.5, 8, -20), add(here(), v(0, 1, 0)), O(0.5, 40, -60), add(here(), v(0, 6, 0)), 7));
      after(18, () => fade(1.0, 2.0, 0.6));
    },
  },
];
