// The mint dots on the tiles of a page (harness/design/lobby.md 2, "Marks"): a new thing is seen when its own tile was on
// screen for MOTION.seenMs with no travel running. Then its key goes into the save, and its dot fades.
// A scene calls open(progress) when it is entered, look(keys, now, travelling) once in every frame, and draw() on each tile.

import { newLeaves } from "../config/marks.js";
import { EASE, MOTION } from "../theme/tokens.js";
import { barParts } from "./topBar.js";
import { newDot } from "./lobbyParts.js";
import { put } from "./sprites.js";
import { tween } from "./motion.js";

export class TileMarks {
  constructor() {
    this.open(null);
  }

  // progress: the save of this visit. What is new in it says NEW until the page is left.
  open(progress) {
    this.fresh = new Set(progress ? newLeaves(progress) : []);
    this.since = new Map(); // key -> ms at which its tile came on screen
    this.seen = new Map(); // key -> ms at which it counted as seen
  }

  has(key) {
    return this.fresh.has(key);
  }

  // keys: the tiles on the screen in this frame. A tile that leaves starts again. It returns the keys seen just now.
  look(keys, now, travelling = false) {
    const shown = new Set(travelling ? [] : keys);
    for (const key of this.since.keys()) if (!shown.has(key)) this.since.delete(key);
    const done = [];
    for (const key of shown) {
      if (!this.fresh.has(key) || this.seen.has(key)) continue;
      if (!this.since.has(key)) this.since.set(key, now);
      if (now - this.since.get(key) < MOTION.seenMs) continue;
      this.seen.set(key, now);
      done.push(key);
    }
    return done;
  }

  // How much of the dot of a tile shows, 0..1. calm: REDUCE FLASHING, it goes at once.
  alpha(key, now, calm = false) {
    if (!this.fresh.has(key)) return 0;
    const at = this.seen.get(key);
    if (at === undefined) return 1;
    return calm ? 0 : 1 - tween(now, at, MOTION.releaseMs, EASE.outQuad);
  }

  // The dot with its middle at x, y.
  draw(ctx, px, key, x, y, now, calm) {
    const k = this.alpha(key, now, calm);
    const dot = k > 0 && newDot(barParts(px), px);
    if (!dot) return;
    ctx.save();
    ctx.globalAlpha *= k;
    put(ctx, dot, x - dot.w / 2, y - dot.h / 2);
    ctx.restore();
  }
}
