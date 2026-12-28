import { ScreenBase, rect } from "../ui/uiKit.js";
import { SMILE_WORDS } from "../ui/storyWords.js";
import { levelFor, levelRank } from "../config/levels.js";
import { loadProgress, recordMatch, saveProgress } from "../config/progress.js";
import { LAST_MEMORY, SMILE_LEVEL } from "../story/memories.js";
import { COLORS, GRID, TYPE } from "../theme/tokens.js";
import { SMILE_TIME, STORY_COLORS, glowOf } from "../theme/storyTokens.js";

// LIGHTS OUT! Level 108, the first smile: the opening film seen from the other side. The player is Hush, behind the glass
// of the lamp. Somebody small and violet comes to look. There is one button: SMILE. The first smile is too much and he
// runs; the second is better; at the third he smiles back. Nobody can lose here.
//
// payload: { level: 108 }. PLAY on level 108 leads here (config/introGate.js specialScene). Registered as "story_smile".

const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
const unit = (t) => Math.min(1, Math.max(0, t));
const ease = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;

export const SMILE_LAYOUT = Object.freeze({
  glass: Object.freeze({ x: 360, y: 160, r: 148 }),
  face: Object.freeze({ x: 236, y: 160 }), // where his own face lies on the glass
  near: Object.freeze([540, 490, 430]), // how close the visitor dares to come, visit by visit
  away: 900,
  feetY: 280,
  rig: 176,
  line: Object.freeze({ x: 330, y: 344 }),
  play: rect(GRID.right - 176, 304, 176, 80),
});

// The state `ms` into a phase: { x: where the visitor stands, grin: how wide Hush smiles (0..1), back: he smiles back,
// done: the phase is over }. visit 0..2. phase: "come" (he walks up), "wait" (for the button), "smile".
export function smileAt(phase, ms, visit, { reduce = false } = {}) {
  const T = SMILE_TIME, L = SMILE_LAYOUT, near = L.near[visit], last = visit === L.near.length - 1;
  if (phase === "come") return { x: mix(L.away, near, ease(unit(ms / T.comeMs))), grin: 0, back: false, done: ms >= T.comeMs };
  if (phase === "wait") return { x: near, grin: 0, back: false, done: false };
  const grin = (reduce ? 1 : ease(unit(ms / T.grinMs))) * T.grins[visit];
  if (last) return { x: near, grin, back: ms > T.backMs, done: ms > T.lastMs };
  const run = ease(unit((ms - T.stareMs) / T.runMs));
  return { x: mix(near, L.away, run), grin: grin * (1 - unit((ms - T.stareMs) / T.runMs)), back: false, done: ms > T.stareMs + T.runMs };
}

export class StorySmileScene extends ScreenBase {
  sceneName = "story_smile";

  constructor() {
    super();
    this.onKeyDown = (event) => {
      if (event.repeat || (event.code !== "Enter" && event.code !== "Space")) return;
      this.press(this.game);
      event.preventDefault?.();
    };
  }

