// Challenge a friend: a link that carries one duel and one result. The friend opens it, plays the same map, the
// same bot creature and rank (and the Daily twist, if it had one) and tries to beat the score. Everything is in
// the link itself: no server, no account, no name. The part after "#" is never sent to a web server.
// Two forms: version 1 is a free duel or a Daily, version 2 a level of the ladder (config/levels.js makes the whole
// level from its number, so the number is enough). Links of version 1 are out there: never change how they are read.
// Both may end with the upgrades of the hero that made the score, one digit each, or, when one is past 9 (upgrades have no
// end), the numbers with "-" between them: the friend's hero gets the same ones for this match. A link without them is a
// match without upgrades. A build from before the endless upgrades reads neither a link with "-" nor one with steps past its
// own last ones (a second heart); this build reads every old link as it was.
// Design: harness/design/challenge-friend.md.

import { BOT_RANKS, DAILY_TWISTS } from "./progress.js";
import { ARM_LEVEL_MAX, KEPT_ARMS } from "./armPower.js";
import { NO_STEPS, UPGRADES, stepsMax } from "./powers.js";
import { EASE_MAX, LINK_RULES, READ_RULES, easedLevel, isLevel, levelFor, levelRank, levelTitle } from "./levels.js";
import { baseOf } from "../hero/dots/lightsout/index.js";
import { ROSTER, creatureId } from "../hero/roster.js";
import { MAP_IDS } from "../tower/towerMaps.js";
import { decodeRelics, encodeRelics, linkRelics } from "../story/relics.js";
import { itemName } from "../ui/itemNames.js";
import { CHALLENGE } from "../ui/words.js";

export const CHALLENGE_VERSION = 1;
export const LEVEL_CHALLENGE_VERSION = 2;
export const KILLS_TO_WIN = 3; // first to 3, as every match
// The public address of the browser game (GitHub Pages, .github/workflows/pages.yml). When empty, the page's own
// address stands in on the web, and the Android app has no link to send.
export const CHALLENGE_PAGE = "https://rzvsd.github.io/Andr_gme/play/";
const HASH_KEY = "c";

// A challenge: { map, botHero, botRank, twist (a DAILY_TWISTS id or null), score: [player, bot], rounds: [bool] }.
// On a level it also has { level: its number, ease: how much weaker its rivals were, botHeroes: [creature ids] }, and
// short: true when a champion met its sender with more hearts (config/championGate.js), written as "1s" for ease 1.
// With upgrades it also has { upgrades: their steps, as stepsOf() in powers.js }.
// With a weapon of the player's own it ends with { arm: { id, level } }, written "twin3" (config/armoury.js); the upgrades
// then always stand before it, "0000" for none.
// With relics (LIGHTS OUT!, story/relics.js) it ends with { relics: [ids] }, written "r" and a letter each ("rjl"): last, after whatever
// stands before it. A link without it is a match without relics, as every link from before them.
export function encodeChallenge(c) {
  const rounds = c.rounds.map((r) => (r ? "1" : "0")).join("");
  const score = `${c.score[0]}${c.score[1]}`;
  const upgrades = [...(c.upgrades || c.arm ? [encodeUpgrades(c.upgrades ?? NO_STEPS)] : []), ...(c.arm ? [`${c.arm.id}${c.arm.level}`] : []), ...(encodeRelics(c.relics) ? [`r${encodeRelics(c.relics)}`] : [])];
  if (c.level) return [LEVEL_CHALLENGE_VERSION, c.links ?? LINK_RULES, c.level, `${c.ease}${c.short ? "s" : ""}`, c.botHeroes.join("-"), score, rounds, ...upgrades].join(".");
  return [CHALLENGE_VERSION, c.map, c.botHero, c.botRank, c.twist ?? "x", score, rounds, ...upgrades].join(".");
}

// The upgrades of a match as a challenge holds them: { upgrades }, or nothing when the hero had none.
export const withUpgrades = (steps) => (steps && UPGRADES.some((u) => steps[u.id] > 0) ? { upgrades: steps } : {});

// The steps at the end of a link: one digit each while all are under 10 (the form every build reads), else the numbers with
// "-" between them.
function encodeUpgrades(steps) {
  const all = UPGRADES.map((u) => steps[u.id]);
  return all.every((n) => n < 10) ? all.join("") : all.join("-");
}

