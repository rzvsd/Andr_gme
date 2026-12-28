import { ScreenBase, backArrowGlyph, checkGlyph, glass, lockGlyph, rect } from "../ui/uiKit.js";
import { formView } from "../ui/storyFlow.js";
import { FORM_WORDS } from "../ui/storyWords.js";
import { nextMatch } from "../config/levels.js";
import { getMember } from "../hero/dots/family/index.js";
import { FRAME } from "../ui/frame.js";
import { COLORS, EASE, GRID, MOTION, RADII, TINTS, TYPE } from "../theme/tokens.js";
import { COSMIC_FLIGHT as FLIGHT, GLIM_SHOP, glowOf } from "../theme/storyTokens.js";
import { LIGHTS_OUT } from "../config/edition.js";
import { loadProgress } from "../config/progress.js";
import { glimGone, glimLook, glimStage } from "../story/glim.js";
import { drawGlim, drawGlimSays, glimFloat } from "../ui/glim.js";
import { GLIM_LINES } from "../ui/glimWords.js";
import { coinGlyph } from "../ui/powerGlyphs.js";

// LIGHTS OUT! form screen (T-488): one hero, its two forms side by side, BABY (form 1) and COSMIC (form 4). The player
// chooses; a form never changes by itself. Cosmic is ready when its chapter is won (story/storyRules.js cosmicLevel); until
// it is opened it stands dark behind a lock with what it waits for: the level, and the Light it costs. GO COSMIC is the
// player's own step: Glim sends the Light to the hero, a few sparks stay with him, and the hero lights up.
// Once open, a tap on a form or the main key puts it in use, and the hero cheers. Back to form 1 at any time.
// Form 4 gives +1 heart and a slightly stronger power: the screen names it; the match applies it (not here).
//
// The data comes from the save of the player through setFormSource() (config/formSource.js, main.js plugs it in). Without
// one the scene works on the state its payload carries, kept in memory only.
// payload: { hero, state?: { form, open, ready, level, price, light }, back?: { scene, payload, word },
//            play?: { scene, payload } }. Without `back` it goes back to the hall, at this hero; without `play` the locked
// main key plays the next level, as PLAY on every page. Registered as "story_form".

const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

// The plug for the story logic: read(hero) -> state as formView() takes it; choose(hero, form) -> true when the phone
// kept it; open(hero): the same for GO COSMIC. Null: the payload's state, in memory.
let source = null;
export function setFormSource(next) {
  source = next && typeof next.read === "function" && typeof next.choose === "function" ? next : null;
}

const GLIM = Object.freeze({ x: 534, y: 318, r: 13 }); // left of the main key, his words before him

const STAGE_W = (GRID.right - GRID.left - 16) / 2;
export const FORM_LAYOUT = Object.freeze({
  back: FRAME.back,
  titleX: FRAME.tabsX ?? 172,
  stages: Object.freeze([rect(GRID.left, 92, STAGE_W, 198), rect(GRID.left + STAGE_W + 16, 92, STAGE_W, 198)]),
  feetY: 236,
  rig: 104,
  nameY: 318,
  subY: 348,
  play: rect(576, 304, 264, 80),
});

// The look of a hero in a form: the LIGHTS OUT look when it exists ("gulp4"), else the family hero.
export const formLook = (hero, form) => (getMember(`${hero}${form}`) ? `${hero}${form}` : hero);

export class FormScene extends ScreenBase {
  sceneName = "story_form";

  constructor() {
    super();
    this.onKeyDown = (event) => {
      if (event.repeat) return;
      if (event.code === "Tab" || event.code.startsWith("Arrow")) this.moveFocus((event.code === "Tab" && event.shiftKey) || event.code === "ArrowLeft" || event.code === "ArrowUp" ? -1 : 1);
      else if (event.code === "Enter" || event.code === "Space") {
        if (!this.pressFocused(this.game)) this.pressKey(this.byId.get("key"), this.game);
      } else return;
      event.preventDefault?.();
    };
  }

  onEnter(game, transition) {
    this.enterBase(game, transition);
    this.setUp(transition?.payload);
    globalThis.window?.addEventListener("keydown", this.onKeyDown);
  }

