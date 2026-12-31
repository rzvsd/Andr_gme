// The words of the menu: Home, Levels, Hall, the hero page and Result, in one place (T-406, A-406), so that they stay short
// and a second language needs one file. For players of 8 to 12: say what to do, in words a child uses.
// The names of things stay with the things: heroes, maps and gifts (itemNames.js), weapons, kinds of level and ranks
// (config/levels.js), upgrades (config/powers.js), rewards, goals and twists (config/progress.js), medals (config/awards.js).
import { LIGHTS_OUT } from "../config/edition.js";
import { rivals } from "../config/rivalWord.js";
import { MONEY } from "../config/moneyWord.js";

const DASH = "\u2013";
const DOT = " \u00b7 ";
const score = ([a, b]) => `${a}${DASH}${b}`;
const count = (n, one) => `${n} ${one}${n === 1 ? "" : "S"}`;

export const LEVEL = (n) => `LEVEL ${n}`;
export const AS = (name) => `AS ${name}`;
export const NEW = "NEW";
export const ON = "ON";
export const OFF = "OFF";
const beatLevel = (n) => `BEAT LEVEL ${n}`; // what a lock waits for
export const NOT_SAVED = "NOT SAVED ON THIS PHONE";

// The words on keys: 2 words and 12 letters at most (tests/words.test.js).
export const KEYS = Object.freeze({
  play: "PLAY",
  later: "LATER",
  myLevel: "MY LEVEL", // back to the island of the next level
  upgrade: "UPGRADE",
  upgrades: "UPGRADES",
  takeOff: "TAKE OFF",
  nightLights: "NIGHT LIGHTS",
  dressUp: "DRESS UP",
  share: "SHARE",
  tutorial: "TUTORIAL", // also the line under PLAY
  tryAgain: "TRY AGAIN",
  nextDuel: "NEXT DUEL", // of the weekly event
  event: "EVENT", // back to its island
  nextLevel: "NEXT LEVEL",
  rematch: "REMATCH",
  challenge: "CHALLENGE",
  map: "MAP",
  home: "HOME",
  // of a gift
  playHere: "PLAY HERE",
  seeHero: "SEE HERO",
  turnOn: "TURN ON",
  wearIt: "WEAR IT",
  seeIt: "SEE IT", // a form that opened
  forms: "FORMS",
  biggerToy: "BIGGER TOY", // the key to the toys, a row of YOU GOT
});

// The places of the menu, on BACK, the rail of Home and the tabs (core/nav.js).
export const PLACES = Object.freeze({ menu: "HOME", levels: "MAP", duel: "DUEL", hall: "HALL", workshop: "HERO", road: "ROAD", book: "BOOK", settings: "SETTINGS", event: "EVENT", game_over: "RESULT", story: "BOOK", story_form: "FORMS", story_intro: "STORY", story_card: "STORY", story_end_film: "STORY", story_talk: "STORY", story_finale: "STORY", story_smile: "STORY", story_key: "STORY" });
export const RAIL = Object.freeze({ map: "MAP", heroes: "HEROES", road: "ROAD", book: "BOOK", event: "EVENT" }); // event: the door on the other side
export const TABS = Object.freeze({
  islands: "ISLANDS", event: "EVENT", duel: "FREE DUEL",
  heroes: "HEROES", champions: "CHAMPIONS", medals: "MEDALS",
  upgrades: "UPGRADES", thing: "TOYS", palette: "COLOURS", design: "DESIGNS",
  road: "STAR ROAD", today: "TODAY",
  story: "STORY", creatures: "HEROES", moments: "TROPHIES", records: "RECORDS",
});

export const HOME = Object.freeze({
  brand: LIGHTS_OUT ? "LIGHTS OUT!" : "BLIND DUEL", // BLIND DUEL: only the old edition, which players do not get
  daily: "DAILY DUEL",
  dailyPlayed: "DAILY PLAYED",
  dailyLocked: "PLAY 1 MATCH",
  tomorrow: "NEW TOMORROW",
  won: (result) => (result ? `WON ${score(result)}` : "WON"),
  upTo: (coins) => `UP TO +${coins}`,
  // A challenge link that was opened. place, robots, twist: names in sentence case.
  friend: "A FRIEND'S CHALLENGE",
  friendScore: (result, place) => `They ${result[0] > result[1] ? "won" : "lost"} ${score(result)} on ${place}.`,
  friendLevel: (n) => `level ${n}`,
  friendRobots: (names) => names.join(" and "),
  friendOnMap: (place, robots) => `${place}, against ${robots}.`,
  friendRobot: (rank, robots, twist) => rivals(`Robot: ${rank} ${robots}${twist ? `, ${twist}` : ""}.`),
  sameUpgrades: "Same match, same upgrades for you.",
  noUpgrades: "Same match, with no upgrades.",
  // a link this game cannot read: it is from before LIGHTS OUT!, or cut short
  oldLink: "THIS LINK IS TOO OLD",
  oldLinkLines: ["The heroes in it have moved on.", "Ask your friend to send a new one."],
});

