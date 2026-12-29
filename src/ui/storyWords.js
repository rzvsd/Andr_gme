// LIGHTS OUT! story screens: every word they show (T-486..T-488). English only for launch (owner's choice). The story
// is branch codex, docs/lights-out/03-STORY.md and 08-FIRST-20.md, cut to the pilot the owner approved on 2026-12-27:
// 20 levels, Gulp the suspect on levels 1-10, Nap the witness on 11-20, a first clue at 20.
// Which level shows what is the story logic's (src/story/, T-480..T-482); these are only the words.

// The intro, beat by beat. Each beat holds for INTRO.beatMs; `who` names a speaker, shown before the words.
export const INTRO_CAPTIONS = Object.freeze([
  Object.freeze({ text: "One lighthouse lit the whole sky." }),
  Object.freeze({ text: "Then something took a bite." }),
  Object.freeze({ who: "EVERYONE", text: "GULP!", who2: "GULP", text2: "I only wanted to help!" }),
  Object.freeze({ text: "Who ate the light?" }),
]);
export const INTRO_TITLE = "LIGHTS OUT!";
export const SKIP = "SKIP";
export const TAP_FOR_SOUND = "TAP FOR SOUND"; // the film started without sound: this browser wants a touch first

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
  // Chapter 2, Pillow Kingdom (the ten-chapter story): the snow of ICE PEAK is frozen pillow feathers, Nap is the witness,
  // and the clues lead to a dream that belongs to nobody. The crack before the bite is the film's to tell, not these.
  "Frozen feathers fall like snow.",
  "A pillow, frozen in a dream.",
  "Two sets of tracks in the feathers.",
  "Someone counted the sheep backwards.",
  "Nap mumbles about a voice in the night.",
  "A dream bubble that will not pop.",
  "Every dream drifts to the lighthouse.",
  "Four notes of a lullaby. Nobody hums.",
  "The witness is asleep. Or is he?",
  "A dream that belongs to nobody.",
  // Chapter 3, Bottomless Kitchen: Bite is the rival, and every crumb leads to the lock Gulp bit.
  "The fridge hums a hungry song.",
  "Tiny tooth marks on every cake.",
  "Bite swears he only licked it.",
  "A recipe with its first page eaten.",
  "Crumbs lead up, not down.",
  "The oven door is bent outward.",
  "Somebody chewed on brass.",
  "Bite says he wasn't hungry. Just scared.",
  "Maw's kitchen never sleeps.",
  "The lock was opened from both sides.",
  // Chapter 4, Mount Meltdown: Clunk is the rival, the mountain is cooling, and the lamps keep going out.
  "The lava has gone quiet.",
  "Clunk's teacup is still warm.",
  "A lamp blew out by itself.",
  "Every lamp here was lit by hand.",
  "Something in the mountain beats.",
  "Clunk says sorry. It's the mountain.",
  "The furnace remembers a spark.",
  "Stone that feels warm, like skin.",
  "Ruby counts the lamps every night.",
  "A heart that beats on its own.",
  // Chapter 5, Thunder Arcade: Zip races whoever has the top score, and someone wipes the machines every night.
  "The top score reads DOT. Dot never played.",
  "Zip was here first. He says so himself.",
  "A machine that plays with nobody in it.",
  "The scores were wiped again at midnight.",
  "Six chairs at the big machine. Room for seven.",
  "The coins in the slot are still warm.",
  "Zip races the high score, not you.",
  "Whoever wiped the scores drew a smile.",
  "One wire runs all the way to the lighthouse.",
  "Seven players connected. Then six.",
  // Chapter 6, Upside-Down Garden: Dot's own home, Mochi, and the light that went down the roots.
  "Home. The flowers don't look up any more.",
  "Mochi waves. Then she blocks the way.",
  "Roots that glow, and all run one way.",
  "A watering can filled with light.",
  "Mochi never looks at you. She looks at Glim.",
  "The oldest tree has seven rings. One is painted over.",
  "Every visitor took a light. Nobody left one.",
  "A seedling grows toward the lighthouse.",
  "Mochi knew it was you all along.",
  "The lamp fed the worlds. Who feeds the lamp?",
  // Chapter 7, Golden Palace: Ray guards a door he was never told about, and one painting has been cut.
  "Ray guards a door. Nobody told him why.",
  "Every painting shows six families.",
  "One painting is wider than its frame.",
  "The mirrors here are all turned around.",
  "Ray polishes a name plate. It is blank.",
  "Someone small drew on the wall. In blue.",
  "The king sleeps with a night light.",
  "Three knocks behind the paintings.",
  "Ray asked the king. The king looked away.",
  "They didn't lose a family. They locked it in.",
  // Chapter 8, Fractured Worlds: broken pieces of the worlds, and guardians who are right to stop the player.
  "A piece of the sea, with no world around it.",
  "Viper says the worlds are safer without you.",
  "Two guardians. Both looked at your spark.",
  "Your spark isn't only gold any more.",
  "The relics hum when they are close together.",
  "Every broken piece points the same way.",
  "Six guardians. Six promises. All the same.",
  "They were never guarding the relics from thieves.",
  "Sir Crater lowers his lance. He looks sad.",
  "Nobody was inside the armour. Only orders.",
  // Chapter 9, The Lost Lighthouse: dark copies of the player's own friends, and somebody who counted the days.
  "Your copy waved before it melted.",
  "One bunk. One cup. One old raincoat.",
  "The copies laugh when you win.",
  "Two chairs. Nobody ever sat in the second.",
  "Days counted on the wall. Thousands of them.",
  "The glass is cracked. From the inside.",
  "Every copy has the same blue smile.",
  "A book of names. The seventh is torn out.",
  "The light under the door is blue.",
  "Six relics, and they want to go up.",
  // Chapter 10, The Last Light: the lantern room, and the matches somebody loved to watch.
  "It wore Gulp's face. It didn't eat a thing.",
  "Somebody watched every match you played.",
  "Six empty places. One for each relic.",
  "He remembers it better than you do.",
  "From up here the worlds look very small.",
  "One window. It faces all six worlds.",
  "He knows every trick. Nobody taught him.",
  "He could have won. He wanted one more game.",
  "It's quiet. You keep looking for Glim.",
  "The lamp is lit. The glass is empty.",
  "Seven families. One long table.",
  "They built it together. All seven.",
  "The lamp would not burn on its own.",
  "Six hands went up. Nobody asked the seventh.",
  "They said it was only for a little while.",
  "He counted the stars. Then he counted again.",
  "Somebody small came up the stairs.",
  "He practised for a thousand years. It worked.",
  "One spark got out. You know his name.",
  "The key turns both ways.",
]);

