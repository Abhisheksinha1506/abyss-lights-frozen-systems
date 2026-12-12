# Content Catalog (from real files)

## Factions

- **BCN** — player-side naming (`names_rtb_*.lng`)
- **HIVE** — hostile-side naming (`names_asp_center/prefix/suffix.lng`)

## Ship classes (from inventory)

- `HIVE_Fighter_00.ship` / `.gmd` (+ `_player` variant)
- `HIVE_Drone_00.ship` / `.gmd`
- `HIVE_Destroyer_00.ship` / `.gmd`
- `fighter.VMS`, `radar.VMS` — viewmodel/scene files
- `asteroid_00..NN.VMS` — 87 .vms files incl. asteroid fields
- `cl350_death.prt` — particle effect (possibly a ship class death)

## Weapons / effects (from .eff/.ffe inventory)

`Thornback1`, `Thornback2`, `AcidSpit`, `CA`, `afterburn`,
`asteroid_expl`, `asteroid_sparks`, `collision`, `engine`,
`cl350_death` — 25 .eff + 21 .ffe files; 48 weapon types declared.

## HUD systems (from LOGfile precache list)

`hud_menu`, `mission_01`/`mission_01_s` briefing bitmaps,
`target_monitor` (shield/armor/structure L/R + speed bars),
`target_system` (crosshair, lock_on1-4, weapon indicators),
`weapon_monitor` (weapon_01-03), `info_system`/`info_alied`
(objectives), `warning_system` (W_armor…), `glass` decals 00-11
(cockpit damage effects), `track_br`, `logo_top/down`.

## Missions

`mission_01.dds`/`mission_01.bmp` briefing art exists → at least
mission 01. Count unknown.

## Audio

99 .wav files incl.