export const LEVELS = Object.freeze({
  range: (first, last) => `LEVELS ${first}${DASH}${last}`,
  upTo: "UP TO",
  coins: HOME.upTo,
  allFlames: "ALL 3 FLAMES WON",
  howFlames: `WIN 3${DASH}0: ALL 3 FLAMES`,
  perFlame: (coins) => `+${coins} A NEW FLAME`,
  beatLevel,
  gifts: "YOU CAN WIN",
  gift: (kind) => `WIN A ${kind}`,
  // what is new in a level (config/levels.js)
  blasters: (n) => `${n} BLASTERS`,
  only: (weapon) => `ONLY ${weapon}`,
  pair: (rank) => `2 X ${rank}`,
  each: (hearts) => `${hearts} EACH`,
  hearts: (n) => count(n, "HEART"),
  twoChampions: (hearts) => `2 CHAMPIONS${DOT}${hearts} HEARTS`,
});

// The weekly event: its page, its door on Home and its colours on the hero page (config/weeklyEvent.js has the names of its
// twists).
export const EVENT = Object.freeze({
  island: "PARTY ISLE",
  wins: (n, all) => `${n}/${all}`,
  won: "WON",
  daysLeft: (n) => (n === 1 ? "LAST DAY" : `${count(n, "DAY")} LEFT`),
  newIn: (n) => (n === 1 ? "NEW ONE TOMORROW" : `NEW ONE IN ${count(n, "DAY")}`),
  duel: (n, all) => `DUEL ${n} OF ${all}`,
  winAll: (n) => `WIN ALL ${n}`,
  colour: (name) => `COLOUR ${name}`,
  yours: "YOU WON IT",
  coins: (n) => `+${n} ${MONEY}`,
  again: (coins) => `AGAIN${DOT}+${coins} ${MONEY}`,
  opens: (n) => (n === 1 ? "PLAY 1 MORE MATCH" : `PLAY ${n} MORE MATCHES`),
  winEvent: "WIN THE EVENT",
  back: (days) => (days === 1 ? "COMES TOMORROW" : `COMES IN ${count(days, "DAY")}`),
});

// The bubble of Home and the prize Result shows (config/nextThing.js).
export const NEXT = Object.freeze({
  newHero: "NEW HERO",
  newCard: "NEW CARD",
  champion: (name) => `CHAMPION${DOT}${name}`,
  levelsToGo: (n) => `${count(n, "LEVEL")} TO GO`,
  starsToGo: (n) => `${count(n, "STAR")} TO GO`,
  winsToGo: (n) => `${count(n, "WIN")} TO GO`,
  goal: (n, all) => `${n} OF ${all}`,
  // the daily gift (config/dailyGift.js)
  dailyGift: (n, all) => `DAILY GIFT ${n}/${all}`,
  bigGift: (n, all) => `BIG GIFT ${n}/${all}`,
  coins: (n) => `+${n} ${MONEY}`,
  nextOne: "NEXT GIFT",
  bigOne: "BIG GIFT",
  tomorrow: "TOMORROW",
});

// A friend's challenge: how the answer went, and what beats it (config/challenge.js).
export const CHALLENGE = Object.freeze({
  beaten: "YOU BEAT IT",
  same: "JUST AS GOOD",
  notBeaten: "NOT BEATEN YET",
  winToo: `WIN 3${DASH}0 TOO`,
  win30: `BEAT IT: WIN 3${DASH}0`,
  win31: `BEAT IT: WIN 3${DASH}1 OR BETTER`,
  win: "BEAT IT: WIN THE MATCH",
  score: (n) => `BEAT IT: SCORE ${n} OR WIN`,
});

export const HALL = Object.freeze({
  medals: "MEDALS",
  medalsWon: (n, coins) => `${n} WON${DOT}+${coins} ${MONEY}`,
  noMedals: "PLAY TO WIN MEDALS",
  island: (n) => `ISLAND ${n}`,
  beatIsland: (n) => `BEAT ISLAND ${n}`,
  beatLevel,
  beaten: "BEATEN",
  soon: "READY SOON",
  // LIGHTS OUT!: a hero or a champion of before, who comes back with a story of its own (hero/roster.js LATER)
  later: "LATER",
  comesLater: "COMES LATER",
  laterLine: "WITH A STORY OF ITS OWN",
});