// The line after a won level, or "" for a level outside the pilot.
export const afterWinLine = (level) => AFTER_WIN[Math.floor(Number(level)) - 1] ?? "";

// The memory cards, one per chapter told. `who` speaks the quote; `hero` (or `look`) stands on the card and, where `joins`
// says so, joins the team (hero/roster.js JOINS); `picture` names what the card's window draws.
export const MEMORY_CARDS = Object.freeze({
  10: Object.freeze({
    level: 10,
    kicker: "MEMORY 1",
    title: "A BITE MARK IN THE CLOCK",
    story: "The Gulp you beat melted into a blue grin.",
    hero: "gulp",
    who: "GULP",
    quote: "Okay. That part looks bad.",
    joins: "GULP JOINS YOU",
    picture: "clock",
    next: "Something out there can copy you...",
  }),
  20: Object.freeze({
    level: 20,
    kicker: "MEMORY 2",
    title: "IS IT MORNING YET?",
    story: "Boo let go of every dream he caught. One came from inside the lighthouse.",
    hero: "nap",
    who: "NAP",
    quote: "I've heard that voice every night.",
    joins: "NAP JOINS YOU",
    picture: "dream",
    next: "Someone is still in there...",
  }),
  30: Object.freeze({
    level: 30,
    kicker: "MEMORY 3",
    title: "THE BRASS LATCH",
    story: "Maw gave back the lock Gulp bit. Teeth marks outside. Scratches inside.",
    hero: "bite",
    who: "BITE",
    quote: "It wasn't me! Who bit it, then?",
    joins: "BITE JOINS YOU",
    picture: "latch",
    next: "Something got out that night...",
  }),
  40: Object.freeze({
    level: 40,
    kicker: "MEMORY 4",
    title: "THE EMBER HEART",
    story: "Ruby's heart is a piece of the lamp's first spark.",
    hero: "clunk",
    who: "CLUNK",
    quote: "Sorry about all the lamps.",
    joins: "CLUNK JOINS YOU",
    picture: "heart",
    next: "What have our worlds been living on?",
  }),
  50: Object.freeze({
    level: 50,
    kicker: "MEMORY 5",
    title: "PLAYER 7 REMOVED",
    story: "Crash's oldest game counts seven families. Someone took one out.",
    hero: "zip",
    who: "ZIP",
    quote: "So who really beat me?",
    joins: "ZIP JOINS YOU",
    picture: "screen",
    next: "Who was the seventh family?",
  }),
  60: Object.freeze({
    level: 60,
    kicker: "MEMORY 6",
    title: "THE ROOT SEED",
    story: "Golden light runs down the roots to every world. It comes from the lamp.",
    hero: "mochi",
    look: "mochi1",
    who: "MOCHI",
    quote: "I'm coming too. To watch Glim.",
    joins: "MOCHI JOINS YOU",
    picture: "roots",
    next: "Are we the bad ones?",
  }),
  70: Object.freeze({
    level: 70,
    kicker: "MEMORY 7",
    title: "THE CROWN LENS",
    story: "Seen through the crown, the old painting has a seventh family. They wave.",
    hero: "ray",
    who: "RAY",
    quote: "I guarded a lie. I'm sorry.",
    joins: "RAY JOINS YOU",
    picture: "painting",
    next: "Who is still inside? Do they want out?",
  }),
  80: Object.freeze({
    level: 80,
    kicker: "MEMORY 8",
    title: "SIX MAKE A KEY",
    story: "Jar, latch, heart, cartridge, seed, lens. Together they fit one door.",
    hero: "nova",
    who: "NOVA",
    quote: "My family shut it. I'll help open it.",
    joins: "NOVA JOINS YOU",
    picture: "key",
    next: "Home? Whose home?",
  }),
  90: Object.freeze({
    level: 90,
    kicker: "MEMORY 9",
    title: "HIS NAME IS HUSH",
    story: "Six families locked the seventh in the lamp. They promised to come back.",
    hero: "hoop",
    who: "HOOP",
    quote: "I know his name. I'm coming too.",
    joins: "HOOP JOINS YOU",
    picture: "names",
    next: "And who was Glim, all along?",
  }),
  100: Object.freeze({
    level: 100,
    kicker: "MEMORY 10",
    title: "THE LAMP IS LIT",
    story: "Six worlds wake up. Everybody cheers. Behind the glass it is quiet.",
    hero: "gulp",
    who: "GULP",
    quote: "He didn't smile back.",
    joins: "THE LIGHT IS BACK",
    picture: "lamp",
    next: "So why does it feel wrong?",
  }),
  110: Object.freeze({
    level: 110,
    kicker: "THE LAST MEMORY",
    title: "MORNING",
    story: "No one has to be the lamp. Everybody carries a little light now.",
    hero: "hush",
    who: "HUSH",
    quote: "So that is what a sunrise is.",
    joins: "HUSH JOINS YOU",
    picture: "morning",
    next: "Who is still knocking?",
  }),
});
export const memoryCard = (level) => MEMORY_CARDS[Math.floor(Number(level))] ?? null;
export const CONTINUE = "CONTINUE";

