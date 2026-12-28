import { afterEach, describe, expect, it, vi } from "vitest";
import { FilmPlayer, filmBox, filmSound, filmUrl, openFilm, stillAt } from "../src/ui/storyFilm.js";
import { INTRO_CAPTIONS } from "../src/ui/storyWords.js";
import { FILM } from "../src/theme/storyTokens.js";
import { saveSettings } from "../src/config/settings.js";
import { StoryIntroScene } from "../src/scenes/StoryIntroScene.js";
import { later, openScreen, useBakedMeshes } from "./helpers/menuScreens.js";

// The intro film in the game: the player (ui/storyFilm.js) on a video that is not there, and the intro scene with it.
useBakedMeshes();

// A <video> as the player sees it. allow: true, or the name of the error play() is refused with (a function of the
// video for one that changes its mind).
function fakeVideo(allow = true) {
  const listeners = new Map();
  return {
    readyState: 0, currentTime: 0, duration: NaN, paused: true, ended: false, muted: false, volume: 1, videoWidth: 0, videoHeight: 0,
    plays: 0, pauses: 0, src: "", listeners,
    setAttribute() {},
    removeAttribute(name) { if (name === "src") this.src = ""; },
    addEventListener: (name, f) => listeners.set(name, f),
    removeEventListener: (name) => listeners.delete(name),
    load() {},
    pause() { this.pauses += 1; this.paused = true; },
    play() {
      this.plays += 1;
      const answer = typeof allow === "function" ? allow(this) : allow;
      if (answer !== true) return Promise.reject(Object.assign(new Error(answer), { name: answer }));
      this.paused = false;
      return Promise.resolve();
    },
  };
}
const settle = async () => { for (let i = 0; i < 4; i += 1) await Promise.resolve(); };
// A player with a clock of its own. show(seconds): the film has pictures and stands at that second.
function player(allow, options = {}) {
  const clock = { ms: 1000 };
  const video = fakeVideo(allow);
  const film = new FilmPlayer(video, { url: "/film/x.mp4", sound: { muted: false, volume: 0.8 }, now: () => clock.ms, ...options }).open();
  const show = (seconds) => Object.assign(video, { readyState: 4, currentTime: seconds, duration: 47.2, videoWidth: 1280, videoHeight: 592 });
  return { clock, video, film, show };
}
const drawn = () => {
  const calls = [];
  const ctx = { drawImage: (...a) => calls.push({ what: a[0], alpha: ctx.globalAlpha }), save() {}, restore() {}, globalAlpha: 1 };
  return { ctx, calls };
};

describe("where the film stands and how loud it is", () => {
  it("shows the whole film, centred, on a phone, a wide phone and a desktop window", () => {
    for (const [w, h] of [[844, 390], [800, 360], [891, 411], [1280, 720], [600, 600]]) {
      const b = filmBox(w, h);
      expect(b.w / b.h).toBeCloseTo(FILM.aspect, 5);
      expect(b.x).toBeGreaterThanOrEqual(-1e-9);
      expect(b.y).toBeGreaterThanOrEqual(-1e-9);
      expect(b.x * 2 + b.w).toBeCloseTo(w, 5);
      expect(b.y * 2 + b.h).toBeCloseTo(h, 5);
      expect(Math.max(b.w / w, b.h / h)).toBeCloseTo(1, 5); // it touches two sides
    }
  });

  it("follows the louder of sound and music that the player kept on, and is silent when both are off", () => {
    expect(filmSound({ soundEnabled: true, sfxVolume: 0.8, musicEnabled: true, musicVolume: 0.7 })).toEqual({ muted: false, volume: 0.8 });
    expect(filmSound({ soundEnabled: false, sfxVolume: 0.8, musicEnabled: true, musicVolume: 0.7 })).toEqual({ muted: false, volume: 0.7 });
    expect(filmSound({ soundEnabled: true, sfxVolume: 0.3, musicEnabled: false, musicVolume: 1 })).toEqual({ muted: false, volume: 0.3 });
    expect(filmSound({ soundEnabled: false, musicEnabled: false, sfxVolume: 1, musicVolume: 1 })).toEqual({ muted: true, volume: 0 });
    expect(filmSound({ soundEnabled: true, sfxVolume: 0, musicEnabled: true, musicVolume: 0 }).muted).toBe(true);
  });

  it("is one file under the base of the page", () => {
    expect(filmUrl()).toBe(`${import.meta.env.BASE_URL}film/lights-out-intro.mp4`);
  });
});

