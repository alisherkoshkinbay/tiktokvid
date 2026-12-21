// "The Forgotten Island — Episode 1": a self-running cinematic for Minecraft Bedrock.
//   /scriptevent video:start   episode 1: fly out over the open ocean, look out to sea (the island is built ahead), run it
//   /scriptevent video:ep2     episode 2 (the escape): the same, from where episode 1 ended
//   /scriptevent video:ep3     episode 3 (the sunken gate): out at sea, the ring and the shaft
//   /scriptevent video:nph     Noob vs Pro vs Hacker: build a house (stand on flat ground, look where it should be built)
//   /scriptevent video:mobs    Mob health towers: one block per heart (stand on a flat world, look along the row)
//   /scriptevent video:mountain  Mountain House: a build timelapse (stand on a flat world, look where the mountain should rise)
//   /scriptevent video:cabin   Hillside Cabin: a build timelapse on your own terrain (stand at the foot of a hill, facing it)
//   /scriptevent video:house   Starter House: built the way a player builds (stand on fairly flat ground, look where it should go)
//   /scriptevent video:stop    stop and give back control
//   /scriptevent video:reset   stop, remove the actors, clear weather/fog/ticking areas
import { system, world, Player, HudVisibility, HudElement, InputPermissionCategory, GameMode } from '@minecraft/server';
import { S, TAG, v, add, safe, cmd, after, sec } from './core.js';
import { R, setupFrame, scanOcean, buildAll, loadAreas, runQueue, queued, clearQueue } from './world.js';
import { tickActor } from './actor.js';
import { driveCamera, clearShot, fade, camPos } from './camera.js';
import { tickPlane } from './plane.js';
import { play, LENGTH } from './story.js';
import { play2, LENGTH2 } from './story2.js';
import { play3, LENGTH3 } from './story3.js';
import { buildEp3 } from './world3.js';
import { playNph, LENGTH_NPH } from './storynph.js';
import { buildStage } from './worldnph.js';
import { playHp, buildHp, LENGTH_HP } from './storyhp.js';
import { playMtn, buildMtn, LENGTH_MTN } from './storymtn.js';
import { playCabin, buildCabin, LENGTH_CABIN } from './storyhill.js';
import { playHouse, buildHouse, LENGTH_HOUSE } from './storyhouse.js';
import { tickMovers, clearMovers } from './mover.js';
import { tickJob, stopJob } from './buildjob.js';

const PREP_LIMIT = 60;   // seconds to wait for chunks to load before giving up
const NAME = '[Noob vs Pro vs Hacker]';

function hideHud(p) {
  // the short videos show titles, so hide the HUD element by element rather than all of it
  if (typeof S.ep === 'string') safe(() => p.onScreenDisplay.setHudVisibility(HudVisibility.Hide, Object.values(HudElement).filter(x => typeof x === 'number')));
  else safe(() => p.onScreenDisplay.setHudVisibility(HudVisibility.Hide));
}
function lockPlayer(p, locked) {
  if (locked) hideHud(p); else safe(() => p.onScreenDisplay.setHudVisibility(HudVisibility.Reset));
  safe(() => p.inputPermissions.setPermissionCategory(InputPermissionCategory.Movement, !locked));
  safe(() => p.inputPermissions.setPermissionCategory(InputPermissionCategory.Camera, !locked));
}

/** The stage is built on the ground the player stands on: 'wait' until that chunk is loaded. */
function groundLevel() {
  const top = safe(() => S.player.dimension.getTopmostBlock({ x: R.o.x, z: R.o.z }));
  if (!top) return 'wait';
  R.GY = top.location.y; R.SW = R.GY - 3;
  return 'ok';
}

function black() { safe(() => S.player.camera.fade({ fadeTime: { fadeInTime: 0, holdTime: 1.6, fadeOutTime: 0.6 }, fadeColor: { red: 0, green: 0, blue: 0 } })); }

