import { CARD, INTRO } from "../theme/storyTokens.js";
import { FORM_WORDS } from "./storyWords.js";

// Pure functions of time and data for the LIGHTS OUT! story screens (T-486..T-488): no canvas, no save, so the tests
// can read every moment.

const unit = (t) => Math.min(1, Math.max(0, t));
const ramp = (ms, from, len) => unit((ms - from) / len);

// What the intro shows `ms` after its first frame: ten beats of INTRO.beatMs (storyTokens.js names them).
// reduce (REDUCE FLASHING): each beat is a still card that cross-fades over the one before (`prev`); no white flash, no
// shake, no flight, nothing blinks.
//   beat 0..9, beatT 0..1 inside it, done at INTRO.totalMs, caption: the index into INTRO_CAPTIONS, captionIn 0..1
//   lights 0..1: the night world (1 before the blackout, a dim 0.3 in the quest beat, else 0)
//   lamp: the great lamp burns; windows 0..6: how many family windows are lit, one after another
//   game 0..1: the keeper's game in the lit sky (two players on the rocks, shots that fly), gameT its clock in ms
//   crack 0..1, hand 0..1, bitten: the crack, the hand and the bite; flash 0..1 and shake px: the crunch
//   eyes 0..1: Gulp's two odd eyes in the dark
//   shot: null, or { t 0..1 } while the one shot of beat 6 flies and lights its shooter
//   memories 0..1: the two memory pictures of the quest beat
//   grin 0..1: how much of the grin is drawn; hush 0..1: the other eyes; title 0..1; fly 0..1: the grin to SHOOT
export function introAt(ms, { reduce = false } = {}) {
  const B = INTRO.beat;
  const t = Math.max(0, Number(ms) || 0);
  const done = t >= INTRO.totalMs;
  const beat = Math.min(INTRO.beats - 1, Math.floor(t / INTRO.beatMs));
  const at = beat * INTRO.beatMs; // when this beat began
  const beatT = unit((t - at) / INTRO.beatMs);
  const base = { t, done, beat, beatT, caption: beat };
  if (reduce) {
    // One still per beat, as it stands when the beat is told.
    return {
      ...base, captionIn: 1,
      prev: beat > 0 ? introAt(at - 1, { reduce: true }) : null,
      fade: beat > 0 ? ramp(t, at, INTRO.stillFadeMs) : 1,
      lights: beat <= B.bite ? 1 : beat === B.quest ? 0.3 : 0,
      lamp: beat < B.bite,
      windows: beat === B.light ? 0 : beat <= B.bite ? 6 : beat === B.quest ? 2 : 0,
      game: beat === B.game ? 1 : 0, gameT: 700,
      crack: beat === B.crack || beat === B.bite ? 1 : 0,
      hand: beat === B.bite ? 1 : 0,
      bitten: beat >= B.bite,
      flash: 0, shake: 0,
      eyes: beat === B.gulp ? 1 : 0,
      shot: beat === B.dark ? { t: 0.5 } : null,
      memories: beat === B.quest ? 1 : 0,
      grin: beat >= B.shadow ? 1 : 0,
      hush: beat >= B.shadow ? 1 : 0,
      title: beat === B.title ? 1 : 0,
      fly: 0,
    };
  }
  const bitten = t >= INTRO.crunchAtMs;
  const sinceCrunch = t - INTRO.crunchAtMs;
  const biteAt = B.bite * INTRO.beatMs;
  const questAt = B.quest * INTRO.beatMs;
  const shadowAt = B.shadow * INTRO.beatMs;
  const titleAt = B.title * INTRO.beatMs;
  const sinceShot = t - INTRO.shotAtMs;
  return {
    ...base, captionIn: ramp(t, at, INTRO.captionInMs), prev: null, fade: 1,
    lights: t < questAt ? 1 - ramp(t, INTRO.blackAtMs, 300) : beat === B.quest ? 0.3 * Math.min(ramp(t, questAt, 600), 1 - ramp(t, shadowAt - 500, 400)) : 0,
    lamp: !bitten,
    // The six windows come on one after another in the families beat; in the quest two are won back.
    windows: t < questAt ? (t < INTRO.blackAtMs ? 6 * ramp(t, B.families * INTRO.beatMs + 300, 2700) : 0) : beat === B.quest ? 2 * ramp(t, questAt + 1200, 1800) : 0,
    game: beat === B.game ? Math.min(ramp(t, at, 400), 1 - ramp(t, at + INTRO.beatMs - 400, 400)) : 0,
    gameT: t - B.game * INTRO.beatMs,
    crack: ramp(t, B.crack * INTRO.beatMs + 600, 2600),
    hand: t < INTRO.crunchAtMs ? ramp(t, biteAt + 300, INTRO.crunchAtMs - biteAt - 300) : 1 - ramp(t, INTRO.crunchAtMs, 500),
    bitten,
    // One soft white frame at the bite: it rises and falls once in 300 ms (under three light changes a second).
    flash: bitten && sinceCrunch < 300 ? 0.55 * Math.sin((sinceCrunch / 300) * Math.PI) : 0,
    shake: bitten && sinceCrunch < 360 ? 4 * (1 - sinceCrunch / 360) * Math.sin(sinceCrunch / 18) : 0,
    eyes: beat === B.gulp ? Math.min(ramp(t, at, 500), 1 - ramp(t, at + INTRO.beatMs - 500, 400)) : 0,
    shot: beat === B.dark && sinceShot >= 0 && sinceShot < 1400 ? { t: sinceShot / 1400 } : null,
    memories: beat === B.quest ? Math.min(ramp(t, questAt + 500, 500), 1 - ramp(t, shadowAt - 500, 400)) : 0,
    grin: ramp(t, shadowAt + 300, 1100),
    hush: t < titleAt ? ramp(t, INTRO.hushAtMs, 500) : 1 - ramp(t, INTRO.totalMs - 500, 300),
    title: ramp(t, titleAt + 200, 500) * (1 - ramp(t, INTRO.flyFromMs, 400)),
    fly: ramp(t, INTRO.flyFromMs, INTRO.totalMs - INTRO.flyFromMs - 300),
  };
}

