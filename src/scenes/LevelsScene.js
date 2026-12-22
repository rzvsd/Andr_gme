import { levelResult, loadProgress, nextLevel, saveProgress } from "../config/progress.js";
import { CHAPTER, KINDS, LEVEL_MAX, levelForPlayer, levelNews, levelSetup, rivalCreatures } from "../config/levels.js";
import { WEAPONS, weaponName } from "../tower/towerData.js";
import { getMap, placeArms } from "../tower/towerMaps.js";
import { BACK_RECT, ScreenBase, glass, panel, rect } from "../ui/uiKit.js";
import { flames, kindGlyph } from "../ui/levelGlyphs.js";
import { CARD_COLORS, COLORS, DESIGN_BOX, GRID, HIT, MOTION, RADII, TYPE, colX, span } from "../theme/tokens.js";
import { chevron } from "./LockerScene.js";

// The level ladder (harness/design/level-ladder.md): one path of lanterns that goes on without end. A level beaten is
// a lit lantern with 1 to 3 flames. The path scrolls sideways; the screen opens at the next level. A tap picks a level;
// the panel under the path shows its map, what is new in it, its weapons and its rivals, and PLAY starts it. Levels
// after the next one can be looked at, not played. Only the lanterns in view are made, so level 10000 costs no more
// than level 1.

const STRIP = rect(0, 82, DESIGN_BOX.width, 152); // where a drag scrolls the path
const PITCH = 88;
const MID_Y = 148;
const WAVE = 18;
const NODE_R = 28;
const CHAMPION_R = 34;
const CENTRE = DESIGN_BOX.width / 2;
const AHEAD = 100; // levels after the next one that can be looked at
const DRAG_PX = 8; // a finger that moves this far scrolls and taps nothing
const FRICTION = 3.2; // per second: how fast a flick dies out
const GLIDE = 3000 / MOTION.baseMs; // per second: the path is at 95% of its way after baseMs
const RIVALS = { x: [584, 577], rig: [84, 60], gap: 50, feetY: 368 }; // for one and for two
const ARM_LINE = 16; // pitch of the weapon lines
const ARM_DOT = 11; // the coloured dot before a weapon and its gap

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export function buildLevelsLayout() {
  const pagerX = 436;
  return {
    back: BACK_RECT,
    title: { x: 184, y: (GRID.bandTop + GRID.bandBottom) / 2 }, // as on Settings
    pager: { prev: rect(pagerX, GRID.bandTop, HIT.touch, HIT.touch), next: rect(pagerX + 152, GRID.bandTop, HIT.touch, HIT.touch) },
    now: rect(colX(9), GRID.bandTop, span(3), HIT.touch), // back to the next level
    strip: STRIP,
    panel: rect(GRID.left, 244, span(9), 140),
    plan: rect(GRID.left + 12, 256, 164, 116),
    text: { x: 240, width: 282, y: 265 },
    play: rect(colX(9), GRID.bottom - HIT.hero, span(3), HIT.hero),
  };
}

// The place of level n on the path at a scroll position. scroll is the path length at the middle of the screen.
export function nodeAt(n, scroll) {
  const r = n % CHAPTER === 0 ? CHAMPION_R : NODE_R;
  return { x: CENTRE + (n - 1) * PITCH - scroll, y: MID_Y + WAVE * Math.sin(n * 1.15), r };
}

export class LevelsScene extends ScreenBase {
  constructor() {
    super();
    this.box = buildLevelsLayout();
    this.onKeyDown = (event) => {
      if (event.repeat && !event.code.startsWith("Arrow")) return;
      if (event.code === "ArrowLeft" || event.code === "ArrowRight") this.pick(this.picked + (event.code === "ArrowLeft" ? -1 : 1));
      else if (event.code === "Tab") this.moveFocus(event.shiftKey ? -1 : 1);
      else if (event.code === "Enter" || event.code === "Space") {
        if (!this.pressFocused(this.game) && !this.focusId) this.play(this.game); // a focused button can be turned off
      } else return;
      event.preventDefault?.();
    };
  }

  // payload: { level: n } opens the path at that level, else it opens at the next one.
  onEnter(game, transition) {
    this.enterBase(game);
    this.progress = loadProgress();
    this.next = nextLevel(this.progress);
    this.last = Math.min(LEVEL_MAX, this.next + AHEAD);
    this.drag = null;
    this.speed = 0; // design px per second, after a flick
    this.goal = null; // where the path glides to
    this.pick(Number(transition?.payload?.level) || this.next);
    this.scroll = this.goal;
    this.goal = null;
    this.layout();
    window.addEventListener("keydown", this.onKeyDown);
  }

