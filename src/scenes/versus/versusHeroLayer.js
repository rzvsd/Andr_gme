import * as THREE from "three";
import { buildLantern } from "../../hero/lantern/buildLantern.js";
import { getCreature } from "../../hero/lantern/creatures.js";
import { wearGlowUp } from "../../hero/lantern/glowups.js";
import { createMotion } from "../../hero/lantern/motion.js";
import { EV, createRigState } from "../../hero/lantern/rigState.js";
import { PAINTS, RULES } from "../../hero/lantern/rules.js";
import { creatureId } from "../../hero/roster.js";
import { COLORS } from "../../theme/tokens.js";

// Draws the creatures (src/hero/lantern) on a transparent WebGL canvas that sits over the 2D game canvas (DDC 8.2).
// Scenes hand it a list of actors in screen pixels every frame; nothing here knows about game entities. Without WebGL
// or a DOM, `render()` returns false and the caller keeps its 2D fallback. `snapshot()` makes a still for a card.

export const HERO_CANVAS_ID = "hero-canvas";
// Rig height in units, feet to the top of the hit box. One number: every creature has the same hit box (DDC 1 rule 2).
export const HERO_RIG_HEIGHT_UNITS = RULES.hitH;

// A hero id may carry a look: "bonkle~tophat~coral" (creature, cap, paint; "default" keeps the creature's own).
export function heroLookId(hero, hat = "default", palette = "default") {
  return hat === "default" && palette === "default" ? hero : `${hero}~${hat}~${palette}`;
}

// Hero id or look id in, creature def out. Old hero ids map to their creature; an unknown id gives Bonkle. A look adds
// `cosmetics: { hat, palette }` for `setCap` and `setPaint`.
export function getHeroDef(heroId) {
  const [id, hat = "default", palette = "default"] = String(heroId ?? "").split("~");
  const base = getCreature(creatureId(id)) ?? getCreature("bonkle");
  return hat === "default" && palette === "default" ? base : Object.freeze({ ...base, cosmetics: Object.freeze({ hat, palette }) });
}

// One fixed light set for every preset: two lights, made once. A preset changes only their colours and levels, so the
// light count never changes and no shader is built again (DDC E-01). The hull is the rim: no light belongs to a creature.
export const LIGHT_PRESETS = Object.freeze({
  match: { sky: "#dfe8ff", ground: "#3a3f4a", hemi: 0.9, sun: 1.4 },
  menu: { sky: COLORS.text, ground: "#3a3f4a", hemi: 0.8, sun: 1.5 },
});

const TICK = 1 / 60; // the motion steps on its own 60 Hz clock at any frame rate (DDC 4.5)
const MAX_FRAME = 0.1; // seconds one frame can catch up
const GLOW_LIFT = 0.1; // the body's own glow under these lights; the full lift would be as bright as the face
const WIN_STILL = 42; // ticks into the win where all four wins are lit and at their widest
export const STILL_BOX = Object.freeze({ w: 2.1, h: 2.8, floor: 0.1 }); // units a still shows, and the room under the feet

const WHITE = new THREE.Color(1, 1, 1);

const toNumber = (value, fallback = 0) => (Number.isFinite(Number(value)) ? Number(value) : fallback);

// A rig with the cap and the paint of its def on. The geometry cache goes by creature, so two looks share one set.
function buildRig(def) {
  const rig = buildLantern(getCreature(def.id) ?? def);
  rig.setCap(def.cosmetics?.hat);
  rig.setPaint(def.cosmetics?.palette);
  return rig;
}

