import { Camera } from "./Camera.js";
import { EventBus } from "./EventBus.js";
import { Input } from "./Input.js";
import {
  CANVAS_BACKGROUND_COLOR,
  FIXED_UPS,
} from "../config/constants.js";
import { getSettings } from "../config/settings.js";
import { COLORS, EASE, MOTION } from "../theme/tokens.js";

// The fighter canvas (versusHeroLayer.js HERO_CANVAS_ID; not imported here, it pulls in Three.js).
const HERO_CANVAS_ID = "hero-canvas";
const clockMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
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

  switchScene(name, payload = undefined) {
    if (!this.scenes.has(name)) {
      return false;
    }

    const nextScene = this.scenes.get(name);
    const previousScene = this.currentScene;
    const previousSceneName = this.currentSceneName;
    const transition = {
      from: previousSceneName,
      to: name,
      payload,
    };

    if (previousScene && typeof previousScene.onExit === "function") {
      previousScene.onExit(this, transition);
    }

    this.currentSceneName = name;
    this.currentScene = nextScene;
    // The switch itself stays synchronous; only the first frames of the new scene fade in (renderSceneFade).
    this.fadeStartMs = FADE_PENDING;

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
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.fillStyle = CANVAS_BACKGROUND_COLOR;
    this.ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    if (this.currentScene && typeof this.currentScene.render === "function") {
      this.currentScene.render(this.ctx, interpolationAlpha, this);
    }
    this.renderSceneFade(frameMs);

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
    this.setHeroOpacity((1 - alpha) * (Number.isFinite(own) ? Math.min(1, Math.max(0, own)) : 1));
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

  routePointerEvent(handlerName, event) {
    if (!this.currentScene || typeof this.currentScene !== "object") {
      return;
    }

    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const pointer = {
      id: event.pointerId ?? 0,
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
