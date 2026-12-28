import { getSettings } from "../config/settings.js";
import { FILM } from "../theme/storyTokens.js";

// The intro film in the game: one video file (public/film/), drawn into the game's own canvas by the intro scene, so
// SKIP, the travel to the match and the size of the screen stay the game's.
//   To put another cut of the film in: replace the file. Only when its timing changed, change FILM.stills
//   (theme/storyTokens.js) as well. How the file is made: scripts/film/blender/README.md.
//   No picture after FILM.waitMs, or a browser that cannot play it: the scene plays the drawn intro instead.
//   REDUCE FLASHING: the film is shown as still pictures (FILM.stills) that fade into each other; its sound plays on.
//   Sound: where a browser lets a film start by itself only without sound, it starts so, and the first touch or key
//   turns the sound on (`needsTap` until then).

const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
const unit = (v) => Math.min(1, Math.max(0, v));

export const filmUrl = (file = FILM.file) => `${import.meta.env?.BASE_URL ?? "/"}${file}`;

// Where the film stands in a view (CSS px): whole and centred, with black beside it where the view has another shape.
export function filmBox(width, height, aspect = FILM.aspect) {
  const w = Math.min(width, height * aspect);
  const h = w / aspect;
  return { x: (width - w) / 2, y: (height - h) / 2, w, h };
}

// How loud the film is. Its music and its sounds are one track, so it follows the louder of the two the player kept on.
export function filmSound(settings = getSettings()) {
  const level = (on, volume) => (on === false ? 0 : unit(Number(volume ?? 1) || 0));
  const volume = Math.max(level(settings?.soundEnabled, settings?.sfxVolume), level(settings?.musicEnabled, settings?.musicVolume));
  return { muted: volume <= 0, volume };
}

// REDUCE FLASHING: the still that shows `seconds` into the film, as an index into `stills` (-1 before the first).
export function stillAt(seconds, stills = FILM.stills) {
  let i = -1;
  while (i + 1 < stills.length && seconds >= stills[i + 1]) i += 1;
  return i;
}

const pageCanvas = (width, height) => Object.assign(document.createElement("canvas"), { width, height });

export class FilmPlayer {
  // video: a <video> element (never put in the page: its pictures are drawn into the game's canvas).
  constructor(video, { calm = false, url = filmUrl(), sound = filmSound(), now = nowMs, makeCanvas = pageCanvas, stills = FILM.stills } = {}) {
    Object.assign(this, { video, calm, url, sound, now, makeCanvas, stills });
    this.state = "wait"; // wait: no picture yet. play. ended. failed: it never showed a picture
    this.needsTap = false; // it plays without sound until the first touch or key
    this.closed = false;
    this.hidden = false; // the page is in the background
    this.askedMs = null; // when play() was asked: the wait for the first picture counts from here
    this.playMs = null; // when the first picture showed
    this.broke = false;
    this.lastTime = 0; // the watchdog: where the film stood, and since when
    this.movedMs = 0;
    this.stillIndex = -1; // REDUCE FLASHING: the still on top, the one under it while it fades in, and a spare canvas
    this.stillMs = 0;
    this.top = this.under = this.spare = null;
    this.onError = () => { this.broke = true; };
  }

  // Starts loading. Nothing plays yet.
  open() {
    const v = this.video;
    v.preload = "auto";
    v.loop = false;
    v.playsInline = true;
    v.setAttribute?.("playsinline", "");
    v.disablePictureInPicture = true;
    v.muted = this.sound.muted;
    v.volume = this.sound.volume;
    v.addEventListener?.("error", this.onError);
    v.src = this.url;
    return this;
  }

  // Starts the film, once: the scene calls it with its first frame.
  play() {
    if (this.askedMs != null || this.closed) return;
    this.askedMs = this.now();
    this.ask();
  }

  ask() {
    let asked;
    try {
      asked = this.video.play();
    } catch {
      this.broke = true;
      return;
    }
    asked?.then?.(undefined, (error) => {
      if (this.closed || error?.name === "AbortError") return; // a pause came first (the page went to the background)
      if (error?.name === "NotAllowedError" && !this.video.muted) {
        this.video.muted = true; // this browser starts a film by itself only without sound
        this.needsTap = true;
        this.ask();
      } else this.broke = true;
    });
  }