  onExit() {
    window.removeEventListener("keydown", this.onKeyDown);
    this.exitBase();
  }

  // Shows level n in the panel and glides the path to it.
  pick(n) {
    this.picked = clamp(Math.round(n), 1, this.last);
    this.level = levelForPlayer(this.progress, this.picked);
    this.speed = 0;
    this.goal = (this.picked - 1) * PITCH;
    this.layout();
  }

  get open() {
    return this.picked <= this.next;
  }

  play(game) {
    if (!this.open) return;
    if (this.progress.playMode !== "levels") saveProgress({ ...loadProgress(), playMode: "levels" });
    game?.switchScene?.("versus", { level: this.picked });
  }

  // The first level of the chapter in the middle of the screen, or of the one the path glides to.
  chapterStart() {
    return Math.floor(clamp(Math.round((this.goal ?? this.scroll ?? 0) / PITCH), 0, this.last - 1) / CHAPTER) * CHAPTER + 1;
  }

  // The lanterns in view, left to right.
  visible() {
    const from = Math.max(1, Math.floor((this.scroll - CENTRE - CHAMPION_R) / PITCH) + 1);
    const nodes = [];
    for (let n = from; n <= this.last; n += 1) {
      const node = nodeAt(n, this.scroll);
      if (node.x - node.r > DESIGN_BOX.width) break;
      nodes.push({ n, ...node });
    }
    return nodes;
  }

  layout() {
    const { box } = this;
    this.nodes = this.scroll == null ? [] : this.visible();
    const start = this.chapterStart();
    this.controls = [
      { id: "back", touch: box.back, onPress: (g) => g?.switchScene?.("menu") },
      { id: "prev", touch: box.pager.prev, disabled: start === 1, onPress: () => this.pick(start - CHAPTER) },
      { id: "next", touch: box.pager.next, disabled: start + CHAPTER > this.last, onPress: () => this.pick(start + CHAPTER) },
      { id: "now", touch: box.now, disabled: this.picked === this.next && this.nodes.some((node) => node.n === this.next), onPress: () => this.pick(this.next) },
      { id: "play", kind: "primary", touch: box.play, disabled: !this.open, onPress: (g) => this.play(g) },
      ...this.nodes
        .filter((node) => node.x > HIT.min / 2 && node.x < DESIGN_BOX.width - HIT.min / 2)
        .map(({ n, x, y, r }) => ({ id: `level:${n}`, rect: rect(x - r, y - r, r * 2, r * 2), onPress: () => this.pick(n) })),
    ];
  }

  // ---------- scrolling ----------
  handlePointerDown(pointer) {
    const p = this.toDesign(pointer);
    this.drag = p.y >= STRIP.y && p.y <= STRIP.y + STRIP.height
      ? { id: pointer.id, x: p.x, scroll: this.scroll, moved: false, lastX: p.x, lastMs: nowMs(), speed: 0 }
      : null;
    if (this.drag && this.speed) { // a finger on a moving path stops it
      this.speed = 0;
      this.drag.moved = true;
      return true;
    }
    return super.handlePointerDown(pointer);
  }

  handlePointerMove(pointer) {
    const d = this.drag;
    if (!d || d.id !== pointer.id) return super.handlePointerMove(pointer);
    const p = this.toDesign(pointer);
    if (!d.moved && Math.abs(p.x - d.x) >= DRAG_PX) {
      d.moved = true;
      if (this.goal != null) d.scroll = this.scroll + p.x - d.x; // the path was gliding: go on from where it is now
      super.handlePointerCancel(pointer);
    }
    if (!d.moved) return true;
    this.goal = null;
    const now = nowMs();
    const dt = Math.max(1, now - d.lastMs) / 1000;
    d.speed = d.speed * 0.6 + ((d.lastX - p.x) / dt) * 0.4;
    d.lastX = p.x;
    d.lastMs = now;
    this.scroll = clamp(d.scroll + d.x - p.x, 0, (this.last - 1) * PITCH);
    this.layout();
    return true;
  }

