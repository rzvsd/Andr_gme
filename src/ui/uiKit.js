// Small drawing and touch kit shared by the Home, Locker and Result screens. Everything is drawn in the
// 891 x 411 design box (DESIGN.md) with the tokens in src/theme/tokens.js; tap rects use the same box.
//
// Two generations live here (harness/DESIGN-DIRECTION.md section 3):
// - Old API, frozen until the Locker moves over (H-1): label(), panel(), bar(), button(), roundIcon(),
//   withPress(), beginBox(). Old controls are { id, rect, onPress }: padded hit, fire on pointer-up.
// - New parts (ScreenBase methods): primary, secondary, outline, chip, toggle, row,
//   progressBar, block, tile, dialog (openDialog / closeDialog / dialogBack), fighterStage, kitLabel, kitLine.
//   New controls are { id, touch, visual?, onPress, disabled?, locked? }: hit-tested on `touch` exactly; drawn on
//   `visual` (default `touch`). Press: pointer-down shows it, sliding off cancels, pointer-up plays ui_click and
//   fires onPress no sooner than MOTION.pressMs after pointer-down (from tickPress). Draw with beginScreen().
//   An action that throws is logged and fails alone (the game loop goes on).
//   Touch (harness/design/lobby.md 4 and 7): pointer-down emits ui_down { source, haptic } for the vibration and the
//   control squashes within MOTION.tapInMs (the primary key sinks into its base instead); a release springs back in
//   MOTION.tapOutMs. All of it is read from time in render (ui/motion.js press()). With REDUCE FLASHING: the veil
//   only. Optional control fields: `sound` goes out with ui_click ("pod_open", "back", "confirm", "click", any name
//   of the synth, or "none" when the scene plays its own voice with sound()); `haptic` ("light", "medium", "none").
//   A locked control shakes, sounds "pod_locked" and ticks lightly; it does not squash and does not act.
//   Only a key that starts a match ticks medium: the primary key of a screen. A dialog button does not, and a primary
//   key that starts no match says `haptic: "none"`.
//   Places (lobby.md 5): a scene names itself (`sceneName`) and changes place with go(game, name, payload, opts) and
//   goBack(game). The kit knows the control whose action runs (`fired`), so an open grows from it; a scene may give
//   originOf(from, fromPayload) -> the design rect of its control that leads to `from`, and heroSpot() -> the point in
//   CSS px a PLAY iris closes on. When a close ends in a control of the scene, that control pops (closedInto) and the
//   hero of heroSpot() lands (heroLands). A place whose first drawing is dear can be drawn ahead (rehearse).
//   The top bar (lobby.md 2, "The frame"): the same on every page but Home. Two calls: frameControls(spec) in the
//   layout gives the controls of the bar for the hit list, drawFrame(ctx) in render draws it. Their comments say all
//   a scene has to know; it needs no rect of the bar. What it shows stands below y 76.
//   Keyboard focus: the kit draws the focused ring and has no key listener of its own. A scene calls moveFocus(+1
//   or -1) on Tab or the arrows and pressFocused() on Enter or Space; both use the live hit list (dialog first).
// Kit log (DEV only): window.__kitLog is rebuilt every frame, one entry per kitLabel():
//   { text, realPx, kind, rect, owner }. realPx = drawn CSS px; rect and owner in design px; kind is the part
//   ("primary" once per primary control, "sub" for its sub line, "label" for free labels).

import {
  COLORS, DESIGN_BOX, EASE, FONTS, GRID, HIT, MOTION, RADII, SPACE, STAR_R, TYPE, colX, designBoxTransform, displayFont, fontPx, span,
  textFont, trackingPx, withAlpha,
} from "../theme/tokens.js";
import { getSettings } from "../config/settings.js";
import { loadProgress } from "../config/progress.js";
import { backTarget, goTo, sectionOf, travelKind } from "../core/nav.js";
import { FRAME, buildFrame } from "./frame.js";
import { originFrom } from "../core/travel.js";
import { busy, menusEnd, placeCache, restAhead, wantAhead, warmOne } from "./placeCache.js";
import { press as pressShape, pressOver } from "./motion.js";
import { menuWorld } from "./menuWorld.js";
import { DRAG_PX } from "./softScroll.js";
import { coinGlyph } from "./powerGlyphs.js";
import {
  ARROW, backStyle, barParts, lineAt, litShare, marksOf, paintCoins, paintDot, paintLine, paintStars, resetLine, starsPlace, tabStyle, veilRect,
} from "./topBar.js";
import { HERO_RIG_HEIGHT_UNITS, heroLayer } from "../scenes/versus/versusHeroLayer.js";

export const rect = (x, y, width, height) => ({ x, y, width, height });
export const inRect = (p, r, pad = 0) => p.x >= r.x - pad && p.x <= r.x + r.width + pad && p.y >= r.y - pad && p.y <= r.y + r.height + pad;
const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
const DEV = import.meta.env.DEV; // replaced at build time: the kit log and warnings do not ship
// Read at the moment of use, never cached: the player can change it in Settings.
const calm = () => Boolean(getSettings().reduceFlashing);
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const ROLE = Object.freeze({
  display: { family: FONTS.display, weight: 700, track: TYPE.trackDisplay },
  caps: { family: FONTS.text, weight: 600, track: TYPE.trackCaps },
  body: { family: FONTS.text, weight: 500, track: 0 },
});
const GLOW_BLUR = 28; // design px
const FAR_LIGHT = Object.freeze({ x: 730, y: 60 }); // on a screen without a creature the big light stands top right
const PLACE_PX = 2; // painted px per CSS px of a place, at most
const POP_PX = 8; // design px a control grows by at most when a place has closed into it
const DOT = Object.freeze({ r: 4.5, in: 10 }); // the mint dot of something new, and how far inside its corner it sits
const TAB_DIM = 0.72; // how bright the word of a tab is that is not lit
const BAR_SOUND = Object.freeze({ back: "back", home: "back", stars: "pod_open", coins: "pod_open" }); // a tab clicks
const CACHE_MAX = 64; // entries of a scene's own cache; the oldest goes first
// What is done ahead while the lobby rests (Game.idleWork), so the first frame of a place is cheap. A scene lists
// its part when its file loads. rank: the lower goes first.
// - a place with a painted look (beginPlace): its name and paint;
// - anything else as a warmer: (view) => [{ key, rank, build | work }] for a view { width, height, dpr, scale }.
//   build() gives a picture for the place cache under `key`; work() is as ui/placeCache.js wantAhead has it.
const PLACE_PAINTS = new Map(); // name -> { paint, rank }
const WARMERS = [];
export function registerPlace(name, paint, rank = 9) {
  PLACE_PAINTS.set(name, { paint, rank });
}
export function registerWarm(list) {
  WARMERS.push(list);
}
// - a place to draw once ahead on a canvas nobody sees (ScreenBase.rehearse): the first drawing of some places stops
//   the picture for 100 to 270 ms, in the graphics process, not in the code.
const REHEARSALS = new Map(); // scene name -> rank
export function registerRehearsal(name, rank = 9) {
  REHEARSALS.set(name, rank);
}
// The menus give their stills back when a match starts. One listener per game.
const watched = new WeakSet();
function watchMatch(game) {
  const bus = game.eventBus;
  if (typeof bus?.on !== "function" || watched.has(bus)) return;
  watched.add(bus);
  bus.on("scene:switch", (e) => {
    if (e?.to === "versus") menusEnd();
  });
}
let viewSize = ""; // the size of the screen the shared pictures were made for
const KEY_BASE = 6; // design px of the deep base under a primary
const SHINE = Object.freeze({ everyMs: 5200, ms: 900 });

export function label(ctx, text, x, y, { size = 12, display = false, weight = 600, color = COLORS.text, align = "left", caps = true } = {}) {
  ctx.font = display ? displayFont(size, weight === 600 ? 700 : weight) : textFont(size, weight);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.letterSpacing = caps ? `${trackingPx(size)}px` : "0px";
  ctx.fillText(text, x, y);
  ctx.letterSpacing = "0px";
}

export function panel(ctx, r, { fill = COLORS.surface, stroke = COLORS.line, radius = RADII.panel, width = 1 } = {}) {
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.width, r.height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

// Five-point star, the currency of the Star Road.
// A dark glass panel: words stay readable over the painted world.
export function glass(ctx, r, { stroke = COLORS.lineStrong, radius = RADII.control, width = 1 } = {}) {
  panel(ctx, r, { fill: COLORS.glass, stroke, radius, width });
}

export function star(ctx, cx, cy, r, color = COLORS.accent) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function lockGlyph(ctx, cx, cy, color = COLORS.muted) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy - 3, 3.6, Math.PI, 0);
  ctx.stroke();
  ctx.fillRect(cx - 5, cy - 3, 10, 8);
}

export function bar(ctx, r, fraction, color = COLORS.accent) {
  panel(ctx, r, { fill: COLORS.surface2, stroke: null, radius: r.height / 2 });
  const w = Math.max(r.height, r.width * Math.min(1, Math.max(0, fraction)));
  if (fraction <= 0) return;
  ctx.save();
  ctx.shadowColor = withAlpha(color, 0.6);
  ctx.shadowBlur = 10;
  panel(ctx, { ...r, width: w }, { fill: color, stroke: null, radius: r.height / 2 });
  ctx.restore();
}

// A tappable control: { id, rect, onPress, kind: "primary" | "secondary" | "chip", disabled }
export class ScreenBase {
  // False until the first visit is over: Game.travel holds the copy a little longer over a place that was never drawn.
  drawn = false;

