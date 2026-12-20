// "Minecraft But Gravity Changes Every 10 Seconds"
// Self-running cinematic for Minecraft Bedrock (iPhone).
// Start: /scriptevent video:start     Abort: /scriptevent video:stop
// The player is the actor; the camera moves on its own. Don't touch the screen.
import {
  system, world, Player, EasingType, HudVisibility, InputPermissionCategory, GameMode,
} from '@minecraft/server';

const TPS = 20;
const sec = s => Math.round(s * TPS);

/** @type {{player: Player, origin: {x:number,y:number,z:number}, t:number, mobs: import('@minecraft/server').Entity[], interval:number, track?: any} | undefined} */
let run;

const v = (x, y, z) => ({ x, y, z });
const add = (a, b) => v(a.x + b.x, a.y + b.y, a.z + b.z);

function cmd(c) {
  try { run.player.dimension.runCommand(c); } catch (e) { console.warn(`cmd failed: ${c} :: ${e}`); }
}

function safe(fn) { try { fn(); } catch (e) { console.warn(String(e)); } }

// ---------- world building ----------
function build(o) {
  // Use commands (fast, and they trigger block updates).
  const ab = (x, y, z) => `${o.x + x} ${o.y + y} ${o.z + z}`;
  const set = (x, y, z, b) => cmd(`setblock ${ab(x, y, z)} ${b}`);
  const fill = (x0, y0, z0, x1, y1, z1, b) => cmd(`fill ${ab(x0, y0, z0)} ${ab(x1, y1, z1)} ${b}`);
  // Clear the air above the set (flat world, but in case something is there).
  fill(-16, 0, -12, 16, 14, 28, 'minecraft:air');
  // Ground: grass floor.
  fill(-16, -1, -12, 16, -1, 28, 'minecraft:grass_block');

  // Small oak house behind-right.
  fill(5, 0, 4, 10, 3, 9, 'minecraft:oak_planks');
  fill(6, 0, 5, 9, 3, 8, 'minecraft:air');
  fill(5, 0, 4, 5, 3, 4, 'minecraft:oak_log'); fill(10, 0, 4, 10, 3, 4, 'minecraft:oak_log');
  fill(5, 0, 9, 5, 3, 9, 'minecraft:oak_log'); fill(10, 0, 9, 10, 3, 9, 'minecraft:oak_log');
  fill(4, 4, 3, 11, 4, 10, 'minecraft:spruce_planks');
  fill(5, 5, 4, 10, 5, 9, 'minecraft:spruce_planks');
  fill(7, 0, 4, 7, 1, 4, 'minecraft:air'); // doorway
  set(6, 1, 4, 'minecraft:glass_pane'); set(9, 1, 4, 'minecraft:glass_pane');

  // Tree on the left.
  fill(-8, 3, 4, -4, 4, 8, 'minecraft:oak_leaves');
  fill(-7, 5, 5, -5, 6, 7, 'minecraft:oak_leaves');
  fill(-6, 0, 6, -6, 5, 6, 'minecraft:oak_log');

  // Pond front-left.
  fill(-7, -1, -6, -3, -1, -3, 'minecraft:water');
  // Flowers.
  for (const [x, z] of [[2, -3], [-2, 2], [3, 3], [-1, -5], [12, -2], [-10, 0]]) set(x, 0, z, 'minecraft:poppy');
  for (const [x, z] of [[1, 5], [-3, 6], [13, 2], [-11, -4]]) set(x, 0, z, 'minecraft:dandelion');

  // Bounce pad for scene 5 (far back, out of earlier shots).
  fill(-4, -1, 18, 4, -1, 26, 'minecraft:slime');
}

function spawnMobs(o) {
  const dim = run.player.dimension;
  /** @type {[string, number, number][]} */
  const list = [
    ['minecraft:sheep', 2, 1], ['minecraft:sheep', -2, 2], ['minecraft:cow', 3, -1],
    ['minecraft:pig', -3, -1], ['minecraft:chicken', 1, 3], ['minecraft:chicken', -1, 3],
    ['minecraft:cow', -4, 3],
  ];
  run.mobs = [];
  for (const [id, x, z] of list) safe(() => run.mobs.push(dim.spawnEntity(id, add(o, v(x + 0.5, 0, z + 0.5)))));
}

// ---------- gravity helpers ----------
function everyone() { return [run.player, ...run.mobs.filter(m => m.isValid)]; }
function effectAll(id, seconds, amp) {
  for (const e of everyone()) safe(() => e.addEffect(id, sec(seconds), { amplifier: amp, showParticles: false }));
}
function clearAll(id) { for (const e of everyone()) safe(() => e.removeEffect(id)); }