  handlePointerUp(pointer, game) {
    const d = this.drag?.id === pointer.id ? this.drag : null;
    if (!d) return super.handlePointerUp(pointer, game);
    this.drag = null;
    if (!d.moved) return super.handlePointerUp(pointer, game);
    this.speed = nowMs() - d.lastMs < 80 && !this.reduceFlashing ? clamp(d.speed, -5000, 5000) : 0;
    return true;
  }

  handlePointerCancel(pointer) {
    if (this.drag?.id === pointer.id) this.drag = null;
    return super.handlePointerCancel(pointer);
  }

  update(dt) {
    const s = Math.max(0, Number(dt) || 0);
    this.tickPress(s);
    const before = this.scroll;
    if (this.goal != null) {
      const off = this.goal - this.scroll;
      this.scroll = this.reduceFlashing || Math.abs(off) < 0.5 ? this.goal : this.scroll + off * Math.min(1, s * GLIDE);
      if (this.scroll === this.goal) this.goal = null;
    } else if (this.speed) {
      this.scroll = clamp(this.scroll + this.speed * s, 0, (this.last - 1) * PITCH);
      this.speed *= Math.exp(-FRICTION * s);
      if (Math.abs(this.speed) < 12 || this.scroll === before) this.speed = 0;
    }
    if (this.scroll !== before) this.layout();
  }

  // ---------- drawing ----------
  render(ctx, _alpha, game) {
    const { box, level } = this;
    const c = (id) => this.controls.find((x) => x.id === id);
    this.beginScreen(ctx, { map: level.map });

    this.backButton(ctx, c("back"));
    const w = this.kitLabel(ctx, "LEVELS", box.title.x, box.title.y, { size: TYPE.d2, role: "display" });
    this.kitLabel(ctx, `${this.next - 1} WON`, box.title.x + w + 16, box.title.y, { size: TYPE.t1, color: COLORS.muted });
    const start = this.chapterStart();
    for (const [id, dir] of [["prev", -1], ["next", 1]]) {
      if (!c(id).disabled) this.tile(ctx, c(id), (r) => chevron(ctx, r.x + r.width / 2, r.y + r.height / 2, dir));
    }
    const { prev, next } = box.pager;
    this.kitLabel(ctx, `${start}\u2013${start + CHAPTER - 1}`, (prev.x + next.x + next.width) / 2, box.title.y, { align: "center" });
    if (!c("now").disabled) this.secondary(ctx, c("now"), `TO LEVEL ${this.next}`);

    this.drawPath(ctx);
    glass(ctx, box.panel, { stroke: COLORS.line, radius: RADII.panel });
    this.drawPlan(ctx, box.plan, level);
    this.drawText(ctx, level);
    if (this.open) this.primary(ctx, c("play"), "PLAY", { sub: `LEVEL ${level.n}`, hero: true });
    else {
      glass(ctx, box.play, { stroke: COLORS.line });
      const cx = box.play.x + box.play.width / 2;
      this.kitLine(ctx, [{ glyph: "lock" }, { text: "LOCKED", size: TYPE.t1 }], cx, box.play.y + 34, { align: "center", color: COLORS.muted, owner: box.play });
      this.kitLabel(ctx, `WIN LEVEL ${this.next} FIRST`, cx, box.play.y + 58, { align: "center", color: COLORS.muted, owner: box.play });
    }
    this.endBox(ctx);

    // The rivals stand in the panel; behind a lock they stay in the dark.
    const heroes = rivalCreatures(level, this.progress.equipped.hero);
    const two = heroes.length - 1;
    this.renderHeroes(game, RIVALS.rig[two], heroes.map((heroId, i) => ({
      slot: `levels-${i}`, heroId, x: RIVALS.x[two] + (i - two / 2) * RIVALS.gap, feetY: RIVALS.feetY, facing: -1, rim: COLORS.p2, dim: this.open ? 1 : 0.25,
    })));
  }