/** @param {any} p @param {number|string} ep */
function start(p, ep = 1) {
  S.ep = ep;
  for (const e of safe(() => p.dimension.getEntities({ tags: [TAG] })) || []) safe(() => e.remove());
  clearMovers(); stopJob();
  S.player = p; S.tick = 0; S.enemies = []; S.timers = []; S.steve = undefined;
  setupFrame(p);
  safe(() => world.setDynamicProperty('fi_ep1_frame', JSON.stringify({ o: R.o, f: R.f })));
  for (const r of ['sendcommandfeedback false', 'commandblockoutput false', 'dodaylightcycle false', 'domobspawning false',
    'doweathercycle false', 'dofiretick false', 'mobgriefing true', 'showcoordinates false', 'naturalregeneration true'])
    cmd(`gamerule ${r}`);
  cmd('weather clear'); cmd('time set 7000');
  safe(() => p.setGameMode(GameMode.Spectator));
  lockPlayer(p, true);
  black();
  loadAreas(true);

  let phase = 'plan', waited = 0, readyAt = 0;
  S.interval = system.runInterval(() => {
    const pl = S.player;
    if (!pl) return;
    if (!pl.isValid) { finish(); return; }
    S.tick++;
    if (phase !== 'play') {
      if (S.tick % 20 === 0) black();
      waited++;
      if (phase === 'plan' && S.tick % 10 === 0) {
        const r = typeof ep === 'string' ? groundLevel() : safe(() => scanOcean());
        if (r === 'ok') { if (ep === 'house') buildHouse(); else if (ep === 'cabin') buildCabin(); else if (ep === 'mtn') buildMtn(); else if (ep === 'hp') buildHp(); else if (ep === 'nph') buildStage(); else if (ep === 3) buildEp3(); else buildAll(/** @type {number} */ (ep)); phase = 'build'; }
        else if (waited > sec(PREP_LIMIT)) { finish(`§c${NAME} The world around you did not load. Try again.`); return; }
      } else if (phase === 'build') {
        runQueue(150);
        if (queued() === 0) { if (!readyAt) readyAt = S.tick + sec(1.2); if (S.tick >= readyAt) { phase = 'play'; begin(); } }
      }
      return;
    }
    runQueue(150);
    tickPlane();
    tickActor();
    tickMovers();
    tickJob();
    driveCamera();
    // keep the (invisible) operator at the lens, so sounds and chunk rendering follow the camera
    if (S.tick % 10 === 0) {
      const c = camPos();
      if (c) safe(() => pl.teleport(c));
      else if (S.steve && S.steve.isValid) safe(() => pl.teleport(add(S.steve.location, v(0, 4, 0))));
      if (S.tick % 20 === 0) hideHud(pl);
    }
  }, 1);
}

function begin() {
  fade(0, 0.3, 0.8);
  if (S.ep === 'house') playHouse(() => finish(`§a${NAME} Finished. Stop the screen recording.`)); else if (S.ep === 'cabin') playCabin(() => finish(`§a${NAME} Finished. Stop the screen recording.`)); else if (S.ep === 'mtn') playMtn(() => finish(`§a${NAME} Finished. Stop the screen recording.`)); else if (S.ep === 'hp') playHp(() => finish(`§a${NAME} Finished. Stop the screen recording.`)); else if (S.ep === 'nph') playNph(() => finish(`§a${NAME} Finished. Stop the screen recording.`)); else if (S.ep === 3) play3(); else if (S.ep === 2) play2(); else play();
  after(S.ep === 'house' ? LENGTH_HOUSE : S.ep === 'cabin' ? LENGTH_CABIN : S.ep === 'mtn' ? LENGTH_MTN : S.ep === 'hp' ? LENGTH_HP + 4 : S.ep === 'nph' ? LENGTH_NPH : S.ep === 3 ? LENGTH3 : S.ep === 2 ? LENGTH2 : LENGTH, () => finish(`§a${NAME} Finished. Stop the screen recording.`));
}

