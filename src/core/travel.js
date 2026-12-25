// Travel between menu places without black (harness/design/lobby.md 5). Game.travel copies the frame on screen onto the
// curtain, a third canvas over the game canvas and the hero canvas, switches the scene, and cuts the copy away in
// place while the new scene draws live underneath. Nothing live is drawn through a scale.
// The first part is pure: the kinds, their times and curves (tokens), and where the edge of a circle is at a moment.
// The Curtain is the only DOM part; it takes the document as an argument and touches nothing at import.

import { COLORS, EASE, MOTION } from "../theme/tokens.js";

export const FRAME_MS = 1000 / 60;
// A frame that comes later than this is a stop of the picture. A move waits for it and goes on from where it was.
export const LATE_MS = FRAME_MS * 2;
// The first drawing of a place can stop the picture two or three frames after it was asked for. A place that was never
// drawn (ScreenBase.drawn is false) stays under the whole copy until COLD_FRAMES frames came on time one after the
// other, COLD_MS at most.
export const COLD_FRAMES = 4;
export const COLD_MS = 300;

// How long each kind takes and its curve. The radius of a circle must never turn back: no curve that passes 1.
// A circle takes outQuad: it moves from its first frame (11 % of the way), each step is smaller than the one before,
// and it comes to rest on the control. A steeper curve crosses a fifth to a half of the screen in that first frame
// and reads as a cut; a curve with a slow start reads as a wait (filmed at 844x390, 60 frames a second).
// The same goes for an iris: with inCubic nothing was dark for its first six frames.
export const ECHO_MS = 350; // after a place or a card opened: the second tap of a double tap does nothing there (Game.guardTap)
export const ECHO_RIM = 8; // design px around the control of the first tap: a thumb does not land twice on one spot. Less than the gap to the next control
export const TRAVEL = Object.freeze({
  open: { ms: MOTION.travelMs, ease: EASE.outQuad },
  close: { ms: MOTION.travelBackMs, ease: EASE.outQuad },
  slide: { ms: MOTION.slideMs, ease: EASE.outQuad },
  iris: { ms: MOTION.irisMs, ease: EASE.outQuad },
  calm: { ms: MOTION.fadeMs, ease: EASE.outQuad },
});
// The part of an iris after which the lit hero goes dark too: when the circle is about as large as the hero. Earlier
// the hero is see-through in a circle that is still wide (filmed with 0.6).
export const IRIS_HERO_FROM = 0.85;

const clamp01 = (t) => Math.min(1, Math.max(0, Number(t) || 0));
const isPoint = (o) => Boolean(o) && Number.isFinite(o.x) && Number.isFinite(o.y);

// What a travel that was asked for as `kind` becomes: "open" | "close" | "slide" | "iris" | "calm" | "fade".
// calm: REDUCE FLASHING is on. curtain: there is one. to: the scene it leads to. origin: where an open starts.
// "fade" is the plain switch (today's fade from black). "calm" is a short cross-fade from the copy, also into a match.
// A carry runs as an open (to the hero page) or a close (from it) until the hero hops by itself.
// A close finds its origin after the switch (Game.beginTravel); without one it is calm too.
export function resolveKind(kind, { calm = false, curtain = true, to, origin } = {}) {
  const k = kind === "carry" ? (to === "workshop" ? "open" : "close") : kind;
  if (k === "iris") return !calm ? "iris" : curtain ? "calm" : "fade";
  if (k !== "open" && k !== "close" && k !== "slide") return "fade";
  if (!curtain) return "fade";
  if (calm) return "calm";
  if (k === "open" && !isPoint(origin)) return "calm";
  return k;
}

// From the point o to the farthest corner of a view of w x h, CSS px.
export function reach(o, w, h) {
  return Math.hypot(Math.max(o.x, w - o.x), Math.max(o.y, h - o.y));
}

// The radius of the circle of an open or a close at t (0..1), CSS px. open: from o.r (the touched control) out to
// the farthest corner. close: from the farthest corner down to 0. from: the radius it starts at, when it takes over
// the circle of the travel before it.
export function circleAt(kind, t, o, w, h, from = null) {
  const far = reach(o, w, h);
  const k = TRAVEL[kind === "close" ? "close" : "open"].ease(clamp01(t));
  if (kind === "close") return Math.max(0, from ?? far) * (1 - k);
  const start = Math.min(far, Math.max(0, from ?? o.r ?? 0));
  return start + (far - start) * k;
}

