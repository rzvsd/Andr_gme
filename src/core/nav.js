// The menu tree (harness/design/lobby.md 2 and 5): which place lies under which, the word BACK shows, the four sections
// of the rail with their tabs, and how the picture travels between two places. Pure data and functions: no scene, no
// DOM; the words come from ui/words.js. Game.travel, platform/back.js, ui/frame.js and the kit (ScreenBase.go, goBack)
// read it; the scenes keep their own controls.

import { LIGHTS_OUT } from "../config/edition.js";
import { PLACES, RAIL, TABS as TAB_WORDS } from "../ui/words.js";

export const SCENES = Object.freeze(["menu", "levels", "event", "duel", "hall", "workshop", "road", "book", "settings", "game_over", "versus",
  // LIGHTS OUT!: the page STORY of the book, the forms of a hero under the hall, and what the story shows by itself.
  ...(LIGHTS_OUT ? ["story", "story_form", "story_intro", "story_card", "story_end_film", "story_talk", "story_finale", "story_smile", "story_key"] : [])]);

// The way up. The lobby is the roof (Android Back leaves the app there). A match has no way up: Back pauses it.
const PARENT = Object.freeze({ levels: "menu", event: "menu", duel: "menu", hall: "menu", road: "menu", book: "menu", settings: "menu", workshop: "hall", game_over: "menu", story: "menu", story_form: "hall", story_intro: "menu", story_card: "menu", story_end_film: "menu", story_talk: "menu", story_finale: "menu", story_smile: "menu", story_key: "menu" });
// Lobby 0, section 1, page 2. The match and its result have no frame; they are one step from the lobby.
const DEPTH = Object.freeze({ menu: 0, levels: 1, event: 1, duel: 1, hall: 1, road: 1, book: 1, settings: 1, workshop: 2, game_over: 1, versus: 1, story: 1, story_form: 2, story_intro: 1, story_card: 1, story_end_film: 1, story_talk: 1, story_finale: 1, story_smile: 1, story_key: 1 });

// The book and Settings go back to the place that opened them, when it says so: payload.back = { scene, payload },
// as the book reads it. Never into a match (that would start a new one) and never to itself.
const KEEPS_CALLER = new Set(["book", "story", "settings"]);
// The caller `name` goes back to: its payload.back as it is, or null. A page that changes its tab by a new payload has
// to hand it on, or BACK leads to the lobby from then on (ui/frame.js does).
export function callerOf(name, payload) {
  const back = KEEPS_CALLER.has(name) ? payload?.back : null;
  return back && back.scene !== name && back.scene !== "versus" && SCENES.includes(back.scene) ? back : null;
}

// Where BACK and Android Back lead from `name`, opened with `payload`: { scene, payload }, or null on the lobby and
// in a match.
export function backTarget(name, payload) {
  const caller = callerOf(name, payload);
  if (caller) return { scene: caller.scene, payload: caller.payload };
  return PARENT[name] ? { scene: PARENT[name], payload: undefined } : null;
}

export const parentOf = (name, payload) => backTarget(name, payload)?.scene ?? null;
export const depthOf = (name) => DEPTH[name] ?? 0;
// "HOME", "HALL", "RESULT": the word on BACK. Empty where there is no way back.
export const backLabel = (name, payload) => PLACES[parentOf(name, payload)] ?? "";

// ---------- the rail ----------
// The four sections, in the order of the rail. `scene` is where a tap on the disc leads.
export const SECTIONS = Object.freeze([
  { id: "map", scene: "levels", word: RAIL.map },
  { id: "heroes", scene: "hall", word: RAIL.heroes },
  { id: "road", scene: "road", word: RAIL.road },
  { id: "book", scene: LIGHTS_OUT ? "story" : "book", word: RAIL.book }, // the story is the first page of the book
].map(Object.freeze));

const SECTION_OF = Object.freeze({ levels: "map", event: "map", duel: "map", hall: "heroes", workshop: "heroes", road: "road", book: "book", story: "book" });
export const sectionOf = (scene) => SECTION_OF[scene] ?? null;

