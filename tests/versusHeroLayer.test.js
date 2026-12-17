import { describe, expect, it } from "vitest";
import * as THREE from "three";
import {
  GAME_TO_RIG_VELOCITY,
  HERO_RIG_HEIGHT_UNITS,
  HeroLayer,
  deriveActorEvents,
  getHeroDef,
} from "../src/scenes/versus/versusHeroLayer.js";
import { PLAYER_CHARACTER_ROSTER } from "../src/theme/playerRoster.js";
import { buildLantern, geometryRefs, shared, teamBand } from "../src/hero/lantern/buildLantern.js";
import { CREATURES, TEMPLATE, getCreature } from "../src/hero/lantern/creatures.js";
import {
  ROLES,
  RULES,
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

describe("hero layer", () => {
  it("maps every roster key to a hero-lab definition of the same id", () => {
    for (const character of PLAYER_CHARACTER_ROSTER) {
      expect(getHeroDef(character.key).id).toBe(character.key);
    }
    expect(getHeroDef("pear").id).toBe("pudd");
  });

  it("derives shoot, hit, jump and land events from fighter state changes", () => {
    const grounded = { onGround: true, vy: 0, lastShotAtMs: 100, hitFlash: 0 };
    expect(deriveActorEvents(null, grounded)).toEqual({ shoot: false, hit: false, jump: false, land: false });

    const shot = { ...grounded, lastShotAtMs: 250 };
    expect(deriveActorEvents(grounded, shot).shoot).toBe(true);

    const hit = { ...grounded, hitFlash: 0.14 };
    expect(deriveActorEvents(grounded, hit).hit).toBe(true);
    expect(deriveActorEvents(hit, { ...hit, hitFlash: 0.1 }).hit).toBe(false);

    const jumping = { ...grounded, onGround: false, vy: -600 };
    expect(deriveActorEvents(grounded, jumping).jump).toBe(true);
    const falling = { ...grounded, onGround: false, vy: 200 };
    expect(deriveActorEvents(grounded, falling).jump).toBe(false);

    expect(deriveActorEvents(falling, grounded).land).toBe(true);
  });

  it("keeps game speeds in the range the alive layer was tuned for", () => {
    expect(330 * GAME_TO_RIG_VELOCITY).toBeCloseTo(4.1, 1);
    expect(600 * GAME_TO_RIG_VELOCITY).toBeCloseTo(7.5, 1);
    expect(HERO_RIG_HEIGHT_UNITS).toBeGreaterThan(1);
  });

  it("reports unavailable without a DOM and renders nothing", () => {
    const layer = new HeroLayer();
    expect(layer.isAvailable()).toBe(false);
    expect(layer.render({ width: 800, height: 400, actors: [] })).toBe(false);
    expect(() => layer.clear()).not.toThrow();
  });
});

// Lantern rig (T-68, DDC 3.1, 2.1, 2.3, 6.7). Geometry builds in Node; no WebGL.
describe("lantern rig", () => {
  const listen = (resource, log) => {
    const fn = () => log.push(resource);
    resource.addEventListener("dispose", fn);
    return fn;
  };

  it("builds every starter inside the phone budget, also with a cap and the glow-up on", () => {
    expect(CREATURES.map((c) => c.id)).toEqual(["taper", "bonkle", "lug", "fizz"]);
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
    // the paint flag is 1 on body-colour vertices only, on every starter; chain toons never take paint
    const c = new THREE.Color();
    for (const def of CREATURES) {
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
    }
    const extra = rig.meshes.filter((m) => m.name.endsWith("-extra"));
    expect(extra).toHaveLength(1);
    expect(extra[0].visible).toBe(false);
    rig.setGlowUp(true);
    expect(extra[0].visible).toBe(true);
    rig.setVisible(false, true);
    expect(rig.meshes.filter((m) => m.visible).every((m) => m.userData.role === "face")).toBe(true);
    rig.dispose();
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
