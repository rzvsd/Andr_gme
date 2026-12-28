import { dayKey, isUnlocked, loadProgress, nextLevel, pay } from "../config/progress.js";
import { eventDuel } from "../config/eventDuel.js";
import { EVENT_COINS, EVENT_DUELS, EVENT_FROM, daysLeft, eventNext, eventOf, eventOpen, eventWon } from "../config/weeklyEvent.js";
import { levelSetup, nextMatch, playStarts, rivalCreatures } from "../config/levels.js";
import { wearsGlowUp } from "../hero/lantern/glowups.js";
import { lookOf } from "./versus/versusHeroLayer.js";
import { ScreenBase, glass, panel, rect, registerPlace, registerRehearsal } from "../ui/uiKit.js";
import { CASTLE, EVENT_BALLOONS, EVENT_ISLAND, ISLAND, STOPS, STOP_INK, WINDOW_R, drawBalloon, drawBoat, drawCloud, drawFlag, drawStop, drawTip, drawWindow, islandPicture, paintSea } from "../ui/islandWorld.js";
import { drawArm } from "../ui/itemPicture.js";
import { itemName } from "../ui/itemNames.js";
import { menuStills } from "../ui/lanternCard.js";
import { VisitClock } from "../ui/lobbyParts.js";
import { LIGHTS_OUT } from "../config/edition.js";
import { dressOfFoe, facing } from "../story/team.js";
import * as WORDS from "../ui/words.js";
import { CARD_COLORS, COLORS, GRID, HIT, RADII, TYPE } from "../theme/tokens.js";

// EVENT, the tab of MAP between the islands and the free duel, and a door on Home: the island of this week
// (config/weeklyEvent.js, harness/design/lobby.md). Three stops on the way to the castle, one for each duel, the rival of
// each over its stop, and over the castle the colour that three wins give. The ticket says what is special this week, who
// waits at the picked stop and what is left of the week; PLAY starts that duel, or the next one from a stop that is shut.

const WAY = Object.freeze([STOPS[1], STOPS[4], STOPS[7]]); // from the beach to the castle
const STOP_R = 24;
const RIG = 47; // of the hero on the island and of the rival on the ticket, as on the map
const PRIZE = Object.freeze({ x: CASTLE.x + 78, y: CASTLE.y - 86, r: 27 });
const DONE = Object.freeze({ x: CASTLE.x, y: CASTLE.y + 26 }); // where the hero stands when the event is won
const OVER_STOP = 48; // the window of a rival, from its stop
const CLOUDS = Object.freeze([[372, 106, 0.5], [566, 126, 0.62], [36, 386, 0.6]]);
const PX_MAX = 2;
const MINUTE_MS = 60000; // how often the page looks at the date, as Home does

const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export function buildEventLayout() {
  const ticket = rect(614, 88, GRID.right - 614, GRID.bottom - 88);
  const x = ticket.x + 12;
  const width = ticket.width - 24;
  return {
    name: { x: GRID.left, y: 98, line: 120 },
    stops: WAY.map(({ x: cx, y: cy }) => rect(cx - HIT.touch / 2, cy - HIT.touch / 2, HIT.touch, HIT.touch)),
    ticket,
    arm: rect(x, 146, 112, 68),
    rival: { x: x + 168, feetY: 212 },
    text: { x, width, setupY: 228, prizeY: 262 },
    play: rect(x, GRID.bottom - 12 - HIT.primary, width, HIT.primary),
  };
}

registerPlace("sea", paintSea, 3);
registerRehearsal("event", 4.7);

export class EventScene extends ScreenBase {
  sceneName = "event";

  constructor() {
    super();
    this.box = buildEventLayout();
    this.stills = menuStills; // kept across visits
    this.visit = new VisitClock();
    this.onKeyDown = (event) => {
      if (event.repeat) return;
      if (event.code === "Tab" || event.code.startsWith("Arrow")) this.moveFocus((event.code === "Tab" && event.shiftKey) || event.code === "ArrowLeft" || event.code === "ArrowUp" ? -1 : 1);
      else if (event.code === "Enter" || event.code === "Space") {
        if (!this.pressFocused(this.game)) this.play(this.game);
      } else return;
      event.preventDefault?.();
    };
    this.onVisible = () => {
      if (document.visibilityState === "visible") this.lookAtDay();
    };
  }

  onEnter(game, transition) {
    this.enterBase(game, transition);
    this.setUp();
    this.visit.restart();
    globalThis.window?.addEventListener("keydown", this.onKeyDown);
    globalThis.document?.addEventListener?.("visibilitychange", this.onVisible);
  }

