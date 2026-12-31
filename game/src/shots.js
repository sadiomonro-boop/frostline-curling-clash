import { SHEET } from "./config.js";
import { makeStone } from "./physics.js";
// Deterministic showcase scenes for screenshots and the practice challenges.
export function placedStone(team, id, x, y, spin = 0.8) {
  const s = makeStone(team, id); s.x = x; s.y = y; s.spin = spin;
  s.crossedHog = true; s.trail = [{ x: x - 130, y: y + spin * 22 }, { x: x - 60, y: y + spin * 8 }, { x, y }];
  return s;
}
export function showcaseScene(match, kind) {
  match.end = 6; match.totalEnds = 8; match.hammer = 0;
  match.scores = [5, 4]; match.byEnd = [[2,0],[0,1],[1,0],[0,2],[2,0]];
  match.thrown = [5, 5];
  match.stones = [
    placedStone(0, 1, SHEET.houseX - 12, SHEET.centreY - 18, 0.9),
    placedStone(1, 2, SHEET.houseX + 34, SHEET.centreY + 30, -0.7),
    placedStone(0, 3, SHEET.houseX - 74, SHEET.centreY + 52, 1.1),
    placedStone(1, 4, SHEET.houseX - 196, SHEET.centreY - 34, -0.9),
    placedStone(0, 5, SHEET.houseX - 168, SHEET.centreY + 66, 0.6),
    placedStone(1, 6, SHEET.houseX + 72, SHEET.centreY - 58, -1.0),
    placedStone(0, 7, SHEET.houseX - 38, SHEET.centreY + 92, 0.8)];
  match.message = "End 6 — Amber lying 1, hammer with Amber";
  if (kind === 3) {
    const runner = placedStone(0, 8, 600, 336, 1.0);
    runner.vx = 330; runner.vy = -40; runner.moving = true;
    match.stones.push(runner); match.thrown = [6, 5];
    match.message = "Sweeping hard — the line straightens, takeout on!";
    return runner;
  }
  if (kind === 4) {
    match.byEnd.push([2, 0]); match.scores = [7, 4]; match.end = 8;
    match.byEnd.push([0, 1], [1, 0]); match.scores = [8, 5];
    match.phase = "matchOver"; match.winner = 0;
    match.message = "Amber win the match 8–5";
  }
  return null;
}
export const PRACTICE_CHALLENGES = [
  { name: "Button Draw", goal: "Stop on the button for 10 pts" },
  { name: "Guard the House", goal: "Guard in front of the house, then draw behind it" },
  { name: "Takeout Alley", goal: "Remove the teal shot stone" },
  { name: "Freeze Frame", goal: "Freeze tight against the shot stone" }];
export function practiceSetup(match, round) {
  match.stones = []; match.thrown = [0, 0];
  if (round % 4 === 3) match.stones.push(placedStone(1, 91, SHEET.houseX - 8, SHEET.centreY + 6, -0.8));
  if (round % 4 === 0) match.stones.push(placedStone(1, 92, SHEET.houseX + 20, SHEET.centreY - 24, -0.8));
  match.message = PRACTICE_CHALLENGES[(round - 1) % 4].name + ": " +
    PRACTICE_CHALLENGES[(round - 1) % 4].goal;
}