// The tabs of a section, in the order of the band: { id, word, scene, payload }. The hero page has its own four tabs
// (UPGRADES, TOYS, COLOURS, DESIGNS); they change inside one scene and are not listed here.
const tab = (id, scene, payload) => Object.freeze({ id, word: TAB_WORDS[id], scene, payload: payload && Object.freeze(payload) });
const TABS = Object.freeze({
  map: Object.freeze([tab("islands", "levels"), tab("event", "event"), tab("duel", "duel")]),
  heroes: Object.freeze([]),
  road: Object.freeze([tab("road", "road", { tab: "road" }), tab("today", "road", { tab: "today" })]),
  book: Object.freeze([...(LIGHTS_OUT ? [tab("story", "story")] : []), tab("creatures", "book", { tab: "creatures" }), tab("moments", "book", { tab: "moments" }), tab("records", "book", { tab: "records" })]),
});
const NO_TABS = Object.freeze([]);
export const tabsOf = (section) => TABS[section] ?? NO_TABS;

// The tab a place stands on: its own scene, or the one its payload names; else the first of its scene. Null for a
// place without tabs.
export function tabOf(scene, payload) {
  const mine = tabsOf(sectionOf(scene)).filter((t) => t.scene === scene);
  return (mine.find((t) => t.payload?.tab === payload?.tab) ?? mine[0])?.id ?? null;
}

// ---------- travel ----------
export const TRAVEL_KINDS = Object.freeze(["open", "close", "slide", "carry", "iris", "fade"]);
const MATCH = new Set(["versus", "game_over"]);
// A PLAY key of these places closes with the iris. Settings starts the tutorial, and the Result a rematch, with the
// plain fade.
const PLAY_PLACES = new Set(["menu", "levels", "event", "duel", "hall", "workshop", "road", "story", "story_form"]);
const HERO_SPOTS = new Set(["menu", "hall"]); // the hero stands here and hops to the hero page
const PAGE_TABS = new Set(["workshop"]); // a scene that changes its own tabs

// How the picture goes from `from` to `to` (lobby.md 5). payload: what `to` is opened with; fromPayload: what `from`
// was opened with, which says where a book or Settings with a caller goes back to.
// Between two menu places there is never black: a move that is no close, slide or carry is an open.
export function travelKind(from, to, payload, fromPayload) {
  if (!SCENES.includes(from) || !SCENES.includes(to)) return "fade";
  if (to === "versus" && PLAY_PLACES.has(from)) return "iris";
  if (MATCH.has(from) || MATCH.has(to)) return "fade";
  if ((to === "workshop" && HERO_SPOTS.has(from)) || (from === "workshop" && HERO_SPOTS.has(to))) return "carry";
  if (from === to) return tabOf(to, payload) || PAGE_TABS.has(to) ? "slide" : "fade";
  if (sectionOf(from) === sectionOf(to) && tabOf(from, fromPayload) && tabOf(to, payload)) return "slide";
  if (to === parentOf(from, fromPayload) || to === "menu") return "close";
  return "open";
}

// ---------- going there ----------
// For callers without a scene (platform/back.js) and for the kit. Travel when the game has it, else the plain switch
// with the same arity (no payload: one argument). Returns what the game returns, as a boolean.
export function goTo(game, name, payload, opts) {
  if (!game) return false;
  if (typeof game.travel === "function") return game.travel(name, payload, opts) !== false;
  if (typeof game.switchScene !== "function") return false;
  return (payload === undefined ? game.switchScene(name) : game.switchScene(name, payload)) !== false;
}

// One level up the tree from where the game stands. False on the lobby and in a match.
export function goUp(game, opts) {
  const from = game?.currentSceneName;
  const fromPayload = game?.currentPayload;
  const target = backTarget(from, fromPayload);
  if (!target) return false;
  return goTo(game, target.scene, target.payload, { kind: travelKind(from, target.scene, target.payload, fromPayload), ...opts });
}