// ---------- camera helpers ----------
function cam(pos, look, ease = 0, type = EasingType.InOutSine) {
  const opts = { location: pos, facingLocation: look };
  if (ease > 0) opts.easeOptions = { easeTime: ease, easeType: type };
  safe(() => run.player.camera.setCamera('minecraft:free', opts));
}
// Follow the player each few ticks from an offset.
function track(offset, lookUp = 1) { run.track = { offset, lookUp }; }
function stopTrack() { run.track = undefined; }
function fade(inT = 0.25, hold = 0.15, outT = 0.35) {
  safe(() => run.player.camera.fade({ fadeTime: { fadeInTime: inT, holdTime: hold, fadeOutTime: outT }, fadeColor: { red: 0, green: 0, blue: 0 } }));
}
function sound(id, vol = 1) { safe(() => run.player.playSound(id, { volume: vol })); }

// ---------- timeline (seconds from start) ----------
// 0-3  : pre-roll black (cut in editing). Gravity changes at 3.5, 13.5, 23.5, 33.5, 43.5, 53.5.
/** @returns {[number, () => void][]} */
function timeline(o) {
  const P = () => run.player.location;
  const O = (x, y, z) => add(o, v(x, y, z));
  return [
    [0.0, () => {
      fade(0.0, 2.6, 0.5);
      cmd('gamerule sendcommandfeedback false'); cmd('gamerule commandblockoutput false');
      cmd('gamerule dodaylightcycle false'); cmd('gamerule domobspawning false');
      cmd('gamerule doweathercycle false'); cmd('gamerule falldamage false');
      cmd('time set 6000'); cmd('weather clear');
      safe(() => run.player.setGameMode(GameMode.Adventure));
      safe(() => run.player.onScreenDisplay.setHudVisibility(HudVisibility.Hide));
      safe(() => run.player.inputPermissions.setPermissionCategory(InputPermissionCategory.Movement, false));
      safe(() => run.player.inputPermissions.setPermissionCategory(InputPermissionCategory.Camera, false));
      safe(() => run.player.getComponent('minecraft:inventory')?.container?.clearAll());
      build(o);
    }],
    [0.6, () => {
      spawnMobs(o);
      safe(() => run.player.teleport(O(0.5, 0, 0.5), { rotation: { x: 0, y: 180 } }));
      effectAll('resistance', 80, 4);
      cam(O(0.5, 2.2, -9), O(0.5, 1.2, 0.5));
    }],
    // --- 1. Gravity OFF: everything slowly floats up ---
    [3.0, () => cam(O(0.5, 1.6, -5), O(0.5, 1.4, 0.5), 1.2)],
    [3.5, () => { effectAll('levitation', 10, 0); sound('mob.shulker.shoot'); }],
    [5.0, () => cam(O(-7, 3, -6), O(0.5, 4, 0.5), 3.0)],
    [8.0, () => track(v(-6, 1, -6))],
    // --- 2. HEAVY gravity: fall + the sky starts falling ---
    [13.5, () => {
      clearAll('levitation'); stopTrack();
      cam(O(3, 0.6, -4), O(0.5, 7, 0.5)); // low angle looking up
      sound('random.anvil_land', 0.6);
    }],
    [15.0, () => cam(O(12, 6, -10), O(0, 0, 2), 2.5)],
    [15.2, () => { // sand, gravel and anvils rain down
      const blocks = ['minecraft:sand', 'minecraft:gravel', 'minecraft:sand', 'minecraft:red_sand', 'minecraft:anvil'];
      for (let i = 0; i < 70; i++) {
        system.runTimeout(() => {
          if (!run) return;
          const x = Math.floor(Math.random() * 25) - 12, z = Math.floor(Math.random() * 18) - 6;
          const y = 18 + Math.floor(Math.random() * 6);
          const a = O(x, y, z), b = O(x, y + 1, z);
          cmd(`setblock ${b.x} ${b.y} ${b.z} minecraft:dirt`);
          cmd(`setblock ${a.x} ${a.y} ${a.z} ${blocks[i % blocks.length]}`);
          // removing the block above sends a block update, so the sand starts to fall
          system.runTimeout(() => run && cmd(`setblock ${b.x} ${b.y} ${b.z} minecraft:air`), 1);
        }, Math.floor(i * 0.9));
      }
    }],
    [19.0, () => cam(O(0.5, 1.2, -3.5), O(0.5, 1.5, 0.5), 2.0)],
    // --- 3. REVERSED gravity: shoot into the sky ---
    [23.5, () => {
      effectAll('levitation', 10, 2); sound('mob.ghast.fireball');
      cam(O(0.5, 26, 3.5), O(0.5, 0, 0.5)); // high, looking down at them coming
    }],
    [27.5, () => track(v(4, -1.5, -4))],
    // --- 4. SIDEWAYS gravity: drift across the sky ---
    [33.5, () => {
      clearAll('levitation'); effectAll('slow_falling', 10, 0); stopTrack();
      cam(add(P(), v(0, 2, -10)), add(P(), v(0, 0, 0)));
      sound('mob.phantom.flap');
    }],
    [34.0, () => track(v(0, 1.5, -9))],
    ...Array.from({ length: 18 }, (_, i) => /** @type {[number, () => void]} */ ([34.0 + i * 0.5, () => {
      safe(() => run.player.applyKnockback({ x: 1.6, z: 0 }, 0.05));
      for (const m of run.mobs) if (m.isValid) safe(() => m.applyImpulse(v(0.35, 0.02, 0)));
    }])),
    // --- 5. BOUNCY gravity: dropped onto slime ---
    [43.5, () => {
      stopTrack(); fade(0.15, 0.2, 0.3);
      clearAll('slow_falling');
      system.runTimeout(() => {
        if (!run) return;
        safe(() => run.player.teleport(O(0.5, 14, 22.5), { rotation: { x: 0, y: 180 } }));
        run.mobs.forEach((m, i) => m.isValid && safe(() => m.teleport(O(-3 + (i % 4) * 2 + 0.5, 12 + i, 20 + (i % 3) * 2 + 0.5))));
        cam(O(-11, 1.5, 15), O(0, 5, 22.5));
      }, 4);
    }],
    [46.5, () => cam(O(-8, 2, 26), O(0, 3, 22.5), 3.0)],
    [49.0, () => { effectAll('levitation', 0.6, 6); sound('mob.slime.big'); }],
    [50.5, () => cam(O(0.5, 0.4, 12), O(0.5, 5, 22.5), 2.5)],
    // --- 6. ZERO gravity... forever ---
    [53.5, () => {
      effectAll('levitation', 30, 0); sound('beacon.deactivate');
      cam(add(P(), v(0, 1.6, -3)), add(P(), v(0, 1.4, 0)));
    }],
    [54.5, () => track(v(0, 0.8, -3.5))],
    [58.0, () => { stopTrack(); cam(O(0.5, 30, -30), O(0.5, 8, 22), 6.0, EasingType.InOutCubic); }],
    [64.5, () => fade(1.2, 2.0, 0.6)],
    [66.5, () => finish()],
  ];
}