// The talks after a level, one line at a time (scenes/StoryTalkScene.js). hides: Glim moves behind Dot; blue: for one
// second his gold is blue. After 59 Mochi says why she stood in the way. Glim's answer is true: the light goes home, to him.
export const TALKS = Object.freeze({
  59: Object.freeze({
    left: Object.freeze({ look: null, who: "DOT" }), // Dot in the form the player chose
    right: Object.freeze({ look: "mochi1", who: "MOCHI" }),
    glim: true,
    lines: Object.freeze([
      Object.freeze({ who: "DOT", text: "You thought I was the other me?" }),
      Object.freeze({ who: "MOCHI", text: "No. I knew it was you. I was trying to stop him." }),
      Object.freeze({ who: "MOCHI", text: "Ask him where all that light goes.", hides: true, blue: true }),
      Object.freeze({ who: "GLIM", text: "Home. It goes home." }),
    ]),
  }),
  // Before the last level: Hush in the dark of the lantern room. Then he looks at Gulp, the only one who ever smiled at him.
  99: Object.freeze({
    left: Object.freeze({ look: "hushdark", who: "HUSH" }),
    right: Object.freeze({ look: "gulp1", who: "GULP" }),
    lines: Object.freeze([
      Object.freeze({ who: "HUSH", text: "They had sunlight." }),
      Object.freeze({ who: "HUSH", text: "They had families." }),
      Object.freeze({ who: "HUSH", text: "They had everything." }),
      Object.freeze({ who: "HUSH", text: "I had a window." }),
      Object.freeze({ who: "HUSH", text: "And you.", to: "GULP" }),
    ]),
  }),
});
export const NEXT_LINE = "NEXT";

