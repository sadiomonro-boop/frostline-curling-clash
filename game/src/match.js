import { SHEET, TEAMS, TUNING } from "./config.js";
// Match state: ends, hammer, free-guard-zone, scoring and the win screen.
export function createMatch(totalEnds = 8) {
  return { totalEnds, end: 1, hammer: 1, scores: [0, 0], byEnd: [],
    stones: [], thrown: [0, 0], turn: 0, phase: "aim", message: "",
    winner: -1, practiceScore: 0, practiceRound: 1, lastShot: "Draw",
    claims: [], drill: null };
}
export function teamToThrow(match) {
  const first = 1 - match.hammer, total = match.thrown[0] + match.thrown[1];
  return total % 2 === 0 ? first : match.hammer;
}
export function stonesLeft(match, team) { return TUNING.stonesPerEnd - match.thrown[team]; }
export function inHouse(stone) {
  return Math.hypot(stone.x - SHEET.houseX, stone.y - SHEET.centreY) <= SHEET.houseR[0] + SHEET.stoneR;
}
export function inFreeGuardZone(stone) {
  return !stone.removed && stone.x > SHEET.hogFarX && !inHouse(stone) &&
    stone.y > SHEET.top && stone.y < SHEET.bottom;
}
export function countingStones(match) {
  const live = match.stones.filter(s => !s.removed && inHouse(s))
    .sort((a, b) => Math.hypot(a.x - SHEET.houseX, a.y - SHEET.centreY) -
                    Math.hypot(b.x - SHEET.houseX, b.y - SHEET.centreY));
  if (!live.length) return { team: -1, count: 0, stones: [] };
  const team = live[0].team, bestRival = live.find(s => s.team !== team);
  const limit = bestRival ? Math.hypot(bestRival.x - SHEET.houseX, bestRival.y - SHEET.centreY) : 1e9;
  const stones = live.filter(s => s.team === team &&
    Math.hypot(s.x - SHEET.houseX, s.y - SHEET.centreY) < limit);
  return { team, count: stones.length, stones };
}
export function scoreEnd(match) {
  const result = countingStones(match);
  const row = [0, 0];
  if (result.team >= 0) { row[result.team] = result.count; match.scores[result.team] += result.count; }
  match.byEnd.push(row);
  if (result.count === 0) match.message = "Blank end — hammer stays with " + TEAMS[match.hammer].name;
  else {
    match.message = TEAMS[result.team].name + " score " + result.count + " in end " + match.end;
    match.hammer = 1 - result.team;
  }
  return result;
}
export function advanceEnd(match) {
  if (match.end >= match.totalEnds) {
    if (match.scores[0] === match.scores[1]) {
      match.totalEnds++; match.end++;
      match.message = "Tied — extra end! Hammer: " + TEAMS[match.hammer].name;
      resetEnd(match); return "extra";
    }
    match.winner = match.scores[0] > match.scores[1] ? 0 : 1;
    match.phase = "matchOver";
    match.message = TEAMS[match.winner].name + " win the match " +
      match.scores[match.winner] + "–" + match.scores[1 - match.winner];
    return "over";
  }
  match.end++; resetEnd(match); return "next";
}
export function resetEnd(match) {
  match.stones = []; match.thrown = [0, 0]; match.phase = "aim"; match.claims = [];
}
export function endComplete(match) {
  return match.thrown[0] >= TUNING.stonesPerEnd && match.thrown[1] >= TUNING.stonesPerEnd;
}
export function hammerLabel(match) { return "Hammer: " + TEAMS[match.hammer].name; }
export function practicePoints(stone) {
  const d = Math.hypot(stone.x - SHEET.houseX, stone.y - SHEET.centreY);
  if (d <= SHEET.houseR[3]) return 10;
  if (d <= SHEET.houseR[2]) return 6;
  if (d <= SHEET.houseR[1]) return 3;
  if (d <= SHEET.houseR[0]) return 1;
  return 0;
}