  setUp() {
    this.today = dayKey();
    this.dayAtMs = nowMs();
    this.progress = loadProgress();
    this.open = eventOpen(this.progress);
    this.duels = Array.from({ length: EVENT_DUELS }, (_, i) => eventDuel(this.progress, this.today, i + 1));
    [{ event: this.event }] = this.duels;
    this.mine = eventOf(this.progress, this.event.week);
    this.won = eventWon(this.mine);
    this.next = eventNext(this.mine);
    this.owned = isUnlocked(this.progress, "palette", this.event.colour);
    const { hero } = this.progress.equipped;
    this.rivals = this.levels().map((level) => rivalCreatures(level, hero)[0]);
    this.foes = LIGHTS_OUT ? this.rivals.map((id) => facing(this.progress, [id])[0]) : null; // each is a duel of its own
    this.pick(this.next);
  }

  // The level of each stop: one that is shut asks eventDuel for the next one, so its own map and rival come from the week.
  levels() {
    return this.event.duels.map(({ map, creatures }, i) => ({ ...this.duels[Math.min(i, this.next - 1)].level, map, creatures }));
  }

  pick(n) {
    this.picked = n;
    this.level = this.levels()[n - 1];
    this.layout();
  }

  layout() {
    const { box } = this;
    this.controls = [
      ...this.frameControls(),
      ...box.stops.map((touch, i) => ({ id: `stop:${i + 1}`, touch, radius: HIT.touch / 2, onPress: () => this.pick(i + 1) })),
      { id: "play", kind: "primary", touch: box.play, onPress: (g) => this.play(g) },
    ];
    this.byId = new Map(this.controls.map((c) => [c.id, c]));
  }

  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
    globalThis.document?.removeEventListener?.("visibilitychange", this.onVisible);
    this.stills.again();
    this.exitBase();
  }

  // Over midnight: a day less, or a new event.
  lookAtDay(now = nowMs()) {
    this.dayAtMs = now;
    if (dayKey() === this.today) return false;
    this.setUp();
    return true;
  }

  // Before the event opens PLAY starts what PLAY on Home starts, which is the way to it.
  play(game) {
    if (this.lookAtDay()) return; // over midnight: look at the new one first
    this.go(game, "versus", this.open ? { event: { duel: Math.min(this.picked, this.next) } } : nextMatch());
  }

  update(dt) {
    this.tickPress(dt);
  }

  // ---------- drawing ----------
  render(ctx, _alpha, game) {
    const now = nowMs();
    if (now - this.dayAtMs >= MINUTE_MS && !this.kitPressed.size && !this.pending) this.lookAtDay(now);
    this.visit.tick(now);
    const ms = this.reduceFlashing ? 0 : now;
    const { box, progress: p } = this;
    this.px = this.transform.scale * (Number(game?.dpr) || 1);
    this.beginPlace(ctx, "sea", paintSea);
    drawBoat(ctx, 566 - ((ms / 90) % 40), 368, ms);
    const px = Math.min(PX_MAX, this.dpr) * this.transform.scale;
    const picture = this.cached(`island@${px}`, () => islandPicture(EVENT_ISLAND, px));
    if (picture) ctx.drawImage(picture, ISLAND.x, ISLAND.y, ISLAND.width, ISLAND.height);
    drawFlag(ctx, CASTLE.x, this.won, ms);
    for (const [x, y, s, color] of EVENT_BALLOONS) drawBalloon(ctx, x, y, s, color, ms);
    for (const [i, [x, y, s]] of CLOUDS.entries()) drawCloud(ctx, x + Math.sin(ms / 6000 + i * 2) * 14, y, s, 0.9);
    this.drawPrize(ctx, ms);
    WAY.forEach((_, i) => this.drawStop(ctx, i + 1, ms));
    this.drawFrame(ctx);
    this.kitLabel(ctx, WORDS.EVENT.island, box.name.x, box.name.y, { size: TYPE.d2, role: "display" });
    this.kitLabel(ctx, WORDS.EVENT.daysLeft(daysLeft(this.today)), box.name.x, box.name.line, { color: COLORS.accent });
    this.drawTicket(ctx);
    this.endBox(ctx);

    const dark = !this.open;
    const at = this.won ? DONE : { x: WAY[this.next - 1].x, y: WAY[this.next - 1].y - 10 };
    this.renderHeroes(game, RIG, [
      { slot: "event-rival", heroId: this.rivals[this.picked - 1], x: box.rival.x, feetY: box.rival.feetY, facing: -1, rim: COLORS.p2, haunt: dressOfFoe(this.foes?.[this.picked - 1]), dim: dark || this.picked > this.next ? 0.3 : 1 },
      ...(dark ? [] : [{ slot: "event-me", heroId: lookOf(p), x: at.x, feetY: at.y, facing: 1, rim: COLORS.text, dim: 1, glowUp: wearsGlowUp(p, p.equipped.hero), arm: null }]),
    ]);
  }

  // The reward over the castle: the hero in use in that colour.
  drawPrize(ctx, ms) {
    const y = PRIZE.y + Math.sin(ms / 500) * 2;
    drawTip(ctx, PRIZE.x, y, PRIZE.r);
    drawWindow(ctx, this, { kind: "palette", id: this.event.colour }, PRIZE.x, y, PRIZE.r, { sharp: true });
  }

  // A stop with its number. Gold: won; bright: the next one; grey: not yet, with its rival over it.
  drawStop(ctx, n, ms) {
    const { x, y } = WAY[n - 1];
    const won = n <= this.mine.wins;
    const now = this.open && n === this.next && !won;
    this.kitPress(ctx, this.byId.get(`stop:${n}`), () => {
      drawStop(ctx, x, y, STOP_R, { state: won ? "won" : now ? "now" : "shut", picked: n === this.picked, ms });
      this.kitLabel(ctx, String(n), x, y + (now ? 6 : 0), { size: TYPE.t1, role: "display", color: STOP_INK, align: "center", kind: "node" });
    });
    if (won || now) return;
    const top = y - OVER_STOP + Math.sin(ms / 500 + n) * 2;
    drawTip(ctx, x, top, WINDOW_R + 2);
    drawWindow(ctx, this, { kind: this.foes?.[n - 1].copy ? "copy" : "hero", id: this.rivals[n - 1] }, x, top, WINDOW_R + 2);
  }

  drawTicket(ctx) {
    const { box, event, level } = this;
    const { x, width, setupY, prizeY } = box.text;
    const { twist } = event;
    const o = { owner: box.ticket };
    glass(ctx, box.ticket, { stroke: COLORS.lineStrong, radius: RADII.panel });
    this.kitLabel(ctx, twist.label, x, 109, { ...o, size: TYPE.t1 + 2, role: "display", fit: width });
    this.kitLabel(ctx, twist.line, x, 131, { ...o, color: CARD_COLORS.edge, fit: width });
    panel(ctx, box.arm, { fill: COLORS.scrim, stroke: COLORS.line, radius: RADII.control });
    drawArm(ctx, { stills: this.stills, id: twist.arm, x: box.arm.x + box.arm.width / 2, y: box.arm.y + box.arm.height / 2, height: 56, px: this.px });
    this.kitLabel(ctx, levelSetup(level), x, setupY, { ...o, color: CARD_COLORS.frame, fit: width });
    this.drawReward(ctx, x, prizeY, width, o);

    const key = this.byId.get("play");
    if (!this.open) {
      this.kitLine(ctx, [{ glyph: "lock" }, { text: WORDS.EVENT.opens(EVENT_FROM - this.progress.matches), fit: width - 16 }], x + width / 2, box.play.y - 13, { ...o, align: "center" });
      this.primary(ctx, key, WORDS.KEYS.play, { sub: playStarts(this.progress).word });
      return;
    }
    const n = Math.min(this.picked, this.next);
    const again = n <= this.mine.wins;
    this.primary(ctx, key, WORDS.KEYS.play, { sub: again ? WORDS.EVENT.again(this.coins(EVENT_COINS.again)) : WORDS.EVENT.duel(n, EVENT_DUELS) });
  }

  coins(n) {
    return pay(nextLevel(this.progress), n);
  }

  // What three wins give: the colour, or coins for who has it. When the event is won: when the next one comes.
  drawReward(ctx, x, y, width, o) {
    const r = WINDOW_R;
    const tx = x + r * 2 + 8;
    const fit = width - r * 2 - 8;
    const { colour } = this.event;
    const coins = this.owned && !this.won;
    if (coins) this.kitLine(ctx, [{ glyph: "coin", r: 13 }], x + r, y, { ...o, align: "center" });
    else drawWindow(ctx, this, { kind: "palette", id: colour }, x + r, y, r);
    const head = this.won ? WORDS.EVENT.yours : WORDS.EVENT.winAll(EVENT_DUELS);
    const what = this.won ? WORDS.EVENT.newIn(daysLeft(this.today)) : coins ? WORDS.EVENT.coins(this.coins(EVENT_COINS.big)) : WORDS.EVENT.colour(itemName("palette", colour));
    this.kitLabel(ctx, head, tx, y - 8, { ...o, color: COLORS.mutedOn, fit });
    this.kitLabel(ctx, what, tx, y + 8, { ...o, color: COLORS.accent, fit });
  }
}
