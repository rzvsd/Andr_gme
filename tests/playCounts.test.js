import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Play counts (T-400, A-400): the fields, the queue, the send, the switch, and the calls of the match.
const KEY = "bullet-dodge-arena:playCounts";
const SERVER = "https://counts.example/add";

function storageMock() {
  const store = new Map();
  return {
    setItem: (k, v) => void store.set(String(k), String(v)),
    getItem: (k) => store.get(String(k)) ?? null,
    removeItem: (k) => void store.delete(String(k)),
  };
}
const settle = () => new Promise((done) => setTimeout(done, 0));
const saved = () => JSON.parse(localStorage.getItem(KEY));

beforeEach(() => {
  vi.resetModules();
  globalThis.localStorage = storageMock();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.doUnmock("../src/tower/towerWorld.js");
  vi.restoreAllMocks();
});

async function counts(options = {}) {
  const M = await import("../src/config/playCounts.js");
  const post = options.post ?? vi.fn(async () => true);
  return { M, post, c: M.createPlayCounts({ server: SERVER, isOn: () => true, ...options, post }) };
}

describe("play counts", () => {
  it("knows our server over https, and a development server or a test never sends there", async () => {
    const { COUNT_SERVER, playCounts } = await import("../src/config/playCounts.js");
    expect(COUNT_SERVER).toMatch(/^https:\/\/play-counts\.[a-z-]+\.workers\.dev\/add$/);
    const sent = vi.fn();
    vi.stubGlobal("fetch", sent);
    playCounts.start({ level: 1, hero: "dot" });
    playCounts.end("win");
    await playCounts.flush();
    expect(sent).not.toHaveBeenCalled();
  });

  // The locks of the browser (navigator.locks): one is held by a page until it lets go or is closed.
  function browserLocks() {
    const held = new Set();
    return {
      query: async () => ({ held: [...held].map((name) => ({ name })) }),
      request: async (name, _options, hold) => { held.add(name); await hold(); held.delete(name); },
      closePage: () => held.clear(),
    };
  }

  it("does not count a match as left while it still runs in another tab", async () => {
    const locks = browserLocks();
    const first = await counts({ locks });
    first.c.start({ level: 3, hero: "dot" }, () => 40);
    const second = await counts({ locks });
    await second.c.open(); // the game opens in a second tab
    expect(second.c.waiting()).toEqual([]);
    expect(second.post).not.toHaveBeenCalled();
    expect(saved().open).toMatchObject({ level: 3 }); // still on the phone, should the first tab be swiped away
    first.c.end("win");
    await settle();
    expect(first.post.mock.calls.flatMap(([, batch]) => batch.map((x) => x.result))).toEqual(["win"]);
    await (await counts({ locks })).c.open(); // the match is over: nothing is left to count
    expect(saved()).toMatchObject({ queue: [], open: null });
  });

  it("counts a match as left once the tab it ran in is gone", async () => {
    const locks = browserLocks();
    (await counts({ locks })).c.start({ level: 3, hero: "dot" });
    locks.closePage();
    const later = await counts({ locks });
    await later.c.open();
    await settle();
    expect(later.post.mock.calls.flatMap(([, batch]) => batch.map((x) => x.result))).toEqual(["quit"]);
  });

  it("does not take the match that starts while it still asks for the other tabs", async () => {
    const { c } = await counts({ locks: browserLocks(), post: vi.fn(async () => false) });
    localStorage.setItem(KEY, JSON.stringify({ server: true, queue: [], open: { level: 2, result: "quit", seconds: 9, hero: "dot", version: "1 r3", platform: "web" } }));
    const opening = c.open();
    c.start({ level: 5, hero: "dot" });
    await opening;
    expect(saved().queue.map((x) => x.level)).toEqual([2]);
    expect(saved().open.level).toBe(5);
  });

  it("sends nothing without a server", async () => {
    const { c, post } = await counts({ server: "" });
    c.start({ level: 1, hero: "dot" });
    c.end("win");
    await c.flush();
    expect(post).not.toHaveBeenCalled();
    expect(c.waiting()).toHaveLength(1);
  });

  it("makes one count of a match, with the six fields and nothing else", async () => {
    const { M, c, post } = await counts();
    let clock = 0;
    c.start({ level: 12, hero: "zip", name: "Ana", device: "x1" }, () => clock);
    clock = 83.4;
    c.end("loss");
    await settle();
    expect(post).toHaveBeenCalledTimes(1);
    const [server, batch] = post.mock.calls[0];
    expect(server).toBe(SERVER);
    expect(batch).toEqual([{ level: 12, result: "loss", seconds: 83, hero: "zip", version: expect.stringMatching(/ r\d+$/), platform: "web" }]);
    expect(Object.keys(batch[0])).toEqual([...M.COUNT_FIELDS]);
    expect(c.waiting()).toEqual([]);
  });

  it("holds nothing that names a person, a phone or a time, in the send and in the save", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false })));
    const M = await import("../src/config/playCounts.js");
    const c = M.createPlayCounts({ server: SERVER, isOn: () => true });
    c.start({ level: "daily", hero: "dot" });
    c.end("win");
    await settle();
    const [url, request] = fetch.mock.calls[0];
    expect(url).toBe(SERVER);
    expect(request).toMatchObject({ method: "POST", credentials: "omit", referrerPolicy: "no-referrer" });
    for (const count of [...JSON.parse(request.body), ...saved().queue]) expect(Object.keys(count).sort()).toEqual([...M.COUNT_FIELDS].sort());
    expect(Object.keys(saved()).sort()).toEqual(["open", "queue", "server"]);
    // Two phones that play the same send the same: there is nothing to tell them apart.
    localStorage.removeItem(KEY);
    const other = M.createPlayCounts({ server: SERVER, isOn: () => true });
    other.start({ level: "daily", hero: "dot" });
    other.end("win");
    await settle();
    expect(fetch.mock.calls[1][1].body).toBe(request.body);
  });

  it("counts a match that was left, also when the game was swiped away", async () => {
    const { c } = await counts({ server: "" });
    c.start({ level: 4, hero: "dot" }, () => 21);
    c.end("quit");
    expect(c.waiting()).toMatchObject([{ level: 4, result: "quit", seconds: 21 }]);
    c.start({ level: 5, hero: "dot" }, () => 40);
    c.keep(); // out of sight, and never back
    const { c: next } = await counts({ server: "" });
    next.start({ level: 5, hero: "dot" });
    expect(next.waiting()).toMatchObject([{ level: 4 }, { level: 5, result: "quit", seconds: 40 }]);
    next.end("win");
    next.end("quit"); // the page of the match closes after its end: no second count
    expect(next.waiting().map((x) => x.result)).toEqual(["quit", "quit", "win"]);
  });

  it("when the game opens, a match that was swiped away becomes a quit and goes out", async () => {
    const { c } = await counts({ post: async () => false });
    c.start({ level: 9, hero: "dot" }, () => 12);
    c.keep();
    const { c: next, post } = await counts();
    next.open();
    await settle();
    expect(post.mock.calls[0][1]).toMatchObject([{ level: 9, result: "quit", seconds: 12 }]);
    expect(saved()).toMatchObject({ queue: [], open: null });
    next.open();
    expect(post).toHaveBeenCalledTimes(1);
  });

  it("stays off when the phone refused to save the switch", async () => {
    const { c, post } = await counts(); // isOn still says on
    c.setOn(false);
    c.start({ level: 1, hero: "dot" });
    c.end("win");
    await c.flush();
    expect(post).not.toHaveBeenCalled();
    expect(c.waiting()).toEqual([]);
    c.setOn(true);
    c.start({ level: 1, hero: "dot" });
    c.end("win");
    expect(post).toHaveBeenCalledTimes(1);
  });

  it("keeps the queue when the send fails, and sends it in one batch later", async () => {
    let net = "throws";
    const post = vi.fn(async () => { if (net === "throws") throw new Error("offline"); return net === "ok"; });
    const { c } = await counts({ post });
    const play = async (level) => { c.start({ level, hero: "dot" }); await settle(); c.end("win"); await settle(); };
    await play(1);
    net = "refused";
    await play(2);
    expect(c.waiting().map((x) => x.level)).toEqual([1, 2]);
    net = "ok";
    await c.flush();
    expect(post.mock.lastCall[1].map((x) => x.level)).toEqual([1, 2]);
    expect(c.waiting()).toEqual([]);
    expect(saved().queue).toEqual([]);
  });

  it("does not send without a network, and never two batches at once", async () => {
    vi.stubGlobal("navigator", { onLine: false });
    let answer;
    const post = vi.fn(() => new Promise((done) => { answer = done; }));
    const { c } = await counts({ post });
    c.start({ level: 1, hero: "dot" });
    c.end("win");
    expect(post).not.toHaveBeenCalled();
    navigator.onLine = true;
    void c.flush();
    void c.flush();
    c.start({ level: 2, hero: "dot" });
    c.end("win"); // made while the first batch is on its way: it waits
    expect(post).toHaveBeenCalledTimes(1);
    answer(true);
    await settle();
    expect(c.waiting().map((x) => x.level)).toEqual([2]);
  });

  it("returns at once from start and end while the server does not answer", async () => {
    const { c } = await counts({ post: () => new Promise(() => {}) });
    c.start({ level: 1, hero: "dot" });
    expect(c.end("win")).toBeUndefined();
    expect(c.waiting()).toHaveLength(1);
  });

  it("keeps the last 200 on a phone that never gets through", async () => {
    const { M, c } = await counts({ server: "" });
    for (let level = 1; level <= M.QUEUE_MAX + 5; level += 1) { c.start({ level, hero: "dot" }); c.end("win"); }
    expect(c.waiting()).toHaveLength(M.QUEUE_MAX);
    expect(c.waiting()[0].level).toBe(6);
  });

  it("switched off adds nothing, sends nothing and empties what waits", async () => {
    let on = true;
    const { c, post } = await counts({ isOn: () => on, post: vi.fn(async () => false) });
    c.start({ level: 1, hero: "dot" });
    c.end("win");
    await settle();
    expect(c.waiting()).toHaveLength(1);
    c.start({ level: 2, hero: "dot" });
    await settle();
    on = false;
    post.mockClear();
    c.end("win");
    expect(c.waiting()).toEqual([]);
    c.start({ level: 3, hero: "dot" });
    c.end("win");
    await c.flush();
    expect(post).not.toHaveBeenCalled();
    expect(saved()).toMatchObject({ queue: [], open: null });
  });

  it("never sends what was counted while the game said that all stays on the phone", async () => {
    const before = await counts({ server: "" });
    before.c.start({ level: 1, hero: "dot" });
    before.c.end("win");
    before.c.start({ level: 2, hero: "dot" });
    const { c, post } = await counts();
    c.start({ level: 3, hero: "dot" });
    c.end("win");
    await settle();
    expect(post.mock.calls.flatMap(([, batch]) => batch.map((x) => x.level))).toEqual([3]);
  });

  it("obeys a switch that is off on the phone: at the start, before the settings are read, and from another tab", async () => {
    const off = () => localStorage.setItem("bullet-dodge-arena:settings", JSON.stringify({ playCounts: false }));
    const { c, post, M } = await counts({ isOn: undefined, post: vi.fn(async () => false) });
    c.start({ level: 1, hero: "dot" });
    c.end("win");
    await settle();
    expect([post.mock.calls.length, c.waiting().length]).toEqual([1, 1]);
    c.start({ level: 2, hero: "dot" });
    await settle();
    post.mockClear();
    off();
    c.end("win"); // the match of this tab, after the other tab switched off
    await settle();
    expect([post.mock.calls.length, c.waiting()]).toEqual([0, []]);
    localStorage.setItem(KEY, JSON.stringify({ server: true, queue: [{ level: 3, result: "win", seconds: 9, hero: "dot", version: "1 r4", platform: "web" }], open: null }));
    const later = M.createPlayCounts({ server: SERVER, post });
    later.open();
    await settle();
    expect([post.mock.calls.length, saved().queue]).toEqual([0, []]);
  });

  it("survives a broken save and a full phone", async () => {
    localStorage.setItem(KEY, JSON.stringify({ server: true, queue: [null, 7, { level: 1 }, { level: 2, result: "win", seconds: -4, hero: "dot", version: "1 r3", platform: "tv", email: "a@b" }], open: "x" }));
    const { c } = await counts({ server: "" });
    expect(c.waiting()).toEqual([{ level: 2, result: "win", seconds: 0, hero: "dot", version: "1 r3", platform: "web" }]);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    localStorage.setItem = () => { throw new Error("full"); };
    expect(() => { c.start({ level: 3, hero: "dot" }); c.end("win"); }).not.toThrow();
  });
});