// A slide at t: the old page has moved dx CSS px (whole device px) to the side `dir` and shows with `alpha`.
export function slideAt(t, dir = 1, dpr = 1) {
  const k = TRAVEL.slide.ease(clamp01(t));
  const px = Math.max(1e-6, Number(dpr) || 1);
  return { dx: Math.round(MOTION.slidePx * (dir < 0 ? -1 : 1) * k * px) / px, alpha: 1 - k };
}

// The calm cross-fade at t: the alpha of the copy.
export function calmAt(t) {
  return 1 - TRAVEL.calm.ease(clamp01(t));
}

// An iris at t: the radius of the lit circle, and how lit the hero still is (1 until IRIS_HERO_FROM, then down to 0).
export function irisAt(t, o, w, h) {
  const u = clamp01(t);
  return { r: reach(o, w, h) * (1 - TRAVEL.iris.ease(u)), hero: u <= IRIS_HERO_FROM ? 1 : 1 - (u - IRIS_HERO_FROM) / (1 - IRIS_HERO_FROM) };
}

// Ms after the start of an open or a close at which the edge of its circle passes the point p (CSS px). 0 for a
// point the circle covers from the start (open) or never held (close).
export function passMs(kind, o, p, w, h, from = null) {
  const k = kind === "close" ? "close" : "open";
  const d = Math.hypot(p.x - o.x, p.y - o.y);
  const past = (t) => (k === "open" ? circleAt(k, t, o, w, h, from) >= d : circleAt(k, t, o, w, h, from) <= d);
  if (past(0)) return 0;
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 40; i += 1) {
    const mid = (lo + hi) / 2;
    if (past(mid)) hi = mid;
    else lo = mid;
  }
  return hi * TRAVEL[k].ms;
}

// A rect of the design box as the origin of a travel: its middle and half its short side, in CSS px.
// transform: { scale, offsetX, offsetY } of the screen. Undefined without a rect.
export function originFrom(rect, transform) {
  if (!rect || !transform || ![rect.x, rect.y, rect.width, rect.height].every(Number.isFinite)) return undefined;
  const { scale, offsetX, offsetY } = transform;
  return { x: offsetX + (rect.x + rect.width / 2) * scale, y: offsetY + (rect.y + rect.height / 2) * scale, r: (Math.min(rect.width, rect.height) / 2) * scale };
}

// The same two origins (a travel that goes back the way the last one came).
export function sameOrigin(a, b) {
  return isPoint(a) && isPoint(b) && Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1;
}

// ---------- the curtain ----------
// One canvas in a holder that clips it, over the hero canvas. It takes no input and is not displayed at rest.
export class Curtain {
  // doc: the document. gameCanvas: the 2D canvas of the game. heroId: the id of the hero canvas; the holder goes
  // right after it. ok is false when the curtain cannot be made; Game.travel is a plain switch then.
  constructor(doc, gameCanvas, heroId = "hero-canvas") {
    this.ok = false;
    this.shown = false;
    this.css = { width: -1, height: -1 };
    this.box = null; // the holder's rect as written
    this.placed = { dx: 0, alpha: 1 };
    try {
      if (typeof doc?.createElement !== "function") return;
      const holder = doc.createElement("div");
      const canvas = doc.createElement("canvas");
      const ctx = canvas?.getContext?.("2d");
      const hero = doc.getElementById?.(heroId) ?? null;
      const parent = hero?.parentNode ?? gameCanvas?.parentNode ?? doc.body;
      if (!ctx || !holder?.style || !canvas.style || typeof parent?.insertBefore !== "function") return;
      holder.id = "travel-curtain";
      Object.assign(holder.style, { position: "fixed", left: "0px", top: "0px", width: "0px", height: "0px", overflow: "hidden", pointerEvents: "none", display: "none" });
      Object.assign(canvas.style, { position: "absolute", left: "0px", top: "0px", display: "block" });
      holder.appendChild(canvas);
      parent.insertBefore(holder, (hero ?? gameCanvas)?.nextSibling ?? null);
      Object.assign(this, { holder, canvas, ctx, ok: true });
    } catch {
      this.ok = false;
    }
  }

