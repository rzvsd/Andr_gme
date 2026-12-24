import { afterEach, describe, expect, it, vi } from "vitest";
import { shareText } from "../src/platform/share.js";
import { GameOverScene } from "../src/scenes/GameOverScene.js";
import { RoadScene } from "../src/scenes/RoadScene.js";
import { createProgress, dayKey, recordMatch } from "../src/config/progress.js";
import { MOTION } from "../src/theme/tokens.js";
import { later, openScreen, useBakedMeshes } from "./helpers/menuScreens.js";

// What a share answers (platform/share.js). The screens say COPIED or NOT SENT by it, and nothing for the rest.
useBakedMeshes();
const native = vi.hoisted(() => ({ on: false, share: null }));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => native.on } }));
vi.mock("@capacitor/share", () => ({ Share: { share: (o) => native.share(o) } }));

const refuse = (name, message) => () => Promise.reject(Object.assign(new Error(message), { name }));
const works = () => Promise.resolve();
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

// The share sheet of a browser: it stays open until the test ends it. While one is open the browser refuses the next.
function sheet() {
  const calls = [];
  const share = vi.fn(() => {
    if (calls.some((c) => c.open)) return refuse("InvalidStateError", "An earlier share has not yet completed.")();
    const call = { open: true };
    calls.push(call);
    return new Promise((resolve, reject) => {
      const end = (fn) => async () => { call.open = false; fn(); await settle(); };
      Object.assign(call, { sent: end(resolve), closed: end(() => reject(Object.assign(new Error("closed"), { name: "AbortError" }))), broken: end(() => reject(new Error("broken"))), forgotten: () => { call.open = false; } });
    });
  });
  vi.stubGlobal("navigator", { share });
  return { calls, share };
}

describe("sharing a card", () => {
  afterEach(() => {
    native.on = false;
    vi.unstubAllGlobals();
  });

  it.each([
    ["the sheet of the browser", { share: works }, "shared"],
    ["its sheet, closed by the player", { share: refuse("AbortError", "Share canceled") }, "closed"],
    ["its sheet, refused by the browser", { share: refuse("NotAllowedError", "Permission denied") }, "failed"],
    ["the clipboard", { clipboard: { writeText: works } }, "copied"],
    ["the clipboard, refused", { clipboard: { writeText: refuse("NotAllowedError", "Document is not focused") } }, "failed"],
    ["neither of the two", {}, "failed"],
  ])("%s", async (_name, navigator, result) => {
    vi.stubGlobal("navigator", navigator);
    expect(await shareText("card")).toBe(result);
  });

  it.each([
    ["sent", works, "shared"], ["closed", refuse("Error", "Share canceled"), "closed"], ["broken", refuse("Error", "No activity found"), "failed"],
  ])("the sheet of Android, %s", async (_name, share, result) => {
    native.on = true;
    native.share = vi.fn(share);
    expect(await shareText("card")).toBe(result);
    expect(native.share.mock.calls[0][0]).toMatchObject({ text: "card" });
  });
});

describe("one share at a time", () => {
  afterEach(() => {
    native.on = false;
    vi.unstubAllGlobals();
  });

  it.each(["sent", "closed", "broken"])("while the sheet is open a further tap asks for none and says nothing; after it was %s sharing works again", async (end) => {
    const { calls, share } = sheet();
    const page = {};
    const first = shareText("card", page);
    expect([await shareText("card", page), await shareText("other", page), share.mock.calls.length]).toEqual(["closed", "closed", 1]);
    await calls[0][end]();
    expect(await first).toBe({ sent: "shared", closed: "closed", broken: "failed" }[end]);
    const next = shareText("card", page);
    await calls[1].sent();
    expect([await next, share.mock.calls.length]).toEqual(["shared", 2]);
  });

  it("a sheet that never answers holds only the page it was opened from, and its late answer frees no other one", async () => {
    const { calls, share } = sheet();
    const [old, page] = [{}, {}];
    const lost = shareText("card", old);
    calls[0].forgotten(); // the browser is done with it, and never says so
    expect(await shareText("card", old)).toBe("closed");
    const second = shareText("card", page);
    expect(share).toHaveBeenCalledTimes(2);
    await calls[0].sent();
    expect(await lost).toBe("shared");
    expect([await shareText("card", page), share.mock.calls.length]).toEqual(["closed", 2]); // the second sheet is still open
    await calls[1].sent();
    expect(await second).toBe("shared");
  });

  it("a sheet that is still open over the next page is no failed share, in a browser and on Android", async () => {
    sheet();
    shareText("card", {});
    expect(await shareText("card", {})).toBe("closed");
    native.on = true;
    native.share = vi.fn(refuse("Error", "Can't share while sharing is in progress"));
    expect(await shareText("card", {})).toBe("closed");
  });

  // The pages that share: the Result of a Daily and of a free duel, and TODAY.
  const today = dayKey();
  const match = { won: true, playerScore: 3, botScore: 1, rounds: [true, false, true, true], botHero: "hoop" };
  const result = (daily) => {
    const { state, summary } = recordMatch({ ...createProgress(), tutorialDone: true, matches: 3 }, { ...match, daily }, today);
    return openScreen(new GameOverScene(), { state, payload: { progress: summary, daily, map: "tower", botRank: 0, stats: { p1Kills: 3, p2Kills: 1 }, playerLook: "dot", botKey: "hoop", rounds: match.rounds } });
  };
  const PAGES = [
    ["SHARE of a Result", "share", () => result(true)],
    ["CHALLENGE of a Result", "challenge", () => result(false)],
    ["SHARE of TODAY", "share", () => openScreen(new RoadScene(), { state: recordMatch({ ...createProgress(), tutorialDone: true, matches: 3 }, { ...match, daily: true }, today).state, payload: { tab: "today" } })],
  ];
  it.each(PAGES)("%s: three taps open one sheet and never say NOT SENT; the next visit shares again", async (_name, id, open) => {
    const { calls, share } = sheet();
    const o = open();
    const press = async () => { o.s.controls.find((c) => c.id === id).onPress(o.game); await settle(); };
    await press();
    await press();
    await press();
    expect([share.mock.calls.length, o.s.copied.size]).toEqual([1, 0]);
    await calls[0].closed();
    expect(o.s.copied.size).toBe(0);
    await press();
    expect(share).toHaveBeenCalledTimes(2);
    calls[1].forgotten(); // no answer to this one
    await press();
    expect(share).toHaveBeenCalledTimes(2);
    const { payload } = o.s;
    o.s.onExit();
    later(MOTION.holdMs);
    o.s.onEnter(o.game, { payload });
    await press();
    expect(share).toHaveBeenCalledTimes(3);
    await calls[1].broken(); // the page it came from is gone
    expect(o.s.copied.size).toBe(0);
    await calls[2].broken();
    expect([...o.s.copied]).toEqual([[id, expect.objectContaining({ result: "failed" })]]); // this one is told
  });
});
