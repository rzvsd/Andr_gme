// The big pictures of the menu places (the hall, the workshop, the sea and its islands), painted once per size of the
// screen and kept across scenes under a byte budget (harness/design/lobby.md 5). While the lobby rests they are
// painted ahead, one per slot, so the first frame of a place is cheap. No DOM: a picture is whatever `build` gives
// (a canvas), counted as width x height x 4 bytes.

const BUDGET_BYTES = 32 * 1024 * 1024;
export const WARM_GAP_MS = 700; // nothing is done ahead sooner than this after a scene was entered or painted itself
export const NEXT_GAP_MS = 300; // the pause between two pieces of work ahead: a piece can stop the picture for 50 to 150 ms
const bytesOf = (picture) => Math.max(0, Number(picture?.width) || 0) * Math.max(0, Number(picture?.height) || 0) * 4;
const clockMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export class PlaceCache {
  constructor({ bytes = BUDGET_BYTES } = {}) {
    this.limit = bytes;
    this.map = new Map(); // key -> picture, the last used at the end
    this.bytes = 0;
    this.paintedMs = Number.NEGATIVE_INFINITY; // when the last picture was painted
    this.aheadMs = Number.NEGATIVE_INFINITY; // when the last piece of work ahead was done
  }

  has(key) {
    return this.map.has(key);
  }

  // The picture under `key`: the kept one, or `build()` (kept when it gives one). Over the budget the pictures used
  // longest ago go first, never the one taken now. now: for the pause before the next paint ahead.
  take(key, build, now = clockMs()) {
    let picture = this.map.get(key);
    if (picture) {
      this.map.delete(key);
      this.map.set(key, picture);
      return picture;
    }
    picture = build();
    if (!picture) return null;
    this.paintedMs = now;
    this.map.set(key, picture);
    this.bytes += bytesOf(picture);
    while (this.bytes > this.limit && this.map.size > 1) this.drop(this.map.keys().next().value);
    return picture;
  }

  drop(key) {
    if (!this.map.has(key)) return;
    this.bytes -= bytesOf(this.map.get(key));
    this.map.delete(key);
  }

  clear() {
    this.map.clear();
    this.bytes = 0;
  }
}

export const placeCache = new PlaceCache();

// ---------- work ahead ----------
// What is wanted ahead, in order: { key, build } is a picture for the place cache; { key, work } is other work (a
// still of a hero), which answers "done" (it used the slot), "wait" (not ready yet: it stays listed and the next one
// may go) or "none" (nothing was left to do).
const wanted = new Map();

// Lists the work ahead, first what is needed soonest. It replaces the list before it (the keys name the size of the
// screen, so an old list is for another size).
export function wantAhead(entries) {
  wanted.clear();
  for (const entry of entries) if (entry.work || !placeCache.has(entry.key)) wanted.set(entry.key, entry);
}

// The pause starts again: a scene was entered and paints its own first frames.
export function restAhead(now = clockMs()) {
  placeCache.paintedMs = Math.max(placeCache.paintedMs, now);
}

// Does one listed piece of work when no scene painted for WARM_GAP_MS and the last piece is NEXT_GAP_MS old: a player
// opens a place in the first seconds, and what it needs should be there by then. True when it did. A job of Game.idleWork:
// the lobby calls it on frames where it is at rest.
export function warmOne(now = clockMs()) {
  if (now - placeCache.paintedMs < WARM_GAP_MS || now - placeCache.aheadMs < NEXT_GAP_MS) return false;
  for (const [key, entry] of wanted) {
    if (entry.work) {
      const answer = entry.work();
      if (answer === "wait") continue;
      wanted.delete(key);
      if (answer === "none") continue;
    } else {
      wanted.delete(key);
      if (placeCache.has(key)) continue;
      const before = placeCache.paintedMs;
      placeCache.take(key, entry.build, now);
      placeCache.paintedMs = before; // this was no scene
    }
    placeCache.aheadMs = now; // one piece of work per slot, also when a build gave nothing
    return true;
  }
  return false;
}

export const aheadCount = () => wanted.size;

// ---------- what the menus share ----------
// A travel is on screen (the kit sets it every frame from Game.travelling): no still is made meanwhile
// (ui/lanternCard.js).
export const busy = { travel: false };

// What the menus keep only for themselves is given back when a match starts and when the size of the screen changes.
const leavers = new Set();
export function whenMenusEnd(fn) {
  leavers.add(fn);
}
export function menusEnd() {
  busy.travel = false;
  for (const fn of leavers) fn();
}
