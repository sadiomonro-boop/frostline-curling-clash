import { clamp } from "./config.js";
// Keyboard + mouse shot controls: aim, weight, curl, release, sweep.
export class ShotInput {
  constructor(canvas, hooks) {
    this.canvas = canvas; this.hooks = hooks;
    this.angle = 0; this.power = 54; this.curl = 0.8;
    this.sweeping = false; this.mouseDown = false; this.keys = new Set();
    canvas.addEventListener("pointermove", e => this.onMove(e));
    canvas.addEventListener("pointerdown", e => { this.mouseDown = true; this.onMove(e); hooks.onFirstTouch(); });
    window.addEventListener("pointerup", () => { this.mouseDown = false; });
    window.addEventListener("keydown", e => this.onKey(e, true));
    window.addEventListener("keyup", e => this.onKey(e, false));
  }
  canvasPoint(e) {
    const r = this.canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * this.canvas.width / r.width,
             y: (e.clientY - r.top) * this.canvas.height / r.height };
  }
  onMove(e) {
    const p = this.canvasPoint(e);
    if (this.hooks.canAim()) this.angle = clamp(Math.atan2(p.y - 280, Math.max(60, p.x - 150)), -0.32, 0.32);
    this.pointer = p;
  }
  onKey(e, down) {
    const k = e.key.toLowerCase();
    if (down) this.keys.add(k); else this.keys.delete(k);
    if (!down) return;
    if (k === " " || k === "enter") { e.preventDefault(); this.hooks.onRelease(); }
    if (k === "p") this.hooks.onPause();
    if (k === "m") this.hooks.onMute();
    if (k === "r") this.hooks.onRestart();
  }
  update(dt) {
    if (this.keys.has("arrowleft") || this.keys.has("a")) this.angle -= 0.22 * dt;
    if (this.keys.has("arrowright") || this.keys.has("d")) this.angle += 0.22 * dt;
    if (this.keys.has("w") || this.keys.has("arrowup")) this.power += 34 * dt;
    if (this.keys.has("s") || this.keys.has("arrowdown")) this.power -= 34 * dt;
    if (this.keys.has("q")) this.curl -= 1.7 * dt;
    if (this.keys.has("e")) this.curl += 1.7 * dt;
    this.angle = clamp(this.angle, -0.32, 0.32);
    this.power = clamp(this.power, 8, 100);
    this.curl = clamp(this.curl, -1.6, 1.6);
    this.sweeping = this.mouseDown || this.keys.has("shift");
  }
  resetAim() { this.angle = 0; this.power = 54; this.curl = 0.8; }
  curlLabel() {
    if (this.curl > 0.25) return "In-turn ↷ " + this.curl.toFixed(1);
    if (this.curl < -0.25) return "Out-turn ↶ " + Math.abs(this.curl).toFixed(1);
    return "Straight";
  }
}
