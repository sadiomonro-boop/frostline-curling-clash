import { SHEET, TEAMS, SHEETS, SKIPS, CUP_STAGES, clamp, weightLabel } from "./config.js";
import { iceFor, stampClaim, claimOwnerAt, pathClaimProfile } from "./claims.js";
import { makeStone, launchStone, stepStone, collideStones, stoneOutOfPlay, failsHogLine, predictPath } from "./physics.js";
import { createMatch, teamToThrow, scoreEnd, advanceEnd, endComplete, inFreeGuardZone, practicePoints } from "./match.js";
import { chooseAiShot, aiShouldSweep, describeSituation } from "./ai.js";
import { RinkAudio } from "./audio.js";
import { ShotInput } from "./input.js";
import { drawRink } from "./render.js";
import { showcaseScene, practiceSetup, drillScore } from "./shots.js";
// FROSTLINE CLAIM — Aurora Cup Curling, by Frostline Curling Club.
// THE MECHANIC — Claimed Ice: a stone that comes to rest past the near hog
// line claims the lane it travelled, painted in its team colour for the rest
// of the end. On your OWN claimed ice you glide (28% less friction) and only
// your team may sweep there (owner sweep cuts friction to ~1/3 of normal).
// On RIVAL claimed ice you drag (55% more friction) and sweeping is denied.
// Taking out the stone does not take its ice. Shot calls built on it:
// Claim Draw (ride your lane) and Break the Claim (punch through theirs).
// MODES: Aurora Cup vs AI (Quarterfinal -> Semifinal -> Final -> Champion,
// win to advance), 2-player hotseat, 8 scored drills. 4 sheets (Aurora,
// Glacier, Slate, Midnight) really change friction, curl and claim strength.
// 6 named rival skips (Voss, Thorne, Halvorsen, Reyes, Tanabe, Kessler) each
// play their own aggression / accuracy / guard bias and read the claimed ice.
// RULES: 8 stones a side per end, 4/8/10 ends, hammer to the team that did
// not score, free-guard-zone, hog/back-line removal, counting stones to the
// button, extra end if tied. 8 shot calls: Draw, Guard, Takeout, Freeze,
// Raise, Peel, Claim Draw, Break the Claim. Predicted path already bends
// through claimed ice; synthesised rink sound; keyboard + mouse.
const canvas = document.getElementById("rink");
const ctx = canvas.getContext("2d");
const audio = new RinkAudio();
const state = { match: createMatch(8), phase: "aim", currentTeam: 0, activeStone: null,
  preview: [], brushTrails: [], particles: [], sweeping: false, paused: false,
  speed: 1, showAim: true, showBoard: false, shotKind: "Draw", power: 54,
  curlLabel: "In-turn", modeLabel: "Vs AI · Pro · 8 ends", aiTarget: null, aiShot: null,
  aiTimer: 0, endTimer: 0, guardSnapshot: [], cupStage: 0, mode: "ai",
  sheetName: SHEETS[0].name, skipName: SKIPS[0].name, cupLabel: CUP_STAGES[0],
  iceLabel: "", iceOwner: -1 };
const input = new ShotInput(canvas, {
  canAim: () => state.phase === "aim" && isHumanTurn(),
  onRelease: () => releaseShot(),
  onPause: () => togglePause(), onMute: () => toggleMute(),
  onRestart: () => newMatch(), onFirstTouch: () => audio.ensure() });