describe("the film player", () => {
  it("loads at once, plays only when asked, and waits for the first picture", async () => {
    const { video, film, show, clock } = player();
    expect(video.src).toBe("/film/x.mp4");
    expect([video.preload, video.playsInline, video.muted, video.volume, video.plays]).toEqual(["auto", true, false, 0.8, 0]);
    expect(film.tick()).toBe("wait");
    film.play();
    film.play(); // the second frame does not start it again
    await settle();
    expect(video.plays).toBe(1);
    clock.ms += FILM.waitMs - 100;
    expect(film.tick()).toBe("wait");
    show(0.2);
    expect(film.tick()).toBe("play");
    expect(film.playMs).toBe(clock.ms);
  });

  it("fails when no picture comes in time, or the file breaks before one: the drawn intro can play", async () => {
    const slow = player();
    slow.film.play();
    slow.clock.ms += FILM.waitMs + 1;
    expect(slow.film.tick()).toBe("failed");
    const broken = player();
    broken.film.play();
    broken.video.listeners.get("error")();
    expect(broken.film.tick()).toBe("failed");
    const notOurs = player("NotSupportedError");
    notOurs.film.play();
    await settle();
    expect(notOurs.film.tick()).toBe("failed");
    const patient = player(); // not started yet: the time before the first frame does not count
    patient.clock.ms += 60000;
    expect(patient.film.tick()).toBe("wait");
  });

  it("starts without sound where the browser wants a touch first, and the touch turns the sound on", async () => {
    const { video, film, show } = player((v) => (v.muted ? true : "NotAllowedError"));
    film.play();
    await settle();
    expect([video.muted, film.needsTap, video.plays, video.paused]).toEqual([true, true, 2, false]);
    show(1);
    expect(film.tick()).toBe("play");
    expect(film.gesture()).toBe(true);
    expect([video.muted, film.needsTap]).toEqual([false, false]);
    expect(film.gesture()).toBe(false); // once
    expect(video.plays).toBe(2); // it was playing: the touch starts nothing again
  });

  it("fails when it may not start even without sound", async () => {
    const { film } = player("NotAllowedError");
    film.play();
    await settle();
    expect(film.tick()).toBe("failed");
  });

  it("plays without sound and asks for no touch when the player turned sound and music off", async () => {
    const { video, film } = player(true, { sound: { muted: true, volume: 0 } });
    film.play();
    await settle();
    expect([video.muted, film.needsTap]).toEqual([true, false]);
    expect(film.gesture()).toBe(false);
    expect(video.muted).toBe(true);
  });

  it("ends at its end, when it breaks after it showed a picture, or when it stands still too long", () => {
    const a = player();
    a.film.play();
    a.show(10);
    expect(a.film.tick()).toBe("play");
    a.show(47.18);
    expect(a.film.tick()).toBe("ended");
    const b = player();
    b.film.play();
    b.show(10);
    b.film.tick();
    b.video.listeners.get("error")();
    expect(b.film.tick()).toBe("ended");
    const c = player();
    c.film.play();
    c.show(10);
    c.film.tick();
    c.clock.ms += FILM.stallMs - 10;
    expect(c.film.tick()).toBe("play");
    c.clock.ms += 20;
    expect(c.film.tick()).toBe("ended");
    const d = player(); // one that moves on is not standing still
    d.film.play();
    d.show(10);
    d.film.tick();
    for (let i = 1; i <= 10; i += 1) {
      d.clock.ms += FILM.stallMs - 10;
      d.show(10 + i);
      expect(d.film.tick()).toBe("play");
    }
  });

  it("waits while the page is in the background, sound and all, and goes on after", async () => {
    const { video, film, show, clock } = player();
    film.play();
    show(5);
    film.tick();
    film.hide(true);
    expect([video.paused, video.pauses]).toEqual([true, 1]);
    clock.ms += FILM.stallMs * 3;
    expect(film.tick()).toBe("play"); // not standing still: waiting
    film.hide(false);
    await settle();
    expect([video.paused, video.plays]).toEqual([false, 2]);
    clock.ms += FILM.stallMs - 10;
    expect(film.tick()).toBe("play");
  });

  it("does not count the time in the background when no frame was drawn there (a phone draws none)", async () => {
    const { film, show, clock } = player();
    film.play();
    show(5);
    film.tick();
    film.hide(true);
    clock.ms += FILM.stallMs * 3;
    film.hide(false);
    await settle();
    expect(film.tick()).toBe("play");
    clock.ms += FILM.stallMs + 1; // it really stands still now
    expect(film.tick()).toBe("ended");
    const early = player(); // gone before the first picture
    early.film.play();
    early.film.tick();
    early.film.hide(true);
    early.clock.ms += FILM.waitMs * 3;
    early.film.hide(false);
    await settle();
    expect(early.film.tick()).toBe("wait");
    early.clock.ms += FILM.waitMs + 1;
    expect(early.film.tick()).toBe("failed");
  });

  it("draws the film's picture where the film stands, and nothing before there is one", () => {
    const { video, film, show } = player();
    const { ctx, calls } = drawn();
    expect(film.draw(ctx, 1280, 720)).toBe(false);
    show(3);
    expect(film.draw(ctx, 1280, 720)).toBe(true);
    expect(calls).toEqual([{ what: video, alpha: 1 }]);
  });

  it("stops and gives the file back when the scene is left", () => {
    const { video, film, show } = player();
    film.play();
    show(3);
    film.close();
    expect([video.paused, video.src, video.listeners.has("error"), film.closed]).toEqual([true, "", false, true]);
    expect(film.draw(drawn().ctx, 844, 390)).toBe(false);
    expect(film.gesture()).toBe(false);
  });
});