// The form screen (T-488). Forms 1 and 4 of codex's four; 2 and 3 come after the pilot.
export const FORM_WORDS = Object.freeze({
  title: "FORMS",
  names: Object.freeze({ 1: "BABY", 4: "COSMIC" }),
  // Hush is older than all of them: his first form is not a baby.
  own: Object.freeze({ hush: Object.freeze({ name: "FREE", meaning: "NOBODY'S LAMP" }) }),
  // What each form means in the hero's own story (the ten-chapter story plan, "Evolutions in the story"). 2 Signature
  // (understanding your family) and 3 Mega (mastering your abilities) come with later chapters.
  meaning: Object.freeze({ 1: "DISCOVERING YOUR SPARK", 4: "SHARING YOUR LIGHT" }),
  inUse: "IN USE",
  gives: "+1 HEART · STRONGER POWER",
  plain: "THE FIRST LOOK",
  beat: (level) => `BEAT LEVEL ${level}`,
  costs: (light) => `FOR ${light} LIGHT`,
  short: (light) => `${light} LIGHT TO GO`,
  open: "GO COSMIC",
  use: (form) => `USE ${FORM_WORDS.names[form]}`,
  play: "PLAY",
  notSaved: "NOT SAVED",
  back: "BACK",
});

// The ten chapters of the story (the ten-chapter story plan, 2026-12-27): ten levels each, a boss at the end. The level map
// names the island by its chapter. Only names: what each chapter reveals stays in its films and cards.
export const CHAPTER_NAMES = Object.freeze([
  "THE BLACKOUT", "PILLOW KINGDOM", "BOTTOMLESS KITCHEN", "MOUNT MELTDOWN", "THUNDER ARCADE",
  "UPSIDE-DOWN GARDEN", "GOLDEN PALACE", "FRACTURED WORLDS", "THE LOST LIGHTHOUSE", "THE LAST LIGHT",
]);
// The name of chapter `index` (from 0), or null after the story.
export const chapterName = (index) => CHAPTER_NAMES[index] ?? null;
export const chapterLine = (index, first, last) => `CHAPTER ${index + 1} · LEVELS ${first}\u2013${last}`;

// What Crash just flipped (tower/bossTricks.js), one short line in the match.
export const GLITCH_WORDS = Object.freeze({ light: "GLITCH! LIGHTS ON", dark: "GLITCH! LIGHTS OUT", floor: "GLITCH! THE BRIDGES MOVE", curve: "GLITCH! SHOTS FLY UP. GET CLOSE!" });