function mode() { return document.getElementById("mode").value; }
function difficulty() { return Number(document.getElementById("difficulty").value); }
function sheet() { return SHEETS[Number(document.getElementById("sheet").value)] || SHEETS[0]; }
function skip() { return SKIPS[Number(document.getElementById("skip").value)] || SKIPS[0]; }
function iceFnFor(team) {
  const sh = sheet();
  return (x, y) => { const ice = iceFor(state.match.claims, x, y, team, sh);
    return { ...ice, frictionMul: ice.frictionMul * sh.friction, curlMul: sh.curl }; };
}
function isHumanTurn() {
  if (mode() === "hotseat" || mode() === "practice") return true;
  return state.currentTeam === 0;
}
function newMatch() {
  audio.ensure(); audio.ui();
  state.match = createMatch(Number(document.getElementById("ends").value));
  state.mode = mode();
  state.brushTrails = []; state.particles = []; state.activeStone = null;
  state.phase = "aim"; state.showBoard = false; state.aiShot = null;
  if (mode() === "practice") practiceSetup(state.match, 1);
  state.match.message = mode() === "practice" ? state.match.message :
    TEAMS[1 - state.match.hammer].name + " throw first — " + TEAMS[state.match.hammer].name + " hold the hammer";
  beginTurn();
}
function beginTurn() {
  const m = state.match;
  if (mode() === "practice") { state.currentTeam = 0; state.phase = "aim"; refreshAim(); return; }
  state.currentTeam = teamToThrow(m); state.phase = "aim"; state.aiShot = null; state.aiTarget = null;
  if (!isHumanTurn()) {
    state.aiShot = chooseAiShot(m, state.currentTeam, difficulty(), Math.random, skip());
    state.aiTarget = state.aiShot.target; state.shotKind = state.aiShot.kind;
    input.angle = state.aiShot.angle; input.power = state.aiShot.power; input.curl = state.aiShot.curl;
    m.lastShot = state.aiShot.kind;
    m.message = skip().name + " calls " + state.aiShot.kind + " — " + describeSituation(m, state.currentTeam);
    state.aiTimer = 1.15;
  } else {
    state.shotKind = guessShotKind();
    m.message = TEAMS[state.currentTeam].name + " to throw · " + describeSituation(m, state.currentTeam);
  }
  refreshAim();
}
function guessShotKind() {
  const profile = pathClaimProfile(state.match.claims, state.preview || [], state.currentTeam);
  if (input.power > 76) return profile.rival >= 3 ? "Break the Claim" : "Takeout";
  if (input.power < 44) return "Guard";
  if (profile.own >= 3 && profile.own > profile.rival) return "Claim Draw";
  if (profile.rival >= 3) return "Break the Claim";
  return "Draw";
}
function refreshAim() {
  state.preview = predictPath(input.angle, input.power, input.curl, false, iceFnFor(state.currentTeam), state.currentTeam);
  state.power = input.power; state.curlLabel = input.curlLabel();
  if (isHumanTurn()) state.shotKind = guessShotKind();
}
function releaseShot() {
  if (state.phase !== "aim" || state.paused || state.match.phase === "matchOver") return;
  if (!isHumanTurn() && !state.aiShot) return;
  audio.ensure(); audio.release();
  const m = state.match, team = state.currentTeam;
  const stone = makeStone(team, m.thrown[0] + m.thrown[1] + 1);
  launchStone(stone, input.angle, input.power, input.curl);
  m.stones.push(stone); m.thrown[team]++; m.lastShot = state.shotKind;
  state.activeStone = stone; state.phase = "running"; state.brushTrails.push([]);
  state.guardSnapshot = m.stones.filter(s => s !== stone && s.team !== team && inFreeGuardZone(s))
    .map(s => ({ stone: s, x: s.x, y: s.y }));
  m.message = TEAMS[team].name + " release a " + state.shotKind.toLowerCase() +
    " (" + weightLabel(input.power) + ") — sweep to bend the line!";
  spawnSpray(stone.x, stone.y, 14);
}
function spawnSpray(x, y, n) {
  for (let i = 0; i < n; i++) state.particles.push({ x, y,
    vx: (Math.random() - 0.7) * 130, vy: (Math.random() - 0.5) * 130,
    r: 1.5 + Math.random() * 3, life: 0.9 });
}
function settleShot() {
  const m = state.match, stone = state.activeStone;
  audio.setRumble(0, false);
  for (const s of m.stones) {
    const out = stoneOutOfPlay(s);
    if (!s.removed && out) { s.removed = true; m.message = TEAMS[s.team].name + " stone removed — " + out; }
  }
  if (stone && !stone.removed && failsHogLine(stone)) {
    stone.removed = true; m.message = "Hogged! The stone never crossed the far hog line";
  }
  applyFreeGuardZone(stone);
  // Claimed Ice: every stone that came to rest in play claims its lane.
  for (const s of m.stones)
    if (!s.removed && !s.claimed && s.crossedHog) { stampClaim(m.claims, s); s.claimed = true; }
  state.activeStone = null; state.aiShot = null;
  if (mode() === "practice") {
    const pts = drillScore(m, stone);
    m.practiceScore += pts; m.practiceRound++;
    m.message = "Practice +" + pts + " pts (total " + m.practiceScore + ") — next challenge";
    if (pts >= 6) audio.score();
    setTimeout(() => { practiceSetup(m, m.practiceRound); beginTurn(); }, 1400);
    state.phase = "between"; return;
  }
  if (endComplete(m)) {
    const result = scoreEnd(m); state.phase = "between"; state.showBoard = true;
    if (result.count) audio.crowd();
    state.endTimer = 3.2; return;
  }
  beginTurn();
}
function applyFreeGuardZone(shooter) {
  const m = state.match, totalThrown = m.thrown[0] + m.thrown[1];
  if (!shooter || totalThrown > 5) return;
  for (const guard of state.guardSnapshot) {
    if (guard.stone.removed || Math.hypot(guard.stone.x - guard.x, guard.stone.y - guard.y) > 4) {
      guard.stone.removed = false; guard.stone.x = guard.x; guard.stone.y = guard.y;
      guard.stone.vx = guard.stone.vy = 0; guard.stone.moving = false;
      shooter.removed = true;
      m.message = "Free-guard-zone: guard restored, shooter removed";
    }
  }
}
function stepPhysics(dt) {
  const m = state.match;
  const activeIce = state.activeStone ?
    iceFor(m.claims, state.activeStone.x, state.activeStone.y, state.activeStone.team, sheet()) :
    { owner: -1, label: "" };
  state.iceOwner = activeIce.owner;
  state.iceLabel = state.phase === "running" && state.activeStone ?
    (activeIce.owner === -1 ? "Neutral ice — standard sweep" :
     activeIce.owner === state.activeStone.team ?
       "OWN CLAIMED ICE — glide −28%, owner sweep ON" :
       "RIVAL CLAIMED ICE — drag +55%, sweep DENIED") :
    "Claimed ice: own glide −28% · rival drag +55% · owner-only sweep";
  const aiSweep = state.aiShot && state.activeStone &&
    aiShouldSweep(state.activeStone, state.aiShot, activeIce.owner);
  state.sweeping = state.phase === "running" && (input.sweeping || aiSweep);
  let maxSpeed = 0;
  for (const s of m.stones) {
    const swept = state.sweeping && s === state.activeStone;
    const ice = iceFnFor(s.team)(s.x, s.y);
    if (s.moving && Math.hypot(s.vx, s.vy) > 60) s.claimed = false;
    maxSpeed = Math.max(maxSpeed, stepStone(s, dt, swept, ice));
  }
  for (let i = 0; i < m.stones.length; i++)
    for (let j = i + 1; j < m.stones.length; j++)
      if (collideStones(m.stones[i], m.stones[j], v => { audio.clack(v); spawnSpray(m.stones[j].x, m.stones[j].y, 8); }))
        state.sweeping = state.sweeping;
  if (state.sweeping && state.activeStone) {
    const trail = state.brushTrails[state.brushTrails.length - 1];
    const s = state.activeStone;
    trail.push({ x: s.x + 34, y: s.y });
    if (trail.length > 160) trail.shift();
    if (Math.random() < 0.35) { audio.brush(); spawnSpray(s.x + 30, s.y, 2); }
  }
  audio.setRumble(maxSpeed, state.sweeping);
  if (state.phase === "running" && m.stones.every(s => !s.moving)) settleShot();
}
function togglePause() {
  state.paused = !state.paused;
  document.getElementById("pauseBtn").textContent = state.paused ? "Resume" : "Pause";
  document.getElementById("banner").textContent = state.paused ? "PAUSED" : "";
}
function toggleMute() {
  audio.ensure();
  document.getElementById("muteBtn").textContent = audio.toggleMute() ? "Sound Off" : "Sound On";
}
let last = performance.now();
function frame(now) {
  const rawDt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!state.paused) {
    input.update(rawDt);
    if (state.phase === "aim") {
      refreshAim();
      if (!isHumanTurn() && state.aiShot) {
        state.aiTimer -= rawDt;
        if (state.aiTimer <= 0) releaseShot();
      }
    }
    if (state.phase === "running") {
      const steps = state.speed * 2;
      for (let i = 0; i < steps; i++) stepPhysics(rawDt / 2);
    }
    if (state.phase === "between" && state.showBoard) {
      state.endTimer -= rawDt;
      if (state.endTimer <= 0) {
        state.showBoard = false;
        const next = advanceEnd(state.match);
        if (next !== "over") { state.brushTrails = []; beginTurn(); }
        else { state.phase = "over"; audio.crowd();
          if (mode() === "ai" && state.match.winner === 0 && state.cupStage < 3) {
            state.cupStage++;
            state.match.message += " — advance to the " + CUP_STAGES[state.cupStage];
          } }
      }
    }
    for (const p of state.particles) { p.x += p.vx * rawDt; p.y += p.vy * rawDt; p.life -= rawDt; }
    state.particles = state.particles.filter(p => p.life > 0);
  }
  state.mode = mode(); state.sheetName = sheet().name; state.skipName = skip().name;
  state.cupLabel = CUP_STAGES[Math.min(state.cupStage, 3)];
  state.modeLabel = state.cupLabel + " · " + sheet().name + " (" + sheet().note + ") · vs " +
    skip().name + " (" + skip().style + ") · " + state.match.totalEnds + " ends" +
    (mode() === "practice" ? " · Drill pts " + state.match.practiceScore : "");
  drawRink(ctx, state, now);
  requestAnimationFrame(frame);
}
document.getElementById("newMatch").onclick = newMatch;
document.getElementById("pauseBtn").onclick = togglePause;
document.getElementById("muteBtn").onclick = toggleMute;
document.getElementById("speedBtn").onclick = e => {
  state.speed = state.speed >= 3 ? 1 : state.speed + 1;
  e.target.textContent = "Speed " + state.speed + "×";
};
for (const id of ["mode", "ends", "difficulty", "sheet", "skip"])
  document.getElementById(id).onchange = newMatch;
