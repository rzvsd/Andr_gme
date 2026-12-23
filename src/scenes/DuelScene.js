import { BOT_RANKS, equip, isUnlocked, itemKey, loadProgress, roadStep, saveProgress } from "../config/progress.js";
import { seeLeaves } from "../config/marks.js";
import { playPayload } from "../config/levels.js";
import { MAP_IDS } from "../tower/towerMaps.js";
import { BACK_RECT, ScreenBase, glass, rect } from "../ui/uiKit.js";
import { mapPicture } from "../ui/menuWorld.js";
import { itemName } from "../ui/itemNames.js";
import { COLORS, GRID, HIT, RADII, TYPE, span, colX } from "../theme/tokens.js";

// The free duel: three maps as three large pictures. A tap picks one, PLAY starts a match on it against a robot of the
// player's own rank. The second tab of MAP, beside the islands.

const LINES = Object.freeze({
  tower: "ROOFS UNDER THE MOON",
  warehouse: "BOXES, CRANES AND A FAN",
  spire: "A CLOCK TOWER, VERY HIGH",
});

export function buildDuelLayout() {
  const gap = 14;
  const lineY = GRID.bottom - HIT.primary;
  const width = (GRID.right - GRID.left - gap * (MAP_IDS.length - 1)) / MAP_IDS.length;
  return {
    back: BACK_RECT,
    maps: MAP_IDS.map((id, i) => ({ id, rect: rect(GRID.left + i * (width + gap), 88, width, lineY - 12 - 88) })),
    rival: { x: GRID.left, y: lineY + HIT.primary / 2 },
    play: rect(colX(8), lineY, span(4), HIT.primary),
  };
}

export class DuelScene extends ScreenBase {
  sceneName = "duel";

  constructor() {
    super();
    this.box = buildDuelLayout();
    this.onKeyDown = (event) => {
      if (event.repeat) return;
      if (event.code === "Tab" || event.code.startsWith("Arrow")) this.moveFocus((event.code === "Tab" && event.shiftKey) || event.code === "ArrowLeft" || event.code === "ArrowUp" ? -1 : 1);
      else if (event.code === "Enter" || event.code === "Space") {
        if (!this.pressFocused(this.game)) this.play(this.game);
      } else return;
      event.preventDefault?.();
    };
  }

  onEnter(game, transition) {
    this.enterBase(game, transition);
    this.progress = loadProgress();
    this.controls = [
      { id: "back", touch: this.box.back, onPress: (g) => this.goBack(g) },
      ...this.sectionTabs(),
      ...this.box.maps.map((m) => ({ id: `map:${m.id}`, touch: m.rect, mapId: m.id, locked: !isUnlocked(this.progress, "map", m.id), onPress: () => this.pickMap(m.id) })),
      { id: "play", kind: "primary", touch: this.box.play, onPress: (g) => this.play(g) },
    ];
    this.byId = new Map(this.controls.map((c) => [c.id, c]));
    globalThis.window?.addEventListener("keydown", this.onKeyDown);
  }

  // The maps on this page have been seen, when it stood long enough (lookAt): an open one loses its dot, a locked one keeps its mark for later.
  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
    const p = loadProgress();
    const seen = this.looked.has("duel") ? seeLeaves(p, this.box.maps.map((m) => itemKey("map", m.id))) : p;
    if (seen !== p) saveProgress(seen);
    this.exitBase();
  }

  pickMap(id) {
    if (!isUnlocked(this.progress, "map", id)) return;
    this.progress = saveProgress(equip(loadProgress(), "map", id));
    this.map = id;
  }

  play(game) {
    this.progress = saveProgress({ ...loadProgress(), playMode: "duel" });
    this.go(game, "versus", playPayload(this.progress));
  }

  update(dt) {
    this.tickPress(dt);
  }

  render(ctx, _alpha, game) {
    const { box, progress: p } = this;
    const c = (id) => this.byId.get(id);
    const px = this.transform.scale * (Number(game?.dpr) || 1);
    this.beginScreen(ctx, {});
    this.backButton(ctx, c("back"));
    this.lookAt("duel");
    for (const t of this.controls.filter((k) => k.word)) this.chip(ctx, t, t.word, { selected: t.selected });
    for (const m of box.maps) this.drawMap(ctx, c(`map:${m.id}`), m.id, px);
    const { x, y } = box.rival;
    this.kitLabel(ctx, `VS ${BOT_RANKS[p.botRank] ?? BOT_RANKS[0]}`, x, y - 11, { size: TYPE.d2, role: "display" });
    this.kitLabel(ctx, "FIRST TO 3 · WIN AND THE ROBOT GETS STRONGER", x, y + 14, { color: COLORS.muted });
    this.primary(ctx, c("play"), "PLAY", { sub: itemName("map", p.equipped.map) });
    this.endBox(ctx);
    this.renderHeroes(game, 100, []);
  }

  drawMap(ctx, ctl, id, px) {
    const on = this.progress.equipped.map === id;
    this.kitPress(ctx, ctl, (r, st) => {
      const image = this.cached(`map:${id}@${px}`, () => mapPicture(id, r.width, r.height, px));
      glass(ctx, r, { stroke: st.lockFlash ? COLORS.text : COLORS.lineStrong });
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(r.x + 1, r.y + 1, r.width - 2, r.height - 2, RADII.control - 1);
      ctx.clip();
      ctx.globalAlpha *= ctl.locked ? 0.35 : 1;
      if (image) ctx.drawImage(image, r.x, r.y, r.width, r.height);
      ctx.globalAlpha = 1;
      ctx.fillStyle = COLORS.scrim;
      ctx.fillRect(r.x, r.y + r.height - 50, r.width, 50);
      ctx.restore();
      if (on) {
        ctx.beginPath();
        ctx.roundRect(r.x, r.y, r.width, r.height, RADII.control);
        ctx.strokeStyle = COLORS.accent;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      this.highlight(ctx, r, st.pressed);
      const o = { kind: "chip", owner: r };
      this.kitLabel(ctx, itemName("map", id), r.x + 14, r.y + r.height - 32, { ...o, size: TYPE.t1, role: "display", color: ctl.locked ? COLORS.muted : COLORS.text });
      if (ctl.locked) this.kitLine(ctx, [{ glyph: "lock" }, { text: `REACH ${roadStep({ kind: "map", id })?.stars ?? "?"}` }, { glyph: "star", r: 5 }], r.x + 14, r.y + r.height - 13, { ...o, color: COLORS.text });
      else this.kitLabel(ctx, LINES[id], r.x + 14, r.y + r.height - 13, { ...o, color: COLORS.muted });
    });
  }
}