  // Backing size as the game canvas, CSS size as the view. True when the canvas was made new (and so is empty).
  #fit(game, width, height) {
    const { canvas, css } = this;
    let fresh = false;
    if (canvas.width !== game.width || canvas.height !== game.height) {
      canvas.width = game.width;
      canvas.height = game.height;
      fresh = true;
    }
    if (css.width !== width || css.height !== height) {
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      this.css = { width, height };
    }
    return fresh;
  }

  // The holder shows this rect of the view (CSS px); the canvas keeps its place on the screen.
  #frame(region, width, height) {
    const r = region ?? { x: 0, y: 0, width, height };
    const b = this.box;
    if (b && b.x === r.x && b.y === r.y && b.width === r.width && b.height === r.height) return;
    this.box = { x: r.x, y: r.y, width: r.width, height: r.height };
    Object.assign(this.holder.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.width}px`, height: `${r.height}px` });
    Object.assign(this.canvas.style, { left: `${-r.x}px`, top: `${-r.y}px` });
  }

  #show() {
    if (this.shown) return;
    this.shown = true;
    this.holder.style.display = "block";
  }

  // Copies what is on screen: the game canvas, and over it the hero canvas (null: no hero was drawn) with the
  // opacity it shows with. Both 1:1, never stretched. Call it in the task that drew them: the hero canvas keeps its
  // pixels only until the task ends. keep: the copy goes under what is left of the copy before it.
  // width, height: the view in CSS px. region: only this rect of the view shows (a slide of one part of a page).
  // spare: a rect of it that stays live, because it is the same on both pages (PLAY); right and under it nothing shows.
  capture({ game, hero = null, heroAlpha = 1, keep = false, region = null, spare = null, width, height }) {
    const { ctx } = this;
    const fresh = this.#fit(game, width, height);
    const under = keep && !fresh && this.shown;
    this.#frame(region, width, height);
    this.place({});
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    if (under) {
      ctx.globalCompositeOperation = "destination-over";
      if (hero) {
        ctx.globalAlpha = heroAlpha;
        ctx.drawImage(hero, 0, 0);
        ctx.globalAlpha = 1;
      }
      ctx.drawImage(game, 0, 0);
    } else {
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.drawImage(game, 0, 0);
      if (hero) {
        ctx.globalAlpha = heroAlpha;
        ctx.drawImage(hero, 0, 0);
        ctx.globalAlpha = 1;
      }
    }
    ctx.globalCompositeOperation = "source-over";
    if (spare) {
      const k = this.canvas.width / width;
      const [x, y] = [Math.floor(spare.x * k), Math.floor(spare.y * k)];
      ctx.clearRect(x, y, this.canvas.width - x, this.canvas.height - y);
    }
    this.#show();
  }

  // An empty curtain over the whole view, shown: the dark of an iris is painted on it (shade).
  blank({ game, width, height }) {
    this.#fit(game, width, height);
    this.#frame(null, width, height);
    this.place({});
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.globalAlpha = 1;
    this.ctx.globalCompositeOperation = "source-over";
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.#show();
  }

  // Cuts the copy away: inside the circle (open), or everywhere outside it (close). o and r in CSS px.
  cut(kind, r, o, dpr = 1) {
    const { ctx, canvas } = this;
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = COLORS.bg; // any opaque colour: only its alpha counts
    ctx.beginPath();
    if (kind === "close") ctx.rect(0, 0, canvas.width, canvas.height);
    ctx.arc(o.x * dpr, o.y * dpr, Math.max(0, r) * dpr, 0, Math.PI * 2);
    if (kind === "close") ctx.fill("evenodd");
    else ctx.fill();
    ctx.globalCompositeOperation = "source-over";
  }

  // Paints `color` everywhere outside the circle (an iris that closes over the heroes too).
  shade(color, r, o, dpr = 1) {
    const { ctx, canvas } = this;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.rect(0, 0, canvas.width, canvas.height);
    ctx.arc(o.x * dpr, o.y * dpr, Math.max(0, r) * dpr, 0, Math.PI * 2);
    ctx.fill("evenodd");
  }

  // Where the copy lies and how much of it shows. A style is written only when its value changes.
  place({ dx = 0, alpha = 1 }) {
    const p = this.placed;
    if (p.dx !== dx) {
      p.dx = dx;
      this.canvas.style.transform = dx ? `translate(${dx}px, 0px)` : "";
    }
    if (p.alpha !== alpha) {
      p.alpha = alpha;
      this.holder.style.opacity = alpha >= 1 ? "" : String(Math.max(0, Math.round(alpha * 1000) / 1000));
    }
  }

  hide() {
    if (!this.shown) return;
    this.shown = false;
    this.holder.style.display = "none";
    this.place({});
  }

  // Gives the memory of the copy back (a match starts, the page is hidden).
  release() {
    if (!this.ok) return;
    this.hide();
    if (this.canvas.width !== 1 || this.canvas.height !== 1) {
      this.canvas.width = 1;
      this.canvas.height = 1;
    }
  }
}
