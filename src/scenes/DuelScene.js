import { BOT_RANKS, equip, isUnlocked, itemKey, loadProgress, roadStep, saveProgress } from "../config/progress.js";
import { seeLeaves } from "../config/marks.js";
import { playPayload } from "../config/levels.js";
import { MAP_IDS } from "../tower/towerMaps.js";
import { ScreenBase, glass, panel, rect, registerRehearsal } from "../ui/uiKit.js";
import { paintSea } from "../ui/islandWorld.js";
import { mapPicture } from "../ui/menuWorld.js";
import { itemName } from "../ui/itemNames.js";
import * as WORDS from "../ui/words.js";
import { rankCell, rankLine } from "../ui/robotRanks.js";
import { TileMarks } from "../ui/tileMarks.js";
import { EGG_TOTAL, secretCount } from "../tower/eggs.js";
import { CARD_COLORS, COLORS, GRID, MOTION, RADII, TYPE, span, colX } from "../theme/tokens.js";
import { rivals } from "../config/rivalWord.js";

// The free duel: three maps as three large pictures, each with the secrets found on it. A tap picks one, PLAY starts a
// match on it against a robot of the player's own rank: the panel shows the six ranks, the one now and the best one. A
// robot cannot be picked: a tap on one says for a moment how it comes. The second tab of MAP, beside the islands, over
// the same sea: only the page under the bar changes.
registerRehearsal("duel", 4.6); // its three pictures are painted while the lobby rests

const LINES = Object.freeze({
  tower: "ROOFS UNDER THE MOON",
  warehouse: "BOXES, CRANES AND A FAN",
  spire: "A CLOCK TOWER, VERY HIGH",
});

const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
const DOT_IN = 14; // the mint dot of a new map, from the top right corner of its picture
const NEW_TAG = Object.freeze({ in: 10, height: 22, pad: 8 }); // the word on the picture of a new map, in its top left corner
const PANEL_H = 110; // the panel of the robot and the PLAY key beside it
const RIVAL = Object.freeze({ inset: 16, headY: 21, headsY: 55, head: 13, tapY: 36, tapWide: 76 }); // tapY, tapWide: the touch rects of the robots

export function buildDuelLayout() {
  const gap = 14;
  const lineY = GRID.bottom - PANEL_H;
  const rival = rect(GRID.left, lineY, colX(8) - GRID.gutter - GRID.left, PANEL_H);
  const width = (GRID.right - GRID.left - gap * (MAP_IDS.length - 1)) / MAP_IDS.length;
  return {
    maps: MAP_IDS.map((id, i) => ({ id, rect: rect(GRID.left + i * (width + gap), 88, width, lineY - 12 - 88) })),
    rival,
    robots: BOT_RANKS.map((_, i) => {
      const { x, width: wide } = rankCell(rival, i);
      return rect(x + (wide - RIVAL.tapWide) / 2, lineY + RIVAL.tapY, RIVAL.tapWide, PANEL_H - RIVAL.tapY);
    }),
    play: rect(colX(8), lineY, span(4), PANEL_H),
  };
}

export class DuelScene extends ScreenBase {
  sceneName = "duel";

  constructor() {
    super();
    this.box = buildDuelLayout();
    this.marks = new TileMarks(); // the maps that are new
    this.onKeyDown = (event) => {
      if (event.repeat) return;
      if (event.code === "Tab" || event.code.startsWith("Arrow")) this.moveFocus((event.code === "Tab" && event.shiftKey) || event.code === "ArrowLeft" || event.code === "ArrowUp" ? -1 : 1);
      else if (event.code === "Enter" || event.code === "Space") {
        if (!this.pressFocused(this.game)) this.play(this.game);
      } else return;
      event.preventDefault?.();
    };
  }

  // payload: { map: id } picks that map, as a tap on it does (the bubble of Home with a new map). A locked one is left.
  onEnter(game, transition) {
    this.enterBase(game, transition);
    this.setUp(transition?.payload);
    globalThis.window?.addEventListener("keydown", this.onKeyDown);
  }

