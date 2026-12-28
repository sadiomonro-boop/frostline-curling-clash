import { SHEET, clamp } from "./config.js";
import { powerForDistance, predictPath } from "./physics.js";
import { countingStones, inHouse, stonesLeft } from "./match.js";
// AI skip: reads the house, picks draw / guard / takeout / freeze, errs like a human.
function angleTo(x, y) { return Math.atan2(y - SHEET.centreY, x - SHEET.hackX); }
function aimWithCurl(targetX, targetY, curl) {
  // Offset the line against the expected curl so the stone bends onto target.
  const bend = curl * 34;
  return angleTo(targetX, targetY - bend);
}
export function chooseAiShot(match, team, difficulty, rng = Math.random) {
  const rival = 1 - team, count = countingStones(match);
  const rivalStones = match.stones.filter(s => !s.removed && s.team === rival && inHouse(s));
  const ownStones = match.stones.filter(s => !s.removed && s.team === team && inHouse(s));
  const left = stonesLeft(match, team), lastStone = left === 1;
  const error = [0.055, 0.03, 0.014][difficulty] ?? 0.03;
  const wobble = () => (rng() * 2 - 1) * error;
  let kind = "Draw", tx = SHEET.houseX, ty = SHEET.centreY, extra = 0;
  if (count.team === rival && rivalStones.length && (lastStone || rng() < 0.72)) {
    const target = rivalStones.sort((a, b) =>
      Math.hypot(a.x - SHEET.houseX, a.y - SHEET.centreY) -
      Math.hypot(b.x - SHEET.houseX, b.y - SHEET.centreY))[0];
    kind = "Takeout"; tx = target.x; ty = target.y; extra = 26;
  } else if (count.team === team && ownStones.length && !lastStone && rng() < 0.55) {
    kind = "Guard"; tx = SHEET.houseX - 205; ty = SHEET.centreY + (rng() < 0.5 ? -42 : 42);
  } else if (rivalStones.length && rng() < 0.3) {
    const target = rivalStones[0];
    kind = "Freeze"; tx = target.x - SHEET.stoneR * 2 - 2; ty = target.y;
  } else if (match.end >= match.totalEnds && match.scores[team] < match.scores[rival]) {
    kind = "Draw"; tx = SHEET.houseX - 18; ty = SHEET.centreY + (rng() < 0.5 ? -26 : 26);
  }
  const curl = (ty >= SHEET.centreY ? 1 : -1) * (0.55 + rng() * 0.5);
  const dist = Math.hypot(tx - SHEET.hackX, ty - SHEET.centreY) + extra;
  const power = clamp(powerForDistance(dist) * (1 + wobble() * 1.6), 12, 100);
  const angle = aimWithCurl(tx, ty, curl) + wobble() * 0.35;
  return { kind, angle, power, curl, target: { x: tx, y: ty },
    preview: predictPath(angle, power, curl) };
}
export function aiShouldSweep(stone, shot) {
  if (!shot || !stone.moving) return false;
  const speed = Math.hypot(stone.vx, stone.vy);
  return speed > 55 && stone.x > SHEET.hogNearX && stone.x < shot.target.x - 60;
}
export const AI_LEVELS = ["Club", "Pro", "World"];
export function describeSituation(match, team) {
  const count = countingStones(match);
  if (count.team === -1) return "House empty — draw to the button";
  if (count.team === team) return "Lying " + count.count + " — guard the shot stone";
  return "Opponent lying " + count.count + " — takeout or freeze";
}
