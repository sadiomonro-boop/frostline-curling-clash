import { SHEET, TUNING, clamp } from "./config.js";
// Stone physics: ice friction, lateral curl, elastic collisions, spin transfer.
export function makeStone(team, id) {
  return { team, id, x: SHEET.hackX, y: SHEET.centreY, vx: 0, vy: 0,
    spin: 0, moving: false, removed: false, crossedHog: false, hitStone: false, trail: [] };
}
export function launchStone(stone, angle, power, curl) {
  const speed = 150 + power * 6.4; // draw weight (~54) rests near the button
  stone.vx = Math.cos(angle) * speed; stone.vy = Math.sin(angle) * speed;
  stone.spin = curl; stone.moving = true; stone.crossedHog = false;
}
export function stepStone(stone, dt, sweeping, ice = {}) {
  if (!stone.moving || stone.removed) return 0;
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < TUNING.stopSpeed) { stone.moving = false; stone.vx = stone.vy = 0; return 0; }
  const ux = stone.vx / speed, uy = stone.vy / speed;
  // Claimed Ice + sheet: ice.frictionMul / sweepMul / curlMul scale the run.
  const friction = (sweeping ? TUNING.sweepFriction * (ice.sweepMul ?? 1)
                             : TUNING.friction) * (ice.frictionMul ?? 1);
  const curlScale = (sweeping ? 0.32 : 1) * (ice.curlMul ?? 1) *
    clamp(1.25 - speed / 620, 0.18, 1);
  const lateral = stone.spin * TUNING.curlAccel * curlScale;
  stone.vx += (-uy * lateral - ux * friction) * dt;
  stone.vy += (ux * lateral - uy * friction) * dt;
  stone.x += stone.vx * dt; stone.y += stone.vy * dt;
  if (stone.x > SHEET.hogFarX) stone.crossedHog = true;
  stone.trail.push({ x: stone.x, y: stone.y });
  if (stone.trail.length > 90) stone.trail.shift();
  return speed;
}
export function collideStones(a, b, onClack) {
  if (a.removed || b.removed) return false;
  const dx = b.x - a.x, dy = b.y - a.y, min = SHEET.stoneR * 2;
  const d2 = dx * dx + dy * dy;
  if (d2 >= min * min || d2 === 0) return false;
  const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, overlap = (min - d) / 2;
  a.x -= nx * overlap; a.y -= ny * overlap; b.x += nx * overlap; b.y += ny * overlap;
  const rvx = b.vx - a.vx, rvy = b.vy - a.vy, along = rvx * nx + rvy * ny;
  if (along > 0) return false;
  const impulse = -(1 + TUNING.restitution) * along / 2;
  a.vx -= impulse * nx; a.vy -= impulse * ny;
  b.vx += impulse * nx; b.vy += impulse * ny;
  const spinKick = a.spin * 0.22;
  b.spin = clamp(b.spin + spinKick, -2, 2); a.spin *= 0.72;
  a.hitStone = b.hitStone = true; b.moving = true;
  if (Math.abs(along) > 18 && onClack) onClack(Math.abs(along));
  return true;
}
export function stoneOutOfPlay(stone) {
  if (stone.x > SHEET.backX + SHEET.stoneR) return "through the house";
  if (stone.y < SHEET.top - 6 || stone.y > SHEET.bottom + 6) return "out the side";
  if (stone.x < 40) return "back over the hack";
  return "";
}
export function failsHogLine(stone) {
  return !stone.moving && !stone.crossedHog && !stone.hitStone && stone.x < SHEET.hogFarX;
}
export function predictPath(angle, power, curl, sweeping = false, iceFn = null, team = 0) {
  const ghost = makeStone(team, -1); launchStone(ghost, angle, power, curl);
  const points = [];
  for (let i = 0; i < 520 && ghost.moving; i++) {
    stepStone(ghost, 1 / 60, sweeping, iceFn ? iceFn(ghost.x, ghost.y) : {});
    if (i % 7 === 0) points.push({ x: ghost.x, y: ghost.y });
    if (ghost.x > SHEET.backX + 30) break;
  }
  points.push({ x: ghost.x, y: ghost.y });
  return points;
}
export function powerForDistance(distancePx) {
  // Inverse of the friction model, used by the AI and practice targets.
  return clamp((Math.sqrt(2 * TUNING.friction * Math.max(0, distancePx)) - 150) / 6.4, 8, 100);
}
