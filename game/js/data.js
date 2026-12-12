/* Cold Beacon Squadron — data tables.
   Recovered facts: factions HIVE/BCN (.lng naming), ship .ship/.gmd
   files, 48 weapon types, customization classes (hulls 17, engines
   20, shields 7, armor 8, wings 10, cockpits 4, internals 7,
   DemoControls.doc. Invented: stat values, mission flow, enemy AI. */
(function () {
  const GF = (window.GF = window.GF || {});
  GF.DATA = {
    title: "Cold Beacon Squadron",
    factions: {
      player: { id: "rtb", name: "Beacon Coalition", color: "#4db2ff" },
      enemy: { id: "asp", name: "HIVE Swarm", color: "#ff5a4d" },
    },
    // Ship classes — names echo recovered .ship/.gmd filenames
    // (HIVE_Fighter_00, HIVE_Drone_00, HIVE_Destroyer_00, fighter.VMS,
    //  radar.VMS, asteroid_*.VMS, cl350_death.prt).
    ships: {
      interceptor: {
        name: "Beacon Interceptor", cls: "fighter",
        hull: 100, shield: 60, armor: 40,
        accel: 60, maxSpeed: 120, turn: 1.6, afterburnMult: 1.8,
        weapons: ["pulse_laser", "seeker_missiles"], desc: "Player craft",
      },
      fighter: {
        name: "HIVE Fighter", cls: "fighter",
        hull: 55, shield: 30, armor: 15,
        accel: 55, maxSpeed: 110, turn: 1.3, afterburnMult: 1.5,
        weapons: ["asp_cannon"], desc: "Fast swarm fighter",
      },
      drone: {
        name: "HIVE Drone", cls: "drone",
        hull: 22, shield: 8, armor: 4,
        accel: 80, maxSpeed: 130, turn: 2.2, afterburnMult: 1.4,
        weapons: ["asp_cannon"], desc: "Light, agile drone",
      },
      destroyer: {
        name: "HIVE Destroyer", cls: "capital",
        hull: 420, shield: 160, armor: 120,
        accel: 22, maxSpeed: 60, turn: 0.55, afterburnMult: 1.2,
        weapons: ["asp_cannon", "acid_spit", "torpedo"],
        desc: "Heavily armed capital ship",
      },
      asteroid: {
        name: "Asteroid", cls: "rock",
        hull: 999, shield: 0, armor: 0,
        accel: 0, maxSpeed: 0, turn: 0, afterburnMult: 1,
        weapons: [], desc: "Drifting rock",
      },
    },
    // Weapons — 48 types existed; names echo recovered .eff files
    // (Thornback1/2, AcidSpit, afterburn, collision, engine).
    weapons: {
      pulse_laser: {
        name: "Pulse Laser", kind: "energy", dmg: 8, rof: 0.14,
        speed: 320, range: 420, spread: 0.012, ammo: Infinity,
        color: "#7fd4ff", sfx: "laser",
      },
      seeker_missiles: {
        name: "Seeker Missiles", kind: "missile", dmg: 34, rof: 1.1,
        speed: 200, range: 520, spread: 0.05, ammo: 12,
        color: "#ffd27f", sfx: "missile", homing: 2.4,
      },
      asp_cannon: {
        name: "HIVE Cannon", kind: "energy", dmg: 6, rof: 0.22,
        speed: 280, range: 380, spread: 0.03, ammo: Infinity,
        color: "#ff8a5a", sfx: "laser",
      },
      acid_spit: {
        name: "Acid Spit", kind: "energy", dmg: 16, rof: 0.9,
        speed: 180, range: 460, spread: 0.02, ammo: Infinity,
        color: "#9dff5a", sfx: "acid", splash: 26,
      },
      torpedo: {
        name: "Heavy Torpedo", kind: "missile", dmg: 60, rof: 2.6,
        speed: 150, range: 600, spread: 0.01, ammo: 6,
        color: "#ff5a8a", sfx: "torpedo", splash: 40,
      },
    },
    // Damage model — 13 damage types existed in game data.
    damageTypes: [
      "kinetic", "energy", "explosive", "acid", "plasma",
      "fire", "cold", "electric", "sonic", "radiation",
      "gravity", "void", "psi",
    ],
    // Ranks — 12 rank types existed.
    ranks: ["Rookie", "Cadet", "Ensign", "Lieutenant", "Commander",
            "Captain", "Commodore", "Rear Admiral", "Vice Admiral",
            "Admiral", "Fleet Admiral", "Legend"],
    // Missions — invented wave structure (mission_01.dds existed).
    missions: [
      { name: "Mission 01 — Perimeter Sweep", waves: [
        { fighters: 3, drones: 2 },
        { fighters: 4, drones: 3 },
        { fighters: 3, drones: 3, destroyer: 1 },
      ]},
      { name: "Mission 02 — Swarm Breaker", waves: [
        { fighters: 5, drones: 4 },
        { fighters: 4, drones: 5, destroyer: 1 },
        { fighters: 6, drones: 6, destroyer: 2 },
      ]},
      { name: "Mission 03 — Abyss Gate", waves: [
        { fighters: 6, drones: 6, destroyer: 1 },
        { fighters: 5, drones: 6, destroyer: 2 },
        { fighters: 8, drones: 8, destroyer: 2 },
      ]},
    ],
    scoring: { killFighter: 100, killDrone: 50, killDestroyer: 500,
               waveClear: 250, missionComplete: 1000, hitBonus: 5 },
    starColors: ["#ffffff", "#cfe4ff", "#ffd9a8", "#ffb0c8"],
  };
  if (typeof module !== "undefined" && module.exports) module.exports = GF.DATA;
})();