function finish() {
  if (!run) return;
  const p = run.player;
  safe(() => p.camera.clear());
  safe(() => p.onScreenDisplay.setHudVisibility(HudVisibility.Reset));
  safe(() => p.inputPermissions.setPermissionCategory(InputPermissionCategory.Movement, true));
  safe(() => p.inputPermissions.setPermissionCategory(InputPermissionCategory.Camera, true));
  for (const id of ['levitation', 'slow_falling', 'resistance']) safe(() => p.removeEffect(id));
  safe(() => p.setGameMode(GameMode.Creative));
  system.clearRun(run.interval);
  run = undefined;
  safe(() => p.sendMessage('§aVideo finished. Stop the screen recording.'));
}

system.afterEvents.scriptEventReceive.subscribe(ev => {
  const p = ev.sourceEntity;
  if (!(p instanceof Player)) return;
  if (ev.id === 'video:stop') { finish(); return; }
  if (ev.id !== 'video:start' || run) return;
  const l = p.location;
  const origin = v(Math.floor(l.x), Math.floor(l.y), Math.floor(l.z));
  run = { player: p, origin, t: 0, mobs: [], interval: 0 };
  /** @type {[number, () => void][]} */
  const events = timeline(origin).sort((a, b) => a[0] - b[0]).map(([s, fn]) => [sec(s), fn]);
  let next = 0;
  run.interval = system.runInterval(() => {
    if (!run) return;
    if (!run.player.isValid) { finish(); return; }
    while (next < events.length && events[next][0] <= run.t) { safe(events[next][1]); next++; if (!run) return; }
    if (run.track && run.t % 4 === 0) {
      const p = run.player.location;
      cam(add(p, run.track.offset), add(p, v(0, run.track.lookUp, 0)), 0.22, EasingType.Linear);
    }
    run.t++;
  }, 1);
});
