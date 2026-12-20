// "The Last Survivor — Episode 1": a self-running cinematic for Minecraft Bedrock in a normal generated world.
//   /scriptevent video:start   stand at the edge of a forest, look where the story should go, run it
//   /scriptevent video:stop    stop and give back control
//   /scriptevent video:reset   stop, remove the actors, clear weather/fog/ticking areas
import { system, world, Player, HudVisibility, HudElement, InputPermissionCategory, GameMode } from '@minecraft/server';
import { S, TAG, v, add, safe, cmd, after, sec } from './core.js';
import { R, setupFrame, planTrail, buildAll, loadRoute, runQueue, queued, clearQueue } from './world.js';
import { tickActor } from './actor.js';
import { driveCamera, clearShot, fade } from './camera.js';
import { play, LENGTH } from './story.js';

const PREP_LIMIT = 45;   // seconds to wait for chunks to load before giving up

// Hide every HUD element but keep on-screen titles (the episode's chapter cards).
const HUD = [HudElement.PaperDoll, HudElement.Armor, HudElement.ToolTips, HudElement.TouchControls, HudElement.Crosshair, HudElement.Hotbar,
  HudElement.Health, HudElement.ProgressBar, HudElement.Hunger, HudElement.AirBubbles, HudElement.HorseHealth, HudElement.StatusEffects, HudElement.ItemText];
function hideHud(p) { safe(() => p.onScreenDisplay.setHudVisibility(HudVisibility.Hide, HUD)); }
function lockPlayer(p, locked) {
  if (locked) hideHud(p); else safe(() => p.onScreenDisplay.setHudVisibility(HudVisibility.Reset));
  safe(() => p.inputPermissions.setPermissionCategory(InputPermissionCategory.Movement, !locked));
  safe(() => p.inputPermissions.setPermissionCategory(InputPermissionCategory.Camera, !locked));
}

function black() { safe(() => S.player.camera.fade({ fadeTime: { fadeInTime: 0, holdTime: 1.6, fadeOutTime: 0.6 }, fadeColor: { red: 0, green: 0, blue: 0 } })); }

function start(p) {
  S.player = p; S.tick = 0; S.enemies = []; S.timers = []; S.steve = undefined;
  setupFrame(p);
  safe(() => world.setDynamicProperty('ls_ep1_frame', JSON.stringify({ o: R.o, f: R.f })));
  for (const r of ['sendcommandfeedback false', 'commandblockoutput false', 'dodaylightcycle false', 'domobspawning false',
    'doweathercycle false', 'dofiretick false', 'mobgriefing true', 'showcoordinates false', 'naturalregeneration true'])
    cmd(`gamerule ${r}`);
  cmd('weather clear'); cmd('time set 18000');
  safe(() => p.setGameMode(GameMode.Spectator));
  lockPlayer(p, true);
  black();
  safe(() => p.sendMessage('§e[Last Survivor] Preparing the world… keep recording, the screen stays black until it starts.'));
  loadRoute(true);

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
        if (safe(() => planTrail())) { buildAll(); phase = 'build'; }
        else if (waited > sec(PREP_LIMIT)) { finish('§c[Last Survivor] The world around you did not load. Move a little and try again.'); return; }
      } else if (phase === 'build') {
        runQueue(150);
        if (queued() === 0) { if (!readyAt) readyAt = S.tick + sec(1.2); if (S.tick >= readyAt) { phase = 'play'; begin(); } }
      }
      return;
    }
    runQueue(150);
    tickActor();
    driveCamera();
    // keep the (invisible) operator next to the action so sounds and chunks follow the story
    if (S.tick % 20 === 0) {
      if (S.steve && S.steve.isValid) safe(() => pl.teleport(add(S.steve.location, v(0, 4, 0))));
      hideHud(pl);
    }
  }, 1);
}

function begin() {
  fade(0, 0.3, 0.8);
  play();
  after(LENGTH, () => finish('§a[Last Survivor] Finished. Stop the screen recording.'));
}

function finish(message) {
  const p = S.player;
  if (!p) return;
  for (const id of S.timers) safe(() => system.clearRun(id));
  if (S.interval >= 0) safe(() => system.clearRun(S.interval));
  S.timers = []; S.interval = -1;
  clearShot(); clearQueue();
  safe(() => p.camera.clear());
  lockPlayer(p, false);
  safe(() => p.setGameMode(GameMode.Creative));
  if (S.steve && S.steve.isValid) safe(() => p.teleport(add(S.steve.location, v(0, 1, 0))));
  S.player = undefined;
  if (message) safe(() => p.sendMessage(message));
}

function reset(p) {
  finish();
  S.player = p; // temporarily, so cmd() has a dimension
  for (const e of safe(() => p.dimension.getEntities({ tags: [TAG] })) || []) safe(() => e.remove());
  const raw = safe(() => world.getDynamicProperty('ls_ep1_frame'));
  if (typeof raw === 'string') { const fr = JSON.parse(raw); R.o = fr.o; R.f = fr.f; R.r = { x: -fr.f.z, z: fr.f.x }; loadRoute(false); }
  cmd('weather clear'); cmd('time set 1000'); cmd('fog @a remove ls_ep1');
  cmd('gamerule dodaylightcycle true'); cmd('gamerule domobspawning true'); cmd('gamerule doweathercycle true');
  S.player = undefined; S.steve = undefined; S.enemies = [];
  safe(() => p.sendMessage('§e[Last Survivor] Reset. The built set stays in the world: start the next take from a new spot or a copy of the world.'));
}

system.afterEvents.scriptEventReceive.subscribe(ev => {
  const p = ev.sourceEntity;
  if (!(p instanceof Player)) return;
  if (ev.id === 'video:start') {
    if (S.player) { safe(() => p.sendMessage('§cThe video is already running. Use /scriptevent video:stop first.')); return; }
    start(p);
  } else if (ev.id === 'video:stop') {
    finish('§e[Last Survivor] Stopped.');
  } else if (ev.id === 'video:reset') {
    reset(p);
  }
});

world.afterEvents.playerSpawn.subscribe(ev => {
  if (!ev.initialSpawn) return;
  system.runTimeout(() => safe(() => ev.player.sendMessage('§a[The Last Survivor EP1] loaded. Start: /scriptevent video:start')), 60);
});
