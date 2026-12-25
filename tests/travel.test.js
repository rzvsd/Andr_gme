import { describe, expect, it } from "vitest";
import { Curtain, FRAME_MS, IRIS_HERO_FROM, TRAVEL, calmAt, circleAt, irisAt, originFrom, passMs, reach, resolveKind, sameOrigin, slideAt } from "../src/core/travel.js";
import { EASE, MOTION, designBoxTransform } from "../src/theme/tokens.js";

// Travel between menu places (harness/design/lobby.md 5): the pure part, and the curtain on a fake document.
const W = 844;
const H = 390;
const RAIL = { x: 40, y: 96, r: 18 }; // a disc of the rail, CSS px
const steps = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);

describe("the kinds of a travel", () => {
  it("take their times from the tokens", () => {
    expect(Object.fromEntries(Object.entries(TRAVEL).map(([kind, k]) => [kind, k.ms]))).toEqual({
      open: MOTION.travelMs, close: MOTION.travelBackMs, slide: MOTION.slideMs, iris: MOTION.irisMs, calm: MOTION.fadeMs,
    });
    expect(FRAME_MS).toBeCloseTo(1000 / 60, 6);
  });

  it("take their curves from the tokens, and no curve of a circle passes its end or turns back", () => {
    const tokens = new Set(Object.values(EASE));
    for (const [kind, k] of Object.entries(TRAVEL)) expect(tokens.has(k.ease), kind).toBe(true);
    for (const kind of ["open", "close", "iris"]) {
      const values = steps(200).map((t) => TRAVEL[kind].ease(t));
      expect(values[0], kind).toBeCloseTo(0, 6);
      expect(values.at(-1), kind).toBeCloseTo(1, 6);
      for (let i = 1; i < values.length; i += 1) expect(values[i], `${kind} at ${i}`).toBeGreaterThanOrEqual(values[i - 1] - 1e-9);
      expect(Math.max(...values), kind).toBeLessThanOrEqual(1 + 1e-9);
    }
  });

  it("an open does not jump at its start: after one frame the circle has not crossed a fifth of the screen", () => {
    const first = circleAt("open", FRAME_MS / TRAVEL.open.ms, RAIL, W, H);
    expect(first).toBeGreaterThan(RAIL.r);
    expect(first).toBeLessThan(reach(RAIL, W, H) * 0.2);
  });

  it("an open does not wait at its start and does not crawl at its end", () => {
    // it has left the control after one frame, and the last tenth of the way takes a third of the time at most
    const moved = circleAt("open", FRAME_MS / TRAVEL.open.ms, RAIL, W, H) - RAIL.r;
    expect(moved).toBeGreaterThan(reach(RAIL, W, H) * 0.05);
    const at = steps(300).find((t) => circleAt("open", t, RAIL, W, H) >= reach(RAIL, W, H) * 0.9);
    expect(at).toBeGreaterThan(0.3);
    expect(at).toBeLessThan(0.75);
  });

  it("a close moves from its first frame, and no frame takes more than a fifth of the screen", () => {
    const n = Math.round(TRAVEL.close.ms / FRAME_MS);
    const radii = steps(n).map((t) => circleAt("close", t, RAIL, W, H));
    const far = reach(RAIL, W, H);
    expect(far - radii[1]).toBeGreaterThan(far * 0.05);
    for (let i = 1; i < radii.length; i += 1) expect(radii[i - 1] - radii[i], `frame ${i}`).toBeLessThan(far * 0.2);
  });
});

