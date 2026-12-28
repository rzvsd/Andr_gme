import * as THREE from "three";
import { worldOf } from "../../config/progress.js";
import { armModel } from "../../hero/dots/armModel.js";
import { buildDot } from "../../hero/dots/buildDot.js";
import { getMember } from "../../hero/dots/family/index.js";
import { loadMesh, meshOf, readyMesh } from "../../hero/dots/load.js";
import { createDotMotion, topOf } from "../../hero/dots/motion.js";
import { COLOURS, EMPTY_WORLD, addThing, decodeWorld, encodeWorld, firstWorld } from "../../hero/dots/world.js";
import { wearGlowUp } from "../../hero/lantern/glowups.js";
import { EV, createRigState } from "../../hero/lantern/rigState.js";
import { RULES } from "../../hero/lantern/rules.js";
import { championEntry, creatureId } from "../../hero/roster.js";
import { COLORS } from "../../theme/tokens.js";
import { heroTint } from "../../hero/championPowers.js";
import { LIGHTS_OUT } from "../../config/edition.js";
import { baseOf } from "../../hero/dots/lightsout/index.js";
import { heroForm } from "../../story/storyRules.js";

// Draws the heroes (src/hero/dots) on a transparent WebGL canvas that sits over the 2D game canvas (DDC 8.2).
// Scenes hand it a list of actors in screen pixels every frame; nothing here knows about game entities. Without WebGL
// or a DOM, `render()` returns false and the caller keeps its 2D fallback. `snapshot()` makes a still for a card.

export const HERO_CANVAS_ID = "hero-canvas";
// Rig height in units, feet to the top of the hit box. One number: every hero has the same hit box (DDC 1 rule 2).
export const HERO_RIG_HEIGHT_UNITS = RULES.hitH;

// A hero id may carry a look: "dot~AAEDQ" (the hero and the code of its world, hero/dots/world.js). A plain id is the
// hero with the world it starts with.
export const heroLookId = (hero, world = null) => (world ? `${hero}~${encodeWorld(world)}` : hero);

// The body a hero of the player has: in LIGHTS OUT! its form ("gulp4"), in Classic the hero.
export const bodyOf = (progress, hero = progress.equipped.hero) => (LIGHTS_OUT ? heroForm(progress, hero) : hero);

// The world the player put on a hero. Null in LIGHTS OUT! when nobody has dressed it yet: each form then wears its own
// world (Dot's Cosmic form its village).
const dressOf = (progress, hero) => (LIGHTS_OUT && !progress.worlds[creatureId(hero)] ? null : worldOf(progress, hero));

// The look of one hero of the player: the one in use, or another one.
export const lookOf = (progress, hero = progress.equipped.hero) => heroLookId(bodyOf(progress, hero), dressOf(progress, hero));

// The hero in use with one more thing: a palette or a design on its world, or another hero in its own world, or a form of
// a hero ("gulp4") as the player dressed that hero. A foe is a form too, and wears what it wears in the match.
export function lookWith(progress, kind, id) {
  if (kind === "hero") return lookOf(progress, id);
  if (kind === "form") return heroLookId(id, dressOf(progress, baseOf(id)));
  if (kind === "foe") return id;
  const worn = progress.equipped.hero;
  const hero = championEntry(worn) ? "dot" : worn; // a gift for the look goes on Dot when a champion is in use (gifts.js)
  return heroLookId(bodyOf(progress, hero), { ...worldOf(progress, hero), ...(kind === "palette" ? { colour: id } : { design: id }) });
}

// Hero id or look id in; out: the fields a screen reads, `member` (the def the rig is made of) and `world`. Old hero ids
// map to the hero in their place; an unknown id gives Dot.
// A screen asks for the same looks every frame, and reading the code of a world is not free: the last DEFS_KEPT
// answers are kept. They are frozen, and nothing changes a world in place.
const DEFS_KEPT = 64;
const defs = new Map();
export function getHeroDef(heroId) {
  const key = String(heroId ?? "");
  const kept = defs.get(key);
  if (kept) return kept;
  const [id, code] = key.split("~");
  const member = getMember(creatureId(id)) ?? getMember("dot");
  const world = decodeWorld(code) ?? firstWorld(member.id);
  const def = Object.freeze({
    id: member.id, name: member.name, kind: member.kind, bio: member.bio, member, world,
    top: topOf(member, world), // height in units, with everything on it
    colors: Object.freeze({ body: COLOURS[world.colour].pal?.[0] ?? member.pal[0], tint: heroTint(member.id) }),
  });
  defs.set(key, def);
  if (defs.size > DEFS_KEPT) defs.delete(defs.keys().next().value);
  return def;
}