// The bosses show themselves in the match (no film before a boss): one line of their own in the first round's intro, in
// their colour (STORY_COLORS[tint]), and Glim's tip on how to beat their trick (tower/towerWorld.js TRICKS). Keyed by look.
export const BOSS_WORDS = Object.freeze({
  gulpdark: Object.freeze({ says: "\u201cYOU SMILE. I SMILE.\u201d", tint: "hush", tip: "IT DOES WHAT YOU DID. MOVE, THEN SHOOT!" }),
  boo: Object.freeze({ says: "\u201cSHH... WHICH ONE OF US IS REAL?\u201d", tint: "dream", tip: "LIGHT MAKES COPIES GO. ONLY BOO HURTS" }),
  mawking: Object.freeze({ says: "\u201cLEAVE THE BOY ALONE. GO HOME.\u201d", tint: "spark", tip: "MOUTH OPEN: HE EATS SHOTS. HIT HIM WHILE HE CHEWS!" }),
  ruby: Object.freeze({ says: "\u201cYOU CAME FOR MY LAST WARMTH.\u201d", tint: "ember", tip: "SHE IS STONE IN THE DARK. LIGHT A LAMP, THEN HIT HER!" }),
  // From chapter 5 on every boss warns the player first (the plan of the whole game).
  crash: Object.freeze({ says: "\u201cSOME PLAYERS WERE REMOVED FOR A REASON.\u201d", tint: "volt", tip: "HEAR THE GLITCH? HE FLIPS LIGHT, BRIDGES OR SHOTS!" }),
  thorn: Object.freeze({ says: "\u201cDON'T OPEN THAT DOOR.\u201d", tint: "leaf", tip: "RED EYES SHOOT SEEDS. LIGHT OR A SHOT SHUTS THEM!" }),
  eclking: Object.freeze({ says: "\u201cLEAVE IT SHUT. PLEASE.\u201d", tint: "royal", tip: "HIS FACE LIES. WHEN THE CROWN TIPS, JUMP!" }),
  hollow: Object.freeze({ says: "\u201cNOBODY PASSES. NOBODY... TOLD ME WHY.\u201d", tint: "hollow", tip: "HIT THE SIDE THAT GLOWS! IT CHANGES SIDES" }),
  keeper: Object.freeze({ says: "\u201cASK HIM HIS NAME.\u201d", tint: "lampGlow", tip: "HIS RING LIVES ON TWO LAMPS. SHOOT THEM OUT!" }),
  hushdark: Object.freeze({ says: "\u201cPLAY WITH ME.\u201d", tint: "hush", tip: "HE IS YOU. HE DOES WHAT YOU JUST DID!" }),
});
// The boss of a level's foes ({ look, shadow }), or null. The copies of chapter 10 are not bosses: Hush speaks there.
export const bossOf = (foes) => foes?.find((f) => !f.shadow && !f.copy && BOSS_WORDS[f.look]) ?? null;

// The last fight, one match in three parts (tower/bossTricks.js createHush). part: his line in the intro of a part, by its
// number; the first is BOSS_WORDS.hushdark. tips: what helps there. play: whose trick he plays now. aim: Glim, from inside him,
// one line for every hit in the dark; the first when the part begins.
export const HUSH_WORDS = Object.freeze({
  part: Object.freeze([null, "\u201cI REMEMBER ALL OF THEM.\u201d", "\u201cDON'T GO.\u201d"].map((says) => says && Object.freeze({ says, tint: "hush" }))),
  tips: Object.freeze([null, "HE PLAYS EVERY BOSS. YOU BEAT THEM ALL!", null]),
  play: Object.freeze({ swallow: "LIKE MAW! HIT HIM WHILE HE CHEWS", stone: "LIKE RUBY! LIGHT A LAMP, THEN HIT HIM", glitch: "LIKE CRASH! LISTEN FOR THE GLITCH", echo: "LIKE DARK GULP! MOVE, THEN SHOOT" }),
  aim: Object.freeze(["REMEMBER WHEN I TAUGHT YOU HOW TO AIM?", "A LITTLE HIGHER.", "THAT'S IT.", "ONE MORE. DON'T WORRY ABOUT ME.", "I'M SORRY I DIDN'T TELL YOU."]),
});
// The Keeper, once each: his ring stands, it is gone, and why he does not shoot.
export const KEEPER_WORDS = Object.freeze({ feed: "HIS RING IS UP. SHOOT OUT HIS TWO LAMPS!", off: "NO MORE RING. HIT HIM NOW!", spared: "HE WON'T SHOOT WHILE GLIM IS IN THE WAY" });