  setUp(payload) {
    this.hero = String(payload?.hero ?? "gulp");
    this.memory = { hero: this.hero, ...(payload?.state ?? {}) };
    this.backTo = payload?.back?.scene ? payload.back : { scene: "hall", payload: { hero: this.hero }, word: "HALL" };
    this.playTo = payload?.play?.scene ? payload.play : null;
    this.story = source ? loadProgress() : null; // how Glim looks by now
    this.notSaved = false;
    this.opened = 0; // when GO COSMIC was pressed: the sparks fly from then
    this.cheer = null; // { form, atMs }: the hero that was just put in use hops
    this.read();
  }

  // What the phone keeps, through the story logic. A logic that fails shows the payload's state, and says NOT SAVED.
  read() {
    let state = this.memory;
    if (source) {
      try {
        state = source.read(this.hero) ?? this.memory;
      } catch (e) {
        console.error("[story_form] read failed", e);
        this.notSaved = true;
      }
    }
    this.view = formView({ ...state, hero: this.hero });
    const L = FORM_LAYOUT;
    this.controls = [
      { id: "back", touch: L.back, radius: RADII.panel, sound: "back", onPress: (g) => this.leave(g) },
      ...this.view.forms.map((f, i) => ({ id: `form:${f.form}`, touch: L.stages[i], radius: RADII.panel, locked: !f.open, noKey: f.inUse, onPress: () => !f.inUse && this.choose(f.form) })),
      { id: "key", kind: "primary", touch: L.play, sound: "confirm", haptic: "none", onPress: (g) => this.pressMain(g) },
    ];
    this.byId = new Map(this.controls.map((c) => [c.id, c]));
  }

  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
    this.exitBase();
  }

  onBack(game) {
    if (this.dialogBack()) return true;
    this.leave(game);
    return true;
  }

  leave(game) {
    this.go(game ?? this.game, this.backTo.scene, this.backTo.payload, { kind: "close" });
  }

  pressMain(game) {
    const { key } = this.view;
    if (key.act === "use") return this.choose(key.form);
    if (key.act === "open") return this.openCosmic();
    const to = this.playTo ?? { scene: "versus", payload: nextMatch() };
    return this.go(game ?? this.game, to.scene, to.payload);
  }

  // Puts `form` in use. The story logic saves it; a refusal is said, never shown as done (lobby.md 4).
  choose(form) {
    const v = this.view;
    if (!v.forms.find((f) => f.form === form)?.open || v.form === form) return false;
    let asked = true;
    if (source) {
      try {
        asked = source.choose(this.hero, form) !== false;
      } catch (e) {
        console.error("[story_form] choose failed", e);
        asked = false;
      }
    } else this.memory = { ...this.memory, form };
    this.read(); // read back what the phone keeps: the screen shows that, never the wish
    const kept = asked && this.view.form === form;
    this.notSaved = !kept;
    if (kept) {
      this.cheer = { form, atMs: nowMs() };
      this.sound("upgrade");
    }
    return kept;
  }

  // Glim opens Cosmic. As with a choice, only what the phone keeps is shown.
  openCosmic() {
    if (this.view.key.act !== "open") return false;
    let asked = true;
    if (source) {
      try {
        asked = Boolean(source.open) && source.open(this.hero) !== false;
      } catch (e) {
        console.error("[story_form] open failed", e);
        asked = false;
      }
    } else this.memory = { ...this.memory, open: true, form: 4, light: this.view.light - this.view.price };
    this.read();
    const kept = asked && this.view.form === 4;
    this.notSaved = !kept;
    if (kept) {
      this.opened = nowMs();
      this.cheer = { form: 4, atMs: this.opened + (this.reduceFlashing ? 0 : FLIGHT.lightMs) };
      this.guardTap(); // the key now says USE BABY: the second tap of a double tap presses nothing
      this.sound("power_ready");
    } else this.sound("pod_locked");
    return kept;
  }

  update(dt) {
    this.tickPress(dt);
  }

  render(ctx, _alpha, game) {
    const L = FORM_LAYOUT;
    const v = this.view;
    const tint = TINTS[this.hero] ?? COLORS.text;
    this.beginScreen(ctx);
    // The bar: BACK named after where it goes, the title, and the Light while there is something to open.
    const back = this.byId.get("back");
    this.kitPress(ctx, back, (r, st) => {
      glass(ctx, r);
      this.highlight(ctx, r, st.pressed);
      backArrowGlyph(ctx, r.x + 22, r.y + r.height / 2);
      this.kitLabel(ctx, this.backTo.word ?? FORM_WORDS.back, r.x + 40, r.y + r.height / 2, { size: TYPE.t1, role: "display", owner: r });
    });
    const name = getMember(this.hero)?.name?.toUpperCase?.() ?? this.hero.toUpperCase();
    this.kitLabel(ctx, FORM_WORDS.title, L.titleX, FRAME.titleY ?? 48, { size: TYPE.d2, role: "display" });
    if (this.notSaved) this.kitLabel(ctx, FORM_WORDS.notSaved, GRID.right, FRAME.titleY ?? 48, { align: "right", color: COLORS.p1 });
    else if (!v.open4 || nowMs() - this.opened < MOTION.cheerMs * 2) this.kitLine(ctx, [{ glyph: "coin", r: 9 }, { text: String(v.light), size: TYPE.t1, role: "display" }], GRID.right, FRAME.titleY ?? 48, { align: "right" });
    v.forms.forEach((f, i) => this.drawStage(ctx, f, L.stages[i], tint));
    // Bottom left: the hero's name, and what form 4 gives.
    this.kitLabel(ctx, name, GRID.left, L.nameY, { size: TYPE.d1, role: "display" });
    // Form 4's meaning in the story, and what it gives until it is open (then its stage says that).
    this.kitLabel(ctx, `${FORM_WORDS.names[4]}: ${FORM_WORDS.meaning[4]}${v.open4 ? "" : ` · ${FORM_WORDS.gives}`}`, GRID.left, L.subY, { color: COLORS.mutedOn });
    this.primary(ctx, this.byId.get("key"), v.key.word, { sub: v.key.sub });
    if (LIGHTS_OUT && (v.ready || this.opened)) this.drawGlimAtWork(ctx);
    this.endBox(ctx);
    this.renderHeroes(game, L.rig, v.forms.map((f, i) => {
      const s = L.stages[i];
      const since = this.cheer?.form === f.form ? nowMs() - this.cheer.atMs : -1; // below 0: the sparks still fly
      const cheering = since >= 0 && since < MOTION.cheerMs;
      return { slot: `form-${f.form}`, heroId: formLook(this.hero, f.form), x: s.x + s.width / 2, feetY: L.feetY, facing: i ? -1 : 1, rim: f.inUse ? COLORS.accent : COLORS.text, dim: this.lightOf(f), win: cheering && !this.reduceFlashing };
    }));
  }

  // How lit a hero stands: a locked form is dark, and one that was just opened lights up while the sparks reach it.
  lightOf(f) {
    if (!f.open) return 0.06;
    if (f.form !== 4 || !this.opened || this.reduceFlashing) return 1;
    return Math.max(0.06, Math.min(1, (nowMs() - this.opened - FLIGHT.ms * 0.6) / FLIGHT.lightMs));
  }

  // Glim beside the key: before, he says it is time; after GO COSMIC the Light flies from the count to him, on to the
  // hero, and a few sparks stay with him (as in the Workshop; nobody says why).
  drawGlimAtWork(ctx) {
    const now = nowMs();
    const since = this.opened ? now - this.opened : Infinity;
    const cheer = since < MOTION.cheerMs * 2;
    const at = this.reduceFlashing ? GLIM : glimFloat(GLIM.x, GLIM.y, now, "happy");
    if (this.opened && !this.reduceFlashing) {
      const stage = FORM_LAYOUT.stages[1];
      const chest = [stage.x + stage.width / 2, FORM_LAYOUT.feetY - FORM_LAYOUT.rig * 0.5];
      ctx.save();
      for (let i = 0; i < FLIGHT.count; i += 1) {
        const stays = i % FLIGHT.every === FLIGHT.every - 1;
        const t = (since - i * FLIGHT.gapMs) / (stays ? FLIGHT.glimMs : FLIGHT.ms);
        if (t <= 0 || t >= 1) continue;
        const [from, to] = stays ? [chest, [at.x, at.y]] : [[at.x, at.y], chest];
        const k = stays ? EASE.inOutCubic(t) : t * t;
        ctx.globalAlpha = Math.min(1, t * 6, (1 - t) * 6);
        coinGlyph(ctx, from[0] + (to[0] - from[0]) * k + Math.sin(i * 2.4) * 26 * Math.sin(Math.PI * k), from[1] + (to[1] - from[1]) * k - Math.sin(Math.PI * k) * 24, stays ? 6 : 8);
      }
      ctx.restore();
    }
    const p = this.story;
    drawGlim(ctx, at.x, at.y, { mood: cheer ? "cheer" : "happy", t: now, r: GLIM.r, ...(p ? { stage: glimStage(p), look: glimLook(p) } : {}), reduce: this.reduceFlashing });
    const line = p && glimGone(p) ? "" : this.opened ? GLIM_LINES.cosmic : this.view.short ? "" : GLIM_LINES.ready;
    if (since > GLIM_SHOP.sayMs + 1500 && this.opened) return;
    drawGlimSays(this, ctx, at.x - GLIM.r * 2, GLIM.y - 2, line, { side: -1, width: 268 });
  }

  drawStage(ctx, f, s, tint) {
    const c = this.byId.get(`form:${f.form}`);
    this.kitPress(ctx, c, (r, st) => {
      glass(ctx, r, { stroke: f.inUse ? COLORS.accent : st.lockFlash ? COLORS.text : COLORS.lineStrong, width: f.inUse ? 3 : 1 });
      // The hero's own light on the floor of its stage; none behind a lock.
      if (f.open) {
        const g = ctx.createRadialGradient(r.x + r.width / 2, FORM_LAYOUT.feetY, 2, r.x + r.width / 2, FORM_LAYOUT.feetY, r.width * 0.45);
        g.addColorStop(0, glowOf(tint).soft);
        g.addColorStop(1, glowOf(tint).edge);
        ctx.fillStyle = g;
        ctx.fillRect(r.x, r.y, r.width, r.height);
      }
      this.highlight(ctx, r, st.pressed);
      this.kitLabel(ctx, `FORM ${f.form}`, r.x + 16, r.y + 22, { color: COLORS.mutedOn, owner: r });
      this.kitLabel(ctx, f.name, r.x + 16, r.y + 46, { size: TYPE.t1, role: "display", color: f.open ? COLORS.text : COLORS.mutedOn, owner: r });
      if (f.inUse) this.kitLabel(ctx, FORM_WORDS.inUse, r.x + r.width - 16, r.y + 22, { color: COLORS.accent, align: "right", owner: r });
      if (!f.open) {
        lockGlyph(ctx, r.x + r.width - 24, r.y + 24, COLORS.text);
        const v = this.view;
        const y1 = r.y + r.height - 44;
        const y2 = r.y + r.height - 20;
        const won = v.ready;
        this.kitLine(ctx, [{ glyph: (c2, x, y, rr, col) => checkGlyph(c2, x, y, rr, col, won), color: won ? COLORS.accent : COLORS.mutedOn }, { text: FORM_WORDS.beat(v.level) }], r.x + 16, y1, { owner: r });
        this.kitLine(ctx, [{ glyph: "coin", r: 7 }, { text: String(v.price), color: won && !v.short ? COLORS.accent : COLORS.text }], r.x + 16, y2, { owner: r });
      } else if (f.form === 4) {
        this.kitLabel(ctx, FORM_WORDS.gives, r.x + r.width / 2, r.y + r.height - 20, { color: COLORS.accent, align: "center", owner: r });
      } else {
        this.kitLabel(ctx, FORM_WORDS.own[this.hero]?.meaning ?? FORM_WORDS.meaning[1], r.x + r.width / 2, r.y + r.height - 20, { color: COLORS.mutedOn, align: "center", owner: r }); // its meaning in the story
      }
    });
  }
}