// Lights for the props of the cards only: a hero brings its own light (hero/dots/buildDot.js).
// One fixed light set for every preset: two lights, made once. A preset changes only their colours and levels, so the
// light count never changes and no shader is built again (DDC E-01).
export const LIGHT_PRESETS = Object.freeze({
  match: { sky: "#dfe8ff", ground: "#3a3f4a", hemi: 0.9, sun: 1.4 },
  menu: { sky: COLORS.text, ground: "#3a3f4a", hemi: 1.7, sun: 2.2 },
});

const TICK = 1 / 60; // the motion steps on its own 60 Hz clock at any frame rate (DDC 4.5)
const MAX_FRAME = 0.1; // seconds one frame can catch up
const WIN_STILL = 55; // ticks into the win: at rest between the two hops, both arms up
const HABIT_WAIT = 1; // seconds until the first habit of a hero that may have them again (hop)
export const STILL_BOX = Object.freeze({ w: 2.5, h: 3, floor: 0.1 }); // units a still shows, and the room under the feet: the tallest look is 2.85
export const ARM_BOX = Object.freeze({ w: 0.84, h: 0.6, floor: 0.05 }); // the same for a still of one weapon
export const TOY_BOX = Object.freeze({ w: 0.8, h: 0.8, floor: 0.1 }); // the same for a still of one toy

const toNumber = (value, fallback = 0) => (Number.isFinite(Number(value)) ? Number(value) : fallback);

// The rig and the motion of a hero in its world.
function buildActor(def, { size, light, ...options } = {}) {
  const rig = buildDot(def.member, { size, light });
  const motion = createDotMotion(def.member, { menu: true, ...options });
  rig.setWorld(def.world);
  motion.setWorld(def.world);
  return { rig, motion };
}

// The motion in the pose of a win still. It is fresh: the same steps from the same start give the same pose.
function strikeWin(motion, state) {
  for (let i = 0; i < WIN_STILL; i += 1) {
    state.ev = i === 0 ? EV.win : 0;
    motion.step(state, TICK);
  }
}

// Pose a rig, then set its look for this frame. rim: hex colour or null for the team colour. dim: 0..1 on everything.
function applyPose(rig, motion, alpha, rim, dim) {
  motion.apply(rig, alpha);
  rig.setRim(rim ?? COLORS.p1);
  rig.setDim(dim);
}

// The meshes a still needs. False starts to load them: a still waits, it never shows the stand-in.
const meshesReady = (def) => [meshOf(def), ...(def.world.things.length ? ["things"] : [])].map((id) => readyMesh(id, "big") ?? (loadMesh(id, "big"), null)).every(Boolean);

// The view of a still: `box` fills w x h px, with the feet at the foot of it.
function stillCamera(box, w, h) {
  const unitPx = Math.min(w / box.w, h / box.h);
  const half = w / unitPx / 2;
  const camera = new THREE.OrthographicCamera(-half, half, h / unitPx - box.floor, -box.floor, 0.1, 50);
  camera.position.z = 10;
  return { camera, unitPx };
}

// A hero in the small size, which shares its shaders with the big one and loads the shapes a match needs, with all that
// a hero can show: a weapon in its hand and a toy on its head.
function sampleOf(def) {
  const { rig, motion } = buildActor({ ...def, world: addThing(EMPTY_WORLD, "tree") }, { size: "small", light: "match" });
  motion.step(createRigState(), TICK);
  applyPose(rig, motion, 1, null, 1);
  return rig;
}

// Starts the trim moment toward `on` from the look the rig shows now. `motion.trim(on)` alone starts from `!on` when no
// trim runs: a trim toward the look the rig already shows (two taps in one frame) would show the other look for 15 ticks.
// A trim toward `!on` then `on` in one call aims the same trim back before its swap, so it starts and ends on `on`.
function trimFromRig({ rig, motion }, on) {
  if (!motion.trimming && rig.state.glowUp === on) motion.trim(!on);
  motion.trim(on);
}