// Why the rival fights, in its own words (the plan, "Why he fights"): one line in the intro of some levels, only while the
// rival himself stands there and not a copy of him (story/team.js). `look`: who says it; the stranger of chapter 1 cannot
// speak, so its lines say what one feels. Four a chapter: the first says who he takes you for, the last that he doubts it.
const strange = (says) => Object.freeze({ look: "gulp1", says, tint: "hush" });
const nap = (says) => Object.freeze({ look: "nap1", says: `\u201c${says}\u201d`, tint: "dream" });
const bite = (says) => Object.freeze({ look: "bite1", says: `\u201c${says}\u201d`, tint: "spark" });
const clunk = (says) => Object.freeze({ look: "clunk1", says: `\u201c${says}\u201d`, tint: "emberGlow" });
const zip = (says) => Object.freeze({ look: "zip1", says: `\u201c${says}\u201d`, tint: "volt" });
const mochi = (says) => Object.freeze({ look: "mochi1", says: `\u201c${says}\u201d`, tint: "leaf" });
const ray = (says) => Object.freeze({ look: "ray1", says: `\u201c${says}\u201d`, tint: "royal" });
// The guardians of chapter 8: they stop the player for the worlds' sake, and for the first time the rival is right.
const guardian = (look, says) => Object.freeze({ look, says: `\u201c${says}\u201d`, tint: "hollow" });
export const RIVAL_WORDS = Object.freeze({
  3: strange("IT WATCHES HOW YOU MOVE."),
  6: strange("IT JUMPS WHEN YOU JUMP."),
  9: strange("IT KNOWS YOU NOW."),
  11: nap("A DARK YOU POPPED ALL OUR DREAMS. STOP!"),
  13: nap("TWO OF ME? I MUST BE DREAMING."),
  16: nap("YAWN... YOU DON'T SMELL LIKE THE DARK ONE."),
  19: nap("IF YOU'RE REAL... WHO WOKE THEM?"),
  21: bite("I DIDN'T CHEW THAT DOOR! YOU DID!"),
  24: bite("EVERY TOOTH MARK, THEY BLAME ME."),
  27: bite("IF I CATCH YOU, I'M CLEARED!"),
  29: bite("WAIT. YOUR TEETH ARE TOO SMALL."),
  31: clunk("SORRY. RUBY SAYS NOBODY GOES UP."),
  34: clunk("DID THAT HURT? SORRY. I HAVE ORDERS."),
  37: clunk("PLEASE GO HOME. I DON'T LIKE THIS."),
  39: clunk("RUBY IS SO COLD. PLEASE BE KIND TO HER."),
  41: zip("EVERY SCORE SAYS DOT. THOSE WERE MINE!"),
  44: zip("CATCH ME AND I'LL BELIEVE YOU. MAYBE."),
  47: zip("YOU'RE FAST. NOT THAT FAST."),
  49: zip("HANG ON. DOT WAS HERE WHILE I RACED DOT?"),
  51: mochi("HI, DOT. SORRY. I CAN'T LET HIM GO UP."),
  54: mochi("IT'S NOT YOU I'M STOPPING."),
  57: mochi("LOOK AT THE FLOWERS. THEY WERE BRIGHT."),
  59: mochi("PLEASE, DOT. TURN BACK HOME."),
  61: ray("HALT! NOBODY SEES THE OLD PAINTINGS."),
  63: ray("WHAT'S BEHIND THE DOOR? I NEVER ASKED."),
  66: ray("A GUARD DOESN'T ASK. DO I?"),
  69: ray("IF IT'S NOTHING... WHY IS THE KING CRYING?"),
  71: guardian("viperg", "YOU TOOK THE SEED. WHAT NEXT, THE GARDEN?"),
  72: guardian("frostg", "SIX RELICS IN ONE HAND. THAT IS TOO MANY."),
  74: guardian("kragg", "I'M NOT ANGRY AT YOU. I'M SCARED OF YOU."),
  75: guardian("boltg", "YOUR SPARK FLICKERS BLUE. DIDN'T YOU SEE?"),
  76: guardian("zorgg", "TURN AROUND. WE GUARD YOU TOO."),
  77: guardian("craterg", "I SWORE TO KEEP IT SHUT. SO I WILL."),
  79: guardian("craterg", "ASK YOURSELF WHO WANTS THAT DOOR OPEN."),
});
// Chapters 9 and 10: Hush speaks through his copies. He thinks this is a game two friends play, and he is never cruel. In
// chapter 10 the copies are the bosses, and he plays back the matches he liked best.
const hush = (says) => Object.freeze({ says: `\u201c${says}\u201d`, tint: "hush" });
export const HUSH_LINES = Object.freeze({
  81: hush("LOOK! I MADE YOU A FRIEND. IT'S YOU!"),
  82: hush("I LEARNED HIS SMILE. IS IT GOOD?"),
  83: hush("IT YAWNS TOO. I GOT THAT RIGHT."),
  84: hush("YOU WIN SO WELL. DO IT AGAIN!"),
  85: hush("DID IT SAY SORRY? I TAUGHT IT SORRY."),
  86: hush("FASTER! YOU LIKED FASTER."),
  87: hush("TWO TODAY. TWO IS MORE FUN!"),
  88: hush("HER FAMILY SHUT MY DOOR. I MADE HER SMILE."),
  89: hush("YOU'RE SO CLOSE. ONE MORE GAME?"),
  91: hush("REMEMBER THIS ONE? IT WAS OUR FIRST."),
  92: hush("SHH. THIS ONE I LOVED."),
  93: hush("HE ATE YOUR SHOTS! I WATCHED IT TWICE."),
  94: hush("SHE WAS SO COLD. THEN YOU CAME."),
  95: hush("SEVEN PLAYERS. I WAS NUMBER SEVEN."),
  96: hush("HE KEPT MY SECRET. IT MADE HIM SAD."),
  97: hush("HER EYES SAW ME. NOBODY ELSE LOOKED."),
  98: hush("HE STOOD AT MY DOOR. I KNOCKED."),
  99: hush("LAST ONE. THEN YOU GO HOME, DON'T YOU?"),
});
// Levels 101-110: Hush remembers (story/memories.js).
export const MEMORY_LINES = Object.freeze({
  101: hush("THERE WERE SEVEN OF US. LOOK HOW BRIGHT!"),
  102: hush("WE ALL BUILT IT. I CARRIED THE GLASS."),
  103: hush("THE LAMP KEPT DYING. IT NEEDED SOMEBODY."),
  104: hush("THEY ALL SAID YES. I DIDN'T SAY ANYTHING."),
  105: hush("THEY PROMISED TO COME BACK. KEEP IT BURNING."),
  106: hush("I ONLY HAD MY REFLECTION TO PLAY WITH."),
  107: hush("THEN SOMEBODY CAME. I FOLLOWED HIS SMILE."),
  109: hush("HE BIT THE LOCK. A SPARK OF ME GOT OUT!"),
  110: hush("WHAT IF NOBODY HAS TO BE THE LAMP?"),
});
// Level 108 (scenes/StorySmileScene.js) and the key after 110 (scenes/StoryKeyScene.js).
export const SMILE_WORDS = Object.freeze({
  button: "SMILE", next: "NEXT",
  comes: Object.freeze(["Somebody is out there.", "He came back.", "He is so close."]),
  smiled: Object.freeze(["Oh no. That was too much.", "Smaller. That was better.", "He smiled back!"]),
  after: "Nobody had smiled at him for a thousand years.",
});
export const KEY_WORDS = Object.freeze({ button: "TURN", lines: Object.freeze(["This key has only ever locked the door.", "Two chains fall.", "Two more. The lamp flickers.", "\u201cIs it morning yet?\u201d"]) });
// The line of level n for the foes the player meets there, or null.
export const rivalWords = (n, foes) => HUSH_LINES[n] ?? MEMORY_LINES[n] ?? (RIVAL_WORDS[n] && foes?.some((f) => f.look === RIVAL_WORDS[n].look && !f.copy) ? RIVAL_WORDS[n] : null);
// Glim, the first time a copy of a hero of the team stands there.
export const copyTip = (name) => `THAT'S NOT ${name}. IT'S A COPY!`;