  onEnter(game, transition) {
    this.enterBase(game, transition);
    Object.assign(this, { visit: 0, phase: "come", phaseMs: null, won: false, smiledBack: false });
    this.controls = [{ id: "smile", kind: "primary", touch: SMILE_LAYOUT.play, sound: "confirm", haptic: "none", onPress: (g) => this.press(g) }];
    globalThis.window?.addEventListener("keydown", this.onKeyDown);
  }

  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
    this.exitBase();
  }

  onBack(game) {
    this.go(game ?? this.game, "menu");
    return true;
  }

  toPhase(phase) {
    this.phase = phase;
    this.phaseMs = nowMs();
  }

  // The one button: SMILE, and NEXT once he has smiled back.
  press(game) {
    if (this.won) return this.go(game, "versus", { level: Math.min(LAST_MEMORY, SMILE_LEVEL + 1) });
    if (this.phase !== "wait") return false;
    this.toPhase("smile");
    game?.eventBus?.emit("tower:sfx", { name: "glitch" });
    return true;
  }

  // The level counts as every other one: three smiles to none.
  win() {
    if (this.won) return;
    this.won = true;
    const level = levelFor(SMILE_LEVEL);
    const { state } = recordMatch(loadProgress(), { won: true, playerScore: 3, botScore: 0, rounds: [true, true, true], map: level.map, level: { n: SMILE_LEVEL, rank: levelRank(level) } });
    saveProgress(state);
  }

  update(dt) {
    this.tickPress(dt);
    if (this.phaseMs == null) return;
    const s = smileAt(this.phase, nowMs() - this.phaseMs, this.visit, { reduce: this.reduceFlashing });
    if (this.phase === "smile" && s.back && !this.smiledBack) {
      this.smiledBack = true;
      this.game?.eventBus?.emit("tower:sfx", { name: "upgrade" });
    }
    if (!s.done) return;
    if (this.phase === "come") this.toPhase("wait");
    else if (this.visit < SMILE_LAYOUT.near.length - 1) {
      this.visit += 1;
      this.toPhase("come");
    } else this.win();
  }

  render(ctx, _alpha, game) {
    const now = nowMs(), L = SMILE_LAYOUT, reduce = this.reduceFlashing;
    this.phaseMs ??= now;
    const ms = now - this.phaseMs;
    const s = smileAt(this.phase, ms, this.visit, { reduce });
    this.beginScreen(ctx, { veil: 0.97 });
    this.drawGlass(ctx);
    this.drawFace(ctx, s.grin, reduce ? 0 : now);
    const line = this.won ? SMILE_WORDS.after : this.phase === "smile" ? SMILE_WORDS.smiled[this.visit] : SMILE_WORDS.comes[this.visit];
    this.kitLabel(ctx, line, L.line.x, L.line.y, { size: TYPE.d2, role: "body", color: STORY_COLORS.hush, align: "center", fit: 580 });
    if (this.phase === "wait" || this.won) this.primary(ctx, this.controls[0], this.won ? SMILE_WORDS.next : SMILE_WORDS.button);
    this.endBox(ctx);
    const step = this.phase === "wait" || s.back ? 0 : Math.abs(Math.sin(ms / 130)) * (reduce ? 0 : 5);
    const runs = this.phase === "smile" && !s.back && s.x > L.near[this.visit] + 2;
    this.renderHeroes(game, L.rig, s.x > 840 ? [] : [{
      slot: "smile-gulp", heroId: "gulp1", x: s.x, feetY: L.feetY - step - (s.back && !reduce ? Math.abs(Math.sin(ms / 190)) * 10 : 0), facing: runs ? 1 : -1, arm: null,
      rim: s.back ? COLORS.accent : COLORS.text, mood: s.back ? "win" : undefined,
    }]);
  }

  // The round glass, seen from inside: bright night out there, dark brass around it.
  drawGlass(ctx) {
    const { x, y, r } = SMILE_LAYOUT.glass;
    ctx.save();
    const out = ctx.createRadialGradient(x + 150, y + 90, 10, x + 80, y + 40, 330); // his lamp lights the platform outside
    out.addColorStop(0, STORY_COLORS.gulpDeep);
    out.addColorStop(0.55, STORY_COLORS.skyLow);
    out.addColorStop(1, STORY_COLORS.skyTop);
    ctx.beginPath();
    ctx.ellipse(x + 40, y, r * 2.1, r, 0, 0, Math.PI * 2);
    ctx.fillStyle = out;
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (let i = 0; i < 26; i += 1) { // stars, always the same ones: he has counted them
      ctx.fillStyle = i % 5 ? STORY_COLORS.stoneEdge : STORY_COLORS.lamp;
      ctx.beginPath();
      ctx.arc(x - 240 + ((i * 97) % 560), y - r + ((i * 53) % 190), i % 5 ? 1.1 : 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = STORY_COLORS.stoneLit; // the floor out there
    ctx.fillRect(x - 320, SMILE_LAYOUT.feetY - 4, 720, 80);
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(x + 40, y, r * 2.1, r, 0, 0, Math.PI * 2);
    ctx.lineWidth = 14;
    ctx.strokeStyle = STORY_COLORS.brassDeep;
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = STORY_COLORS.brass;
    ctx.stroke();
    ctx.restore();
  }

  // His own face on the glass: two eyes, and the smile he learns.
  drawFace(ctx, grin, t) {
    const { x, y } = SMILE_LAYOUT.face;
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.45 * grin;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 120);
    g.addColorStop(0, glowOf(STORY_COLORS.hush).soft);
    g.addColorStop(1, glowOf(STORY_COLORS.hush).edge);
    ctx.fillStyle = g;
    ctx.fillRect(x - 120, y - 120, 240, 240);
    ctx.fillStyle = STORY_COLORS.hush;
    const blink = t && t % 4200 < 130 ? 0.15 : 1;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(x + side * 30, y - 26, 11, 15 * blink, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const w = 24 + 46 * grin, h = 2 + 44 * grin;
    ctx.beginPath();
    ctx.moveTo(x - w, y + 18);
    ctx.quadraticCurveTo(x, y + 18 + h * 0.35, x + w, y + 18);
    ctx.quadraticCurveTo(x, y + 20 + h * 2, x - w, y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