describe("what a travel becomes", () => {
  it("keeps its kind when the picture can travel", () => {
    expect(resolveKind("open", { origin: RAIL })).toBe("open");
    expect(resolveKind("close")).toBe("close"); // its origin is found after the switch
    expect(resolveKind("slide")).toBe("slide");
    expect(resolveKind("iris")).toBe("iris");
    expect(resolveKind("fade")).toBe("fade");
  });

  it("is a cross-fade from the copy with REDUCE FLASHING, also into a match", () => {
    for (const kind of ["open", "close", "slide", "carry"]) expect(resolveKind(kind, { calm: true, origin: RAIL, to: "hall" }), kind).toBe("calm");
    expect(resolveKind("iris", { calm: true, origin: RAIL })).toBe("calm");
    expect(resolveKind("iris", { calm: true, origin: RAIL, curtain: false })).toBe("fade");
    expect(resolveKind("fade", { calm: true })).toBe("fade");
  });

  it("starts the iris at once: a third of the way is dark after a quarter of its time", () => {
    const { ease } = TRAVEL.iris;
    expect(ease(0.25)).toBeGreaterThan(0.33);
    expect(ease(1) - ease(0.75)).toBeLessThan(0.1); // and it does not rush at the end
  });

  it("is the plain switch without a curtain, but an iris needs none", () => {
    for (const kind of ["open", "close", "slide", "carry"]) expect(resolveKind(kind, { curtain: false, origin: RAIL }), kind).toBe("fade");
    expect(resolveKind("iris", { curtain: false })).toBe("iris");
  });

  it("opens from a point only: without one it is the cross-fade", () => {
    expect(resolveKind("open", {})).toBe("calm");
    expect(resolveKind("open", { origin: { x: 1 } })).toBe("calm");
    expect(resolveKind("open", { origin: { x: Number.NaN, y: 2 } })).toBe("calm");
    expect(resolveKind("open", { origin: { x: 0, y: 0 } })).toBe("open");
  });

  it("carries as an open to the hero page and as a close from it, until the hero hops by itself", () => {
    expect(resolveKind("carry", { to: "workshop", origin: RAIL })).toBe("open");
    expect(resolveKind("carry", { to: "workshop" })).toBe("calm");
    expect(resolveKind("carry", { to: "hall" })).toBe("close");
    expect(resolveKind("carry", { to: "menu" })).toBe("close");
  });

  it("is the plain switch for a kind it does not know", () => {
    for (const kind of [undefined, null, "", "zoom", "calm"]) expect(resolveKind(kind, { origin: RAIL }), String(kind)).toBe("fade");
  });
});

describe("the circle", () => {
  it("reaches the farthest corner of the view", () => {
    expect(reach({ x: 0, y: 0 }, W, H)).toBeCloseTo(Math.hypot(W, H), 6);
    expect(reach({ x: W, y: H }, W, H)).toBeCloseTo(Math.hypot(W, H), 6);
    expect(reach({ x: W / 2, y: H / 2 }, W, H)).toBeCloseTo(Math.hypot(W, H) / 2, 6);
    expect(reach(RAIL, W, H)).toBeCloseTo(Math.hypot(W - 40, H - 96), 6);
  });

  it("opens from the size of the control to the farthest corner, and only grows", () => {
    const far = reach(RAIL, W, H);
    const radii = steps(60).map((t) => circleAt("open", t, RAIL, W, H));
    expect(radii[0]).toBeCloseTo(RAIL.r, 6);
    expect(radii.at(-1)).toBeCloseTo(far, 6);
    for (let i = 1; i < radii.length; i += 1) expect(radii[i]).toBeGreaterThanOrEqual(radii[i - 1]);
    expect(circleAt("open", 0, { x: 40, y: 96 }, W, H)).toBe(0); // a point has no size
    expect(circleAt("open", 2, RAIL, W, H)).toBeCloseTo(far, 6); // past its end it stays
    expect(circleAt("open", -1, RAIL, W, H)).toBeCloseTo(RAIL.r, 6);
  });

  it("closes from the farthest corner to nothing, and only shrinks", () => {
    const radii = steps(60).map((t) => circleAt("close", t, RAIL, W, H));
    expect(radii[0]).toBeCloseTo(reach(RAIL, W, H), 6);
    expect(radii.at(-1)).toBeCloseTo(0, 6);
    for (let i = 1; i < radii.length; i += 1) expect(radii[i]).toBeLessThanOrEqual(radii[i - 1]);
  });

  it("goes on from the radius of the travel before it (a fast BACK)", () => {
    expect(circleAt("close", 0, RAIL, W, H, 300)).toBeCloseTo(300, 6);
    expect(circleAt("close", 1, RAIL, W, H, 300)).toBeCloseTo(0, 6);
    expect(circleAt("close", 0.5, RAIL, W, H, 300)).toBeLessThan(300);
    expect(circleAt("open", 0, RAIL, W, H, 300)).toBeCloseTo(300, 6);
    expect(circleAt("open", 1, RAIL, W, H, 300)).toBeCloseTo(reach(RAIL, W, H), 6);
    expect(circleAt("open", 0, RAIL, W, H, 1e6)).toBeCloseTo(reach(RAIL, W, H), 6); // never past the corner
  });

  it("says when its edge passes a point", () => {
    const centre = { x: W / 2, y: H / 2 };
    // open: a point inside the control is there from the start, a far one late, the farthest corner at the end
    expect(passMs("open", RAIL, { x: 45, y: 100 }, W, H)).toBe(0);
    const near = passMs("open", RAIL, { x: 140, y: 96 }, W, H);
    const far = passMs("open", RAIL, centre, W, H);
    expect(near).toBeGreaterThan(0);
    expect(far).toBeGreaterThan(near);
    expect(passMs("open", RAIL, { x: W, y: H }, W, H)).toBeCloseTo(TRAVEL.open.ms, 0);
    // the radius at that moment is the distance of the point
    expect(circleAt("open", far / TRAVEL.open.ms, RAIL, W, H)).toBeCloseTo(Math.hypot(centre.x - RAIL.x, centre.y - RAIL.y), 0);
    // close: the far corner is free at once, the control itself at the end
    expect(passMs("close", RAIL, { x: W, y: H }, W, H)).toBeLessThan(1);
    expect(passMs("close", RAIL, centre, W, H)).toBeGreaterThan(0);
    expect(passMs("close", RAIL, RAIL, W, H)).toBeCloseTo(TRAVEL.close.ms, 0);
    expect(passMs("close", RAIL, centre, W, H, 100)).toBe(0); // a circle that starts smaller never held it
  });
});

