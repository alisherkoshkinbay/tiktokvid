# Gravity Story — Minecraft Bedrock behavior pack

"Minecraft But Gravity Changes Every 10 Seconds": a self-running cinematic (16 scenes, 6 locations,
about 4 min 10 s) that plays inside real Minecraft Bedrock. Everything on screen is the real game:
vanilla blocks, mobs, effects, explosions and the vanilla `/camera` system driven by the Script API.

## Compatibility
- Minecraft Bedrock 1.21.90 or newer (iOS, Android, Windows, consoles). Built against
  `@minecraft/server` 2.0.0 (stable, no experimental toggles needed; the current stable is 2.12.0
  and newer game versions keep supporting 2.0.0).
- Use a **Flat** world with **cheats on**.

## Install on iPhone
1. Save `GravityStory.mcaddon` to Files, tap it (or Share → Minecraft). Minecraft imports it.
2. Play → Create New → Create New World:
   - Game Mode: Creative · World Type: **Flat** · **Activate Cheats: ON**
   - Behavior Packs → Available → **Gravity Story (Video)** → Activate
3. Create the world and wait ~10 s for it to load. Keep your hand empty (select an empty hotbar slot).

## Record
1. Turn on Do Not Disturb, start iPhone screen recording.
2. Open chat and send:  `/scriptevent video:start`
3. Don't touch the screen. The first 6 s are black (world is being built), then the story runs
   for about 4 min 10 s and ends on black with the message "Video finished".
4. Stop the recording.

Other commands:
- `/scriptevent video:stop` — stop at any time and get control back.
- `/scriptevent video:reset` — stop, remove spawned mobs and clear the 6 built locations
  (then you can run `video:start` again; a fresh Flat world gives the cleanest result).

The locations are built east of where you stand (up to ~570 blocks along +X).
