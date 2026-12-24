// Night lights: the glow-up of the Dot family (DDC 7.9). After 10 match wins with one hero (the moment its card turns GOLD
// and its card "AT NIGHT" is earned) the player may switch them on on the hero page: the night side of the planet, with the
// lights of its towns. Cosmetic only: the hit box, speed, jump and shots never read it.
// The rules are pure; `wearGlowUp` puts the look on a rig.
import { cardDef, cardProgress } from "./cards.js";
import { creatureId } from "../roster.js";

// The card of the night lights: its rule is their rule, so the two never disagree. Null for an id that is no hero.
export const glowUpCardId = (id) => `moment.glowup.${creatureId(id)}`;
export const glowUpCard = (id) => cardDef(glowUpCardId(id));

export function glowUpOpen(state, id) {
  const card = glowUpCard(id);
  if (!card) return false;
  const { count, target } = cardProgress(state, card);
  return count >= target;
}

// The saved switch is on and the night lights are open.
export function wearsGlowUp(state, id) {
  return glowUpOpen(state, id) && (state.glowUps ?? []).includes(creatureId(id));
}

// The card hook: the hero a card shows in its night lights; null for every other card.
export function glowUpOfCard(cardId) {
  const card = cardDef(cardId);
  return card?.creature && card.id === glowUpCardId(card.creature) ? card.creature : null;
}

// Puts the look on an actor of the hero layer ({ rig, motion }). While a trim moment runs, the motion swaps it.
export function wearGlowUp(actor, on) {
  if (!actor.motion.trimming && actor.rig.state.glowUp !== on) actor.rig.setGlowUp(on);
}