// LIGHTS OUT!: the page STORY of the book (scenes/StoryScene.js). The clues themselves: ui/storyWords.js.
export const STORY = Object.freeze({
  title: ["WHO ATE", "THE LIGHT?"], // two lines: the tabs of the pages stand beside it
  found: (n, all) => `${n}/${all}`, // clues found
  rows: ["CHAPTER 1 · THE BLACKOUT", "CHAPTER 2 · PILLOW KINGDOM", "CHAPTER 3 · BOTTOMLESS KITCHEN", "CHAPTER 4 · MOUNT MELTDOWN", "CHAPTER 5 · THUNDER ARCADE", "CHAPTER 6 · UPSIDE-DOWN GARDEN", "CHAPTER 7 · GOLDEN PALACE", "CHAPTER 8 · FRACTURED WORLDS", "CHAPTER 9 · THE LOST LIGHTHOUSE", "CHAPTER 10 · THE LAST LIGHT", "HUSH'S MEMORIES"], // the ten-chapter story
  pages: ["1\u20132", "3\u20134", "5\u20136", "7\u20138", "9\u201310", "\u2026"], // two chapters a page
  memory: (n) => `MEMORY ${n}`,
  intro: "WATCH INTRO",
  again: "PLAY AGAIN",
  clue: "Win it to find a clue.",
  all: ["THE WHOLE STORY", "Who ate the light? Nobody did.", "It was given. It can be shared."],
  album: "MEMORY ALBUM", // the films and memories to see again; locked ones are glass shards
});

export const HERO_PAGE = Object.freeze({
  notSaved: ["NOT SAVED", "ON THIS PHONE"],
  bigger: (used, all) => `BIGGER ${used} / ${all}`,
  oneMore: (n) => `LEVEL ${n}: 1 MORE`,
  more: (coins) => `${coins} MORE`,
  full: "FULL",
  allStrong: "ALL STRONG",
  weapon: (n) => `WEAPON${DOT}LEVEL ${n}`,
  hit: "HEARTS PER HIT",
  relics: "RELICS",
  relicsOn: (n, slots) => `${n} OF ${slots} ON`,
  nextSlot: (level) => `NEXT SLOT: LEVEL ${level}`,
  beatLevel,
  getStars: (n) => `GET ${n} STARS`,
  eventColour: "EVENT COLOUR",
  toyFirst: "PICK A TOY FIRST",
  winsOf: (text) => `${text} WINS`,
  wins: (n) => count(n, "WIN"),
});

export const RESULT = Object.freeze({
  dailyOver: "THIS DAILY IS OVER",
  daily: (n, map) => `DAILY #${n}${DOT}${map}`,
  event: (n, all, twist) => `EVENT ${n}/${all}${DOT}${twist}`,
  level: (n, kind) => `LEVEL ${n}${DOT}${kind}`,
  vs: (rank) => `VS ${rank ?? rivals("ROBOT")}`,
  title: (won, robots) => (won ? "YOU WIN" : rivals(robots > 1 ? "ROBOTS WIN" : "ROBOT WINS")),
  friendScore: (result) => `FRIEND ${score(result)}`,
  // after a lost match that was nearly won (config/closeMatch.js)
  near: ({ kind, left, match }) => `So close! ${{ hit: "One more hit", hearts: `${left} more hearts`, star: "One more star", light: left === 1 ? "One more second" : `${left} more seconds`, rival: "One more rival" }[kind]} to win${match ? "" : " that round"}.`,
  got: "YOU GOT",
  roadDone: "STAR ROAD DONE",
  newKind: (kind) => (kind === "FORM" ? "FORM READY" : `NEW ${kind}`), // Glim still has to open it
  newPower: "NEW POWER",
  cards: (n) => count(n, "CARD"),
  more: "MORE",
  nextGift: "NEXT GIFT",
  comingNext: "COMING NEXT",
  // the small line on a key
  showFriend: "SHOW A FRIEND",
  sameMatch: "SAME MATCH",
  sendBack: "SEND IT BACK",
  aFriend: "A FRIEND",
  freeDuel: "FREE DUEL",
  next: (words) => `NEXT: ${words}`,
  // the rows of YOU GOT
  goals: (n) => count(n, "GOAL"),
  medal: (name) => `MEDAL${DOT}${name}`,
  medals: (n) => count(n, "MEDAL"),
  rankUp: rivals("ROBOT RANK UP"),
  rankDown: rivals("ROBOT RANK DOWN"),
  coins: MONEY,
  tryCoins: `${MONEY} FOR TRYING`,
  championCoins: `CHAMPION ${MONEY}`,
  levelCoins: (level) => `${level} ${MONEY}`,
  dailyCoins: `DAILY ${MONEY}`,
  eventCoins: `EVENT ${MONEY}`,
  winCoins: `WIN ${MONEY}`,
});