  constructor() {
    this.width = 1;
    this.height = 1;
    this.transform = designBoxTransform(1, 1);
    this.controls = [];
    this.pressed = new Map(); // pointer id -> control id
    this.pressT = new Map(); // control id -> 0..1
    this.game = null;
    // New parts.
    this.kitPressed = new Map(); // pointer id -> control id (touch controls)
    this.fingers = new Map(); // pointer id -> a finger on a page that scrolls (fingerDown)
    this.drag = null; // the one of them the page follows
    this.pressAt = new Map(); // control id -> { downMs, upMs, from } (upMs null while held; from: the shape at downMs)
    this.keyIds = new Set(); // controls drawn as the primary key (primary())
    this.squash = 1; // text scale of the press being painted (kitPress), taken out again in textStyle
    this.pending = null; // { id, fireAtMs, onPress, rect, touch }
    this.fired = null; // { id, rect, touch } of the control whose action runs right now, else null: where it shows, and its touch area
    this.sceneName = null; // the name this scene is registered with; a scene sets it as a class field
    this.payload = undefined; // what the place was opened with
    this.arrival = null; // the travel it arrived by ({ kind, origin, ms }), or null after a plain switch
    this.shakes = new Map(); // control id -> locked-tap start ms
    this.pops = new Map(); // control id -> ms at which a place closed into it
    this.anims = new Map(); // key -> { value, atMs } (toggle pill, chip select)
    this.copied = new Map(); // control id -> { result, untilMs }: how a share went (markShared)
    this.cache = new Map(); // glow sprites and gradients, cleared when the size of the screen changes
    this.cacheFor = ""; // the size the cache was filled at
    this.bar = null; // the top bar: { frame, tool, title, byId } (frameControls)
    this.dlg = null;
    this.focusId = null; // keyboard focus ring
    this.dpr = 1;
    this.kitLog = [];
  }

  // The cache lives as long as the size of the screen: every key is made of sizes and ids, never of the save, so a
  // kept entry is not stale and a place that is entered again repaints nothing.
  onResize(width, height, game = this.game) {
    this.width = Math.max(1, Number(width) || 1);
    this.height = Math.max(1, Number(height) || 1);
    this.transform = designBoxTransform(this.width, this.height);
    const size = `${this.width}x${this.height}@${Number(game?.dpr) || 1}`;
    if (game && size !== viewSize) {
      // A new size of the screen: the place pictures and the stills of the old one are given back.
      if (viewSize) {
        placeCache.clear();
        menusEnd();
      }
      viewSize = size;
      resetLine(); // the words of the tabs have another width
      if (this.game === game) this.listWarm(game); // what is painted ahead is for this size
    }
    if (size === this.cacheFor) return;
    this.cacheFor = size;
    this.cache.clear();
  }

  get cacheSize() {
    return this.cache.size;
  }

  // transition: what Game hands to onEnter. payload: what this place was opened with. arrival: the travel it arrived
  // by ({ kind, origin }), or null after a plain switch.
  enterBase(game, transition) {
    this.game = game;
    this.sceneName ??= transition?.to ?? null;
    this.payload = transition?.payload;
    this.arrival = transition?.travel ?? null;
    if (this.arrival?.kind !== "slide") resetLine(); // the mint line of the tabs glides on only between tabs
    this.pressed.clear();
    this.pressT.clear();
    this.resetKitState();
    this.onResize(game?.viewWidth, game?.viewHeight, game);
    this.reduceFlashing = calm();
    this.map = loadProgress().equipped.map; // the world behind the screen
    heroLayer.setLightPreset("menu");
    this.listWarm(game);
  }

  // Lists what to paint ahead for this size of screen, and leaves the scene its first frames before any of it.
  listWarm(game) {
    if (!game?.idleJobs || !(this.width > 1 && this.height > 1)) return; // no size yet: the first resize lists it
    game.idleJobs.add(warmOne);
    watchMatch(game);
    const dpr = Number(game.dpr) || 1;
    const view = { width: this.width, height: this.height, dpr, scale: this.transform.scale };
    const places = [...PLACE_PAINTS].map(([name, { paint, rank }]) => ({ key: this.placeKey(name, dpr), rank, build: () => this.paintPlace(paint, dpr) }));
    const drawn = [...REHEARSALS].map(([name, rank]) => ({ key: `rehearse:${name}`, rank, work: () => game.scenes?.get?.(name)?.rehearse?.(game) ?? "none" }));
    wantAhead([...places, ...drawn, ...WARMERS.flatMap((list) => list(view) ?? [])].sort((a, b) => a.rank - b.rank));
    restAhead(nowMs());
  }

  // Draws one frame of this place on a canvas nobody sees, as it would open now (setUp of the scene): the graphics
  // process then knows its paths and fills, and the first real frame does not stop the picture. Nothing is saved, no
  // still is made and no rig is drawn. Work ahead (ui/placeCache.js): "done", or "none" when there is nothing to do.
  rehearse(game) {
    if (this.rehearsal || this.drawn || this.game) return "none";
    const [width, height, dpr] = [game.viewWidth, game.viewHeight, Number(game.dpr) || 1];
    const stage = { rehearsal: true, travelling: true, viewWidth: width, viewHeight: height, dpr };
    const canvas = document.createElement("canvas");
    this.rehearsal = canvas; // once, also when it fails. Kept until the first visit: a canvas that is dropped at once is never painted
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext("2d");
    this.game = stage;
    try {
      this.onResize(width, height, stage);
      this.reduceFlashing = calm();
      this.map = loadProgress().equipped.map;
      this.setUp(undefined);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.render(ctx, 1, stage);
    } finally {
      this.game = null;
      this.resetKitState();
      busy.travel = false;
    }
    return "done";
  }

  exitBase() {
    this.drawn = true;
    this.rehearsal = null;
    heroLayer.clear();
    heroLayer.setLightPreset("match");
    this.pressed.clear();
    this.resetKitState();
    this.game = null;
  }

  resetKitState() {
    this.kitPressed.clear();
    this.pressAt.clear();
    this.keyIds.clear();
    this.pending = null;
    this.shakes.clear();
    this.pops.clear();
    this.anims.clear();
    this.copied.clear();
    this.dlg = null;
    this.focusId = null;
    this.dropFingers();
  }

  tickPress(dt) {
    const ms = Math.max(0, Number(dt) || 0) * 1000;
    for (const [id, t] of this.pressT) {
      const held = [...this.pressed.values()].includes(id);
      this.pressT.set(id, held ? 1 : Math.max(0, t - ms / MOTION.releaseMs));
    }
    if (this.pending && nowMs() >= this.pending.fireAtMs) this.firePending();
  }

  firePending(game) {
    const p = this.pending;
    this.pending = null;
    // A failed action fails alone. From tickPress (scene.update) a throw would stop the game loop.
    this.fired = { id: p.id, rect: p.rect, touch: p.touch };
    try {
      p.onPress?.(game ?? this.game);
    } catch (e) {
      console.error(`[uiKit] action "${p.id}" failed`, e);
    } finally {
      this.fired = null;
    }
  }

  // To another place (lobby.md 5): the travel when the game has it, else the plain switch with the same arity. The
  // kind comes from the menu tree unless opts names one. An open grows from the control whose action runs. An iris
  // closes on opts.origin or on heroSpot() (the hero stays lit), else on the pressed key (all goes dark), and the key
  // stays down until the match is there. Returns what the game returns, as a boolean.
  go(game, name, payload, opts = {}) {
    const g = game ?? this.game;
    const kind = opts.kind ?? travelKind(this.sceneName, name, payload, this.payload);
    const fired = this.fired;
    const key = fired ? originFrom(fired.rect, this.transform) : undefined;
    let { origin, lit } = opts;
    if (kind === "iris") {
      const spot = origin ?? this.heroSpot?.();
      lit ??= Boolean(spot);
      origin = spot ?? key;
      if (fired) this.holdPress(fired.id);
    } else if (kind === "open" || kind === "carry") origin ??= key;
    const went = goTo(g, name, payload, { ...opts, kind, origin, lit });
    if (!went && kind === "iris" && fired) this.releasePress(fired.id, nowMs());
    return went;
  }

  // One level up the menu tree, or to the place that opened this one. False where there is no way up.
  goBack(game) {
    const target = backTarget(this.sceneName, this.payload);
    return target ? this.go(game, target.scene, target.payload) : false;
  }

  // A close has ended at the point `at` (CSS px): the smallest control under it pops once. Not while a finger is down.
  closedInto(at) {
    if (!at || calm() || this.kitPressed.size || this.pending || this.activeDialog()) return;
    const p = this.toDesign(at);
    const box = (c) => c.visual ?? c.touch;
    const size = (c) => box(c).width * box(c).height;
    const [c] = this.controls.filter((x) => x.touch && !x.disabled && inRect(p, box(x))).sort((a, b) => size(a) - size(b));
    if (c) this.pops.set(c.id, nowMs());
  }

  // The edge of a close has passed the hero of this place (heroSpot): the next frame of the scene pokes it, so it
  // squashes as after a landing.
  heroLands() {
    if (!calm()) this.pokeNow = true;
  }

  // The chest of a hero that stands at x, feetY (design px) with this rig height, in CSS px, for heroSpot().
  chestAt(def, x, feetY, rig) {
    const { scale, offsetX, offsetY } = this.transform;
    const { centre, size } = def.member;
    return { x: offsetX + x * scale, y: offsetY + (feetY - (centre[1] * size * rig) / HERO_RIG_HEIGHT_UNITS) * scale };
  }

  // ---------- the top bar of a page ----------
  // Call it where the controls of the scene are listed, each time they are listed, and put what it returns first:
  //   this.controls = [...this.frameControls(spec), ...the controls of the page];
  // BACK, the tabs, the stars, the coins and HOME (on the hero page) with their targets, sounds and travels: the scene
  // writes none of them. spec, all optional:
  //   tabs: [[id, word], ...], when the page has its own (the hero page, a third tab of the book). Left out: the tabs of
  //     its section in core/nav.js, or none. Three at most beside the stars; with four the stars leave the bar.
  //   active: the id of the lit tab. Left out: the one the payload names, else the first of this scene.
  //   change: (id) => {}: shows tab `id` of this same scene. It has to list the controls again, with the new `active`.
  //     The kit slides the page and keeps the payload in step (goPage). A tab of another scene needs nothing.
  //   region, spare: design rects as goPage has them, when less than all under the bar slides.
  //   payload: (id) => the payload of tab `id`, when it has to keep more than ui/frame.js does (caller and tab).
  //   title: the word of a page without tabs.
  //   tool: { id, draw(ctx, cx, cy, color), onPress, sound }: the one tool at the right end, where no HOME stands.
  //   back: another word on BACK, while BACK stays on this page (an open card of the book).
  //   disabled: true while a card or a sheet of the page owns the touch.
  // A part whose scene is not registered yet, or that leads to what is shown, is drawn and is no control.
  frameControls({ tabs, active, change = null, region = null, spare = null, payload = null, title = "", tool = null, back = "", disabled = false } = {}) {
    const frame = buildFrame({ scene: this.sceneName, payload: this.payload, tabs, active });
    if (back && frame.back) frame.back.word = back;
    const scenes = this.game?.scenes;
    const there = (name) => !(scenes instanceof Map) || scenes.has(name);
    const controls = frame.controls.filter((c) => there(c.target.scene)).map((c) => ({
      id: c.id, touch: c.touch, radius: RADII.panel, disabled, sound: BAR_SOUND[c.id],
      onPress: (g) => this.followBar(g, c, { change, region, spare, payload }),
    }));
    if (tool && !frame.tool) controls.push({ id: tool.id, touch: FRAME.tool, radius: RADII.panel, disabled, sound: tool.sound, onPress: tool.onPress });
    this.bar = { frame, tool: frame.tool ? null : tool, title, byId: new Map(controls.map((c) => [c.id, c])) };
    return controls;
  }

