// LIGHTS OUT! story screens: every word they show (T-486..T-488). English only for launch (owner's choice). The story
// is branch codex, docs/lights-out/03-STORY.md and 08-FIRST-20.md, cut to the pilot the owner approved on 2026-12-27:
// 20 levels, Gulp the suspect on levels 1-10, Nap the witness on 11-20, a first clue at 20.
// Which level shows what is the story logic's (src/story/, T-480..T-482); these are only the words.

// The intro, beat by beat (ten beats, INTRO.beatMs each), in the voice of a film trailer: short lines, and more
// questions than answers (owner, 2026-12-27). `who` names a speaker, shown above the words.
export const INTRO_CAPTIONS = Object.freeze([
  Object.freeze({ text: "At the edge of the universe, one lighthouse lit every world." }),
  Object.freeze({ text: "Six families kept its light." }),
  Object.freeze({ text: "They had one game. And one rule: play in the light." }),
  Object.freeze({ text: "Then, one night... a crack." }),
  Object.freeze({ text: "And a bite." }),
  Object.freeze({ who: "EVERYONE", text: "GULP!", who2: "GULP", text2: "It was already broken!" }),
  Object.freeze({ text: "Now they duel in the dark. One shot. One flash. Then nothing." }),
  Object.freeze({ text: "Was it really Gulp? What did he swallow?" }),
  Object.freeze({ text: "And who else is smiling in the dark?" }),
  Object.freeze({ text: "Who ate the light?" }),
]);
export const INTRO_TITLE = "LIGHTS OUT!";
export const SKIP = "SKIP";

// The line after a won story level: one small picture-sentence on the result screen (08-FIRST-20.md). Levels 10 and 20
// open a memory card as well.
export const AFTER_WIN = Object.freeze([
  "The clock stopped at the crunch.",
  "A reflection in the haunted glass.",
  "A parcel lift still moves.",
  "A beam finds a way through the gears.",
  "A shard that refuses to melt.",
  "You kept the cooled shard safe.",
  "A crumb floats away.",
  "Follow the beam under the trees.",
  "The last branch points home.",
  "A bite mark in the clock.",
  "A second glint under the ice.",
  "The frozen lens lights up.",
  "Two sets of tracks.",
  "A star points backwards.",
  "Nap's slipper print.",
  "The clock strikes twice.",
  "A crack runs ahead of the bite.",
  "The last reflection is back.",
  "The witness is asleep. Or is he?",
  "The lens was already cracked.",
]);

// The line after a won level, or "" for a level outside the pilot.
export const afterWinLine = (level) => AFTER_WIN[Math.floor(Number(level)) - 1] ?? "";

// The two memory cards. `hero` speaks the quote and joins the team; `picture` names what the card's window draws.
export const MEMORY_CARDS = Object.freeze({
  10: Object.freeze({
    level: 10,
    kicker: "MEMORY 1",
    title: "A BITE MARK IN THE CLOCK",
    story: "The Tower clock stopped at the crunch. Right where the bite is.",
    hero: "gulp",
    who: "GULP",
    quote: "Okay. That part looks bad.",
    joins: "GULP JOINS YOU",
    picture: "clock",
  }),
  20: Object.freeze({
    level: 20,
    kicker: "MEMORY 2",
    title: "THE LENS WAS ALREADY CRACKED",
    story: "The frozen reflection shows the crack. Before Gulp bit anything.",
    hero: "nap",
    who: "NAP",
    quote: "I was awake. Don't tell anyone.",
    joins: "NAP JOINS YOU",
    picture: "lens",
    next: "Something moved in the shadow...",
  }),
});
export const memoryCard = (level) => MEMORY_CARDS[Math.floor(Number(level))] ?? null;
export const CONTINUE = "CONTINUE";

// The form screen (T-488). Forms 1 and 4 of codex's four; 2 and 3 come after the pilot.
export const FORM_WORDS = Object.freeze({
  title: "FORMS",
  names: Object.freeze({ 1: "BABY", 4: "COSMIC" }),
  inUse: "IN USE",
  gives: "+1 HEART · STRONGER POWER",
  plain: "THE FIRST LOOK",
  wins: (have, need) => `STORY WINS ${Math.min(have, need)} / ${need}`,
  champion: "BEAT A CHAMPION",
  use: (form) => `USE ${FORM_WORDS.names[form]}`,
  playToOpen: (left) => (left > 0 ? `WIN ${left} MORE` : "BEAT A CHAMPION"),
  play: "PLAY STORY",
  notSaved: "NOT SAVED",
  back: "BACK",
});
