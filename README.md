# tiktokvid

Minecraft-style videos, written as scripts and rendered in code: a voxel engine (Three.js in headless Chromium), synthesized music and sound effects, and burned-in captions.

## Make a video

In Claude Code, type `/minecraft-video` followed by what you want, in any language:

    /minecraft-video a skeleton and a creeper become friends at night

Or by hand:

    ./make_video.sh creeper_house check          # script errors, cameras inside blocks
    ./make_video.sh creeper_house stills 1,5,16  # still frames
    ./make_video.sh creeper_house draft          # half-size video
    ./make_video.sh creeper_house                # output/videos/creeper_house.mp4

## Layout

* `src/videos/` — one file per standalone video; `creeper_house.js` is the example, `worlds.js` holds the worlds and block helpers
* `src/engine/` — actors, cameras, rendering, first-person mode
* `src/vale/`, `src/series/` — The Vale and The Last Night, built with `build_vale.sh` and `build_series.sh`
* `java/` — self-running Minecraft Java datapacks to record in the real game (`python3 java/steve_house.py`)
* `audio/` — music and sound synthesis
* `subs/` — captions and voiceover mix
* `.claude/skills/minecraft-video/` — the command
