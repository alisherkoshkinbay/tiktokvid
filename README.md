# tiktokvid

«КЕК» — кодпен жасалған тік (1080×1920) cel-shading анимация. Three.js + Canvas 2D, дыбысы Python-мен синтезделген.

    npm i && pip install numpy scipy && ./build.sh   # → out/kek.mp4

- `src/shots.js` — сюжет: кадрлар, қозғалыс, камера, дыбыс оқиғалары
- `src/sets.js` — сахналар; `src/engine.js` — кейіпкерлер мен қаңқа; `src/main.js` — фон, эффектілер
- `audio.py` — музыка мен дыбыстар
- `node render.mjs preview 15` — жылдам алдын ала қарау кадрлары (`out/preview`)

## SIGNAL 13 (serial)

English-narrated sci-fi mystery. `./build_signal.sh 1` → `out/signal/signal13_part1.mp4`, `./build_signal.sh 2` → `out/signal2/signal13_part2.mp4`.
Part 2 lives in `src/signal2/` and reuses the cast, sets and renderer of Part 1.
Episode files: `src/signal/` (voice.js = narration timing, shots.js = story), `voice/ep1/` (ElevenLabs narration), `audio_signal.py` (score and effects).

## FIVE RULES (standalone horror)

`./build_rules.sh` → `out/rules/five_rules.mp4`. Story, sets and screens: `src/rules/`; narration: `voice/rules/`; sound: `audio_rules.py`.
The last shot matches the first, so the video loops. Fonts: Reenie Beanie (OFL), Special Elite (Apache 2.0).

## THE BOTTOM (ocean descent)

`./build_ocean.sh` → `out/ocean/the_bottom.mp4`. One continuous 2D dive from the surface to 10,900 m.
`src/ocean/main.js` = depth stations, drawing, captions and HUD; `voice.js` / `words.json` = narration timing; `voice/ocean/` = narration; `audio_ocean.py` = score and effects.

## THE SUN IS GONE

`./build_sun.sh` → `out/sun/sun_is_gone.mp4`. One street, from the last eight minutes of light to frozen air; the last shot leads back into the first, so it loops.
`src/sun/main.js` = scenes, clock, captions; `voice.js` / `words.json` = narration timing; `voice/sun/` = narration; `audio_sun.py` = score and effects.

## THE FROST KING (3D sword-fight short)

`./build_frost.sh` → `out/frost/frost_king.mp4`. KEK engine and look, new cast and story, English narration; the last shot leads back into the first.
`src/frost/`: `cast.js` = characters and the crown, `sets.js` = locations, `shots.js` = story, choreography and narration placement, `main.js` = renderer and captions; `voice/frost/` = narration; `audio_frost.py` = score and effects (reuses the synth voices of `audio.py`).

## THE LAST BUS (ghost story)

`./build_bus.sh` → `out/bus/last_bus.mp4`. KEK look (cel shading, black round heads, cream outlines, huge moon), no fighting; English narration.
`src/bus/`: `cast.js` = characters, `sets.js` = street, bus outside and inside, reflection, `shots.js` = story and narration placement, `main.js` = renderer; `voice/bus/` = narration; `audio_bus.py` = score and effects.

### Realistic version

`./build_bus2.sh` → `out/bus2/last_bus.mp4` (about half an hour on 4 cores; `Q='&rs=.6'` renders faster and softer).
Same story, new picture: physically based materials, displaced snow and facades, golden-hour sun with dynamic shadows, volumetric headlights, blizzard, springs/pendulums/bounces.
`src/bus2/`: `pbr.js` = procedural textures, settling snow, geometry builder; `bus.js` = bus and ambulance; `street.js` = town; `cast.js` = characters; `main.js` = light, weather, physics, post-processing. `voice/bus2/` holds the re-recorded winter lines; `audio_bus2.py` = sound.

## THE HOUSE THAT ISN'T ATTACHED

`./build_float.sh` → `out/float/floating_house.mp4` (1:13). An amphibious-house explainer: two neighbours, one flood, the ground sliced open.
`src/float/`: `world.js` = land, houses, hull, props; `cast.js` = Red, Blue, neighbours; `shots.js` = story, starting at narration seconds; `main.js` = water, rain, light, labels, captions. `audio_float.py` = sound.
Fact behind it: the amphibious homes in Maasbommel, Netherlands floated in the 2011 flood.

## WHAT IF YOU FELL THROUGH THE EARTH?

`./build_hole.sh` → `out/hole/through_the_earth.mp4` (1:02). A glowing stickman drops through a tunnel across the whole planet.
`src/hole/`: `make_data.py` = word timing and the fall itself (time and speed integrated through the PREM density model: 38 min, 9.9 km/s at the centre); `main.js` = shots, tunnel, counters, captions. `audio_hole.py` = sound.

## THE LAST HUMAN ON EARTH (long, 2:51)

`./build_alone.sh` → `out/alone/last_human.mp4`. One person, one radio, from the first morning to two million years later.
`src/alone/`: `make_words.py` = narration timing (forced alignment); `kit.js` = drawing helpers and the stickman; `main.js` = 32 shots, one street aged by parameters. `audio_alone.py` = sound. `voice/alone/` = narration and the radio reply.

## WHAT IF YOU COULD NEVER DIE? (YouTube, 16:9, 4:28)

`./build_forever.sh` → `out/forever/never_die.mp4` (1920x1080). One immortal stickman, from year 1 to 10^100 years, then back to breakfast.
`src/forever/`: `make_words.py` = narration timing; `kit.js` = the drawing kit for a landscape canvas; `main.js` = 28 shots, year labels, the time scale at the bottom (each step is ten times longer). `audio_forever.py` = sound. `voice/forever/n.mp3` = narration.

## WHAT IF GRAVITY KEPT GROWING? (TikTok, 0:46, no narration)

`./build_gravity.sh` → `out/gravity/gravity.mp4`. The same street and stickman under ten gravities, from weightless to a black hole; the end meets the start, so it loops.
`src/gravity/main.js` = stages (table `ST`), props that sag and flatten, jumps computed from the real surface gravity. Uses `src/alone/kit.js`. `audio_gravity.py` = sound.
