/* Cold Beacon Squadron — canvas renderer.
   Pseudo-3D: world -> camera space (yaw/pitch/roll) -> perspective. */
(function () {
  const GF = (window.GF = window.GF || {});
  const DATA = GF.DATA;
  const SIM = GF.SIM;
  const V3 = SIM.V3;
  const FWD = SIM.forward;

  const W = 960, H = 540, FOCAL = 520;

  function project(cam, pos) {
    // camera basis: forward f, right r, up u (world-up-ish with roll)
    const f = FWD(cam.yaw, cam.pitch);
    const r = V3.norm({ x: -f.z, y: 0, z: f.x });
    const u = { x: r.y * f.z - r.z * f.y, y: r.z * f.x - r.x * f.z, z: r.x * f.y - r.y * f.x };
    const d = V3.sub(pos, cam.pos);
    const z = V3.dot(d, f);           // depth (forward)
    if (z < 1) return null;
    const x = V3.dot(d, r);
    const y = V3.dot(d, u);
    return { x: W / 2 + (x / z) * FOCAL, y: H / 2 - (y / z) * FOCAL, z, sx: x, sy: y };
  }

  function drawShip(ctx, p, ship, isPlayer) {
    const cls = ship.cls;
    const size = cls === "capital" ? 26 : cls === "rock" ? 20 : 12;
    const scale = FOCAL / Math.max(30, p.z);
    const s = Math.max(3, size * scale * 0.09);
    ctx.save();
    ctx.translate(p.x, p.y);
    if (isPlayer) ctx.rotate(ship.roll * 0.4);
    else ctx.rotate(Math.atan2(p.sx, -p.sy) * 0.15);
    const col = ship.faction === "player" ? "#4db2ff" : ship.cls === "rock" ? "#8a7a5a" : "#ff5a4d";
    ctx.strokeStyle = col;
    ctx.fillStyle = col + "33";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (cls === "rock") {
      // jagged asteroid
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + ship.yaw;
        const rr = s * (0.7 + 0.3 * Math.sin(i * 3.7 + ship.yaw * 5));
        const px = Math.cos(a) * rr, py = Math.sin(a) * rr * 0.8;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath();
    } else if (cls === "capital") {
      // destroyer: wide hull + tower
      ctx.moveTo(0, -s * 1.6); ctx.lineTo(s * 0.5, s * 0.4); ctx.lineTo(s * 0.9, s * 1.1);
      ctx.lineTo(s * 0.4, s * 0.9); ctx.lineTo(-s * 0.4, s * 0.9); ctx.lineTo(-s * 0.9, s * 1.1);
      ctx.lineTo(-s * 0.5, s * 0.4); ctx.closePath();
    } else {
      // fighter/drone dart
      ctx.moveTo(0, -s * 1.7); ctx.lineTo(s * 0.55, s * 0.7); ctx.lineTo(0, s * 0.35);
      ctx.lineTo(-s * 0.55, s * 0.7); ctx.closePath();
    }
    ctx.fill(); ctx.stroke();
    if (cls === "capital") {
      ctx.beginPath(); ctx.moveTo(0, -s * 0.4); ctx.lineTo(s * 0.18, s * 0.9); ctx.lineTo(-s * 0.18, s * 0.9); ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    // engine glow when thrusting
    if (ship.speed > 15 && cls !== "rock") {
      ctx.fillStyle = ship.afterburn ? "#66e0ff" : "#ff9040";
      const ex = p.x, ey = p.y + s * 1.2;
      ctx.beginPath(); ctx.arc(ex, ey, 2 + Math.random() * 2, 0, 7); ctx.fill();
    }
  }

  function bar(ctx, x, y, w, h, frac, color, label) {
    ctx.fillStyle = "#000a"; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color; ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
    ctx.strokeStyle = "#ffffff55"; ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = "#fff"; ctx.font = "10px monospace"; ctx.fillText(label, x + 3, y + h - 2);
  }

  function render(s, ctx) {
    ctx.fillStyle = "#02040a";
    ctx.fillRect(0, 0, W, H);
    const cam = s.player;
    const shake = s.shake * 6;
    const ox = (Math.random() - 0.5) * shake, oy = (Math.random() - 0.5) * shake;

    if (s.screen !== "play" && s.screen !== "dead" && s.screen !== "victory" && s.screen !== "debrief") {
      drawMenu(s, ctx);
      return;
    }

    // stars — world space parallax
    for (const st of s.stars) {
      const p = project(cam, st);
      if (!p) continue;
      const tw = 0.6 + 0.4 * Math.sin(s.time * 2 + st.x);
      ctx.globalAlpha = Math.min(1, 200 / p.z) * tw;
      ctx.fillStyle = st.c;
      ctx.fillRect(p.x + ox, p.y + oy, st.s, st.s);
    }
    ctx.globalAlpha = 1;

    // projectiles
    for (const pr of s.projectiles) {
      const p = project(cam, pr.pos);
      if (!p) continue;
      const tail = project(cam, V3.sub(pr.pos, V3.scale(V3.norm(pr.vel), 8)));
      ctx.strokeStyle = pr.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x + ox, p.y + oy);
      if (tail) ctx.lineTo(tail.x + ox, tail.y + oy); else ctx.lineTo(p.x + ox, p.y + oy - 8);
      ctx.stroke();
    }

    // enemies sorted far->near
    const drawList = s.enemies.filter(e => e.alive)
      .map(e => ({ e, p: project(cam, e.pos) }))
      .filter(x => x.p)
      .sort((a, b) => b.p.z - a.p.z);
    for (const { e, p } of drawList) drawShip(ctx, p, e, false);

    // particles
    for (const pt of s.particles) {
      const p = project(cam, pt.pos);
      if (!p) continue;
      ctx.globalAlpha = 1 - pt.t / pt.life;
      ctx.fillStyle = pt.color;
      ctx.fillRect(p.x + ox - pt.size / 2, p.y + oy - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    // player ship (drawn last, subtle — we ARE the camera; show nose)
    drawPlayerFrame(ctx, s);

    drawHUD(s, ctx);
    drawOverlay(s, ctx);
  }

  function drawPlayerFrame(ctx, s) {
    // cockpit nose indicator
    ctx.strokeStyle = "#4db2ff88";
    ctx.lineWidth = 2;
    const cx = W / 2, cy = H / 2;
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy + 26); ctx.lineTo(cx, cy + 12); ctx.lineTo(cx + 14, cy + 26);
    ctx.stroke();
    // roll indicator
    ctx.save();
    ctx.translate(cx, cy + 34); ctx.rotate(-s.player.roll * 0.5);
    ctx.strokeStyle = "#4db2ff";
    ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.stroke();
    ctx.restore();
  }

  function drawHUD(s, ctx) {
    const p = s.player;
    // crosshair
    ctx.strokeStyle = "#ffffff88";
    ctx.strokeRect(W / 2 - 10, H / 2 - 10, 20, 20);
    ctx.beginPath(); ctx.moveTo(W / 2 - 16, H / 2); ctx.lineTo(W / 2 - 10, H / 2);
    ctx.moveTo(W / 2 + 10, H / 2); ctx.lineTo(W / 2 + 16, H / 2);
    ctx.moveTo(W / 2, H / 2 - 16); ctx.lineTo(W / 2, H / 2 - 10);
    ctx.moveTo(W / 2, H / 2 + 10); ctx.lineTo(W / 2, H / 2 + 16);
    ctx.stroke();

    // left column: hull/shield/armor
    const bx = 16, bw = 170;
    bar(ctx, bx, H - 120, bw, 12, p.hull / p.hullMax, "#ff5040", `HULL ${Math.ceil(p.hull)}`);
    bar(ctx, bx, H - 104, bw, 12, p.armor / p.armorMax, "#ffb040", `ARMOR ${Math.ceil(p.armor)}`);
    bar(ctx, bx, H - 88, bw, 12, p.shield / p.shieldMax, "#40c0ff", `SHIELD ${Math.ceil(p.shield)}`);
    // throttle
    bar(ctx, bx, H - 70, bw, 10, p.throttle / 100, p.afterburn ? "#66e0ff" : "#40ff90", `THR ${Math.round(p.throttle)}${p.afterburn ? " AB" : ""}`);

    // right column: weapons + target
    const wx = W - 190;
    const wi = p.wpnIdx % p.weapons.length;
    const wname = DATA.weapons[p.weapons[wi]].name;
    ctx.fillStyle = "#fff"; ctx.font = "12px monospace";
    ctx.fillText("WPN-A: " + wname, wx, 40);
    ctx.fillText("WPN-B: " + DATA.weapons[p.weapons[(wi + 1) % p.weapons.length]].name, wx, 56);
    const ammo = p.ammo[p.weapons[(wi + 1) % p.weapons.length]];
    if (ammo !== undefined) ctx.fillText("MISSILES: " + ammo, wx, 72);
    if (s.target && s.target.alive) {
      const tp = project(cam, s.target.pos);
      ctx.fillStyle = "#ffd040";
      ctx.fillText(`TARGET: ${s.target.name}`, wx, 96);
      if (tp) {
        ctx.strokeStyle = "#ffd040";
        ctx.strokeRect(tp.x - 14, tp.y - 10, 28, 20);
        const d = V3.dist(p.pos, s.target.pos);
        ctx.fillText(`${Math.round(d)}m`, tp.x - 14, tp.y - 14);
      }
    } else {
      ctx.fillStyle = "#888"; ctx.fillText("TARGET: none (T)", wx, 96);
    }

    // top center: score / wave / mission
    ctx.fillStyle = "#fff"; ctx.font = "bold 14px monospace"; ctx.textAlign = "center";
    ctx.fillText(`SCORE ${s.score}`, W / 2, 24);
    ctx.font = "11px monospace"; ctx.fillStyle = "#9cf";
    ctx.fillText(`${s.mission.name} — wave ${s.waveIdx + 1}/${s.mission.waves.length} — hostiles ${SIM.aliveEnemies(s).length}`, W / 2, 42);
    ctx.textAlign = "left";

    // speed readout bottom-right (realistic flight HUD)
    ctx.fillStyle = "#fff"; ctx.font = "bold 22px monospace"; ctx.textAlign = "right";
    ctx.fillText(`${Math.round(p.speed * 3.6)}`, W - 20, H - 30);
    ctx.font = "10px monospace"; ctx.fillStyle = "#9cf";
    ctx.fillText("km/h", W - 20, H - 16);
    ctx.textAlign = "left";

    // message line
    if (s.msg) {
      ctx.fillStyle = "#ffe9a0"; ctx.font = "12px monospace"; ctx.textAlign = "center";
      ctx.fillText(s.msg, W / 2, H - 14);
      ctx.textAlign = "left";
    }

    // hit marker flash
    if (s.stats.hits > (s._lastHits || 0)) {
      ctx.strokeStyle = "#fff"; ctx.strokeRect(W / 2 - 4, H / 2 - 4, 8, 8);
    }
    s._lastHits = s.stats.hits;
  }

  function drawOverlay(s, ctx) {
    if (!["dead", "victory", "debrief"].includes(s.screen)) return;
    ctx.fillStyle = "#000000aa"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = s.screen === "dead" ? "#ff5040" : "#7fd4ff";
    ctx.font = "bold 34px monospace"; ctx.textAlign = "center";
    ctx.fillText(s.screen === "dead" ? "SHIP DESTROYED" : s.screen === "victory" ? "VICTORY" : "MISSION COMPLETE", W / 2, H / 2 - 40);
    ctx.fillStyle = "#fff"; ctx.font = "16px monospace";
    ctx.fillText(s.msg, W / 2, H / 2);
    ctx.font = "13px monospace"; ctx.fillStyle = "#9cf";
    ctx.fillText(`Score: ${s.score}  —  Kills: ${s.kills}  —  Accuracy: ${s.stats.shots ? Math.round(100 * s.stats.hits / s.stats.shots) : 0}%`, W / 2, H / 2 + 30);
    ctx.fillStyle = "#ffe9a0";
    ctx.fillText(s.screen === "dead" ? "ENTER — retry mission   ESC — menu"
      : s.screen === "debrief" ? "ENTER — next mission   ESC — menu"
      : "ENTER — fly again   ESC — menu", W / 2, H / 2 + 64);
    ctx.textAlign = "left";
  }

  function drawMenu(s, ctx) {
    ctx.fillStyle = "#020610"; ctx.fillRect(0, 0, W, H);
    // starfield backdrop
    for (const st of s.stars) {
      const p = project({ pos: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0 }, st);
      if (!p) continue;
      ctx.globalAlpha = Math.min(1, 200 / p.z);
      ctx.fillStyle = st.c; ctx.fillRect(p.x, p.y, st.s, st.s);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = "center";
    ctx.fillStyle = "#4db2ff"; ctx.font = "bold 40px monospace";
    ctx.fillText("COLD BEACON SQUADRON", W / 2, 120);
    ctx.fillStyle = "#ff5a4d"; ctx.font = "bold 26px monospace";
    ctx.fillText("THREE-MISSION TOUR", W / 2, 158);
    ctx.fillStyle = "#9cf"; ctx.font = "13px monospace";
    ctx.fillText("Three missions. One frozen frontier.", W / 2, 190);

    if (s.screen === "title") {
      ctx.fillStyle = "#ffe9a0"; ctx.font = "16px monospace";
      ctx.fillText("ENTER — launch", W / 2, 280);
      ctx.fillStyle = "#667"; ctx.font = "11px monospace";
      ctx.fillText("Beacon Coalition vs HIVE Swarm — 3 missions", W / 2, 310);
    } else if (s.screen === "brief") {
      const m = DATA.missions[s.missionIdx];
      ctx.fillStyle = "#fff"; ctx.font = "bold 18px monospace";
      ctx.fillText(m.name, W / 2, 240);
      ctx.fillStyle = "#9cf"; ctx.font = "13px monospace";
      const total = m.waves.reduce((a, w) => a + (w.fighters || 0) + (w.drones || 0) + (w.destroyer || 0), 0);
      ctx.fillText(`${m.waves.length} waves — ${total} hostiles`, W / 2, 268);
      ctx.fillStyle = "#ffe9a0"; ctx.font = "14px monospace";
      ctx.fillText("W/S throttle · ↑↓ pitch · ←→ yaw · PAD 7/9 bank", W / 2, 320);
      ctx.fillText("CTRL laser · SPACE missiles · T target · X weapon · SHIFT afterburn", W / 2, 344);
      ctx.fillText("ENTER — engage", W / 2, 400);
    }
    ctx.textAlign = "left";
  }

  GF.RENDER = { render, W, H };
  if (typeof module !== "undefined" && module.exports) module.exports = GF.RENDER;
})();
