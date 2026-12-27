// LIGHTS OUT! heroes (T-483) and their eyes and grin in the dark (T-484, T-485).
import { existsSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FAMILY, getMember } from "../src/hero/dots/family/index.js";
import { FORMS, LO_LOOKS, baseOf, formLook, formOf, loLook } from "../src/hero/dots/lightsout/index.js";
import { buildDot } from "../src/hero/dots/buildDot.js";
import { fragmentShader } from "../src/hero/dots/paint.js";
import { THINGS_DEF } from "../src/hero/dots/things.js";
import { ARMS_DEF } from "../src/hero/dots/arms.js";
import { creatureSfx, TELL_MARKS } from "../src/hero/lantern/voices.js";
import { getHeroDef } from "../src/scenes/versus/versusHeroLayer.js";
import { heroTint } from "../src/hero/championPowers.js";
import { ROSTER } from "../src/hero/roster.js";
import { HAUNT, createHaunt, createStillWatch, faceAt, hauntSign } from "../src/hero/haunt.js";

const IDS = ["gulp1", "gulp4", "nap1", "nap4", "dot1", "dot4"];
const run = (h, seconds, dt = 1 / 60) => {
  const faces = [];
  for (let t = 0; t < seconds; t += dt) { const f = h.step(dt); faces.push(f && { ...f }); }
  return faces;
};

describe("LIGHTS OUT! forms are ready to play (T-483)", () => {
  it("has forms 1 and 4 of Dot, Gulp and Nap, and maps them both ways", () => {
    expect(LO_LOOKS.map((d) => d.id).sort()).toEqual([...IDS].sort());
    for (const [hero, forms] of Object.entries(FORMS)) {
      for (const form of forms) {
        const id = formLook(hero, form);
        expect(loLook(id)).not.toBeNull();
        expect(baseOf(id)).toBe(hero);
        expect(formOf(id)).toBe(form);
      }
    }
    expect(formLook("gulp", 2)).toBe("gulp");
    expect(baseOf("clunk")).toBe("clunk");
    expect(formOf("gulp")).toBeNull();
  });

  it.each(IDS)("%s has the rig, size and hit box of its hero, its meshes, a voice and a tell mark", (id) => {
    const look = loLook(id);
    const base = FAMILY.find((d) => d.id === look.base);
    expect(base).toBeTruthy();
    expect(look.height).toBe(base.height);
    expect(look.hand).toBeTruthy();
    for (const size of ["big", "small"]) {
      const file = `src/hero/dots/baked/${id}.${size}.bin`;
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeGreaterThan(10_000);
    }
    expect(TELL_MARKS[look.tellMark]).toBeTypeOf("function");
    for (const moment of ["shot", "hit", "land", "ko"]) expect(creatureSfx(id, moment)).toMatch(/^voice_/);
    const def = getHeroDef(id);
    expect(def.id).toBe(id);
    expect(def.member).toBe(look);
    expect(getMember(id)).toBe(look);
    expect(heroTint(id)).toBe(heroTint(look.base));
  });

  it("keeps Classic as it is: the forms are not in ROSTER", () => {
    expect(ROSTER.map((c) => c.id)).toEqual(FAMILY.map((d) => d.id));
    for (const id of IDS) expect(ROSTER.some((c) => c.id === id)).toBe(false);
  });
});