// The memory card `ms` after its first frame (reduce: all at once, nothing moves).
//   rise 0..1: the card comes up and turns face up; replay 0..1: the light runs over its picture once
//   quote 0..1, join 0..1: the hero's line and the ribbon fade in
export function cardAt(ms, { reduce = false } = {}) {
  const t = Math.max(0, Number(ms) || 0);
  if (reduce) return { rise: 1, replay: 1, quote: 1, join: 1 };
  return {
    rise: ramp(t, 0, CARD.riseMs),
    replay: ramp(t, CARD.riseMs * 0.6, CARD.replayMs),
    quote: ramp(t, CARD.quoteAtMs, 300),
    join: ramp(t, CARD.joinAtMs, 300),
  };
}

export const FORM_WINS = 8; // the plan's rule: 8 story wins with the hero AND a beaten champion open form 4

// What the form screen shows for one hero. state, from the story logic (src/story/, joined in T-489):
//   { hero, form: 1 | 4, wins, winsNeeded?, championBeaten, open? }
// `open` wins when the logic sends it; else the plan's rule is used. Returns the two forms and the one main key:
//   forms: [{ form, name, open, inUse, look }], left: wins still to go, key: { word, act: "use" | "play", form }
export function formView(state = {}) {
  const hero = String(state.hero ?? "gulp");
  const need = Math.max(1, Math.floor(Number(state.winsNeeded) || FORM_WINS));
  const wins = Math.max(0, Math.floor(Number(state.wins) || 0));
  const champion = Boolean(state.championBeaten);
  const open4 = typeof state.open === "boolean" ? state.open : wins >= need && champion;
  const form = state.form === 4 && open4 ? 4 : 1;
  const left = Math.max(0, need - wins);
  const forms = [1, 4].map((f) => ({ form: f, name: FORM_WORDS.names[f], open: f === 1 || open4, inUse: f === form, look: `${hero}${f}` }));
  let key;
  if (!open4) key = { word: FORM_WORDS.playToOpen(left), act: "play", form: 4 };
  else {
    const other = form === 4 ? 1 : 4;
    key = { word: FORM_WORDS.use(other), act: "use", form: other };
  }
  return { hero, need, wins: Math.min(wins, need), champion, left, open4, form, forms, key };
}