  setUp(payload) {
    this.progress = loadProgress();
    this.notSaved = false;
    if (payload?.map) this.pickMap(payload.map);
    this.told = null; // the robot that was tapped: { rank, atMs }
    this.marks.open(this.progress);
    this.controls = [
      ...this.frameControls(),
      ...this.box.maps.map((m) => ({ id: `map:${m.id}`, touch: m.rect, mapId: m.id, locked: !isUnlocked(this.progress, "map", m.id), onPress: () => this.pickMap(m.id) })),
      ...this.box.robots.map((touch, i) => ({ id: `robot:${i}`, touch, rank: i, locked: i > this.progress.bestRank, noKey: true, onPress() {} })),
      { id: "play", kind: "primary", touch: this.box.play, onPress: (g) => this.play(g) },
    ];
    this.byId = new Map(this.controls.map((c) => [c.id, c]));
  }

  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
    this.exitBase();
  }

  // A new map has been seen when its picture stood on the screen long enough. A locked one keeps its mark for later.
  seeMaps(now) {
    const seen = this.marks.look(this.box.maps.map((m) => itemKey("map", m.id)), now, this.game?.travelling);
    if (seen.length) this.progress = saveProgress(seeLeaves(loadProgress(), seen));
  }

  pickMap(id) {
    if (!isUnlocked(this.progress, "map", id)) return;
    saveProgress(equip(loadProgress(), "map", id));
    this.progress = loadProgress(); // PLAY starts on the map the phone keeps, so that one is lit
    this.notSaved = this.progress.equipped.map !== id;
  }

  // A robot tells how it comes, also a locked one, which shakes.
  activate(c, game) {
    super.activate(c, game);
    if (c.rank !== undefined) this.told = { rank: c.rank, atMs: nowMs() };
  }

  toldWords(now) {
    if (!this.told || nowMs() - this.told.atMs > MOTION.holdMs) return "";
    const { rank } = this.told;
    if (rank === now) return `YOU PLAY ${BOT_RANKS[rank]} NOW`;
    return rank < now ? `${BOT_RANKS[rank]} IS TOO EASY NOW` : `BEAT ${BOT_RANKS[rank - 1]} TO MEET ${BOT_RANKS[rank]}`;
  }

  // The robot of the next match, and the words beside it. After REPLAY TUTORIAL it is the first one, and a win moves no
  // rank (recordMatch).
  rival() {
    const { botRank, tutorialDone, matches } = this.progress;
    const again = !tutorialDone && matches > 0;
    const told = again ? "" : this.toldWords(botRank);
    const words = this.notSaved ? "NOT SAVED ON THIS PHONE"
      : again ? WORDS.KEYS.tutorial
        : told || (botRank === BOT_RANKS.length - 1 ? rivals("NO ROBOT IS STRONGER") : "WIN AND IT GETS STRONGER");
    return { rank: tutorialDone ? botRank : 0, words, told: Boolean(told) };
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
    this.px = px;
    this.beginPlace(ctx, "sea", paintSea);
    this.drawFrame(ctx);
    this.now = nowMs();
    this.seeMaps(this.now);
    for (const m of box.maps) this.drawMap(ctx, c(`map:${m.id}`), m.id, px);
    const r = box.rival;
    const rival = this.rival();
    panel(ctx, r, { fill: COLORS.scrim, stroke: COLORS.lineStrong, radius: RADII.control }); // darker than glass: small words on a bright sea
    this.kitLine(ctx, [{ text: "VS", size: TYPE.t1, role: "display", color: COLORS.mutedOn }, { text: BOT_RANKS[rival.rank], size: TYPE.d2, role: "display" }], r.x + RIVAL.inset, r.y + RIVAL.headY, { owner: r });
    this.kitLabel(ctx, rival.words, r.x + r.width - RIVAL.inset, r.y + RIVAL.headY, { color: rival.told ? COLORS.text : CARD_COLORS.frame, align: "right", owner: r });
    rankLine(this, ctx, r, { cache: this.cache, px, now: p.botRank, best: p.bestRank, y: r.y + RIVAL.headsY, size: RIVAL.head, names: true, press: (i, paint) => this.kitPress(ctx, c(`robot:${i}`), paint) });
    this.primary(ctx, c("play"), "PLAY", { hero: true, sub: `${itemName("map", p.equipped.map)} · FIRST TO 3` });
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
      if (ctl.locked) { // dark, not see-through: the sea does not show in it
        ctx.fillStyle = COLORS.dialog;
        ctx.fillRect(r.x, r.y, r.width, r.height);
      }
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
      this.kitLabel(ctx, itemName("map", id), r.x + 14, r.y + r.height - 32, { ...o, size: TYPE.t1, role: "display", color: ctl.locked ? COLORS.mutedOn : COLORS.text });
      const found = secretCount(this.progress.eggs, id);
      this.kitLabel(ctx, `SECRETS ${found} / ${EGG_TOTAL}`, r.x + r.width - 14, r.y + r.height - 32, { ...o, color: found ? CARD_COLORS.edge : COLORS.mutedOn, align: "right" });
      if (ctl.locked) this.kitLine(ctx, [{ glyph: "lock" }, { text: `GET ${roadStep({ kind: "map", id })?.stars ?? "?"}` }, { glyph: "star", r: 5 }], r.x + 14, r.y + r.height - 13, { ...o, color: COLORS.text });
      else this.kitLabel(ctx, LINES[id], r.x + 14, r.y + r.height - 13, { ...o, color: COLORS.mutedOn });
      if (this.marks.has(itemKey("map", id))) { // until the page is left, as on a new colour
        const tag = rect(r.x + NEW_TAG.in, r.y + NEW_TAG.in, this.measureLabel(ctx, "NEW") + NEW_TAG.pad * 2, NEW_TAG.height);
        panel(ctx, tag, { fill: COLORS.scrim, stroke: null, radius: RADII.bar });
        this.kitLabel(ctx, "NEW", tag.x + NEW_TAG.pad, tag.y + tag.height / 2, { kind: "chip", owner: tag, color: COLORS.accent });
      }
      this.marks.draw(ctx, this.px, itemKey("map", id), r.x + r.width - DOT_IN, r.y + DOT_IN, this.now, this.reduceFlashing);
    });
  }
}