  // A touch or a key, called inside its event: the sound comes on if the browser held it back. True when it did.
  gesture() {
    if (!this.needsTap || this.closed) return false;
    this.needsTap = false;
    this.video.muted = false;
    if (this.video.paused && !this.hidden) this.ask();
    return true;
  }

  // The page went to the background (true) or came back: the film waits there, sound and all. The game draws no frame
  // while it is hidden, so tick() never saw that time pass: both waits (first picture, watchdog) count anew from here.
  hide(hidden) {
    this.hidden = Boolean(hidden);
    if (this.closed || this.askedMs == null) return;
    if (this.hidden) this.video.pause();
    else if (!this.video.ended) {
      this.askedMs = this.movedMs = this.now();
      this.ask();
    }
  }

  // Once a frame: "wait", "play", "ended" or "failed". A film that breaks or stands still after it has shown a picture
  // has ended; one that never shows a picture has failed.
  tick() {
    if (this.closed || this.state === "ended" || this.state === "failed") return this.state;
    const v = this.video;
    const now = this.now();
    if (this.state === "wait") {
      if (this.broke) this.state = "failed";
      else if (v.readyState >= 2 && !v.paused && v.currentTime > 0) {
        this.state = "play";
        this.playMs = this.movedMs = now;
        this.lastTime = v.currentTime;
      } else if (this.askedMs != null && !this.hidden && now - this.askedMs > FILM.waitMs) this.state = "failed";
      return this.state;
    }
    if (this.broke || v.ended || (Number.isFinite(v.duration) && v.currentTime >= v.duration - 0.05)) this.state = "ended";
    else if (v.currentTime !== this.lastTime || this.hidden) {
      this.lastTime = v.currentTime;
      this.movedMs = now;
    } else if (now - this.movedMs > FILM.stallMs) this.state = "ended";
    return this.state;
  }

  // The film's picture into a view of width x height (CSS px). False while there is none yet (the view stays black).
  draw(ctx, width, height) {
    const v = this.video;
    if (this.closed) return false;
    const box = filmBox(width, height, v.videoWidth > 0 && v.videoHeight > 0 ? v.videoWidth / v.videoHeight : FILM.aspect);
    if (!this.calm) {
      if (!(v.readyState >= 2)) return false;
      ctx.drawImage(v, box.x, box.y, box.w, box.h);
      return true;
    }
    // REDUCE FLASHING. The film runs on unseen; when it reaches the next of FILM.stills, that picture is kept and
    // fades in over the one before. What lies between two stills (a flash, a white frame, a shake) is never drawn.
    const now = this.now();
    const index = stillAt(v.currentTime, this.stills);
    if (index > this.stillIndex && v.readyState >= 2) {
      const next = this.spare ?? this.makeCanvas(v.videoWidth || FILM.width, v.videoHeight || FILM.height);
      next.getContext("2d").drawImage(v, 0, 0, next.width, next.height);
      this.spare = this.under;
      this.under = this.top;
      this.top = next;
      this.stillIndex = index;
      this.stillMs = now;
    }
    if (!this.top) return false;
    const k = unit((now - this.stillMs) / FILM.stillFadeMs);
    if (this.under && k < 1) ctx.drawImage(this.under, box.x, box.y, box.w, box.h);
    ctx.save();
    ctx.globalAlpha = k * k * (3 - 2 * k);
    ctx.drawImage(this.top, box.x, box.y, box.w, box.h);
    ctx.restore();
    return true;
  }

  // The scene is left: the film stops and gives its memory back.
  close() {
    if (this.closed) return;
    this.closed = true;
    const v = this.video;
    v.removeEventListener?.("error", this.onError);
    try {
      v.pause();
      v.removeAttribute?.("src");
      v.load?.();
    } catch {
      // a video that is already gone
    }
    this.top = this.under = this.spare = null;
  }
}

// The film for one visit of the intro, loading. Null where a film cannot play at all (no page, no video, no H.264):
// the drawn intro plays there from the start.
export function openFilm(options = {}) {
  if (typeof document === "undefined") return null;
  const video = document.createElement("video");
  if (typeof video?.play !== "function" || !video.canPlayType?.("video/mp4")) return null;
  return new FilmPlayer(video, options).open();
}