describe("slide, cross-fade and iris", () => {
  it("slides the old page MOTION.slidePx to its side on whole device px, and fades it out", () => {
    expect(slideAt(0, 1, 2)).toEqual({ dx: 0, alpha: 1 });
    expect(slideAt(1, 1, 2)).toEqual({ dx: MOTION.slidePx, alpha: 0 });
    expect(slideAt(1, -1, 2)).toEqual({ dx: -MOTION.slidePx, alpha: 0 });
    for (const dpr of [1, 1.5, 2, 2.625, 3]) {
      for (const t of steps(40)) {
        const { dx, alpha } = slideAt(t, 1, dpr);
        expect(Math.abs(dx * dpr - Math.round(dx * dpr)), `${t} at ${dpr}`).toBeLessThan(1e-6);
        expect(alpha).toBeGreaterThanOrEqual(0);
        expect(alpha).toBeLessThanOrEqual(1);
      }
    }
    const xs = steps(40).map((t) => slideAt(t, 1, 3).dx);
    for (let i = 1; i < xs.length; i += 1) expect(xs[i]).toBeGreaterThanOrEqual(xs[i - 1]);
  });

  it("fades the copy from 1 to 0 in the calm mode", () => {
    expect(calmAt(0)).toBe(1);
    expect(calmAt(1)).toBe(0);
    const alphas = steps(30).map(calmAt);
    for (let i = 1; i < alphas.length; i += 1) expect(alphas[i]).toBeLessThanOrEqual(alphas[i - 1]);
  });

  it("closes the iris from the farthest corner to the point, and darkens the hero only over the last part", () => {
    const o = { x: 250, y: 190 };
    expect(irisAt(0, o, W, H)).toEqual({ r: reach(o, W, H), hero: 1 });
    expect(irisAt(1, o, W, H).r).toBeCloseTo(0, 6);
    expect(irisAt(1, o, W, H).hero).toBeCloseTo(0, 6);
    expect(irisAt(IRIS_HERO_FROM, o, W, H).hero).toBe(1);
    expect(irisAt((1 + IRIS_HERO_FROM) / 2, o, W, H).hero).toBeCloseTo(0.5, 6);
    const radii = steps(40).map((t) => irisAt(t, o, W, H).r);
    for (let i = 1; i < radii.length; i += 1) expect(radii[i]).toBeLessThanOrEqual(radii[i - 1]);
  });
});

