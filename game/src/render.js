import { SHEET, TEAMS, weightLabel } from "./config.js";
import { countingStones, stonesLeft } from "./match.js";
import { claimCounts } from "./claims.js";
// Top-down rink rendering: ice, house, stones, sweepers, HUD and scoreboard.
export function drawRink(ctx, state, time) {
  drawIce(ctx, time); drawClaims(ctx, state); drawLines(ctx); drawHouse(ctx);
  drawDrillTarget(ctx, state);
  drawBrushTrails(ctx, state);
  if (state.phase === "aim" && state.showAim) drawAim(ctx, state);
  for (const s of state.match.stones) if (!s.removed) drawStone(ctx, s, time);
  if (state.activeStone && !state.activeStone.removed) drawSweepers(ctx, state, time);
  drawThrower(ctx, state, time);
  drawParticles(ctx, state);
  drawHud(ctx, state); drawShotPanel(ctx, state);
  if (state.match.phase === "matchOver" || state.showBoard) drawScoreboard(ctx, state);
}
function drawIce(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 1280, 560);
  g.addColorStop(0, "#cfeaf7"); g.addColorStop(0.5, "#eef9ff"); g.addColorStop(1, "#d3ecf8");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 560);
  ctx.fillStyle = "#0b2a42"; ctx.fillRect(0, 0, 1280, 46); ctx.fillRect(0, 514, 1280, 46);
  ctx.fillStyle = "rgba(11,42,66,0.55)"; ctx.font = "900 16px Arial"; ctx.textAlign = "center";
  ctx.fillStyle = "rgba(11,42,66,0.72)"; ctx.font = "900 27px Arial";
  ctx.fillText("FROSTLINE CLAIM — AURORA CUP", 520, 92);
  ctx.font = "900 16px Arial"; ctx.fillStyle = "rgba(146,64,14,0.85)";
  ctx.fillText("CLAIMED ICE · 8 ENDS · 4 SHEETS · 6 SKIPS · 8 DRILLS · 8 SHOT CALLS", 520, 116);
  // Pebbled ice: thousands of deterministic frost dots + lane shading.
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  for (let i = 0; i < 900; i++) { const x = (i * 137 + 29) % 1240 + 20, y = 64 + ((i * 89 + 13) % 432);
    ctx.fillRect(x, y, 2, 2); }
  ctx.fillStyle = "rgba(56,150,205,0.07)"; ctx.fillRect(24, 58, 1232, 74); ctx.fillRect(24, 428, 1232, 74);
  ctx.fillStyle = "#ffffff22";
  for (let i = 0; i < 130; i++) {
    const x = (i * 173 + 41) % 1280, y = 56 + ((i * 97 + 23) % 448);
    ctx.fillRect(x, y, 26 + (i % 5) * 9, 2);
  }
  ctx.strokeStyle = "#7fb6cf"; ctx.lineWidth = 3;
  ctx.strokeRect(24, SHEET.top, 1232, SHEET.bottom - SHEET.top);
  ctx.fillStyle = "#ffffff55";
  for (let x = 60; x < 1250; x += 46) ctx.fillRect(x, SHEET.top + 8, 18, 3);
  const shine = 0.05 + 0.02 * Math.sin(time / 900);
  ctx.fillStyle = "rgba(255,255,255," + shine + ")";
  ctx.beginPath(); ctx.ellipse(700, 180, 520, 90, -0.08, 0, 7); ctx.fill();
}
function drawClaims(ctx, state) {
  // Claimed lanes: translucent team strips with dashed borders under the stones.
  const claims = state.match.claims || [];
  for (const c of claims) {
    ctx.beginPath(); ctx.ellipse(c.x, c.y, c.r * 1.12, c.r * 0.66, 0, 0, 7);
    ctx.fillStyle = TEAMS[c.team].colour + "2e"; ctx.fill();
    ctx.strokeStyle = TEAMS[c.team].colour + "99"; ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]); ctx.stroke(); ctx.setLineDash([]);
  }
  const labelled = [false, false];
  ctx.font = "900 13px Arial"; ctx.textAlign = "center";
  for (const c of claims) {
    if (labelled[c.team] || c.x < 520 || c.x > 760) continue;
    labelled[c.team] = true;
    ctx.fillStyle = TEAMS[c.team].dark;
    ctx.fillText(TEAMS[c.team].name.toUpperCase() + " CLAIMED ICE", c.x, c.y - c.r * 0.72 - 6);
  }
}
function drawDrillTarget(ctx, state) {
  const drill = state.match.drill;
  if (!drill || state.mode !== "practice") return;
  const t = drill.target;
  ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, 7);
  ctx.strokeStyle = "#b45309"; ctx.lineWidth = 4; ctx.setLineDash([10, 7]); ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(t.x, t.y, 20, 0, 7);
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "#92400e"; ctx.font = "900 15px Arial"; ctx.textAlign = "center";
  ctx.fillText("DRILL TARGET · 10 PTS", t.x, t.y + t.r + 24);
}
function drawLines(ctx) {
  ctx.lineWidth = 3; ctx.strokeStyle = "#2563eb";
  line(ctx, SHEET.hogNearX, SHEET.top, SHEET.hogNearX, SHEET.bottom);
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 7;
  line(ctx, SHEET.hogFarX, SHEET.top, SHEET.hogFarX, SHEET.bottom);
  ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 3;
  line(ctx, SHEET.backX, SHEET.top, SHEET.backX, SHEET.bottom);
  ctx.setLineDash([14, 10]); ctx.strokeStyle = "#64748b";
  line(ctx, 30, SHEET.centreY, 1256, SHEET.centreY); ctx.setLineDash([]);
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 6;
  line(ctx, SHEET.hackX - 26, SHEET.centreY - 22, SHEET.hackX - 26, SHEET.centreY + 22);
  ctx.fillStyle = "#334155"; ctx.font = "bold 15px Arial"; ctx.textAlign = "center";
  ctx.fillText("HOG LINE", SHEET.hogFarX, SHEET.top + 22);
  ctx.fillText("BACK LINE", SHEET.backX, SHEET.top + 22);
  ctx.fillText("HACK", SHEET.hackX - 26, SHEET.centreY + 48);
  ctx.fillText("TEE LINE", SHEET.teeX, SHEET.bottom - 12);
}
function line(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
function drawHouse(ctx) {
  const rings = ["#2563eb", "#ffffff", "#dc2626", "#ffffff"];
  SHEET.houseR.forEach((r, i) => {
    ctx.beginPath(); ctx.arc(SHEET.houseX, SHEET.centreY, r, 0, 7);
    ctx.fillStyle = rings[i]; ctx.fill();
    ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2; ctx.stroke();
  });
  ctx.beginPath(); ctx.arc(SHEET.houseX, SHEET.centreY, 7, 0, 7);
  ctx.fillStyle = "#111827"; ctx.fill();
  ctx.fillStyle = "#0f2a42"; ctx.font = "900 14px Arial"; ctx.textAlign = "center";
  ctx.fillText("BUTTON", SHEET.houseX, SHEET.centreY - SHEET.houseR[0] - 10);
}
function drawBrushTrails(ctx, state) {
  for (const trail of state.brushTrails) {
    ctx.strokeStyle = "rgba(255,255,255,0.88)"; ctx.lineWidth = 26; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath();
    trail.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.stroke();
    ctx.strokeStyle = "rgba(125,190,220,0.8)"; ctx.lineWidth = 3; ctx.stroke();
    // Brush chevrons stamped along the swept path so the trail reads as sweeping.
    ctx.strokeStyle = "rgba(14,116,144,0.35)"; ctx.lineWidth = 2.5;
    for (let i = 0; i < trail.length - 1; i++) for (let t = 0.15; t < 1; t += 0.22) {
      const x = trail[i].x + (trail[i+1].x - trail[i].x) * t, y = trail[i].y + (trail[i+1].y - trail[i].y) * t;
      line(ctx, x - 7, y - 8, x + 2, y); line(ctx, x - 7, y + 8, x + 2, y); }
  }
  for (const s of state.match.stones) {
    if (s.trail.length < 2) continue;
    ctx.strokeStyle = TEAMS[s.team].colour + "88"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); s.trail.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
  }
}
function drawAim(ctx, state) {
  const pts = state.preview || [];
  ctx.setLineDash([10, 8]); ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 4;
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
  ctx.setLineDash([]);
  const end = pts[pts.length - 1];
  if (end) {
    ctx.beginPath(); ctx.arc(end.x, end.y, SHEET.stoneR, 0, 7);
    ctx.strokeStyle = "#b45309"; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = "#92400e"; ctx.font = "bold 15px Arial"; ctx.textAlign = "center";
    ctx.fillText("predicted rest", end.x, end.y - 26);
  }
  if (state.aiTarget) {
    ctx.strokeStyle = "#0e7490"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(state.aiTarget.x, state.aiTarget.y, 26, 0, 7); ctx.stroke();
    ctx.fillStyle = "#164e63"; ctx.font = "bold 14px Arial";
    ctx.fillText(state.match.lastShot + " target", state.aiTarget.x, state.aiTarget.y - 34);
  }
}
export function drawStone(ctx, stone, time = 0) {
  ctx.beginPath(); ctx.ellipse(stone.x + 5, stone.y + 7, SHEET.stoneR, SHEET.stoneR * 0.82, 0, 0, 7);
  ctx.fillStyle = "rgba(15,45,70,0.28)"; ctx.fill();
  const g = ctx.createRadialGradient(stone.x - 6, stone.y - 7, 3, stone.x, stone.y, SHEET.stoneR + 3);
  g.addColorStop(0, "#f8fafc"); g.addColorStop(0.55, "#cbd5e1"); g.addColorStop(1, "#64748b");
  ctx.beginPath(); ctx.arc(stone.x, stone.y, SHEET.stoneR, 0, 7); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "rgba(51,65,85,0.5)";
  for (let i = 0; i < 14; i++) { const a = i * 2.4 + stone.id, r = 6 + (i % 4) * 3.4;
    ctx.fillRect(stone.x + Math.cos(a) * r, stone.y + Math.sin(a) * r, 2, 2); }
  ctx.beginPath(); ctx.arc(stone.x, stone.y, SHEET.stoneR - 2.5, 0, 7);
  ctx.strokeStyle = TEAMS[stone.team].colour; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(stone.x, stone.y, 11.5, 0, 7);
  ctx.fillStyle = TEAMS[stone.team].colour; ctx.fill();
  ctx.strokeStyle = TEAMS[stone.team].dark; ctx.stroke();
  const a = stone.spin * 2 + stone.x / 46;
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 4; ctx.lineCap = "round";
  line(ctx, stone.x - Math.cos(a) * 8, stone.y - Math.sin(a) * 8,
       stone.x + Math.cos(a) * 8, stone.y + Math.sin(a) * 8);
  ctx.fillStyle = "#111827"; ctx.beginPath(); ctx.arc(stone.x, stone.y, 3, 0, 7); ctx.fill();
}
function person(ctx, x, y, colour, lean, brushAngle) {
  ctx.beginPath(); ctx.ellipse(x + 4, y + 8, 15, 10, 0, 0, 7);
  ctx.fillStyle = "rgba(15,45,70,0.25)"; ctx.fill();
  ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 6; ctx.lineCap = "round";
  line(ctx, x, y + 8, x - 11, y + 24); line(ctx, x, y + 8, x + 12 + lean, y + 24);
  ctx.fillStyle = colour; ctx.beginPath(); ctx.ellipse(x, y, 14, 18, lean * 0.03, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fillRect(x - 13, y - 3, 26, 5);
  ctx.beginPath(); ctx.arc(x + lean, y - 19, 8, 0, 7); ctx.fillStyle = "#f2c49b"; ctx.fill();
  ctx.beginPath(); ctx.arc(x + lean, y - 22, 8, Math.PI, 7); ctx.fillStyle = colour; ctx.fill();
  const bx = x + Math.cos(brushAngle) * 42, by = y + 18 + Math.sin(brushAngle) * 20;
  ctx.strokeStyle = "#92400e"; ctx.lineWidth = 4; line(ctx, x + 8, y + 4, bx, by);
  ctx.fillStyle = "#facc15"; ctx.strokeStyle = "#92400e"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(bx - 16, by - 6, 32, 12, 4); ctx.fill(); ctx.stroke();
}
function drawThrower(ctx, state, time) {
  const team = state.currentTeam, bob = Math.sin(time / 240) * 2;
  person(ctx, SHEET.hackX - 58, SHEET.centreY + bob, TEAMS[team].colour, 4, 0.5);
  ctx.fillStyle = "#0f2a42"; ctx.font = "bold 13px Arial"; ctx.textAlign = "center";
  ctx.fillText(TEAMS[team].name + " to throw", SHEET.hackX - 58, SHEET.centreY + 58);
}
function drawSweepers(ctx, state, time) {
  const s = state.activeStone, wig = Math.sin(time / 55) * 10;
  const speed = Math.hypot(s.vx, s.vy);
  if (speed < 8) return;
  person(ctx, s.x + 56, s.y - 54, TEAMS[s.team].colour, wig * 0.4, 2.5 + wig * 0.02);
  person(ctx, s.x + 56, s.y + 54, TEAMS[s.team].dark, -wig * 0.4, -2.5 - wig * 0.02);
  if (state.sweeping) {
    ctx.fillStyle = "#b45309"; ctx.font = "900 22px Arial"; ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    for (let i = 0; i < 26; i++) { const a = i * 2.39 + time / 90;
      ctx.beginPath(); ctx.arc(s.x + 34 + Math.cos(a) * (22 + i % 18), s.y + Math.sin(a) * 46, 2.6, 0, 7); ctx.fill(); }
    ctx.fillStyle = "#b45309"; ctx.font = "900 22px Arial"; ctx.textAlign = "center";
    ctx.fillText("SWEEP! SWEEP!", s.x + 56, s.y - 96);
  }
}
function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(7,28,45,0.92)"; ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
}
function drawHud(ctx, state) {
  const m = state.match, count = countingStones(m);
  panel(ctx, 18, 8, 640, 38);
  ctx.textAlign = "left"; ctx.font = "900 21px Arial"; ctx.fillStyle = "#fff";
  ctx.fillText("END " + m.end + "/" + m.totalEnds, 34, 35);
  ctx.fillStyle = TEAMS[0].light; ctx.fillText("● Amber " + m.scores[0], 170, 35);
  ctx.fillStyle = TEAMS[1].light; ctx.fillText("● Teal " + m.scores[1], 310, 35);
  ctx.fillStyle = "#fde68a"; ctx.font = "bold 17px Arial";
  ctx.fillText("HAMMER: " + TEAMS[m.hammer].name, 438, 35);
  panel(ctx, 676, 8, 586, 38);
  ctx.fillStyle = "#fff"; ctx.font = "bold 17px Arial";
  const lying = count.team < 0 ? "House empty" : TEAMS[count.team].name + " lying " + count.count;
  const cc = claimCounts(m.claims || []);
  ctx.fillText(lying + "  Stones " + stonesLeft(m, 0) + "·" + stonesLeft(m, 1) +
    "  Claimed ice ●" + cc[0] + " ●" + cc[1], 692, 35);
  if (m.message) {
    ctx.fillStyle = "rgba(7,28,45,0.88)"; ctx.beginPath(); ctx.roundRect(492, 466, 560, 36, 10); ctx.fill();
    ctx.fillStyle = "#fef3c7"; ctx.font = "bold 17px Arial"; ctx.textAlign = "center";
    ctx.fillText(m.message, 772, 490);
  }
}
function drawShotPanel(ctx, state) {
  panel(ctx, 18, 392, 500, 116);
  ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.font = "900 19px Arial";
  ctx.fillText(state.phase === "aim" ? "SHOT: " + state.shotKind :
    state.phase === "over" ? "MATCH OVER — AURORA CUP" : "STONE RUNNING…", 36, 420);
  ctx.font = "bold 16px Arial"; ctx.fillStyle = "#bae6fd";
  ctx.fillText("Weight " + Math.round(state.power) + " — " + weightLabel(state.power), 36, 444);
  ctx.fillText("Curl " + state.curlLabel + "   Sweep " + (state.sweeping ? "ON" : "hold mouse / Shift"), 36, 466);
  ctx.fillStyle = state.iceOwner === -1 || state.iceOwner === undefined ? "#bae6fd" :
    state.iceOwner === state.currentTeam ? "#fde68a" : "#fca5a5";
  ctx.font = "900 15px Arial";
  ctx.fillText(state.iceLabel || "Claimed ice: own glide −28% · rival drag +55%", 36, 488);
  ctx.fillStyle = "#12344d"; ctx.fillRect(36, 494, 290, 10);
  const grad = ctx.createLinearGradient(36, 0, 326, 0);
  grad.addColorStop(0, "#38bdf8"); grad.addColorStop(0.6, "#facc15"); grad.addColorStop(1, "#ef4444");
  ctx.fillStyle = grad; ctx.fillRect(36, 494, 290 * state.power / 100, 10);
  ctx.fillStyle = "#fff"; ctx.font = "bold 13px Arial"; ctx.textAlign = "right";
  ctx.fillText(state.modeLabel, 1264, 535); ctx.textAlign = "left";
}
export function drawScoreboard(ctx, state) {
  const m = state.match;
  ctx.fillStyle = "rgba(4,20,34,0.78)"; ctx.fillRect(0, 46, 1280, 468);
  panel(ctx, 300, 92, 680, 360);
  ctx.textAlign = "center"; ctx.fillStyle = "#fde68a"; ctx.font = "900 36px Arial";
  ctx.fillText(m.phase === "matchOver" ? "AURORA CUP RESULT" : "SCOREBOARD", 640, 142);
  ctx.font = "bold 17px Arial"; ctx.fillStyle = "#bae6fd";
  ctx.fillText((state.cupLabel || "Aurora Cup") + " · " + (state.sheetName || "") +
    " · vs " + (state.skipName || ""), 640, 166);
  ctx.font = "bold 20px Arial"; ctx.fillStyle = "#fff";
  let header = "      ";
  for (let e = 1; e <= Math.max(m.totalEnds, m.byEnd.length); e++) header += " " + e;
  ctx.fillText(header + "   TOTAL", 640, 186);
  TEAMS.forEach((team, ti) => {
    ctx.fillStyle = team.light; ctx.font = "900 25px Arial";
    let row = team.name + "  ";
    for (let e = 0; e < Math.max(m.totalEnds, m.byEnd.length); e++)
      row += " " + (m.byEnd[e] ? m.byEnd[e][ti] : "·");
    ctx.fillText(row + "     " + m.scores[ti], 640, 238 + ti * 58);
  });
  ctx.fillStyle = "#fef3c7"; ctx.font = "bold 22px Arial";
  ctx.fillText(m.message || "Hammer: " + TEAMS[m.hammer].name, 640, 386);
  ctx.fillStyle = "#bae6fd"; ctx.font = "16px Arial";
  ctx.fillText("Press R or New Match to play again", 640, 422);
}