  // A tap on a part of the bar. Between tabs only the page under the bar slides, to the side the lit tab leaves.
  followBar(game, { id, target, travel }, { change, region, spare, payload }) {
    if (id === "back") return this.goBack(game);
    if (travel !== "slide") return this.go(game, target.scene, target.payload);
    const { tabs } = this.bar.frame;
    const at = (test) => tabs.findIndex(test);
    const here = target.scene === this.sceneName;
    const to = at((t) => `tab:${t.id}` === id || (here && t.id === target.payload?.tab));
    const dir = to < at((t) => t.active) ? -1 : 1;
    const { scale, offsetX, offsetY } = this.transform;
    const top = GRID.bandBottom + SPACE.s1;
    if (here && change) {
      const page = region ?? rect(-offsetX / scale, top, this.width / scale, (this.height - offsetY) / scale - top);
      const tab = tabs[to].id;
      return this.goPage(game, payload?.(tab) ?? target.payload, () => change(tab), { region: page, spare, dir });
    }
    const y = offsetY + top * scale;
    return this.go(game, target.scene, target.payload, { dir, region: { x: 0, y, width: this.width, height: this.height - y } });
  }

  // Call it once in render, inside the design box (after beginPlace or beginScreen), before or after the page.
  // progress: the save the counts and the dots come from. show: counts on their way and their bumps ({ stars, coins,
  // starBump, coinBump }, as rewardShow of ui/lobbyParts.js gives them), or null.
  // backOnly: only the way back, over the dark behind an open card.
  drawFrame(ctx, { progress = this.progress, show = null, backOnly = false } = {}) {
    const { frame, tool, title, byId } = this.bar;
    const { stars, coins } = progress;
    const px = this.transform.scale * this.dpr;
    const o = { parts: barParts(px), px, show };
    // A control answers with the press of the kit, a part that is none is only drawn. visual: where the veil lies.
    const part = (id, r, visual, paint) => {
      const c = byId.get(id);
      if (!c) return paint();
      c.visual = visual;
      return this.kitPress(ctx, c, (v, st) => {
        this.highlight(ctx, v, st.pressed, RADII.panel);
        paint();
      });
    };
    const { back } = frame;
    if (back) {
      const r = back.rect;
      const y = r.y + r.height / 2;
      const style = backStyle(this, ctx, back);
      part("back", r, veilRect(r, r.x, ARROW.wordX + this.measureLabel(ctx, back.word, style)), () => {
        backArrowGlyph(ctx, r.x + ARROW.half, y);
        this.kitLabel(ctx, back.word, r.x + ARROW.wordX, y, { ...style, kind: "back", owner: r });
      });
    }
    if (backOnly) return;
    if (frame.title) this.kitLabel(ctx, title, frame.title.x, frame.title.y, { size: TYPE.d2, role: "display", kind: "title" });
    if (frame.tabs.length) this.drawTabs(ctx, frame, o, part, progress);
    if (frame.stars) {
      const r = frame.stars.rect;
      const place = starsPlace(this, ctx, r, { progress, show });
      part("stars", r, veilRect(r, place.x, place.width), () => paintStars(this, ctx, r, place, { ...o, stars }));
    }
    part("coins", frame.coins.rect, frame.coins.rect, () => paintCoins(this, ctx, frame.coins.rect, { ...o, coins }));
    if (frame.tool || tool) {
      const r = FRAME.tool;
      part(tool?.id ?? "home", r, r, () => (tool?.draw ?? homeGlyph)(ctx, r.x + r.width / 2, r.y + r.height / 2, COLORS.text));
    }
  }

  // The words of the tabs; the lit one is bright, over the mint line that glides from tab to tab.
  drawTabs(ctx, frame, { parts, px }, part, progress) {
    const style = tabStyle(this, ctx, frame.tabs);
    const words = frame.tabs.map((t) => {
      const w = this.measureLabel(ctx, t.word, style);
      return { t, w, x: t.rect.x + (t.rect.width - w) / 2 };
    });
    const lit = words.find(({ t }) => t.active) ?? words[0];
    const line = this.game?.rehearsal ? { x: lit.x, w: lit.w } : lineAt(nowMs(), lit.x, lit.w, calm());
    const fresh = marksOf(progress).tabs[sectionOf(this.sceneName)] ?? {};
    for (const { t, w, x } of words) {
      part(`tab:${t.id}`, t.rect, t.rect, () => {
        ctx.save();
        ctx.globalAlpha *= TAB_DIM + (1 - TAB_DIM) * litShare(t.rect, line);
        this.kitLabel(ctx, t.word, x, t.rect.y + t.rect.height / 2, { ...style, kind: "tab", owner: t.rect });
        ctx.restore();
        const dot = this.dotShare(`dot:${t.id}`, Boolean(fresh[t.id]));
        if (dot <= 0) return;
        ctx.save();
        ctx.globalAlpha *= dot;
        paintDot(ctx, parts, px, t.rect, x, w);
        ctx.restore();
      });
    }
    paintLine(ctx, lit.t.rect, line);
  }

  // Another page of the same place (a tab): `change` shows it. The old page slides away inside `region` (a design
  // rect; the whole screen without one) to the side `dir`, when the game travels; else it is a cut. spare: a rect in
  // the bottom right corner of the region that is the same on both pages and stays.
  goPage(game, payload, change, { region = null, spare = null, dir = 1 } = {}) {
    const g = game ?? this.game;
    const turn = () => {
      this.payload = payload;
      change();
    };
    if (typeof g?.travel !== "function") {
      turn();
      return true;
    }
    const { scale, offsetX, offsetY } = this.transform;
    const css = (r) => r && { x: offsetX + r.x * scale, y: offsetY + r.y * scale, width: r.width * scale, height: r.height * scale };
    return g.travel(this.sceneName, payload, { kind: "slide", region: css(region), spare: css(spare), dir, change: turn }) !== false;
  }

  toDesign(pointer) {
    const { scale, offsetX, offsetY } = this.transform;
    return { x: (pointer.x - offsetX) / scale, y: (pointer.y - offsetY) / scale };
  }

  // The dialog while it owns input: open, or in its close fade. Null once the fade is over (also when no frame
  // drew it to the end).
  activeDialog() {
    const d = this.dlg;
    if (d && d.closingAtMs != null && nowMs() - d.closingAtMs >= MOTION.fadeMs) this.dlg = null;
    return this.dlg;
  }

  // Open dialog: only its buttons, its panel (blocks) and the scrim are hit. Closing dialog: one full-screen
  // blocker, so a tap through the fading scrim reaches nothing. No dialog: the screen controls.
  hitList() {
    const d = this.activeDialog();
    if (!d) return this.controls;
    return d.closingAtMs == null ? d.controls : [d.blocker];
  }

  controlAt(p) {
    // New controls hit on `touch` exactly. Old small targets get padding up to the 48 px minimum.
    const c = this.hitList().find((c) => !c.disabled && (c.touch ? inRect(p, c.touch) : inRect(p, c.rect, Math.max(0, (HIT.min - Math.min(c.rect.width, c.rect.height)) / 2))));
    return c?.blocker ? undefined : c;
  }

  // A touch at this point (CSS px) is on BACK (Game.isEcho).
  isBackAt(pointer) {
    return this.controlAt(this.toDesign(pointer))?.id === "back";
  }

  findControl(id) {
    return this.hitList().find((c) => c.id === id);
  }

  // Release on a touch control (pointer-up on it, or pressFocused): click sound, then the locked shake, or an
  // action that fires no sooner than MOTION.pressMs after the press began. A new press replaces a waiting one.
  // The click carries the sound the control wishes (`sound`); a locked control always sounds locked.
  activate(c, game) {
    const now = nowMs();
    const sound = c.locked ? "pod_locked" : c.sound;
    (game ?? this.game)?.eventBus?.emit("ui_click", sound ? { source: c.id, sound } : { source: c.id });
    let st = this.pressAt.get(c.id);
    if (!st) {
      st = { downMs: now, upMs: null, from: 0 };
      this.pressAt.set(c.id, st);
    }
    if (c.locked) {
      this.shakes.set(c.id, now);
      st.upMs = now;
      return;
    }
    // The press stays visible until the action fires.
    const fireAtMs = st.downMs + MOTION.pressMs;
    st.upMs = Math.max(now, fireAtMs);
    this.pending = { id: c.id, fireAtMs, onPress: c.onPress, rect: c.visual ?? c.touch, touch: c.touch };
    if (now >= fireAtMs) this.firePending(game);
  }

  // Keyboard focus (section 3 "focused"): enabled touch controls in hit-list order; inside a dialog only its
  // buttons. Returns the focused id (null when nothing can take focus).
  moveFocus(step = 1) {
    const list = this.focusable();
    const n = list.length;
    if (!n) return (this.focusId = null);
    const i = list.findIndex((c) => c.id === this.focusId);
    const next = i < 0 ? (step > 0 ? 0 : n - 1) : (((i + step) % n) + n) % n;
    return (this.focusId = list[next].id);
  }

  // Enter or Space on the focused control: the same press, sound and hold as a tap. True when it acted.
  pressFocused(game) {
    const c = this.focusable().find((x) => x.id === this.focusId);
    if (c) this.pressKey(c, game);
    return Boolean(c);
  }

  // A key presses this control: a locked one shakes, as under a tap.
  pressKey(c, game) {
    this.pressDown(c, game);
    this.activate(c, game);
  }

