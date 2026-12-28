// Play counts (T-400, A-400): one line for each match, so that we learn on which level players lose or stop. A count says
// what was played and how it went, never who played: no name, no id of a person, a phone or a visit, no clock time. The
// fields below are all there is; docs/PRIVACY.md names the same ones.
// Counts wait in a queue on the phone and go out together after a match. With no COUNT_SERVER nothing leaves the phone.
// The switch is in Settings, PRIVACY (settings.js `playCounts`): off empties the queue and adds nothing more.

import { Capacitor } from "@capacitor/core";
import { load, save } from "../utils/storage.js";
import { getSettings, savedSetting } from "./settings.js";
import { LEVEL_MAX, LINK_RULES } from "./levels.js";
import { OWNER_BUILD } from "./owner.js";

// Where the counts go: the address of our server (T-401, server/play-counts/README.md), or "" for none: then all stays on
// the phone. The privacy text of the game follows it (SettingsScene.js). Change it only together with docs/PRIVACY.md and
// docs/STORE.md.
// The owner's build (owner.js) sends none: the counts are about the players.
export const COUNT_SERVER = OWNER_BUILD ? "" : "https://play-counts.blind-duel.workers.dev/add";

export const COUNT_FIELDS = Object.freeze(["level", "result", "seconds", "hero", "version", "platform"]);
export const COUNT_MATCHES = Object.freeze(["duel", "daily", "friend", "event"]); // `level` of a match that is no level of the ladder
export const COUNT_RESULTS = Object.freeze(["win", "loss", "quit"]);
export const QUEUE_MAX = 200; // a phone that never gets through keeps its last ones
const SECONDS_MAX = 3600;
const STORAGE_KEY = "playCounts";
const SEND_TIMEOUT_MS = 10000;
const MATCH_LOCK = "blind-duel-match"; // a page of the game holds it while a match runs; it goes with the page

// The game version and the rules of its levels: a level is only comparable under the same rules.
const VERSION = `${typeof __APP_VERSION__ === "string" ? __APP_VERSION__ : "dev"} r${LINK_RULES}`;

const wholeSeconds = (s) => Math.min(SECONDS_MAX, Math.max(0, Math.round(Number(s) || 0)));

// A count holds the six fields and nothing else, whatever a save or a caller holds. Null when it is no count.
function cleanCount(c) {
  const level = Number.isInteger(c?.level) ? c.level >= 1 && c.level <= LEVEL_MAX : COUNT_MATCHES.includes(c?.level);
  const text = (v, shape) => typeof v === "string" && shape.test(v);
  if (!level || !COUNT_RESULTS.includes(c.result) || !text(c.hero, /^[a-z0-9-]{1,24}$/) || !text(c.version, /^[\w. -]{1,24}$/)) return null;
  return { level: c.level, result: c.result, seconds: wholeSeconds(c.seconds), hero: c.hero, version: c.version, platform: c.platform === "app" ? "app" : "web" };
}

async function postCounts(server, counts) {
  const answer = await fetch(server, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(counts),
    keepalive: true, // the player may leave the game right after a match
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal: globalThis.AbortSignal?.timeout?.(SEND_TIMEOUT_MS),
  });
  return answer.ok;
}