function finish(message) {
  const p = S.player;
  if (!p) return;
  for (const id of S.timers) safe(() => system.clearRun(id));
  if (S.interval >= 0) safe(() => system.clearRun(S.interval));
  S.timers = []; S.interval = -1;
  clearShot(); clearQueue(); clearMovers(); stopJob();
  safe(() => p.camera.clear());
  lockPlayer(p, false);
  safe(() => p.removeEffect('darkness'));
  cmd('fog @a remove fi_cloud'); cmd('fog @a remove fi_ep1');
  safe(() => p.setGameMode(GameMode.Creative));
  if (S.steve && S.steve.isValid) safe(() => p.teleport(add(S.steve.location, v(0, 1, 0))));
  S.player = undefined;
  if (message) safe(() => p.sendMessage(message));
}

function reset(p) {
  finish();
  S.player = p; // temporarily, so cmd() has a dimension
  for (const e of safe(() => p.dimension.getEntities({ tags: [TAG] })) || []) safe(() => e.remove());
  const raw = safe(() => world.getDynamicProperty('fi_ep1_frame'));
  if (typeof raw === 'string') { const fr = JSON.parse(raw); R.o = fr.o; R.f = fr.f; R.r = { x: -fr.f.z, z: fr.f.x }; loadAreas(false); }
  cmd('weather clear'); cmd('time set 1000');
  cmd('gamerule dodaylightcycle true'); cmd('gamerule domobspawning true'); cmd('gamerule doweathercycle true');
  S.player = undefined; S.steve = undefined; S.enemies = [];
  safe(() => p.sendMessage(`§e${NAME} Reset. The island stays in the world: for a new take, fly to another stretch of open ocean (or use a copy of the world).`));
}

system.afterEvents.scriptEventReceive.subscribe(ev => {
  const p = ev.sourceEntity;
  if (!(p instanceof Player)) return;
  if (ev.id === 'video:start') {
    if (S.player) { safe(() => p.sendMessage('§cThe video is already running. Use /scriptevent video:stop first.')); return; }
    start(p, 1);
  } else if (ev.id === 'video:ep2') {
    if (S.player) { safe(() => p.sendMessage('§cThe video is already running. Use /scriptevent video:stop first.')); return; }
    start(p, 2);
  } else if (ev.id === 'video:ep3') {
    if (S.player) { safe(() => p.sendMessage('§cThe video is already running. Use /scriptevent video:stop first.')); return; }
    start(p, 3);
  } else if (ev.id === 'video:nph') {
    if (S.player) { safe(() => p.sendMessage('§cThe video is already running. Use /scriptevent video:stop first.')); return; }
    start(p, 'nph');
  } else if (ev.id === 'video:house') {
    if (S.player) { safe(() => p.sendMessage('§cThe video is already running. Use /scriptevent video:stop first.')); return; }
    start(p, 'house');
  } else if (ev.id === 'video:cabin') {
    if (S.player) { safe(() => p.sendMessage('§cThe video is already running. Use /scriptevent video:stop first.')); return; }
    start(p, 'cabin');
  } else if (ev.id === 'video:mountain') {
    if (S.player) { safe(() => p.sendMessage('§cThe video is already running. Use /scriptevent video:stop first.')); return; }
    start(p, 'mtn');
  } else if (ev.id === 'video:mobs') {
    if (S.player) { safe(() => p.sendMessage('§cThe video is already running. Use /scriptevent video:stop first.')); return; }
    start(p, 'hp');
  } else if (ev.id === 'video:stop') {
    finish(`§e${NAME} Stopped.`);
  } else if (ev.id === 'video:reset') {
    reset(p);
  }
});

world.afterEvents.playerSpawn.subscribe(ev => {
  if (!ev.initialSpawn) return;
  system.runTimeout(() => safe(() => ev.player.sendMessage(`§a${NAME} loaded. Part 1 (Noob vs Pro): /scriptevent video:nph · Mob health towers: video:mobs · Mountain House: video:mountain · Hillside Cabin: video:cabin · Starter House: video:house · The Warden's Island: video:start · video:ep2 · video:ep3`)), 60);
});
