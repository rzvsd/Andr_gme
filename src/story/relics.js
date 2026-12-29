// LIGHTS OUT! The relics (the story plan, "Relics: six powers, three slots"): what the bosses of chapters 2 to 7 guard. Each
// gives a small power in the match, and a player wears up to three. Pure: a save in, answers or a new save out. What they do
// in the match: tower/relicPowers.js (all but the heart itself) and config/heroStrength.js (Ember Heart, a heart more, which
// rides in the HEARTS steps). How they look: ui/relicGlyphs.js.
//
// A save holds only a choice: story.relics, the relics worn, the one put on first at the front. Without it they are put on
// by themselves in the order they are won, while a slot is free, so a save from before the relics wears them at once.

// level: the boss level that gives it. built: false for the ones whose chapter is still to come.
export const RELICS = Object.freeze([
  { id: "jar", level: 20, built: true },
  { id: "latch", level: 30, built: true },
  { id: "heart", level: 40, built: true },
  { id: "cartridge", level: 50, built: true },
  { id: "seed", level: 60, built: true },
  { id: "lens", level: 70, built: true },
].map(Object.freeze));
export const SLOT_LEVELS = Object.freeze([20, 40, 60]); // a slot opens when that level is won
export const RELIC_HEARTS = 1; // what the Ember Heart gives

const levelsWon = (p) => p?.levels?.length ?? 0;
const relicOf = (id) => RELICS.find((r) => r.id === id);
export const relicSlots = (p) => SLOT_LEVELS.filter((n) => n <= levelsWon(p)).length;
export const nextSlot = (p) => SLOT_LEVELS.find((n) => n > levelsWon(p)) ?? null;
export const hasRelic = (p, id) => Boolean(relicOf(id)?.built) && relicOf(id).level <= levelsWon(p);
export const ownedRelics = (p) => RELICS.filter((r) => hasRelic(p, r.id)).map((r) => r.id);
// The relic the boss of level n gives, or null.
export const relicOfLevel = (n) => RELICS.find((r) => r.built && r.level === n)?.id ?? null;

// Put on by themselves: each relic as it is won, when a slot is free at that moment.
function untouched(p) {
  const worn = [];
  for (const { id, level } of RELICS) if (hasRelic(p, id) && worn.length < SLOT_LEVELS.filter((n) => n <= level).length) worn.push(id);
  return worn;
}

// The relics worn, as many as there are slots.
export function relicsWorn(p) {
  const chosen = p?.story?.relics;
  return (Array.isArray(chosen) ? chosen.filter((id) => hasRelic(p, id)) : untouched(p)).slice(0, relicSlots(p));
}

// Reads the choice of a save: undefined when there is none.
export function cleanRelics(raw) {
  return Array.isArray(raw) ? RELICS.map((r) => r.id).filter((id) => raw.includes(id)).sort((a, b) => raw.indexOf(a) - raw.indexOf(b)) : undefined;
}

// A tap on a relic: it comes off, or goes on. With every slot taken the one worn longest makes room.
export function tapRelic(p, id) {
  if (!hasRelic(p, id) || !relicSlots(p)) return p;
  const worn = relicsWorn(p);
  const relics = worn.includes(id) ? worn.filter((r) => r !== id) : [...worn, id].slice(-relicSlots(p));
  return { ...p, story: { ...p.story, relics } };
}

// The first win of a boss level: the choice of the player (if there is one) after its relic. A free slot takes it.
export function withNewRelic(p, id) {
  const chosen = p.story?.relics;
  if (!id || !Array.isArray(chosen) || chosen.includes(id) || relicsWorn(p).length >= relicSlots(p)) return chosen;
  return [...chosen, id];
}

export const relicHearts = (p) => (relicsWorn(p).includes("heart") ? RELIC_HEARTS : 0);

// The relics of a match as a challenge link holds them. The Ember Heart's heart is one of
// the HEARTS steps already; its letter says that it goes cold for who stands (tower/relicPowers.js).
const LETTERS = Object.freeze({ jar: "j", latch: "l", heart: "h", cartridge: "c", seed: "s", lens: "n" });
export const linkRelics = (worn) => (worn ?? []).filter((id) => LETTERS[id]);
export const encodeRelics = (worn) => Object.entries(LETTERS).filter(([id]) => worn?.includes(id)).map(([, c]) => c).join("");
// "jl" -> ["jar", "latch"]; null for anything else than a link this build writes.
export function decodeRelics(text) {
  const ids = Object.entries(LETTERS).filter(([, c]) => String(text).includes(c)).map(([id]) => id);
  return ids.length && encodeRelics(ids) === text ? Object.freeze(ids) : null;
}