  focusable() {
    return this.hitList().filter((c) => c.touch && c.onPress && !c.disabled && !c.blocker && !c.noKey);
  }

  releasePress(id, ms) {
    const st = this.pressAt.get(id);
    if (st && st.upMs == null) st.upMs = ms;
  }

  // The control stays pressed until the scene is left (an iris closes on a key that is down).
  holdPress(id) {
    const st = this.pressAt.get(id);
    if (st) st.upMs = null;
  }

  // A press begins. Its shape starts from the value on screen, so a press during a release does not jump; ui_down
  // goes out in the same call, for the vibration (platform/haptics.js).
  pressDown(c, game) {
    const now = nowMs();
    this.pressAt.set(c.id, { downMs: now, upMs: null, from: this.pressValue(c.id, now) });
    (game ?? this.game)?.eventBus?.emit("ui_down", { source: c.id, haptic: this.hapticOf(c) });
  }

  // The vibration a press asks for: light on a locked tap, medium on the key that starts a match (the primary key of
  // a screen), none on other presses. A button of a dialog starts no match, whatever its kind. A control may wish
  // its own (`haptic`): "none" on a primary key that starts no match, "medium" on a dialog button that starts one.
  hapticOf(c) {
    if (c.locked) return "light";
    if (c.haptic) return c.haptic === "none" ? null : c.haptic;
    if (this.dlg?.controls?.includes(c)) return null;
    return c.kind === "primary" || this.keyIds.has(c.id) ? "medium" : null;
  }

  // A named voice of the synth (SFX in src/audio/synthAudio.js), in the frame that asks for it: the one way a scene
  // plays a sound with a picture event. wait: seconds until it starts.
  sound(name, wait = 0) {
    this.game?.eventBus?.emit("tower:sfx", wait > 0 ? { name, wait } : { name });
  }

  handlePointerDown(pointer, game) {
    if (pointer.echo) return true; // the second tap of a double tap (Game.isEcho)
    const c = this.controlAt(this.toDesign(pointer));
    if (c?.touch) {
      this.kitPressed.set(pointer.id, c.id);
      this.pressDown(c, game);
    } else if (c) {
      this.pressed.set(pointer.id, c.id);
      this.pressT.set(c.id, 1);
    }
    return true;
  }

  // Sliding off a touch control cancels its press.
  handlePointerMove(pointer) {
    const id = this.kitPressed.get(pointer?.id);
    if (id) {
      const c = this.findControl(id);
      if (!c || !inRect(this.toDesign(pointer), c.touch)) {
        this.kitPressed.delete(pointer.id);
        this.releasePress(id, nowMs());
      }
    }
    return true;
  }

  handlePointerUp(pointer, game) {
    const kid = this.kitPressed.get(pointer.id);
    if (kid) {
      this.kitPressed.delete(pointer.id);
      const c = this.controlAt(this.toDesign(pointer));
      if (!c || c.id !== kid) this.releasePress(kid, nowMs());
      else this.activate(c, game);
      return true;
    }
    const id = this.pressed.get(pointer.id);
    this.pressed.delete(pointer.id);
    if (!id) return true;
    const c = this.controlAt(this.toDesign(pointer));
    if (c && c.id === id) {
      game?.eventBus?.emit("ui_click", { source: id });
      this.fired = { id, rect: c.rect, touch: c.rect };
      try {
        c.onPress(game ?? this.game);
      } finally {
        this.fired = null;
      }
    }
    return true;
  }

  // The fingers on a page that scrolls. `rest` is what the page needs to know of one that came down. `this.drag` is the
  // one the page follows: the first that moves far enough (the scene sets d.moved), so a thumb that rests on the screen
  // stops nobody. d.quiet: this finger taps nothing any more.
  fingerDown(pointer, rest) {
    const d = { id: pointer.id, from: this.toDesign(pointer), moved: false, quiet: Boolean(pointer.echo), ...rest };
    this.fingers.set(d.id, d);
    if (!this.drag?.moved) this.drag = d;
    return d;
  }

  // The finger that moves now, when the page may follow it. Null: another one drags, a dialog is open, or it came down
  // elsewhere. A finger that swipes along beside the one that drags is out: it neither takes the page over later nor taps.
  fingerMoves(pointer) {
    const d = this.fingers.get(pointer.id);
    if (!d || this.activeDialog()) return null;
    if (!this.drag?.moved) this.drag = d;
    if (this.drag === d) return d;
    const p = this.toDesign(pointer);
    if (Math.hypot(p.x - d.from.x, p.y - d.from.y) >= DRAG_PX) {
      this.fingers.delete(d.id);
      ScreenBase.prototype.handlePointerCancel.call(this, pointer);
    }
    return null;
  }

  fingerUp(pointer) {
    const d = this.fingers.get(pointer.id) ?? null;
    this.fingers.delete(pointer.id);
    if (this.drag === d) this.drag = null;
    return d;
  }

  dropFingers() {
    this.fingers.clear();
    this.drag = null;
  }

  // A finger begins to drag: from now on no finger that is down taps.
  cancelPresses() {
    for (const d of this.fingers.values()) d.quiet = true;
    for (const id of [...this.pressed.keys(), ...this.kitPressed.keys()]) ScreenBase.prototype.handlePointerCancel.call(this, { id });
  }

  handlePointerCancel(pointer) {
    this.pressed.delete(pointer.id);
    const kid = this.kitPressed.get(pointer.id);
    if (kid) {
      this.kitPressed.delete(pointer.id);
      this.releasePress(kid, nowMs());
    }
    return true;
  }

  // Draw helpers ------------------------------------------------------------
  // Per frame: the backing scale (dpr) the canvas is drawn at, and a fresh kit log.
  startFrame(ctx) {
    busy.travel = Boolean(this.game?.travelling);
    const m = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
    this.dpr = (m && Math.hypot(m.a, m.b)) || Number(this.game?.dpr) || 1;
    this.squash = 1;
    if (DEV) {
      this.kitLog = [];
      globalThis.__kitLog = this.kitLog;
    }
  }