describe("the film with REDUCE FLASHING", () => {
  it("names its stills in order, none less than a second and a half after the one before", () => {
    const gaps = FILM.stills.slice(1).map((s, i) => s - FILM.stills[i]);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(1.5);
    expect(FILM.stills[0]).toBeLessThan(3); // the black before the first picture is short
    expect(FILM.stillFadeMs).toBeGreaterThanOrEqual(400); // a fade, not a cut: no more than one change of light a second
    expect(FILM.stillFadeMs / 1000).toBeLessThan(Math.min(...gaps));
    expect([stillAt(0), stillAt(FILM.stills[0]), stillAt(FILM.stills[1] - 0.01), stillAt(FILM.stills[1]), stillAt(999)]).toEqual([-1, 0, 0, 1, FILM.stills.length - 1]);
  });

  it("never draws the running film: only kept stills, each fading in over the one before", () => {
    const made = [];
    const makeCanvas = (width, height) => {
      const kept = [];
      const canvas = { width, height, kept, getContext: () => ({ drawImage: (what) => kept.push(what.currentTime) }) };
      made.push(canvas);
      return canvas;
    };
    const { video, film, show, clock } = player(true, { calm: true, makeCanvas });
    const { ctx, calls } = drawn();
    film.play();
    for (let ms = 0; ms <= 1000 * (FILM.stills.at(-1) + 1); ms += 50) { // the whole film, twenty frames a second
      show(ms / 1000);
      clock.ms = 1000 + ms;
      film.tick();
      film.draw(ctx, 844, 390);
    }
    expect(calls.some((c) => c.what === video)).toBe(false);
    expect(made.length).toBe(3); // top, the one under it, one spare
    expect(made.every((c) => c.width === 1280 && c.height === 592)).toBe(true);
    const kept = made.flatMap((c) => c.kept).sort((a, b) => a - b);
    expect(kept).toHaveLength(FILM.stills.length);
    kept.forEach((at, i) => expect(at - FILM.stills[i]).toBeGreaterThanOrEqual(0));
    kept.forEach((at, i) => expect(at - FILM.stills[i]).toBeLessThan(0.06)); // the picture of that moment, within a frame
    expect(Math.min(...calls.map((c) => c.alpha))).toBeLessThan(0.1); // it fades in
    expect(Math.max(...calls.map((c) => c.alpha))).toBe(1);
  });

  it("shows black before the first still, and the first still fades in from black", () => {
    const makeCanvas = () => ({ width: 1, height: 1, getContext: () => ({ drawImage() {} }) });
    const { film, show, clock } = player(true, { calm: true, makeCanvas });
    const { ctx, calls } = drawn();
    show(1);
    expect(film.draw(ctx, 844, 390)).toBe(false);
    show(FILM.stills[0]);
    expect(film.draw(ctx, 844, 390)).toBe(true);
    expect(calls).toHaveLength(1); // nothing under it yet
    expect(calls[0].alpha).toBe(0);
    clock.ms += FILM.stillFadeMs;
    film.draw(ctx, 844, 390);
    expect(calls.at(-1).alpha).toBe(1);
  });
});

