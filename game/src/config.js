// Frostline sheet geometry, teams and tuning constants.
export const SHEET = { width: 1280, height: 560, hackX: 150, centreY: 280,
  houseX: 1050, houseR: [118, 84, 50, 18], hogNearX: 300, hogFarX: 880,
  backX: 1188, teeX: 1050, stoneR: 19, top: 58, bottom: 502 };
export const TEAMS = [
  { name: "Amber", short: "AMB", colour: "#f59e0b", dark: "#92400e", light: "#fde68a" },
  { name: "Teal", short: "TEA", colour: "#0e7490", dark: "#164e63", light: "#a5f3fc" }];
export const TUNING = { friction: 135, sweepFriction: 56, curlAccel: 38,
  restitution: 0.92, stopSpeed: 4, maxPower: 100, stonesPerEnd: 8 };
export const SHOT_NAMES = ["Draw", "Guard", "Takeout", "Freeze", "Raise", "Peel"];
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
export function weightLabel(power) {
  if (power < 42) return "Guard weight";
  if (power < 58) return "Draw weight";
  if (power < 72) return "Hack weight";
  if (power < 86) return "Takeout weight";
  return "Peel weight";
}
// Four playable sheets: ice speed, curl and claim strength really change.
export const SHEETS = [
  { name: "Aurora Sheet", friction: 1.0, curl: 1.0, claim: 1.0, note: "balanced club ice" },
  { name: "Glacier Sheet", friction: 0.82, curl: 1.28, claim: 0.85, note: "fast, big curl" },
  { name: "Slate Sheet", friction: 1.18, curl: 0.8, claim: 1.15, note: "heavy, claims bite" },
  { name: "Midnight Sheet", friction: 0.9, curl: 0.62, claim: 1.35, note: "slick, straight, strong claims" }];
// Six named rival skips: aggression, accuracy and guard bias drive the AI.
export const SKIPS = [
  { name: "Mara Voss", style: "Takeout artist", aggression: 0.92, accuracy: 0.8, guardBias: 0.3 },
  { name: "Elias Thorne", style: "Draw master", aggression: 0.35, accuracy: 0.62, guardBias: 0.55 },
  { name: "Ines Halvorsen", style: "Guard wall", aggression: 0.45, accuracy: 0.85, guardBias: 0.9 },
  { name: "Tomas Reyes", style: "Freeze surgeon", aggression: 0.55, accuracy: 0.7, guardBias: 0.45 },
  { name: "Aiko Tanabe", style: "Claim rider", aggression: 0.65, accuracy: 0.66, guardBias: 0.6 },
  { name: "Bram Kessler", style: "Peel hammer", aggression: 1.0, accuracy: 1.05, guardBias: 0.2 }];
export const CUP_STAGES = ["Aurora Cup Quarterfinal", "Aurora Cup Semifinal",
  "Aurora Cup Final", "Aurora Cup Champion"];
