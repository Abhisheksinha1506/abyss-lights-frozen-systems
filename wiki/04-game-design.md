# Game Design

## control scheme (DemoControls, verbatim)

| Group | Function | Key |
|---|---|---|
| Targeting | next closest ship / previous / closest hostile | T / Shift-T / — |
| Movement | forward/reverse thrust | W / S (fluent) |
| Movement | pitch fwd/back, turn L/R | arrows / numpad |
| Movement | bank L/R (fluent, advanced) | numpad 7 / 9 |
| Movement | throttle 0/20/40/60/80/Max | Backspace, numpad detents |
| Movement | smooth throttle up/down | PgUp / PgDn |
| Movement | afterburner, march to target speed | Shift / — |
| Weapons | fire primary / secondary | Ctrl / Space |
| Weapons | cycle primary / secondary | X / — |

## The

- **Flight model** — throttle 0–100 detents + smooth keys,
  afterburner multiplier, pitch/yaw with bank-induced roll,
  speed-proportional turning penalty.
- **Combat** — pulse laser (primary), homing seeker missiles
  (secondary, limited ammo), enemy HIVE cannon/acid-spit/torpedo.
- **Targeting** — T cycles nearest hostiles; HUD target box with
  range; missiles home on the locked target.
- **Missions** — 3 invented campaigns of escalating waves
  (fighters, drones, destroyers) echoing `mission_01` onward.
- **HUD** — speed readout, throttle/afterburn bar, hull/armor/
  shield bars, weapon monitor, target monitor, objective line,
  glass-style damage vignette on hits.