  // New screens: the black field and the design box, without the old structure-tinted glow (Home and Settings
  // carry no `structure` colour). Pair with endBox().
  beginScreen(ctx, { map = this.map, stage = null, light = stage ? undefined : FAR_LIGHT, veil = stage ? 0 : 0.55, ahead = false } = {}) {
    this.startFrame(ctx);
    const { scale, offsetX, offsetY } = this.transform;
    ctx.save();
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, this.width, this.height);
    menuWorld.draw(ctx, { width: this.width, height: this.height, transform: this.transform, dpr: this.dpr, map, now: nowMs(), quiet: calm(), stage, light, veil, ahead });
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
  }

  // A place with a look of its own (the hero hall, the workshop, the level map): paint(ctx, view) draws what stands
  // still, once per screen size, over the whole view in design px. The picture lives in the place cache, so it can be
  // painted ahead and survives the scene. Pair with endBox().
  beginPlace(ctx, key, paint) {
    this.startFrame(ctx);
    const { scale, offsetX, offsetY } = this.transform;
    const picture = placeCache.take(this.placeKey(key, this.dpr), () => this.paintPlace(paint, this.dpr));
    ctx.save();
    ctx.drawImage(picture, 0, 0, this.width, this.height);
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
  }

  placeKey(name, dpr) {
    return `${name}|${this.width}x${this.height}@${Math.min(PLACE_PX, dpr)}`;
  }

  paintPlace(paint, dpr) {
    const { scale, offsetX, offsetY } = this.transform;
    const v = { left: -offsetX / scale, right: (this.width - offsetX) / scale, top: -offsetY / scale, bottom: (this.height - offsetY) / scale };
    const px = Math.min(PLACE_PX, dpr);
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(this.width * px);
    canvas.height = Math.ceil(this.height * px);
    const c = canvas.getContext("2d");
    c.scale(px, px);
    c.translate(offsetX, offsetY);
    c.scale(scale, scale);
    paint(c, { ...v, width: v.right - v.left, height: v.bottom - v.top });
    return canvas;
  }

  beginBox(ctx) {
    this.startFrame(ctx);
    const { scale, offsetX, offsetY } = this.transform;
    ctx.save();
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    // Faint stage light so the black has value.
    const g = ctx.createRadialGradient(DESIGN_BOX.width / 2, DESIGN_BOX.height * 0.35, 10, DESIGN_BOX.width / 2, DESIGN_BOX.height * 0.35, DESIGN_BOX.width * 0.6);
    g.addColorStop(0, withAlpha(COLORS.structure, 0.07));
    g.addColorStop(1, withAlpha(COLORS.structure, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, DESIGN_BOX.width, DESIGN_BOX.height);
  }

  endBox(ctx) {
    ctx.restore();
  }

  withPress(ctx, c, paint) {
    const t = this.pressT.get(c.id) ?? 0;
    const s = 1 - (1 - MOTION.pressScale) * t;
    const cx = c.rect.x + c.rect.width / 2;
    const cy = c.rect.y + c.rect.height / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.translate(-cx, -cy);
    paint();
    ctx.restore();
  }

  // Primary: the one accent button. Secondary: outline. Sub text sits under the main text.
  button(ctx, c, text, sub = "", kind = c.kind ?? "secondary") {
    this.withPress(ctx, c, () => {
      const r = c.rect;
      const cx = r.x + r.width / 2;
      const cy = r.y + r.height / 2;
      if (kind === "primary") {
        ctx.save();
        ctx.shadowColor = COLORS.accentGlow;
        ctx.shadowBlur = 32;
        panel(ctx, r, { fill: COLORS.accent, stroke: null, radius: RADII.control });
        ctx.restore();
        label(ctx, text, cx, sub ? cy - 9 : cy + 1, { size: 24, display: true, color: COLORS.accentInk, align: "center" });
        if (sub) label(ctx, sub, cx, cy + 17, { size: 11, color: COLORS.accentInk, align: "center" });
      } else {
        panel(ctx, r, { fill: COLORS.surface2, stroke: c.highlight ? COLORS.accent : COLORS.lineStrong, radius: RADII.control, width: c.highlight ? 2 : 1 });
        label(ctx, text, cx, sub ? cy - 8 : cy + 1, { size: sub ? 13 : 13, color: c.disabled ? COLORS.dim : COLORS.text, align: "center" });
        if (sub) label(ctx, sub, cx, cy + 10, { size: 11, color: c.subColor ?? COLORS.muted, align: "center" });
      }
    });
  }

  roundIcon(ctx, c, paintGlyph) {
    this.withPress(ctx, c, () => {
      const r = c.rect;
      ctx.beginPath();
      ctx.arc(r.x + r.width / 2, r.y + r.height / 2, r.width / 2, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.surface2;
      ctx.fill();
      ctx.strokeStyle = COLORS.lineStrong;
      ctx.lineWidth = 1;
      ctx.stroke();
      paintGlyph(r.x + r.width / 2, r.y + r.height / 2);
    });
  }

  // Creatures on the WebGL overlay. actors: [{ slot, heroId, x, feetY (design px), facing, dim, rim, win, glowUp, trim }]
  // rigHeight: feet to the top of the hit box, in design px. rim: hex colour (default the player's red). win: true plays
  // the full win once. glowUp and trim: see HeroLayer.render.
  renderHeroes(game, rigHeight, actors) {
    if (!heroLayer.isAvailable()) return false;
    if (this.game?.rehearsal) return false; // a frame nobody sees must not take the rigs of the lobby
    const { scale, offsetX, offsetY } = this.transform;
    // Game.travel copies the hero canvas only in a frame that drew heroes.
    const g = game ?? this.game;
    if (g && actors.length) g.heroDrawn = true;
    return heroLayer.safeRender({
      width: this.width,
      height: this.height,
      dpr: Number(game?.dpr) || 1,
      unitPx: (rigHeight * scale) / HERO_RIG_HEIGHT_UNITS,
      nowMs: nowMs(),
      reduceFlashing: this.reduceFlashing,
      actors: actors.map((a) => ({
        slot: a.slot,
        heroId: a.heroId,
        x: offsetX + a.x * scale,
        y: offsetY + a.feetY * scale,
        facing: a.facing,
        rimColor: a.rim,
        dim: a.dim,
        win: a.win,
        glowUp: a.glowUp,
        trim: a.trim,
        arm: a.arm,
        turn: a.turn,
        hop: a.hop,
        tall: a.tall,
        poke: a.poke,
      })),
    });
  }

  // A soft spotlight cone and floor ellipse behind a fighter (2D, under the WebGL rig).
  spotlight(ctx, x, feetY, h, color = COLORS.structure, strength = 0.14) {
    const top = feetY - h * 1.9;
    const g = ctx.createLinearGradient(0, top, 0, feetY);
    g.addColorStop(0, withAlpha(color, 0));
    g.addColorStop(1, withAlpha(color, strength));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 22, top);
    ctx.lineTo(x + 22, top);
    ctx.lineTo(x + h * 0.62, feetY);
    ctx.lineTo(x - h * 0.62, feetY);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, feetY, h * 0.55, 9, 0, 0, Math.PI * 2);
    ctx.fillStyle = withAlpha(color, strength * 1.4);
    ctx.fill();
  }

  // ===== New parts (DESIGN-DIRECTION.md section 3) ===========================================================

  // Text in screen space at its real px size (2.2): the size comes from fontPx(), the position is mapped through
  // the current transform (box, and the squash of a press) and rounded to whole backing px, so the letters stay
  // sharp while their control moves. fit: a text wider than this goes without its letter spacing. Returns the width in
  // design px.
  kitLabel(ctx, text, x, y, { size = TYPE.t2, role = "caps", color = COLORS.text, align = "left", kind = "label", owner = null, fit = Infinity } = {}) {
    // Missing data (null or undefined) draws nothing, never the words "undefined" or "null".
    const str = text == null ? "" : String(text);
    if (!str) return 0;
    const m = ctx.getTransform();
    const st = this.textStyle(ctx, size, role, m);
    if (fit < Infinity && this.measureLabel(ctx, str, { size, role }) > fit) st.track = 0;
    const bx = m.a * x + m.c * y + m.e;
    const by = m.b * x + m.d * y + m.f;
    // Letter spacing trails the last letter: move centred and right text so the letters sit on the anchor.
    const corr = align === "center" ? st.track / 2 : align === "right" ? st.track : 0;
    const sx = Math.round(bx + corr * this.dpr) / this.dpr;
    const sy = Math.round(by) / this.dpr;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.font = st.font;
    ctx.letterSpacing = `${st.track}px`;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(str, sx, sy);
    const advance = ctx.measureText(str).width;
    ctx.restore();
    const width = (advance - st.track) / st.unitX;
    if (DEV) {
      const left = align === "center" ? sx - advance / 2 : align === "right" ? sx - advance : sx;
      const { offsetX, offsetY, scale } = this.transform;
      this.kitLog.push({
        text: str,
        realPx: st.px,
        kind,
        rect: rect((left - offsetX) / scale, (sy - st.px / 2 - offsetY) / scale, (advance - st.track) / scale, st.px / scale),
        owner: owner ? rect(owner.x, owner.y, owner.width, owner.height) : null,
      });
    }
    return width;
  }

  // Width in design px of a kitLabel() with the same options, without drawing it.
  measureLabel(ctx, text, { size = TYPE.t2, role = "caps" } = {}) {
    if (text == null || text === "") return 0;
    const m = ctx.getTransform();
    const st = this.textStyle(ctx, size, role, m);
    ctx.save();
    ctx.font = st.font;
    ctx.letterSpacing = `${st.track}px`;
    const advance = ctx.measureText(String(text)).width;
    ctx.restore();
    return (advance - st.track) / st.unitX;
  }

  // m: the matrix the text is drawn under. The letters take its area scale, so text in a part that is drawn scaled
  // scales with it. The squash of a press (kitPress) is taken out: it moves a label and keeps its size, so no letter
  // changes size or shape under a finger. unitX: real px per design px along x, for widths.
  textStyle(ctx, size, role, m) {
    const r = ROLE[role] ?? ROLE.caps;
    const box = this.transform.scale;
    const raw = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) / (this.dpr * box * this.squash) || 1;
    const press = Math.abs(raw - 1) < 1e-9 ? 1 : raw; // 1 at rest and under a squash
    const px = Math.max(1, Math.round(fontPx(size, box) * press * this.dpr)) / this.dpr;
    // Below 800x360 the floor cannot hold: drop tracking first, let the text shrink, warn once (DEV).
    const small = box * TYPE.kMax < 1 - 1e-6;
    if (DEV && small && !this.warnedSmall) {
      this.warnedSmall = true;
      console.warn(`[uiKit] viewport ${this.width}x${this.height} is under 800x360: kit text drops below its real px size`);
    }
    const track = small ? 0 : Math.round(px * r.track * this.dpr) / this.dpr;
    return { font: `${r.weight} ${px}px ${r.family}`, px, track, press, unitX: Math.hypot(m.a, m.b) / this.dpr || box };
  }

  // A row of text and glyph segments on one line: [{ text, size, role, color } | { glyph: "star" | "check" | "lock" |
  // "coin" | a function (ctx, x, y, r, color), color, r }]. Texts are 8 apart, a glyph sits 6 from its neighbour. align "right" ends the row at x, "center"
  // centres it on x.
  kitLine(ctx, segments, x, y, { align = "left", color = COLORS.text, owner = null, kind = "label" } = {}) {
    const parts = segments.map((s) => {
      if (s.glyph) {
        const r = s.r ?? (s.glyph === "lock" ? 5 : 7);
        return { ...s, r, w: r * 2 };
      }
      return { ...s, w: this.measureLabel(ctx, s.text, s) };
    });
    let total = 0;
    parts.forEach((p, i) => {
      if (i > 0) p.gapBefore = p.gap ?? (p.glyph || parts[i - 1].glyph ? 6 : 8);
      total += (p.gapBefore ?? 0) + p.w;
    });
    let cx = align === "right" ? x - total : align === "center" ? x - total / 2 : x;
    for (const p of parts) {
      cx += p.gapBefore ?? 0;
      const c = p.color ?? color;
      if (p.glyph === "star") star(ctx, cx + p.r, y, p.r, c);
      else if (p.glyph === "lock") lockGlyph(ctx, cx + p.r, y, c);
      else if (p.glyph === "check") checkGlyph(ctx, cx + p.r, y, p.r, c, p.done ?? true);
      else if (p.glyph === "coin") coinGlyph(ctx, cx + p.r, y, p.r);
      else if (p.glyph) p.glyph(ctx, cx + p.r, y, p.r, c);
      else this.kitLabel(ctx, p.text, cx, y, { size: p.size, role: p.role, color: c, kind, owner });
      cx += p.w;
    }
    return total;
  }

  // Press frame for every new control (lobby.md 4), all read from time. Down: the veil at once, and within
  // MOTION.tapInMs a squash to height tapScale and width tapWide. Release: back through EASE.spring in tapOutMs, one
  // swing past rest. key: the primary key does not scale; its face sinks (state.sink, design px). A locked control
  // gets the veil and, on release, the shake. With REDUCE FLASHING: the veil only, and a stroke flash for the shake.
  // Then the keyboard focus ring. paint(visualRect, { pressed: the veil 0..1, lockFlash, shape, sink }).
  kitPress(ctx, c, paint, { key = false } = {}) {
    const now = nowMs();
    const v = c.visual ?? c.touch;
    const quiet = calm();
    const t = c.disabled ? 0 : this.pressAmount(c.id, now);
    const shakeAt = this.shakes.get(c.id);
    const shakeT = shakeAt == null ? 1 : (now - shakeAt) / MOTION.fadeMs;
    if (shakeAt != null && shakeT >= 1) this.shakes.delete(c.id);
    const shaking = shakeT < 1;
    const dx = shaking && !quiet ? 3 * Math.sin(shakeT * Math.PI * 4) : 0;
    const shape = quiet || c.disabled || c.locked ? 0 : this.pressValue(c.id, now);
    const pop = quiet || c.disabled ? 1 : this.popScale(c.id, v, now);
    const sx = pop * (key ? 1 : 1 + (MOTION.tapWide - 1) * shape);
    const sy = pop * (key ? 1 : 1 - (1 - MOTION.tapScale) * shape);
    const cx = v.x + v.width / 2;
    const cy = v.y + v.height / 2;
    ctx.save();
    ctx.translate(cx + dx, cy);
    ctx.scale(sx, sy);
    ctx.translate(-cx, -cy);
    const outer = this.squash;
    this.squash = outer * Math.sqrt(sx * sy);
    paint(v, { pressed: t, lockFlash: shaking && quiet, shape, sink: key ? MOTION.keySinkPx * shape : 0 });
    this.squash = outer;
    if (this.focusId === c.id) {
      ctx.beginPath();
      ctx.roundRect(v.x - 3, v.y - 3, v.width + 6, v.height + 6, (c.radius ?? RADII.control) + 3);
      ctx.strokeStyle = COLORS.text;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  // The size of a control that a place has closed into: up fast and back to 1 within MOTION.popMs.
  popScale(id, r, now) {
    const at = this.pops.get(id);
    if (at == null) return 1;
    const t = (now - at) / MOTION.popMs;
    if (t >= 1) {
      this.pops.delete(id);
      return 1;
    }
    return 1 + Math.min(MOTION.bumpScale - 1, POP_PX / Math.max(r.width, r.height)) * Math.sin(Math.PI * EASE.outQuad(t));
  }

  // The veil of a press, 0..1: full from the touch on, gone MOTION.releaseMs after the release.
  pressAmount(id, now) {
    const st = this.pressAt.get(id);
    if (!st) return 0;
    if (st.upMs == null || now < st.upMs) return 1;
    const t = (now - st.upMs) / MOTION.releaseMs;
    if (t >= 1) {
      if (pressOver(st, now)) this.pressAt.delete(id); // the shape may still swing
      return 0;
    }
    return 1 - EASE.outQuad(t);
  }

  // The shape of a press (ui/motion.js press()): 0 at rest, 1 held down, a little under 0 while the release swings
  // past rest.
  pressValue(id, now) {
    return pressShape(this.pressAt.get(id), now);
  }

  // 0..1 progress of a change of `value` under `key` (first sight = done). calmCut: instant when REDUCE FLASHING
  // is on (a movement, such as the toggle pill). Colour fades (chip select) keep their time.
  changeProgress(key, value, ms, ease, { calmCut = false } = {}) {
    const now = nowMs();
    const a = this.anims.get(key);
    if (!a) {
      this.anims.set(key, { value, atMs: Number.NEGATIVE_INFINITY });
      return 1;
    }
    if (a.value !== value) {
      a.value = value;
      a.atMs = now;
    }
    if (calmCut && calm()) return 1;
    const t = (now - a.atMs) / ms;
    return t >= 1 ? 1 : ease(clamp01(t));
  }

  // How much of a mint dot shows, 0..1: it is there at once, and fades when what was new under it has been seen.
  dotShare(key, on) {
    const t = this.changeProgress(key, on, MOTION.releaseMs, EASE.outQuad, { calmCut: true });
    return on ? 1 : 1 - t;
  }

  highlight(ctx, r, t, radius = RADII.control) {
    if (t <= 0) return;
    ctx.save();
    ctx.globalAlpha *= t;
    panel(ctx, r, { fill: COLORS.surface3, stroke: null, radius });
    ctx.restore();
  }

  // How a share went (platform/share.js), in place of the label of its control for MOTION.holdMs: a check and COPIED, or
  // NOT SENT. A share sheet that was used or closed needs no word.
  markShared(id, result) {
    if (result === "copied" || result === "failed") this.copied.set(id, { result, untilMs: nowMs() + MOTION.holdMs });
  }

  copiedLabel(ctx, c, cx, cy, opts) {
    const mark = this.copied.get(c.id);
    if (!mark) return false;
    if (nowMs() >= mark.untilMs) {
      this.copied.delete(c.id);
      return false;
    }
    if (mark.result === "failed") {
      this.kitLabel(ctx, "NOT SENT", cx, cy, { ...opts, align: "center", owner: c.visual ?? c.touch });
      return true;
    }
    const w = this.measureLabel(ctx, "COPIED", opts) + 20;
    checkGlyph(ctx, cx - w / 2 + 7, cy, 7, opts.color, true);
    this.kitLabel(ctx, "COPIED", cx - w / 2 + 20, cy, { ...opts, align: "left", owner: c.visual ?? c.touch });
    return true;
  }

  // Glow under a primary, blurred once per size and resize, then drawn as an image.
  glowSprite(w, h) {
    const unit = this.dpr * this.transform.scale;
    const key = `glow:${w}x${h}@${unit}`;
    let g = this.cache.get(key);
    if (g) return g;
    const pad = GLOW_BLUR * 1.5;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.ceil((w + pad * 2) * unit));
    canvas.height = Math.max(1, Math.ceil((h + pad * 2) * unit));
    const sctx = canvas.getContext("2d");
    sctx.scale(canvas.width / (w + pad * 2), canvas.height / (h + pad * 2));
    sctx.shadowColor = COLORS.accentGlow;
    sctx.shadowBlur = GLOW_BLUR * unit;
    panel(sctx, rect(pad, pad, w, h), { fill: COLORS.accentGlow, stroke: null, radius: RADII.control });
    g = { canvas, pad };
    this.keep(key, g);
    return g;
  }

  cached(key, build) {
    let v = this.cache.get(key);
    if (!v) {
      v = build();
      this.keep(key, v);
    }
    return v;
  }

  // Into the scene's cache; over CACHE_MAX entries the oldest goes.
  keep(key, value) {
    this.cache.set(key, value);
    if (this.cache.size > CACHE_MAX) this.cache.delete(this.cache.keys().next().value);
  }

  // 1 Primary: the one filled accent control. hero: d1 label (Home PLAY), else d2 (dialogs, Result).
  // A thick key: a deep base that stands still, and a face with light from above that sinks MOTION.keySinkPx into
  // it under a press and comes back up with the spring of every release. The key does not scale.
  primary(ctx, c, text, { sub = "", hero = false } = {}) {
    this.keyIds.add(c.id);
    this.kitPress(ctx, c, (r, st) => {
      const glow = this.glowSprite(r.width, r.height);
      ctx.drawImage(glow.canvas, r.x - glow.pad, r.y - glow.pad, r.width + glow.pad * 2, r.height + glow.pad * 2);
      // Where the face has gone down, the base no longer shows over it.
      const down = Math.max(0, st.sink);
      const body = down > 0 ? rect(r.x, r.y + down, r.width, r.height - down) : r;
      panel(ctx, body, { fill: COLORS.accentDeep, stroke: null, radius: RADII.control });
      ctx.save();
      ctx.translate(0, st.sink);
      const face = rect(r.x, r.y, r.width, r.height - KEY_BASE);
      panel(ctx, face, {
        fill: this.cached(`face:${r.y},${r.height}`, () => {
          const g = ctx.createLinearGradient(0, face.y, 0, face.y + face.height);
          g.addColorStop(0, COLORS.accentTop);
          g.addColorStop(0.35, COLORS.accent);
          g.addColorStop(1, COLORS.accent);
          return g;
        }),
        stroke: null, radius: RADII.control,
      });
      if (hero && !calm()) this.shine(ctx, face);
      ctx.restore();
      this.highlight(ctx, body, st.pressed);
      ctx.save();
      ctx.translate(0, st.sink);
      const cx = r.x + r.width / 2;
      const cy = r.y + (r.height - KEY_BASE) / 2;
      const main = { size: hero ? TYPE.d1 : TYPE.d2, role: "display", color: COLORS.accentInk };
      if (!this.copiedLabel(ctx, c, cx, cy, { ...main, kind: "primary" })) {
        this.kitLabel(ctx, text, cx, sub ? cy - (hero ? 10 : 8) : cy, { ...main, align: "center", kind: "primary", owner: r });
        if (sub) this.kitLabel(ctx, sub, cx, cy + (hero ? 20 : 14), { color: COLORS.accentInk, align: "center", kind: "sub", owner: r });
      }
      ctx.restore();
    }, { key: true });
  }

  // 2 Secondary: surface2, 1 px lineStrong, t1 caps label. 3 Outline: the same without fill, destructive only.
  // A band of light crosses the face now and then: the eye finds the main button.
  shine(ctx, r) {
    const t = (nowMs() % SHINE.everyMs) / SHINE.ms;
    if (t >= 1) return;
    const x = r.x - 60 + (r.width + 120) * EASE.inOutCubic(t);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.width, r.height, RADII.control);
    ctx.clip();
    ctx.globalAlpha *= 0.45;
    ctx.fillStyle = COLORS.impact;
    ctx.beginPath();
    ctx.moveTo(x, r.y);
    ctx.lineTo(x + 26, r.y);
    ctx.lineTo(x - 4, r.y + r.height);
    ctx.lineTo(x - 30, r.y + r.height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  secondary(ctx, c, text, { sub = "" } = {}) {
    this.plainButton(ctx, c, text, sub, COLORS.surface2, "secondary");
  }

  outline(ctx, c, text) {
    this.plainButton(ctx, c, text, "", null, "outline");
  }

  plainButton(ctx, c, text, sub, fill, kind) {
    this.kitPress(ctx, c, (r, st) => {
      if (fill) glass(ctx, r);
      else {
        ctx.beginPath();
        ctx.roundRect(r.x, r.y, r.width, r.height, RADII.control);
        ctx.strokeStyle = COLORS.lineStrong;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      this.highlight(ctx, r, st.pressed);
      const cx = r.x + r.width / 2;
      const cy = r.y + r.height / 2;
      const fit = r.width - 2 * SPACE.s3;
      const size = this.measureLabel(ctx, text, { size: TYPE.t1 }) > fit ? TYPE.t2 : TYPE.t1; // a long word in a narrow button
      const opts = { size, fit, color: c.disabled ? COLORS.dim : COLORS.text };
      if (this.copiedLabel(ctx, c, cx, cy, { ...opts, kind })) return;
      this.kitLabel(ctx, text, cx, sub ? cy - 8 : cy, { ...opts, align: "center", kind, owner: r });
      if (sub) this.kitLabel(ctx, sub, cx, cy + 12, { color: COLORS.muted, align: "center", kind: "sub", owner: r });
    });
  }

  // 5 Chip: rest surface2 + line, label t2 muted; selected accentSoft + 2 px accent, label text (150 ms outQuad);
  // locked (c.locked): name on top, lock + "AT n" + star below, all muted, rest fill. dot: something new lies on it.
  chip(ctx, c, text, { selected = false, lockAt = null, picture = null, dot = false } = {}) {
    const p = this.changeProgress(`chip:${c.id}`, Boolean(selected), MOTION.fadeMs, EASE.outQuad);
    const on = selected ? p : 1 - p;
    this.kitPress(ctx, c, (r, st) => {
      glass(ctx, r, { stroke: st.lockFlash ? COLORS.text : COLORS.line });
      if (picture) this.picture(ctx, r, picture, c.locked ? 0.3 : 0.6 + 0.4 * on);
      if (on > 0) {
        ctx.save();
        ctx.globalAlpha *= on;
        panel(ctx, r, { fill: picture ? "transparent" : COLORS.accentSoft, stroke: COLORS.accent, radius: RADII.control, width: 2 });
        ctx.restore();
      }
      this.highlight(ctx, r, st.pressed);
      const cx = r.x + r.width / 2;
      if (c.locked) {
        this.kitLabel(ctx, text, cx, r.y + 19, { color: COLORS.muted, align: "center", kind: "chip", owner: r });
        const segs = [{ glyph: "lock" }, { text: `AT ${lockAt ?? "?"}` }, { glyph: "star", r: STAR_R.small }];
        this.kitLine(ctx, segs, cx, r.y + 38, { align: "center", color: COLORS.muted, owner: r, kind: "chip" });
        return;
      }
      const color = c.disabled ? COLORS.dim : on >= 0.5 || picture ? COLORS.text : COLORS.muted;
      this.kitLabel(ctx, text, cx, picture ? r.y + r.height - 13 : r.y + r.height / 2, { color, align: "center", kind: "chip", owner: r });
      if (!dot) return;
      ctx.beginPath();
      ctx.arc(r.x + r.width - DOT.in, r.y + DOT.in, DOT.r, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.accent;
      ctx.fill();
    });
  }

  // 6 Toggle: track 104x36 at (x, y); OFF left, ON right; the active half carries the pill (150 ms inOutCubic, at
  // once with REDUCE FLASHING). Disabled: the pill is surface3 on either half, so no accent.
  // A picture that fills a control, with a dark foot so a label on it stays readable.
  picture(ctx, r, image, alpha = 1) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(r.x + 1, r.y + 1, r.width - 2, r.height - 2, RADII.control - 1);
    ctx.clip();
    ctx.globalAlpha *= alpha;
    ctx.drawImage(image, r.x, r.y, r.width, r.height);
    ctx.restore();
    panel(ctx, rect(r.x + 1, r.y + r.height - 25, r.width - 2, 24), { fill: COLORS.glass, stroke: null, radius: [0, 0, RADII.control - 1, RADII.control - 1] });
  }

  toggle(ctx, x, y, on, { id = `toggle@${x},${y}`, disabled = false } = {}) {
    const p = this.changeProgress(`toggle:${id}`, Boolean(on), MOTION.fadeMs, EASE.inOutCubic, { calmCut: true });
    const pos = on ? p : 1 - p; // 0 = OFF half, 1 = ON half
    const lit = pos >= 0.5;
    const track = rect(x, y, 104, 36);
    panel(ctx, track, { fill: COLORS.surface2, stroke: null, radius: track.height / 2 });
    const pill = rect(x + 3 + 52 * pos, y + 3, 46, 30);
    if (lit && !disabled) panel(ctx, pill, { fill: COLORS.accentSoft, stroke: COLORS.accent, radius: pill.height / 2, width: 2 });
    else panel(ctx, pill, { fill: COLORS.surface3, stroke: null, radius: pill.height / 2 });
    const word = (active) => (disabled ? COLORS.dim : active ? COLORS.text : COLORS.muted);
    this.kitLabel(ctx, "OFF", x + 26, y + 18, { color: word(!lit), align: "center", kind: "toggle", owner: track });
    this.kitLabel(ctx, "ON", x + 78, y + 18, { color: word(lit), align: "center", kind: "toggle", owner: track });
  }

  // 8 Row: the whole row is the touch target; label t1 caps at x+16; trailing toggle (on: boolean) or a right
  // arrow (arrow: true) right-aligned at x+w-16; hands: the LEFT-HANDED diagram before the toggle.
  row(ctx, c, text, { on = null, arrow = false, hands = false } = {}) {
    this.kitPress(ctx, c, (r, st) => {
      glass(ctx, r, { stroke: COLORS.line });
      this.highlight(ctx, r, st.pressed);
      const cy = r.y + r.height / 2;
      const color = c.disabled ? COLORS.dim : COLORS.text;
      this.kitLabel(ctx, text, r.x + 16, cy, { size: TYPE.t1, color, kind: "row", owner: r });
      const right = r.x + r.width - 16;
      if (typeof on === "boolean") {
        this.toggle(ctx, right - 104, cy - 18, on, { id: c.id, disabled: c.disabled });
        if (hands) handsGlyph(ctx, right - 104 - 16 - 20, cy, on, c.disabled ? COLORS.dim : COLORS.muted);
      } else if (arrow) {
        rightArrowGlyph(ctx, right - 4, cy, color);
      }
    });
  }

  // 9 Progress bar: surface2 track, accent fill, radius h/2, no glow.
  progressBar(ctx, r, fraction) {
    const f = clamp01(Number(fraction) || 0);
    panel(ctx, r, { fill: COLORS.surface2, stroke: null, radius: r.height / 2 });
    if (f <= 0) return;
    panel(ctx, rect(r.x, r.y, Math.max(r.height, r.width * f), r.height), { fill: COLORS.accent, stroke: null, radius: r.height / 2 });
  }

  // 10 Unboxed block: a header line centred at y (left muted, right text; strings or kitLine segments), then its
  // rule 12 below: a 4 px progress bar when `fraction` is a number, else a 1 px line. No panel.
  block(ctx, { x, y, width }, { left = [], right = [], fraction = null, rule = true } = {}) {
    const owner = rect(x, y - 12, width, 24);
    const segs = (v) => (typeof v === "string" ? [{ text: v }] : v);
    if (left.length) this.kitLine(ctx, segs(left), x, y, { color: COLORS.muted, owner, kind: "block" });
    if (right.length) this.kitLine(ctx, segs(right), x + width, y, { align: "right", color: COLORS.text, owner, kind: "block" });
    if (typeof fraction === "number") this.progressBar(ctx, rect(x, y + 12, width, 4), fraction);
    else if (rule) {
      ctx.fillStyle = COLORS.line;
      ctx.fillRect(x, y + 12, width, 1);
    }
  }

  // A secondary-look tappable with custom content (Home Daily tile). paint(visualRect, state).
  tile(ctx, c, paint) {
    this.kitPress(ctx, c, (r, st) => {
      // Locked tap with REDUCE FLASHING: section 4 says the stroke turns lineStrong, but the tile already rests on
      // lineStrong, so that would show nothing. The flash steps one level up to `text` (deliberate deviation).
      glass(ctx, r, { stroke: st.lockFlash ? COLORS.text : COLORS.lineStrong });
      this.highlight(ctx, r, st.pressed);
      paint(r, st);
    });
  }

  // 13a Stage light: spotlight cone from the band (y 76) to the feet and a grey floor glow. The rig itself is drawn by
  // renderHeroes() after endBox(); without WebGL a disc in heroColor stands in.
  // A soft light in the colour of the hero behind it, breathing slowly.
  stageLight(ctx, { x, feetY, rig, heroColor = COLORS.muted, tint = COLORS.text }) {
    const y = feetY - rig * 0.5;
    const r = rig * 0.95;
    ctx.save();
    ctx.globalAlpha *= calm() ? 0.8 : 0.8 + 0.2 * Math.sin(nowMs() / 900);
    ctx.fillStyle = this.cached(`aura:${x},${y},${tint}`, () => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, withAlpha(tint, 0.4));
      g.addColorStop(0.5, withAlpha(tint, 0.14));
      g.addColorStop(1, withAlpha(tint, 0));
      return g;
    });
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
    if (!heroLayer.isAvailable()) {
      ctx.beginPath();
      ctx.arc(x, feetY - rig * 0.4, rig * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = heroColor;
      ctx.fill();
    }
  }

  // 13 Fighter stage: the stage light and the plate (name d2, a t2 muted line under it, an arrow, the new-item dot).
  // The whole stage is c.touch; the plate shows the press.
  fighterStage(ctx, c, { name, sub, plate, fighter, heroColor, tint, dot = false }) {
    this.stageLight(ctx, { ...fighter, heroColor, tint });
    this.kitPress(ctx, { ...c, visual: plate }, (r, st) => {
      glass(ctx, r);
      this.highlight(ctx, r, st.pressed);
      this.kitLabel(ctx, name, r.x + 16, r.y + 20, { size: TYPE.d2, role: "display", kind: "plate", owner: r });
      this.kitLabel(ctx, sub, r.x + 16, r.y + 42, { color: COLORS.muted, kind: "plate", owner: r });
      rightArrowGlyph(ctx, r.x + r.width - 20, r.y + r.height / 2, COLORS.text);
      if (dot) {
        ctx.beginPath();
        ctx.arc(r.x + r.width - DOT.in, r.y + DOT.in, DOT.r, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.accent;
        ctx.fill();
      }
    });
  }

  // 11 Dialog. spec: { title, lines: [{ text, color }], buttons: [{ id, text, kind: "primary" | "outline" |
  // "secondary", width, onPress, keepOpen, sound }], safeId, height, bodyTop, top, instant }. A button closes the dialog
  // unless keepOpen; back (dialogBack) and a scrim tap choose the safe button. The dialog owns input from open
  // until its close fade ends (hitList); its actions run only while it is open and is still this.dlg.
  openDialog(spec) {
    const layout = dialogLayout(spec);
    if (DEV && (spec.lines?.length > 4 || spec.lines?.some((l) => String(l.text).length > 44))) {
      console.warn("[uiKit] dialog body over 4 lines or 44 characters a line");
    }
    const big = rect(-DESIGN_BOX.width * 10, -DESIGN_BOX.height * 10, DESIGN_BOX.width * 21, DESIGN_BOX.height * 21);
    const d = { spec, layout, openedAtMs: spec.instant ? Number.NEGATIVE_INFINITY : nowMs(), closingAtMs: null };
    const live = () => this.dlg === d && d.closingAtMs == null;
    d.safe = () => {
      if (!live()) return;
      const b = layout.buttons.find((x) => x.id === spec.safeId) ?? layout.buttons[layout.buttons.length - 1];
      if (!b?.keepOpen) this.closeDialog();
      b?.onPress?.(this.game);
    };
    // A button that only closes the sheet sounds like the way back, and so does a tap on the scrim (lobby.md 7).
    d.buttons = layout.buttons.map((b) => ({
      ...b,
      sound: b.sound ?? (b.onPress || b.keepOpen ? undefined : "back"),
      onPress: (g) => {
        if (!live()) return;
        if (!b.keepOpen) this.closeDialog();
        b.onPress?.(g);
      },
    }));
    d.controls = [...d.buttons, { id: "dialog:panel", touch: layout.panel, blocker: true }, { id: "dialog:scrim", touch: big, onPress: d.safe, sound: "back", noKey: true }];
    d.blocker = { id: "dialog:closing", touch: big, blocker: true };
    this.pending = null; // a screen action still waiting must not run under the dialog
    this.dlg = d;
    this.guardTap();
  }

  // The tap that runs now opened or closed something on this page: the next one of a double tap does nothing there.
  guardTap() {
    if (this.fired) this.game?.guardTap?.();
  }

  // Always the 150 ms fade, with or without REDUCE FLASHING (dialog() adds no rise to a close). A dialog action
  // still waiting is dropped, so back or the scrim can never run it after the safe answer.
  closeDialog() {
    const d = this.dlg;
    if (!d || d.closingAtMs != null) return;
    d.closingAtMs = nowMs();
    this.guardTap();
    if (this.pending && d.controls.some((c) => c.id === this.pending.id)) this.pending = null;
  }

  get dialogOpen() {
    return Boolean(this.dlg && this.dlg.closingAtMs == null);
  }

  // For a scene's onBack(): closes an open dialog with the safe answer. True when it did.
  dialogBack() {
    if (!this.dialogOpen) return false;
    this.dlg.safe();
    return true;
  }

  // Draws the open (or closing) dialog over the screen. Call last, inside the box.
  dialog(ctx) {
    const d = this.dlg;
    if (!d) return;
    const now = nowMs();
    let scrimA;
    let a;
    let rise = 0;
    if (d.closingAtMs != null) {
      const t = (now - d.closingAtMs) / MOTION.fadeMs;
      if (t >= 1) {
        this.dlg = null;
        return;
      }
      scrimA = 1 - EASE.outQuad(t);
      a = scrimA;
    } else {
      scrimA = EASE.outQuad((now - d.openedAtMs) / MOTION.fadeMs);
      a = EASE.outQuart((now - d.openedAtMs) / MOTION.baseMs);
      rise = calm() ? 0 : MOTION.risePx * (1 - a);
    }
    const { scale, offsetX, offsetY } = this.transform;
    ctx.save();
    ctx.globalAlpha = scrimA;
    ctx.fillStyle = COLORS.scrim;
    ctx.fillRect(-offsetX / scale, -offsetY / scale, this.width / scale, this.height / scale);
    ctx.globalAlpha = a;
    ctx.translate(0, rise);
    const { panel: p, title, body } = d.layout;
    panel(ctx, p, { fill: COLORS.dialog, stroke: COLORS.lineStrong, radius: RADII.control });
    this.kitLabel(ctx, d.spec.title ?? "", title.x, title.y, { size: TYPE.d2, role: "display", kind: "title", owner: p });
    (d.spec.lines ?? []).forEach((l, i) => {
      this.kitLabel(ctx, l.text, body[i].x, body[i].y, { size: TYPE.t1, role: "body", color: l.color ?? COLORS.text, kind: "body", owner: p });
    });
    for (const b of d.buttons) {
      if (b.kind === "primary") this.primary(ctx, b, b.text);
      else if (b.kind === "outline") this.outline(ctx, b, b.text);
      else this.secondary(ctx, b, b.text);
    }
    ctx.restore();
  }
}

// Dialog geometry (section 3 #11, 5.2, 5.3): panel 8 col (184..704), centred in 76..384 on the 4 px grid, padding
// 32; title at y+48; body from y+bodyTop with TYPE.bodyLine pitch; buttons 64 tall on the bottom padding, gap 12.
// One button: right-aligned, 3 col unless width. Two: the left one `width` (default 128), the safe primary the rest.
// top: where the panel starts, in place of the middle.
export function dialogLayout({ height = 264, bodyTop = 100, top = null, lines = [], buttons = [] } = {}) {
  const x = colX(2);
  const w = span(8);
  const y = top ?? Math.floor(((GRID.bandBottom + GRID.bottom) / 2 - height / 2) / 4) * 4;
  const ix = x + 32;
  const iw = w - 64;
  const by = y + height - 32 - HIT.primary;
  const placed = buttons.length === 1
    ? [{ ...buttons[0], touch: rect(ix + iw - (buttons[0].width ?? span(3)), by, buttons[0].width ?? span(3), HIT.primary) }]
    : buttons.slice(0, 2).map((b, i) => {
        const lw = buttons[0].width ?? 128;
        return { ...b, touch: i === 0 ? rect(ix, by, lw, HIT.primary) : rect(ix + lw + GRID.row, by, iw - lw - GRID.row, HIT.primary) };
      });
  return {
    panel: rect(x, y, w, height),
    title: { x: ix, y: y + 48 },
    body: lines.map((_, i) => ({ x: ix, y: y + bodyTop + i * TYPE.bodyLine })),
    buttons: placed,
  };
}

// Glyphs (1.6 to 2 px strokes) --------------------------------------------------------------------------------

// Check in a circle: done = ring and tick in `color`; open = an empty lineStrong ring. Stroked on purpose: section 3
// asks for 1.6 to 2 px stroked glyphs, and a filled accent disc would add accent area to Home (accent share).
export function checkGlyph(ctx, cx, cy, r = 7, color = COLORS.accent, done = true) {
  ctx.beginPath();
  ctx.arc(cx, cy, r - 0.8, 0, Math.PI * 2);
  ctx.strokeStyle = done ? color : COLORS.lineStrong;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  if (!done) return;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.45, cy);
  ctx.lineTo(cx - r * 0.1, cy + r * 0.38);
  ctx.lineTo(cx + r * 0.48, cy - r * 0.36);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.lineCap = "butt";
  ctx.lineJoin = "miter";
}

export function gearGlyph(ctx, cx, cy, color = COLORS.text) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2; // teeth at the 2 px glyph maximum (section 3)
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    ctx.moveTo(cx + Math.cos(a) * 6.5, cy + Math.sin(a) * 6.5);
    ctx.lineTo(cx + Math.cos(a) * 9, cy + Math.sin(a) * 9);
  }
  ctx.stroke();
}

