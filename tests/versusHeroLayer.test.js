import { afterEach, describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import {
  HERO_RIG_HEIGHT_UNITS,
  HeroLayer,
  getHeroDef,
  heroLayer,
  heroLookId,
} from "../src/scenes/versus/versusHeroLayer.js";
import { createProgress, saveProgress } from "../src/config/progress.js";
import { cardDef } from "../src/hero/lantern/cards.js";
import { MenuScene } from "../src/scenes/MenuScene.js";
import { GameOverScene, SKIP_GUARD_SECONDS, cardTimes } from "../src/scenes/GameOverScene.js";
import { cardRect, cardStills, drawCard } from "../src/ui/lanternCard.js";
import { PLAYER_CHARACTER_ROSTER } from "../src/theme/playerRoster.js";
import { ROSTER, creatureId } from "../src/hero/roster.js";
import { itemName } from "../src/ui/itemNames.js";
import { buildLantern, geometryRefs, shared, teamBand } from "../src/hero/lantern/buildLantern.js";
import { CREATURES, TEMPLATE, getCreature } from "../src/hero/lantern/creatures.js";
import { TELL_MARKS } from "../src/hero/lantern/voices.js";
import {
  PAINTS,
  ROLES,
  RULES,
  UI_COLORS,
  chroma,
  deltaE2000,
  contrastOnBg,
  BG_LUM,
  iou,
  maskBox,
  measureRig,
  median,
  relLumHex,
  uniquenessKey,
} from "../src/hero/lantern/rules.js";
import { KIN } from "../src/theme/tokens.js";
import { JOKES, PERSONALITIES, createMotion, jokeShapeProblems } from "../src/hero/lantern/motion.js";
import { EV, createRigState, rigStateOf } from "../src/hero/lantern/rigState.js";

// The menu layer with a stub renderer (T-208, DDC 8.2). `seen` gets one record per draw.
function stubLayer() {
  const layer = new HeroLayer();
  const seen = [];
  let ratio = 1;
  const canvas = { style: {}, width: 300, height: 150 };
  layer.canvas = canvas;
  layer.available = true;
  layer.renderer = {
    viewport: null,
    lost: false,
    getContext() { return { isContextLost: () => this.lost }; },
    setPixelRatio: (r) => { ratio = r; },
    getPixelRatio: () => ratio,
    setSize(w, h) { this.setDrawingBufferSize(w, h, ratio); },
    setDrawingBufferSize(w, h, r) {
      ratio = r;
      Object.assign(canvas, { width: w * r, height: h * r });
      this.viewport = [0, 0, w, h];
    },
    setViewport(...v) { this.viewport = v; },
    render(scene, camera) {
      const rigs = [];
      scene.traverseVisible((o) => { if (CREATURES.some((c) => c.id === o.name)) rigs.push(o); });
      seen.push({ rigs, camera, viewport: this.viewport, preset: layer.lightPreset, rims: [...layer.actors.values()].map((x) => x.rig.materials.hullWidth.value) });
    },
  };
  let now = 1000;
  return {
    layer, canvas, seen,
    frame(actors, ms = 1000 / 60, more = {}) {
      now += ms;
      return layer.render({ width: 800, height: 400, dpr: 2, unitPx: 80, nowMs: now, actors, ...more });
    },
  };
}

describe("hero layer", () => {
  const at = (slot, heroId, more = {}) => ({ slot, heroId, x: 160, y: 320, facing: 1, ...more });
  const lightsIn = (scene) => {
    let n = 0;
    scene.traverse((o) => { if (o.isLight) n += 1; });
    return n;
  };

  it("maps creature ids, old hero ids and looks to creature defs; an unknown id gives Bonkle", () => {
    for (const creature of CREATURES) expect(getHeroDef(creature.id)).toMatchObject(creature);
    for (const { key } of PLAYER_CHARACTER_ROSTER) expect(getHeroDef(key)).toBe(getHeroDef(creatureId(key)));
    for (const id of ["pear", "", undefined]) expect(getHeroDef(id).id).toBe("bonkle");
    expect(getHeroDef(heroLookId("lug"))).toBe(getHeroDef("lug"));
    const look = getHeroDef(heroLookId("chonk", "tophat", "default"));
    expect([look.id, look.rig, look.cosmetics]).toEqual(["lug", "lantern", { hat: "tophat", palette: "default" }]);
    expect(HERO_RIG_HEIGHT_UNITS).toBe(RULES.hitH);
  });

  it("names every creature of the roster", () => {
    for (const c of ROSTER) expect(itemName("hero", c.id)).toBe(c.name.toUpperCase());
    expect(itemName("hero", "pudd")).toBe("BONKLE");
  });

  it("reports unavailable without a DOM and renders nothing", () => {
    const layer = new HeroLayer();
    expect(layer.isAvailable()).toBe(false);
    expect(layer.render({ width: 800, height: 400, actors: [] })).toBe(false);
    expect(layer.snapshot(getHeroDef("lug"), "win", 100, 130)).toBe(null);
    expect(() => layer.clear()).not.toThrow();
  });

  it("keeps one light set: the same count with 1, 4 and 12 actors, after 20 swaps and in both presets", () => {
    const { layer, frame } = stubLayer();
    const lights = [lightsIn(layer.scene)];
    for (const n of [1, 4, 12]) {
      frame(Array.from({ length: n }, (_, i) => at(i, CREATURES[i % 4].id)));
      expect(layer.actors.size).toBe(n);
      lights.push(lightsIn(layer.scene));
    }
    for (let i = 0; i < 20; i += 1) frame([at(0, CREATURES[i % 4].id)]);
    layer.setLightPreset("menu");
    lights.push(lightsIn(layer.scene));
    expect(new Set(lights)).toEqual(new Set([2]));
    layer.clear();
  });

  it("frees a rig on every swap, after the draw that shows the new one, and all of them on clear", () => {
    const { layer, seen, frame } = stubLayer();
    const taper = getCreature("taper");
    const lug = getCreature("lug");
    frame([at("a", "taper")]);
    const old = layer.actors.get("a").rig;
    const freedAt = [];
    old.materials.body.addEventListener("dispose", () => freedAt.push(seen.length));
    frame([at("a", "lug")]);
    expect(freedAt).toEqual([2]); // the second draw is done
    expect([geometryRefs(taper), geometryRefs(lug)]).toEqual([0, 1]);
    const before = layer.stage.children.length;
    for (let i = 0; i < 20; i += 1) frame([at("a", i % 2 ? "lug" : "lug~tophat~sky")]);
    expect([geometryRefs(lug), layer.stage.children.length]).toEqual([1, before]);
    frame([]); // an actor that is not in the frame goes too
    expect([geometryRefs(lug), layer.actors.size]).toEqual([0, 0]);
    frame([at("a", "taper"), at("b", "taper")]);
    expect(geometryRefs(taper)).toBe(2);
    layer.clear();
    expect([geometryRefs(taper), layer.stage.children.length]).toEqual([0, 0]);
  });

  it.each([50, 60, 90, 120, 144])("steps the motion 60 times a second at %i frames a second", (hz) => {
    const { layer, frame } = stubLayer();
    frame([at("a", "bonkle")]);
    const { motion } = layer.actors.get("a");
    let ticks = 0;
    let alphas = [];
    const { step, apply } = motion;
    motion.step = (state, dt) => {
      expect(dt).toBeCloseTo(1 / 60, 9);
      ticks += 1;
      return step(state, dt);
    };
    motion.apply = (rig, alpha) => {
      alphas.push(alpha);
      apply(rig, alpha);
    };
    for (let i = 0; i < hz; i += 1) frame([at("a", "bonkle")], 1000 / hz);
    expect(Math.abs(ticks - 60)).toBeLessThanOrEqual(1);
    expect(alphas.every((x) => x >= 0 && x < 1)).toBe(true);
    ticks = 0;
    frame([at("a", "bonkle")], 5000); // back from the background: no long catch-up
    expect(ticks).toBeLessThanOrEqual(7);
    layer.clear();
  });

  it("sets the rim of every actor right before each draw, from the px per unit of that draw", () => {
    const { layer, seen, frame } = stubLayer();
    for (const unitPx of [80, 33]) {
      frame([at("a", "taper"), at("b", "fizz")], 16, { unitPx });
      expect(seen.at(-1).rims).toEqual([RULES.rimPx / unitPx, RULES.rimPx / unitPx]);
    }
    layer.clear();
  });

  it("puts the feet at the given screen point, wears the cap and the paint, and dims all of it without drift", () => {
    const { layer, frame } = stubLayer();
    const look = "fizz~beanie~coral";
    frame([at("a", look)]);
    const { rig, place } = layer.actors.get("a");
    expect([place.position.x, place.position.y]).toEqual([2, -4]);
    expect([rig.state.cap, rig.state.paint]).toEqual(["beanie", "coral"]);
    const { uPaint } = rig.materials.body.userData.paint;
    const levels = () => [...rig.materials.owned.map((m) => m.color.r), uPaint.value.r];
    const rest = levels();
    for (let i = 0; i < 5; i += 1) frame([at("a", look, { dim: 0.5 })], 0);
    levels().forEach((v, i) => expect(v).toBeCloseTo(rest[i] * 0.5, 6));
    frame([at("a", look, { rimColor: "#5d6577" })], 0);
    expect(rig.materials.hull.color.getHexString()).toBe("5d6577");
    frame([at("a", look)], 0);
    expect(levels()).toEqual(rest);
    layer.clear();
  });

  it("plays the win once per rise of the flag, also when it rises in a frame without a tick", () => {
    const { layer, frame } = stubLayer();
    frame([at("a", "lug")]);
    const { motion } = layer.actors.get("a");
    frame([at("a", "lug", { win: true })], 0);
    expect(motion.out.moment).toBe("idle");
    frame([at("a", "lug", { win: true })]);
    expect(motion.out.moment).toBe("win");
    for (let i = 0; i < 200; i += 1) frame([at("a", "lug", { win: true })]);
    expect(motion.out.moment).toBe("idle");
    frame([at("a", "lug")]);
    frame([at("a", "lug", { win: true })]);
    expect(motion.out.moment).toBe("win");
    layer.clear();
  });

  it("passes the reduce flashing setting of each frame on to the motion", () => {
    const { layer, frame } = stubLayer();
    frame([at("a", "lug")], 16, { reduceFlashing: true });
    const { motion } = layer.actors.get("a");
    expect(motion.reduce).toBe(true);
    frame([at("a", "lug")], 16, { reduceFlashing: false });
    expect(motion.reduce).toBe(false);
    layer.clear();
  });

  it("snapshot draws the still alone, gives its bitmap, and puts the live picture back", () => {
    const copies = [];
    vi.stubGlobal("OffscreenCanvas", class {
      constructor(width, height) {
        Object.assign(this, { width, height });
      }
      getContext() {
        return { drawImage: (_, ...r) => copies.push(r) };
      }
      transferToImageBitmap() {
        return { width: this.width, height: this.height };
      }
    });
    try {
      const { layer, canvas, seen, frame } = stubLayer();
      const taper = getCreature("taper");
      frame([at("a", "lug")]);
      const live = layer.actors.get("a").rig.root;
      for (const [pose, w, h] of [["idle", 264, 352], ["win", 264, 352], ["unlit", 264, 352], ["win", 600, 900]]) {
        seen.length = 0;
        expect(layer.snapshot(getHeroDef("taper~beanie~mint"), pose, w, h)).toEqual({ width: w, height: h });
        expect(seen).toHaveLength(2);
        expect(seen[0].rigs.map((r) => r.name)).toEqual(["taper"]);
        expect(seen[0].preset).toBe("menu");
        const beads = [];
        seen[0].rigs[0].traverse((o) => { if (o.instanceColor) beads.push(...o.instanceColor.array); });
        expect(beads.length).toBeGreaterThan(0);
        expect(beads.every((v) => v === 1)).toBe(pose === "unlit");
        expect([seen[1].rigs, seen[1].camera, seen[1].preset]).toEqual([[live], layer.camera, "match"]);
        expect(seen[1].viewport).toEqual([0, 0, 800, 400]);
        expect([canvas.width, canvas.height]).toEqual([1600, 800]);
        expect(geometryRefs(taper)).toBe(1); // the last still keeps the shaders until the next draw
      }
      layer.renderer.lost = true; // an empty still must not be kept
      expect(layer.snapshot(getHeroDef("taper"), "win", 264, 352)).toBeNull();
      layer.renderer.lost = false;
      expect(copies[0]).toEqual([0, 800 - 352, 264, 352, 0, 0, 264, 352]);
      expect(copies[3]).toEqual([0, 0, 600, 900, 0, 0, 600, 900]); // the canvas grew for this one
      frame([at("a", "lug")]);
      expect(geometryRefs(taper)).toBe(0);
      layer.clear();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

// Lantern rig (T-68, DDC 3.1, 2.1, 2.3, 6.7). Geometry builds in Node; no WebGL.
describe("lantern rig", () => {
  const listen = (resource, log) => {
    const fn = () => log.push(resource);
    resource.addEventListener("dispose", fn);
    return fn;
  };

  it("builds every creature inside the phone budget, also with a cap and the glow-up on", () => {
    expect(CREATURES.map((c) => c.id)).toEqual(["taper", "bonkle", "lug", "fizz", "tuft", "dottle", "poff", "glint"]);
    for (const def of CREATURES) {
      const rig = buildLantern(def);
      const s = rig.stats();
      expect(s.calls, def.id).toBeLessThanOrEqual(RULES.drawCap);
      expect(s.tris, def.id).toBeLessThanOrEqual(RULES.triCap);
      rig.setCap("tophat");
      rig.setGlowUp(true);
      const worst = rig.stats();
      expect(worst.calls, def.id).toBeLessThanOrEqual(RULES.drawCap);
      expect(worst.tris, def.id).toBeLessThanOrEqual(RULES.triCap);
      expect(worst.calls).toBe(s.calls + 2);
      expect(s.zoneH, def.id).toBeGreaterThanOrEqual(RULES.zoneH[0]);
      expect(s.zoneH, def.id).toBeLessThanOrEqual(RULES.zoneH[1]);
      expect(s.zoneW, def.id).toBeGreaterThanOrEqual(RULES.zoneW[0]);
      expect(s.zoneW, def.id).toBeLessThanOrEqual(RULES.zoneW[1]);
      expect(rig.lights.length, def.id).toBeGreaterThan(0);
      expect(rig.anchors.weapon.position.x).toBe(RULES.muzzle.x);
      expect(rig.anchors.weapon.position.y).toBe(RULES.muzzle.y);
      rig.dispose();
      expect(geometryRefs(def)).toBe(0);
    }
  });

  it("puts every face light within 0.15 u of the shared muzzle height, and def.face inside the built lights", () => {
    for (const def of CREATURES) {
      expect(Math.abs(def.face[1] - RULES.faceY), def.id).toBeLessThanOrEqual(RULES.faceTol);
      // the face point (x, y) lies inside the box of the built face lights, in body space (before the yaw)
      const rig = buildLantern(def);
      rig.root.updateMatrixWorld(true);
      const toBody = new THREE.Matrix4().copy(rig.nodes.squash.matrixWorld).invert();
      const box = new THREE.Box3();
      const p = new THREE.Vector3();
      for (const m of rig.lights) {
        const local = new THREE.Matrix4().multiplyMatrices(toBody, m.matrixWorld);
        const pos = m.geometry.attributes.position;
        for (let i = 0; i < pos.count; i += 1) box.expandByPoint(p.fromBufferAttribute(pos, i).applyMatrix4(local));
      }
      expect(def.face[0], def.id).toBeGreaterThanOrEqual(box.min.x);
      expect(def.face[0], def.id).toBeLessThanOrEqual(box.max.x);
      expect(def.face[1], def.id).toBeGreaterThanOrEqual(box.min.y);
      expect(def.face[1], def.id).toBeLessThanOrEqual(box.max.y);
      rig.dispose();
    }
  });

  // DDC 2.1, 6.3, C5: the kin tint shows from the camera in both teams; the team band never hides it all.
  it("shows every creature's kin tint from the camera in both teams", () => {
    const ray = new THREE.Raycaster();
    const dir = new THREE.Vector3(0, 0, -1);
    const c = new THREE.Color();
    const p = new THREE.Vector3();
    const m4 = new THREE.Matrix4();
    const near = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < 1e-3;
    for (const def of CREATURES) {
      const tint = new THREE.Color(def.colors.tint);
      const isTintAt = (mesh, index, instanceId) => {
        if (mesh.isInstancedMesh) return near(mesh.getColorAt(instanceId, c), tint);
        const col = mesh.geometry.attributes.color;
        return !!col && near(c.fromBufferAttribute(col, index), tint);
      };
      for (const team of [0, 1]) {
        const rig = buildLantern(def);
        rig.setTeam(team);
        rig.root.updateMatrixWorld(true);
        const drawn = rig.meshes.filter((m) => m.visible && m.userData.role !== "rim");
        // tint points: tint vertices of the parts and tint beads of the chains, in root space
        const points = [];
        for (const m of drawn) {
          if (m.isInstancedMesh) {
            for (let k = 0; k < m.count; k += 1) {
              if (!isTintAt(m, 0, k)) continue;
              m.getMatrixAt(k, m4).premultiply(m.matrixWorld);
              points.push(new THREE.Vector3().setFromMatrixPosition(m4));
            }
          } else {
            const pos = m.geometry.attributes.position;
            for (let i = 0; i < pos.count; i += 3) {
              if (isTintAt(m, i)) points.push(p.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).clone());
            }
          }
        }
        let seen = 0;
        for (const pt of points) {
          ray.set(new THREE.Vector3(pt.x, pt.y, 50), dir);
          const hit = ray.intersectObjects(drawn, false)[0];
          if (hit && isTintAt(hit.object, hit.face?.a, hit.instanceId)) seen += 1;
        }
        expect(seen, `${def.id} P${team + 1}`).toBeGreaterThan(0);
        rig.dispose();
      }
    }
  });

  it("keeps the team band off a tint accent bead when the bead count allows it", () => {
    // Bonkle: cord x3, tint plug. Both bands leave the plug.
    expect(teamBand(4, 0, [false, false, false, true])).toEqual([1, 2]);
    expect(teamBand(4, 1, [false, false, false, true])).toEqual([0, 2]);
    // Lug: link, link, tint ring. P1 moves off the ring; P2 (two separate beads of 3) has no other choice.
    expect(teamBand(3, 0, [false, false, true])).toEqual([0, 1]);
    expect(teamBand(3, 1, [false, false, true])).toEqual([0, 2]);
    // an all-tint trail keeps the default band
    expect(teamBand(3, 0, [true, true, true])).toEqual([1, 2]);
    expect(teamBand(4, 1, [true, true, true, true])).toEqual([1, 3]);
  });

  it("follows the template: enums, roles, unique part ids, kin tint from the tokens", () => {
    for (const def of CREATURES) {
      expect(def.rig).toBe("lantern");
      expect(def.name.length).toBeGreaterThanOrEqual(3);
      expect(def.name.length).toBeLessThanOrEqual(8);
      expect(TEMPLATE.kin).toContain(def.kin);
      expect(TEMPLATE.bodyClass).toContain(def.bodyClass);
      expect(TEMPLATE.signatureSide).toContain(def.signatureSide);
      expect(TEMPLATE.pers).toContain(def.pers);
      expect(TEMPLATE.trait).toContain(def.trait);
      expect(TEMPLATE.tellMark).toContain(def.tellMark);
      expect(TEMPLATE.earn).toContain(def.earn.kind);
      for (const preset of Object.values(def.sounds)) expect(TEMPLATE.sounds).toContain(preset);
      expect(def.colors.tint).toBe(KIN[def.kin]);
      expect(def.bio).toHaveLength(3);
      expect(def.originality).toHaveLength(3);
      const ids = def.parts.map((p) => p.id);
      expect(new Set(ids).size, def.id).toBe(ids.length);
      for (const part of def.parts) {
        expect(ROLES, `${def.id}.${part.id}`).toContain(part.role);
        expect(TEMPLATE.prim).toContain(part.prim);
        expect(def.colors[part.c], `${def.id}.${part.id}`).toMatch(/^#[0-9a-f]{6}$/i);
        // a colour per cut face needs cut faces: facets are found by their normals (buildLantern.js)
        if (part.cs) expect(part.flat, `${def.id}.${part.id} cs needs flat`).toBe(true);
        for (const c of part.cs ?? []) expect(def.colors[c], `${def.id}.${part.id} cs ${c}`).toMatch(/^#[0-9a-f]{6}$/i);
      }
      for (const cd of def.chains) {
        expect(["bead", "ring", "cut"], `${def.id} chain shape`).toContain(cd.shape ?? "bead");
        for (const c of [cd.c, ...(cd.cs ?? [])].filter(Boolean)) expect(def.colors[c], `${def.id} chain ${c}`).toMatch(/^#[0-9a-f]{6}$/i);
      }
      for (const roleNeeded of ["body", "signature", "face"]) {
        expect(def.parts.some((p) => p.role === roleNeeded), `${def.id} ${roleNeeded}`).toBe(true);
      }
      for (const id of def.glowUp.extra) expect(ids).toContain(id);
      expect(relLumHex(def.glowUp.tint), `${def.id} glow-up tint`).toBeGreaterThanOrEqual(RULES.faceCoreLum);
      const groupNames = new Set(["body", ...Object.keys(def.groups)]);
      for (const part of def.parts) expect(groupNames.has(part.g ?? "body"), `${def.id}.${part.id} group`).toBe(true);
      for (const cd of def.chains) expect(groupNames.has(cd.group ?? "body"), `${def.id} chain group`).toBe(true);
      for (const gd of Object.values(def.groups)) if (gd.parent) expect(groupNames.has(gd.parent)).toBe(true);
      expect(def.chains).toHaveLength(1);
      expect(getCreature(def.id)).toBe(def);
    }
    expect(getCreature("bulb")).toBe(null);
  });

  it("keeps the uniqueness key (body class, signature side, personality) and 6 per class at most", () => {
    const keys = CREATURES.map(uniquenessKey);
    expect(new Set(keys).size).toBe(keys.length);
    const perClass = {};
    for (const def of CREATURES) perClass[def.bodyClass] = (perClass[def.bodyClass] ?? 0) + 1;
    for (const n of Object.values(perClass)) expect(n).toBeLessThanOrEqual(RULES.perClassMax);
  });

  it("keeps each body apart from every paint and team colour, pale, and 7 : 1 in its own glow (DDC 2.1, A-5)", () => {
    for (const def of CREATURES) {
      for (const [id, hex] of Object.entries(PAINTS)) {
        if (hex) expect(deltaE2000(def.colors.body, hex), `${def.id} body and ${id}`).toBeGreaterThanOrEqual(RULES.paintDeltaE);
      }
      for (const [id, hex] of Object.entries(UI_COLORS)) expect(deltaE2000(def.colors.body, hex), `${def.id} body and ${id}`).toBeGreaterThanOrEqual(RULES.uiDeltaE);
      expect(chroma(def.colors.body), `${def.id} body`).toBeLessThanOrEqual(RULES.chromaMax);
      const keys = def.parts.filter((p) => ["body", "signature"].includes(p.role)).flatMap((p) => [p.c, ...(p.cs ?? [])]);
      const own = new Set(keys.filter((c) => c !== "tint").map((c) => def.colors[c]));
      expect([...own].filter((hex) => chroma(hex) > RULES.chromaMax).length, `${def.id} strong colours`).toBeLessThanOrEqual(1);
    }
    for (const id of ["body", "frame", "trim"]) {
      expect(contrastOnBg(relLumHex(getCreature("lug").colors[id]) * RULES.bodyLift), `lug ${id}`).toBeGreaterThanOrEqual(RULES.contrastMin);
    }
  });

  it("draws the team rim round the outline only: no hull on the door of Lug or the shine of Bonkle", () => {
    for (const [id, inner] of [["lug", ["inlay", "door"]], ["bonkle", ["gloss"]]]) {
      const rig = buildLantern(getCreature(id));
      const hulls = rig.meshes.filter((m) => m.userData.role === "rim").map((m) => m.parent);
      expect(hulls, id).toContain(rig.groups.body);
      for (const name of inner) expect(hulls, `${id} ${name}`).not.toContain(rig.groups[name]);
      rig.dispose();
    }
  });

  it("tell marks differ in shape only: the same length of line inside the same ripple", () => {
    const measure = (mark, r) => {
      let length = 0, at = [0, 0], far = [0, 0];
      const reach = (x, y) => { far = [Math.max(far[0], Math.abs(x - 50)), Math.max(far[1], Math.abs(y - 20))]; };
      mark({
        moveTo: (x, y) => { at = [x, y]; },
        lineTo: (x, y) => { length += Math.hypot(x - at[0], y - at[1]); reach(x, y); at = [x, y]; },
        rect: (x, y, w, h) => { length += 2 * (w + h); reach(x, y); reach(x + w, y + h); },
        ellipse: (x, y, a, b) => {
          for (let i = 0; i < 360; i += 1) length += Math.hypot(a * Math.sin((i * Math.PI) / 180), b * Math.cos((i * Math.PI) / 180)) * (Math.PI / 180);
          reach(x + a, y + b);
          reach(x - a, y - b);
        },
      }, 50, 20, r);
      return { length, far };
    };
    const plain = (r) => measure((ctx, x, y) => ctx.ellipse(x, y, r, r * 0.35), r);
    const shapes = new Set();
    for (const def of CREATURES) {
      shapes.add(TELL_MARKS[def.tellMark]);
      for (const r of [4, 10, 47]) {
        const { length, far } = measure(TELL_MARKS[def.tellMark], r);
        expect(length / plain(r).length, `${def.id} at ${r}`).toBeGreaterThan(0.98);
        expect(length / plain(r).length, `${def.id} at ${r}`).toBeLessThan(1.02);
        expect(far[0]).toBeLessThanOrEqual(r * 1.001);
        expect(far[1]).toBeLessThanOrEqual(r * 0.35 * 1.001);
      }
    }
    expect(shapes.size).toBe(CREATURES.length);
  });

  it("tell marks keep their ink when small: lines that cross would leave less than the plain ripple", () => {
    // The drawn area of each mark at the two sizes TowerScene uses (quiet r 4 with a 1.2 px line, loud r 10 with 2 px),
    // counted on a grid of 1/8 of the line width, against the plain ripple.
    const ink = (mark, r, width) => {
      const lines = [];
      let at = [0, 0];
      const to = (x, y) => { lines.push([at[0], at[1], x, y]); at = [x, y]; };
      mark({
        moveTo: (x, y) => { at = [x, y]; },
        lineTo: to,
        rect: (x, y, w, h) => { at = [x, y]; to(x + w, y); to(x + w, y + h); to(x, y + h); to(x, y); },
        ellipse: (x, y, a, b) => { at = [x + a, y]; for (let i = 1; i <= 48; i += 1) to(x + a * Math.cos((i * Math.PI) / 24), y + b * Math.sin((i * Math.PI) / 24)); },
      }, 0, 0, r);
      const half = width / 2;
      const near = (x, y) => lines.some(([x0, y0, x1, y1]) => {
        if (x < Math.min(x0, x1) - half || x > Math.max(x0, x1) + half || y < Math.min(y0, y1) - half || y > Math.max(y0, y1) + half) return false;
        const len = Math.hypot(x1 - x0, y1 - y0) || 1e-9;
        const u = Math.min(len, Math.max(0, ((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / len));
        return Math.hypot(x - x0 - ((x1 - x0) * u) / len, y - y0 - ((y1 - y0) * u) / len) <= half;
      });
      const step = width / 8;
      let n = 0;
      for (let x = -r - width; x <= r + width; x += step) for (let y = -r * 0.35 - width; y <= r * 0.35 + width; y += step) if (near(x, y)) n += 1;
      return n;
    };
    for (const [r, width] of [[4, 1.2], [10, 2]]) {
      const plain = ink((ctx, x, y) => ctx.ellipse(x, y, r, r * 0.35), r, width);
      for (const def of CREATURES) expect(ink(TELL_MARKS[def.tellMark], r, width) / plain, `${def.id} at ${r}`).toBeGreaterThan(0.85);
    }
  });

  it("grows the team rim of every hull to the side: a flat box gets as much rim at its sides as on top", () => {
    for (const def of CREATURES) {
      const rig = buildLantern(def);
      for (const hull of rig.meshes.filter((m) => m.userData.role === "rim")) {
        const { position, normal } = hull.geometry.attributes;
        const xs = Array.from({ length: position.count }, (_, i) => position.getX(i));
        const [lo, hi] = [Math.min(...xs), Math.max(...xs)];
        for (let i = 0; i < position.count; i += 1) {
          if (xs[i] > lo + 0.01 && xs[i] < hi - 0.01) continue;
          expect(Math.abs(normal.getX(i)), `${def.id} ${hull.parent.name}`).toBeGreaterThan(0.5);
        }
      }
      rig.dispose();
    }
  });

  it("dispose fires for every resource the rig owns and never for a shared one", () => {
    const def = getCreature("taper");
    expect(geometryRefs(def)).toBe(0);
    const rig = buildLantern(def);
    rig.setCap("beanie");
    const sharedLog = [];
    for (const r of [shared.gradient, shared.bead, shared.ring]) listen(r, sharedLog);
    const owned = new Set([...rig.materials.owned]);
    for (const m of rig.meshes) {
      if (m.isInstancedMesh) owned.add(m);
      if (!m.geometry.userData.shared) owned.add(m.geometry);
    }
    const capMesh = rig.anchors.cap.children[0];
    owned.add(capMesh.geometry);
    const log = [];
    for (const r of owned) listen(r, log);
    rig.dispose();
    expect(new Set(log)).toEqual(owned);
    expect(log.length).toBe(owned.size);
    expect(sharedLog).toEqual([]);
    expect(geometryRefs(def)).toBe(0);
    rig.dispose(); // twice is a no-op
    expect(log.length).toBe(owned.size);
  });

  it("frees cached geometry only when the last rig of a creature goes", () => {
    const def = getCreature("lug");
    const a = buildLantern(def);
    const b = buildLantern(def);
    expect(geometryRefs(def)).toBe(2);
    const geos = new Set(a.meshes.filter((m) => !m.geometry.userData.shared).map((m) => m.geometry));
    for (const m of b.meshes) if (!m.geometry.userData.shared) expect(geos.has(m.geometry)).toBe(true);
    const geoLog = [];
    const bLog = [];
    for (const g of geos) listen(g, geoLog);
    for (const m of b.materials.owned) listen(m, bLog);
    a.dispose();
    expect(geoLog).toEqual([]);
    expect(bLog).toEqual([]);
    expect(geometryRefs(def)).toBe(1);
    b.dispose();
    expect(new Set(geoLog)).toEqual(geos);
    expect(geometryRefs(def)).toBe(0);
  });

  it("frees a shared resource when the last rig that uses it goes; with no rig left, at the next build", () => {
    const count = { gradient: 0, bead: 0, ring: 0, cut: 0 };
    const listeners = Object.entries(shared).map(([name, r]) => [r, () => { count[name] += 1; }]);
    const taper = buildLantern(getCreature("taper")); // bead trail
    const lug = buildLantern(getCreature("lug")); // ring trail
    const lug2 = buildLantern(getCreature("lug"));
    const glint = buildLantern(getCreature("glint")); // cut beads
    for (const [r, fn] of listeners) r.addEventListener("dispose", fn);
    lug.dispose();
    lug.dispose();
    expect(count).toEqual({ gradient: 0, bead: 0, ring: 0, cut: 0 });
    lug2.dispose();
    expect(count).toEqual({ gradient: 0, bead: 0, ring: 1, cut: 0 });
    glint.dispose();
    expect(count).toEqual({ gradient: 0, bead: 0, ring: 1, cut: 1 });
    taper.dispose(); // the end of a match: nothing shared is freed here (DDC 3.1)
    expect(count).toEqual({ gradient: 0, bead: 0, ring: 1, cut: 1 });
    const next = buildLantern(getCreature("bonkle")); // ... the next screen frees what the old renderer held
    expect(count).toEqual({ gradient: 1, bead: 1, ring: 2, cut: 2 });
    for (const [r, fn] of listeners) r.removeEventListener("dispose", fn);
    next.dispose();
  });

  it("two Bonkles: a reveal on one leaves the other's emissive at 0", () => {
    const def = getCreature("bonkle");
    const a = buildLantern(def);
    const b = buildLantern(def);
    expect(a.materials.body).not.toBe(b.materials.body);
    expect(a.materials.face).not.toBe(b.materials.face);
    expect(a.materials.hull).not.toBe(b.materials.hull);
    a.setReveal(1);
    expect(a.materials.body.emissiveIntensity).toBeCloseTo(RULES.bodyLift);
    expect(a.materials.face.color.r).toBeCloseTo(RULES.faceFlare);
    for (const m of b.materials.owned) if (m.isMeshToonMaterial) expect(m.emissiveIntensity).toBe(0);
    expect(b.materials.face.color.r).toBe(1);
    b.setTeam(1);
    expect(a.materials.hull.color.getHex()).not.toBe(b.materials.hull.color.getHex());
    b.setRimPx(2, 84);
    a.setRimPx(2, 21);
    expect(a.materials.hullWidth.value).toBeCloseTo(2 / 21);
    expect(b.materials.hullWidth.value).toBeCloseTo(2 / 84);
    a.setRimPx(NaN, 21);
    expect(a.materials.hullWidth.value).toBeCloseTo(2 / 21);
    a.dispose();
    b.dispose();
  });

  it("measureRig leaves the rig and the renderer as it found them (stub renderer)", () => {
    let target = null;
    const renderer = {
      info: { autoReset: true, reset() {}, render: { calls: 0, triangles: 0 } },
      getRenderTarget: () => target,
      setRenderTarget(t) {
        target = t;
      },
      clear() {},
      render() {},
      readRenderTargetPixels() {},
    };
    const callerTarget = { caller: true };
    for (const def of CREATURES) {
      const rig = buildLantern(def);
      rig.setTeam(1);
      rig.setReveal(0.3);
      const parent = new THREE.Group();
      parent.add(rig.root);
      rig.root.position.set(3, 2, 0);
      const before = rig.meshes.map((m) => [m.material, m.instanceColor, m.visible]);
      const hullHex = rig.materials.hull.color.getHex();
      renderer.setRenderTarget(callerTarget);
      measureRig(renderer, rig);
      expect(target).toBe(callerTarget);
      expect(rig.meshes.map((m) => [m.material, m.instanceColor, m.visible]), def.id).toEqual(before);
      expect(rig.materials.hull.color.getHex(), def.id).toBe(hullHex);
      expect(rig.state.reveal).toBe(0.3);
      expect(rig.root.parent).toBe(parent);
      expect(rig.root.position.toArray()).toEqual([3, 2, 0]);
      rig.dispose();
    }
  });

  it("keeps hidden parts hidden after setCap and setGlowUp, and ignores setters after dispose", () => {
    const rig = buildLantern(getCreature("taper"));
    rig.setVisible(false, false);
    rig.setCap("tophat");
    rig.setGlowUp(true);
    expect(rig.meshes.some((m) => m.visible)).toBe(false);
    expect(rig.anchors.cap.children[0].visible).toBe(false);
    rig.setVisible(true, true);
    expect(rig.meshes.every((m) => m.visible)).toBe(true);
    rig.dispose();
    rig.setCap("beanie");
    expect(rig.state.cap).toBe("tophat");
    rig.setReveal(1);
    expect(rig.state.reveal).toBe(0);
  });

  it("mirrors the chain rest pose with setFacing", () => {
    const rig = buildLantern(getCreature("bonkle"));
    const mesh = rig.chains[0].mesh;
    const at = (k) => new THREE.Vector3().setFromMatrixPosition(mesh.getMatrixAt(k, new THREE.Matrix4()));
    const before = Array.from({ length: mesh.count }, (_, k) => at(k));
    rig.setFacing(-1);
    expect(rig.nodes.mirror.scale.x).toBe(-1);
    for (let k = 0; k < mesh.count; k += 1) {
      const p = at(k);
      expect(p.x).toBeCloseTo(-before[k].x);
      expect(p.y).toBeCloseTo(before[k].y);
      expect(p.z).toBeCloseTo(before[k].z);
    }
    rig.setFacing(1);
    expect(at(0).x).toBeCloseTo(before[0].x);
    rig.dispose();
  });

  it("names the problem for a missing def or an unknown group", () => {
    expect(() => buildLantern(getCreature("nope"))).toThrow(/creature def/);
    const lug = getCreature("lug");
    const bad = { ...lug, id: "badgroup", parts: [...lug.parts, { id: "x", g: "lid", role: "body", prim: "sphere", d: [0.1], c: "body" }] };
    expect(() => buildLantern(bad)).toThrow(/badgroup: part "x" uses unknown group "lid"/);
    const orphan = { ...lug, id: "orphan", groups: { ...lug.groups, door: { ...lug.groups.door, parent: "nope" } } };
    expect(() => buildLantern(orphan)).toThrow(/orphan: group "door" has unknown parent "nope"/);
  });

  it("dims the own face in the dark, paints only the shell, and hides glow-up parts until on", () => {
    const rig = buildLantern(getCreature("fizz"));
    rig.setDark(true);
    expect(rig.materials.face.color.r).toBeCloseTo(RULES.faceDark);
    rig.setReveal(1);
    expect(rig.materials.face.color.r).toBeCloseTo(RULES.faceFlare);
    rig.setReveal(0);
    rig.setPaint("mint");
    expect(rig.materials.body.userData.paint.uPaintOn.value).toBe(1);
    rig.setPaint("default");
    expect(rig.materials.body.userData.paint.uPaintOn.value).toBe(0);
    const extra = rig.meshes.filter((m) => m.name.endsWith("-extra"));
    expect(extra).toHaveLength(1);
    expect(extra[0].visible).toBe(false);
    rig.setGlowUp(true);
    expect(extra[0].visible).toBe(true);
    rig.setVisible(false, true);
    expect(rig.meshes.filter((m) => m.visible).every((m) => m.userData.role === "face")).toBe(true);
    rig.dispose();
  });

  // the paint flag is 1 on body-colour vertices only, on every creature; chain toons never take paint
  it.each(CREATURES)("paints only the body colour of $id, never its chains", (def) => {
    const c = new THREE.Color();
    const r = buildLantern(def);
    const bodyColor = new THREE.Color(def.colors.body);
    let painted = 0;
    for (const m of r.meshes) {
      const paint = m.geometry.attributes.paint;
      if (!paint) continue;
      const col = m.geometry.attributes.color;
      for (let i = 0; i < paint.count; i += 1) {
        c.fromBufferAttribute(col, i);
        const isBody = Math.abs(c.r - bodyColor.r) + Math.abs(c.g - bodyColor.g) + Math.abs(c.b - bodyColor.b) < 1e-4;
        expect(paint.getX(i), `${def.id} ${m.name}`).toBe(isBody ? 1 : 0);
        painted += paint.getX(i);
      }
    }
    expect(painted, def.id).toBeGreaterThan(0);
    r.setPaint("mint");
    for (const ch of r.chains) {
      if (ch.mesh.material.userData.paint) expect(ch.mesh.material.userData.paint.uPaintOn.value).toBe(0);
    }
    r.dispose();
  });
});

describe("lantern measure helpers (DDC 2.2)", () => {
  it("computes contrast, median, mask boxes and IoU", () => {
    expect(contrastOnBg(BG_LUM)).toBeCloseTo(1);
    expect(contrastOnBg(1)).toBeGreaterThan(19);
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    const mask = new Uint8Array(16);
    mask[5] = 1;
    mask[10] = 1;
    expect(maskBox(mask, 4, 4)).toEqual({ x0: 1, y0: 1, w: 2, h: 2 });
    expect(iou(mask, mask)).toBe(1);
    expect(iou(mask, new Uint8Array(16))).toBe(0);
  });
});

// Lantern motion (T-202, DDC 4.1 to 4.4). Every check runs the real rig, so it also proves that the motion's own
// skeleton and the rig agree.
describe("lantern motion", () => {
  const DT = 1 / 60;
  const PX = 1 / RULES.unitPx;
  const SOLID = ["body", "signature", "face", "soft"];

  // Scripted fighters: each writes the state of tick t (event bits are cleared before the call).
  const idle = () => {};
  const run = (s, t) => {
    s.vx = Math.min(7, t * 1.17);
    s.x += s.vx * DT;
  };
  const jump = (s, t) => {
    if (t === 5) {
      s.vy = 12.5;
      s.onGround = false;
      s.ev = EV.jump;
    }
    if (s.onGround) return;
    s.vy -= (s.vy > 0 ? 30 : 42) * DT;
    s.y += s.vy * DT;
    if (s.y > 0) return;
    s.y = 0;
    s.vy = 0;
    s.onGround = true;
    s.ev = EV.land;
  };
  const shoot = (every, reveal) => (s, t) => {
    s.reveal = Math.max(0, s.reveal - DT);
    if (t % every !== 5) return;
    s.ev |= EV.shot;
    s.reveal = reveal;
  };
  const hit = (dir) => (s, t) => {
    s.reveal = Math.max(0, s.reveal - DT);
    s.vx = t === 5 ? 3 * dir : 0;
    if (t !== 5) return;
    s.ev = EV.hit;
    s.reveal = 0.5;
  };
  const ko = (s, t) => {
    s.reveal = Math.max(0, s.reveal - DT);
    if (t !== 5) return;
    s.ev = EV.hit | EV.ko;
    s.ko = true;
    s.reveal = 0.5;
  };
  const win = (s, t) => {
    if (t === 5) s.ev = EV.win;
  };

  // Runs a script for `ticks` and calls read(rig, motion, t, state) after each drawn tick.
  function play(def, ticks, drive, read, options) {
    const rig = buildLantern(def);
    rig.setTeam(options?.team ?? 0);
    const motion = createMotion(def, options);
    const state = createRigState();
    for (let t = 0; t < ticks; t += 1) {
      state.ev = 0;
      drive(state, t);
      motion.step(state, DT);
      motion.apply(rig, 1);
      read(rig, motion, t, state);
    }
    rig.dispose();
  }

  // Box of the drawn vertices of some roles, around the fighter position.
  const vert = new THREE.Vector3();
  const inst = new THREE.Matrix4();
  function drawnBox(rig, roles) {
    rig.root.updateMatrixWorld(true);
    const box = new THREE.Box3();
    for (const m of rig.meshes) {
      if (!m.visible || !roles.includes(m.userData.role)) continue;
      const pos = m.geometry.attributes.position;
      for (let k = 0; k < (m.isInstancedMesh ? m.count : 1); k += 1) {
        if (m.isInstancedMesh) m.getMatrixAt(k, inst);
        else inst.identity();
        inst.premultiply(m.matrixWorld);
        for (let i = 0; i < pos.count; i += 1) box.expandByPoint(vert.fromBufferAttribute(pos, i).applyMatrix4(inst));
      }
    }
    return box.translate(vert.set(-rig.root.position.x, -rig.root.position.y, 0));
  }

  // Ticks where a light has risen by more than half of its range since its last low point.
  function rises(values) {
    const range = Math.max(...values) - Math.min(...values);
    const found = [];
    if (range < 0.1) return found;
    let up = true;
    let mark = values[0];
    values.forEach((v, t) => {
      if (up ? v < mark : v > mark) mark = v;
      if (Math.abs(v - mark) <= range / 2) return;
      if (up) found.push(t);
      up = !up;
      mark = v;
    });
    return found;
  }

  it("rigStateOf fills and returns the given object and never writes to the fighter", () => {
    const f = Object.freeze({
      x: 3, y: 4.5, vx: -7, vy: 2, onGround: false, climbing: { x: 3 }, facing: -1, ko: 1.7, locker: null, reveal: -0.4,
      team: 1, hitDir: -1, ev: EV.shot | EV.hit,
    });
    const out = createRigState();
    expect(rigStateOf(f, out)).toBe(out);
    expect(out).toEqual({
      x: 3, y: 4.5, vx: -7, vy: 2, onGround: false, climbing: true, facing: -1, ko: true, locker: false, reveal: 0, team: 1, hitDir: -1,
      ev: 3,
    });
    // a world that does not set `ev` and `hitDir` yet
    expect(rigStateOf({ ...f, ev: undefined, hitDir: undefined, reveal: 0.3 }, out)).toBe(out);
    expect(out.ev).toBe(0);
    expect(out.hitDir).toBe(0);
    expect(out.reveal).toBe(0.3);
  });

  it("only reads the state and returns one readout object", () => {
    for (const def of CREATURES) {
      const motion = createMotion(def, { menu: true });
      for (const bit of [0, ...Object.values(EV)]) {
        const state = Object.freeze({ ...createRigState(), x: 1, vx: 3, ev: bit, ko: bit === EV.ko, reveal: 0.2 });
        for (let i = 0; i < 5; i += 1) expect(motion.step(state, DT)).toBe(motion.out);
      }
    }
  });

  it.each(CREATURES)("$id shows the eight moments, and a respawn puts the rig back at rest", (def) => {
    const seen = new Set();
    for (const script of [idle, run, jump, shoot(30, 0.3), hit(1), ko, win]) play(def, 60, script, (rig, m) => seen.add(m.out.moment));
    expect([...seen].sort(), def.id).toEqual(["hit", "idle", "jump", "knockout", "land", "run", "shoot", "win"]);
    const rig = buildLantern(def);
    const motion = createMotion(def);
    const state = createRigState();
    motion.step(state, DT);
    motion.apply(rig, 1);
    const rest = drawnBox(rig, SOLID);
    Object.assign(state, { ev: EV.ko, ko: true });
    for (let t = 0; t < 60; t += 1) motion.step(state, DT);
    Object.assign(state, { ev: EV.respawn, ko: false, x: 20, y: 9 });
    expect(motion.step(state, DT).moment).toBe("idle");
    for (const alpha of [0, 1]) {
      motion.apply(rig, alpha); // no slide from the old place, also between two ticks
      expect(rig.root.position.toArray()).toEqual([20, 9, 0]);
      const now = drawnBox(rig, SOLID);
      for (const k of ["min", "max"]) for (const a of ["x", "y"]) expect(now[k][a], def.id).toBeCloseTo(rest[k][a], 2);
    }
    rig.dispose();
  });

  it("a respawn ends a win too: the winner of a round starts the next one at rest", () => {
    for (const def of CREATURES) {
      const motion = createMotion(def);
      const state = { ...createRigState(), ev: EV.win };
      motion.step(state, DT);
      state.ev = 0;
      for (let t = 0; t < 20; t += 1) expect(motion.step(state, DT).moment).toBe("win");
      state.ev = EV.respawn;
      const out = motion.step(state, DT);
      expect([out.moment, out.marks, out.light], def.id).toEqual(["idle", "idle", 0]);
    }
  });

  it("asks for dust in the tick of a shot and of a loud landing, and in no other tick", () => {
    for (const def of CREATURES) {
      const pers = PERSONALITIES[def.pers];
      const puffs = (script) => {
        const dust = [];
        let landed = -1;
        play(def, 60, script, (rig, m, t, s) => {
          dust.push(m.out.dust);
          if (s.ev & EV.land) landed = t;
        });
        return { found: dust.flatMap((n, t) => (n ? [[t, n]] : [])), landed };
      };
      expect(puffs(shoot(60, 0.3)).found, def.id).toEqual(pers.recoilDust ? [[5, pers.recoilDust]] : []);
      const { found, landed } = puffs(jump);
      expect(landed).toBeGreaterThan(5);
      expect(found, def.id).toEqual([[landed, pers.dust]]);
    }
  });

  it("blends between two ticks with alpha", () => {
    const def = getCreature("fizz");
    const rig = buildLantern(def);
    const motion = createMotion(def);
    const state = createRigState();
    motion.step(state, DT);
    state.x = 1;
    state.vx = 7;
    motion.step(state, DT);
    const lean = [0, 0.5, 1].map((alpha) => {
      motion.apply(rig, alpha);
      expect(rig.root.position.x).toBeCloseTo(alpha);
      return rig.nodes.tilt.rotation.z;
    });
    expect(lean[0]).toBeCloseTo(0);
    expect(lean[2]).toBeLessThan(-0.01);
    expect(lean[1]).toBeCloseTo(lean[2] / 2);
    rig.dispose();
  });

  it("keeps the jump, landing and recoil numbers of each personality", () => {
    const table = { snap: [1.1, 0.9, 0.88], drift: [1.2, 0.92, 0.92], slab: [1.04, 0.78, 0.97], boing: [1.2, 0.8, 0.85] };
    for (const [pers, [stretch, land, recoil]] of Object.entries(table)) {
      const def = { ...getCreature("lug"), pers }; // the shortest body: no number is cut by the hit box limit
      const jumped = [];
      play(def, 90, jump, (rig, m) => jumped.push(rig.nodes.squash.scale.y));
      expect(jumped[5], `${pers} jump`).toBeCloseTo(stretch, 2);
      const landed = jumped.indexOf(Math.min(...jumped));
      expect(jumped[landed], `${pers} land`).toBeCloseTo(land, 2);
      const shot = [];
      play(def, 30, shoot(60, 0.3), (rig) => shot.push(rig.nodes.squash.scale.y));
      expect(shot[5], `${pers} recoil`).toBeCloseTo(recoil, 2);
    }
  });

  it("keeps squash 0.75 to 1.25 and back inside 0.9 to 1.1 in 12 ticks", () => {
    for (const def of CREATURES) {
      const apex = PERSONALITIES[def.pers].apex; // Drift holds 1.12 in the air (DDC 4.1)
      for (const script of [jump, shoot(200, 0.3), hit(1)]) {
        const sy = [];
        const air = [];
        play(def, 100, script, (rig, m, t, s) => {
          sy.push(rig.nodes.squash.scale.y);
          air.push(!s.onGround);
        });
        expect(Math.min(...sy), def.id).toBeGreaterThanOrEqual(0.75);
        expect(Math.max(...sy), def.id).toBeLessThanOrEqual(1.25);
        const landed = air.lastIndexOf(true) + 1;
        for (const from of [5, landed]) {
          for (let t = from + 12; t < (from < landed ? landed : 100); t += 1) {
            expect(sy[t], `${def.id} tick ${t}`).toBeGreaterThanOrEqual(0.9);
            expect(sy[t], `${def.id} tick ${t}`).toBeLessThanOrEqual(Math.max(1.1, air[t] ? apex + 0.02 : 0));
          }
        }
      }
    }
  });

  it("stops the squash at 0.75 and 1.25 when a shot meets a landing or a jump", () => {
    const def = { ...getCreature("lug"), pers: "boing" }; // 0.8 x 0.85 and 1.2 x 1.08 are both past a limit
    const seen = (events) => {
      const motion = createMotion(def);
      const state = createRigState();
      return events.map((ev) => {
        Object.assign(state, { ev, onGround: !(ev & EV.jump), vy: ev & EV.jump ? 12.5 : 0 });
        return motion.step(state, DT).squash;
      });
    };
    // a full speed landing with a shot in the same tick
    const motion = createMotion(def);
    motion.step({ ...createRigState(), y: 0.2, vy: -12.5, onGround: false }, DT);
    expect(motion.step({ ...createRigState(), ev: EV.land | EV.shot }, DT).squash).toBe(0.75);
    // a jump in the rebound of the recoil
    expect(Math.max(...seen([0, EV.shot, 0, 0, 0, EV.jump]))).toBe(1.25);
  });

  it("makes every pair of personalities differ by 3 px or more in two of lean, recoil, trail and hit", () => {
    const px = {};
    for (const pers of Object.keys(PERSONALITIES)) {
      const def = { ...getCreature("taper"), pers };
      const top = (rig) => Math.sin(-rig.nodes.tilt.rotation.z) * RULES.hitH * RULES.unitPx;
      const tip = new THREE.Matrix4();
      // the last bead against its rest place in the flame, in px
      const lag = (rig) => {
        const ch = rig.chains[0];
        rig.root.updateMatrixWorld(true);
        ch.mesh.getMatrixAt(ch.perStrand - 1, tip);
        const rest = ch.strands[0].markers[ch.perStrand - 1].getWorldPosition(vert).x - rig.root.position.x;
        return (rest - tip.elements[12]) * RULES.unitPx;
      };
      const m = { lean: 0, trail: 0, recoil: 0, hit: 0 };
      // the mean over the last second of a full run: Boing keeps swinging
      play(def, 180, run, (rig, motion, t) => {
        if (t < 120) return;
        m.lean += top(rig) / 60;
        m.trail += lag(rig) / 60;
      });
      play(def, 30, shoot(60, 0.3), (rig) => {
        m.recoil = Math.max(m.recoil, (1 - rig.nodes.squash.scale.y) * 40, Math.abs(rig.nodes.tilt.position.x) * RULES.unitPx);
      });
      play(def, 40, hit(1), (rig, motion) => {
        m.hit = Math.max(m.hit, top(rig));
        expect(Math.abs(rig.nodes.tilt.rotation.z)).toBeLessThanOrEqual((35 * Math.PI) / 180);
      });
      px[pers] = m;
    }
    expect(px.snap.trail).toBeCloseTo(3, 0);
    expect(px.drift.trail).toBeCloseTo(10, 0);
    const names = Object.keys(px);
    names.forEach((a, i) => names.slice(i + 1).forEach((b) => {
      const far = Object.keys(px[a]).filter((k) => Math.abs(px[a][k] - px[b][k]) >= 3);
      expect(far.length, `${a} ${b} ${JSON.stringify([px[a], px[b]])}`).toBeGreaterThanOrEqual(2);
    }));
  });

  it.each(CREATURES)("draws every fighting pose of $id inside the hit box + 4 px and never in the floor", (def) => {
    const limit = 4 * PX + 0.1 * PX; // 0.1 px for rounding
    const runShoot = (s, t) => {
      run(s, t);
      shoot(30, 0.3)(s, t);
    };
    // runs, turns, jumps and lands, with a shot and a hit at times that shift against the jump
    const mixed = (s, t) => {
      const facing = t % 110 < 55 ? 1 : -1;
      s.facing = facing;
      s.vx = 7 * facing + (t % 23 === 0 ? 3 * facing : 0);
      s.x += s.vx * DT;
      jump(s, t % 52);
      if (t % 17 === 9) s.ev |= EV.shot;
      if (t % 23 === 0) s.ev |= EV.hit;
    };
    // falls from a ledge at run speed and turns: the landing rebound meets the run lean
    const drops = (s, t) => {
      s.facing = t % 40 < 20 ? 1 : -1;
      s.vx = 7 * s.facing;
      s.x += s.vx * DT;
      if (t % 60 === 20) Object.assign(s, { onGround: false, y: 2.5, vy: 0 });
      if (s.onGround) return;
      s.vy -= 42 * DT;
      s.y += s.vy * DT;
      if (s.y <= 0) Object.assign(s, { onGround: true, y: 0, vy: 0, ev: EV.land });
    };
    for (const [name, script] of Object.entries({ idle, run, jump, runShoot, hitFront: hit(-1), hitBack: hit(1), mixed, drops })) {
      play(def, { mixed: 400, drops: 200 }[name] ?? 80, script, (rig, m, t, s) => {
        const zone = drawnBox(rig, RULES.zoneRoles);
        const at = `${def.id} ${name} tick ${t}`;
        expect(zone.max.x, at).toBeLessThanOrEqual(RULES.hitW / 2 + limit);
        expect(zone.min.x, at).toBeGreaterThanOrEqual(-RULES.hitW / 2 - limit);
        expect(zone.max.y, at).toBeLessThanOrEqual(RULES.hitH + limit);
        if (s.onGround) expect(drawnBox(rig, SOLID).min.y, at).toBeGreaterThanOrEqual(-0.01);
      });
    }
  });

  it("steps visibly on a run: 1.5 px or more of body bob or bare foot travel, and Lug keeps a lean of 0", () => {
    for (const def of CREATURES) {
      const bob = [];
      const foot = [];
      let lean = 0;
      play(def, 180, run, (rig, m, t) => {
        if (t < 120) return;
        rig.root.updateMatrixWorld(true);
        const body = new THREE.Box3();
        const feet = new THREE.Box3();
        for (const mesh of rig.meshes) {
          if (mesh.parent === rig.nodes.feet) {
            mesh.geometry.computeBoundingBox();
            for (let i = 0; i < 2; i += 1) {
              mesh.getMatrixAt(i, inst);
              feet.union(mesh.geometry.boundingBox.clone().applyMatrix4(inst.premultiply(mesh.matrixWorld)));
            }
          } else if (RULES.zoneRoles.includes(mesh.userData.role)) {
            mesh.geometry.computeBoundingBox();
            body.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
          }
        }
        bob.push(rig.nodes.squash.position.y * RULES.unitPx);
        foot.push(Math.max(feet.max.x - body.max.x, body.min.x - feet.min.x, body.min.y - feet.min.y) * RULES.unitPx);
        lean += rig.nodes.tilt.rotation.z / 60;
      });
      const moved = Math.max(Math.max(...bob) - Math.min(...bob), Math.max(...foot));
      expect(moved, `${def.id} bob ${Math.max(...bob)} foot ${Math.max(...foot)}`).toBeGreaterThanOrEqual(1.5);
      if (def.id === "lug") expect(Math.abs(lean)).toBeLessThan(0.01);
    }
  });

  it("leans away from a shot from behind, also while it brakes or turns hard", () => {
    for (const def of CREATURES) {
      for (const brake of [45, 90, 110]) {
        const motion = createMotion(def);
        const rig = buildLantern(def);
        const state = { ...createRigState(), vx: 7 };
        motion.step(state, DT);
        Object.assign(state, { ev: EV.hit, vx: 7 - brake * DT + 3 });
        motion.step(state, DT);
        Object.assign(state, { ev: 0, vx: 7 - 2 * brake * DT + 3 });
        motion.step(state, DT);
        motion.apply(rig, 1);
        expect(rig.nodes.tilt.rotation.z, `${def.id} ${brake}`).toBeLessThan(-0.05); // the way the shot flies
        rig.dispose();
      }
    }
  });

  it("leans the way the world says the shot flies, also when a wall stops the run in the same tick", () => {
    for (const def of CREATURES) {
      for (const hitDir of [1, -1]) {
        const motion = createMotion(def);
        const rig = buildLantern(def);
        const state = { ...createRigState(), vx: 7 * hitDir };
        motion.step(state, DT);
        Object.assign(state, { ev: EV.hit, vx: 3 * hitDir, hitDir }); // 7 to 0 at the wall, then the push
        motion.step(state, DT);
        motion.apply(rig, 1);
        expect(rig.nodes.tilt.rotation.z * hitDir, `${def.id} ${hitDir}`).toBeLessThan(-0.03);
        rig.dispose();
      }
    }
  });

  it("stands at rest before the first step, and a step of 0 seconds changes nothing", () => {
    for (const def of CREATURES) {
      const rig = buildLantern(def);
      const motion = createMotion(def);
      motion.apply(rig, 0.5);
      const before = drawnBox(rig, SOLID);
      expect(before.max.y - before.min.y, def.id).toBeGreaterThan(1.5);
      const state = { ...createRigState(), vx: 7, ev: EV.land };
      motion.step(state, DT);
      motion.apply(rig, 1);
      const trail = rig.chains[0].mesh.instanceMatrix.array.slice();
      for (const dt of [0, -1]) expect(motion.step(state, dt).dust).toBe(0);
      motion.apply(rig, 1);
      expect(rig.chains[0].mesh.instanceMatrix.array, def.id).toEqual(trail);
      state.ev = 0;
      motion.step(state, DT);
      motion.apply(rig, 1);
      expect(rig.chains[0].mesh.instanceMatrix.array.every(Number.isFinite), def.id).toBe(true);
      rig.dispose();
    }
  });

  it("reset puts the rest pose back at once, with the lights down", () => {
    const pose = (rig) => {
      rig.root.updateMatrixWorld(true);
      return rig.meshes.flatMap((m) => [...m.matrixWorld.elements, ...(m.isInstancedMesh ? m.instanceMatrix.array : [])]);
    };
    for (const def of CREATURES) {
      const rig = buildLantern(def);
      createMotion(def).apply(rig, 1);
      const fresh = pose(rig);
      const face = rig.materials.face.color.r;
      const motion = createMotion(def);
      const state = { ...createRigState(), x: 12, y: 3, facing: -1, reveal: 0.5, ko: true };
      for (let t = 0; t < 60; t += 1) motion.step(state, DT);
      motion.reset();
      for (const alpha of [0, 0.5, 1]) {
        motion.apply(rig, alpha);
        pose(rig).forEach((v, i) => expect(v, `${def.id} ${i}`).toBeCloseTo(fresh[i], 6));
        expect(rig.materials.face.color.r, def.id).toBe(face);
      }
      rig.dispose();
    }
  });

  it("takes the trail along when the fighter is put in a new place", () => {
    for (const def of CREATURES) {
      const tail = [];
      play(def, 60, (s, t) => {
        if (t === 30) s.x += 0.85;
      }, (rig) => {
        const ch = rig.chains[0];
        ch.mesh.getMatrixAt(ch.perStrand - 1, inst);
        tail.push(inst.elements[12] * RULES.unitPx); // the chain hangs under the root
      });
      for (let t = 30; t < 60; t += 1) expect(Math.abs(tail[t] - tail[29]), `${def.id} tick ${t}`).toBeLessThan(1);
    }
  });

  it("puts the front hand at the shared muzzle in the shot tick, also right after a turn or in a win", () => {
    for (const def of CREATURES) {
      const hand = def.parts.find((p) => p.id === "handF").p;
      const pivot = def.groups.hands.pivot;
      for (const facing of [1, -1]) {
        const turnAndShoot = (s, t) => {
          s.vx = 7 * facing;
          s.x += s.vx * DT;
          if (t === 5) Object.assign(s, { facing, ev: EV.shot, reveal: 0.3 });
        };
        const shootInWin = (s, t) => {
          s.facing = facing;
          if (t === 5) s.ev = EV.win;
          if (t > 5 && t % 10 === 5) s.ev = EV.shot;
        };
        for (const [ticks, script] of [[6, turnAndShoot], [90, shootInWin]]) {
          play(def, ticks, script, (rig, m, t, s) => {
            if (!(s.ev & EV.shot)) return;
            rig.root.updateMatrixWorld(true);
            vert.set(hand[0] - pivot[0], hand[1] - pivot[1], hand[2] - pivot[2]).applyMatrix4(rig.groups.hands.matrixWorld);
            expect(vert.x - rig.root.position.x, `${def.id} tick ${t}`).toBeCloseTo(facing * RULES.muzzle.x);
            expect(vert.y - rig.root.position.y, `${def.id} tick ${t}`).toBeCloseTo(RULES.muzzle.y);
          });
        }
      }
    }
  });

  it("squints for 8 ticks on a shot and opens wide on a win of 1.6 s or less", () => {
    for (const def of CREATURES) {
      const marks = [];
      play(def, 30, shoot(60, 0.3), (rig, m) => marks.push(m.out.marks));
      expect(marks.filter((x) => x === "squint")).toHaveLength(8);
      expect(marks.indexOf("squint")).toBe(5);
      const face = [];
      const across = [];
      const won = { match: 0, menu: 0 };
      for (const where of ["match", "menu"]) {
        play(def, 200, win, (rig, m) => {
          if (m.out.moment !== "win") return;
          won[where] += 1;
          expect(m.out.marks).toBe("wide");
          const mesh = rig.meshes.find((x) => x.userData.role === "face");
          face.push(mesh.scale.y);
          across.push(mesh.scale.x);
        }, { menu: where === "menu" });
      }
      expect(won.match * DT).toBeLessThanOrEqual(1.6 + DT);
      expect(won.menu * DT).toBeLessThanOrEqual(2.4 + DT);
      expect(won.menu).toBeGreaterThan(won.match);
      expect(new Set(face)).toEqual(new Set([def.faceStates.wide]));
      expect(new Set(across)).toEqual(new Set([def.faceStates.wide])); // marks at 130 %, not only taller
      play(def, 6, shoot(60, 0.3), (rig, m, t) => {
        const mesh = rig.meshes.find((x) => x.userData.role === "face");
        if (t === 5) expect([mesh.scale.x, mesh.scale.y]).toEqual([1, def.faceStates.squint]); // height only
      });
    }
  });

  it("Bonkle lands the last bounce of its light show: the body never drops more than 0.02 u in a tick at the end", () => {
    const y = [];
    play(getCreature("bonkle"), 140, win, (rig) => y.push(rig.nodes.tilt.position.y));
    expect(Math.max(...y)).toBeGreaterThan(0.09);
    const end = 5 + 90; // 1.5 s after the win starts
    for (let t = end; t < 140; t += 1) expect(Math.abs(y[t] - y[t - 1]), `tick ${t}`).toBeLessThan(0.02);
  });

  it("knocks out on the spot (6 px or less), on the floor, with one blink after it settles", () => {
    for (const def of CREATURES) {
      for (const reduce of [false, true]) {
        const level = [];
        let last = null;
        let lastMove = 0;
        // the 1.7 s of a knockout in the match
        play(def, 5 + 102 + 1, ko, (rig, m, t) => {
          const { x, y } = rig.nodes.tilt.position;
          expect(Math.hypot(rig.root.position.x + x, 0) * RULES.unitPx, def.id).toBeLessThanOrEqual(6);
          const box = drawnBox(rig, SOLID);
          expect(box.min.y, `${def.id} tick ${t} ${y}`).toBeGreaterThanOrEqual(-0.01);
          if (t > 5) expect(box.min.y, `${def.id} tick ${t}`).toBeLessThanOrEqual(0.05);
          const turn = rig.nodes.yaw.rotation.y + rig.nodes.squash.scale.y;
          if (last !== null && Math.abs(turn - last) > 0.02) lastMove = t;
          last = turn;
          level.push(rig.materials.face.color.r);
        }, { reduce });
        // after the light has faded: one dip and back, and the face light is still on at the end
        const after = level.slice(45);
        const base = after[after.length - 1];
        expect(base, def.id).toBeGreaterThan(0.5);
        const dips = after.filter((v, i) => v < base * 0.95 && !(after[i - 1] < base * 0.95)).length;
        expect(dips, `${def.id} reduce ${reduce}`).toBe(1);
        expect(45 + after.indexOf(Math.min(...after)), def.id).toBeGreaterThan(lastMove);
      }
    }
  });

  it("leaves pale smoke in a knockout and gives the trail its colours back after it", () => {
    const now = new THREE.Color();
    const colors = (rig) => rig.chains.flatMap((ch) => Array.from({ length: ch.mesh.count }, (_, k) => {
      ch.mesh.getColorAt(k, now);
      return now.clone().multiply(ch.mesh.material.color).toArray();
    }));
    for (const id of ["taper", "fizz"]) {
      for (const team of [0, 1]) {
        let first = null;
        let smoky = 0;
        const script = (s, t) => {
          ko(s, t);
          if (t === 107) Object.assign(s, { ko: false, ev: EV.respawn });
        };
        play(getCreature(id), 108, script, (rig, m, t) => {
          const seen = colors(rig);
          first ??= seen;
          if (t === 60) {
            for (const [r, g, b] of seen) {
              expect(Math.max(r, g, b) - Math.min(r, g, b), `${id} grey`).toBeLessThan(0.02);
              expect(r, `${id} pale`).toBeGreaterThan(0.4);
              smoky += 1;
            }
          }
          if (t === 107) expect(seen).toEqual(first);
        }, { team });
        expect(smoky).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("puffs a closed smoke ring that is wider than tall, with a hole in it", () => {
    play(getCreature("fizz"), 61, ko, (rig, m, t) => {
      if (t !== 60) return;
      const { mesh } = rig.chains[0];
      const puffs = Array.from({ length: mesh.count }, (_, k) => {
        mesh.getMatrixAt(k, inst);
        const [sx, , , , , sy] = inst.elements;
        return { x: inst.elements[12], y: inst.elements[13], sx, sy };
      });
      const mid = { x: 0, y: 0 };
      for (const q of puffs) for (const k of ["x", "y"]) mid[k] += q[k] / puffs.length;
      const inside = (x, y) => puffs.some((q) => ((x - q.x) / q.sx) ** 2 + ((y - q.y) / q.sy) ** 2 <= 1);
      const w = Math.max(...puffs.map((q) => q.x + q.sx)) - Math.min(...puffs.map((q) => q.x - q.sx));
      const h = Math.max(...puffs.map((q) => q.y + q.sy)) - Math.min(...puffs.map((q) => q.y - q.sy));
      expect(w / h).toBeGreaterThan(1.3);
      expect(inside(mid.x, mid.y)).toBe(false);
      // every way out of the middle meets smoke
      for (let a = 0; a < 72; a += 1) {
        const c = Math.cos((a * Math.PI) / 36);
        const s = Math.sin((a * Math.PI) / 36);
        const hit = Array.from({ length: 60 }, (_, i) => inside(mid.x + (c * w * i) / 100, mid.y + (s * w * i) / 100));
        expect(hit.some(Boolean), `angle ${a * 5}`).toBe(true);
      }
    });
  });

  // DDC 1 rule 11 and 4.4. Lights as drawn: face, the three channels of the body glow, the flame glass; and the tint.
  const LIGHTS = ["face", "bodyR", "bodyG", "bodyB", "glass", "tint"];
  function lightLog(def, ticks, script, options) {
    const log = { face: [], bodyR: [], bodyG: [], bodyB: [], glass: [], white: [], tint: [] };
    play(def, ticks, script, (rig, m) => {
      const { body, face } = rig.materials;
      const glass = rig.meshes.find((x) => x.material.transparent);
      log.face.push(face.color.r);
      for (const c of ["r", "g", "b"]) log[`body${c.toUpperCase()}`].push(body.emissive[c] * body.emissiveIntensity);
      log.glass.push(glass ? glass.material.color.r : 1);
      log.white.push(m.out.white);
      log.tint.push(m.out.tint);
    }, options);
    return log;
  }
  const both = (a, b) => (s, t) => {
    a(s, t);
    const ev = s.ev;
    b(s, t);
    s.ev |= ev;
  };
  const hitsEvery = (n) => (s, t) => {
    s.reveal = Math.max(0, s.reveal - DT);
    if (t && t % n === 0) {
      s.ev = EV.hit;
      s.reveal = 0.1;
    }
  };
  // three hits at the base gun's cool-down: the end of a life
  const burst = (s, t) => {
    s.reveal = Math.max(0, s.reveal - DT);
    if (t !== 5 && t !== 20 && t !== 35) return;
    s.ev = EV.hit;
    s.reveal = 0.5;
  };
  // three hits, 1.7 s out, a new life
  const lives = (s, t) => {
    const at = t % 150;
    s.reveal = Math.max(0, s.reveal - DT);
    if (at === 5 || at === 20 || at === 35) Object.assign(s, { ev: EV.hit, reveal: 0.5 });
    if (at === 35) Object.assign(s, { ev: EV.hit | EV.ko, ko: true });
    if (at === 137) Object.assign(s, { ev: EV.respawn, ko: false });
  };
  // WHISPER (0.09 s reveal) at the shortest cool-down, worst case reveals, hits in a row, win, knockout
  const HARSH = {
    whisper: shoot(15, 0.09), slow: shoot(18, 0.01), whisper22: shoot(22, 0.09), base: shoot(30, 0.3),
    hits: hitsEvery(5), hits11: hitsEvery(11), hits15: hitsEvery(15), burst, lives, win, ko, winWhileShooting: both(win, shoot(17, 0.09)),
  };

  it("never flashes a light more than 3 times in a second", () => {
    for (const def of CREATURES) {
      for (const [name, script] of Object.entries(HARSH)) {
        const log = lightLog(def, 240, script);
        for (const key of LIGHTS) {
          const up = rises(log[key]);
          for (const t of up) {
            expect(up.filter((u) => u >= t && u < t + 60).length, `${def.id} ${name} ${key} ${up}`).toBeLessThanOrEqual(3);
          }
        }
      }
    }
    // the counter itself sees a fast flicker
    expect(rises(Array.from({ length: 60 }, (_, t) => Math.floor(t / 5) % 2))).toHaveLength(6);
  });

  it("flares in the shot tick, holds while revealed and fades in 6 ticks", () => {
    for (const def of CREATURES) {
      const { face, bodyG } = lightLog(def, 60, shoot(120, 0.3));
      expect(face[4]).toBe(1);
      expect(face[5]).toBeCloseTo(RULES.faceFlare);
      expect(bodyG[5]).toBeCloseTo(RULES.bodyLift);
      expect(face[5 + 17]).toBeCloseTo(RULES.faceFlare);
      expect(face[5 + 17 + 7]).toBeCloseTo(1);
      const { white } = lightLog(def, 60, hit(1));
      expect(white.flatMap((w, t) => (w ? [t] : []))).toEqual([5, 6]);
    }
  });

  it.each(CREATURES)("with reduce, $id: no white frame, a 6 tick ramp to 1.3 x, and no light faster than 0.8 Hz", (def) => {
    const shot = lightLog(def, 60, shoot(120, 0.3), { reduce: true }).face;
    const stepUp = (RULES.faceFlareReduced - 1) / 6;
    for (let i = 1; i <= 6; i += 1) expect(shot[4 + i], `${def.id} ramp ${i}`).toBeCloseTo(1 + stepUp * i);
    expect(Math.max(...shot)).toBeCloseTo(RULES.faceFlareReduced);
    // the body glow ramps too, but to its full level: a rival must stay easy to see in the dark (DDC 2.2)
    const glow = lightLog(def, 60, shoot(120, 0.3), { reduce: true }).bodyG;
    for (let i = 1; i <= 6; i += 1) expect(glow[4 + i], `${def.id} glow ${i}`).toBeCloseTo((RULES.bodyLift * i) / 6);
    const struck = lightLog(def, 60, hit(1), { reduce: true });
    expect(struck.tint.filter((v) => v > 0)).toHaveLength(8);
    expect(Math.max(...struck.tint)).toBe(0.3);
    for (const [name, script] of Object.entries(HARSH)) {
      for (const team of [0, 1]) {
        const log = lightLog(def, 300, script, { reduce: true, team });
        expect(log.white.some(Boolean), `${def.id} ${name}`).toBe(false);
        expect(Math.max(...log.face), `${def.id} ${name}`).toBeLessThanOrEqual(RULES.faceFlareReduced + 1e-6);
        for (const key of LIGHTS) {
          const up = rises(log[key]);
          up.forEach((t, i) => {
            if (i) expect(t - up[i - 1], `${def.id} ${name} ${key} team ${team} ${up}`).toBeGreaterThanOrEqual(Math.floor(60 / 0.8));
          });
        }
      }
    }
    // a win starts and ends without a jump of the face light
    for (const menu of [false, true]) {
      const { face } = lightLog(def, 240, win, { reduce: true, menu });
      const largest = Math.max(...face.map((v, i) => (i ? Math.abs(v - face[i - 1]) : 0)));
      expect(largest, `${def.id} menu ${menu}`).toBeLessThanOrEqual(stepUp + 0.02);
    }
  });

  it("follows the setting when it changes in a match", () => {
    const motion = createMotion(getCreature("taper"));
    motion.reduce = true;
    expect(motion.step({ ...createRigState(), ev: EV.hit, reveal: 0.5 }, DT).white).toBe(false);
    expect(motion.out.light).toBeCloseTo(1 / 6);
  });

  it("plays the idle quirk in the menu only: 1.5 s or less, every 6 to 10 s, the same for a seed", () => {
    for (const def of CREATURES) {
      expect(JOKES.quirk[def.quirk].seconds).toBeLessThanOrEqual(1.5);
      // a quirk moves more than the breathing: any group or the lift leaves its rest place
      const moves = (options) => {
        const ticks = [];
        let calls = 0;
        play(def, 60 * 40, idle, (rig, m, t) => {
          if (t === 0) calls = rig.stats().calls;
          const moved = Object.values(rig.groups).some((g) => !g.userData.def.sway && g !== rig.groups.sparks && (
            g.position.distanceTo(g.userData.rest.p) > 1e-6 || Math.abs(g.rotation.y) > 1e-6));
          if (moved || rig.nodes.tilt.position.y > 1e-3 || Math.abs(rig.nodes.tilt.rotation.z) > 1e-6) {
            ticks.push(t);
            if (ticks.length % 20 === 1) expect(rig.stats().calls).toBe(calls);
          }
        }, options);
        return ticks;
      };
      expect(moves({}), def.id).toEqual([]);
      const seen = moves({ menu: true, seed: 7 });
      expect(moves({ menu: true, seed: 7 })).toEqual(seen);
      expect(moves({ menu: true, seed: 8 })).not.toEqual(seen);
      const starts = seen.filter((t, i) => !i || t - seen[i - 1] > 60);
      expect(starts.length, def.id).toBeGreaterThanOrEqual(3);
      starts.forEach((t, i) => {
        const wait = (t - (i ? starts[i - 1] : 0)) * DT;
        expect(wait, def.id).toBeGreaterThanOrEqual(6);
        expect(wait, def.id).toBeLessThanOrEqual(10 + 1.5 + 0.3);
      });
    }
  });

  it("gives small seeds different first and second quirks, and the breathing does not pop around a quirk", () => {
    const starts = [];
    const seconds = [];
    for (const id of ["taper", "lug"]) {
      for (const seed of [0, 1, 2, 3, 7, 8]) {
        const sy = [];
        let start = -1;
        let second = -1;
        play(getCreature(id), 60 * 24, idle, (rig, m, t) => {
          sy.push(rig.nodes.squash.scale.y);
          const moved = id === "lug" ? Math.abs(rig.groups.door.rotation.y) > 1e-6 : Math.abs(rig.nodes.tilt.rotation.z) > 1e-6;
          if (moved && start < 0) start = t;
          if (moved && second < 0 && t > start + 120) second = t;
        }, { menu: true, seed });
        const largest = Math.max(...sy.map((v, i) => (i ? Math.abs(v - sy[i - 1]) : 0)));
        expect(largest, `${id} seed ${seed}`).toBeLessThan(0.016); // the jokes' own fastest move is 0.014
        if (id !== "lug") continue;
        starts.push(start);
        seconds.push(second);
      }
    }
    for (const ticks of [starts, seconds]) {
      expect(Math.max(...ticks) - Math.min(...ticks)).toBeGreaterThan(60);
      expect(new Set(ticks).size).toBe(ticks.length);
    }
  });

  it("Bonkle taps its own glass twice with the front hand, and the body answers each tap", () => {
    const def = getCreature("bonkle");
    const hand = def.parts.find((p) => p.id === "handF");
    const back = def.parts.find((p) => p.id === "handB");
    const glass = def.parts.find((p) => p.id === "glass");
    const pivot = def.groups.hands.pivot;
    const at = (rig, part) => rig.nodes.squash.worldToLocal(
      vert.set(part.p[0] - pivot[0], part.p[1] - pivot[1], part.p[2] - pivot[2]).applyMatrix4(rig.groups.hands.matrixWorld)
    );
    const gap = [];
    const lean = [];
    play(def, 60 * 12, idle, (rig) => {
      rig.root.updateMatrixWorld(true);
      const p = at(rig, hand);
      gap.push(Math.hypot(p.x - glass.p[0], p.y - glass.p[1], p.z - glass.p[2]) - glass.d[0] - hand.d[0] * rig.groups.hands.scale.x);
      lean.push(rig.nodes.tilt.rotation.z);
      if (gap[gap.length - 1] > 0.02) return;
      p.applyMatrix4(rig.nodes.squash.matrixWorld); // seen by the player: in front of the ball, not beside it
      expect(p.z).toBeGreaterThan(0.4);
      expect(Math.abs(p.x - rig.root.position.x)).toBeLessThan(glass.d[0]);
      const q = at(rig, back).applyMatrix4(rig.nodes.squash.matrixWorld); // only one hand taps: the ball hides the other
      expect(q.z).toBeLessThan(0);
      expect(Math.hypot(q.x - rig.root.position.x, q.y - glass.p[1])).toBeLessThan(glass.d[0]);
    }, { menu: true, seed: 7 });
    expect(Math.min(...gap)).toBeGreaterThan(-0.03); // on the glass, not in it
    const taps = gap.flatMap((g, t) => (g <= 0.02 && !(gap[t - 1] <= 0.02) ? [t] : []));
    expect(taps).toHaveLength(2);
    for (const t of taps) {
      expect(Math.max(...gap.slice(t, t + 18)), "the hand leaves the glass").toBeGreaterThan(0.12);
      const answer = lean.slice(t, t + 20);
      expect((Math.max(...answer) - Math.min(...answer)) * RULES.hitH * RULES.unitPx).toBeGreaterThan(3); // px at the top
    }
  });

  it("uses every joke shape at most twice, and never twice in one kin or body class", () => {
    expect(jokeShapeProblems(CREATURES)).toEqual([]);
    const taper = getCreature("taper");
    const other = { ...taper, id: "other", kin: "moss", bodyClass: "E" };
    expect(jokeShapeProblems([taper, other])).toEqual([]);
    expect(jokeShapeProblems([taper, { ...other, kin: "wick" }])).toHaveLength(2);
    expect(jokeShapeProblems([taper, { ...other, bodyClass: "A" }])).toHaveLength(2);
    expect(jokeShapeProblems([taper, other, { ...other, id: "third", kin: "spore", bodyClass: "B" }])).toHaveLength(2);
    expect(jokeShapeProblems([{ ...taper, ko: "nope" }])).toEqual(['taper: unknown ko "nope"']);
    expect(() => createMotion({ ...taper, quirk: "nope" })).toThrow(/taper: unknown quirk "nope"/);
  });
});

// T-217: the glow-up outside the Locker (DDC 7.9) and the Result card fixes. The screens run without a browser: the hero
// layer is not available, so `renderHeroes` is read where the scene calls it.
describe("glow-up everywhere and the Result card fixes (T-217)", () => {
  const at = (more = {}) => ({ slot: "a", heroId: "bonkle", x: 160, y: 320, facing: 1, ...more });
  const extrasShown = (rig) => rig.meshes.filter((m) => m.name.endsWith("-extra") && m.visible).length;
  const gradient = { addColorStop() {} };
  const fakeCtx = (images = [], texts = []) => {
    const own = {
      globalAlpha: 1, letterSpacing: "0px", font: "600 11px x", createRadialGradient: () => gradient, createLinearGradient: () => gradient,
      measureText: (t) => ({ width: t.length * 7 }), fillText: (t) => texts.push(t), drawImage: () => images.push(own.globalAlpha),
      getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
    };
    return new Proxy(own, { get: (o, k) => o[k] ?? (() => {}) });
  };
  const stubStorage = () => {
    const store = new Map();
    vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
    const sprite = new Proxy({}, { get: () => () => {} });
    vi.stubGlobal("document", { addEventListener() {}, removeEventListener() {}, getElementById: () => null, createElement: () => ({ getContext: () => sprite }) });
    vi.stubGlobal("localStorage", { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) });
  };
  const glowSave = (on, more = {}) => saveProgress({ ...createProgress(), heroWins: { bonkle: 10 }, glowUps: on ? ["bonkle"] : [], ...more });
  // Every still the cards ask the hero layer for, with its look; the layer itself needs WebGL.
  const stills = () => {
    const made = [];
    vi.spyOn(heroLayer, "isAvailable").mockReturnValue(false);
    vi.spyOn(heroLayer, "snapshot").mockImplementation((def, pose, w, h, opts) => {
      made.push({ id: def.id, pose, glowUp: Boolean(opts?.glowUp) });
      return { width: w, height: h, close() {} };
    });
    return made;
  };
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    cardStills.clear();
  });

  it("puts the glow-up on an actor when its entry asks for it, and leaves the look alone when the entry has no field", () => {
    const { layer, frame } = stubLayer();
    frame([at({ glowUp: true })]);
    const { rig } = layer.actors.get("a");
    expect([rig.state.glowUp, extrasShown(rig)]).toEqual([true, 1]);
    frame([at()]); // an entry with no glowUp field keeps the look the rig wears
    expect(rig.state.glowUp).toBe(true);
    frame([at({ glowUp: false })]);
    expect([rig.state.glowUp, extrasShown(rig)]).toEqual([false, 0]);
    layer.clear();
  });

  it.each([false, true])("plays a trim once in the frame it is given and swaps the look at its low point (reduceFlashing %s)", (reduceFlashing) => {
    const { layer, frame } = stubLayer();
    const more = { reduceFlashing };
    frame([at({ glowUp: false })], 1000 / 60, more);
    const { rig, motion } = layer.actors.get("a");
    const looks = [];
    frame([at({ glowUp: true, trim: true })], 1000 / 60, more);
    expect(motion.trimming).toBe(true);
    for (let i = 0; i < 40; i += 1) {
      frame([at({ glowUp: true })], 1000 / 60, more);
      if (looks.at(-1) !== rig.state.glowUp) looks.push(rig.state.glowUp);
    }
    expect(looks).toEqual([false, true]);
    expect(motion.trimming).toBe(false);
    layer.clear();
  });

  it.each([false, true])("starts a trim from the look the rig shows: two taps in one frame never show the other look (%s)", (on) => {
    const { layer, frame } = stubLayer();
    frame([at({ glowUp: on })]);
    const { rig, motion } = layer.actors.get("a");
    const looks = new Set();
    frame([at({ glowUp: on, trim: on })]); // the save is back where it was, and one trim toward it runs
    expect(motion.trimming).toBe(true);
    for (let i = 0; i < 40; i += 1) {
      frame([at({ glowUp: on })]);
      looks.add(rig.state.glowUp);
    }
    expect([...looks]).toEqual([on]);
    layer.clear();
  });

  it("draws a still in the glow-up look when asked, and the plain look by default", () => {
    vi.stubGlobal("OffscreenCanvas", class {
      constructor(width, height) { Object.assign(this, { width, height }); }
      getContext() { return { drawImage() {} }; }
      transferToImageBitmap() { return { width: this.width, height: this.height }; }
    });
    const { layer, seen } = stubLayer();
    const shown = [];
    for (const glowUp of [true, false]) {
      seen.length = 0;
      layer.snapshot(getHeroDef("lug"), "win", 120, 160, { glowUp });
      const extras = [];
      seen[0].rigs[0].traverseVisible((o) => { if (o.name?.endsWith("-extra")) extras.push(o.name); });
      shown.push(extras.length);
    }
    expect(shown).toEqual([1, 0]);
    layer.clear();
  });

  it.each([true, false])("dresses the player's creature on Home and Result in the glow-up when the switch is %s", (on) => {
    stubStorage();
    glowSave(on);
    const game = { viewWidth: 891, viewHeight: 411, dpr: 1, switchScene: () => true };
    const home = new MenuScene();
    home.onEnter(game);
    let actors = [];
    home.renderHeroes = (_g, _rig, list) => { actors = list; };
    home.render(fakeCtx(), 1, game);
    expect(actors.map((a) => [a.slot, a.glowUp])).toEqual([["home-p1", on]]);
    const result = new GameOverScene();
    result.onEnter(game, { payload: { map: "tower", botRank: 0, stats: {}, playerLook: "bonkle~tophat~sky" } });
    result.renderHeroes = (_g, _rig, list) => { actors = list; };
    result.render(fakeCtx(), 1, game);
    expect(actors.map((a) => [a.slot, a.glowUp])).toEqual([["result-p1", on]]);
  });

  it("keeps the glow-up of one creature off another creature on Home", () => {
    stubStorage();
    glowSave(true, { equipped: { ...createProgress().equipped, hero: "lug" } });
    const home = new MenuScene();
    home.onEnter({ viewWidth: 891, viewHeight: 411 });
    let actors = [];
    home.renderHeroes = (_g, _rig, list) => { actors = list; };
    home.render(fakeCtx(), 1, null);
    expect(actors[0]).toMatchObject({ heroId: "lug", glowUp: false });
  });

  it.each(CREATURES.map((c) => [c.id]))("draws the glow-up card of %s in its glow-up look and its creature card plain", (id) => {
    const made = stills();
    const state = { ...createProgress(), heroWins: { [id]: 10 }, cards: [`moment.glowup.${id}`, `creature.${id}`], met: [], cardDates: {}, mapMatches: {} };
    drawCard(fakeCtx(), cardDef(`moment.glowup.${id}`), state, cardRect(0, 0, 160), { px: 1 });
    drawCard(fakeCtx(), cardDef(`creature.${id}`), state, cardRect(0, 0, 160), { px: 1 });
    expect(made.map((m) => [m.id, m.glowUp])).toEqual([[id, true], [id, false]]);
  });

  it("draws a card without a creature with the player's own look, the glow-up included, and dims the picture only", () => {
    const made = stills();
    const state = { ...createProgress(), heroWins: { bonkle: 10 }, glowUps: ["bonkle"], cards: ["moment.firstWin"], wins: 1, met: [], cardDates: {}, mapMatches: {} };
    const images = [];
    const texts = [];
    drawCard(fakeCtx(images, texts), cardDef("moment.firstWin"), state, cardRect(0, 0, 160), { px: 1, dim: 0.78 });
    expect(made).toEqual([{ id: "bonkle", pose: "win", glowUp: true }]);
    expect(images).toEqual([0.78]);
    expect(texts).toContain("FIRST WIN");
  });

  describe("Result", () => {
    // A Result screen after a match that gave `cards`; `frame` draws one frame and counts the new stills.
    function result({ cards = ["moment.firstWin"], seen = false, book = false, map = "tower" } = {}) {
      stubStorage();
      saveProgress({ ...createProgress(), stars: 3, wins: 1, cards: [...createProgress().cards, ...cards] });
      const made = stills();
      const went = [];
      const game = {
        viewWidth: 891, viewHeight: 411, dpr: 1, scenes: new Map(book ? [["book", {}]] : []),
        switchScene: (name, payload) => (name === "book" && !book ? false : (went.push([name, payload]), true)),
      };
      const s = new GameOverScene();
      const progress = { starsFrom: 0, starsTo: 3, won: true, breakdown: [], unlocked: [], cards, rankFrom: 0, rankTo: 0 };
      s.onEnter(game, { payload: { map, botRank: 0, stats: { p1Kills: 3, p2Kills: 1 }, playerLook: "bonkle", progress, ...(seen && { seen }) } });
      s.renderHeroes = () => {};
      const frame = () => {
        made.length = 0;
        const texts = [];
        s.render(fakeCtx([], texts), 1, game);
        s.update(1 / 60);
        return { made: made.length, texts };
      };
      return { s, game, went, frame };
    }

    it.each([["tower", "TOWER · VS ROOKIE"], [undefined, "VS ROOKIE"]])("writes the line under the score with no leading separator (map %s)", (map, line) => {
      const { frame } = result({ map, cards: [] });
      expect(frame().texts).toContain(line);
    });

    it("skips the moment with a tap on the big card, then opens the Lantern Book at that card", () => {
      const { s, game, went } = result({ book: true });
      const card = s.controls.find((c) => c.id === "card");
      s.cardMs = 0;
      card.onPress(game);
      expect([s.cardMs, went]).toEqual([cardTimes(null, false).end, []]);
      expect(card.disabled).toBe(false);
      s.update(SKIP_GUARD_SECONDS);
      card.onPress(game);
      expect(went).toEqual([["book", { card: "moment.firstWin", back: { scene: "game_over", payload: expect.objectContaining({ seen: true }) } }]]);
    });

    it("a fast double tap on the big card only skips: the book opens on a tap 0.3 s or more after the skip", () => {
      const { s, game, went } = result({ book: true });
      const card = s.controls.find((c) => c.id === "card");
      s.cardMs = 0;
      card.onPress(game);
      s.update(SKIP_GUARD_SECONDS - 0.05);
      card.onPress(game); // the second tap of a double tap
      expect(went).toEqual([]);
      s.update(0.05);
      card.onPress(game);
      expect(went.map(([name]) => name)).toEqual(["book"]);
    });

    it("leaves the big card without a press after the moment when there is no book", () => {
      const { s, game, went } = result();
      const card = s.controls.find((c) => c.id === "card");
      expect(card.disabled).toBe(false); // the moment can still be skipped
      s.skipMoment();
      expect(card.disabled).toBe(true);
      card.onPress(game);
      expect(went).toEqual([]);
    });

    it("makes one still a frame when it opens again from the book, and shows every card in the end", () => {
      const cards = ["moment.firstWin", "moment.flawless", "moment.rank2", "secret.tower.mug"];
      const { s, frame } = result({ cards, seen: true });
      const counts = Array.from({ length: 8 }, () => frame().made);
      expect(Math.max(...counts)).toBe(1);
      expect(counts.reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(3);
      expect(s.facesShown).toBe(s.box.faces.length);
    });
  });
});