describe("origins", () => {
  it("is the middle of a design rect and half its short side, in CSS px, on any screen", () => {
    const rect = { x: 100, y: 200, width: 60, height: 40 };
    for (const [w, h] of [[891, 411], [844, 390], [800, 360], [932, 430]]) {
      const t = designBoxTransform(w, h);
      expect(originFrom(rect, t)).toEqual({ x: t.offsetX + 130 * t.scale, y: t.offsetY + 220 * t.scale, r: 20 * t.scale });
    }
    expect(originFrom(rect, designBoxTransform(891, 411))).toEqual({ x: 130, y: 220, r: 20 });
  });

  it("is nothing without a rect or a transform", () => {
    expect(originFrom(null, designBoxTransform(891, 411))).toBeUndefined();
    expect(originFrom({ x: 1, y: 2 }, designBoxTransform(891, 411))).toBeUndefined();
    expect(originFrom({ x: 1, y: 2, width: 3, height: 4 }, null)).toBeUndefined();
  });

  it("knows the same point again", () => {
    expect(sameOrigin(RAIL, { ...RAIL })).toBe(true);
    expect(sameOrigin(RAIL, { x: 40.4, y: 96.4, r: 3 })).toBe(true);
    expect(sameOrigin(RAIL, { x: 42, y: 96 })).toBe(false);
    expect(sameOrigin(RAIL, undefined)).toBe(false);
    expect(sameOrigin(undefined, undefined)).toBe(false);
  });
});

// ---------- the curtain ----------
// A document with only what the curtain touches. Every draw call of its canvas is listed with the state it ran in.
function fakeDocument({ hero = true, context = true } = {}) {
  const calls = [];
  const made = [];
  const element = (tag) => {
    const el = { tag, style: {}, children: [], width: 300, height: 150, appendChild(c) { this.children.push(c); c.parentNode = this; } };
    if (tag === "canvas") {
      const ctx = {
        globalAlpha: 1, globalCompositeOperation: "source-over", fillStyle: "",
        setTransform: (...m) => calls.push(["setTransform", ...m]),
        clearRect: (...a) => calls.push(["clearRect", ...a]),
        drawImage(image, x, y) { calls.push(["drawImage", image.name, x, y, this.globalAlpha, this.globalCompositeOperation]); },
        beginPath: () => calls.push(["beginPath"]),
        rect: (...a) => calls.push(["rect", ...a]),
        arc: (x, y, r) => calls.push(["arc", x, y, r]),
        fill(rule) { calls.push(["fill", rule ?? "nonzero", this.globalCompositeOperation, this.fillStyle]); },
      };
      el.getContext = () => (context ? ctx : null);
      el.ctx = ctx;
    }
    made.push(el);
    return el;
  };
  const stage = { children: [], insertBefore(el, before) { this.children.splice(before ? this.children.indexOf(before) : this.children.length, 0, el); el.parentNode = this; } };
  const gameCanvas = { name: "game", width: 1688, height: 780, parentNode: stage };
  const heroCanvas = { name: "hero", width: 1688, height: 780, parentNode: stage, nextSibling: null };
  stage.children.push(gameCanvas, ...(hero ? [heroCanvas] : []));
  gameCanvas.nextSibling = hero ? heroCanvas : null;
  const doc = { createElement: element, getElementById: (id) => (hero && id === "hero-canvas" ? heroCanvas : null), body: stage };
  return { doc, calls, made, stage, gameCanvas, heroCanvas };
}
const VIEW = { width: 844, height: 390 };

