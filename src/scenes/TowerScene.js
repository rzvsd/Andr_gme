import { nearMiss, tensionOf } from "../config/closeMatch.js";
import { createTowerWorld } from "../tower/towerWorld.js";
import { DOOR_REACH } from "../worlds/toys.js";
import { bufferShot } from "../tower/movement.js";
import { getHeroDef, heroLookId, lookOf } from "./versus/versusHeroLayer.js";
import { VersusPauseOverlay } from "../ui/VersusPauseOverlay.js";
import { getSettings, loadSettings, saveSettings } from "../config/settings.js";
import { rivalWorld } from "../hero/dots/world.js";
import { wearsGlowUp } from "../hero/lantern/glowups.js";
import { TELL_MARKS } from "../hero/lantern/voices.js";
import { ROSTER, pickBotCreature } from "../hero/roster.js";
import { goalLine } from "../config/challenge.js";
import { CHAPTER, GOALS, championsAt, easedLevel, levelForPlayer, levelNews, levelRank, levelTitle, rivalCreatures } from "../config/levels.js";
import { createLesson, lampAhead, roundHint } from "../tower/firstMinutes.js";
import { playCounts } from "../config/playCounts.js";
import { BOT_RANKS, DAILY_TWISTS, dailyFor, dayKey, foundEgg, loadProgress, nextLevel, recordMatch, saveProgress, seenTip } from "../config/progress.js";
import { NO_STEPS, kitOf, powerOf } from "../config/powers.js";
import { armForWorld, matchArm } from "../config/armoury.js";
import { matchSteps } from "../config/heroStrength.js";
import { eventDuel } from "../config/eventDuel.js";
import { EVENT_DUELS } from "../config/weeklyEvent.js";
import { gatedChampion } from "../config/championGate.js";
import { powerGlyph } from "../ui/powerGlyphs.js";
import { COLORS, DESIGN_BOX, TINTS, designBoxTransform, displayFont, textFont, trackingPx, withAlpha } from "../theme/tokens.js";
import { shortWay } from "../worlds/ways.js";
import { heroTint } from "../hero/championPowers.js";
import { baseOf, loLook } from "../hero/dots/lightsout/index.js";
import { formBonus } from "../story/storyRules.js";
import { MEMORY_GOALS } from "../tower/memoryGoals.js";
import { KEY_LEVEL } from "../story/memories.js";
import { STORY_ENDS, facing, facingNames, foeName } from "../story/index.js";
import { glimLook } from "../story/glim.js";
import { relicsWorn } from "../story/relics.js";
import { BOSS_WORDS, GLITCH_WORDS, HUSH_WORDS, KEEPER_WORDS, RELIC_WORDS, bossOf, copyTip, rivalWords } from "../ui/storyWords.js";
import { STORY_COLORS } from "../theme/storyTokens.js";
import { drawGlim } from "../ui/glim.js";
import { relicGlyph } from "../ui/relicGlyphs.js";
import { LIGHTS_OUT } from "../config/edition.js";
import { rivals } from "../config/rivalWord.js";
import { blasterSign, drawBars, drawHurt, faceSign, heart, inked, jumpSign, popIn, stepBars } from "./versus/matchHud.js";
import { itemName } from "../ui/itemNames.js";
import { drawGoalPointer, drawGoalStrip, star } from "./versus/goalHud.js";

// The match: one player against the bot on one map, or against the one or two bots of a level (config/levels.js). A round
// ends with a knockout; the first to KILLS_TO_WIN rounds wins. The arena is dark during play. The lights are on for the
// round intro, after a knockout (with a replay of the last seconds), and when a round runs longer than LIGHTS_ON_AFTER
// seconds. Payload from the Home screen: { level: n }, or { daily: true }, or { event: { duel } } for the weekly event, or { map, botRank }
// for a free duel.
// The result goes into progress.js.

const KILLS_TO_WIN = 3;
const DAILY_OVER = 0.5; // how much stronger than the next level's robot the Daily robot may be
const REPLAY_SPEED = 0.85;
const INTRO_SECONDS = 1.6;
const SAID_SECONDS = 3; // the first intro of a level where the rival says something
const NEXT_INTRO = 1; // rounds after the first: the player knows the map (T-464, fifth owner: too much waiting)
const LIGHTS_ON_AFTER = 60;
const BOT_MODE = "human-vs-bot";
const TEAM = [COLORS.p1, COLORS.p2];

// Controls and HUD, in the 891 x 411 design box.
const STICK = { x: 106, y: 334, r: 44 };
const BTN_SHOOT = { x: 806, y: 322, r: 34 };
const BTN_JUMP = { x: 728, y: 358, r: 29 };
const BTN_POWER = { x: 734, y: 280, r: 28 };
const BTN_PAUSE = { x: 204, y: 24, r: 14 };
const BTN_SKIP = { x: 806, y: 76, w: 76, h: 40 };
const INTRO_Y = 124; // where ROUND 1 stands; the lines under it follow
const MAP = { x: 375.5, y: 8, w: 140, h: 62 };
const PILL = { y: 8, w: 156, h: 38 }; // hearts and score, left and right
const CLOCK_Y = 83, LINE_Y = 107; // under the mini map
const CENTER_X = DESIGN_BOX.width / 2;

// Map secrets (DD 4): the save id prefix of each map and the line shown on a first find.
const EGG_PREFIX = { tower: "tower", warehouse: "depot", spire: "spire" };
const SECRET_LINES = {
  "tower.mug": "MUG OF THE NIGHT",
  "tower.chair": "CHAIR TOOK A RIDE",
  "depot.forklift": "HONK RECEIVED",
  "depot.chicken": "FOUND A RUBBER CHICKEN",
  "spire.cuckoo": "CUCKOO SAYS HI",
  "spire.clock": "THE CLOCK GAVE UP",
};
const SECRET_SECONDS = 1.5;
const TIP_SECONDS = 2;
const BOSS_TIP_SECONDS = 5; // how to beat the trick of a story boss
const RULE_TIP_SECONDS = 3; // what is special about a world map: a child reads it while the match runs
// The world holds its breath when somebody is hit: 3 ticks, and longer with a slow moment after a knockout.
const HOLD = { hit: 0.05, down: 0.1, ko: 0.13 };
const SLOW = { speed: 0.3, seconds: 0.5, back: 0.35 }; // after the hold of a knockout: slow, then back to full speed
const KO_ZOOM = 1.32; // the camera comes this much closer to a knockout
const GO_SECONDS = 0.45;
const SCORE_WAIT = 0.3; // after a knockout the blow is seen first, then the words come
const HURT_SECONDS = 0.45;
const LAMP_DROP = 1.65; // from the ceiling to the bulb (tower/lamps.js)
const POWER_LINE_SECONDS = 0.8;
const ARM_NAME_SECONDS = 1.8; // the name of a weapon over the button, when it is new in the hand
const WIN_INK = "#ffd23f", LOSS_INK = "#a9b8d8";
const GLOW_INK = "#ff6a3d";
const POP_INK = "#ffe14d", POP_SECONDS = 0.8; // the DODGED word over a robot that jumps a spray (T-464)
const DOOR_HINT = 5; // a door this near on the floor shows its arrow (T-466)
const SPRAY_TIP = "MASHED SHOTS GET JUMPED: TAP, WAIT, TAP";
const QUICK_TIP = "AIMED HIT: FASTER RELOAD!"; // T-469
// The first time a robot glows (T-461).
const GLOW_TIP = LIGHTS_OUT ? "EYES AND A GRIN: JUMP NOW, OR HIT IT FIRST" : "ROBOT SHOWS ! : JUMP NOW, OR HIT IT FIRST";
const PRESS_SECONDS = 0.12;
// First match on a map: one line in the round 1 intro. First pickup of a map weapon: one line for 2 s (DD 4).
const MAP_TIPS = { tower: "SHOOT UNDER A LAMP TO LIGHT IT", warehouse: "SHOOT THE STAR CRATE", spire: "SHOOT THE ROPE" };
const WEAPON_TIPS = {
  bouncer: "BOUNCER: HITS WALLS", punch: "PUNCH: THROUGH CRATES", plumb: "PLUMB: UP AND DOWN", twin: "TWIN: TWO SHOTS IN A ROW",
  popper: "POPPER: HOPS, THEN BURSTS", lance: "LANCE: THROUGH ALL CRATES", firefly: "FIREFLY: FLIES TO WHO IS LIT",
};
// After a lost round, once each (T-460): what the robots do, and what beats them.
const LOST_TIPS = {
  "lost.move": rivals("KEEP MOVING: ROBOTS LOCK ON TO A HERO WHO STANDS"),
  "lost.close": rivals("TAP, WAIT, TAP: ROBOTS JUMP A SPRAY OF SHOTS"),
  "lost.reload": rivals("EMPTY? RUN! ROBOTS COME WHILE YOU RELOAD"),
};
// What the toys of a world map sound like (src/worlds/toys.js); the loud ones come as "sfx", with their place.
const TOY_SOUNDS = { lava: "rumble", gust: "gust", tile: "tile", loop: "whee" };
// Left-handed controls (H-8): the stick and the three buttons swap sides; the pills stay.
const mirrorX = (c) => ({ ...c, x: DESIGN_BOX.width - c.x });
const STICK_ZONE_X = 330;
const KEY_PRESS = { Space: "jump", KeyF: "shoot", KeyK: "shoot", Enter: "shoot", KeyE: "power", KeyL: "power" };

const HEARTS_MAX = 10; // more hearts than this draw as one bar: they would be too small to count
const inCircle = (p, c, pad = 8) => Math.hypot(p.x - c.x, p.y - c.y) <= c.r + pad;

