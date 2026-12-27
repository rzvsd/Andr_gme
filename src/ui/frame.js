// The frame: the top band that is the same on every menu page (harness/design/lobby.md 2, "The frame"). Layout only:
// rects in design px and control descriptors. The way back, the tabs or the title, the stars, the coins and one tool.
// Where each part leads and how the picture travels there comes from core/nav.js. No drawing, no DOM.

import { backLabel, backTarget, callerOf, depthOf, sectionOf, tabOf, tabsOf, travelKind } from "../core/nav.js";
import { storyOnly } from "../config/edition.js";
import { GRID, HIT, span } from "../theme/tokens.js";

const rect = (x, y, width, height) => Object.freeze({ x, y, width, height });
const band = (x, width) => rect(x, GRID.bandTop, width, HIT.touch);
const STARS_W = 164;
const COINS_W = 80;
const tool = band(GRID.right - HIT.touch, HIT.touch);
const coins = band(tool.x - HIT.touchGap - COINS_W, COINS_W);
const stars = band(coins.x - HIT.touchGap - STARS_W, STARS_W);

// back 48,20,112,56 · stars 520,20,164,56 · coins 694,20,80,56 · tool 784,20,56,56
export const FRAME = Object.freeze({
  back: band(GRID.left, span(2)),
  stars,
  coins,
  tool,
  tabsX: 172, // the tabs, or the title of a page without tabs, start here
  tab: Object.freeze({ min: 96, max: 124, letter: 13, gap: HIT.touchGap, count: 4 }), // min, max: of the mean width
  titleY: (GRID.bandTop + GRID.bandBottom) / 2,
});

// The rects of the tabs of a page, from FRAME.tabsX on: [{ word }], [[id, word]] or the words. Up to three fit before the
// stars. Four do not (4 x 96 and three gaps are 414 px, 338 are free): they run on to the coins, and the page shows no
// stars. A long word has the wider tab, FRAME.tab.letter px a letter, so all words of the bar keep one size and stand
// evenly apart.
const wordOf = (tab) => tab.word ?? (Array.isArray(tab) ? tab[1] : tab);
export function tabRects(tabs = []) {
  const { min, max, letter, gap, count } = FRAME.tab;
  const n = tabs.length;
  if (n > count) throw new RangeError(`The frame holds ${count} tabs at most, not ${n}.`);
  if (!n) return [];
  const meanUpTo = (part) => Math.min(max, Math.floor((part.x - gap - FRAME.tabsX - gap * (n - 1)) / n));
  const mean = meanUpTo(FRAME.stars) >= min ? meanUpTo(FRAME.stars) : meanUpTo(FRAME.coins);
  const letters = tabs.map((tab) => wordOf(tab).length);
  const usual = letters.reduce((sum, k) => sum + k, 0) / n;
  let end = FRAME.tabsX - gap;
  return letters.map((k) => {
    const x = end + gap;
    end = x + mean + letter * (k - usual);
    return band(Math.round(x), Math.round(end) - Math.round(x));
  });
}

// The frame of one page.
//   scene, payload: the page and what it was opened with
//   tabs: its tabs, when it has its own: [{ id, word }] or [[id, word]] (the hero page). Left out: the tabs of its
//         section of the rail (core/nav.js), or none.
//   active: the id of the lit tab. Left out: the tab the payload names, else the first tab of the scene.
// It returns
//   back: { rect, word, target } with the word BACK shows ("HOME", "HALL"); null on the lobby
//   wordmark: the rect of the wordmark, on the lobby only (no control)
//   title: { x, y }, the left middle of the title of a page without tabs; null with tabs and on the lobby
//   tabs: [{ id, word, rect, active, target }]. A tab that stays in the scene hands on the caller of a page that goes
//         back to it (the book from Result): its target keeps payload.back, and nothing else of the payload.
//   stars: { rect, target } to ROAD on STAR ROAD; null where four tabs take its place
//   coins: { rect, target } to the hero page on UPGRADES
//   tool: { rect, kind, target }: "gear" to Settings on the lobby, "home" at depth 2, else null (a page's own tool
//         may stand at FRAME.tool)
//   controls: [{ id, touch, target, travel }] for the hit list, left to right; ids back, tab:<id>, stars, coins,
//         settings, home. A part that leads to what is already shown is drawn but is no control. travel: the kind of
//         travelKind in core/nav.js.
// A target is { scene, payload }.
export function buildFrame({ scene, payload, tabs, active } = {}) {
  const lobby = scene === "menu";
  const list = (tabs ?? tabsOf(sectionOf(scene))).map((t) => (Array.isArray(t) ? { id: t[0], word: t[1] } : t));
  const has = (id) => list.some((t) => t.id === id);
  const lit = [active, payload?.tab, tabOf(scene, payload)].find(has) ?? list[0]?.id ?? null;
  const rects = tabRects(list);
  const caller = callerOf(scene, payload);
  const stay = (tabPayload) => (caller ? { back: caller, ...tabPayload } : tabPayload); // a tab of this scene: BACK still leads to the caller
  const tabParts = list.map((t, i) => ({
    id: t.id, word: t.word, rect: rects[i], active: t.id === lit,
    target: t.scene ? { scene: t.scene, payload: t.scene === scene ? stay(t.payload) : t.payload } : { scene, payload: stay({ tab: t.id }) },
  }));

  const up = backTarget(scene, payload);
  const back = up ? { rect: FRAME.back, word: backLabel(scene, payload), target: up } : null;
  const starsFit = !rects.length || FRAME.stars.x - (rects.at(-1).x + rects.at(-1).width) >= HIT.touchGap;
  const counts = !storyOnly(); // the story edition (config/edition.js) has no stars and coins: they are Classic's
  const starsPart = counts && starsFit ? { rect: FRAME.stars, target: { scene: "road", payload: { tab: "road" } } } : null;
  const coinsPart = counts && { rect: FRAME.coins, target: { scene: "workshop", payload: { tab: "upgrades" } } };
  const toolPart = lobby
    ? { rect: FRAME.tool, kind: "gear", target: { scene: "settings", payload: undefined } }
    : depthOf(scene) === 2 ? { rect: FRAME.tool, kind: "home", target: { scene: "menu", payload: undefined } } : null;

  const here = (target) => target.scene === scene && target.payload?.tab === lit; // the page and tab that are shown
  const control = (id, part) => ({ id, touch: part.rect, target: part.target, travel: travelKind(scene, part.target.scene, part.target.payload, payload) });
  const controls = [
    ...(back ? [control("back", back)] : []),
    ...tabParts.filter((t) => !t.active).map((t) => control(`tab:${t.id}`, t)),
    ...(starsPart && !here(starsPart.target) ? [control("stars", starsPart)] : []),
    ...(!coinsPart || here(coinsPart.target) ? [] : [control("coins", coinsPart)]),
    ...(toolPart ? [control(toolPart.kind === "gear" ? "settings" : "home", toolPart)] : []),
  ];
  return {
    back,
    wordmark: lobby ? FRAME.back : null,
    title: lobby || list.length ? null : { x: FRAME.tabsX, y: FRAME.titleY },
    tabs: tabParts,
    stars: starsPart,
    coins: coinsPart || null,
    tool: toolPart,
    controls,
  };
}
