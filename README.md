# THE LAST NIGHT — voxel mob short (1080×1920, 84 s)

A fully procedural, Minecraft-style 3D animated short rendered with Three.js (WebGL2 in headless Chromium),
with an original synthesized soundtrack and sound design (no voice).

* `src/` — the scene: voxel world generation + chunk meshing with ambient occlusion (`world.js`), procedural pixel
  textures (`blocks.js`), rigged Creeper / Skeleton / Enderman (`mobs.js`), deterministic particles (`particles.js`),
  shots, camera moves, lighting, day/night cycle, explosion, post-processing (`main.js`), timeline (`timeline.json`).
* `render.js` — deterministic frame renderer (Playwright + SwiftShader), writes JPEG frames + audio event timings.
* `audio/make_audio.py` — music + SFX synthesizer (numpy/scipy), synced to the same timeline.
* `build.sh` — renders everything and encodes `output/the_last_night_1080x1920.mp4`.

Story: sunset over a cabin → night falls → a Skeleton walks out of the forest → an Enderman teleports in and steals
a grass block → the Skeleton shoots, the Enderman dodges and reappears behind it, screaming → a Creeper sneaks up to
the cabin, hisses and explodes (slow motion, debris, fire, smoke) → dawn: the Skeleton burns, the Enderman "repairs"
the crater with its block → "SURVIVE THE NIGHT".

## The series: "THE LAST NIGHT" in six chapters (~10 min)

The same world, mobs, textures, particles and post stack, driven by a reusable data-driven engine:

* `src/engine/actors.js` — actors play a timeline of ops (`walk`, `path`, `tp`, `aim`/`fire`, `pick`/`place`,
  `fuse`/`explode`, `burn`, `scream`, `wave`, `knock`, `die`, …).
* `src/engine/cams.js` — camera presets (`dolly`, `orbit`, `rel` over-the-shoulder/front, `track`, `arrow` follow cam).
* `src/engine/core.js` — boots a chapter; world changes (picked/placed blocks, craters, fires) carry over between
  chapters automatically; exports audio cues (music moods, positional SFX with distance/pan, ambience beds);
  `scanCams` debug check for cameras inside blocks.
* `src/series/series.js` + `ch1.js … ch6.js` — the story. A new chapter is a new script file: cast, shots, sun
  curve, titles, music moods.
* `audio/series_audio.py` (+ `synth.py`) — renders the cue file to music + SFX + ambience.
* `./build_series.sh` — renders every chapter to `output/series/chN_<title>_1080x1920.mp4`
  (`PREVIEW="3 48 58" ./build_series.sh` makes a 10 s preview; `WORKERS=3` by default).

| # | Title | Length | Story |
|---|-------|--------|-------|
| 1 | The Wanderer | 1:40 | Sunset. An Enderman steals a block near the cabin; a Skeleton arrives and fires a warning shot; something green waits by the door. |
| 2 | The Hunt | 1:40 | Night forest. The Skeleton stalks the Enderman, misses twice, gets screamed at, flees; a standoff in the meadow is broken by a hiss. |
| 3 | The Stalker | 1:40 | The Creeper hunts the Skeleton across the meadow and explodes by the pond. Three more Creepers appear in the east. |
| 4 | The Siege | 1:40 | Skeleton and Enderman fight side by side: one Creeper falls to arrows, one is lured into blowing up the old oak, the third reaches the cabin wall. |
| 5 | The Blast | 1:45 | The cabin is blown open. The Enderman rebuilds it block by block as the sky turns toward dawn. |
| 6 | Dawn | 1:40 | Sunrise sets the Skeleton on fire; the Enderman shades it with its own shadow into the forest, then places the last block. |
