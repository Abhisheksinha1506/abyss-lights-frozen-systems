# Build Plan — Cold Beacon Squadron

## Architecture

Vanilla JS static site, zero dependencies, pseudo-3D canvas.

- `js/data.js` — factions, ship classes, weapons, damage/rank
  tables, missions, scoring
- `js/sim.js` — pure 3D-vector sim (`GF_SIM.step`): flight model,
  enemy AI, projectiles/homing, shield-armor-hull damage, waves
- `js/render.js` — camera projection, ship sprites, particles,
  full HUD (bars, weapon/target monitors, overlays)
- `tests/smoke.js` — headless Node test

## Fidelity notes

- All stats, missions, AI invented (contents Unknown per docs).

## Verification

`node game/tests/smoke.js` — boot, flight, combat, death,
mission completion, stability.
