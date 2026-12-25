---
name: minecraft-video
description: Make any Minecraft-style video from a plain request, in any language. Turns the idea into a story, renders it with this repo's voxel engine, adds music, sound effects, captions and optional voiceover, and delivers a finished MP4. Use when the user types /minecraft-video or asks for a Minecraft, voxel, block-building, creeper or mob video, short, TikTok or episode.
argument-hint: "[what the video should be about]"
---

# Minecraft video

Request: $ARGUMENTS

The user says what they want; you make that video, from idea to MP4. Reply in the user's language.

- If the request names a subject, start. Do not ask about details they left out: choose them and say what you chose.
- If the request is empty, ask one question: what should the video be about?
- Defaults: vertical 1080x1920, 20-40 s, captions in the user's language, music and sound effects, no voiceover.
- `minutes` of video cost much more render time than seconds. Measure (step 3) and tell the user the estimate before a render over about 30 minutes.

## Recording in the user's real game

If the user wants the video recorded in their own Minecraft, write a script that plays itself and let them record the screen.

- **Java Edition** (including launchers such as TLauncher): a datapack. For 26.1 or newer start from `java/chest_house.py` (stages, cameras and backdrop) on top of `java/film.py`: real Steve model, arm swings, pathfinding, shots cut every 3-5 s and framed for a vertical crop. For older versions use `java/steve_house.py`. Preview the shots with `src/videos/film_preview.js`. Each generates `output/java/*.zip` and a camera preview for this engine. `java/validate.py` checks every command against vanilla data reports for each game version. Ask for the exact game version if it is unknown, or cover several with fallback functions as the example does.
- **Bedrock Edition**: a `.mcaddon`. Earlier packs are on the branch `claude/youthful-allen-wpykaf` under `bedrock/`.
- A cloud session cannot play or record the game. Say so, and say that the pack has not been run in the game.

## What the engine can and cannot show

Original look-alike art, not the real game: Minecraft's own textures, skins and sounds are not used. It can show:

- Worlds: `plains` (empty meadow, flat within 22 blocks of the origin, for building), `cabin` (cabin at the origin, pond, forest, mountains), `vale` (village, bridge, windmill, crypt, spruce forest, cave).
- Characters: `rook`, `mara`, `villager` with `look:` pip / oswin / tilda / farmer / smith / lantern, `hollow` (zombie-like), `skeleton`, `creeper`, `enderman`, `wolf`, `sheep`, `chicken`, `bellwright` (stone golem), `listener` (6-block-tall monster).
- Building and digging block by block, explosions, fire, archery, teleports, day and night, first-person view with a HUD.

If the request needs something missing (a dragon, the Nether, a boat), either add a rig or world for it, or use the closest thing and tell the user about the swap. Never quietly drop it.

## Steps

1. **Story.** Hook in the first 2 seconds, one clear turn, a payoff at the end. Write a shot list with times. Shots of 1.5-4 s work best.
2. **Script.** Write `src/videos/<slug>.js`. Start from `src/videos/creeper_house.js`, a complete working example.
3. **Check, then look.**
   - `./make_video.sh <slug> check` must exit 0: no script errors, no camera inside a block.
   - `./make_video.sh <slug> stills 0.5,3,6.2` with at least one time per shot. Read the images. Fix hidden or cropped characters, dark faces and empty frames, then look again. This takes seconds; a full render takes many minutes.
   - The `elapsed` times with `SCALE=1` give seconds per frame. Full render is about `duration * 30 * that`, somewhat less with parallel workers.
4. **Render.** `./make_video.sh <slug>` in the background, giving `output/videos/<slug>.mp4`. `./make_video.sh <slug> draft` gives a faster half-size version when timing needs checking. If interrupted, run it again: finished frames are kept.
5. **Verify the MP4.** Extract a few frames with ffmpeg and look at them, captions included. Check the duration and that the audio is not silent (`ffmpeg -i f.mp4 -af volumedetect -f null -`).
6. **Deliver.** Send the MP4 with SendUserFile. Commit the script, not the MP4 (`output/videos/` is ignored). Finish with one line on what you chose and an offer to change it.

