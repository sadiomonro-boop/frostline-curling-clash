// FROSTLINE CLAIM — the Claimed Ice mechanic.
// When a stone comes to rest past the near hog line it claims the lane it
// travelled: a strip of ice in its team colour. Ice remembers its owner:
//  - a stone running on its OWN claimed ice glides: 28% less friction, and
//    only the owning team may sweep there — owner sweeping cuts friction to
//    roughly a third of a normal sweep, bending and carrying the stone.
//  - a stone crossing RIVAL claimed ice drags: 55% more friction, and
//    sweeping there is denied (the brush gains nothing on enemy ice).
//  - neutral ice plays standard. Claims last for the end, even if the stone
//    that made them is later taken out — taking the stone does not take the
//    ice. Sheet choice scales how strongly claims bite.
export const CLAIM = { ownFriction: 0.72, rivalFriction: 1.55,
  ownSweep: 0.55, rivalSweep: 2.4, radius: 46 };
export function claimOwnerAt(claims, x, y) {
  let best = -1, bestD = 1e9;
  for (const c of claims) {
    const d = Math.hypot(x - c.x, y - c.y);
    if (d <= c.r && d < bestD) { bestD = d; best = c.team; }
  }
  return best;
}
export function iceFor(claims, x, y, team, sheet) {
  const owner = claimOwnerAt(claims, x, y);
  const strength = sheet ? sheet.claim : 1;
  if (owner === -1) return { owner, frictionMul: 1, sweepMul: 1, label: "Neutral ice" };
  if (owner === team) return { owner,
    frictionMul: 1 + (CLAIM.ownFriction - 1) * strength,
    sweepMul: CLAIM.ownSweep, label: "Own claimed ice — glide, owner sweep" };
  return { owner,
    frictionMul: 1 + (CLAIM.rivalFriction - 1) * strength,
    sweepMul: CLAIM.rivalSweep, label: "Rival claimed ice — drag, sweep denied" };
}
export function stampClaim(claims, stone) {
  // Stamp claim discs along the stone's travelled lane, spaced so the strip
  // reads as one claimed lane. A fresh stamp overwrites rival discs it covers.
  const pts = stone.trail && stone.trail.length > 1 ? stone.trail : [{ x: stone.x, y: stone.y }];
  let last = null, stamped = 0;
  for (const p of pts) {
    if (p.x < 340) continue;
    if (last && Math.hypot(p.x - last.x, p.y - last.y) < 58) continue;
    last = p;
    for (let i = claims.length - 1; i >= 0; i--)
      if (claims[i].team !== stone.team &&
          Math.hypot(claims[i].x - p.x, claims[i].y - p.y) < 34) claims.splice(i, 1);
    claims.push({ x: p.x, y: p.y, r: CLAIM.radius, team: stone.team });
    stamped++;
  }
  if (!stamped && stone.x >= 340)
    claims.push({ x: stone.x, y: stone.y, r: CLAIM.radius, team: stone.team });
  return stamped;
}
export function claimCounts(claims) {
  const counts = [0, 0];
  for (const c of claims) counts[c.team]++;
  return counts;
}
export function pathClaimProfile(claims, points, team) {
  let own = 0, rival = 0;
  for (const p of points) {
    const owner = claimOwnerAt(claims, p.x, p.y);
    if (owner === team) own++; else if (owner !== -1) rival++;
  }
  return { own, rival };
}
