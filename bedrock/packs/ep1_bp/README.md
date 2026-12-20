# Gravity Breaks — Episode 1 (Bedrock add-on)

A ~90 s self-running action cinematic in a **normal generated world** (not flat): storm forest chase,
gravity switching off, a ruined village that collapses, a gorge with a rope bridge blown up behind Steve,
a cave where gravity reverses, a summit battle in lightning, and a finale at dawn.

* Behavior pack `ep1_bp` + resource pack `ep1_rp` (Steve model/animations, storm fog). Both must be active.
* Start: stand on the ground at the edge of a forest, look in the direction the story should go
  (it needs ~250 blocks ahead), start screen recording, run `/scriptevent video:start`.
  The screen stays black for ~5–15 s while the set is built, then the movie plays (90.5 s).
* `/scriptevent video:stop` — stop and get control back. `/scriptevent video:reset` — remove actors, fog, weather.
  The built set stays: do the next take from a new spot (or keep a copy of the world).
* Test: `bedrock/test/ep1/run.sh [yaw]` simulates the whole episode on a validating mock world.