## Script format

Units are blocks and seconds. Positions are `[x, z]` for characters and `[x, y, z]` for cameras and blocks. In `plains`, grass is y = 20 and the first free block is y = 21; eye level is about y = 22.6.

```js
export default {
  world: 'plains',            // or 'cabin', 'vale'; optional seed, setup(world, B) to pre-place blocks
  duration: 20,
  frame: undefined,           // vertical; 'landscape' = 1920x1080; 'game' = 16:9 picture inside a vertical video
  sun: [[t, elevation, azimuth], ...],  // elevation 30 day, 5 sunset, -20 night; azimuth 0 = light from +x, 90 = from +z
  exposure: 1.55,             // plains by day about 1.5; the vale by day about 1.1; night 1.6
  build: [{ t: [t0, t1], blocks: [[x, y, z, B.PLANKS], ...] }],  // id 0 digs a block out
  explosions: [{ t, at: [x, y, z], r: 4 }],
  shake: [[t0, t1, 0.05]],
  cast: [{ id, type, look, hold, scale, at: [x, z], faceTo: [x, z], visible: false, ops: [...] }],
  shots: [{ t: [t0, t1], shadow: 24, cam: cam.rel(...) }],       // cover 0..duration without gaps
  music: [{ t: [t0, t1], mood, i: 0.8 }, { t, mood: 'hit' }],
  sfx: [{ t, type, gain, pan }],
  captions: { hook: [t0, t1, text], lines: [[t0, t1, text, 'SPEAKER']], end: [t0, t1, text] },
  vo: [{ t, file: 'src/videos/<slug>/vo1.mp3' }],                // music ducks under it
};
```

- **Ops**: the header of `src/engine/actors.js` lists movement and combat. Also `{ emote: [a, b], e }` (smile, grin, happy, smirk, determined, angry, fear, worry, sad, awe, surprise, shout), `{ talk: [a, b] }` (mouth moves, wordless voice), `{ act: [a, b], name }` (point, wave, cheer, laugh, nod, shake, shrug, hips, think, look, sit, kneel, crouch, lift, carry, swing, reach, cower, stagger, fallen; wolf: howl, growl, pounce, wag; golem: rise, eyes, ring, smash), `{ hold: t, item }` (torch, lantern, staff, pitchfork). People emote; creepers, skeletons and endermen do not.
- **Cameras**: `src/engine/cams.js`. In `cam.rel`, negative `back` is in front of the face, positive is behind.
- **Block ids**: `B` in `src/blocks.js`. Helpers in `src/videos/worlds.js`: `box`, `merge` (later lists win), `sortBuild`.
- **Moods**: pastoral, forest, dusk, night, eerie, tension, action, sad, hero, dawn; one-shots `hit` and `stinger`; `riser` before a climax. Sound types: `ty ==` lines in `audio/series_audio.py`.
- **Text**: put all text in `captions`; it supports Latin and Cyrillic, Kazakh letters included. The engine's own pixel font has only basic Latin.
- **First person**: `src/vale/ep_pov_day.js` shows `pov`. **Longer stories**: `src/vale/ep1.js`.

## Known traps

- Faces go black when the sun is behind the character. Put the sun on the camera's side.
- Vertical framing is narrow: an orbit needs about 20 blocks for a 9-block house at fov 58.
- In `plains`, trees start 22 blocks from the origin, so a camera beyond that can end up inside one.
- Characters walk through blocks. In built-up worlds, `node render.js --video <slug> --map x0,x1,z0,z1 --times 0 --out build/map` prints a walkability map.

## Voiceover

Only when asked. If ElevenLabs tools are connected, pick a voice from its voice list, generate one file per line, save them in `src/videos/<slug>/`, and measure each with ffprobe before setting times. Speech uses the user's credits, so never repeat a generation just to retry. If no speech tool or key is available, say so and deliver with captions.
