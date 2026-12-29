// LIGHTS OUT! The seven families of the story (the ten-chapter story plan, 2026-12-27) and where each hero and old
// champion stands in it. Pure data, words in English (launch). The hall groups the heroes by family and says what each
// one waiting there will be.

export const FAMILIES = Object.freeze([
  Object.freeze({ id: "sprouts", name: "SPROUTS", stands: "LIFE", heroes: Object.freeze(["dot", "mochi"]), chapter: 6 }),
  Object.freeze({ id: "voids", name: "VOIDS", stands: "HUNGER", heroes: Object.freeze(["gulp", "bite"]), chapter: 3 }),
  Object.freeze({ id: "dreamers", name: "DREAMERS", stands: "IMAGINATION", heroes: Object.freeze(["nap"]), chapter: 2 }),
  Object.freeze({ id: "embers", name: "EMBERS", stands: "PASSION", heroes: Object.freeze(["clunk"]), chapter: 4 }),
  Object.freeze({ id: "bolts", name: "BOLTS", stands: "ENERGY", heroes: Object.freeze(["zip"]), chapter: 5 }),
  Object.freeze({ id: "royals", name: "ROYALS", stands: "PRIDE", heroes: Object.freeze(["ray", "nova", "hoop"]), chapter: 7 }),
  Object.freeze({ id: "forgotten", name: "THE FORGOTTEN", stands: "MEMORY", heroes: Object.freeze(["hush"]), chapter: null }), // revealed at the end
]);

// The chapter (1-10) whose end brings a hero who comes later (the plan's "Joins you" column).
const JOINS_AT = Object.freeze({ bite: 3, clunk: 4, zip: 5, mochi: 6, ray: 7, nova: 8, hoop: 9 });

export const familyOf = (hero) => FAMILIES.find((f) => f.heroes.includes(hero)) ?? null;
// The heroes in the order of their families: the hall's row.
export const FAMILY_ORDER = Object.freeze(FAMILIES.flatMap((f) => f.heroes));
export const joinsAt = (hero) => JOINS_AT[hero] ?? null;

// What the old champions become (plan, "Old champions"): Maw and Eclipse are the bosses of chapters 3 and 7, the other six
// guard the relics in chapter 8.
const BOSSES = Object.freeze({ maw: 3, eclipse: 7 });
export const championRole = (id) => (BOSSES[id] ? { kind: "boss", chapter: BOSSES[id] } : { kind: "guardian", chapter: 8 });

// The line under a hero or champion who comes later.
export function laterLine(id, { champion = false } = {}) {
  if (champion) {
    const role = championRole(id);
    return role.kind === "boss" ? `THE BOSS OF CHAPTER ${role.chapter}` : `A RELIC GUARDIAN OF CHAPTER ${role.chapter}`;
  }
  const f = familyOf(id);
  const at = joinsAt(id);
  return [f && `${f.name} · ${f.stands}`, at && `JOINS IN CHAPTER ${at}`].filter(Boolean).join(" · ");
}
// The short word on a pod of who comes later: its family, or what a champion will be.
export const laterTag = (id, { champion = false } = {}) => (champion ? (championRole(id).kind === "boss" ? `BOSS · CH ${championRole(id).chapter}` : "GUARDIAN") : familyOf(id)?.name ?? "LATER");