  drawPath(ctx) {
    const { nodes, next } = this;
    ctx.save();
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    for (let i = 0; i < nodes.length; i += 1) {
      const a = nodes[i];
      if (a.n === this.last) break;
      const b = nodeAt(a.n + 1, this.scroll); // also when it is out of view
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.bezierCurveTo(a.x + PITCH / 2, a.y, b.x - PITCH / 2, b.y, b.x, b.y);
      ctx.strokeStyle = a.n < next ? CARD_COLORS.frame : COLORS.lineStrong;
      ctx.setLineDash(a.n < next ? [] : [2, 9]);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
    for (const node of nodes) this.drawNode(ctx, node);
  }

  drawNode(ctx, { n, x, y, r }) {
    const { progress, next } = this;
    const lit = n < next;
    const now = n === next;
    const kind = levelForPlayer(progress, n).kind;
    this.withPress(ctx, { id: `level:${n}`, rect: rect(x - r, y - r, r * 2, r * 2) }, () => {
      const disc = (radius, fill, stroke, width) => {
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fill();
        }
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = width;
          ctx.stroke();
        }
      };
      disc(r, COLORS.dialog); // the path does not show through
      if (lit) disc(r, CARD_COLORS.soft, CARD_COLORS.edge, 2);
      else if (now) disc(r, COLORS.surface3, COLORS.text, 2.5);
      else disc(r, COLORS.surface, COLORS.lineStrong, 1.5);
      if (n === this.picked) disc(r + 5, null, COLORS.accent, 2.5);
      const color = lit ? CARD_COLORS.edge : now ? COLORS.text : COLORS.muted;
      kindGlyph(ctx, kind, x, y - 10, 8, color);
      this.kitLabel(ctx, String(n), x, y + 11, { size: n < 1000 ? TYPE.t1 : TYPE.t2, role: "display", color: lit || now ? COLORS.text : COLORS.muted, align: "center", kind: "node" });
    });
    if (lit) flames(ctx, x, y + r + 14, levelResult(progress, n), CARD_COLORS.edge, COLORS.dim);
  }

  // The plan of the map: floors, ladders, crates, and each weapon place in the colour of its weapon.
  drawPlan(ctx, r, level) {
    const map = getMap(level.map);
    panel(ctx, r, { fill: COLORS.scrim, stroke: COLORS.line, radius: RADII.control });
    const px = (x) => r.x + 8 + ((x + map.half) / (map.half * 2)) * (r.width - 16);
    const py = (y) => r.y + r.height - 9 - (y / map.top) * (r.height - 16);
    const lines = (color, width, draw) => {
      ctx.beginPath();
      draw();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    };
    lines(COLORS.lineStrong, 1, () => {
      for (const l of map.ladders) {
        ctx.moveTo(px(l.x), py(l.y0));
        ctx.lineTo(px(l.x), py(l.y1));
      }
    });
    lines(COLORS.structure, 1.6, () => {
      for (const f of map.floors) {
        ctx.moveTo(px(f.x0), py(f.y));
        ctx.lineTo(px(f.x1), py(f.y));
      }
    });
    ctx.fillStyle = COLORS.dim;
    for (const b of map.crates) ctx.fillRect(px(b.x) - 1.5, py(b.y) - 3 * b.stack, 3, 3 * b.stack);
    for (const p of placeArms(map, level.arms, level.spots)) {
      ctx.beginPath();
      ctx.arc(px(p.x), py(p.y) - 3, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = WEAPONS[p.weapon].color;
      ctx.fill();
    }
  }

  drawText(ctx, level) {
    const { x, y, width } = this.box.text;
    const owner = this.box.panel;
    const w = this.kitLabel(ctx, `LEVEL ${level.n}`, x, y, { size: TYPE.d2, role: "display", owner });
    kindGlyph(ctx, level.kind, x + w + 22, y, 8, CARD_COLORS.edge);
    this.kitLabel(ctx, KINDS[level.kind], x + w + 40, y + 1, { size: TYPE.t1, color: CARD_COLORS.edge, owner });
    this.kitLabel(ctx, levelNews(level), x, y + 26, { size: TYPE.t1, owner });
    this.kitLabel(ctx, levelSetup(level), x, y + 45, { color: COLORS.muted, owner });
    // The weapons, the new ones first and bright, each with the colour of its places on the plan.
    let [at, line] = [x, 0];
    for (const id of level.arms) {
      const name = weaponName(id, level.marks[id]);
      const need = this.measureLabel(ctx, name) + ARM_DOT;
      if (at > x && at + need > x + width) [at, line] = [x, line + 1];
      const rowY = y + 65 + line * ARM_LINE;
      ctx.beginPath();
      ctx.arc(at + 3, rowY, 3, 0, Math.PI * 2);
      ctx.fillStyle = WEAPONS[id].color;
      ctx.fill();
      this.kitLabel(ctx, name, at + ARM_DOT, rowY, { color: level.news.includes(id) || level.only === id ? COLORS.text : COLORS.muted, owner });
      at += need + ARM_DOT;
    }
  }
}