describe("the curtain", () => {
  it("is one canvas in a holder that clips it, over the hero canvas, out of the way of every touch", () => {
    const { doc, stage, gameCanvas, heroCanvas } = fakeDocument();
    const curtain = new Curtain(doc, gameCanvas);
    expect(curtain.ok).toBe(true);
    expect(stage.children).toEqual([gameCanvas, heroCanvas, curtain.holder]); // after the hero canvas: above it
    expect(curtain.holder.children).toEqual([curtain.canvas]);
    expect(curtain.holder.style).toMatchObject({ position: "fixed", overflow: "hidden", pointerEvents: "none", display: "none" });
    expect(curtain.holder.id).toBe("travel-curtain");
  });

  it("goes after the game canvas when there is no hero canvas", () => {
    const { doc, stage, gameCanvas } = fakeDocument({ hero: false });
    const curtain = new Curtain(doc, gameCanvas);
    expect(curtain.ok).toBe(true);
    expect(stage.children).toEqual([gameCanvas, curtain.holder]);
  });

  it("cannot be made without a document that makes elements, or without a 2D context, and says so", () => {
    expect(new Curtain({ getElementById: () => null }, {}).ok).toBe(false);
    expect(new Curtain(undefined, {}).ok).toBe(false);
    const { doc, gameCanvas, stage } = fakeDocument({ context: false });
    expect(new Curtain(doc, gameCanvas).ok).toBe(false);
    expect(stage.children).toHaveLength(2); // nothing was put in the page
    expect(() => new Curtain({ createElement() { throw new Error("no"); } }, {})).not.toThrow();
  });

  it("copies the game canvas and the hero canvas 1:1, the hero with the opacity it shows with, and shows itself", () => {
    const { doc, calls, gameCanvas, heroCanvas } = fakeDocument();
    const curtain = new Curtain(doc, gameCanvas);
    curtain.capture({ game: gameCanvas, hero: heroCanvas, heroAlpha: 0.4, ...VIEW });
    expect([curtain.canvas.width, curtain.canvas.height]).toEqual([1688, 780]); // the backing size of the game canvas
    expect(curtain.canvas.style).toMatchObject({ width: "844px", height: "390px", left: "0px", top: "0px" });
    expect(curtain.holder.style).toMatchObject({ left: "0px", top: "0px", width: "844px", height: "390px", display: "block" });
    expect(calls).toEqual([
      ["setTransform", 1, 0, 0, 1, 0, 0],
      ["clearRect", 0, 0, 1688, 780],
      ["drawImage", "game", 0, 0, 1, "source-over"],
      ["drawImage", "hero", 0, 0, 0.4, "source-over"],
    ]);
    expect(curtain.ctx.globalAlpha).toBe(1);
  });

  it("leaves the hero canvas out when no hero was drawn", () => {
    const { doc, calls, gameCanvas } = fakeDocument();
    const curtain = new Curtain(doc, gameCanvas);
    curtain.capture({ game: gameCanvas, hero: null, ...VIEW });
    expect(calls.filter(([name]) => name === "drawImage")).toEqual([["drawImage", "game", 0, 0, 1, "source-over"]]);
  });

  it("puts a second copy under what is left of the first: the hero, then the game, and clears nothing", () => {
    const { doc, calls, gameCanvas, heroCanvas } = fakeDocument();
    const curtain = new Curtain(doc, gameCanvas);
    curtain.capture({ game: gameCanvas, hero: heroCanvas, ...VIEW });
    curtain.cut("open", 200, { x: 40, y: 96 }, 2);
    calls.length = 0;
    curtain.capture({ game: gameCanvas, hero: heroCanvas, heroAlpha: 1, keep: true, ...VIEW });
    expect(calls).toEqual([
      ["setTransform", 1, 0, 0, 1, 0, 0],
      ["drawImage", "hero", 0, 0, 1, "destination-over"],
      ["drawImage", "game", 0, 0, 1, "destination-over"],
    ]);
    expect(curtain.ctx.globalCompositeOperation).toBe("source-over");
  });

  it("starts a kept copy afresh when nothing of the old one is there: hidden, or another size", () => {
    const { doc, calls, gameCanvas } = fakeDocument();
    const curtain = new Curtain(doc, gameCanvas);
    curtain.capture({ game: gameCanvas, keep: true, ...VIEW }); // the first copy ever
    expect(calls.map(([name]) => name)).toEqual(["setTransform", "clearRect", "drawImage"]);
    curtain.hide();
    calls.length = 0;
    curtain.capture({ game: gameCanvas, keep: true, ...VIEW });
    expect(calls.map(([name]) => name)).toEqual(["setTransform", "clearRect", "drawImage"]);
    calls.length = 0;
    gameCanvas.width = 1600;
    curtain.capture({ game: gameCanvas, keep: true, ...VIEW });
    expect(calls.map(([name]) => name)).toEqual(["setTransform", "clearRect", "drawImage"]);
    expect(curtain.canvas.width).toBe(1600);
  });

  it("cuts a circle out of the copy for an open, in device px", () => {
    const { doc, calls, gameCanvas } = fakeDocument();
    const curtain = new Curtain(doc, gameCanvas);
    curtain.capture({ game: gameCanvas, ...VIEW });
    calls.length = 0;
    curtain.cut("open", 120, { x: 40, y: 96 }, 2);
    expect(calls).toEqual([["beginPath"], ["arc", 80, 192, 240], ["fill", "nonzero", "destination-out", expect.any(String)]]);
    expect(curtain.ctx.globalCompositeOperation).toBe("source-over");
  });

  it("cuts everything outside the circle for a close", () => {
    const { doc, calls, gameCanvas } = fakeDocument();
    const curtain = new Curtain(doc, gameCanvas);
    curtain.capture({ game: gameCanvas, ...VIEW });
    calls.length = 0;
    curtain.cut("close", 120, { x: 40, y: 96 }, 2);
    expect(calls).toEqual([["beginPath"], ["rect", 0, 0, 1688, 780], ["arc", 80, 192, 240], ["fill", "evenodd", "destination-out", expect.any(String)]]);
    calls.length = 0;
    curtain.cut("close", -5, { x: 40, y: 96 }, 2); // never a negative radius
    expect(calls[2]).toEqual(["arc", 80, 192, 0]);
  });

  it("shows one rect of the view only, with the copy still in its place on the screen", () => {
    const { doc, gameCanvas } = fakeDocument();
    const curtain = new Curtain(doc, gameCanvas);
    curtain.capture({ game: gameCanvas, region: { x: 300, y: 80, width: 500, height: 290 }, ...VIEW });
    expect(curtain.holder.style).toMatchObject({ left: "300px", top: "80px", width: "500px", height: "290px" });
    expect(curtain.canvas.style).toMatchObject({ left: "-300px", top: "-80px", width: "844px", height: "390px" });
    curtain.capture({ game: gameCanvas, ...VIEW }); // the next copy is the whole view again
    expect(curtain.holder.style).toMatchObject({ left: "0px", top: "0px", width: "844px", height: "390px" });
  });

  it("moves and fades the copy through styles, and writes a style only when its value changes", () => {
    const { doc, gameCanvas } = fakeDocument();
    const curtain = new Curtain(doc, gameCanvas);
    curtain.capture({ game: gameCanvas, ...VIEW });
    const writes = [];
    curtain.canvas.style = new Proxy({}, { set: (o, k, v) => { writes.push([k, v]); o[k] = v; return true; } });
    curtain.holder.style = new Proxy({}, { set: (o, k, v) => { writes.push([k, v]); o[k] = v; return true; } });
    curtain.place({ dx: 12, alpha: 0.5 });
    curtain.place({ dx: 12, alpha: 0.5 });
    expect(writes).toEqual([["transform", "translate(12px, 0px)"], ["opacity", "0.5"]]);
    curtain.place({ dx: 12, alpha: 0.25 });
    expect(writes.at(-1)).toEqual(["opacity", "0.25"]);
    curtain.place({});
    expect(writes.slice(-2)).toEqual([["transform", ""], ["opacity", ""]]);
  });

  it("starts every copy at rest: a slide or a fade before it leaves nothing behind", () => {
    const { doc, gameCanvas } = fakeDocument();
    const curtain = new Curtain(doc, gameCanvas);
    curtain.capture({ game: gameCanvas, ...VIEW });
    curtain.place({ dx: 24, alpha: 0.1 });
    curtain.capture({ game: gameCanvas, ...VIEW });
    expect([curtain.canvas.style.transform, curtain.holder.style.opacity]).toEqual(["", ""]);
    curtain.place({ dx: 24, alpha: 0.1 });
    curtain.hide();
    expect([curtain.holder.style.display, curtain.canvas.style.transform, curtain.holder.style.opacity]).toEqual(["none", "", ""]);
  });

  it("paints the dark of an iris around a circle, on an empty curtain", () => {
    const { doc, calls, gameCanvas } = fakeDocument();
    const curtain = new Curtain(doc, gameCanvas);
    curtain.blank({ game: gameCanvas, ...VIEW });
    expect(curtain.holder.style.display).toBe("block");
    expect(calls.filter(([name]) => name === "drawImage")).toEqual([]);
    calls.length = 0;
    curtain.shade("#05060a", 100, { x: 600, y: 300 }, 2);
    expect(calls).toEqual([["beginPath"], ["rect", 0, 0, 1688, 780], ["arc", 1200, 600, 200], ["fill", "evenodd", "source-over", "#05060a"]]);
  });

  it("gives its memory back, and can copy again afterwards", () => {
    const { doc, calls, gameCanvas } = fakeDocument();
    const curtain = new Curtain(doc, gameCanvas);
    curtain.capture({ game: gameCanvas, ...VIEW });
    curtain.release();
    expect([curtain.canvas.width, curtain.canvas.height, curtain.holder.style.display]).toEqual([1, 1, "none"]);
    calls.length = 0;
    curtain.capture({ game: gameCanvas, keep: true, ...VIEW });
    expect([curtain.canvas.width, curtain.canvas.height]).toEqual([1688, 780]);
    expect(calls.map(([name]) => name)).toEqual(["setTransform", "clearRect", "drawImage"]);
  });
});
