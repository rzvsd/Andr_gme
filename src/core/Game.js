import { Camera } from "./Camera.js";
import { EventBus } from "./EventBus.js";
import { Input } from "./Input.js";
import {
  CANVAS_BACKGROUND_COLOR,
  FIXED_UPS,
} from "../config/constants.js";
import { getSettings } from "../config/settings.js";
import { COLORS, EASE, HIT, MOTION, designBoxTransform } from "../theme/tokens.js";
import { travelKind } from "./nav.js";
import { COLD_FRAMES, COLD_MS, Curtain, ECHO_MS, ECHO_RIM, FRAME_MS, LATE_MS, TRAVEL, calmAt, circleAt, irisAt, originFrom, passMs, resolveKind, sameOrigin, slideAt } from "./travel.js";

// The fighter canvas (versusHeroLayer.js HERO_CANVAS_ID; not imported here, it pulls in Three.js).
const HERO_CANVAS_ID = "hero-canvas";
const clockMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
const inside = (r, x, y, rim = 0) => x >= r.x - rim && x <= r.x + r.width + rim && y >= r.y - rim && y <= r.y + r.height + rim;
// fadeStartMs after a switch, before the new scene's first frame: the fade clock starts on that frame, so a slow
// first frame (a match loading) does not use up the fade.
const FADE_PENDING = -1;

