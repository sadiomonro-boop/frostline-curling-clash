import { SHEET } from "./config.js";
import { makeStone } from "./physics.js";
import { stampClaim } from "./claims.js";
// Showcase scenes for screenshots + the eight playable drills. Every placed
// stone stamps its claimed lane, exactly as a settled stone does in play.
export function placedStone(team, id, x, y, spin = 0.8) {
  const s = makeStone(team, id); s.x = x; s.y = y; s.spin = spin;
  s.crossedHog = true; s.claimed = true;
  s.trail = [];
  for (let t = 0; t <= 1.001; t += 0.08)
    s.trail.push({ x: 360 + (x - 360) * t,
      y: SHEET.centreY + (y - SHEET.centreY) * t + Math.sin(t * Math.PI) * spin * 26 });
  s.trail.push({ x, y });
  return s;
}
function claimAll(match) {
  match.claims = [];
  for (const s of match.stones) if (!s.moving) stampClaim(match.claims, s);
}
export function showcaseScene(match, kind) {
  match.end = 6; match.totalEnds = 8; match.hammer = 0;
  match.scores = [5, 4]; match.byEnd = [[2,0],[0,1],[1,0],[0,2],[2,0]];
  match.thrown = [5, 5]; match.drill = null;
  match.stones = [
    placedStone(0, 1, SHEET.houseX - 12, SHEET.centreY - 18, 0.9),
    placedStone(1, 2, SHEET.houseX + 34, SHEET.centreY + 30, -0.7),
    placedStone(0, 3, SHEET.houseX - 74, SHEET.centreY + 52, 1.1),
    placedStone(1, 4, SHEET.houseX - 196, SHEET.centreY - 34, -0.9),
    placedStone(0, 5, SHEET.houseX - 168, SHEET.centreY + 66, 0.6),
    placedStone(1, 6, SHEET.houseX + 72, SHEET.centreY - 58, -1.0),
    placedStone(0, 7, SHEET.houseX - 38, SHEET.centreY + 92, 0.8)];
  match.message = "End 6 — Amber lying 1 on claimed ice, hammer Amber";
  if (kind === 2) {
    // Runner sweeping down its own amber claimed lane toward the house.
    const runner = placedStone(0, 8, 648, 352, 1.0);
    runner.vx = 330; runner.vy = -46; runner.moving = true; runner.claimed = false;
    match.stones.push(runner); match.thrown = [6, 5];
    match.message = "Claim Draw — owner sweep on amber ice, glide −28%";
    claimAll(match); return runner;
  }
  if (kind === 3) {
    // Drill 5 on the Glacier Sheet: ride the claimed lane past the guard.
    const drill = DRILLS[4];
    match.drill = drill; match.end = 1; match.scores = [0, 0]; match.byEnd = [];
    match.thrown = [0, 0];
    match.stones = drill.setup();
    match.message = "Drill 5/8 " + drill.name + " — " + drill.goal;
    claimAll(match); return null;
  }
  if (kind === 4) {
    match.byEnd.push([2, 0], [0, 1], [1, 0]); match.scores = [8, 5]; match.end = 8;
    match.phase = "matchOver"; match.winner = 0;
    match.message = "Amber win the Aurora Cup Final 8–5";
  }
  claimAll(match);
  return null;
}
// Eight drills, each with real set-up stones, a target and its own scoring.
export const DRILLS = [
  { name: "Button Draw", goal: "stop on the button (10 pts)", target: { x: SHEET.houseX, y: SHEET.centreY, r: 52 },
    setup: () => [] },
  { name: "Guard the House", goal: "finish in the guard zone ring", target: { x: SHEET.houseX - 205, y: SHEET.centreY - 42, r: 52 },
    setup: () => [placedStone(0, 91, SHEET.houseX - 10, SHEET.centreY + 8, 0.8)] },
  { name: "Takeout Alley", goal: "remove the teal shot stone", target: { x: SHEET.houseX - 8, y: SHEET.centreY + 6, r: 60 },
    setup: () => [placedStone(1, 92, SHEET.houseX - 8, SHEET.centreY + 6, -0.8)] },
  { name: "Freeze Frame", goal: "freeze tight in front of the shot stone", target: { x: SHEET.houseX - 20, y: SHEET.centreY - 24, r: 46 },
    setup: () => [placedStone(1, 93, SHEET.houseX + 20, SHEET.centreY - 24, -0.8)] },
  { name: "Ride Your Claim", goal: "ride the amber lane, stop in the ring", target: { x: SHEET.houseX - 30, y: SHEET.centreY + 58, r: 56 },
    setup: () => [placedStone(0, 94, SHEET.houseX - 30, SHEET.centreY + 58, 1.0),
                  placedStone(1, 95, SHEET.houseX - 210, SHEET.centreY - 60, -0.9)] },
  { name: "Break the Claim", goal: "punch through teal ice to the button", target: { x: SHEET.houseX, y: SHEET.centreY, r: 52 },
    setup: () => [placedStone(1, 96, SHEET.houseX - 6, SHEET.centreY - 4, -1.0),
                  placedStone(1, 97, SHEET.houseX - 190, SHEET.centreY + 30, -0.7)] },
  { name: "Corner Guard Draw", goal: "curl around the corner guard into the ring", target: { x: SHEET.houseX - 64, y: SHEET.centreY + 64, r: 50 },
    setup: () => [placedStone(1, 98, SHEET.houseX - 215, SHEET.centreY + 88, -0.8),
                  placedStone(1, 99, SHEET.houseX + 30, SHEET.centreY - 40, -0.9)] },
  { name: "Hammer for Three", goal: "last stone: finish closest, three amber counting", target: { x: SHEET.houseX - 16, y: SHEET.centreY - 12, r: 48 },
    setup: () => [placedStone(0, 100, SHEET.houseX - 52, SHEET.centreY + 40, 0.9),
                  placedStone(0, 101, SHEET.houseX + 44, SHEET.centreY + 34, 0.7),
                  placedStone(1, 102, SHEET.houseX + 58, SHEET.centreY - 52, -0.8)] }];
export const PRACTICE_CHALLENGES = DRILLS;
export function practiceSetup(match, round) {
  const drill = DRILLS[(round - 1) % DRILLS.length];
  match.drill = drill; match.stones = drill.setup(); match.thrown = [0, 0];
  match.claims = [];
  for (const s of match.stones) stampClaim(match.claims, s);
  match.message = "Drill " + ((round - 1) % 8 + 1) + "/8 " + drill.name + ": " + drill.goal;
  return drill;
}
export function drillScore(match, stone) {
  if (!stone || stone.removed || !match.drill) return 0;
  const t = match.drill.target;
  const d = Math.hypot(stone.x - t.x, stone.y - t.y);
  if (match.drill.name === "Takeout Alley") {
    const rivalGone = match.stones.every(s => s.team !== 1 || s.removed ||
      Math.hypot(s.x - SHEET.houseX, s.y - SHEET.centreY) > SHEET.houseR[0]);
    return rivalGone ? 10 : d <= t.r ? 3 : 0;
  }
  if (d <= 20) return 10;
  if (d <= t.r * 0.6) return 6;
  if (d <= t.r) return 3;
  if (d <= t.r * 1.6) return 1;
  return 0;
}
