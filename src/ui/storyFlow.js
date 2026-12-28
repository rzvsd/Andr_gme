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

// What the form screen shows for one hero. state, from the story logic (story/storyRules.js formState):
//   { hero, form: 1 | 4, open, ready, level, price, light }
// open: Cosmic is the player's; ready: its chapter is won and it waits to be opened; level: the one that has to be won
// for that; price and light: what Glim takes for it, and what the player has. Returns the two forms and the one main key:
//   forms: [{ form, name, open, inUse, look }], short: Light still missing, key: { word, sub, act: "use" | "open" | "play", form }
export function formView(state = {}) {
  const hero = String(state.hero ?? "gulp");
  const whole = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const [level, price, light] = [whole(state.level), whole(state.price), whole(state.light)];
  const open4 = Boolean(state.open);
  const ready = !open4 && Boolean(state.ready);
  const form = state.form === 4 && open4 ? 4 : 1;
  const short = Math.max(0, price - light);
  const forms = [1, 4].map((f) => ({ form: f, name: (f === 1 && FORM_WORDS.own[hero]?.name) || FORM_WORDS.names[f], open: f === 1 || open4, inUse: f === form, look: `${hero}${f}` }));
  let key;
  if (open4) {
    const other = form === 4 ? 1 : 4;
    key = { word: FORM_WORDS.use(other), sub: "", act: "use", form: other };
  } else if (!ready) key = { word: FORM_WORDS.play, sub: FORM_WORDS.beat(level), act: "play", form: 4 };
  else if (short) key = { word: FORM_WORDS.play, sub: FORM_WORDS.short(short), act: "play", form: 4 };
  else key = { word: FORM_WORDS.open, sub: FORM_WORDS.costs(price), act: "open", form: 4 };
  return { hero, open4, ready, level, price, light, short, form, forms, key };
}