describe("the eyes and grin in the dark: drawing (T-484)", () => {
  it.each([...IDS, ...FAMILY.map((d) => d.id)])("the shader of %s knows the haunt", (id) => {
    const src = fragmentShader(getMember(id));
    expect(src).toContain("uniform vec4 uHaunt");
    expect(src).toContain("if(uHaunt.x>.5){");
    expect(src).toMatch(/if\(uHull>0\.\)\{if\(uHaunt\.x>\.5\)discard;/); // no outline gives the body away
  });

  it("Gulp's grin is its painted grin, the others show their mouth", () => {
    for (const id of ["gulp1", "gulp4"]) {
      const src = fragmentShader(getMember(id));
      expect(src).toContain("grinOn=max(grinOn,a*");
      expect(src).not.toContain("grinOn=max(grinOn,mouthOn)");
    }
    for (const id of ["nap1", "nap4", "dot1", "dot4"]) expect(fragmentShader(getMember(id))).toContain("grinOn=max(grinOn,mouthOn)");
  });

  it("only the things layer turns glow into lights, never the weapon", () => {
    expect(fragmentShader(THINGS_DEF)).toContain("lights=max(lights,step(.3,glow))");
    expect(fragmentShader(ARMS_DEF)).not.toContain("lights=max(lights,step(.3,glow))");
  });

  it("setHaunt switches the look and clamps, null draws the whole hero", () => {
    const rig = buildDot(getMember("gulp1"), { size: "small", light: "match" });
    const u = rig.meshes[1].material.uniforms.uHaunt.value;
    rig.setHaunt({ eyes: 2, grin: -1 });
    expect([u.x, u.y, u.z]).toEqual([1, 1, 0]);
    rig.setHaunt({ eyes: 0, grin: 0 });
    expect(u.x).toBe(0);
    rig.setHaunt({ eyes: 0.5, grin: 0.25 });
    expect([u.x, u.y, u.z, u.w]).toEqual([1, 0.5, 0.25, 0]);
    expect(rig.state.haunt).toBe(true);
    rig.setHaunt(null);
    expect(u.x).toBe(0);
    expect(rig.state.haunt).toBe(false);
    rig.dispose();
  });

  it("Dot's lights are its sign; the tint comes from the hero", () => {
    const dot = buildDot(getMember("dot4"), { size: "small", light: "match" });
    dot.setHaunt({ eyes: 1, grin: 0 });
    expect(dot.meshes[1].material.uniforms.uHaunt.value.w).toBe(1);
    const gulp = buildDot(getMember("gulp1"), { size: "small", light: "match" });
    const nap = buildDot(getMember("nap1"), { size: "small", light: "match" });
    expect(gulp.meshes[1].material.uniforms.uHauntCol.value).not.toEqual(nap.meshes[1].material.uniforms.uHauntCol.value);
    for (const r of [dot, gulp, nap]) r.dispose();
  });
});

describe("the eyes and grin in the dark: when (T-484)", () => {
  it("before a shot the eyes open first, then the grin, and both close after the shot", () => {
    const h = createHaunt();
    h.glow(0.8);
    const faces = run(h, 2);
    const eyesAt = faces.findIndex((f) => f?.eyes > 0.5);
    const grinAt = faces.findIndex((f) => f?.grin > 0.5);
    expect(eyesAt).toBeGreaterThan(0);
    expect(grinAt).toBeGreaterThan(eyesAt);
    expect(grinAt / 60).toBeLessThan(0.8); // the grin is there before the shot goes
    const end = faces.findIndex((f, i) => i > grinAt && f === null);
    expect(end / 60).toBeCloseTo(0.8 + HAUNT.shotHold + HAUNT.close, 1);
    expect(faces.slice(end).every((f) => f === null)).toBe(true);
  });

  it("a short glow still shows the whole face", () => {
    const h = createHaunt();
    h.glow(0.1);
    expect(Math.max(...run(h, 1).map((f) => f?.grin ?? 0))).toBeGreaterThan(0.9);
  });

  it("after a hit only the grin stays, about a second", () => {
    const h = createHaunt();
    h.hit();
    const faces = run(h, 1.5);
    expect(faces.every((f) => !f || f.eyes === 0)).toBe(true);
    const shown = faces.filter((f) => f?.grin > 0.5).length / 60;
    expect(shown).toBeGreaterThan(0.7);
    expect(shown).toBeLessThanOrEqual(HAUNT.hitFor);
  });

  it("standing still brings two eyes that blink once and go, with no grin", () => {
    const h = createHaunt();
    h.still();
    const eyes = run(h, 2).map((f) => f?.eyes ?? 0);
    expect(eyes.every((e, i) => i === 0 || e >= 0)).toBe(true);
    const peak = Math.max(...eyes);
    const mid = eyes.slice(10, Math.round(HAUNT.stillFor * 60) - 10);
    expect(peak).toBeGreaterThan(0.9);
    expect(Math.min(...mid)).toBeLessThan(0.2); // the blink
    expect(eyes.filter((e) => e > 0).length / 60).toBeLessThanOrEqual(HAUNT.stillFor);
  });

  it("a moment that matters more is never cut short", () => {
    const h = createHaunt();
    h.glow(1);
    run(h, 0.3);
    expect(h.still()).toBe(false);
    expect(h.hit()).toBe(false);
    expect(h.kind).toBe("glow");
    const g = createHaunt();
    g.still();
    expect(g.glow(1)).toBe(true);
    expect(g.kind).toBe("glow");
    g.clear();
    expect(g.step(1 / 60)).toBeNull();
  });

  it("faceAt stays in 0..1", () => {
    for (const kind of ["glow", "hit", "still", "none"]) {
      for (let t = 0; t < 2; t += 0.01) {
        const f = faceAt(kind, t, 1.2);
        for (const v of [f.eyes, f.grin]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
      }
    }
  });

  it("the still watch fires after 4 s of standing, then after 6 s more, and any move starts again", () => {
    const w = createStillWatch();
    const fires = [];
    for (let i = 0; i < 60 * 11; i += 1) if (w.step(1 / 60, true)) fires.push(i / 60);
    expect(fires).toHaveLength(2);
    expect(fires[0]).toBeCloseTo(HAUNT.stillAfter, 1);
    expect(fires[1]).toBeCloseTo(HAUNT.stillAfter + HAUNT.stillAgain, 1);
    const v = createStillWatch();
    let fired = false;
    for (let i = 0; i < 60 * 10; i += 1) fired ||= v.step(1 / 60, i % 180 !== 0); // a step every 3 s
    expect(fired).toBe(false);
  });

  it("each Story hero has a sign of its own (T-485)", () => {
    const signs = ["gulp1", "nap1", "dot1"].map((id) => hauntSign(getMember(id)));
    expect(new Set(signs).size).toBe(3);
    expect(hauntSign(getMember("gulp4"))).toBe(signs[0]);
    expect(hauntSign(getMember("clunk"))).toBe("EYES IN THE DARK");
  });
});
