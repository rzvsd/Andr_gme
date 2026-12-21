// Glow-up (DDC 7.9). After 10 match wins with one creature (the moment its card turns GOLD and its glow-up card is
// earned) the player may switch it to its brighter look in the Locker: `def.glowUp.tint` on the face and the glass and
// one extra light part (creatures.js). Cosmetic only: the hit box, speed, jump and shots never read it.
// The rules are pure; `wearGlowUp` puts the look on a rig.
import { cardDef, cardProgress } from "./cards.js";
import { getCreature } from "./creatures.js";
import { creatureId } from "../roster.js";

export const glowUpCardId = (id) => `moment.glowup.${creatureId(id)}`;

// The glow-up card of a creature: its rule is the rule of the glow-up, so the two never disagree. Null for a creature
// without glow-up data.
export function glowUpCard(id) {
  return getCreature(creatureId(id))?.glowUp ? cardDef(glowUpCardId(id)) : null;
}

export function glowUpOpen(state, id) {
  const card = glowUpCard(id);
  if (!card) return false;
  const { count, target } = cardProgress(state, card);
  return count >= target;
}

// The saved switch is on and the glow-up is open.
export function wearsGlowUp(state, id) {
  return glowUpOpen(state, id) && (state.glowUps ?? []).includes(creatureId(id));
}

// The card hook: the creature a glow-up card shows in its glow-up look; null for every other card.
export function glowUpOfCard(cardId) {
  const card = cardDef(cardId);
  return card?.creature && card.id === glowUpCardId(card.creature) ? card.creature : null;
}

// Puts the look on an actor of the hero layer ({ rig, motion }). While a trim moment runs, the motion swaps it.
export function wearGlowUp(actor, on) {
  if (!actor.motion.trimming && actor.rig.state.glowUp !== on) actor.rig.setGlowUp(on);
}