// Pose a rig, then set its look for this frame. Some materials get a new colour in `apply` and some do not, so all of
// them start from white. rim: hex colour or null for the team colour. dim: 0..1 on everything.
function applyPose(rig, motion, alpha, rim, dim) {
  const { owned, hull } = rig.materials;
  const paint = PAINTS[rig.state.paint];
  for (const material of owned) material.color.setScalar(1);
  motion.apply(rig, alpha);
  hull.color.set(rim ?? COLORS.p1);
  for (const material of owned) {
    material.color.multiplyScalar(dim);
    if (material.isMeshToonMaterial) material.emissiveIntensity = Math.min(material.emissiveIntensity, GLOW_LIFT);
    if (paint && material.userData.paint) material.userData.paint.uPaint.value.set(paint).multiplyScalar(dim);
  }
}

// Starts the trim moment toward `on` from the look the rig shows now. `motion.trim(on)` alone starts from `!on` when no
// trim runs: a trim toward the look the rig already shows (two taps in one frame) would show the other look for 15 ticks.
// A trim toward `!on` then `on` in one call aims the same trim back before its swap, so it starts and ends on `on`.
function trimFromRig({ rig, motion }, on) {
  if (!motion.trimming && rig.state.glowUp === on) motion.trim(!on);
  motion.trim(on);
}

export class HeroLayer {
  constructor() {
    this.available = null;
    this.canvas = null;
    this.renderer = null;
    this.scene = new THREE.Scene();
    this.hemi = new THREE.HemisphereLight();
    this.sun = new THREE.DirectionalLight(COLORS.impact);
    this.sun.position.set(-2, 6, 5);
    this.stage = new THREE.Group(); // the actors; hidden while a still is drawn
    this.scene.add(this.hemi, this.sun, this.stage);
    this.setLightPreset("match");
    this.camera = new THREE.OrthographicCamera(0, 1, 0, -1, 0.1, 50);
    this.camera.position.set(0, 0, 10);
    this.actors = new Map();
    this.leaving = []; // rigs to free after the next draw: until then the new rig can take over their shaders
    this.built = 0;
    this.clock = 0; // seconds since the last tick
    this.lastFrameMs = null;
    this.size = { width: 0, height: 0, dpr: 0 };
  }