// What is said in the film at the end of a chapter (theme/storyTokens.js END_FILMS), drawn by the game over the film:
// { at, until } in seconds of the film; { x, y } where the words stand, if not low in the middle. Chapter 1 has no words: Gulp says nothing, his reflection only smiles.
export const END_FILM_WORDS = Object.freeze({
  1: Object.freeze([]),
  2: Object.freeze([Object.freeze({ at: 3.1, until: 5.7, who: "A TINY VOICE", text: "\u201cIS IT MORNING YET?\u201d" })]),
  3: Object.freeze([Object.freeze({ at: 3.4, until: 5.8, who: "MAW", text: "\u201cTHAT WASN'T A BITE.\u201d", x: 740, y: 248 })]),
  4: Object.freeze([Object.freeze({ at: 3.0, until: 5.8, who: "RUBY", text: "\u201cIT'S ALIVE.\u201d" })]),
  5: Object.freeze([]), // the old screen says it all: 7 PLAYERS CONNECTED, then PLAYER 7 REMOVED
  6: Object.freeze([Object.freeze({ at: 3.2, until: 5.8, who: "DOT", text: "\u201cWE'VE BEEN TAKING ITS LIGHT.\u201d", x: 610, y: 226 })]),
  7: Object.freeze([]), // the door shuts on somebody who still waves, and three knocks say the rest
  8: Object.freeze([Object.freeze({ at: 12.2, until: 15.6, who: "GLIM", text: "\u201cWE'RE ALMOST HOME.\u201d", x: 716, y: 352 })]),
  9: Object.freeze([
    Object.freeze({ at: 3.0, until: 6.2, who: "THE KEEPER", text: "\u201cASK HIM HIS NAME.\u201d" }),
    Object.freeze({ at: 11.6, until: 15.6, who: "GLIM", text: "\u201cTHANK YOU FOR PLAYING WITH ME.\u201d" }),
  ]),
  10: Object.freeze([]), // the lamp burns, everybody cheers, Gulp smiles at the glass. Nothing smiles back
  11: Object.freeze([ // the true ending: nobody says a word until the empty lamp room
    Object.freeze({ at: 33.9, until: 36.3, who: "SOMEBODY SMALL", text: "\u201cWHERE DID EVERYBODY GO?\u201d", x: 300, y: 330 }),
    Object.freeze({ at: 36.9, until: 39.4, who: "LIGHTS OUT!", text: "CHAPTER II: THE OTHERS", y: 216 }),
  ]),
});