export function createPlayCounts({ server = COUNT_SERVER, isOn = () => getSettings().playCounts && savedSetting("playCounts"), post = postCounts, locks = globalThis.navigator?.locks } = {}) {
  let state = null; // { queue: [count], open: the match that runs, as a count, or null }
  let secondsNow = null; // the clock of the match that runs
  let letGo = null; // lets the lock of the match go
  let sending = false;
  let stopped = false; // switched off on this visit, also when the phone refused to save the switch
  const counting = () => !stopped && isOn();

  function read() {
    if (state) return;
    const saved = load(STORAGE_KEY, null);
    // Counts made while the game said that all stays on the phone are never sent.
    const usable = saved && typeof saved === "object" && (saved.server || !server);
    const queue = usable && Array.isArray(saved.queue) ? saved.queue : [];
    state = { queue: queue.map(cleanCount).filter(Boolean), open: usable ? cleanCount(saved.open) : null };
  }
  const write = () => save(STORAGE_KEY, { server: Boolean(server), ...state });

  function add(count) {
    const clean = cleanCount(count);
    if (clean) state.queue = [...state.queue, clean].slice(-QUEUE_MAX);
  }

  // The web game can be open in two tabs, and they share what is saved. A browser without locks counts as one tab.
  function hold() {
    if (letGo || !locks) return;
    const over = new Promise((done) => { letGo = done; });
    Promise.resolve(locks.request(MATCH_LOCK, { mode: "shared" }, () => over)).catch(() => {});
  }
  function matchOver() {
    state.open = null;
    secondsNow = null;
    letGo?.();
    letGo = null;
  }
  async function runsElsewhere() {
    try {
      const { held } = (await locks?.query()) ?? {};
      return Boolean(held?.some((lock) => lock.name === MATCH_LOCK));
    } catch {
      return false;
    }
  }

  function clear() {
    state = { queue: [], open: null };
    matchOver();
    write();
  }

  // Sends what waits. Never throws and never makes the caller wait; what did not arrive goes with the next match.
  async function flush() {
    if (!server || sending || !counting() || globalThis.navigator?.onLine === false) return;
    read();
    const batch = state.queue;
    if (!batch.length) return;
    sending = true;
    try {
      if (await post(server, batch)) {
        state.queue = state.queue.filter((c) => !batch.includes(c));
        write();
      }
    } catch {
      // no network, or no answer in time
    } finally {
      sending = false;
    }
  }

  return {
    // A match starts. clock gives its seconds so far. It is on the phone as a quit from now on: most players who stop
    // swipe the game away, and then no code of ours runs any more.
    start({ level, hero }, clock = () => 0) {
      read();
      if (!counting()) {
        if (state.open || state.queue.length) clear();
        return;
      }
      if (state.open) add(state.open);
      state.open = cleanCount({ level, hero, result: "quit", seconds: 0, version: VERSION, platform: Capacitor.isNativePlatform() ? "app" : "web" });
      secondsNow = clock;
      hold();
      write();
      void flush();
    },
    // The match is over: "win", "loss", or "quit" for a player who left it. Without a running match it does nothing.
    end(result) {
      read();
      if (!state.open) return;
      if (!counting()) {
        clear();
        return;
      }
      add({ ...state.open, result, seconds: secondsNow?.() });
      matchOver();
      write();
      void flush();
    },
    // The game goes out of sight and may never come back: keep how long the match took.
    keep() {
      if (!state?.open || !secondsNow || !counting()) return;
      state.open = { ...state.open, seconds: wholeSeconds(secondsNow()) };
      write();
    },
    // The switch of Settings. Off also empties what waits.
    setOn(on) {
      stopped = !on;
      if (!on) clear();
    },
    // The game opens: a match that was swiped away is a quit, and what waits goes out. A match that still runs in another
    // tab is left to that tab, with all that waits.
    async open() {
      read();
      if (!counting()) {
        if (state.open || state.queue.length) clear();
        return;
      }
      const left = state.open;
      if (left) {
        const elsewhere = await runsElsewhere();
        if (state.open === left) { // no match began here in the meantime
          if (elsewhere) {
            state = { queue: [], open: null };
            return;
          }
          add(left);
          state.open = null;
          write();
        }
      }
      void flush();
    },
    flush,
    waiting: () => {
      read();
      return state.queue.map((c) => ({ ...c }));
    },
  };
}

// The counts of the game. A development server never sends.
export const playCounts = createPlayCounts({ server: import.meta.env?.DEV ? "" : COUNT_SERVER });
if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") playCounts.keep();
  });
  void playCounts.open();
}