// The way to the lobby from a page two levels under it.
export function homeGlyph(ctx, cx, cy, color = COLORS.text) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 12, cy - 0.5);
  ctx.lineTo(cx, cy - 11);
  ctx.lineTo(cx + 12, cy - 0.5);
  ctx.moveTo(cx - 8.5, cy - 3);
  ctx.lineTo(cx - 8.5, cy + 10);
  ctx.lineTo(cx + 8.5, cy + 10);
  ctx.lineTo(cx + 8.5, cy - 3);
  ctx.moveTo(cx - 2.5, cy + 10);
  ctx.lineTo(cx - 2.5, cy + 3.5);
  ctx.lineTo(cx + 2.5, cy + 3.5);
  ctx.lineTo(cx + 2.5, cy + 10);
  ctx.stroke();
  ctx.lineCap = "butt";
  ctx.lineJoin = "miter";
}

export function backArrowGlyph(ctx, cx, cy, color = COLORS.text) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(cx + 8, cy);
  ctx.lineTo(cx - 7, cy);
  ctx.moveTo(cx - 1, cy - 6);
  ctx.lineTo(cx - 7, cy);
  ctx.lineTo(cx - 1, cy + 6);
  ctx.stroke();
  ctx.lineCap = "butt";
  ctx.lineJoin = "miter";
}

