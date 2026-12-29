import gulp1 from "./gulp1.js";
import gulp4 from "./gulp4.js";
import nap1 from "./nap1.js";
import nap4 from "./nap4.js";
import dot1 from "./dot1.js";
import dot4 from "./dot4.js";
import gulpdark from "./gulpdark.js";
import boo from "./boo.js";
import bite1 from "./bite1.js";
import bite4 from "./bite4.js";
import mawking from "./mawking.js";
import clunk1 from "./clunk1.js";
import clunk4 from "./clunk4.js";
import ruby from "./ruby.js";
import zip1 from "./zip1.js";
import zip4 from "./zip4.js";
import crash from "./crash.js";
import mochi1 from "./mochi1.js";
import mochi4 from "./mochi4.js";
import thorn from "./thorn.js";
import ray1 from "./ray1.js";
import ray4 from "./ray4.js";
import eclking from "./eclking.js";
import { GUARDIANS } from "./guardians.js";
import hollow from "./hollow.js";
import nova1 from "./nova1.js";
import nova4 from "./nova4.js";
import hoop1 from "./hoop1.js";
import hoop4 from "./hoop4.js";
import keeper from "./keeper.js";
import hushdark from "./hushdark.js";
import hush1 from "./hush1.js";
import hush4 from "./hush4.js";

// LIGHTS OUT! looks (branch codex, docs/lights-out): forms 1 (Baby) and 4 (Cosmic) of Gulp, Nap and Dot, drawn by the
// game's own renderer, ready to play (T-483): each has its baked meshes, the same rig, hit box, speed and jump as its
// base hero, a voice, a tell mark and its sign in the dark (def.haunt, src/hero/haunt.js). They stand apart from ROSTER
// on purpose: Classic, its bots, cards and saves see no change. The Story mode (src/story/) chooses who wears which form.
// gulpdark (Dark Gulp), boo (Boo), mawking (Maw) and ruby (Ruby): the bosses of chapters 1-4 (the ten-chapter story), worn
// only by rivals. Clunk is an Ember now and joins when Ruby is beaten; Bite, new to the game, joins when Maw is (level 30).
// Chapters 5 and 6: Zip joins when Crash is beaten, Mochi (new too) when Thorn is. All have forms 1 and 4. A hero with no
// Chapters 7 and 8: Ray joins when Eclipse is beaten, Nova when the Hollow King is; the six guardians of chapter 8 are the
// old champions, whose meshes they share (`mesh`: the id of the look a def takes its baked mesh from).
// Classic look (Bite, Mochi) gets its row of the roster from its first form (hero/roster.js).
export const LO_LOOKS = [gulp1, gulp4, nap1, nap4, dot1, dot4, clunk1, clunk4, gulpdark, boo, bite1, bite4, mawking, ruby, zip1, zip4, crash, mochi1, mochi4, thorn, ray1, ray4, eclking, ...GUARDIANS, hollow, nova1, nova4, hoop1, hoop4, keeper, hushdark, hush1, hush4];
export const loLook = (id) => LO_LOOKS.find((d) => d.id === id) ?? null;

// The forms of each Story hero, in order. form 1 is the first, form 4 the last of codex's four.
export const FORMS = Object.freeze(Object.fromEntries(["dot", "gulp", "nap", "clunk", "bite", "zip", "mochi", "ray", "nova", "hoop", "hush"].map((id) => [id, Object.freeze([1, 4])])));
// The look id of a hero in a form ("gulp", 4 -> "gulp4"), or the hero itself when it has no such form.
export const formLook = (hero, form) => (FORMS[hero]?.includes(form) ? `${hero}${form}` : hero);
// The hero a look belongs to ("gulp4" -> "gulp"); any other id passes unchanged. Powers, tints and upgrades go by it.
export const baseOf = (id) => loLook(id)?.base ?? id;
// The form of a look (1 or 4), or null for a look that is no form.
export const formOf = (id) => { const d = loLook(id); return d ? d.form ?? Number(d.id.slice(d.base.length)) : null; };

// The worlds the looks wear. Dot's Cosmic form is the village; the others wear nothing.
export const LO_WORLDS = {
  dot4: { colour: "default", design: 0, things: [
    { id: "light", size: 3, down: 0, round: 0 }, { id: "house", size: 2, down: 9, round: 14 }, { id: "mill", size: 2, down: 10, round: 50 },
    { id: "tree", size: 2, down: 15, round: 60 }, { id: "shroom", size: 1, down: 16, round: 26 }, { id: "moon", size: 2, down: 0, round: 30 },
  ] },
};
