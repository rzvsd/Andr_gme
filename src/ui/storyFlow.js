import { CARD, INTRO } from "../theme/storyTokens.js";
import { FORM_WORDS } from "./storyWords.js";

// Pure functions of time and data for the LIGHTS OUT! story screens (T-486..T-488): no canvas, no save, so the tests
// can read every moment.

const unit = (t) => Math.min(1, Math.max(0, t));
const ramp = (ms, from, len) => unit((ms - from) / len);

// What the intro shows `ms` after its first frame. reduce (REDUCE FLASHING): the four beats are still cards that
// cross-fade, with no white flash, no shake and no flight.
//   beat 0..3, beatT 0..1 inside it, done at INTRO.totalMs
//   lights: the night world, 1 until the blackout, then 0
//   crack 0..1: how far the hairline crack has run; hand 0..1: how far the hand has reached; bitten after the crunch
//   flash 0..1: the white of the crunch (always 0 with reduce); shake: design px of the screen shake
//   eyes 0..1: the two odd eyes in the dark (beat 2); grin 0..1: how much of the grin is drawn (beat 3)
//   fly 0..1: the grin on its way to where SHOOT stands in the match
//   caption: the index into INTRO_CAPTIONS, captionIn 0..1 its fade
export function introAt(ms, { reduce = false } = {}) {
  const t = Math.max(0, Number(ms) || 0);
  const done = t >= INTRO.totalMs;
  const beat = Math.min(3, Math.floor(t / INTRO.beatMs));
  const beatT = unit((t - beat * INTRO.beatMs) / INTRO.beatMs);
  const captionIn = reduce ? 1 : ramp(t, beat * INTRO.beatMs, INTRO.captionInMs);
  if (reduce) {
    // One still per beat: the lit lighthouse, the bite, the eyes, the grin. Each holds, the next cross-fades in over
    // the one before it (`prev`, drawn under it at full strength): never black between two beats.
    return {
      prev: beat > 0 ? introAt((beat - 1) * INTRO.beatMs + 1, { reduce: true }) : null,
      t, done, beat, beatT, caption: beat, captionIn,
      lights: beat <= 1 ? 1 : 0,
      crack: beat >= 1 ? 1 : 0.4,
      hand: beat === 1 ? 1 : 0,
      bitten: beat >= 1,
      flash: 0, shake: 0,
      eyes: beat === 2 ? 1 : 0,
      grin: beat === 3 ? 1 : 0,
      fly: 0,
      fade: beat > 0 ? ramp(t, beat * INTRO.beatMs, INTRO.stillFadeMs) : 1,
    };
  }
  const bitten = t >= INTRO.crunchAtMs;
  const sinceCrunch = t - INTRO.crunchAtMs;
  return {
    t, done, beat, beatT, caption: beat, captionIn,
    lights: 1 - ramp(t, INTRO.blackAtMs, 300),
    crack: ramp(t, INTRO.crackFromMs, INTRO.crunchAtMs - INTRO.crackFromMs) * (bitten ? 1 : 0.85),
    hand: t < INTRO.crunchAtMs ? ramp(t, INTRO.handFromMs, INTRO.crunchAtMs - INTRO.handFromMs) : 1 - ramp(t, INTRO.crunchAtMs, 500),
    bitten,
    // One soft white frame at the bite, under the three-changes-a-second rule: it rises and falls once in 300 ms.
    flash: bitten && sinceCrunch < 300 ? 0.55 * Math.sin((sinceCrunch / 300) * Math.PI) : 0,
    shake: bitten && sinceCrunch < 360 ? 4 * (1 - sinceCrunch / 360) * Math.sin(sinceCrunch / 18) : 0,
    eyes: beat === 2 ? Math.min(ramp(t, 6000, 500), 1 - ramp(t, 8600, 400)) : 0,
    grin: ramp(t, INTRO.grinFromMs, 900),
    fly: ramp(t, INTRO.flyFromMs, INTRO.totalMs - INTRO.flyFromMs - 200),
    fade: 1,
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