  isAvailable() {
    if (this.available !== null) {
      return this.available;
    }
    if (typeof document === "undefined" || typeof window === "undefined") {
      this.available = false;
      return false;
    }
    const canvas = document.getElementById(HERO_CANVAS_ID);
    if (!canvas) {
      this.available = false;
      return false;
    }
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
    } catch {
      this.available = false;
      return false;
    }
    this.canvas = canvas;
    this.renderer.setClearColor(0x000000, 0);
    this.available = true;
    return true;
  }

  // "match" (default) or "menu".
  setLightPreset(name) {
    const preset = LIGHT_PRESETS[name] ?? LIGHT_PRESETS.match;
    this.lightPreset = LIGHT_PRESETS[name] ? name : "match";
    this.hemi.color.set(preset.sky);
    this.hemi.groundColor.set(preset.ground);
    this.hemi.intensity = preset.hemi;
    this.sun.intensity = preset.sun;
  }

  // Screen pixels -> rig units: the camera frustum is the viewport divided by unitPx.
  resize(width, height, dpr, unitPx) {
    const w = Math.max(1, Math.round(toNumber(width, 1)));
    const h = Math.max(1, Math.round(toNumber(height, 1)));
    const ratio = Math.min(2, Math.max(1, toNumber(dpr, 1)));
    if (this.size.width !== w || this.size.height !== h || this.size.dpr !== ratio) {
      this.renderer.setPixelRatio(ratio);
      this.renderer.setSize(w, h, false);
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
      this.size = { width: w, height: h, dpr: ratio };
    }
    this.camera.left = 0;
    this.camera.right = w / unitPx;
    this.camera.top = 0;
    this.camera.bottom = -h / unitPx;
    this.camera.updateProjectionMatrix();
  }

  getActor(slot, heroId) {
    const existing = this.actors.get(slot);
    if (existing && existing.heroId === heroId) {
      return existing;
    }
    if (existing) {
      this.removeActor(existing);
    }
    const def = getHeroDef(heroId);
    const rig = buildRig(def);
    const place = new THREE.Group(); // the motion writes the rig's own position
    place.add(rig.root);
    this.stage.add(place);
    this.built += 1;
    const motion = createMotion(def, { menu: true, seed: this.built });
    const actor = { slot, heroId, def, rig, motion, place, state: createRigState(), stepped: false, won: false };
    this.actors.set(slot, actor);
    return actor;
  }

  removeActor(actor) {
    actor.place.removeFromParent();
    this.leaving.push(actor.rig);
    this.actors.delete(actor.slot);
  }

  #freeLeaving() {
    for (const rig of this.leaving) rig.dispose();
    this.leaving.length = 0;
  }

  // frame: { width, height, dpr, unitPx, nowMs, reduceFlashing, actors: [entry] }
  // entry: { slot, heroId, x, y (feet, screen px), facing, visible (default true),
  //          rimColor ("#rrggbb", default the player's red),
  //          dim (0..1 brightness multiplier, default 1; the result screen dims the loser),
  //          win (true plays the creature's full win once, from the frame it becomes true),
  //          glowUp (true: the glow-up look, false: the plain one; left out keeps the rig's look),
  //          trim (true or false: the trim moment toward that look, once, in the frame it is given; DDC 7.9) }
  render(frame) {
    if (!this.isAvailable()) {
      return false;
    }
    const unitPx = Math.max(1e-3, toNumber(frame?.unitPx, 40));
    this.resize(frame?.width, frame?.height, frame?.dpr, unitPx);

    const nowMs = toNumber(frame?.nowMs, this.lastFrameMs ?? 0);
    this.clock += this.lastFrameMs === null ? TICK : THREE.MathUtils.clamp((nowMs - this.lastFrameMs) / 1000, 0, MAX_FRAME);
    this.lastFrameMs = nowMs;
    const ticks = Math.floor(this.clock / TICK + 1e-6);
    this.clock = Math.max(0, this.clock - ticks * TICK);

    const seen = new Set();
    for (const entry of frame?.actors ?? []) {
      if (!entry || entry.slot === undefined) {
        continue;
      }
      seen.add(entry.slot);
      const actor = this.getActor(entry.slot, entry.heroId);
      actor.motion.reduce = frame.reduceFlashing;
      this.#updateActor(actor, entry, ticks, unitPx);
    }
    for (const actor of [...this.actors.values()]) {
      if (!seen.has(actor.slot)) {
        this.removeActor(actor);
      }
    }

    this.renderer.render(this.scene, this.camera);
    this.#freeLeaving();
    return true;
  }

  // render() that never throws into the game loop: a broken layer logs once and goes dark.
  safeRender(frame) {
    try {
      return this.render(frame);
    } catch (error) {
      if (!this.failed) {
        this.failed = true;
        console.error("[HeroLayer] render failed; hero layer disabled for this session.", error);
      }
      this.available = false;
      return false;
    }
  }

  // Remove every actor and leave the canvas transparent. Scenes call it from onExit.
  clear() {
    if (!this.available) {
      return;
    }
    for (const actor of [...this.actors.values()]) {
      this.removeActor(actor);
    }
    this.lastFrameMs = null;
    this.clock = 0;
    this.renderer.render(this.scene, this.camera);
    this.#freeLeaving();
  }

  #updateActor(actor, entry, ticks, unitPx) {
    const { rig, motion, state, place } = actor;
    place.position.set(toNumber(entry.x) / unitPx, -toNumber(entry.y) / unitPx, 0);
    place.visible = entry.visible !== false;
    state.facing = toNumber(entry.facing, 1) < 0 ? -1 : 1;
    if (typeof entry.trim === "boolean") trimFromRig(actor, entry.trim);
    for (let i = actor.stepped ? 0 : Math.min(0, ticks - 1); i < ticks; i += 1) {
      state.ev = entry.win && !actor.won ? EV.win : 0;
      actor.won = Boolean(entry.win);
      actor.stepped = true;
      motion.step(state, TICK);
    }
    if (entry.glowUp !== undefined) wearGlowUp(actor, Boolean(entry.glowUp)); // skipped while a trim swaps the look
    applyPose(rig, motion, this.clock / TICK, entry.rimColor, THREE.MathUtils.clamp(toNumber(entry.dim, 1), 0, 1));
    rig.setRimPx(RULES.rimPx, unitPx);
  }

  // A still of one creature on a clear background, as an ImageBitmap of w x h device px (DDC 7.7). The caller keeps it
  // and calls `close()` on it. Null without WebGL.
  // def: from getHeroDef, with its look. pose: "idle", "win", or "unlit" (the dark shape of a creature not earned yet).
  // glowUp: the glow-up look (the still of a glow-up card). rim: hex colour, or null for the red of the player.
  // It draws on the layer's own canvas, copies the pixels, and draws the live picture again, all in one task.
  snapshot(def, pose, w, h, { glowUp = false, rim = null } = {}) {
    if (!this.isAvailable() || this.renderer.getContext().isContextLost()) { // a lost context draws nothing
      return null;
    }
    const { renderer, canvas, size } = this;
    const rig = buildRig(def);
    rig.setGlowUp(glowUp);
    const motion = createMotion(def, { menu: true });
    const state = createRigState();
    for (let i = 0; i < (pose === "win" ? WIN_STILL : 1); i += 1) {
      state.ev = pose === "win" && i === 0 ? EV.win : 0;
      motion.step(state, TICK);
    }
    if (pose === "unlit") {
      rig.setPaint("default");
      applyPose(rig, motion, 1, COLORS.dim, 1);
      for (const material of rig.materials.owned) if (material !== rig.materials.hull) material.color.set(COLORS.dim).multiplyScalar(0.25);
      for (const { mesh } of rig.chains) { // no team band in a dark shape
        for (let i = 0; i < mesh.count; i += 1) mesh.setColorAt(i, WHITE);
        mesh.instanceColor.needsUpdate = true;
      }
    } else {
      applyPose(rig, motion, 1, rim, 1);
    }

    const unitPx = Math.min(w / STILL_BOX.w, h / STILL_BOX.h);
    const half = w / unitPx / 2;
    const camera = new THREE.OrthographicCamera(-half, half, h / unitPx - STILL_BOX.floor, -STILL_BOX.floor, 0.1, 50);
    camera.position.z = 10;
    rig.setRimPx(RULES.rimPx * Math.max(1, size.dpr), unitPx);

    const preset = this.lightPreset;
    const grow = canvas.width < w || canvas.height < h;
    if (grow) renderer.setDrawingBufferSize(Math.max(canvas.width, w), Math.max(canvas.height, h), 1);
    const ratio = renderer.getPixelRatio();
    const copy = new OffscreenCanvas(w, h);
    this.stage.visible = false;
    this.scene.add(rig.root);
    this.setLightPreset("menu");
    try {
      renderer.setViewport(0, 0, w / ratio, h / ratio); // bottom left corner
      renderer.render(this.scene, camera);
      copy.getContext("2d").drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h);
    } finally {
      rig.root.removeFromParent();
      this.#freeLeaving();
      this.leaving.push(rig); // freed after the next draw, so a row of stills builds its shaders once
      this.stage.visible = true;
      this.setLightPreset(preset);
      if (grow) renderer.setDrawingBufferSize(size.width, size.height, size.dpr);
      else renderer.setViewport(0, 0, size.width, size.height);
      renderer.render(this.scene, this.camera);
    }
    return copy.transferToImageBitmap();
  }
}

export const heroLayer = new HeroLayer();
// Debug handle, like the lab's window.__heroLab: lets a dev console inspect the live layer.
if (typeof window !== "undefined") {
  window.__heroLayer = heroLayer;
}
