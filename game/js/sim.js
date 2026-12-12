/* Cold Beacon Squadron — pure simulation core.
   3D space dogfight sim. Exposed as GF_SIM for headless testing. */
(function () {
  const GF = (window.GF = window.GF || {});
  const DATA = GF.DATA;
  const V3 = {
    add: (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }),
    sub: (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }),
    scale: (a, s) => ({ x: a.x * s, y: a.y * s, z: a.z * s }),
    len: (a) => Math.hypot(a.x, a.y, a.z),
    norm: (a) => { const l = Math.hypot(a.x, a.y, a.z) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; },
    dot: (a, b) => a.x * b.x + a.y * b.y + a.z * b.z,
    dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z),
  };
  function forward(yaw, pitch) {
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    return { x: sy * cp, y: sp, z: -cy * cp };
  }
  function wrap(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }

  function makeShip(type, faction, pos, yaw) {
    const t = DATA.ships[type];
    return {
      type, faction, name: t.name, cls: t.cls,
      pos: pos || { x: 0, y: 0, z: 0 },
      yaw: yaw || 0, pitch: 0, roll: 0,
      throttle: 40, speed: 0,
      hull: t.hull, hullMax: t.hull,
      shield: t.shield, shieldMax: t.shield,
      armor: t.armor, armorMax: t.armor,
      weapons: t.weapons.slice(), wpnIdx: 0,
      cooldowns: {}, ammo: {},
      alive: true, ai: faction === "enemy" ? { state: "approach", t: 0, orbitDir: Math.random() < 0.5 ? 1 : -1 } : null,
      hitR: t.cls === "capital" ? 14 : t.cls === "rock" ? 18 : 6,
      score: type === "fighter" ? DATA.scoring.killFighter : type === "drone" ? DATA.scoring.killDrone : DATA.scoring.killDestroyer,
      spin: 0,
    };
  }

  function newGame(missionIdx) {
    const mission = DATA.missions[missionIdx || 0];
    const p = makeShip("interceptor", "player", { x: 0, y: 0, z: 0 }, 0);
    p.ammo = { seeker_missiles: DATA.weapons.seeker_missiles.ammo };
    return {
      screen: "brief", missionIdx: missionIdx || 0, waveIdx: 0,
      mission, score: 0, kills: 0, time: 0, shake: 0,
      player: p, enemies: [], projectiles: [], particles: [],
      stars: makeStars(), target: null, msg: "",
      stats: { shots: 0, hits: 0 },
    };
  }
  function makeStars() {
    const stars = [];
    let seed = 1337;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 400; i++) {
      stars.push({
        x: (rnd() - 0.5) * 2000, y: (rnd() - 0.5) * 1200, z: -(rnd() * 1800 + 100),
        s: rnd() < 0.85 ? 1 : 2, c: DATA.starColors[Math.floor(rnd() * 4)],
      });
    }
    return stars;
  }
  function startMission(s, idx) {
    s.missionIdx = idx; s.mission = DATA.missions[idx];
    s.waveIdx = 0; s.screen = "play"; s.msg = s.mission.name;
    spawnWave(s);
  }
  function spawnWave(s) {
    const w = s.mission.waves[s.waveIdx];
    const p = s.player;
    const fwd = forward(p.yaw, p.pitch);
    const right = { x: -fwd.z, y: 0, z: fwd.x };
    let n = 0;
    const spawn = (type, count, spread) => {
      for (let i = 0; i < count; i++) {
        const side = (i % 2 === 0 ? 1 : -1) * (spread + (i >> 1) * 30);
        const up = ((i * 37) % 80) - 40;
        const e = makeShip(type, "enemy",
          V3.add(V3.add(p.pos, V3.scale(fwd, 500 + n * 60)),
                 V3.add(V3.scale(right, side), { x: 0, y: up, z: 0 })),
          p.yaw + Math.PI);
        s.enemies.push(e); n++;
      }
    };
    if (w.fighters) spawn("fighter", w.fighters, 90);
    if (w.drones) spawn("drone", w.drones, 140);
    if (w.destroyer) spawn("destroyer", w.destroyer, 220);
    for (let i = 0; i < 6; i++) {
      const a = makeShip("asteroid", "rock",
        V3.add(p.pos, { x: (Math.random() - 0.5) * 700, y: (Math.random() - 0.5) * 500, z: -400 - Math.random() * 600 }),
        Math.random() * 6.28);
      a.spin = (Math.random() - 0.5) * 0.4;
      s.enemies.push(a);
    }
    s.msg = `Wave ${s.waveIdx + 1}/${s.mission.waves.length} — hostiles inbound`;
  }
  function aliveEnemies(s) { return s.enemies.filter(e => e.alive && e.cls !== "rock"); }

  function cycleTarget(s) {
    const list = aliveEnemies(s);
    if (!list.length) { s.target = null; return; }
    const i = s.target ? list.indexOf(s.target) : -1;
    s.target = list[(i + 1) % list.length];
  }

  function fire(s, shooter, wpnId) {
    const w = DATA.weapons[wpnId];
    if (!w) return;
    const cd = shooter.cooldowns[wpnId] || 0;
    if (cd > 0) return;
    if (shooter.ammo && shooter.ammo[wpnId] !== undefined && shooter.ammo[wpnId] <= 0) {
      if (shooter === s.player) s.msg = w.name + " expended";
      return;
    }
    shooter.cooldowns[wpnId] = w.rof;
    if (shooter.ammo && shooter.ammo[wpnId] !== undefined) shooter.ammo[wpnId]--;
    const fwd = forward(shooter.yaw, shooter.pitch);
    let dir = fwd;
    const tgt = shooter === s.player ? s.target : s.player;
    if (tgt && tgt.alive) {
      const to = V3.norm(V3.sub(tgt.pos, shooter.pos));
      if (V3.dot(fwd, to) > 0.5) dir = to;
    }
    dir = V3.norm({
      x: dir.x + (Math.random() - 0.5) * w.spread * 2,
      y: dir.y + (Math.random() - 0.5) * w.spread * 2,
      z: dir.z + (Math.random() - 0.5) * w.spread * 2,
    });
    const muzzle = V3.add(shooter.pos, V3.scale(fwd, shooter.hitR + 2));
    s.projectiles.push({
      pos: muzzle, vel: V3.scale(dir, w.speed),
      life: w.range / w.speed, dmg: w.dmg, owner: shooter.faction,
      kind: w.kind, color: w.color, wpn: wpnId, splash: w.splash || 0,
      homing: w.homing || 0, target: tgt && tgt.alive ? tgt : null,
    });
    if (shooter === s.player) s.stats.shots++;
  }

  function damage(s, ship, dmg) {
    if (!ship.alive) return;
    let left = dmg;
    if (ship.shield > 0) { const a = Math.min(ship.shield, left); ship.shield -= a; left -= a; }
    if (left > 0 && ship.armor > 0) { const a = Math.min(ship.armor, left); ship.armor -= a; left -= a; }
    if (left > 0) ship.hull -= left;
    if (ship === s.player) s.shake = Math.min(1, s.shake + 0.25);
    if (ship.hull <= 0) {
      ship.alive = false; ship.hull = 0;
      explode(s, ship.pos, ship.cls === "capital" ? 4 : 1);
      if (ship === s.player) {
        s.screen = "dead"; s.msg = "Ship destroyed — BCN pilot down";
      } else if (ship.faction === "enemy") {
        s.score += ship.score; s.kills++;
        s.msg = `${ship.name} destroyed +${ship.score}`;
      }
    }
  }
  function explode(s, pos, n) {
    for (let i = 0; i < 22 * n; i++) {
      const a = Math.random() * Math.PI * 2, b = (Math.random() - 0.5) * Math.PI;
      s.particles.push({
        pos: { ...pos },
        vel: { x: Math.cos(a) * Math.cos(b) * 60, y: Math.sin(b) * 60, z: Math.sin(a) * Math.cos(b) * 60 },
        life: 0.8 + Math.random() * 0.8, t: 0,
        color: Math.random() < 0.5 ? "#ffb060" : "#ff6040", size: 2 + Math.random() * 3,
      });
    }
  }

  function enemyAI(s, e, dt) {
    const p = s.player;
    const toP = V3.sub(p.pos, e.pos);
    const dist = V3.len(toP);
    const desired = V3.norm(toP);
    const targetYaw = Math.atan2(desired.x, -desired.z);
    const targetPitch = Math.asin(Math.max(-1, Math.min(1, desired.y)));
    const turn = DATA.ships[e.type].turn;
    e.yaw += wrap(targetYaw - e.yaw) * Math.min(1, turn * dt * 3);
    e.pitch += (targetPitch - e.pitch) * Math.min(1, turn * dt * 2);
    const wantRange = e.cls === "capital" ? 260 : e.cls === "drone" ? 60 : 140;
    e.throttle = dist > wantRange * 1.6 ? 90 : dist < wantRange * 0.5 ? 35 : 60;
    const fwd = forward(e.yaw, e.pitch);
    if (V3.dot(fwd, desired) > 0.9 && dist < 460) {
      fire(s, e, e.weapons[0]);
      if (e.cls === "capital" && e.weapons.length > 1 && Math.random() < dt * 0.4) {
        fire(s, e, e.weapons[1 + Math.floor(Math.random() * (e.weapons.length - 1))]);
      }
    }
    e.speed = e.throttle / 100 * DATA.ships[e.type].maxSpeed;
    e.pos = V3.add(e.pos, V3.scale(fwd, e.speed * dt));
    for (const o of s.enemies) {
      if (o === e || !o.alive) continue;
      const d = V3.sub(e.pos, o.pos), l = V3.len(d);
      if (l < 30 && l > 0.01) e.pos = V3.add(e.pos, V3.scale(V3.norm(d), -8 * dt));
    }
  }

  function step(s, input, dt) {
    s.time += dt;
    for (const pt of s.particles) { pt.t += dt; pt.pos = V3.add(pt.pos, V3.scale(pt.vel, dt)); }
    s.particles = s.particles.filter(p => p.t < p.life);
    s.shake = Math.max(0, s.shake - dt * 2);
    if (s.screen !== "play") return;
    const p = s.player;
    input = input || {};

    if (input.thrust) p.throttle = Math.max(0, Math.min(100, p.throttle + input.thrust * 40 * dt));
    if (input.throttleSet !== undefined) p.throttle = input.throttleSet;
    const turn = DATA.ships.interceptor.turn * (p.afterburn ? 0.7 : 1);
    p.yaw += (input.yaw || 0) * turn * dt;
    p.pitch = Math.max(-1.2, Math.min(1.2, p.pitch + (input.pitch || 0) * turn * dt));
    p.roll += ((input.bank || 0) * 0.8 - p.roll) * Math.min(1, 6 * dt);
    if (input.cycleWpn) {
      p.wpnIdx = (p.wpnIdx + 1) % p.weapons.length;
      s.msg = "Weapon: " + DATA.weapons[p.weapons[p.wpnIdx]].name;
    }
    if (input.targetNext) cycleTarget(s);
    p.afterburn = !!input.afterburn && p.throttle > 10;

    for (const k in p.cooldowns) p.cooldowns[k] = Math.max(0, p.cooldowns[k] - dt);
    if (input.fire1) fire(s, p, p.weapons[p.wpnIdx % p.weapons.length], dt);
    if (input.fire2) fire(s, p, p.weapons[(p.wpnIdx + 1) % p.weapons.length], dt);

    const spec = DATA.ships.interceptor;
    const targetSpeed = p.throttle / 100 * spec.maxSpeed * (p.afterburn ? spec.afterburnMult : 1);
    p.speed += (targetSpeed - p.speed) * Math.min(1, (spec.accel / spec.maxSpeed) * 2 * dt);
    const f = forward(p.yaw, p.pitch);
    p.pos = V3.add(p.pos, V3.scale(f, p.speed * dt));
    const R = 1600;
    if (V3.len(p.pos) > R) {
      const n = V3.norm(p.pos);
      p.pos = V3.scale(n, R);
      s.msg = "Returning to combat zone";
    }

    for (const e of s.enemies) {
      if (!e.alive) continue;
      if (e.cls === "rock") { e.yaw += (e.spin || 0) * dt; continue; }
      enemyAI(s, e, dt);
      for (const k in e.cooldowns) e.cooldowns[k] = Math.max(0, e.cooldowns[k] - dt);
    }

    for (const pr of s.projectiles) {
      pr.life -= dt;
      if (pr.homing && pr.target && pr.target.alive) {
        const want = V3.norm(V3.sub(pr.target.pos, pr.pos));
        const cur = V3.norm(pr.vel);
        const mix = V3.norm({
          x: cur.x + (want.x - cur.x) * Math.min(1, pr.homing * dt),
          y: cur.y + (want.y - cur.y) * Math.min(1, pr.homing * dt),
          z: cur.z + (want.z - cur.z) * Math.min(1, pr.homing * dt),
        });
        pr.vel = V3.scale(mix, V3.len(pr.vel));
      }
      pr.pos = V3.add(pr.pos, V3.scale(pr.vel, dt));
      const targets = pr.owner === "player"
        ? s.enemies.filter(e => e.alive && e.cls !== "rock")
        : [s.player].filter(x => x.alive);
      for (const t of targets) {
        if (V3.dist(pr.pos, t.pos) < t.hitR + 1.5) {
          pr.life = 0;
          if (pr.owner === "player") { s.stats.hits++; s.score += DATA.scoring.hitBonus; }
          damage(s, t, pr.dmg);
          if (pr.splash) {
            for (const o of targets) {
              if (o !== t && V3.dist(pr.pos, o.pos) < pr.splash) damage(s, o, pr.dmg * 0.5);
            }
            explode(s, pr.pos, 1);
          }
          break;
        }
      }
    }
    s.projectiles = s.projectiles.filter(pr => pr.life > 0);
    s.enemies = s.enemies.filter(e => e.alive || e.cls === "rock");

    const hostiles = aliveEnemies(s);
    if (hostiles.length === 0 && s.screen === "play") {
      s.score += DATA.scoring.waveClear;
      if (s.waveIdx < s.mission.waves.length - 1) {
        s.waveIdx++;
        spawnWave(s);
      } else {
        s.score += DATA.scoring.missionComplete;
        if (s.missionIdx < DATA.missions.length - 1) {
          s.screen = "debrief";
          s.msg = `${s.mission.name} complete!`;
        } else {
          s.screen = "victory";
          s.msg = "All missions complete — the Rift is sealed";
        }
      }
    }
  }

  GF.SIM = {
    V3, forward,
    newGame, step, startMission, spawnWave,
    cycleTarget, makeShip,
    aliveEnemies,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = GF.SIM;
})();