describe("the match counts itself", () => {
  async function match(payload, progress = {}) {
    vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {}, location: { search: "" } });
    const world = {
      p1: { score: 0 }, p2: { score: 0 }, bots: [], map: { name: "TOWER" }, resize() {}, resetRound() {}, setLit() {}, dispose() {}, setWinner() {},
    };
    vi.doMock("../src/tower/towerWorld.js", async (original) => ({ ...(await original()), createTowerWorld: () => world }));
    const P = await import("../src/config/progress.js");
    P.saveProgress(P.normalizeProgress({ ...P.createProgress(), tutorialDone: true, ...progress }));
    const { TowerScene } = await import("../src/scenes/TowerScene.js");
    const { playCounts } = await import("../src/config/playCounts.js");
    const scene = new TowerScene();
    const game = { viewWidth: 844, viewHeight: 390, sceneData: {}, switchScene: () => scene.onExit(game) };
    scene.onEnter(game, payload);
    return { scene, game, world, playCounts };
  }

  it("a level that is won, then the page closes: one count", async () => {
    const { scene, game, world, playCounts } = await match({ level: 7 }, { levels: "333333" });
    scene.elapsed = 61.2;
    world.p1.score = 3;
    scene.finish(game);
    expect(playCounts.waiting()).toMatchObject([{ level: 7, result: "win", seconds: 61, hero: "dot" }]);
  });

  it("a level that is lost, and one that is left", async () => {
    const lost = await match({ level: 1 });
    lost.world.p2.score = 3;
    lost.scene.finish(lost.game);
    lost.scene.onEnter(lost.game, { level: 1 });
    lost.scene.elapsed = 9;
    lost.scene.onExit(lost.game);
    expect(lost.playCounts.waiting().map((c) => [c.level, c.result, c.seconds])).toEqual([[1, "loss", 0], [1, "quit", 9]]);
  });

  it("names the Daily and a free duel by their kind", async () => {
    const { scene, game, playCounts } = await match({ daily: true });
    scene.onExit(game);
    scene.onEnter(game, { map: "tower" });
    scene.onExit(game);
    expect(playCounts.waiting().map((c) => c.level)).toEqual(["daily", "duel"]);
  });
});