export function rightArrowGlyph(ctx, cx, cy, color = COLORS.text) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 3, cy - 6);
  ctx.lineTo(cx + 3, cy);
  ctx.lineTo(cx - 3, cy + 6);
  ctx.stroke();
  ctx.lineCap = "butt";
  ctx.lineJoin = "miter";
}

export function shareGlyph(ctx, cx, cy, color = COLORS.text) {
  const pts = [
    [cx + 6, cy - 6],
    [cx - 6, cy],
    [cx + 6, cy + 6],
  ];
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(...pts[0]);
  ctx.lineTo(...pts[1]);
  ctx.lineTo(...pts[2]);
  ctx.stroke();
  ctx.fillStyle = color;
  for (const [x, y] of pts) {
    ctx.beginPath();
    ctx.arc(x, y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

// LEFT-HANDED diagram, 40x24 around (cx, cy): stick ring on one side, two button dots on the other. Left-handed
// puts the stick on the right.
export function handsGlyph(ctx, cx, cy, leftHanded = false, color = COLORS.muted) {
  const s = leftHanded ? -1 : 1;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx - 11 * s, cy, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = color;
  for (const [dx, dy] of [
    [9, 4],
    [16, -4],
  ]) {
    ctx.beginPath();
    ctx.arc(cx + dx * s, cy + dy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function speakerGlyph(ctx, cx, cy, on) {
  ctx.fillStyle = COLORS.text;
  ctx.beginPath();
  ctx.moveTo(cx - 9, cy - 4);
  ctx.lineTo(cx - 5, cy - 4);
  ctx.lineTo(cx, cy - 9);
  ctx.lineTo(cx, cy + 9);
  ctx.lineTo(cx - 5, cy + 4);
  ctx.lineTo(cx - 9, cy + 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = COLORS.text;
  ctx.lineWidth = 1.8;
  if (on) {
    ctx.beginPath();
    ctx.arc(cx + 2, cy, 5, -0.9, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 2, cy, 9, -0.9, 0.9);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx + 4, cy - 5);
    ctx.lineTo(cx + 12, cy + 5);
    ctx.moveTo(cx + 12, cy - 5);
    ctx.lineTo(cx + 4, cy + 5);
    ctx.stroke();
  }
}
