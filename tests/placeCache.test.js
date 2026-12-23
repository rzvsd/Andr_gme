import { beforeEach, describe, expect, it } from "vitest";
import { PlaceCache, NEXT_GAP_MS, WARM_GAP_MS, aheadCount, busy, menusEnd, placeCache, restAhead, wantAhead, warmOne, whenMenusEnd } from "../src/ui/placeCache.js";

// The pictures of the menu places and the work done ahead while the lobby rests (harness/design/lobby.md 5).
const picture = (width, height, name = "") => ({ width, height, name });
const MB = 1024 * 1024;

describe("the place cache", () => {
  it("builds a picture once and hands the same one out afterwards", () => {
    const cache = new PlaceCache();
    let built = 0;
    const build = () => { built += 1; return picture(100, 50); };
    const first = cache.take("hall|891x411@1", build, 10);
    expect(cache.take("hall|891x411@1", build, 20)).toBe(first);
    expect([built, cache.has("hall|891x411@1"), cache.has("sea|891x411@1"), cache.bytes]).toEqual([1, true, false, 100 * 50 * 4]);
    expect(cache.paintedMs).toBe(10); // a picture from the cache is no paint
  });

  it("keeps nothing when the build gives nothing, and asks again the next time", () => {
    const cache = new PlaceCache();
    let asked = 0;
    expect(cache.take("hall", () => { asked += 1; return null; }, 5)).toBeNull();
    expect([cache.has("hall"), cache.bytes, cache.paintedMs]).toEqual([false, 0, Number.NEGATIVE_INFINITY]);
    cache.take("hall", () => { asked += 1; return picture(10, 10); }, 6);
    expect([asked, cache.has("hall")]).toEqual([2, true]);
  });

  it("stays under its budget: the picture used longest ago goes first, never the one taken now", () => {
    const cache = new PlaceCache({ bytes: 10 * MB });
    cache.take("a", () => picture(1024, 1024, "a")); // 4 MB each
    cache.take("b", () => picture(1024, 1024, "b"));
    cache.take("a", () => picture(1, 1)); // used again: b is now the oldest
    cache.take("c", () => picture(1024, 1024, "c"));
    expect([cache.has("a"), cache.has("b"), cache.has("c"), cache.bytes]).toEqual([true, false, true, 8 * MB]);
    const huge = cache.take("huge", () => picture(2048, 2048, "huge")); // 16 MB: over the budget by itself
    expect(huge.name).toBe("huge");
    expect([[...cache.map.keys()], cache.bytes]).toEqual([["huge"], 16 * MB]);
  });

  it("the budget of the shared cache is 32 MB: five full screens at 2x fit, the sixth pushes the oldest out", () => {
    expect(placeCache.limit).toBe(32 * MB);
    const cache = new PlaceCache();
    for (let i = 0; i < 6; i += 1) cache.take(`place${i}`, () => picture(1782, 822));
    expect(cache.map.size).toBe(5);
    expect(cache.has("place0")).toBe(false);
    expect(cache.bytes).toBeLessThanOrEqual(32 * MB);
  });

  it("drops one picture, or all of them, and counts the bytes back", () => {
    const cache = new PlaceCache();
    cache.take("a", () => picture(10, 10));
    cache.take("b", () => picture(20, 10));
    cache.drop("a");
    cache.drop("never there");
    expect([cache.has("a"), cache.bytes]).toEqual([false, 800]);
    cache.clear();
    expect([cache.map.size, cache.bytes]).toEqual([0, 0]);
  });
});