const REBUILD_MS = 2000;
const WARM_PX = 4; // the size of the first draw of a shader
const WARM_PAUSE_MS = 200; // between two first draws that stills ask for: the heroes that are ready get their pictures then
const WARM_MAX_MS = 3000; // a driver or a network that never answers holds the hero back no longer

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
    this.kept = new Map(); // key -> { ready, warm, root, done }: the shaders built so far
    this.warming = null; // { kept, atMs, fence }: the shader in its first draw
    this.warmedMs = -WARM_PAUSE_MS; // when the last first draw was through
    this.smudged = false; // the canvas holds something else than the live picture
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
      this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: (window.devicePixelRatio || 1) < 2 });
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

  // win: of its first entry. A hero that begins in the pose of its still has the start of a still, too.
  getActor(slot, heroId, win = false) {
    const existing = this.actors.get(slot);
    if (existing && existing.heroId === heroId) {
      return existing;
    }
    const def = getHeroDef(heroId);
    if (existing?.def.id === def.id) { // the same hero, and the player changed its world: the rig stays
      existing.rig.setWorld(def.world);
      existing.motion.setWorld(def.world);
      return Object.assign(existing, { heroId, def });
    }
    if (existing) {
      this.removeActor(existing);
    }
    const { rig, motion } = buildActor(def, { seed: win === "still" ? 0 : this.built + 1 });
    const place = new THREE.Group(); // the motion writes the rig's own position
    place.add(rig.root);
    this.stage.add(place);
    this.built += 1;
    const actor = { slot, heroId, def, rig, motion, place, state: createRigState(), stepped: false, won: false };
    this.actors.set(slot, actor);
    return actor;
  }

  // A shader takes up to a second to build, and a draw that needs it waits. So it is built beside the game loop, and until
  // it is ready the hero is not drawn. sample(): a rig that uses it, { root, loaded }; it is kept, so the shader is built
  // once. False until then. After a failed build (a lost context) it is asked for again a little later.
  isBuilt(key, sample) {
    let kept = this.kept.get(key);
    if (!kept) {
      const { renderer } = this;
      const { root, loaded } = sample();
      const now = !renderer?.compileAsync;
      kept = { ready: now, root, done: null, warm: now };
      this.kept.set(key, kept);
      if (!now) {
        const shapes = Promise.race([loaded, new Promise((resolve) => setTimeout(resolve, WARM_MAX_MS))]); // offline it goes on without them
        kept.done = Promise.all([renderer.compileAsync(root, this.camera, this.scene), shapes]).then(() => { kept.ready = true; })
          .catch(() => { setTimeout(() => this.kept.delete(key), REBUILD_MS); });
      }
    }
    return kept.ready;
  }

  // A shader that is built still costs its first draw: the driver finishes it there, for 0.1 to 1 s, and the picture
  // stands still. So the first draw is a few pixels that nobody sees, and the hero shows when the graphics chip says
  // that it is through. True then. One shader at a time. In the call that draws the pixels the live picture is gone:
  // `smudged`. still: a still asks, not a hero of the stage; it can wait a little.
  #isWarm(kept, still) {
    const wait = this.#isWarming() || (still && performance.now() - this.warmedMs < WARM_PAUSE_MS);
    const { renderer } = this;
    const gl = renderer?.getContext?.();
    if (!kept.warm && !wait && !gl.isContextLost()) {
      const { camera } = stillCamera(STILL_BOX, WARM_PX, WARM_PX);
      this.#aside(kept.root, () => {
        renderer.setViewport(0, 0, WARM_PX, WARM_PX);
        renderer.render(this.scene, camera);
        renderer.setViewport(0, 0, this.size.width, this.size.height);
      });
      this.smudged = true;
      this.warming = { kept, atMs: performance.now(), fence: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) };
      gl.flush();
    }
    return kept.warm;
  }

  // The graphics chip still works on the first draw of a shader. A still would wait for it, so none is made meanwhile.
  // When the context was lost meanwhile, the draw and its mark are gone with it: the hero gets its first draw later.
  #isWarming() {
    if (!this.warming) return false;
    const { kept, atMs, fence } = this.warming;
    const gl = this.renderer.getContext();
    if (!fence || gl.isContextLost() || !gl.isSync(fence)) {
      this.warming = null;
      return false;
    }
    if (gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - atMs < WARM_MAX_MS) return true;
    gl.deleteSync(fence);
    kept.warm = true;
    this.warming = null;
    this.warmedMs = performance.now();
    return false;
  }

  // Runs `draw` with only `root` in the scene.
  #aside(root, draw) {
    this.stage.visible = false;
    this.scene.add(root);
    try {
      draw();
    } finally {
      root.removeFromParent();
      this.stage.visible = true;
    }
  }

  #canDraw(def, still = false) {
    return this.isBuilt(def.id, () => sampleOf(def)) && this.#isWarm(this.kept.get(def.id), still);
  }

  // The live picture again, after something else was drawn on its canvas.
  #restore() {
    this.renderer.render(this.scene, this.camera);
    this.smudged = false;
  }

  // Gets heroes ready one after the other while a menu is on, so a match starts without a stop.
  async prepare(ids) {
    if (!this.isAvailable()) return;
    for (const id of ids) {
      const def = getHeroDef(id);
      this.isBuilt(def.id, () => sampleOf(def));
      await this.kept.get(def.id).done;
    }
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
  //          size (1 is its own size, for a hero that pops in or out or steps out of a picture of another size; it grows
  //          from its feet),
  //          dim (0..1 brightness multiplier, default 1; the result screen dims the loser),
  //          win (true plays the full win once, from the frame it becomes true; a number again when it changes; "still"
  //          from its first entry on: it holds the pose of its win still, and goes on with that win from the entry without it),
  //          glowUp (true: the night lights, false: the plain look; left out keeps the rig's look),
  //          trim (true or false: the trim moment toward that look, once, in the frame it is given; DDC 7.9),
  //          arm (the weapon in its hand, an id of hero/dots/arms.js; null: none; left out: the blaster),
  //          hop (how high it jumps in a win and in its habits, default 1; 0: it has no habits, it breathes, blinks and
  //          looks around), tall (the most its body may stretch, 1 is its size at rest; no limit by default),
  //          haunt (what rig.setHaunt gets, for a dark copy on a menu: story/team.js; none by default),
  //          turn (radians the hero is turned round, for the builder), poke (true: a finger touched it in this frame) }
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
      const actor = this.getActor(entry.slot, entry.heroId, entry.win);
      actor.motion.reduce = frame.reduceFlashing;
      this.#updateActor(actor, entry, ticks, unitPx);
    }
    for (const actor of [...this.actors.values()]) {
      if (!seen.has(actor.slot)) {
        this.removeActor(actor);
      }
    }

    this.#restore();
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
    place.scale.setScalar(Math.max(1e-3, toNumber(entry.size, 1)));
    place.visible = entry.visible !== false && this.#canDraw(actor.def);
    state.facing = toNumber(entry.facing, 1) < 0 ? -1 : 1;
    if (typeof entry.trim === "boolean") trimFromRig(actor, entry.trim);
    if (entry.hop === 0) motion.state.quirkAt = HABIT_WAIT;
    if (entry.win === "still") {
      if (!actor.stepped) strikeWin(motion, state);
      actor.stepped = true;
      ticks = 0;
    }
    for (let i = actor.stepped ? 0 : Math.min(0, ticks - 1); i < ticks; i += 1) {
      const jumps = motion.act === "win" && motion.state.bob > 0; // the next cheer waits until it stands: no turn is cut
      const wins = entry.win && entry.win !== actor.won && !jumps;
      state.ev = wins ? EV.win : 0;
      if (wins || !entry.win) actor.won = entry.win || false;
      actor.stepped = true;
      motion.step(state, TICK);
    }
    const arm = entry.arm === undefined ? "base" : entry.arm;
    if (rig.state.arm !== arm) rig.setArm(arm);
    motion.turn = toNumber(entry.turn);
    motion.hop = toNumber(entry.hop, 1);
    motion.tall = entry.tall ?? Infinity;
    if (entry.poke) motion.poke();
    if (entry.glowUp !== undefined) wearGlowUp(actor, Boolean(entry.glowUp)); // skipped while a trim swaps the look
    if ((entry.haunt ?? null) !== (actor.haunt ?? null)) rig.setHaunt?.(actor.haunt = entry.haunt ?? null);
    applyPose(rig, motion, this.clock / TICK, entry.rimColor, THREE.MathUtils.clamp(toNumber(entry.dim, 1), 0, 1));
    rig.setRimPx(RULES.rimPx, unitPx);
  }

  // A still of one hero on a clear background, with empty hands, as an ImageBitmap of w x h device px (DDC 7.7). The caller keeps it
  // and calls `close()` on it. Null without WebGL, and until the meshes of the hero are loaded.
  // def: from getHeroDef, with its look. pose: "idle" or "win".
  // glowUp: the night lights (the still of the "AT NIGHT" card). rim: hex colour, or null for the red of the player.
  // It draws on the layer's own canvas, copies the pixels, and draws the live picture again, all in one task.
  snapshot(def, pose, w, h, { glowUp = false, rim = null, haunt = null } = {}) {
    if (!this.isAvailable() || this.renderer.getContext().isContextLost()) return null; // a lost context draws nothing
    if (![meshesReady(def), this.#canDraw(def, true), !this.#isWarming()].every(Boolean)) { // asks for all at once
      if (this.smudged) this.#restore();
      return null;
    }
    const { rig, motion } = buildActor(def);
    rig.setGlowUp(glowUp);
    if (haunt) rig.setHaunt?.(haunt);
    rig.setArm(null);
    const state = createRigState();
    if (pose === "win") strikeWin(motion, state);
    else motion.step(state, TICK);
    applyPose(rig, motion, 1, rim, 1);
    return this.#still(rig, STILL_BOX, w, h);
  }

  // A still of one toy without a planet. Null as above.
  toy(id, w, h) {
    const def = getHeroDef("dot");
    if (!this.isAvailable() || this.renderer.getContext().isContextLost()) return null;
    if (![readyMesh("things", "big"), this.#canDraw(def, true), !this.#isWarming()].every(Boolean)) {
      loadMesh("things", "big");
      if (this.smudged) this.#restore();
      return null;
    }
    const { rig, motion } = buildActor({ ...def, world: addThing(EMPTY_WORLD, id) });
    motion.step(createRigState(), TICK);
    applyPose(rig, motion, 1, COLORS.text, 1);
    rig.showToy(id);
    return this.#still(rig, TOY_BOX, w, h);
  }

  // A still of one weapon, in soft light of its own. Null as above.
  arm(id, w, h) {
    if (!this.isAvailable() || this.renderer.getContext().isContextLost()) return null;
    if (!readyMesh("arms", "small") || this.#isWarming()) {
      loadMesh("arms", "small");
      if (this.smudged) this.#restore();
      return null;
    }
    const mats = new Map();
    const toon = (color) => mats.get(color) ?? mats.set(color, new THREE.MeshLambertMaterial({ color })).get(color);
    const root = new THREE.Group();
    const model = armModel(id, toon);
    model.position.y = ARM_BOX.h / 2 - ARM_BOX.floor;
    model.rotation.set(0.12, -0.35, 0);
    const sun = new THREE.DirectionalLight("#ffffff", 2.4);
    sun.position.set(-1, 3, 4);
    root.add(model, new THREE.HemisphereLight("#ffffff", "#8a93c8", 1.9), sun);
    return this.#still({ root, setRimPx() {}, dispose: () => mats.forEach((m) => m.dispose()) }, ARM_BOX, w, h);
  }

  // The picture is drawn at twice its size where the canvas has room for it, so its edges are smooth.
  #still(rig, box, width, height) {
    const { renderer, canvas, size } = this;
    const fine = 2 * width <= canvas.width && 2 * height <= canvas.height ? 2 : 1;
    const [w, h] = [width * fine, height * fine];
    const { camera, unitPx } = stillCamera(box, w, h);
    rig.setRimPx(RULES.rimPx * fine * Math.max(1, size.dpr), unitPx);

    const preset = this.lightPreset;
    const grow = canvas.width < w || canvas.height < h;
    if (grow) renderer.setDrawingBufferSize(Math.max(canvas.width, w), Math.max(canvas.height, h), 1);
    const ratio = renderer.getPixelRatio();
    const copy = new OffscreenCanvas(width, height);
    this.setLightPreset("menu");
    try {
      this.#aside(rig.root, () => {
        renderer.setViewport(0, 0, w / ratio, h / ratio); // bottom left corner
        renderer.render(this.scene, camera);
        copy.getContext("2d").drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, width, height);
      });
    } finally {
      this.#freeLeaving();
      this.leaving.push(rig); // freed after the next draw, so a row of stills builds its shaders once
      this.setLightPreset(preset);
      if (grow) renderer.setDrawingBufferSize(size.width, size.height, size.dpr);
      else renderer.setViewport(0, 0, size.width, size.height);
      this.#restore();
    }
    return copy.transferToImageBitmap();
  }
}

export const heroLayer = new HeroLayer();
// Debug handle, like the lab's window.__heroLab: lets a dev console inspect the live layer.
if (typeof window !== "undefined") {
  window.__heroLayer = heroLayer;
}