// The sign for "the hero is out there": a ball in the player's colour with a point. way: 1 under the picture, -1 above it.
function awaySign(ctx, x, y, way, scale, t) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 9) * 2.5 * scale);
  ctx.scale(scale, scale * way);
  ctx.beginPath();
  ctx.arc(0, 0, 15, Math.PI * 0.25, Math.PI * 0.75, true);
  ctx.lineTo(0, 25);
  ctx.closePath();
  ctx.fillStyle = COLORS.p1;
  ctx.fill();
  ctx.strokeStyle = COLORS.text;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.fillStyle = COLORS.text; // two eyes
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(s * 5, -1.5 * way, 2.6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// What the tricks of the story's bosses sound like (tower/towerWorld.js TRICKS, tower/bossTricks.js), by their event.
const GLIM_SAYS_SECONDS = 4; // a line of Glim in the last dark (ui/storyWords.js HUSH_WORDS.aim)
const BOSS_SOUNDS = Object.freeze({ glitch: "glitch", glitched: "bounce", stare: "stare", seed: "pop", shut: "squeak", swallow: "munch", blow: "gust", clink: "tile", crown: "bell", clang: "clink", plate: "tile", feed: "lamp", snuff: "pop", ringoff: "bell", play: "glitch", aim: "upgrade" });
// Dev query: ?fighters=hoop,ray draws the player and the bot as these heroes. Only the drawing: the result still counts
// for the fighter of the menu. A missing or unknown id keeps that fighter.
export function fighterDefs(search, defs) {
  const ids = new URLSearchParams(search).get("fighters")?.split(",") ?? [];
  return defs.map((def, i) => (ROSTER.some((c) => c.id === ids[i]) || loLook(ids[i]) ? getHeroDef(ids[i]) : def));
}

export class TowerScene {
  constructor() {
    this.pauseOverlay = new VersusPauseOverlay();
    this.world = null;
    this.keys = new Set();
    this.pointers = new Map();
    this.touch = { stickX: 0, stickY: 0, jump: false, shoot: false, power: false };
    // A press sets its latch; the next tick reads and clears it, so a tap between two ticks is not lost (DDC 5).
    this.latch = { jump: false, shoot: false, power: false };
    this.shotBuffer = { ticks: 0 };
    this.paused = false;
    this.alpha = 1; // where the last draw was between two ticks
    this.hold = 0; // seconds that the world still holds its breath
    this.slow = 0; // seconds since a knockout in which time still runs slowly
    this.hurt = null; // the red edge after a hit on the player: { t, dir }
    this.pops = []; // DODGED words: { x, y, t } in world units
    this.words = []; // other words at a place of the world: { text, x, y, t, color }
    this.goT = 0; // the GO! at the start of a round
    this.bars = new Map(); // the hearts and shots drawn over the heads (versus/matchHud.js)
    this.phaseAge = 0;
    this.pressed = { shoot: 0, jump: 0, power: 0 }; // seconds left of the flash of a pressed button
    this.relics = []; // worn in this match (story/relics.js)
    this.armShown = { id: null, t: 0 }; // the weapon in the hand, and how long its name still shows
    this.powerNamed = false;
    this.exitRequested = false;
    this.settings = loadSettings();
    this.setControls(false);
    this.onKeyDown = (event) => {
      if (event.repeat) return;
      // Escape is also the Android Back key: one press pauses, the next resumes.
      if (["Escape", "KeyP", "Backspace"].includes(event.code)) {
        this.setPaused(!this.paused);
        event.preventDefault();
        return;
      }
      this.keys.add(event.code);
      if (KEY_PRESS[event.code]) this.latch[KEY_PRESS[event.code]] = true;
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code)) event.preventDefault();
    };
    this.onKeyUp = (event) => this.keys.delete(event.code);
  }

  onEnter(game, transition = {}) {
    const payload = transition?.payload ?? transition ?? {};
    this.game = game;
    this.width = Math.max(1, Number(game?.viewWidth) || 1);
    this.height = Math.max(1, Number(game?.viewHeight) || 1);
    const progress = loadProgress();
    this.glimLook = glimLook(progress); // how Glim looks in this chapter, beside a tip
    const today = dayKey();
    // A friend's challenge (config/challenge.js) sets the map, the bot and the twist, as the Daily does.
    this.challenge = !payload.daily && payload.challenge ? payload.challenge : null;
    this.daily = payload.daily ? dailyFor(today) : null;
    const setup = this.daily ?? this.challenge;
    // A duel of the weekly event is a level in the dress of its week (config/eventDuel.js), with the hero as it is.
    this.event = !setup && payload.event ? eventDuel(progress, today, payload.event.duel) : null;
    const n = this.challenge?.level ?? (this.daily || this.challenge ? null : payload.level);
    // A challenge meets the champion as its sender did (the link says it, config/championGate.js): the same match.
    this.level = this.event ? this.event.level : !n ? null : this.challenge ? gatedChampion(easedLevel(n, this.challenge.ease, this.challenge.links), this.challenge.short) : levelForPlayer(progress, n);
    const twistId = this.daily ? this.daily.twist : this.challenge?.twist;
    this.twist = this.event ? this.event.event.twist : twistId ? DAILY_TWISTS[twistId] : null;
    this.twistId = twistId ?? null;
    this.mapId = this.level ? this.level.map : setup ? setup.map : payload.map ?? progress.equipped.map;
    this.botRank = this.daily ? this.daily.rank : this.challenge ? this.challenge.botRank : Number.isFinite(payload.botRank) ? payload.botRank : progress.botRank;
    this.tutorial = !progress.tutorialDone && !setup && !this.event;
    if (this.level) this.botRank = levelRank(this.level);
    else if (this.tutorial) this.botRank = 0;
    // T-460 (owner verdict 2026-12-26: the levels were a walkover, then the Daily Duel robot won 3 to 0): the Daily robot
    // is never more than a little over the robots of the player's next level. Map, hero and twist stay the day's.
    this.botPower = this.daily ? Math.min(this.daily.rank, levelForPlayer(progress, nextLevel(progress)).rivals[0].power + DAILY_OVER) : null;
    this.pendingTip = null;
    this.again = Boolean(payload.again); // TRY AGAIN on Result: the player has just read this intro (T-500)
    this.near = null; // how near a lost match was (config/closeMatch.js)
    // A friend who opens a challenge before any duel still gets the control hints.
    this.hints = this.tutorial || (Boolean(this.challenge) && progress.matches === 0);
    this.lightsOnAfter = this.twist?.lightsOnAfter ?? LIGHTS_ON_AFTER;
    const { hero } = progress.equipped;
    this.playerKey = hero;
    this.playerLook = lookOf(progress);
    // The rivals the story sets on a level (level.foes, story/foes.js) are the same for a friend's challenge.
    this.botKeys = (!this.level?.foes && setup?.botHeroes) || (this.level ? rivalCreatures(this.level, hero) : [setup ? setup.botHero : pickBotCreature(this.botRank, this.playerKey)]);
    [this.botKey] = this.botKeys;
    this.stats = { rounds: [], pickupKos: 0, lockers: 0, cleanRounds: 0, flares: 0 };
    this.powerNamed = false;
    // Small HUD lines under the round clock: a secret found, a tip. { text, t } with t in seconds left.
    this.secretLine = null;
    this.tipLine = null;
    this.downLine = null;
    this.glimSays = null;
    this.powerLine = null; // the name of the superpower, large, for a moment
    game.sceneData = {
      ...game.sceneData,
      playerCharacterKey: this.playerKey,
      player2CharacterKey: this.botKey,
      botCharacterKey: this.botKey,
      matchMode: BOT_MODE,
    };
    this.settings = loadSettings();
    this.setControls(this.settings.leftHanded ?? false);
    game?.audioManager?.setEnabled?.(this.settings.soundEnabled);
    game?.musicManager?.setEnabled?.(this.settings.musicEnabled);

    this.gameInputWasAttached = Boolean(game?.input?.attached);
    if (this.gameInputWasAttached) game.input.detach?.();
    game?.input?.setTouchControlsEnabled?.(false);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);

    // The robots of a champion level are its champions (championsAt in config/levels.js): drawn and named as them, while the
    // save, the cards and a challenge link keep the creature ids of the level (botKeys).
    this.champions = this.level ? championsAt(this.level) : null;
    const foes = this.level?.foes ?? this.champions;
    // A hero of the player's team is never the enemy: a dark copy stands in its place (story/team.js).
    this.foes = LIGHTS_OUT ? facing(progress, this.botKeys.map((id, i) => foes?.[i] ?? id), this.event ? null : n) : null;
    const rivalLooks = this.botKeys.map((id, i) => foes?.[i]?.look ?? heroLookId(id, this.rivalWorld(id, i)));
    const menuDefs = [this.playerLook, ...rivalLooks].map(getHeroDef);
    const defs = import.meta.env.DEV ? fighterDefs(window.location.search, menuDefs) : menuDefs;
    // The superpower and the upgrades of the hero. The Daily and a challenge are the same match for everybody: the Daily
    // without upgrades, a challenge with those of the hero that made its score.
    // Its own hearts (a later hero, the designs won: config/heroStrength.js) ride in the HEARTS steps, so a link carries them.
    const base = baseOf(defs[0].id); // a form ("gulp4") has the power and the upgrades of its hero
    this.upgrades = setup ? setup.upgrades ?? NO_STEPS : matchSteps(progress, base);
    this.arm = setup ? setup.arm ?? null : matchArm(progress); // the weapon it keeps, by the same rule
    // The relics it wears: the Daily has none, a challenge those of the match it answers.
    this.relics = !LIGHTS_OUT ? [] : setup ? setup.relics ?? [] : relicsWorn(progress);
    this.kit = kitOf(progress, base, { steps: this.upgrades });
    // Form 4 has a stronger power, but not where the match is the same for everybody. Its heart rides in the HEARTS steps.
    const bonus = LIGHTS_OUT && !setup ? formBonus(progress, base) : null;
    if (bonus) this.kit = { ...this.kit, value: this.kit.value * bonus.power };
    this.world = createTowerWorld(defs, (kind, data) => this.onWorldEvent(kind, data), {
      map: this.mapId,
      glowUp: wearsGlowUp(progress, base), // the save is read here, once, not in a game tick
      haunt: this.foes?.map((f) => ({ shadow: Boolean(f.shadow), smile: Boolean(f.smile), trick: f.trick ?? null, tint: f.tint })), // the rivals show only their eyes and grin in the dark
      botRank: this.botRank,
      botPower: this.botPower,
      kit: this.kit,
      arm: armForWorld(this.arm),
      relics: this.relics,
      level: this.level,
      pickup: this.twist?.pickup,
      lampsOff: this.twist?.lampsOff,
      progress: { eggs: progress.eggs, seenTips: progress.seenTips },
      reduceFlashing: Boolean(this.settings.reduceFlashing),
    });
    this.world.resize(this.width, this.height, game?.dpr ?? 1);
    this.paused = false;
    this.pauseOverlay.hide();
    this.exitRequested = false;
    this.fired = null;
    this.round = 0;
    this.elapsed = 0;
    playCounts.start({ level: this.event ? "event" : this.level && !this.challenge ? this.level.n : this.daily ? "daily" : this.challenge ? "friend" : "duel", hero: this.playerKey }, () => this.elapsed);
    this.resetInput();
    this.startRound();
  }

  // Who the pill of the rivals names: in LIGHTS OUT! the hero ("GULP"; the shadow of level 20 stays unsaid), else what kind
  // of robot it is.
  rivalName(bots) {
    if (LIGHTS_OUT) {
      // By its own name ("BITE", "BOO", "DARK NAP" for a copy); a shadow beside a boss stays unsaid, one alone is "???".
      const told = this.foes.filter((f) => !f.shadow || f.copy);
      return facingNames(told.length ? told : this.foes.slice(0, 1));
    }
    return bots.length > 1 ? "ROBOTS" : this.world.bots[0]?.style?.name ?? "ROBOT";
  }

  // "GULP SCORES", "RIVALS SCORE"; Classic: "ROBOT SCORES".
  scoresWord() {
    const name = LIGHTS_OUT ? this.rivalName(this.world.bots) : "ROBOT";
    return name === rivals("ROBOTS") || name.includes(" + ") ? `${name} SCORE` : `${name} SCORES`;
  }

  // The world on a bot's head tells how strong it is. The champion of a level wears the design its fall gives away.
  rivalWorld(id, index) {
    const { level } = this;
    const power = level ? level.rivals[index].power : this.botRank;
    return rivalWorld(id, power, { seed: level?.n ?? 0, champion: level?.kind === "champion" ? level.n / CHAPTER : 0 });
  }

  onExit(game) {
    playCounts.end("quit"); // a match that ran to its end is counted in finish()
    game?.musicManager?.setTension?.(0);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    this.world?.dispose();
    this.world = null;
    this.paused = false;
    this.pauseOverlay.hide();
    if (this.gameInputWasAttached) {
      game?.input?.attach?.();
      this.gameInputWasAttached = false;
    }
    game?.input?.setTouchControlsEnabled?.(true);
    this.game = null;
  }

  onResize(width, height, game) {
    this.width = Math.max(1, Number(width) || 1);
    this.height = Math.max(1, Number(height) || 1);
    this.world?.resize(this.width, this.height, game?.dpr ?? 1);
  }

  // Control places in the design box; left-handed mirrors them.
  setControls(leftHanded) {
    this.leftHanded = Boolean(leftHanded);
    const side = this.leftHanded ? mirrorX : (c) => c;
    this.ctl = { stick: side(STICK), shoot: side(BTN_SHOOT), jump: side(BTN_JUMP), power: side(BTN_POWER) };
  }

  startRound() {
    // Lines from the last round go; the first round of a player's first match on this map gets its tip.
    this.secretLine = null;
    this.tipLine = null;
    this.downLine = null;
    this.glimSays = null;
    this.powerLine = null;
    // The first match ever starts with a lesson (tower/firstMinutes.js) that shows what the tip of TOWER only says.
    this.lesson = null;
    if (this.round === 0 && this.tutorial && this.mapId === "tower" && !this.champions) this.lesson = createLesson(this.world.map);
    const { map } = this.world;
    // LIGHTS OUT! A boss of the story: Glim first says how to beat its trick (its own line is in the intro).
    const boss = LIGHTS_OUT && this.round === 0 && !this.level?.memory ? bossOf(this.level?.foes) : null;
    if (boss) this.onTip({ id: `boss.${boss.look}`, line: BOSS_WORDS[boss.look].tip, seconds: BOSS_TIP_SECONDS });
    // What the boss or the rival says in the first intro, which then waits until a child has read it.
    this.said = this.round > 0 || !this.level || this.hints || this.again ? null : boss ? BOSS_WORDS[boss.look] : rivalWords(this.level.n, this.foes);
    // A dark copy of a hero of the team: Glim says so, once for each hero.
    const copy = this.round === 0 ? this.foes?.find((f) => f.copy) : null;
    // The copy of a boss has its trick again, and the same tip helps.
    const trick = copy && BOSS_WORDS[copy.look]?.tip;
    if (copy) this.onTip({ id: `copy.${trick ? copy.look : baseOf(copy.look)}`, line: trick ?? copyTip(itemName("hero", baseOf(copy.look))), seconds: BOSS_TIP_SECONDS });
    if (this.round === 0 && !this.lesson) {
      // A world map says what its rule does, the first time the player meets that rule.
      if (map.tip) this.onTip({ id: `rule.${map.rules[0]}`, line: map.tip, seconds: RULE_TIP_SECONDS });
      else if (MAP_TIPS[this.mapId]) this.onTip({ id: `map.${this.mapId}`, line: MAP_TIPS[this.mapId] });
    }
    if (this.level?.start) this.onTip({ id: `weapon.${this.level.start}`, line: WEAPON_TIPS[this.level.start] });
    if (this.pendingTip) this.onTip(this.pendingTip);
    this.pendingTip = null;
    // A robot of a new style says what it does, the first time it comes (T-462).
    // It waits for a tip on screen (the map's own rule comes first).
    this.laterTip = null;
    for (const [i, b] of this.world.bots.entries()) {
      if (!b.style || this.lesson) continue;
      // "SNIPER: SHOOTS FROM FAR", or "GULP SHOOTS FROM FAR" in LIGHTS OUT!.
      const who = this.foes ? foeName(this.foes[i]) : "";
      const line = LIGHTS_OUT ? b.style.tip.replace(`${b.style.name}:`, who) : b.style.tip;
      const tip = { id: `style.${b.style.name}`, line, seconds: RULE_TIP_SECONDS + 1 };
      if (this.tipLine) this.laterTip ??= tip;
      else this.onTip(tip);
    }
    if (this.lesson) this.world.resetRound(this.lesson.start, { pickups: false });
    else this.world.resetRound(this.round);
    this.world.setLit(true);
    // The champions drop in and roar before the first round; the intro waits for them (T-395).
    if (this.round === 0 && this.champions && !this.again) {
      for (const b of this.world.bots) b.view?.entrance?.();
      this.world.setCameraFocus?.(this.world.bots[0], { jump: true });
    }
    this.hold = this.slow = this.goT = 0;
    this.hurt = null;
    this.pops = [];
    this.words = [];
    this.bars.clear();
    this.setPhase("intro");
    this.phaseT = this.said ? SAID_SECONDS : this.round === 0 && (!this.again || this.hints || this.lesson) ? INTRO_SECONDS : NEXT_INTRO;
    this.roundT = 0;
    this.stillT = 0;
    this.roundEnded = false;
    this.lastWinner = -1;
    this.playerHitThisRound = false;
  }

  // A press never carries over into the next phase.
  setPhase(phase) {
    this.phase = phase;
    this.phaseAge = 0; // seconds in it, for the words that jump in
    this.clearPresses();
  }

  onWorldEvent(kind, data) {
    const bus = this.game?.eventBus;
    if (kind === "hit" || kind === "down" || kind === "ko") this.lesson?.stop();
    if (kind === "shot") {
      if (data.team === 0) this.lesson?.shot();
      bus?.emit("bullet_fired", this.heard(data));
      if (data.weapon === "plumb") bus?.emit("tower:sfx", { name: "plumb" });
      if (data.team === 0 && data.weapon === "flare") this.stats.flares += 1;
    } else if (kind === "hit") {
      bus?.emit("versus:player_hit", this.heard(data));
      this.hold = HOLD.hit;
      if (data.team === 0) {
        this.playerHitThisRound = true;
        this.hurt = { t: HURT_SECONDS, dir: data.dir ?? 0 };
      }
    } else if (kind === "locker") {
      if (data.team === 0) this.stats.lockers += 1;
    }
    else if (kind === "jump" && data.team === 0) bus?.emit("jump", data);
    else if (kind === "land") { // only a creature has a landing sound; the SPIRE bell covers the rival's
      if (data.team === 0 || !(this.world.hud().bellT > 0)) bus?.emit("land", data);
    }
    else if (kind === "ko") {
      bus?.emit("versus:kill", this.heard(data));
      this.hold = HOLD.ko;
      this.slow = SLOW.seconds + SLOW.back;
      if (Number.isFinite(data.x) && !this.settings.reduceFlashing) this.world.zoomTo?.(KO_ZOOM, { x: data.x, y: data.y });
      if (data.winner !== 0) this.hurt = { t: HURT_SECONDS, dir: data.dir ?? 0 };
      this.setPhase("ko");
      this.tipLine = this.powerLine = null; // the knockout is what counts now
      this.lastWinner = data.winner;
      if (data.winner !== 0) {
        this.lostTip();
        this.near = nearMiss({ score: this.world.p1.score, bots: this.world.bots, goal: this.world.goal?.hud() });
      }
      this.stats.rounds.push(data.winner === 0);
      if (data.winner === 0 && data.weapon && !["base", "power", this.arm?.id].includes(data.weapon)) this.stats.pickupKos += 1;
      if (data.winner === 0 && !this.playerHitThisRound) this.stats.cleanRounds += 1;
      this.world.setLit(true);
      this.world.setWinner(data.winner);
    } else if (kind === "down") { // one of two bots is out
      bus?.emit("versus:kill", this.heard(data));
      this.hold = HOLD.down;
      this.downLine = { text: "ONE DOWN, ONE TO GO", t: TIP_SECONDS };
    } else if (kind === "fell") { // knocked out, but it comes back (T-470)
      bus?.emit("versus:kill", this.heard(data));
      this.hold = HOLD.down;
      const { id, left } = this.world.goal.hud();
      if (data.team === 0) {
        this.playerHitThisRound = true;
        this.hurt = { t: HURT_SECONDS, dir: data.dir ?? 0 };
      }
      const price = id === "stars" ? "1 STAR" : "2 SECONDS";
      const free = MEMORY_GOALS.includes(id); // Hush's memories: a knockout costs nothing but time, or one of three falls
      this.downLine = { text: id === "rush" ? `${left} TO GO` : free ? (data.team === 0 ? (id === "six" ? "KNOCKED OUT! THREE TIMES LOSE THE ROUND" : "KNOCKED OUT! GO ON") : "KNOCKOUT! NOW THE LAMPS") : data.team === 0 ? rivals(`KNOCKED OUT: ${price} FOR THE ROBOT`) : `KNOCKOUT: ${price} FOR YOU!`, t: TIP_SECONDS };
    } else if (kind === "latch") { // the relics (tower/relicPowers.js)
      bus?.emit("tower:sfx", { name: "clink" });
      this.words.push({ text: "SWALLOWED!", x: data.x, y: data.y + 2, t: POP_SECONDS, color: STORY_COLORS.spark });
      this.onTip({ id: "relic.latch", line: RELIC_WORDS.latch.tip, seconds: RULE_TIP_SECONDS });
    } else if (kind === "cold") {
      this.words.push({ text: "-2 HEARTS", x: data.x, y: data.y + 2, t: POP_SECONDS, color: TEAM[0] });
      this.onTip({ id: "relic.heart", line: RELIC_WORDS.heart.tip, seconds: RULE_TIP_SECONDS });
    } else if (kind === "jar") {
      bus?.emit("tower:sfx", { name: "pop" });
      this.onTip({ id: "relic.jar", line: RELIC_WORDS.jar.tip, seconds: RULE_TIP_SECONDS });
    } else if (kind === "lens") {
      bus?.emit("tower:sfx", { name: "clink" });
      this.onTip({ id: "relic.lens", line: RELIC_WORDS.lens.tip, seconds: RULE_TIP_SECONDS });
    } else if (kind === "grown") {
      bus?.emit("tower:sfx", { name: "reloaded" });
      this.words.push({ text: "+1 HEART", x: data.x, y: data.y + 1.6, t: POP_SECONDS, color: TEAM[0] });
      this.onTip({ id: "relic.seed", line: RELIC_WORDS.seed.tip, seconds: RULE_TIP_SECONDS });
    } else if (kind === "jar_pop") bus?.emit("tower:sfx", this.heard({ ...data, name: "pop" }));
    else if (kind === "heal") {
      bus?.emit("tower:sfx", { name: "reloaded" });
      this.words.push({ text: "+1 HEART", x: data.x, y: data.y + 1.6, t: POP_SECONDS, color: TEAM[0] });
    } else if (kind === "goal") {
      if (data.what === "star") {
        bus?.emit("tower:sfx", { name: data.team === 0 ? "power_ready" : "dry" });
        this.words.push({ text: data.team === 0 ? "+1 STAR" : rivals("ROBOT GOT IT"), x: data.x, y: data.y + 1, t: POP_SECONDS, color: data.team === 0 ? WIN_INK : TEAM[1] });
        // The rival's star is mostly out of sight: the line says it, so a child knows the stars win, not the fight (first kids test).
        if (data.team !== 0) this.downLine = { text: `${LIGHTS_OUT ? this.rivalName(this.world.bots) : "ROBOT"} GOT A STAR! GET THE NEXT ONE`, t: RULE_TIP_SECONDS };
      } else if (data.what === "lit") {
        bus?.emit("tower:sfx", data.team === 0 ? { name: "lamp" } : this.heard({ ...data, name: "lamp" }));
        if (data.team === 0) this.words.push({ text: "+1 LAMP", x: data.x, y: data.y + 1, t: POP_SECONDS, color: WIN_INK });
      } else if (data.what === "blown") {
        bus?.emit("tower:sfx", { ...this.heard(data), name: "gust" });
        this.downLine = { text: "A LAMP WENT OUT. LIGHT IT AGAIN!", t: RULE_TIP_SECONDS };
      } else if (data.what === "moved") this.downLine = { text: "THE LIGHT MOVES ON!", t: 1.4 };
      else if (data.team === 0) bus?.emit("tower:sfx", { name: "lamp" });
    } else if (kind === "round_end") this.roundEnded = true;
    else if (kind === "dodged") {
      // A robot jumps a spray of the player's shots: a word where it jumps, and once a lesson (T-464, fifth owner:
      // level 1 won by standing and mashing, "the win is not earned").
      this.pops.push({ x: data.x, y: data.y, t: POP_SECONDS });
      if ((this.sprayDodges = (this.sprayDodges ?? 0) + 1) === 2) this.onTip({ id: "rule.spray", line: SPRAY_TIP, seconds: RULE_TIP_SECONDS });
    }
    else if (kind === "quick") this.onTip({ id: "rule.quick", line: QUICK_TIP, seconds: RULE_TIP_SECONDS });
    else if (kind === "glow") this.onTip({ id: "rule.glow", line: GLOW_TIP, seconds: RULE_TIP_SECONDS, urgent: true });
    else if (kind === "pickup" && data.team === 0) {
      bus?.emit("tower:sfx", { name: "pickup" });
      if (WEAPON_TIPS[data.weapon]) this.onTip({ id: `weapon.${data.weapon}`, line: WEAPON_TIPS[data.weapon] });
    }
    else if (kind === "stroke") {
      if (data.team === 0) bus?.emit("tower:sfx", { name: "splash" });
    } else if (kind === "ride") {
      if (data.team === 0) bus?.emit("tower:sfx", { name: "whee" });
    } else if (kind === "toy") {
      const name = TOY_SOUNDS[data.name];
      if (name && !(data.team > 0)) bus?.emit("tower:sfx", { name });
      if (data.name === "loop") for (const x of [data.x, -data.x]) this.world.fx.pick(x, data.y, "#b6ff5a"); // out here, in there
    } else if (kind === "dry") {
      bus?.emit("tower:sfx", { name: "dry" });
    } else if (kind === "reloaded") {
      bus?.emit("tower:sfx", { name: "reloaded" });
    } else if (kind === "sfx") {
      // Two sounds of one kind in the same frame (the twin firework pops) play once.
      if (this.lastSfx?.name !== data.name || this.lastSfx.t !== this.elapsed) bus?.emit("tower:sfx", this.heard(data));
      this.lastSfx = { name: data.name, t: this.elapsed };
    }
    else if (kind === "power") {
      bus?.emit("tower:sfx", { name: data.name });
      // Its name comes with the first use in a match; after that one knows it by its picture.
      if (!this.powerNamed) this.powerLine = { text: powerOf(data.hero).name, t: POWER_LINE_SECONDS };
      this.powerNamed = true;
    } else if (kind === "power_ready") {
      bus?.emit("tower:sfx", { name: "power_ready" });
      // Not over the words of the lesson: the tip then waits for the next time.
      if (!this.lesson?.words) this.onTip({ id: "power", line: "TAP YOUR POWER!", seconds: 2.5 });
    }
    else if (kind === "lamp" || kind === "bounce") {
      if (kind === "lamp") this.lessonLamp();
      bus?.emit("tower:sfx", { name: kind });
    }
    else if (kind === "part") this.onHushPart(data.part);
    else if (kind === "spared") this.onTip({ id: "keeper.spared", line: KEEPER_WORDS.spared, seconds: BOSS_TIP_SECONDS });
    else if (BOSS_SOUNDS[kind]) {
      bus?.emit("tower:sfx", { ...this.heard(data), name: BOSS_SOUNDS[kind] });
      if (kind === "feed") this.onTip({ id: "keeper.feed", line: KEEPER_WORDS.feed, seconds: BOSS_TIP_SECONDS });
      if (kind === "ringoff") this.downLine = { text: KEEPER_WORDS.off, t: 2 };
      if (kind === "play") this.downLine = { text: HUSH_WORDS.play[data.what], t: 2.4 };
      if (kind === "aim" && HUSH_WORDS.aim[data.step]) this.glimSays = { text: HUSH_WORDS.aim[data.step], t: GLIM_SAYS_SECONDS };
      if (kind === "glitched") this.downLine = { text: GLITCH_WORDS[data.what === "light" && !data.on ? "dark" : data.what], t: 1.6 };
    }
    else if (kind === "egg") this.onEgg(data);
    else if (kind === "tip") this.onTip(data);
    else if (kind === "surprise") bus?.emit("tower:surprise", data); // its HUD line comes from world.hud()
  }

  // The last fight goes into its next part (tower/bossTricks.js createHush): what Hush says in the intro, and in the dark
  // the voice of Glim from inside him.
  onHushPart(part) {
    if (part > 0 && !this.level) return;
    this.glimSays = null;
    if (part > 0) this.said = HUSH_WORDS.part[part];
    if (HUSH_WORDS.tips[part]) this.onTip({ id: `hush.${part}`, line: HUSH_WORDS.tips[part], seconds: BOSS_TIP_SECONDS });
    if (part === 2) this.glimSays = { text: HUSH_WORDS.aim[0], t: SAID_SECONDS + GLIM_SAYS_SECONDS };
  }

  // Where a sound comes from: left (-1) to right (1) of the player, and how near (1) it is.
  heard(data) {
    if (!Number.isFinite(data?.x) || !this.world) return data;
    const { p1, map } = this.world;
    const dx = shortWay(data.x - p1.x, map);
    const far = Math.hypot(dx, (data.y ?? p1.y) - p1.y);
    return { ...data, pan: Math.max(-0.85, Math.min(0.85, dx / 16)), near: Math.max(0.45, 1 - far / 70) };
  }

  // The lamp of the lesson burns: the tip of TOWER says the same, so it does not come again.
  lessonLamp() {
    if (this.lesson?.step !== "dark") return;
    this.lesson.lampLit();
    saveProgress(seenTip(loadProgress(), "map.tower"));
  }

  // One tick of the lesson: the robot sleeps while it runs, and wakes a moment after it.
  stepLesson(dt) {
    if (!this.lesson) return;
    this.lesson.update(dt);
    if (this.lesson.holds) for (const b of this.world.bots) b.asleep = Math.max(b.asleep, 0.2);
  }

  // A lost round says once what beats the robots (T-460), in the intro of the next round: who stood still most of the
  // round hears to move; else, to shoot from close and to run while it reloads.
  lostTip() {
    if (this.lesson) return;
    const stood = this.roundT > 2 && this.stillT > this.roundT * 0.5;
    const seen = loadProgress().seenTips;
    const id = stood || !seen.includes("lost.move") ? "lost.move" : !seen.includes("lost.close") ? "lost.close" : "lost.reload";
    this.pendingTip = { id, line: LOST_TIPS[id], seconds: RULE_TIP_SECONDS };
  }

  // A secret is saved at once. Only a first find shows the line; n counts the secrets of this map saved so far.
  onEgg({ id, total = 2 }) {
    this.game?.eventBus?.emit("tower:egg", { id });
    const saved = loadProgress();
    if (saved.eggs.includes(id)) return;
    const state = saveProgress(foundEgg(saved, id));
    const prefix = `${EGG_PREFIX[this.mapId] ?? this.mapId}.`;
    const n = state.eggs.filter((e) => e.startsWith(prefix)).length;
    this.secretLine = { text: `SECRET ${n}/${total} · ${SECRET_LINES[id] ?? ""}`.trim(), t: SECRET_SECONDS };
  }

  // A tip shows once per player, ever: { id, line, seconds }.
  onTip({ id, line, seconds = TIP_SECONDS, urgent = false }) {
    const saved = loadProgress();
    // A tip still on screen is not cut short: the new one waits (unsaved) for a later chance. An urgent one (a danger
    // that comes once, like the first robot glow) takes its place.
    if (!line || saved.seenTips.includes(id) || (this.tipLine && !urgent)) return;
    saveProgress(seenTip(saved, id));
    this.tipLine = { text: line, t: seconds };
  }

  update(dt, game) {
    if (this.exitRequested) {
      this.exitRequested = false;
      game?.eventBus?.emit("ui_click", { source: "versus_exit" });
      game?.switchScene?.("menu", { from: "versus", playerCharacterKey: this.playerKey, matchMode: BOT_MODE });
      return;
    }
    if (this.paused) {
      this.pauseOverlay.update(dt);
      return;
    }
    if (this.goT > 0) this.goT -= dt;
    this.stepButtons(dt);
    if (this.hurt && (this.hurt.t -= dt) <= 0) this.hurt = null;
    if (this.glimSays && this.phase !== "ko" && (this.glimSays.t -= dt) <= 0) this.glimSays = null;
    this.pops = this.pops.filter((p) => (p.t -= dt) > 0);
    this.words = this.words.filter((p) => (p.t -= dt) > 0);
    // The breath after a hit: no tick of the world. The presses of the player wait in their latches.
    if (this.hold > 0 && (this.phase === "play" || this.phase === "ko")) {
      this.hold -= dt;
      this.alpha = 1;
      this.world.hold(dt);
      return;
    }
    this.alpha = 0;
    this.elapsed += dt;
    this.phaseAge += dt;
    // The lines run out only while they are drawn (play and ko), so an intro tip or a knockout secret still shows.
    if (this.phase === "play" || this.phase === "ko") {
      for (const key of ["downLine", "secretLine", "tipLine", "powerLine"]) {
        if (this[key] && (this[key].t -= dt) <= 0) this[key] = null;
      }
      if (!this.tipLine && this.laterTip) { this.onTip(this.laterTip); this.laterTip = null; } // a style tip that waited
    }
    if (this.phase === "replay") {
      if (!this.world.replayStep(dt * REPLAY_SPEED)) this.endReplay(game);
      return;
    }
    if (this.phase === "intro") {
      // The camera goes to a champion while it makes its entrance, and back to the player after it.
      const entering = this.world.bots.find((b) => b.view?.entering);
      this.world.setCameraFocus?.(entering ?? null);
      if (!entering) this.phaseT -= dt;
      if (this.phaseT <= 0) {
        this.setPhase("play");
        this.goT = GO_SECONDS;
        game?.eventBus?.emit("tower:sfx", { name: "go" });
        this.world.setLit(false);
      }
    } else if (this.phase === "play") {
      this.stepLesson(dt);
      if (!this.lesson?.holds) this.roundT += dt;
      if (this.world.p1.stillT > 0.9) this.stillT += dt; // how much of the round the player stood (T-460)
      // A match with a goal ends by its stars or its light, so it stays dark: there the clock is not shown, and the lights
      // that came on at 60 s took the first kids by surprise ("all the lights opened in the whole house").
      if (this.roundT >= this.lightsOnAfter && !this.world.goal && !this.world.isLit()) this.world.setLit(true);
    }
    // After a knockout time runs slowly for a moment, then it catches up.
    let speed = 1;
    if (this.phase === "ko" && this.slow > 0) {
      this.slow -= dt;
      speed = SLOW.speed + (1 - SLOW.speed) * Math.max(0, 1 - this.slow / SLOW.back) ** 2;
    }
    this.world.step(dt * speed, this.readInput(dt), this.phase !== "intro");
    if (this.phase === "play") this.beat(game);
    stepBars(this.bars, this.world, dt);
    if (this.roundEnded) {
      this.roundEnded = false;
      // A replay only of the player's own point (T-462, fourth owner: "a replay to skip after every point").
      // None of a match with a goal (T-470): what won it was the star, and the next round waits.
      if (this.lastWinner === 0 && !this.world.goal) {
        this.setPhase("replay");
        this.world.startReplay(1.1, 0);
      } else this.endReplay(game);
    }
  }

  // The heartbeat of the music goes faster when the match can end (T-500).
  beat(game) {
    const { p1, p2, bots, goal } = this.world;
    const hearts = bots.reduce((sum, b) => sum + (b.trick === "decoy" ? 0 : Math.max(0, b.hp)), 0);
    game?.musicManager?.setTension?.(tensionOf({ scores: [p1.score, p2.score], hearts: [p1.hp, hearts], goal: goal?.hud() }));
  }

  endReplay(game) {
    this.world.endReplay();
    const { p1, p2 } = this.world;
    if (Math.max(p1.score, p2.score) >= KILLS_TO_WIN) {
      this.finish(game);
    } else {
      this.round += 1;
      this.startRound();
    }
  }

  finish(game) {
    const { p1, p2 } = this.world;
    const winnerIndex = p2.score > p1.score ? 1 : 0;
    const versus = {
      winnerIndex,
      loserIndex: 1 - winnerIndex,
      killsToWin: KILLS_TO_WIN,
      p1Kills: p1.score,
      p2Kills: p2.score,
      p1Deaths: p2.score,
      p2Deaths: p1.score,
      p1Dodges: 0,
      p2Dodges: 0,
      timeSeconds: Math.round(this.elapsed),
    };
    const winnerKills = winnerIndex === 0 ? p1.score : p2.score;
    const stats = {
      ...versus,
      mode: "versus",
      sourceScene: "versus",
      matchMode: BOT_MODE,
      playerCharacterKey: this.playerKey,
      player2CharacterKey: this.botKey,
      botCharacterKey: this.botKey,
      score: winnerKills,
      kills: winnerKills,
      deaths: winnerIndex === 0 ? p2.score : p1.score,
      dodges: 0,
      wave: KILLS_TO_WIN,
      highScore: 0,
    };
    const { state, summary } = recordMatch(loadProgress(), {
      won: winnerIndex === 0,
      playerScore: p1.score,
      botScore: p2.score,
      rounds: this.stats.rounds,
      daily: Boolean(this.daily),
      dailyDay: this.daily?.day,
      pickupKos: this.stats.pickupKos,
      lockers: this.stats.lockers,
      cleanRounds: this.stats.cleanRounds,
      flares: this.stats.flares,
      botHero: this.botKey,
      botHeroes: this.botKeys,
      level: this.level && !this.event && { n: this.level.n, rank: this.botRank },
      event: this.event && { week: this.event.event.week, duel: this.event.duel },
      challenge: Boolean(this.challenge),
      map: this.mapId,
    });
    saveProgress(state);
    playCounts.end(winnerIndex === 0 ? "win" : "loss");
    const result = {
      mode: "versus", sourceScene: "versus", playerCharacterKey: this.playerKey, matchMode: BOT_MODE, stats,
      near: winnerIndex === 0 ? null : this.near,
      progress: summary, daily: Boolean(this.daily), map: this.mapId, botRank: this.botRank,
      playerLook: this.playerLook, botKey: this.botKey,
      // What a challenge link needs (GameOverScene): the twist, the rounds, the upgrades, and the challenge played, if any.
      twist: this.twistId, rounds: [...this.stats.rounds], upgrades: this.upgrades, arm: this.arm, relics: this.relics, challenge: this.challenge,
      // A match on a level: its number, how much weaker its rivals were, and their creatures.
      event: this.event && { duel: this.event.duel, label: this.twist.label },
      level: this.level && !this.event && { n: this.level.n, ease: this.level.ease, short: Boolean(this.level.extra), ...(this.level.links ? { links: this.level.links } : {}) }, botKeys: this.botKeys,
    };
    game.sceneData = { ...game.sceneData, ...result, versusResult: versus };
    // LIGHTS OUT!: the chapter's end film and its memory card come before the Result (story/storyRules.js).
    const card = summary.story?.card;
    const toResult = { scene: "game_over", payload: { ...result, versus } };
    // After the last chapter the game says it is over, and then it is not (scenes/StoryFinaleScene.js).
    const toCard = card && { scene: "story_card", payload: { level: card, next: card === STORY_ENDS ? { scene: "story_finale", payload: { next: toResult } } : toResult } };
    const film = card && { scene: "story_end_film", payload: { chapter: card / 10, next: toCard } };
    if (card === KEY_LEVEL) game.switchScene("story_key", { next: film }); // the player turns the key back before the true ending
    else if (card) game.switchScene(film.scene, film.payload);
    else if (summary.story?.talk) game.switchScene("story_talk", { talk: summary.story.talk, next: { scene: "game_over", payload: { ...result, versus } } });
    else game.switchScene("game_over", { ...result, versus });
  }

  // ---------- input ----------
  resetInput() {
    this.keys.clear();
    this.pointers.clear();
    Object.assign(this.touch, { stickX: 0, stickY: 0, jump: false, shoot: false, power: false });
    this.clearPresses();
  }

  clearPresses() {
    this.latch.jump = this.latch.shoot = this.latch.power = false;
    this.shotBuffer.ticks = 0;
    if (this.world?.p1.coyote < 0) this.world.p1.coyote = 0; // a jump that waits for the landing
  }

  // A pressed button answers at once: it gives a little and shines for a moment.
  stepButtons(dt) {
    for (const id of Object.keys(this.pressed)) this.pressed[id] = this.latch[id] ? PRESS_SECONDS : Math.max(0, this.pressed[id] - dt);
    const { weapon } = this.world.p1;
    if (this.armShown.id !== weapon) this.armShown = { id: weapon, t: ARM_NAME_SECONDS };
    else this.armShown.t -= dt;
  }

  // The input of one tick. It reads and clears the latch, so call it once per tick.
  readInput(dt) {
    const { keys, touch, latch } = this;
    const keyX = (keys.has("ArrowRight") || keys.has("KeyD") ? 1 : 0) - (keys.has("ArrowLeft") || keys.has("KeyA") ? 1 : 0);
    const slow = keys.has("ShiftLeft") || keys.has("ShiftRight");
    const stickX = Math.abs(touch.stickX) > 0.25 ? touch.stickX : 0;
    const input = {
      moveX: keyX !== 0 ? keyX * (slow ? 0.5 : 1) : stickX,
      up: keys.has("ArrowUp") || keys.has("KeyW") || touch.stickY < -0.6,
      down: keys.has("ArrowDown") || keys.has("KeyS") || touch.stickY > 0.6,
      jumpEdge: latch.jump, // only the button jumps: up is for ladders and doors
      upClimbs: true,
      // The world takes dt off the cool-down before it shoots.
      shootEdge: bufferShot(this.shotBuffer, latch.shoot, this.world.p1.cool - dt <= 0),
      powerEdge: latch.power && this.phase === "play",
    };
    latch.jump = latch.shoot = latch.power = false;
    return input;
  }

  toDesign(pointer) {
    const { scale, offsetX, offsetY } = designBoxTransform(this.width, this.height);
    return { x: (pointer.x - offsetX) / scale, y: (pointer.y - offsetY) / scale };
  }

  moveStick(p) {
    const { stick } = this.ctl;
    const dx = (p.x - stick.x) / stick.r;
    const dy = (p.y - stick.y) / stick.r;
    const len = Math.max(1, Math.hypot(dx, dy));
    this.touch.stickX = dx / len;
    this.touch.stickY = dy / len;
  }

  handlePointerDown(pointer) {
    if (this.paused) {
      this.pauseOverlay.handlePointerDown(pointer, this.width, this.height);
      return true;
    }
    const p = this.toDesign(pointer);
    if (this.phase === "replay") {
      if (Math.abs(p.x - BTN_SKIP.x) <= BTN_SKIP.w / 2 + 8 && Math.abs(p.y - BTN_SKIP.y) <= BTN_SKIP.h / 2 + 8) this.endReplay(this.game);
      return true;
    }
    let role = null;
    if (inCircle(p, this.ctl.shoot)) role = "shoot";
    else if (inCircle(p, this.ctl.jump)) role = "jump";
    else if (inCircle(p, this.ctl.power, 6)) role = "power";
    else if (inCircle(p, BTN_PAUSE, 10)) this.setPaused(true);
    else if (this.leftHanded ? p.x > DESIGN_BOX.width - STICK_ZONE_X : p.x < STICK_ZONE_X) role = "stick";
    if (!role) return true;
    this.pointers.set(pointer.id, role);
    if (role === "stick") this.moveStick(p);
    else this.touch[role] = this.latch[role] = true;
    return true;
  }

  handlePointerMove(pointer) {
    if (this.paused) this.pauseOverlay.handlePointerMove(pointer, this.width, this.height);
    else if (this.pointers.get(pointer.id) === "stick") this.moveStick(this.toDesign(pointer));
    return true;
  }

  handlePointerUp(pointer, game) {
    if (this.paused) {
      const tapped = this.pauseOverlay.handlePointerUp(pointer, this.width, this.height);
      if (tapped) this.pressPauseControl(tapped, game);
      return true;
    }
    this.releasePointer(pointer);
    return true;
  }

  handlePointerCancel(pointer) {
    if (this.paused) this.pauseOverlay.handlePointerCancel(pointer);
    else this.releasePointer(pointer);
    return true;
  }

  releasePointer(pointer) {
    const role = this.pointers.get(pointer.id);
    this.pointers.delete(pointer.id);
    if (role === "stick") this.touch.stickX = this.touch.stickY = 0;
    else if (role) this.touch[role] = false;
  }

  // ---------- pause ----------
  setPaused(paused) {
    if (paused === this.paused || !this.world) return;
    this.paused = paused;
    this.resetInput();
    if (paused) {
      this.pauseOverlay.show();
      this.game?.musicManager?.play?.("bgm_pause");
    } else {
      this.pauseOverlay.hide();
      this.game?.musicManager?.play?.("bgm_battle");
    }
  }

  pressPauseControl(id, game) {
    if (id === "resume") {
      game?.eventBus?.emit("ui_click", { source: "pause_resume" });
      this.setPaused(false);
    } else if (id === "quit") {
      this.exitRequested = true;
      this.fired = { id, touch: this.pauseOverlay.layout.quit }; // the tap that leaves the match (Game.tapNow)
    } else {
      const key = id === "sfx" ? "soundEnabled" : "musicEnabled";
      saveSettings({ [key]: !this.settings[key] });
      this.settings = getSettings(); // LESS FLASHING as the system asks for it, not only as saved
      game?.audioManager?.setEnabled?.(this.settings.soundEnabled);
      game?.musicManager?.setEnabled?.(this.settings.musicEnabled);
      game?.eventBus?.emit("ui_click", { source: `pause_${id}` });
    }
  }

  // ---------- drawing ----------
  render(ctx, alpha) {
    const world = this.world;
    if (!world) return;
    // In a pause the clock of the loop runs on and the world does not: the picture keeps its place.
    // The loop clock runs on in a pause, so the first frame after it can come with a smaller alpha and no tick.
    if (!this.paused) this.alpha = Math.max(this.alpha, alpha);
    world.render(this.alpha);
    ctx.drawImage(world.canvas, 0, 0, this.width, this.height);
    this.drawHud(ctx);
    if (this.paused) this.pauseOverlay.render(ctx, this.width, this.height, this.settings);
  }

  // The lesson of the first match: large words, a ring around the lamp to light, and one around SHOOT.
  drawLesson(ctx, over) {
    const { lesson, world, ctl } = this;
    const [head, line] = lesson.words;
    over(head, CENTER_X, 112, displayFont(30), COLORS.text, "center", trackingPx(30));
    over(line, CENTER_X, 137, textFont(14, 700), COLORS.accent, "center", trackingPx(14));
    if (lesson.step !== "dark") return;
    // 0 to 1, about once a second; it stands still with LESS FLASHING.
    const beat = this.settings.reduceFlashing ? 0.5 : 0.5 - 0.5 * Math.cos(this.elapsed * 6);
    const ring = (x, y, r) => {
      ctx.beginPath();
      ctx.arc(x, y, r + 4 + beat * 8, 0, Math.PI * 2);
      ctx.strokeStyle = withAlpha(COLORS.accent, 1 - beat * 0.6);
      ctx.lineWidth = 3.5;
      ctx.stroke();
    };
    const { scale, offsetX, offsetY } = designBoxTransform(this.width, this.height);
    // The lamp that a shot would light from here, and the one of the start when there is none.
    const lamp = lampAhead(world.map, world.p1) ?? lesson.lamp;
    const [sx, sy] = world.toScreen(lamp.x, lamp.y + world.map.floorGap - LAMP_DROP);
    ring((sx - offsetX) / scale, (sy - offsetY) / scale, 11);
    ring(ctl.shoot.x, ctl.shoot.y, ctl.shoot.r);
  }

  drawHud(ctx) {
    const world = this.world;
    const { p1, bots, events, pickups, weapons: WEAPONS } = world;
    const { scale, offsetX, offsetY } = designBoxTransform(this.width, this.height);
    const lit = world.isLit();

    // Words over the arena (over): a dark line around every letter, so they can be read on any picture.
    // In a pause they are away, or "ROUND 1" would stand behind "PAUSED".
    const over = (text, x, y, font, color = COLORS.text, align = "center", caps = 0) => {
      if (this.paused) return;
      inked(ctx, text, x, y, font, align, caps);
      label(text, x, y, font, color, align, caps);
    };
    const label = (text, x, y, font, color = COLORS.text, align = "left", caps = 0) => {
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = "middle";
      ctx.letterSpacing = `${caps}px`;
      ctx.fillText(text, x, y);
    };
    const pill = (x, y, w, h, fill = COLORS.surface2, stroke = COLORS.line) => {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, h / 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    };
    // One line of words in the middle, on a dark plate: no floor or lamp runs through it.
    // size 17 for tips (T-462: the fourth owner found them too small on a phone), 14 for the clock.
    const plate = (text, y, color, size = 14) => {
      ctx.font = textFont(size, 700);
      ctx.letterSpacing = `${trackingPx(size)}px`;
      const w = (ctx.measureText(text)?.width ?? 60) + 24;
      const h = size + 8;
      pill(CENTER_X - w / 2, y - h / 2, w, h, withAlpha(COLORS.bg, 0.82), withAlpha(COLORS.line, 0));
      label(text, CENTER_X, y + 0.5, textFont(size, 700), color, "center", trackingPx(size));
      return w;
    };
    // held: a finger is on it. flash: 1 at the moment of the press, then down to 0.
    const circleButton = (b, held, flash = 0, sign = null) => {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.scale(1 - 0.08 * Math.max(flash, held ? 0.6 : 0), 1 - 0.08 * Math.max(flash, held ? 0.6 : 0));
      ctx.beginPath();
      ctx.arc(0, 0, b.r, 0, Math.PI * 2);
      ctx.fillStyle = withAlpha(COLORS.bg, held ? 0.86 : 0.78); // T-470: arrows and weapons behind it do not shine through
      ctx.fill();
      if (flash > 0) {
        ctx.fillStyle = withAlpha(COLORS.text, 0.4 * flash);
        ctx.fill();
      }
      ctx.strokeStyle = COLORS.lineStrong;
      ctx.lineWidth = b.r > 28 ? 2.5 : 1;
      ctx.stroke();
      sign?.();
      ctx.restore();
    };
    // Hearts of a team, and its rounds as a large number that jumps when it scores.
    const scorePill = (team, x, name) => {
      const [f] = team;
      const color = TEAM[f.team];
      ctx.beginPath();
      ctx.roundRect(x, PILL.y, PILL.w, PILL.h, 14);
      ctx.fillStyle = withAlpha(COLORS.bg, 0.72);
      ctx.fill();
      ctx.strokeStyle = withAlpha(color, 0.8);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const rows = team.length > 1;
      if (!rows) label(name, x + 13, PILL.y + 10.5, textFont(11, 700), COLORS.mutedOn, "left", trackingPx(11));
      team.forEach((g, row) => { // one row of hearts for each fighter
        const y = PILL.y + (rows ? 11 + row * 16.5 : 25.5);
        const empty = withAlpha(COLORS.text, 0.16);
        const left = x + (rows ? 26 : 12);
        if (rows) {
          ctx.globalAlpha = g.hp > 0 ? 1 : 0.35;
          faceSign(ctx, x + 15, y, 6.8, heroTint(g.def.id));
          ctx.globalAlpha = 1;
        }
        if (g.maxHp > HEARTS_MAX) { // many hearts (upgrades, champions): one heart, and a bar
          heart(ctx, left + 7, y, 14, color, empty);
          const [bx, w, h] = [left + 19, rows ? 62 : 76, 8];
          ctx.beginPath();
          ctx.roundRect(bx, y - h / 2, w, h, h / 2);
          ctx.fillStyle = empty;
          ctx.fill();
          ctx.save();
          ctx.clip();
          ctx.fillStyle = color;
          ctx.fillRect(bx, y - h / 2, (w * Math.max(0, g.hp)) / g.maxHp, h);
          ctx.restore();
          return;
        }
        const step = Math.min(17, (rows ? 82 : 94) / g.maxHp);
        // A strong hit leaves a part of a heart.
        for (let i = 0; i < g.maxHp; i += 1) heart(ctx, left + step * (i + 0.5), y, Math.min(14.5, step * 0.92), color, empty, Math.min(1, Math.max(0, g.hp - i)));
      });
      const jump = this.phase === "ko" && this.lastWinner === f.team ? Math.max(0, 1 - this.phaseAge / 0.45) : 0;
      ctx.save();
      ctx.translate(x + PILL.w - 20, PILL.y + PILL.h / 2 + 1.5);
      ctx.scale(1 + jump * 0.7, 1 + jump * 0.7);
      label(String(f.score), 0, 0, displayFont(27), COLORS.text, "center");
      ctx.restore();
    };

    ctx.save();
    // The sounds of a rival as ripples in the world: that is how one finds it in the dark.
    for (const e of events) {
      if (e.t > 0.8 || !bots.includes(e.who)) continue;
      const [sx, sy] = world.toScreen(e.x, e.y);
      ctx.strokeStyle = withAlpha(COLORS.p2, (1 - e.t / 0.8) * 0.85);
      ctx.lineWidth = (e.loud ? 2 : 1.2) * scale;
      const r = ((e.loud ? 10 : 4) + e.t * (e.loud ? 46 : 16)) * scale;
      ctx.beginPath();
      const onFloor = e.kind === "step" || e.kind === "land";
      const mark = onFloor && TELL_MARKS[e.who?.def.member.tellMark];
      if (mark) mark(ctx, sx, sy, r); // a hero's own shape, with the same ink
      else ctx.ellipse(sx, sy, r, onFloor ? r * 0.35 : r, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // The name of a pickup shows with the lights on, or when the player is near it.
    // Two names on one place read as none: only the nearer one stays.
    const named = this.phase !== "play" ? [] : pickups.filter((p) => p.wait <= 0 && (lit || (Math.abs(p.x - p1.x) < 7 && Math.abs(p.y - p1.y) < 1.5)))
      .sort((a, b) => Math.abs(a.x - p1.x) - Math.abs(b.x - p1.x));
    const underButton = (sx, sy) => Object.values(this.ctl).some((c) => Math.hypot((sx - offsetX) / scale - c.x, (sy - offsetY) / scale - c.y) < c.r + 26);
    for (const p of named.filter((q, i) => !named.slice(0, i).some((o) => Math.abs(o.y - q.y) < 1 && Math.abs(o.x - q.x) < 5))) {
      const [sx, sy] = world.toScreen(p.x, p.y + 2.2);
      if (underButton(sx, sy)) continue; // T-470, eleventh owner: names under the buttons read as noise
      over(WEAPONS[p.weapon].name, sx, sy, textFont(12 * scale, 700), WEAPONS[p.weapon].color, "center", trackingPx(12) * scale);
    }
    // The name of a superpower, over the head of its hero.
    if (this.phase === "play" && this.powerLine) {
      const age = POWER_LINE_SECONDS - this.powerLine.t;
      const [sx, sy] = world.toScreen(p1.drawX, p1.drawY + 4.1);
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.powerLine.t / 0.25);
      popIn(ctx, sx, Math.max(sy, 118 * scale) - age * 10 * scale, age, () => over(this.powerLine.text, 0, 0, displayFont(20 * scale), heroTint(this.kit.hero), "center", trackingPx(20) * scale));
      ctx.restore();
    }
    // The hero is out of the picture (a fall into the clouds): a sign at the edge shows where.
    if (this.phase === "play") {
      const [sx, sy] = world.toScreen(p1.drawX, p1.drawY + 1);
      const under = sy > this.height + 6 * scale;
      if (under || sy < -6 * scale) awaySign(ctx, Math.max(40 * scale, Math.min(this.width - 40 * scale, sx)), under ? this.height - 30 * scale : 112 * scale, under ? 1 : -1, scale, this.elapsed);
    }

    // What a superpower does to a rival: it sleeps, or it is blind.
    for (const f of bots) {
      if (f.ko > 0 || !(f.asleep > 0 || f.blind > 0)) continue;
      const [sx, sy] = world.toScreen(f.drawX, f.drawY + 2.4);
      if (f.asleep > 0) {
        for (let i = 0; i < 3; i += 1) {
          const u = (this.elapsed * 0.7 + i / 3) % 1;
          const [zx, zy, z] = [sx + (6 + u * 16) * scale, sy - u * 26 * scale, (4 + u * 3.6) * scale];
          ctx.beginPath(); // a Z of three lines: the one of the font has a bar through it
          ctx.moveTo(zx - z, zy - z);
          ctx.lineTo(zx + z, zy - z);
          ctx.lineTo(zx - z, zy + z);
          ctx.lineTo(zx + z, zy + z);
          ctx.lineJoin = ctx.lineCap = "round";
          for (const [w, ink] of [[5, withAlpha(COLORS.bg, 0.8 * Math.sin(u * Math.PI))], [2.6, withAlpha(TINTS.nap, Math.sin(u * Math.PI))]]) {
            ctx.lineWidth = w * scale;
            ctx.strokeStyle = ink;
            ctx.stroke();
          }
        }
      } else {
        ctx.strokeStyle = TINTS.ray;
        ctx.lineWidth = 2 * scale;
        ctx.beginPath();
        for (let i = 0; i < 3; i += 1) {
          const a = this.elapsed * 5 + (i * Math.PI * 2) / 3;
          ctx.moveTo(sx + (Math.cos(a) * 14 + 3) * scale, sy + Math.sin(a) * 4 * scale);
          ctx.arc(sx + Math.cos(a) * 14 * scale, sy + Math.sin(a) * 4 * scale, 3 * scale, 0, Math.PI * 2);
        }
        ctx.stroke();
      }
    }

    // Hearts over the heads, and the player's shots under its hearts.
    if (this.phase !== "replay") drawBars(ctx, this.bars, world, { scale, team: TEAM, still: this.phase === "intro" });
    if (this.phase !== "replay") this.drawGlowWarnings(ctx, scale);
    if (this.phase === "play" && !this.paused) this.drawDoorHint(ctx, scale);
    const goal = world.goal?.hud();
    if (goal?.mark && this.phase === "play") drawGoalPointer(ctx, world, goal, { width: this.width, height: this.height, scale, t: this.settings.reduceFlashing ? 0 : this.elapsed, color: WIN_INK });
    if (this.hurt) drawHurt(ctx, this.width, this.height, this.hurt.t / HURT_SECONDS, this.hurt.dir, this.settings.reduceFlashing);

    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // Mini map: the tower, the own place, and each loud sound of the bot for a moment.
    ctx.beginPath();
    ctx.roundRect(MAP.x, MAP.y, MAP.w, MAP.h, 10);
    ctx.fillStyle = withAlpha(COLORS.bg, 0.62);
    ctx.fill();
    ctx.strokeStyle = COLORS.lineStrong;
    ctx.lineWidth = 1;
    ctx.stroke();
    const { half, top, floors: FLOORS, ladders: LADDERS } = world.map;
    const mx = (x) => MAP.x + 10 + ((x + half) / (half * 2)) * (MAP.w - 20);
    const my = (y) => MAP.y + MAP.h - 9 - (y / top) * (MAP.h - 18);
    const fx = world.hud();
    if (Number.isFinite(fx.wetLevel)) {
      const wy = my(fx.wetLevel * world.map.floorGap);
      ctx.fillStyle = withAlpha(COLORS.structure, 0.3);
      ctx.fillRect(MAP.x + 10, wy - 4, MAP.w - 20, 5);
    }
    if (world.map.solids) { // the ground of a world map, and its lava
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(MAP.x + 1, MAP.y + 1, MAP.w - 2, MAP.h - 2, 9);
      ctx.clip();
      ctx.fillStyle = withAlpha(COLORS.structure, 0.3);
      for (const b of world.map.solids) ctx.fillRect(mx(b.x0), my(b.y1), mx(b.x1) - mx(b.x0), my(b.y0) - my(b.y1));
      if (world.toys?.lava) {
        ctx.fillStyle = withAlpha(world.toys.lava.warn > 0 ? "#ffb03c" : "#ff6a2a", 0.75);
        ctx.fillRect(MAP.x, my(world.toys.lava.y), MAP.w, MAP.h);
      }
      ctx.restore();
    }
    ctx.strokeStyle = withAlpha(COLORS.structure, 0.7);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (const f of FLOORS) {
      ctx.moveTo(mx(f.x0), my(f.y));
      ctx.lineTo(mx(f.x1), my(f.y));
    }
    ctx.stroke();
    ctx.strokeStyle = withAlpha(COLORS.structure, 0.3);
    ctx.beginPath();
    for (const l of LADDERS) {
      ctx.moveTo(mx(l.x), my(l.y0));
      ctx.lineTo(mx(l.x), my(l.y1));
    }
    ctx.stroke();
    for (const e of events) {
      if (!bots.includes(e.who) || !e.loud) continue;
      ctx.strokeStyle = withAlpha(COLORS.p2, 1 - e.t / 2.5);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mx(e.x), my(e.y) - 2, 3 + e.t * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    // The bell drowns every sound: a mark with a ring that runs out with it (bellT seconds of 3).
    if (fx.bellT > 0) {
      const [bx, by] = [mx(0), my(top) + 6];
      ctx.fillStyle = COLORS.text;
      ctx.beginPath();
      ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = COLORS.text;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(bx, by, 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, fx.bellT / 3));
      ctx.stroke();
    }
    if (goal?.mark) star(ctx, mx(goal.mark.x), my(goal.mark.y) - 4, 6, WIN_INK, COLORS.bg);
    ctx.fillStyle = COLORS.p1;
    ctx.beginPath();
    ctx.arc(mx(p1.drawX), Math.min(MAP.y + MAP.h - 6, Math.max(MAP.y + 6, my(p1.drawY) - 2.5)), 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Round clock: the time until the lights come on.
    if (goal && !this.paused) drawGoalStrip(ctx, goal, CENTER_X, CLOCK_Y + 3, { team: TEAM, gold: WIN_INK });
    else if (this.phase === "play") {
      const left = Math.max(0, Math.ceil(this.lightsOnAfter - this.roundT));
      if (lit) plate("LIGHTS ON", CLOCK_Y, COLORS.accent);
      else if (!this.lesson?.holds) plate(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`, CLOCK_Y, COLORS.text);
    }
    // One small line under the clock: a rival is down, who started a surprise, a secret found, a tip, a wet floor underfoot.
    if (this.phase === "play" && !this.lesson?.words) {
      const wet = Number.isFinite(fx.wetLevel) && p1.onGround && Math.abs(p1.y - fx.wetLevel * world.map.floorGap) < 0.05;
      const line = [this.glimSays?.text, this.downLine?.text, fx.line, this.secretLine?.text, this.tipLine?.text, wet ? "WET FLOOR" : null].find(Boolean);
      if (line && !this.paused) {
        const y = LINE_Y + (goal ? 9 : 3);
        const w = plate(line, y, this.tipLine?.text === line || this.glimSays?.text === line ? WIN_INK : COLORS.text, 17);
        // LIGHTS OUT! A tip is Glim's: he floats at its left end.
        if (LIGHTS_OUT && this.tipLine?.text === line) drawGlim(ctx, CENTER_X - w / 2 - 12, y + Math.sin(this.elapsed * 3) * 2, { mood: "happy", t: this.elapsed * 1000, r: 7, look: this.glimLook, reduce: Boolean(this.settings.reduceFlashing) });
      }
    }

    scorePill([p1], 28, "YOU");
    scorePill(bots, DESIGN_BOX.width - 28 - PILL.w, this.rivalName(bots));
    // The relics worn, under the hearts: pale while the jar fills, once the latch has eaten its shot, and when the heart went cold.
    this.relics.forEach((id, i) => {
      ctx.save();
      ctx.globalAlpha = world.relics?.ready(id) >= 1 ? 1 : 0.35;
      relicGlyph(ctx, id, 43 + i * 28, PILL.y + PILL.h + 17, 11);
      ctx.restore();
    });
    circleButton(BTN_PAUSE, false);
    ctx.fillStyle = COLORS.text;
    ctx.fillRect(BTN_PAUSE.x - 4.5, BTN_PAUSE.y - 5, 3, 10);
    ctx.fillRect(BTN_PAUSE.x + 1.5, BTN_PAUSE.y - 5, 3, 10);

    if (this.phase === "play" && this.lesson?.words) this.drawLesson(ctx, over);

    // Banners.
    if (this.phase === "intro") {
      // A soft shade, so the words stand before the picture and not in it.
      const shade = ctx.createRadialGradient(0, 0, 10, 0, 0, 250);
      shade.addColorStop(0, withAlpha(COLORS.bg, 0.72));
      shade.addColorStop(0.55, withAlpha(COLORS.bg, 0.42));
      shade.addColorStop(1, withAlpha(COLORS.bg, 0));
      ctx.save();
      ctx.translate(CENTER_X, this.round === 0 ? 170 : 146);
      ctx.scale(1.25, this.round === 0 ? 0.4 : 0.26);
      ctx.fillStyle = shade;
      ctx.fillRect(-250, -250, 500, 500);
      ctx.restore();
      popIn(ctx, CENTER_X, INTRO_Y, this.phaseAge, () => over(`ROUND ${this.round + 1}`, 0, 0, displayFont(38), COLORS.text, "center", trackingPx(38)));
      if (this.round === 0) {
        const head = this.daily
          ? `DAILY #${this.daily.number} · ${this.twist.label}`
          : this.challenge
            ? `CHALLENGE · ${goalLine(this.challenge)}`
            : this.event
              ? `EVENT ${this.event.duel}/${EVENT_DUELS} · ${this.twist.label}`
              : this.level
                ? `LEVEL ${this.level.n} · ${levelTitle(this.level)}`
                : `${world.map.name} · VS ${BOT_RANKS[this.botRank]}`;
        over(head, CENTER_X, INTRO_Y + 30, textFont(14, 700), COLORS.accent, "center", trackingPx(13));
        // One more line: what is special here, or what is new. A champion level names its champions and their hearts.
        // T-470: what this match is about, large; a tip of the map waits for round 2.
        if (this.level?.goal && !this.event) over(this.level.memory ? levelNews(this.level) : GOALS[this.level.goal].line, CENTER_X, INTRO_Y + 54, textFont(18, 700), COLORS.text, "center", trackingPx(15));
        else if (this.level && !this.hints) {
          const news = this.champions ? `${this.champions.map((c, i) => (this.foes ? foeName(this.foes[i]) : c.name.toUpperCase())).join(" + ")} · ${levelNews(this.level)}` : this.tipLine?.text ?? (this.event ? this.twist.line : levelNews(this.level));
          over(news, CENTER_X, INTRO_Y + 52, textFont(15, 700), COLORS.text, "center", trackingPx(14));
        }
        // LIGHTS OUT! The boss of the story, or its rival, says its one line, in its own colour.
        if (this.said) over(this.said.says, CENTER_X, INTRO_Y + 78, textFont(16, 700), STORY_COLORS[this.said.tint], "center", trackingPx(14));
        // The first match ever teaches the controls; later matches show no hints.
        if (this.lesson) over(rivals("FIND THE ROBOT IN THE DARK"), CENTER_X, INTRO_Y + 56, textFont(14, 700), COLORS.text, "center", trackingPx(13));
        else if (this.hints) {
          [rivals("FIND THE ROBOT IN THE DARK: WATCH FOR RIPPLES"), "LADDER: STICK UP OR DOWN · LOCKER: STICK DOWN", "SMALL PUSH: QUIET WALK"].forEach((hint, i) =>
            over(hint, CENTER_X, INTRO_Y + 58 + i * 18, textFont(12, 700), COLORS.mutedOn, "center", trackingPx(12)));
        }
      }
      else if (this.tutorial && roundHint(this.round)) over(roundHint(this.round), CENTER_X, INTRO_Y + 30, textFont(14, 700), COLORS.text, "center", trackingPx(13));
      if (this.round > 0 && this.said) over(this.said.says, CENTER_X, INTRO_Y + 29, textFont(18, 700), STORY_COLORS[this.said.tint], "center", trackingPx(15)); // Hush, between the parts of the last fight
      if (this.tipLine && (this.hints || this.round > 0 || !this.level)) over(this.tipLine.text, CENTER_X, INTRO_Y + (this.round === 0 && this.hints ? 118 : 54), textFont(15, 700), COLORS.accent, "center", trackingPx(15));
    } else if (this.phase === "replay") {
      over("REPLAY", CENTER_X, 90, displayFont(20), COLORS.text, "center", trackingPx(20));
      ctx.beginPath();
      ctx.roundRect(BTN_SKIP.x - BTN_SKIP.w / 2, BTN_SKIP.y - BTN_SKIP.h / 2, BTN_SKIP.w, BTN_SKIP.h, 12);
      ctx.fillStyle = withAlpha(COLORS.bg, 0.7);
      ctx.fill();
      ctx.strokeStyle = COLORS.lineStrong;
      ctx.lineWidth = 1;
      ctx.stroke();
      label("SKIP", BTN_SKIP.x, BTN_SKIP.y + 1, textFont(12, 600), COLORS.text, "center", trackingPx(12));
    } else if (this.phase === "play" && this.goT > 0 && !this.lesson?.words) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.goT / 0.2);
      popIn(ctx, CENTER_X, INTRO_Y, this.phaseAge, () => over("GO!", 0, 0, displayFont(42), COLORS.accent, "center", trackingPx(42)));
      ctx.restore();
    } else if (this.phase === "ko" && this.phaseAge > SCORE_WAIT) {
      const won = this.lastWinner === 0;
      popIn(ctx, CENTER_X, 116, this.phaseAge - SCORE_WAIT, () => over(won ? "YOU SCORE!" : this.scoresWord(), 0, 0, displayFont(won ? 38 : 28), won ? WIN_INK : LOSS_INK, "center", trackingPx(won ? 38 : 28)), won ? -0.04 : 0);
    }

    if (this.phase !== "replay") {
      this.drawControls(ctx, { circleButton, over, label });
      this.drawHiddenPickups(ctx, { scale, offsetX, offsetY });
    }
    ctx.restore();
  }

  // A robot about to fire its clip (T-461): a "!" over its head in a ring that fills until the burst. JUMP or hit it.
  drawGlowWarnings(ctx, scale) {
    for (const w of this.words) {
      const [sx, sy] = this.world.toScreen(w.x, w.y + 1.5 + (1 - w.t / POP_SECONDS) * 1.4);
      ctx.globalAlpha = Math.min(1, w.t / 0.25);
      inked(ctx, w.text, sx, sy, displayFont(19 * scale), "center", 0);
      ctx.fillStyle = w.color;
      ctx.fillText(w.text, sx, sy);
      ctx.globalAlpha = 1;
    }
    for (const p of this.pops) {
      const age = 1 - p.t / POP_SECONDS;
      const [sx, sy] = this.world.toScreen(p.x, p.y + 3 + age * 1.2);
      ctx.globalAlpha = Math.min(1, p.t / 0.25);
      ctx.font = displayFont(15 * scale);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 4 * scale;
      ctx.strokeStyle = COLORS.bg;
      ctx.strokeText("DODGED", sx, sy);
      ctx.fillStyle = POP_INK;
      ctx.fillText("DODGED", sx, sy);
      ctx.globalAlpha = 1;
    }
    for (const f of this.world.bots) {
      if (!f.bot?.aiming || f.ko > 0 || (f.haunt && f.rig.state.haunt)) continue; // LIGHTS OUT!: its eyes and its grin are the sign
      const [sx, sy] = this.world.toScreen(f.drawX ?? f.x, (f.drawY ?? f.y) + 3.5);
      const done = Math.min(1, 1 - Math.max(0, f.bot.charge) / (f.bot.chargeAll || 1));
      const r = 11 * scale;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fillStyle = withAlpha(COLORS.bg, 0.75);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sx, sy, r, -Math.PI / 2, -Math.PI / 2 + done * Math.PI * 2);
      ctx.strokeStyle = GLOW_INK;
      ctx.lineWidth = 3 * scale;
      ctx.stroke();
      ctx.fillStyle = GLOW_INK;
      ctx.font = displayFont(16 * scale);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("!", sx, sy + 1 * scale);
    }
  }

  // A door at hand (T-466: the seventh owner never got through one): an arrow up over the nearest door on the floor,
  // bright with the word UP once one stands at it, and a ring round the door it leads to.
  drawDoorHint(ctx, scale) {
    const { p1, toys } = this.world;
    if (!toys?.doors || p1.ko > 0 || !p1.onGround || p1.door) return;
    let near = null;
    for (const d of toys.doors.list) {
      const away = Math.abs(d.x - p1.x);
      if (Math.abs(d.y - p1.y) < 0.1 && away < DOOR_HINT && !(away >= near?.away)) near = { d, away };
    }
    if (!near) return;
    const ready = near.away < DOOR_REACH;
    const ink = withAlpha(COLORS.accent, ready ? 1 : 0.6);
    const [x, y] = this.world.toScreen(near.d.x, near.d.y + (ready ? 4.3 : 3.6));
    const r = (ready ? 8 : 6) * scale;
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y + r * 0.6);
    ctx.lineTo(x - r, y + r * 0.6);
    ctx.fill();
    if (!ready) return;
    ctx.font = displayFont(13 * scale);
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.lineWidth = 4 * scale;
    ctx.strokeStyle = COLORS.bg;
    ctx.strokeText("UP", x, y - r - 2 * scale);
    ctx.fillText("UP", x, y - r - 2 * scale);
    const [ox, oy] = this.world.toScreen(near.d.other.x, near.d.other.y + 1.3);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3 * scale;
    ctx.beginPath();
    ctx.arc(ox, oy, 26 * scale, 0, Math.PI * 2);
    ctx.stroke();
  }

  // A weapon that lies under a button shows through it (T-460: the owner reviewer found one under SHOOT): its picture
  // would be hidden, so a ring in its colour and a small ball stand over the button where it lies.
  drawHiddenPickups(ctx, { scale, offsetX, offsetY }) {
    const { pickups, weapons: WEAPONS } = this.world;
    const buttons = [this.ctl.shoot, this.ctl.jump, this.ctl.power];
    const beat = this.settings.reduceFlashing ? 0.5 : 0.5 - 0.5 * Math.cos(this.elapsed * 5);
    for (const p of pickups) {
      if (p.wait > 0 || !WEAPONS[p.weapon]) continue;
      const [sx, sy] = this.world.toScreen(p.x, p.y + 1.15);
      const at = { x: (sx - offsetX) / scale, y: (sy - offsetY) / scale };
      if (!buttons.some((c) => inCircle(at, c, 10))) continue;
      const color = WEAPONS[p.weapon].color;
      ctx.beginPath();
      ctx.arc(at.x, at.y, 9 + beat * 3, 0, Math.PI * 2);
      ctx.strokeStyle = withAlpha(color, 0.9 - beat * 0.4);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(at.x, at.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  drawControls(ctx, { circleButton, over, label }) {
    const { p1, weapons: WEAPONS } = this.world;
    const { touch } = this;
    const { stick, shoot, jump, power } = this.ctl;
    ctx.beginPath();
    ctx.arc(stick.x, stick.y, stick.r, 0, Math.PI * 2);
    ctx.fillStyle = withAlpha(COLORS.bg, 0.6);
    ctx.fill();
    ctx.strokeStyle = COLORS.lineStrong;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(stick.x + touch.stickX * 26, stick.y + touch.stickY * 26, 18, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.surface2;
    ctx.fill();
    ctx.stroke();
    const flash = (id) => (this.settings.reduceFlashing ? 0.4 : 1) * (this.pressed[id] / PRESS_SECONDS);
    // Pictures on the buttons; on island 1 the words stand there too (T-462: the fourth owner found three unlabelled
    // buttons; it was the first match only).
    const words = this.tutorial || this.level?.chapter === 0;
    const reloading = p1.shots <= 0;
    const base = p1.weapon === "base";
    const armInk = base ? COLORS.text : WEAPONS[p1.weapon].color;
    circleButton(shoot, touch.shoot, flash("shoot"), () => {
      blasterSign(ctx, 0, words ? -6 : base ? 0 : -4, 13, withAlpha(reloading ? COLORS.muted : armInk, reloading ? 0.7 : 1));
      // An empty clip says so, with the seconds left (T-465, sixth owner: "most presses did nothing").
      if (reloading) label(`RELOAD ${Math.ceil(Math.max(0, p1.refill))}`, 0, 14, textFont(11, 700), COLORS.accent, "center", trackingPx(11));
      else if (words) label("SHOOT", 0, 14, textFont(11, 700), COLORS.text, "center", trackingPx(11));
      else if (!base) label(`×${p1.uses}`, 0, 16, textFont(12, 700), armInk, "center");
    });
    circleButton(jump, touch.jump, flash("jump"), () => {
      jumpSign(ctx, 0, words ? -5 : -1, words ? 9 : 11.5, COLORS.text);
      if (words) label("JUMP", 0, 13.5, textFont(11, 700), COLORS.text, "center", trackingPx(11));
    });
    if (this.world.power) {
      this.drawPowerButton(ctx, power, circleButton, flash("power"));
      if (words) label("POWER", power.x, power.y - power.r - 8, textFont(11, 700), COLORS.text, "center", trackingPx(11));
    }
    // Shots left on the SHOOT ring; while the clip is empty the ring fills again.
    const left = p1.shots;
    const total = p1.maxShots;
    if (reloading) {
      ctx.strokeStyle = COLORS.muted;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(shoot.x, shoot.y, shoot.r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - p1.refill / p1.reloadSeconds));
      ctx.stroke();
    }
    ctx.strokeStyle = armInk;
    ctx.lineWidth = 4;
    for (let i = 0; i < left; i += 1) {
      const a0 = -Math.PI / 2 + (i / total) * Math.PI * 2 + 0.12;
      ctx.beginPath();
      ctx.arc(shoot.x, shoot.y, shoot.r, a0, a0 + (Math.PI * 2) / total - 0.24);
      ctx.stroke();
    }
    // The name of a weapon shows for a moment when it is new in the hand.
    if (!base && (this.armShown.t > 0 || this.phase === "intro")) {
      ctx.save();
      ctx.globalAlpha = this.phase === "intro" ? 1 : Math.min(1, this.armShown.t / 0.3);
      over(WEAPONS[p1.weapon].name, shoot.x, shoot.y - 52, textFont(14, 700), armInk, "center", trackingPx(12));
      ctx.restore();
    }
  }

  // The POWER button: the sign of the superpower. Its ring fills with time and hits; full, the button glows and breathes.
  // While a power lasts, the ring runs out.
  drawPowerButton(ctx, b, circleButton, flash = 0) {
    const { charge, left } = this.world.power;
    const tint = heroTint(this.kit.hero);
    const ready = charge >= 1;
    if (ready) {
      const beat = this.settings.reduceFlashing ? 0.5 : 0.5 + 0.5 * Math.sin(this.elapsed * 5);
      const glow = ctx.createRadialGradient(b.x, b.y, b.r * 0.6, b.x, b.y, b.r + 10 + beat * 6);
      glow.addColorStop(0, withAlpha(tint, 0.55));
      glow.addColorStop(1, withAlpha(tint, 0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r + 18, 0, Math.PI * 2);
      ctx.fill();
    }
    circleButton(b, this.touch.power, flash);
    if (ready) {
      ctx.fillStyle = tint;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r - 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = tint;
    ctx.lineWidth = 4;
    ctx.lineCap = "butt";
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r - 1, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (left > 0 ? left : charge));
    ctx.stroke();
    powerGlyph(ctx, this.kit.hero, b.x, b.y, b.r * 0.52, ready ? COLORS.bg : withAlpha(tint, left > 0 ? 1 : 0.55));
  }
}
