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