describe("work ahead", () => {
  beforeEach(() => {
    placeCache.clear();
    placeCache.paintedMs = placeCache.aheadMs = Number.NEGATIVE_INFINITY;
    wantAhead([]);
  });

  it("does one listed piece a slot, in the order of the list, with a short pause between two", () => {
    const built = [];
    const entry = (key) => ({ key, build: () => { built.push(key); return picture(10, 10); } });
    wantAhead([entry("hall"), entry("sea"), entry("workshop")]);
    expect(aheadCount()).toBe(3);
    expect(warmOne(1000)).toBe(true);
    expect(warmOne(1000 + NEXT_GAP_MS - 1)).toBe(false); // too soon after the last one
    expect(warmOne(1000 + NEXT_GAP_MS)).toBe(true);
    expect(warmOne(1000 + 2 * NEXT_GAP_MS)).toBe(true);
    expect(warmOne(1000 + 9 * NEXT_GAP_MS)).toBe(false); // nothing is left
    expect([built, aheadCount(), placeCache.has("hall"), placeCache.has("workshop")]).toEqual([["hall", "sea", "workshop"], 0, true, true]);
    expect(WARM_GAP_MS).toBeGreaterThanOrEqual(500);
    expect(NEXT_GAP_MS).toBeGreaterThanOrEqual(100); // several frames of rest
    expect(placeCache.paintedMs).toBe(Number.NEGATIVE_INFINITY); // work ahead is no paint of a scene
  });

  it("waits the gap after a scene painted a place itself, and after a scene was entered", () => {
    wantAhead([{ key: "sea", build: () => picture(10, 10) }]);
    placeCache.take("hall", () => picture(10, 10), 5000); // the hall painted its own picture
    expect(warmOne(5000 + WARM_GAP_MS - 1)).toBe(false);
    restAhead(6000); // another scene was entered
    expect(warmOne(5000 + WARM_GAP_MS)).toBe(false);
    expect(warmOne(6000 + WARM_GAP_MS)).toBe(true);
    restAhead(100); // an older moment never shortens the pause
    expect(placeCache.paintedMs).toBe(6000);
  });

  it("does not list or paint what the cache already has", () => {
    let built = 0;
    placeCache.take("hall", () => picture(10, 10), 0);
    wantAhead([{ key: "hall", build: () => { built += 1; return picture(10, 10); } }, { key: "sea", build: () => { built += 1; return picture(10, 10); } }]);
    expect(aheadCount()).toBe(1);
    placeCache.take("sea", () => picture(10, 10), 0); // the place was opened before its turn
    expect(warmOne(1e6)).toBe(false);
    expect([built, aheadCount()]).toEqual([0, 0]);
  });

  it("a new list replaces the old one: it is for another size of the screen", () => {
    const built = [];
    wantAhead([{ key: "hall|800x360", build: () => { built.push("old"); return picture(1, 1); } }]);
    wantAhead([{ key: "hall|844x390", build: () => { built.push("new"); return picture(1, 1); } }]);
    expect(warmOne(1e6)).toBe(true);
    expect(warmOne(2e6)).toBe(false);
    expect(built).toEqual(["new"]);
  });

  it("other work says what it did: done uses the slot, wait stays listed and lets the next one go, none is skipped", () => {
    const calls = [];
    let ready = false;
    wantAhead([
      { key: "still:a", work: () => { calls.push("a"); return ready ? "done" : "wait"; } },
      { key: "still:b", work: () => { calls.push("b"); return "none"; } },
      { key: "still:c", work: () => { calls.push("c"); return "done"; } },
      { key: "still:d", work: () => { calls.push("d"); return "done"; } },
    ]);
    expect(warmOne(1000)).toBe(true); // a waits, b had nothing to do, c used the slot
    expect([calls, aheadCount()]).toEqual([["a", "b", "c"], 2]);
    calls.length = 0;
    expect(warmOne(1000 + NEXT_GAP_MS - 1)).toBe(false);
    expect(calls).toEqual([]); // not even asked inside the gap
    ready = true;
    expect(warmOne(1000 + WARM_GAP_MS)).toBe(true);
    expect([calls, aheadCount()]).toEqual([["a"], 1]);
    expect(warmOne(1000 + 2 * WARM_GAP_MS)).toBe(true);
    expect(aheadCount()).toBe(0);
  });

  it("work that only waits uses no slot, so the lobby may ask again on the next frame", () => {
    let asked = 0;
    wantAhead([{ key: "still:a", work: () => { asked += 1; return "wait"; } }]);
    expect(warmOne(1000)).toBe(false);
    expect(warmOne(1016)).toBe(false);
    expect([asked, aheadCount()]).toEqual([2, 1]);
  });

  it("a build that gives nothing still uses its slot and is not tried again", () => {
    let asked = 0;
    wantAhead([{ key: "hall", build: () => { asked += 1; return null; } }, { key: "sea", build: () => picture(1, 1) }]);
    expect(warmOne(1000)).toBe(true);
    expect(warmOne(1001)).toBe(false);
    expect(warmOne(1000 + WARM_GAP_MS)).toBe(true);
    expect([asked, placeCache.has("hall"), placeCache.has("sea")]).toEqual([1, false, true]);
  });
});

describe("what the menus share", () => {
  it("tells everyone who asked when the menus end, and a travel is over by then", () => {
    let told = 0;
    whenMenusEnd(() => { told += 1; });
    busy.travel = true;
    menusEnd();
    menusEnd();
    expect([told, busy.travel]).toEqual([2, false]);
  });
});
