# AI & Behavior

## What the say

The generated AI doc is explicit: **no code, design notes, or
recordings of computer-controlled behavior survive**. Enemy AI is
Unknown.

## What the files imply

- `.gmd`/`.ship` files + `races`/`ranks` tables → NPC ships are
  data-driven entities with rank-based loadouts (12 ranks).
- `info_alied` HUD objective textures → allied NPCs existed.
- `net driver initialized` in the log → the engine had networking;
  whether the demo used it is unknown.

## What the does

Hostiles steer toward the player with class-based preferred range (drone 60m kamikaze-ish, fighter 140m, destroyer 260m), fire when pointed within ~25°, and use separation steering. Asteroid fields drift as non-hostile scenery (`asteroid_*.VMS` echo).