// The steps at the end of a link: as withUpgrades, or null when they are not steps that can be bought.
function decodeUpgrades(text) {
  if (text === undefined) return {};
  const all = text.includes("-") ? text.split("-") : [...text];
  if (all.length !== UPGRADES.length || !all.every((n) => /^(0|[1-9]\d{0,3})$/.test(n))) return null;
  if (text.includes("-") && all.every((n) => n.length === 1)) return null; // one way to write a link
  const steps = Object.fromEntries(UPGRADES.map((u, i) => [u.id, Number(all[i])]));
  return UPGRADES.every((u) => steps[u.id] <= stepsMax(u.id)) ? withUpgrades(Object.freeze(steps)) : null;
}

// The weapon at the end of a link: { arm }, {} when there is none, null when it is not one a player can have.
function decodeArm(text) {
  if (text === undefined) return {};
  const [, id, level] = /^([a-z]+)([1-9]\d{0,2})$/.exec(text) ?? [];
  return KEPT_ARMS.includes(id) && Number(level) <= ARM_LEVEL_MAX ? { arm: Object.freeze({ id, level: Number(level) }) } : null;
}
// A match with the plain BLASTER of level 1 has no weapon to tell of.
export const withArm = (arm) => (arm && !(arm.id === "base" && arm.level === 1) ? { arm } : {});

// The relics of a match that a link has to tell of.
export const withRelics = (worn) => (linkRelics(worn).length ? { relics: linkRelics(worn) } : {});

// Before Bite and Hush joined the team a link named them by the rig they borrowed, Gulp's. Such links are out there.
const NAMED_BEFORE = Object.freeze({ bite: "gulp", hush: "gulp" });

// The hero of an id in a link, also of an old one; null when there is none.
const heroIn = (id) => ROSTER.find((c) => c.id === creatureId(id))?.id ?? null;

// Returns a challenge, or null for anything that is not a whole, possible result. A link is typed by people and
// read by chat apps, so nothing in it is trusted.
export function decodeChallenge(code) {
  const parts = String(code ?? "").trim().split(".");
  if (parts.length > 10) return null; // nine parts and the relics: a broken link must not call itself without end
  if (/^r[a-z]*$/.test(parts.at(-1))) {
    const relics = decodeRelics(parts.pop().slice(1));
    const rest = relics && decodeChallenge(parts.join("."));
    return rest && !rest.relics ? Object.freeze({ ...rest, relics }) : null;
  }
  if (parts.length < 7 || parts.length > 9) return null;
  if (parts[0] === String(LEVEL_CHALLENGE_VERSION)) return decodeLevel(parts);
  if (parts[0] !== String(CHALLENGE_VERSION)) return null;
  const [, map, heroText, rankText, twistText, scoreText, roundsText, upgradesText, armText] = parts;
  const botHero = heroIn(heroText);
  if (!MAP_IDS.includes(map) || !botHero) return null;
  if (!/^\d$/.test(rankText) || Number(rankText) >= BOT_RANKS.length) return null;
  const twist = twistText === "x" ? null : twistText;
  if (twist !== null && !Object.hasOwn(DAILY_TWISTS, twist)) return null;
  const played = decodeResult(scoreText, roundsText, upgradesText, armText);
  return played && Object.freeze({ map, botHero, botRank: Number(rankText), twist, ...played });
}

// Rules a build cannot make again would give another duel from the same number, so such a link is not read. Rules it can
// make (READ_RULES) give the duel of then, and an answer to the link keeps them (links).
function decodeLevel([, rulesText, levelText, easeText, heroesText, scoreText, roundsText, upgradesText, armText]) {
  const rules = READ_RULES.find((r) => String(r) === rulesText);
  if (!rules || !/^[1-9]\d{0,5}$/.test(levelText) || !isLevel(Number(levelText))) return null;
  if (!/^\ds?$/.test(easeText) || Number(easeText[0]) > EASE_MAX) return null;
  const level = easedLevel(Number(levelText), Number(easeText[0]), rules);
  const short = easeText.endsWith("s");
  if (short && level.kind !== "champion") return null; // only a champion waits: one way to write each link
  const named = heroesText.split("-").map(heroIn);
  if (named.length !== level.rivals.length || !named.every(Boolean)) return null;
  const waits = level.foes?.map((f) => baseOf(f.look)); // LIGHTS OUT!: the story says who waits there
  if (waits?.some((id, i) => named[i] !== id && named[i] !== NAMED_BEFORE[id])) return null;
  const botHeroes = waits ?? named;
  const played = decodeResult(scoreText, roundsText, upgradesText, armText);
  return played && Object.freeze({
    level: level.n, ease: level.ease, ...(short ? { short } : {}), ...(level.links ? { links: level.links } : {}), botHeroes, map: level.map, botHero: botHeroes[0], botRank: levelRank(level), twist: null, ...played,
  });
}