export class Game {
  constructor(canvas) {
    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error("Game requires an HTMLCanvasElement.");
    }

    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("2D rendering context is not available.");
    }

    this.canvas = canvas;
    this.ctx = context;
    this.ctx.imageSmoothingEnabled = true;
    this.canvas.style.imageRendering = "auto";

    this.running = false;
    this.rafId = null;
    this.lastTime = 0;
    this.accumulator = 0;

    this.ups = FIXED_UPS;
    this.fixedStepMs = 1000 / this.ups;

    this.viewWidth = 1;
    this.viewHeight = 1;
    this.dpr = 1;

    this.eventBus = new EventBus();
    this.input = new Input();
    this.camera = new Camera(this.viewWidth, this.viewHeight);

    this.scenes = new Map();
    this.currentSceneName = null;
    this.currentScene = null;
    this.currentPayload = undefined; // what the current scene was opened with
    // Travel between menu places (harness/design/lobby.md 5, core/travel.js).
    this.queued = null; // a travel asked for: its copy is taken at the end of this frame's render
    this.run = null; // the travel on screen: { kind, origin, ms, seenMs, startMs, from }
    this.iris = null; // PLAY into a match: { name, payload, origin, lit, over, startMs }
    this.curtain = undefined; // made at the first travel; null when it cannot be made
    this.lastDown = null; // the last touch that went to a scene: { x, y } in CSS px
    this.echo = null; // the tap that opened or closed the last place or card: { x, y, rect, untilMs } (isEcho)
    this.origins = new Map(); // place -> { from, origin }: the control it was opened from
    this.heroDrawn = false; // a scene drew heroes in this frame (ScreenBase.renderHeroes sets it)
    this.heroMul = 1; // the hero canvas under an iris
    this.travelMode = "full"; // "nohero": the copy leaves the hero canvas out; "off": every travel is a plain switch
    this.travelStats = null; // the last travel, for the film script and the phone run
    this.travelKinds = TRAVEL; // the times and curves in use (a film may swap a curve to compare)
    this.idleJobs = new Set(); // work for frames at rest: (now) => true when it did some (idleWork)
    this.sceneData = {};
    // Scene fade (DESIGN-DIRECTION.md 4): start time of the running fade-in, FADE_PENDING until the new scene's
    // first frame, else null; the last opacity written
    // to the fighter canvas ("" = its CSS default, fully shown).
    this.fadeStartMs = null;
    this.heroOpacity = "";
    this.debugOverlayVisible = false;
    // Dev FPS overlay (A-08): on with ?fps=1 or a triple tap in the top-left corner.
    this.fpsOverlayVisible = false;
    this.fps = { frames: 0, windowStartMs: 0, current: 0, samples: 0, sum: 0, worst: Infinity, lastLogMs: 0 };
    this.fpsTapTimesMs = [];

    this.loop = this.loop.bind(this);
    this.handleResize = this.handleResize.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handlePointerCancel = this.handlePointerCancel.bind(this);
    this.handleDebugToggle = this.handleDebugToggle.bind(this);
  }

  registerScene(name, scene) {
    if (typeof name !== "string" || name.trim().length === 0 || scene == null) {
      throw new Error("registerScene(name, scene) requires a non-empty scene name and object.");
    }

    this.scenes.set(name, scene);
    return scene;
  }

  // The plain switch: synchronous, and the new scene fades in from black. A match, the Result, the boot and every
  // fallback use it. It ends a travel that is queued or on screen.
  switchScene(name, payload = undefined) {
    if (!this.scenes.has(name)) {
      return false;
    }
    this.queued = null;
    this.iris = null;
    this.heroMul = 1;
    this.endTravel();
    // A match needs the memory of the copy more than the menus need it kept.
    this.curtain?.release();
    return this.#enter(name, payload, null, this.tapNow());
  }

  // travel: { kind, origin, ms } when the picture travels (Game.travel), else null. The scenes get it as
  // transition.travel, with transition.fromPayload (what the old scene was opened with). tap: the one that asked for it.
  #enter(name, payload, travel, tap) {
    const nextScene = this.scenes.get(name);
    const previousScene = this.currentScene;
    const previousSceneName = this.currentSceneName;
    const transition = {
      from: previousSceneName,
      to: name,
      payload,
      fromPayload: this.currentPayload,
      travel: travel ?? undefined,
    };

    if (previousScene && typeof previousScene.onExit === "function") {
      previousScene.onExit(this, transition);
    }

    this.currentSceneName = name;
    this.currentScene = nextScene;
    this.currentPayload = payload;
    this.guardTap(name === "versus" ? null : tap); // a match takes every touch
    // The switch itself stays synchronous; only the first frames of the new scene fade in (renderSceneFade). A
    // travel has no black: the copy on the curtain covers the first frame.
    this.fadeStartMs = travel ? null : FADE_PENDING;

    if (nextScene && typeof nextScene.onEnter === "function") {
      const maybePromise = nextScene.onEnter(this, transition);
      if (maybePromise && typeof maybePromise.catch === "function") {
        maybePromise.catch((error) => {
          this.eventBus.emit("scene:error", {
            scene: name,
            error,
          });
        });
      }
    }

    this.eventBus.emit("scene:switch", {
      from: previousSceneName,
      to: name,
      fromScene: previousScene,
      toScene: nextScene,
      name,
      payload,
    });

    return true;
  }

  // To another place without black (lobby.md 5). kind: of core/nav.js travelKind (the default); origin: { x, y, r } in
  // CSS px, where an open grows from and an iris closes on. region and dir: a slide of one rect of the view, to the
  // left (-1) or the right; spare: a rect of it that stays live (Curtain.capture). change: the same scene shows another page (a tab): it runs in place of the switch.
  // lit: the iris closes on a hero that stays lit.
  // The move is queued: the copy is taken at the end of this frame's render, in the task that drew both canvases,
  // then the scene switches. Returns as switchScene does. A fade, a missing curtain and travelMode "off" are the
  // plain switch, at once.
  travel(name, payload = undefined, { kind, origin, region, spare, dir, change, lit } = {}) {
    if (!this.scenes.has(name)) return false;
    if (!this.currentScene) return this.switchScene(name, payload);
    const calm = Boolean(getSettings().reduceFlashing);
    // With REDUCE FLASHING the plain fade is a cut. Between Result and a menu page it is the calm cross-fade, as an open.
    const ends = [this.currentSceneName, name];
    const usual = kind ?? travelKind(this.currentSceneName, name, payload, this.currentPayload);
    const asked = calm && usual === "fade" && ends.includes("game_over") && !ends.includes("versus") ? "open" : usual;
    // The curtain is made when first needed. An iris copies only as the calm cross-fade into the match.
    const copies = asked === "open" || asked === "close" || asked === "slide" || asked === "carry" || (asked === "iris" && calm);
    const resolved = this.travelMode === "off" ? "fade" : resolveKind(asked, { calm, curtain: !copies || this.hasCurtain(), to: name, origin });
    if (resolved === "fade") {
      if (!change) return this.switchScene(name, payload);
      change();
      this.currentPayload = payload;
      return true;
    }
    if (this.queued || this.iris) return true; // the first one goes
    if (resolved === "iris") {
      const at = Number.isFinite(origin?.x) && Number.isFinite(origin?.y) ? { x: origin.x, y: origin.y } : { x: this.viewWidth / 2, y: this.viewHeight / 2 };
      this.iris = { name, payload, origin: at, lit: Boolean(lit), over: false, startMs: null, r: 0 };
      return true;
    }
    this.queued = { name, payload, kind: resolved, origin, region, spare, dir, change, tap: this.tapNow(), atMs: clockMs() };
    return true;
  }

  // A travel is queued, on screen, or an iris closes.
  get travelling() {
    return Boolean(this.queued || this.run || this.iris);
  }

  hasCurtain() {
    if (this.curtain === undefined) this.curtain = typeof document !== "undefined" ? new Curtain(document, this.canvas, HERO_CANVAS_ID) : null;
    return Boolean(this.curtain?.ok);
  }

  // The lobby calls this on frames where it is at rest: one job does a little work ahead (a place picture, a
  // shader), so the next place opens without a stop. True when some work was done.
  idleWork(now = clockMs()) {
    if (this.travelling) return false;
    for (const job of this.idleJobs) {
      try {
        if (job(now) === true) return true;
      } catch (error) {
        this.idleJobs.delete(job);
        console.error("[Game] idle work failed and was dropped", error);
      }
    }
    return false;
  }

  // End of the frame in which a travel was asked for: the copy, then the switch, in one task.
  beginTravel(frameMs) {
    const q = this.queued;
    this.queued = null;
    const curtain = this.curtain;
    const old = this.run;
    // What is left of an open or a close stays on top of the new copy (a fast BACK starts from the picture on
    // screen). A slide or a calm fade ends first: its copy is almost gone.
    const keep = Boolean(old && (old.kind === "open" || old.kind === "close"));
    const oldR = keep ? this.radiusOf(old, frameMs) : null;
    if (!keep) this.endTravel();
    else old.stats.done = true;
    const from = this.currentSceneName;
    const fromPayload = this.currentPayload;
    const stats = { kind: q.kind, from, to: q.name, waitMs: clockMs() - q.atMs, copyMs: 0, switchMs: 0, firstFrameMs: 0, holdMs: 0, worstMs: 0, waitedMs: 0, frames: 0, done: false };
    const hero = this.travelMode === "full" && this.heroDrawn && this.heroOpacity !== "0" && typeof document !== "undefined" ? document.getElementById?.(HERO_CANVAS_ID) : null;
    let t0 = clockMs();
    try {
      curtain.capture({ game: this.canvas, hero, heroAlpha: this.heroOpacity === "" ? 1 : Number(this.heroOpacity), keep, region: q.region ?? null, spare: q.spare ?? null, width: this.viewWidth, height: this.viewHeight });
    } catch (error) {
      // No copy (a lost context, no memory): the place still changes, with the plain fade.
      console.error("[Game] travel copy failed", error);
      this.endTravel();
      this.finishSwitch(q, null);
      return;
    }
    stats.copyMs = clockMs() - t0;

    const info = { kind: q.kind, origin: q.origin, ms: TRAVEL[q.kind].ms };
    if (q.kind === "close") {
      const opened = this.origins.get(from);
      info.origin = opened && opened.from === q.name ? opened.origin : undefined;
    }
    t0 = clockMs();
    if (!this.finishSwitch(q, info)) {
      this.endTravel();
      return;
    }
    stats.switchMs = clockMs() - t0;
    if (q.kind === "open" && q.origin && !q.change) this.origins.set(q.name, { from, origin: q.origin });
    if (q.kind === "close" && !info.origin) {
      // No opener on record: the new place says where its control to the old one is. Without one, a cross-fade.
      const rect = this.currentScene?.originOf?.(from, fromPayload);
      info.origin = originFrom(rect, designBoxTransform(this.viewWidth, this.viewHeight));
      if (!info.origin) info.kind = "calm";
    }
    // Back the way the last travel came: its circle goes on from the radius it had.
    const turned = keep && oldR !== null && sameOrigin(old.origin, info.origin) && old.kind !== info.kind;
    info.ms = TRAVEL[info.kind].ms;
    stats.kind = info.kind;
    // cold: a place that was never drawn before waits under the copy for frames that come on time. A slide does not:
    // its copy leaves the band free, and the lit tab would be ahead of its page.
    const cold = !q.region && info.kind !== "slide" && this.currentScene?.drawn === false;
    this.run = { kind: info.kind, origin: info.origin, ms: info.ms, dir: q.dir ?? 1, from: turned ? oldR : null, seenMs: null, startMs: null, lastMs: frameMs, heldMs: frameMs, landMs: this.landingMs(info, turned ? oldR : null), cold: cold ? COLD_FRAMES : 0, touched: false, stats };
    this.travelStats = stats;
  }

  // Ms after the start of a close at which its edge passes the hero of the place below, which lands then. Null: no
  // close, or no hero there.
  landingMs(info, from) {
    const spot = info.kind === "close" ? this.currentScene?.heroSpot?.() : null;
    return spot ? passMs("close", info.origin, spot, this.viewWidth, this.viewHeight, from) : null;
  }

  // The switch of a travel, or its `change`. A throw here would stop the loop (it runs inside render): it is
  // reported and the game goes on. info: what the scenes get as transition.travel; null: the plain switch.
  // False when it failed.
  finishSwitch(q, info) {
    try {
      if (q.change) {
        q.change();
        this.currentPayload = q.payload;
      } else if (info) this.#enter(q.name, q.payload, info, q.tap);
      else this.switchScene(q.name, q.payload);
      return true;
    } catch (error) {
      console.error(`[Game] the way to "${q.name}" failed`, error);
      this.eventBus.emit("scene:error", { scene: q.name, error });
      return false;
    }
  }

  // The radius of the circle of a run at this frame. Null while the whole copy still stands.
  radiusOf(run, frameMs) {
    if (run.startMs === null) return null;
    return circleAt(run.kind, (frameMs - run.startMs) / run.ms, run.origin, this.viewWidth, this.viewHeight, run.from);
  }

  // One frame of the travel on screen. The first frame of the new scene is drawn under the whole copy, so a slow
  // first frame is hidden and cannot eat the start of the move. The move starts on the second frame, one frame of
  // progress in (the real gap, at most 1/60 s). A later frame that comes late (the first drawing of a place can stop
  // the picture) moves it by two frames at most: the move waits and never jumps. A place that was never drawn keeps
  // the whole copy a little longer (run.cold). REDUCE FLASHING switched on on the way ends it at once.
  // At the end of a close the hero of the place lands (scene.heroLands) and the control it closed into pops
  // (scene.closedInto), unless the player has touched the screen on the way.
  renderTravel(frameMs, workMs = 0) {
    const run = this.run;
    if (!run) return;
    const { stats } = run;
    if (run.seenMs === null) {
      run.seenMs = frameMs;
      run.lastMs = frameMs;
      stats.firstFrameMs = workMs;
      return;
    }
    if (run.startMs === null && run.cold > 0 && frameMs - run.seenMs < COLD_MS) {
      run.cold = frameMs - run.lastMs > LATE_MS ? COLD_FRAMES : run.cold - 1;
      if (run.cold > 0) {
        run.lastMs = frameMs;
        return;
      }
    }
    if (run.startMs === null) {
      run.startMs = frameMs - Math.min(frameMs - run.lastMs, FRAME_MS);
      stats.holdMs = frameMs - run.heldMs;
    } else {
      const gap = frameMs - run.lastMs;
      stats.worstMs = Math.max(stats.worstMs, gap);
      if (gap > LATE_MS) {
        run.startMs += gap - LATE_MS;
        stats.waitedMs += gap - LATE_MS;
      }
    }
    run.lastMs = frameMs;
    stats.frames += 1;
    const t = (frameMs - run.startMs) / run.ms;
    if (run.landMs !== null && frameMs - run.startMs >= run.landMs) {
      run.landMs = null;
      if (!run.touched) this.currentScene?.heroLands?.();
    }
    if (t >= 1 || (run.kind !== "calm" && getSettings().reduceFlashing)) {
      this.endTravel();
      if (run.kind === "close" && t >= 1 && !run.touched) this.currentScene?.closedInto?.(run.origin);
      return;
    }
    const curtain = this.curtain;
    if (run.kind === "calm") curtain.place({ alpha: calmAt(t) });
    else if (run.kind === "slide") curtain.place(slideAt(t, run.dir, this.dpr));
    else curtain.cut(run.kind, circleAt(run.kind, t, run.origin, this.viewWidth, this.viewHeight, run.from), run.origin, this.dpr);
  }

  endTravel() {
    const { run } = this;
    if (run) run.stats.done = true;
    this.run = null;
    // The cross-fade into a match: the match needs the memory of the copy.
    if (run?.stats.to === "versus") this.curtain?.release();
    else this.curtain?.hide();
  }

  // PLAY into a match: the scene goes on drawing while the dark closes in a circle; then the plain switch, and the
  // match fades in from black as always. lit: the dark is drawn on the game canvas, under the heroes, and the hero
  // canvas goes dark over the last part. Else the dark lies on the curtain, over the heroes too.
  stepIris(frameMs) {
    const iris = this.iris;
    if (!iris) return;
    if (iris.startMs === null) {
      iris.startMs = frameMs;
      iris.over = !iris.lit && this.hasCurtain();
      if (iris.over) this.clearForIris();
    }
    const t = (frameMs - iris.startMs) / TRAVEL.iris.ms;
    if (t >= 1 || getSettings().reduceFlashing) {
      this.finishSwitch({ name: iris.name, payload: iris.payload }, null);
      this.iris = null;
      this.heroMul = 1;
      return;
    }
    const at = irisAt(t, iris.origin, this.viewWidth, this.viewHeight);
    iris.r = at.r;
    this.heroMul = iris.over ? 1 : at.hero;
  }

  // The curtain for the dark of an iris. A travel may still be on it (MAP, then PLAY at once): what is left of the copy of
  // an open stands still at the edge and the dark goes over it, so nothing jumps. Any other travel ends.
  clearForIris() {
    const { run } = this;
    if (run?.kind === "open") {
      run.stats.done = true;
      this.run = null;
      return;
    }
    this.endTravel();
    this.curtain.blank({ game: this.canvas, width: this.viewWidth, height: this.viewHeight });
  }

  renderIris() {
    const iris = this.iris;
    if (!iris || iris.startMs === null) return;
    if (iris.over) {
      this.curtain.shade(COLORS.bg, iris.r, iris.origin, this.dpr);
      return;
    }
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = COLORS.bg;
    ctx.beginPath();
    ctx.rect(0, 0, this.viewWidth, this.viewHeight);
    ctx.arc(iris.origin.x, iris.origin.y, Math.max(0, iris.r), 0, Math.PI * 2);
    ctx.fill("evenodd");
    ctx.restore();
  }

  start() {
    if (this.running) {
      return;
    }

    this.running = true;
    this.accumulator = 0;
    this.lastTime = performance.now();

    this.input.attach();
    this.handleResize();
    window.addEventListener("resize", this.handleResize);
    window.addEventListener("keydown", this.handleDebugToggle);
    this.canvas.addEventListener("pointerdown", this.handlePointerDown, { passive: false });
    this.canvas.addEventListener("pointermove", this.handlePointerMove, { passive: false });
    this.canvas.addEventListener("pointerup", this.handlePointerUp, { passive: false });
    this.canvas.addEventListener("pointercancel", this.handlePointerCancel, { passive: false });
    this.canvas.addEventListener("pointerleave", this.handlePointerUp, { passive: false });
    this.rafId = window.requestAnimationFrame(this.loop);
    this.eventBus.emit("game:start");
  }

  stop() {
    if (!this.running) {
      return;
    }

    this.running = false;
    this.endTravel();
    this.input.detach();
    window.removeEventListener("resize", this.handleResize);
    window.removeEventListener("keydown", this.handleDebugToggle);
    this.canvas.removeEventListener("pointerdown", this.handlePointerDown);
    this.canvas.removeEventListener("pointermove", this.handlePointerMove);
    this.canvas.removeEventListener("pointerup", this.handlePointerUp);
    this.canvas.removeEventListener("pointercancel", this.handlePointerCancel);
    this.canvas.removeEventListener("pointerleave", this.handlePointerUp);

    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    this.eventBus.emit("game:stop");
  }

  handleResize() {
    // A travel does not live through a new size: one that waits goes as a plain switch, one on screen ends, and
    // the controls the places were opened from are somewhere else now.
    const waiting = this.queued;
    this.queued = null;
    this.endTravel();
    this.origins.clear();
    if (waiting) this.finishSwitch(waiting, null);

    // M5: cap DPR at 2 — phones report 3-4x which kills fill-rate + memory for zero visual gain.
    const rawDpr = Number(window.devicePixelRatio) || 1;
    this.dpr = Math.min(2, Math.max(1, rawDpr));
    this.viewWidth = Math.max(1, window.innerWidth);
    this.viewHeight = Math.max(1, window.innerHeight);

    this.canvas.style.width = `${this.viewWidth}px`;
    this.canvas.style.height = `${this.viewHeight}px`;
    this.canvas.style.touchAction = "none";
    this.canvas.width = Math.max(1, Math.round(this.viewWidth * this.dpr));
    this.canvas.height = Math.max(1, Math.round(this.viewHeight * this.dpr));

    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = true;
    if ("imageSmoothingQuality" in this.ctx) {
      this.ctx.imageSmoothingQuality = "high";
    }
    this.camera.setViewport(this.viewWidth, this.viewHeight);

    if (this.currentScene && typeof this.currentScene.onResize === "function") {
      this.currentScene.onResize(this.viewWidth, this.viewHeight, this);
    }

    this.eventBus.emit("game:resize", {
      width: this.viewWidth,
      height: this.viewHeight,
      dpr: this.dpr,
    });
  }

  loop(now) {
    if (!this.running) {
      return;
    }

    let frameTime = now - this.lastTime;
    if (frameTime > 250) {
      frameTime = 250;
    }

    this.lastTime = now;
    this.accumulator += frameTime;
    this.trackFps(now);

    // M5: cap catch-up steps — slow frames drop time instead of spiralling (max 5 x 16.6ms).
    let steps = 0;
    while (this.accumulator >= this.fixedStepMs && steps < 5) {
      try {
        this.update(this.fixedStepMs / 1000);
      } catch (error) {
        this.handleLoopError(error, "update");
        return;
      }
      this.accumulator -= this.fixedStepMs;
      steps += 1;
    }
    if (this.accumulator >= this.fixedStepMs) {
      this.accumulator = 0;
    }

    const interpolationAlpha = this.accumulator / this.fixedStepMs;
    try {
      this.render(interpolationAlpha, now);
    } catch (error) {
      this.handleLoopError(error, "render");
      return;
    }

    if (!this.running) {
      return;
    }

    this.rafId = window.requestAnimationFrame(this.loop);
  }

  handleLoopError(error, phase = "unknown") {
    try {
      this.eventBus.emit("game:error", {
        phase,
        error,
        scene: this.currentSceneName,
        sceneObject: this.currentScene,
      });
    } catch {
      // Ignore event bus failures while handling a crash.
    }

    try {
      this.stop();
    } catch {
      this.running = false;
      if (this.rafId !== null) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }
  }

  update(deltaSeconds) {
    if (this.currentScene && typeof this.currentScene.update === "function") {
      this.currentScene.update(deltaSeconds, this);
    }

    this.camera.update();
  }

  // frameMs: the frame's requestAnimationFrame time; the scene fade keys on it, not on the clock after the scene drew.
  render(interpolationAlpha, frameMs = clockMs()) {
    const startedMs = clockMs();
    this.heroDrawn = false;
    this.stepIris(frameMs);
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.fillStyle = CANVAS_BACKGROUND_COLOR;
    this.ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    if (this.currentScene && typeof this.currentScene.render === "function") {
      this.currentScene.render(this.ctx, interpolationAlpha, this);
    }
    this.renderSceneFade(frameMs);
    this.renderIris();
    // The copy of a travel is taken before the dev overlays are drawn.
    if (this.queued) this.beginTravel(frameMs);
    else this.renderTravel(frameMs, clockMs() - startedMs);

    if (this.debugOverlayVisible) {
      this.renderDebugOverlay();
    }
    if (this.fpsOverlayVisible) {
      this.renderFpsOverlay();
    }
  }

  // Alpha of the black overlay this frame: 1 to 0 over MOTION.fadeMs (outQuad) from the new scene's first frame,
  // else 0.
  // REDUCE FLASHING on is a cut; it is read here, at the moment of use, so a change in Settings counts at once.
  sceneFadeAlpha(now = clockMs()) {
    if (this.fadeStartMs == null) return 0;
    if (this.fadeStartMs === FADE_PENDING) this.fadeStartMs = now;
    const t = (now - this.fadeStartMs) / MOTION.fadeMs;
    if (t >= 1 || getSettings().reduceFlashing) {
      this.fadeStartMs = null;
      return 0;
    }
    return 1 - EASE.outQuad(t);
  }

  // Drawn after the scene, under the dev overlays. The fighter canvas sits over this canvas, so it fades in with
  // the same curve through its CSS opacity (1 - overlay alpha), times the scene's own fighter fade (scene.heroFade,
  // 0..1, the Home reveal; 1 when the scene has none).
  renderSceneFade(frameMs = clockMs()) {
    const alpha = this.sceneFadeAlpha(frameMs);
    const own = Number(this.currentScene?.heroFade ?? 1);
    this.setHeroOpacity((1 - alpha) * (Number.isFinite(own) ? Math.min(1, Math.max(0, own)) : 1) * this.heroMul);
    if (alpha <= 0) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
    ctx.restore();
  }

  // Writes the style only when the value changes, so a frame at rest touches no DOM.
  setHeroOpacity(opacity) {
    const value = opacity >= 1 ? "" : String(Math.max(0, Math.round(opacity * 1000) / 1000));
    if (value === this.heroOpacity) return;
    this.heroOpacity = value;
    const canvas = typeof document !== "undefined" ? document.getElementById?.(HERO_CANVAS_ID) : null;
    if (canvas?.style) canvas.style.opacity = value;
  }

  trackFps(nowMs) {
    const fps = this.fps;
    fps.frames += 1;
    if (fps.windowStartMs === 0) {
      fps.windowStartMs = nowMs;
      return;
    }
    const elapsed = nowMs - fps.windowStartMs;
    if (elapsed < 1000) {
      return;
    }
    fps.current = (fps.frames * 1000) / elapsed;
    fps.samples += 1;
    fps.sum += fps.current;
    fps.worst = Math.min(fps.worst, fps.current);
    fps.frames = 0;
    fps.windowStartMs = nowMs;
    // One log line per 30 s while the overlay is on, so adb logcat can read it on a device.
    if (this.fpsOverlayVisible && nowMs - fps.lastLogMs >= 30000) {
      fps.lastLogMs = nowMs;
      console.info(`[FPS] current=${fps.current.toFixed(1)} avg=${this.getAverageFps().toFixed(1)} worst=${fps.worst.toFixed(1)} scene=${this.currentSceneName ?? "unknown"}`);
    }
  }

  getAverageFps() {
    return this.fps.samples > 0 ? this.fps.sum / this.fps.samples : 0;
  }

  resetFpsStats() {
    this.fps = { frames: 0, windowStartMs: 0, current: 0, samples: 0, sum: 0, worst: Infinity, lastLogMs: 0 };
  }

  // Three taps within 1.2 s in the top-left 90x90 px toggle the overlay on touch devices.
  handleFpsTap(event) {
    const x = Number(event?.clientX);
    const y = Number(event?.clientY);
    if (!(x >= 0 && x <= 90 && y >= 0 && y <= 90)) {
      return;
    }
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    this.fpsTapTimesMs = this.fpsTapTimesMs.filter((t) => now - t <= 1200);
    this.fpsTapTimesMs.push(now);
    if (this.fpsTapTimesMs.length >= 3) {
      this.fpsTapTimesMs = [];
      this.fpsOverlayVisible = !this.fpsOverlayVisible;
      this.resetFpsStats();
    }
  }

  renderFpsOverlay() {
    const fps = this.fps;
    const worst = Number.isFinite(fps.worst) ? fps.worst : 0;
    const label = `FPS ${fps.current.toFixed(0)}  avg ${this.getAverageFps().toFixed(0)}  min ${worst.toFixed(0)}`;
    const ctx = this.ctx;
    ctx.save();
    ctx.font = "600 13px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const width = Math.ceil(ctx.measureText(label).width) + 20;
    const x = Math.round((this.viewWidth - width) * 0.5);
    ctx.fillStyle = "rgba(7, 12, 18, 0.85)";
    ctx.fillRect(x, 4, width, 22);
    ctx.fillStyle = fps.current >= 55 ? "#9fe1cb" : fps.current >= 40 ? "#ffe29a" : "#ff8a76";
    ctx.fillText(label, x + width * 0.5, 15);
    ctx.restore();
  }

  handleDebugToggle(event) {
    if (event?.code !== "F1") {
      return;
    }

    this.debugOverlayVisible = !this.debugOverlayVisible;
    if (event.cancelable) {
      event.preventDefault();
    }
  }

  renderDebugOverlay() {
    if (this.currentScene && typeof this.currentScene.renderDebugOverlay === "function") {
      this.currentScene.renderDebugOverlay(this.ctx, this);
    }

    const lines = [
      `Scene: ${this.currentSceneName ?? "unknown"}`,
      `View: ${this.viewWidth}x${this.viewHeight} dpr=${this.dpr.toFixed(2)}`,
      `Camera x=${Number(this.camera.x).toFixed(2)} y=${Number(this.camera.y).toFixed(2)}`,
      `Camera raw x=${Number(this.camera.rawX ?? this.camera.x).toFixed(2)} y=${Number(this.camera.rawY ?? this.camera.y).toFixed(2)}`,
    ];

    if (this.currentScene && typeof this.currentScene.getDebugLines === "function") {
      const sceneLines = this.currentScene.getDebugLines(this);
      if (Array.isArray(sceneLines)) {
        lines.push(...sceneLines.filter((line) => typeof line === "string" && line.length > 0));
      }
    }

    const padding = 10;
    const lineHeight = 18;
    const boxWidth = 460;
    const boxHeight = padding * 2 + lines.length * lineHeight;

    this.ctx.save();
    this.ctx.fillStyle = "rgba(7, 12, 18, 0.82)";
    this.ctx.fillRect(12, 12, boxWidth, boxHeight);
    this.ctx.strokeStyle = "rgba(208, 230, 255, 0.32)";
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(12, 12, boxWidth, boxHeight);
    this.ctx.fillStyle = "#e8f3ff";
    this.ctx.font = "12px monospace";
    this.ctx.textAlign = "left";
    this.ctx.textBaseline = "top";

    for (let index = 0; index < lines.length; index += 1) {
      this.ctx.fillText(lines[index], 12 + padding, 12 + padding + index * lineHeight);
    }

    this.ctx.restore();
  }

  handlePointerDown(event) {
    this.handleFpsTap(event);
    this.routePointerEvent("handlePointerDown", event);
  }

  handlePointerMove(event) {
    this.routePointerEvent("handlePointerMove", event);
  }

  handlePointerUp(event) {
    this.routePointerEvent("handlePointerUp", event);
  }

  handlePointerCancel(event) {
    this.routePointerEvent("handlePointerCancel", event);
  }

  // The tap whose action runs right now (`fired` of the scene): { x, y, rect } in CSS px, rect the touch area of its
  // control. Null for a key, for Android Back and for what comes by itself.
  tapNow() {
    const { lastDown } = this;
    const r = this.currentScene?.fired?.touch;
    if (!lastDown || !r) return null;
    const { scale, offsetX, offsetY } = designBoxTransform(this.viewWidth, this.viewHeight);
    const area = { x: offsetX + r.x * scale, y: offsetY + r.y * scale, width: r.width * scale, height: r.height * scale };
    return inside(area, lastDown.x, lastDown.y) ? { ...lastDown, rect: area } : null;
  }

  // Taps come in twos and threes, and only the first is meant for the control that opened a place or a card (or closed
  // it), not for what lies under the finger then. Until ECHO_MS went by without one, a touch near it, on the area that
  // control had, is an echo, unless it is on BACK (a fast way home stays fast): the scene may drag with it
  // (`pointer.echo`), but it presses nothing. atMs: when the finger came down. A tap that waited while a slow first
  // frame was drawn is read late.
  guardTap(tap = this.tapNow()) {
    this.echo = tap && { ...tap, untilMs: clockMs() + ECHO_MS };
  }

  isEcho(x, y, atMs) {
    const { echo } = this;
    if (!echo || atMs >= echo.untilMs) return false;
    const { scale } = designBoxTransform(this.viewWidth, this.viewHeight);
    const near = Math.hypot(x - echo.x, y - echo.y) < HIT.touch * scale && inside(echo.rect, x, y, ECHO_RIM * scale);
    if (!near || this.currentScene?.isBackAt?.({ x, y })) return false;
    echo.untilMs = atMs + ECHO_MS;
    return true;
  }

  routePointerEvent(handlerName, event) {
    if (!this.currentScene || typeof this.currentScene !== "object") {
      return;
    }
    // The frame in which a travel waits for its copy, and an iris, take no input: the scene is about to change.
    if (this.queued || this.iris) {
      return;
    }
    const down = handlerName === "handlePointerDown";
    if (this.run && down) this.run.touched = true;

    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const now = clockMs();
    const echo = down && this.isEcho(x, y, event.timeStamp > 0 && event.timeStamp < now ? event.timeStamp : now);
    if (down && !echo) this.lastDown = { x, y };
    const pointer = {
      id: event.pointerId ?? 0,
      echo,
      x,
      y,
      button: event.button ?? 0,
      buttons: event.buttons ?? 0,
      pointerType: event.pointerType ?? "unknown",
      originalEvent: event,
    };

    const handler = this.currentScene[handlerName];
    const fallbackName = handlerName.replace("handle", "on");
    const fallback = this.currentScene[fallbackName];

    let handled = false;
    if (typeof handler === "function") {
      handled = handler.call(this.currentScene, pointer, this) === true;
    } else if (typeof fallback === "function") {
      handled = fallback.call(this.currentScene, pointer, this) === true;
    }

    if (handled && event.cancelable) {
      event.preventDefault();
    }
  }
}
