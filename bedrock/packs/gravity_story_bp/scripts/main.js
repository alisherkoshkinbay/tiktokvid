// "Minecraft But Gravity Changes Every 10 Seconds" — self-running cinematic for Minecraft Bedrock.
//   /scriptevent video:start   start the story from where you stand (use a Flat world)
//   /scriptevent video:stop    stop and give back control
//   /scriptevent video:reset   stop, remove everything the story built and spawned
import { system, world, Player, HudVisibility, InputPermissionCategory, GameMode } from '@minecraft/server';
import { S, TAG, sec, v, add, safe, cmd, after, fade, driveCamera, removeActors, builder } from './lib.js';
import { SCENES } from './scenes.js';
import { ZONES, zoneOrigin, preload, unload, buildZone } from './zones.js';

const PRE_ROLL = 6;      // seconds of black at the start (cut in editing)
const TRANSITION = 1.4;  // black fade when travelling to a new location

function plan() {
  let t = PRE_ROLL, zone = 0;
  return SCENES.map((s, i) => {
    const travel = i > 0 && s.zone !== zone;
    const start = t + (travel ? TRANSITION : 0);
    zone = s.zone; t = start + s.dur;
    return { scene: s, i, travel, start, end: t };
  });
}
export const PLAN = plan();
export const TOTAL = PLAN[PLAN.length - 1].end + 0.5;

function lockPlayer(p, locked) {
  safe(() => p.onScreenDisplay.setHudVisibility(locked ? HudVisibility.Hide : HudVisibility.Reset));
  safe(() => p.inputPermissions.setPermissionCategory(InputPermissionCategory.Movement, !locked));
  safe(() => p.inputPermissions.setPermissionCategory(InputPermissionCategory.Camera, !locked));
}

function start(p) {
  const l = p.location;
  S.player = p; S.tick = 0; S.actors = []; S.timers = []; S.shot = undefined; S.bob = undefined;
  S.base = v(Math.floor(l.x), Math.floor(l.y), Math.floor(l.z));
  safe(() => world.setDynamicProperty('gv_base', JSON.stringify(S.base)));

  fade(0, PRE_ROLL - 0.4, 0.6);
  for (const r of ['sendcommandfeedback false', 'commandblockoutput false', 'dodaylightcycle false', 'domobspawning false',
    'doweathercycle false', 'falldamage false', 'dofiretick false', 'tntexplodes true', 'showcoordinates false'])
    cmd(`gamerule ${r}`);
  cmd('time set 6000'); cmd('weather clear');
  safe(() => p.setGameMode(GameMode.Adventure));
  lockPlayer(p, true);
  safe(() => p.addEffect('resistance', sec(TOTAL + 30), { amplifier: 4, showParticles: false }));
  safe(() => p.addEffect('fire_resistance', sec(TOTAL + 30), { amplifier: 0, showParticles: false }));

  // Keep every location loaded and build them during the black pre-roll.
  ZONES.forEach((_, i) => preload(i));
  after(0.3, () => buildZone(0));
  for (let i = 1; i < ZONES.length; i++) after(1.2 + i * 0.7, () => buildZone(i));

  for (const step of PLAN) {
    const { scene, travel, start: t0 } = step;
    if (travel) {
      after(t0 - TRANSITION, () => fade(0.4, 0.9, 0.5));
      after(t0 - TRANSITION + 0.45, () => {
        S.shot = undefined;
        removeActors([S.bob]);
        const o = zoneOrigin(scene.zone);
        safe(() => S.player.teleport(add(o, v(0.5, 0, -12.5))));
        if (S.bob) safe(() => S.bob.teleport(add(o, v(2.5, 0, -12.5))));
      });
      after(t0 - TRANSITION + 0.55, () => buildZone(scene.zone)); // rebuild in case chunks were not loaded earlier
    }
    after(t0, () => scene.run((x, y, z) => add(zoneOrigin(scene.zone), v(x, y, z))));
  }
  after(TOTAL, () => finish('§aVideo finished. Stop the screen recording.'));

  S.interval = system.runInterval(() => {
    if (!S.player) return;
    if (!S.player.isValid) { finish(); return; }
    driveCamera();
    if (S.tick % 100 === 0) safe(() => S.player.onScreenDisplay.setHudVisibility(HudVisibility.Hide));
    S.tick++;
  }, 1);
}

function finish(message) {
  const p = S.player;
  if (!p) return;
  for (const id of S.timers) safe(() => system.clearRun(id));
  if (S.interval >= 0) safe(() => system.clearRun(S.interval));
  S.timers = []; S.interval = -1; S.shot = undefined;
  safe(() => p.camera.clear());
  lockPlayer(p, false);
  for (const id of ['levitation', 'slow_falling', 'resistance', 'fire_resistance', 'water_breathing', 'jump_boost']) safe(() => p.removeEffect(id));
  safe(() => p.setGameMode(GameMode.Creative));
  S.player = undefined;
  if (message) safe(() => p.sendMessage(message));
}

function reset(p) {
  finish();
  S.player = p; // temporarily, so cmd() has a dimension
  const raw = safe(() => world.getDynamicProperty('gv_base'));
  for (const e of safe(() => p.dimension.getEntities({ tags: [TAG] })) || []) safe(() => e.remove());
  if (typeof raw === 'string') {
    S.base = JSON.parse(raw);
    ZONES.forEach((_, i) => {
      const b = builder(zoneOrigin(i));
      b.clear(-22, 0, -18, 22, 48, 32);
      b.fill(-22, -1, -18, 22, -1, 32, 'grass_block');
    });
    safe(() => p.teleport(add(S.base, v(0.5, 0, 0.5))));
  }
  cmd('time set 6000'); cmd('weather clear');
  system.runTimeout(() => { ZONES.forEach((_, i) => safe(() => p.dimension.runCommand(`tickingarea remove gv_zone${i}`))); }, 40);
  S.player = undefined;
  safe(() => p.sendMessage('§eGravity video reset. Run /scriptevent video:start to play it again.'));
}

system.afterEvents.scriptEventReceive.subscribe(ev => {
  const p = ev.sourceEntity;
  if (!(p instanceof Player)) return;
  if (ev.id === 'video:start') {
    if (S.player) { safe(() => p.sendMessage('§cThe video is already running. Use /scriptevent video:stop first.')); return; }
    start(p);
  } else if (ev.id === 'video:stop') {
    finish('§eVideo stopped.');
  } else if (ev.id === 'video:reset') {
    reset(p);
  }
});

// Show on screen that the pack is loaded, so a missing/inactive pack is easy to spot.
world.afterEvents.playerSpawn.subscribe(ev => {
  if (!ev.initialSpawn) return;
  system.runTimeout(() => safe(() => ev.player.sendMessage('§a[Gravity Story] loaded. Start: /scriptevent video:start')), 60);
});

export { unload };