// Screenshot / demo presets: ?shot=1..4 renders a real mid-game scene.
const shotParam = new URLSearchParams(location.search).get("shot");
if (shotParam) {
  document.body.classList.add("shot");
  const kind = Number(shotParam);
  const runner = showcaseScene(state.match, kind);
  state.currentTeam = 0; state.phase = kind === 2 ? "running" : "aim";
  state.activeStone = runner; state.sweeping = kind === 2; input.sweeping = kind === 2;
  if (kind === 3) { document.getElementById("mode").value = "practice";
    document.getElementById("sheet").value = "1"; state.mode = "practice"; }
  if (kind === 4) state.cupStage = 2;
  state.brushTrails = [[{x:400,y:368},{x:540,y:352},{x:680,y:334},{x:800,y:308},{x:900,y:292}],
                       [{x:860,y:238},{x:940,y:240},{x:1012,y:258}],
                       [{x:520,y:196},{x:660,y:206},{x:790,y:228}]];
  input.power = kind === 3 ? 44 : 54; input.curl = 1.0; input.angle = kind === 3 ? -0.07 : 0.01;
  state.shotKind = kind === 2 ? "Claim Draw" : kind === 3 ? "Claim Draw" : "Draw";
  if (kind === 4) { state.phase = "over"; state.showBoard = true; }
  refreshAim();
} else newMatch();
requestAnimationFrame(frame);
export { state, releaseShot, newMatch };