describe("the intro scene with the film", () => {
  afterEach(() => vi.unstubAllGlobals());

  // A film as the scene sees it.
  const fakeFilm = (more = {}) => ({ state: "wait", needsTap: false, playMs: null, play: vi.fn(), draw: vi.fn(), gesture: vi.fn(), hide: vi.fn(), close: vi.fn(), tick() { return this.state; }, ...more });
  const open = (film, options = {}) => {
    const asked = [];
    const screen = openScreen(new StoryIntroScene({ film: (o) => { asked.push(o); return film; } }), { payload: { next: { scene: "versus", payload: { story: 1 } } }, ...options });
    return { ...screen, asked };
  };

  it("opens the film on entering, starts it with the first frame and draws it under SKIP", () => {
    const film = fakeFilm();
    const { s, texts, asked } = open(film);
    expect(asked).toEqual([{ calm: false }]);
    expect(film.play).not.toHaveBeenCalled();
    const words = texts();
    expect(film.play).toHaveBeenCalledTimes(1);
    expect(film.draw).toHaveBeenCalledWith(expect.anything(), s.width, s.height);
    expect(words).toEqual(["SKIP"]); // the film has its own captions
  });

  it("opens the calm film with REDUCE FLASHING", () => {
    const asked = [];
    const scene = new StoryIntroScene({ film: (o) => { asked.push(o); return null; } });
    const { s } = openScreen(scene);
    const game = s.game;
    s.onExit();
    saveSettings({ reduceFlashing: true });
    s.onEnter(game, { payload: {} });
    saveSettings({ reduceFlashing: false });
    expect(asked).toEqual([{ calm: false }, { calm: true }]);
  });

  it("says TAP FOR SOUND while the film plays without it, for a few seconds", () => {
    const film = fakeFilm({ state: "play", needsTap: true, playMs: performance.now() });
    const { texts } = open(film);
    expect(texts()).toContain("TAP FOR SOUND");
    film.needsTap = false;
    expect(texts()).not.toContain("TAP FOR SOUND");
    film.needsTap = true;
    later(FILM.hintMs + 100);
    expect(texts()).not.toContain("TAP FOR SOUND");
  });

  it("stops the game's music once the film plays, and goes on when the film has ended, once", () => {
    const film = fakeFilm();
    const { s, went } = open(film);
    s.game.musicManager = { stop: vi.fn() };
    s.update(1 / 60);
    expect(s.game.musicManager.stop).not.toHaveBeenCalled();
    film.state = "play";
    s.update(1 / 60);
    s.update(1 / 60);
    expect(s.game.musicManager.stop).toHaveBeenCalledTimes(1);
    later(13000); // the twelve seconds of the drawn intro do not end the film
    s.update(1 / 60);
    expect(went).toEqual([]);
    film.state = "ended";
    s.update(1 / 60);
    s.update(1 / 60);
    expect(went).toEqual([["versus", { story: 1 }]]);
  });

  it("plays the drawn intro from its start when the film fails", () => {
    const film = fakeFilm();
    const { s, texts, went } = open(film);
    texts();
    later(4000);
    film.state = "failed";
    s.update(1 / 60);
    expect(film.close).toHaveBeenCalledTimes(1);
    expect(s.film).toBe(null);
    const words = texts();
    expect(words).toContain(INTRO_CAPTIONS[0].text); // its first beat, not the one four seconds in
    expect(words).toContain("SKIP");
    later(11000);
    s.update(1 / 60);
    expect(went).toEqual([]);
    later(1200);
    s.update(1 / 60);
    expect(went.map(([n]) => n)).toEqual(["versus"]);
  });

  it("SKIP leaves the film, and leaving closes it", () => {
    const film = fakeFilm({ state: "play" });
    const { s, tap, texts, went } = open(film);
    texts();
    tap("skip");
    expect(went).toEqual([["versus", { story: 1 }]]);
    s.onExit();
    expect(film.close).toHaveBeenCalledTimes(1);
    expect(s.film).toBe(null);
  });

  it("hears a touch and a key in the event itself, and the page going to the background; all three go with the screen", () => {
    const film = fakeFilm({ state: "play" });
    const { s } = open(film);
    const win = new Map();
    const doc = new Map();
    vi.stubGlobal("window", { addEventListener: (n, f) => win.set(n, f), removeEventListener: (n, f) => win.get(n) === f && win.delete(n) });
    vi.stubGlobal("document", { hidden: false, getElementById: () => null, createElement: () => ({}), addEventListener: (n, f) => doc.set(n, f), removeEventListener: (n, f) => doc.get(n) === f && doc.delete(n) });
    const game = s.game;
    s.onExit();
    s.onEnter(game, { payload: {} });
    win.get("pointerdown")({});
    expect(film.gesture).toHaveBeenCalledTimes(1);
    win.get("keydown")({ code: "KeyA" });
    expect(film.gesture).toHaveBeenCalledTimes(2);
    document.hidden = true;
    doc.get("visibilitychange")();
    expect(film.hide).toHaveBeenLastCalledWith(true);
    document.hidden = false;
    doc.get("visibilitychange")();
    expect(film.hide).toHaveBeenLastCalledWith(false);
    s.onExit();
    expect([win.size, doc.size]).toEqual([0, 0]);
  });

  it("can be seen again: every visit opens the film anew", () => {
    const films = [];
    const scene = new StoryIntroScene({ film: () => { films.push(fakeFilm()); return films.at(-1); } });
    const { s } = openScreen(scene);
    const game = s.game;
    s.onExit();
    s.onEnter(game, { payload: {} });
    expect(films).toHaveLength(2);
    expect(films[0].close).toHaveBeenCalledTimes(1);
    expect(films[1].close).not.toHaveBeenCalled();
  });

  it("opens no film where none can play (no video in the page), and none for a rehearsal", () => {
    vi.stubGlobal("document", undefined);
    expect(openFilm()).toBe(null);
    vi.stubGlobal("document", { createElement: () => ({ getContext: () => ({}) }) }); // a page whose video cannot play
    expect(openFilm()).toBe(null);
    vi.stubGlobal("document", { createElement: () => ({ play() {}, canPlayType: () => "" }) }); // no H.264
    expect(openFilm()).toBe(null);
    const opened = [];
    const scene = new StoryIntroScene({ film: (o) => { opened.push(o); return null; } });
    scene.setUp(undefined); // what ScreenBase.rehearse does
    expect(opened).toEqual([]);
    expect(scene.film).toBe(null);
  });
});