describe("the switch in Settings, PRIVACY", () => {
  it("stands there once there is a server, says what a count holds, and fits the dialog", async () => {
    const { privacyDialogSpec } = await import("../src/scenes/SettingsScene.js");
    expect(privacyDialogSpec({ server: "" }).buttons.map((b) => b.id)).toEqual(["privacy:close"]); // no server: the text says all stays here
    const spec = privacyDialogSpec({ server: SERVER, on: true });
    expect(spec.buttons.map((b) => b.text)).toEqual(["COUNTS: ON", "CLOSE"]);
    expect(privacyDialogSpec({ server: SERVER, on: false }).buttons[0].text).toBe("COUNTS: OFF");
    expect(spec.lines.length).toBeLessThanOrEqual(4);
    for (const { text } of spec.lines) expect(text.length).toBeLessThanOrEqual(44);
    const said = spec.lines.map((l) => l.text).join(" ");
    for (const word of ["level", "win, loss or quit", "time", "hero", "version", "app or web"]) expect(said).toContain(word);
    expect(said).not.toContain("stays on this phone");
  });

  it("is saved, is on for an older save, and off empties the queue", async () => {
    const { SettingsScene } = await import("../src/scenes/SettingsScene.js");
    const { getSettings, loadSettings } = await import("../src/config/settings.js");
    const { playCounts } = await import("../src/config/playCounts.js");
    localStorage.setItem("bullet-dodge-arena:settings", JSON.stringify({ musicEnabled: false }));
    expect(loadSettings().playCounts).toBe(true);
    playCounts.start({ level: 1, hero: "dot" });
    playCounts.end("win");
    expect(playCounts.waiting()).toHaveLength(1);
    const scene = new SettingsScene();
    scene.flip("playCounts");
    expect(getSettings().playCounts).toBe(false);
    expect(playCounts.waiting()).toEqual([]);
    expect(loadSettings()).toMatchObject({ playCounts: false, musicEnabled: false });
  });
});
