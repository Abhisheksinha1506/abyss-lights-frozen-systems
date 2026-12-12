# Playtest Notes — Cold Beacon Squadron

## How to run

Open `game/index.html` in a browser.

## Controls ( DemoControls scheme)

- W/S — throttle up/down · Backspace/numpad — throttle detents
- PgUp/PgDn — smooth throttle · Shift — afterburner
- Arrows — pitch/yaw · Numpad 7/9 — bank
- Ctrl — primary weapon · Space — secondary (missiles)
- T — cycle target · X — cycle weapon · Enter — advance · Esc — menu

## Flow

Title → mission briefing → 3 waves per mission (fighters,
drones, destroyers) → debrief → next mission → victory.
Shield→armor→hull damage; missiles home on locked target.

## Automated coverage

`game/tests/smoke.js` — boot, thrust/turn, firing, kill scoring,
player death, mission completion, 7200-frame stability.
