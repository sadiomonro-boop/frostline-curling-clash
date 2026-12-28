// Frostline sheet geometry, teams and tuning constants.
export const SHEET = { width: 1280, height: 560, hackX: 150, centreY: 280,
  houseX: 1050, houseR: [118, 84, 50, 18], hogNearX: 300, hogFarX: 880,
  backX: 1188, teeX: 1050, stoneR: 17, top: 58, bottom: 502 };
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