function decodeResult(scoreText, roundsText, upgradesText, armText) {
  if (!/^\d\d$/.test(scoreText) || !/^[01]{3,5}$/.test(roundsText)) return null;
  const score = [Number(scoreText[0]), Number(scoreText[1])];
  const rounds = [...roundsText].map((r) => r === "1");
  const won = rounds.filter(Boolean).length;
  // First to 3: one side has 3, the other less, the rounds add up, and the last round is the winner's.
  if (Math.max(...score) !== KILLS_TO_WIN || Math.min(...score) >= KILLS_TO_WIN) return null;
  if (won !== score[0] || rounds.length - won !== score[1] || rounds.at(-1) !== score[0] > score[1]) return null;
  const upgrades = decodeUpgrades(upgradesText);
  const arm = decodeArm(armText);
  return upgrades && arm && { score, rounds, ...upgrades, ...arm };
}

// The challenge in a page address ("#c=..."), or null.
export function challengeFromHash(hash) {
  const params = new URLSearchParams(String(hash ?? "").replace(/^#/, ""));
  return decodeChallenge(params.get(HASH_KEY));
}

// True when a page address holds a challenge, one that can be read or not.
export const hasChallenge = (hash) => new URLSearchParams(String(hash ?? "").replace(/^#/, "")).has(HASH_KEY);

// The page a link opens: the public game page, else this page on the web, else none (the app).
export function challengePage({ page = CHALLENGE_PAGE, native = false, location = globalThis.location } = {}) {
  if (page) return page;
  if (native || !location?.origin || location.origin === "null") return "";
  return `${location.origin}${location.pathname}`;
}

export function challengeLink(c, page) {
  return page ? `${page}#${HASH_KEY}=${encodeChallenge(c)}` : "";
}

// Player's margin minus the challenger's: above 0 beats it, 0 matches it.
export function compareToChallenge(c, playerScore, botScore) {
  return (playerScore - botScore) - (c.score[0] - c.score[1]);
}

export function verdict(c, playerScore, botScore) {
  const d = compareToChallenge(c, playerScore, botScore);
  return d > 0 ? CHALLENGE.beaten : d === 0 ? CHALLENGE.same : CHALLENGE.notBeaten;
}

const dash = (score) => `${score[0]}\u2013${score[1]}`;

// What the friend has to do, as one short line.
export function goalLine(c) {
  const [p, b] = c.score;
  if (p === KILLS_TO_WIN && b === 0) return CHALLENGE.winToo;
  if (p === KILLS_TO_WIN) return b === 1 ? CHALLENGE.win30 : CHALLENGE.win31;
  if (p === KILLS_TO_WIN - 1) return CHALLENGE.win;
  return CHALLENGE.score(p + 1);
}

// "WON 3–1 · TOWER · VS HUNTER LUG" (and the twist), or "WON 3–1 · LEVEL 12 · TWO ROBOTS".
export function challengeSummary(c) {
  const result = `${c.score[0] > c.score[1] ? "WON" : "LOST"} ${dash(c.score)}`;
  if (c.level) return [result, `LEVEL ${c.level}`, levelTitle(levelFor(c.level, c.links))].join(" · ");
  return [
    result,
    itemName("map", c.map),
    `VS ${BOT_RANKS[c.botRank]} ${itemName("hero", c.botHero)}`,
    c.twist ? DAILY_TWISTS[c.twist].label : null,
  ].filter(Boolean).join(" · ");
}

// A played Daily (dailyFor and the saved result) as a challenge: a friend plays the same duel on any day.
export function dailyChallenge(daily, result) {
  return { map: daily.map, botHero: daily.botHero, botRank: daily.rank, twist: daily.twist, score: result.score, rounds: result.rounds };
}

// The Daily share card with its challenge link under it, when there is a page for the link.
export function withDailyLink(text, daily, result, page) {
  const link = text && result?.score ? challengeLink(dailyChallenge(daily, result), page) : "";
  return link ? `${text}\nCan you beat it? ${link}` : text;
}

// The text the share sheet sends. No name, no account, no place: the duel, the score and the link.
export function challengeText(c, link) {
  const grid = c.rounds.map((r) => (r ? "🟥" : "🟦")).join("");
  return ["LIGHTS OUT! · CHALLENGE", challengeSummary(c).replace(/\u2013/g, "-"), grid, `Can you beat it? ${link}`].join("\n");
}