// After the first ending (scenes/StoryFinaleScene.js): it looks as if the game were over, and then it is not.
export const FINALE = Object.freeze({ done: "CAMPAIGN COMPLETED", found: "10 NEW LEVELS DISCOVERED", knock: "KNOCK", go: "CONTINUE" });

// The relics (story/relics.js): name, what each does in a few words (its tile on the hero page) and what Glim says the
// first time it works in a match.
export const RELIC_WORDS = Object.freeze({
  jar: Object.freeze({ name: "DREAM JAR", does: "LEAVES A COPY", tip: "YOUR JAR LEFT A COPY. RUN WHILE IT FOOLS THEM!" }),
  latch: Object.freeze({ name: "BRASS LATCH", does: "EATS 1 SHOT A ROUND", tip: "YOUR LATCH ATE THAT SHOT! KEEP MOVING" }),
  heart: Object.freeze({ name: "EMBER HEART", does: "+1 HEART ON THE MOVE", tip: "YOUR EMBER HEART WENT COLD. KEEP MOVING!" }),
  cartridge: Object.freeze({ name: "CARTRIDGE", does: "FASTER POWER BUTTON" }),
  seed: Object.freeze({ name: "ROOT SEED", does: "GROWS A HEART BACK", tip: "YOUR SEED GREW A HEART. KEEP MOVING!" }),
  lens: Object.freeze({ name: "CROWN LENS", does: "SHOWS THEM A MOMENT", tip: "YOUR LENS SHOWS THEM FOR A MOMENT. KEEP MOVING!" }),
});
