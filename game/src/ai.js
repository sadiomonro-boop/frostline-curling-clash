import { SHEET, SKIPS, clamp } from "./config.js";
import { powerForDistance, predictPath } from "./physics.js";
import { countingStones, inHouse, stonesLeft } from "./match.js";
import { claimOwnerAt, pathClaimProfile } from "./claims.js";
// AI skip: reads the house AND the claimed ice. Each of the six named skips
// has its own aggression (takeout appetite), accuracy and guard bias. A skip
// rides its own claimed lane with a Claim Draw (less weight, owner sweep),
// and answers a rival lane with Break the Claim (extra weight to punch
// through the drag, or a takeout on the stone that owns the lane).
function angleTo(x, y) { return Math.atan2(y - SHEET.centreY, x - SHEET.hackX); }
function aimWithCurl(targetX, targetY, curl) {
  const bend = curl * 34;
  return angleTo(targetX, targetY - bend);
}
export function chooseAiShot(match, team, difficulty, rng = Math.random, skip = SKIPS[0]) {
  const rival = 1 - team, count = countingStones(match);
  const rivalStones = match.stones.filter(s => !s.removed && s.team === rival && inHouse(s));
  const ownStones = match.stones.filter(s => !s.removed && s.team === team && inHouse(s));
  const left = stonesLeft(match, team), lastStone = left === 1;
  const error = ([0.055, 0.03, 0.014][difficulty] ?? 0.03) * skip.accuracy;
  const wobble = () => (rng() * 2 - 1) * error;
  let kind = "Draw", tx = SHEET.houseX, ty = SHEET.centreY, extra = 0;
  if (count.team === rival && rivalStones.length &&
      (lastStone || rng() < 0.72 * skip.aggression + 0.15)) {
    const target = rivalStones.sort((a, b) =>
      Math.hypot(a.x - SHEET.houseX, a.y - SHEET.centreY) -
      Math.hypot(b.x - SHEET.houseX, b.y - SHEET.centreY))[0];
    kind = "Takeout"; tx = target.x; ty = target.y; extra = 26;
  } else if (count.team === team && ownStones.length && !lastStone &&
             rng() < 0.25 + 0.55 * skip.guardBias) {
    kind = "Guard"; tx = SHEET.houseX - 205; ty = SHEET.centreY + (rng() < 0.5 ? -42 : 42);
  } else if (rivalStones.length && rng() < 0.3) {
    const target = rivalStones[0];
    kind = "Freeze"; tx = target.x - SHEET.stoneR * 2 - 2; ty = target.y;
  } else if (match.end >= match.totalEnds && match.scores[team] < match.scores[rival]) {
    kind = "Draw"; tx = SHEET.houseX - 18; ty = SHEET.centreY + (rng() < 0.5 ? -26 : 26);
  }
  const curl = (ty >= SHEET.centreY ? 1 : -1) * (0.55 + rng() * 0.5);
  const dist = Math.hypot(tx - SHEET.hackX, ty - SHEET.centreY) + extra;
  let power = clamp(powerForDistance(dist) * (1 + wobble() * 1.6), 12, 100);
  const angle = aimWithCurl(tx, ty, curl) + wobble() * 0.35;
  // Claimed-ice read: profile the intended line against both teams' lanes.
  const profile = pathClaimProfile(match.claims || [],
    predictPath(angle, power, curl, false, null, team), team);
  if (kind === "Draw" && profile.own >= 3 && profile.own > profile.rival) {
    kind = "Claim Draw"; power = clamp(power * 0.88, 12, 100); // own ice glides
  } else if ((kind === "Draw" || kind === "Freeze") && profile.rival >= 3) {
    kind = "Break the Claim"; power = clamp(power * 1.12, 12, 100); // punch the drag
  } else if (kind === "Takeout" && claimOwnerAt(match.claims || [], tx, ty) === rival) {
    kind = "Break the Claim"; power = clamp(power * 1.05, 12, 100);
  }
  return { kind, angle, power, curl, target: { x: tx, y: ty }, profile,
    preview: predictPath(angle, power, curl, false, null, team) };
}
export function aiShouldSweep(stone, shot, iceOwner = -1) {
  if (!shot || !stone.moving) return false;
  // Sweeping is denied on rival claimed ice — a good skip does not waste it,
  // and sweeps hardest on its own claimed lane where only it may sweep.
  if (iceOwner !== -1 && iceOwner !== stone.team) return false;
  const speed = Math.hypot(stone.vx, stone.vy);
  const reach = iceOwner === stone.team ? shot.target.x - 20 : shot.target.x - 60;
  return speed > 55 && stone.x > SHEET.hogNearX && stone.x < reach;
}
export const AI_LEVELS = ["Club", "Pro", "World"];
export function describeSituation(match, team) {
  const count = countingStones(match);
  if (count.team === -1) return "House empty — draw to the button and claim the lane";
  if (count.team === team) return "Lying " + count.count + " — guard the shot stone";
  return "Opponent lying " + count.count + " — takeout, freeze or break their claim";
}
