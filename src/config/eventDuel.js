// A duel of the weekly event as a match (config/weeklyEvent.js has its rules). It is a level of the ladder in another dress:
// the map, the robot and the weapon come from the event, the same for everybody; how strong the robot is comes from the
// island the player is on, so the event is as hard as the ladder is for that player. The three duels climb as the island does.

import { CHAPTER, easedLevel, levelFor } from "./levels.js";
import { nextLevel } from "./progress.js";
import { EVENT_DUELS, eventFor, eventNext, eventOf } from "./weeklyEvent.js";

// The level whose robot fights in a duel: of those with one robot, no champion, the first, the middle one and the last.
function ladderLevel(progress, duel) {
  const first = Math.floor((nextLevel(progress) - 1) / CHAPTER) * CHAPTER + 1;
  const single = Array.from({ length: CHAPTER - 1 }, (_, i) => first + i).filter((n) => levelFor(n).rivals.length === 1);
  return single[Math.round(((duel - 1) * (single.length - 1)) / (EVENT_DUELS - 1))];
}

// { event, duel, level }: level is what the match needs (config/levels.js). Each loss on the duel that comes next makes its
// robot weaker, as on the ladder.
export function eventDuel(progress, key, duel) {
  const event = eventFor(key);
  const mine = eventOf(progress, event.week);
  const next = eventNext(mine);
  const n = Math.min(next, Math.max(1, Math.round(Number(duel)) || next)); // a duel that is still shut starts the next one
  const base = easedLevel(ladderLevel(progress, n), n === next ? mine.losses : 0);
  const { map, creatures } = event.duels[n - 1];
  const { arm } = event.twist;
  return Object.freeze({
    event, duel: n,
    level: Object.freeze({ ...base, kind: "event", goal: null, map, creatures, foes: null, arms: [arm], news: [], only: arm, marks: {}, start: arm, champion: null }),
  });
}
