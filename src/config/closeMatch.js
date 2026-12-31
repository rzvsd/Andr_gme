// How near a match is to its end (T-500, "So Close" and "Tension and Release"). Pure numbers: the match (scenes/TowerScene.js)
// hands them in, Result says them and the music plays them.
import { KILLS_TO_WIN } from "./challenge.js";

const NEAR_HEARTS = 2; // so many hearts of the rivals left, and no more than half of what they had
const NEAR_SECONDS = 3; // of the light

// What the player still needed in the round that lost the match, or null when that was much: nothing is said then, for a
// "so close" that is not true is worse than none. bots: { hp, maxHp, trick }; goal: the hud() of tower/matchGoals.js.
// Returns { kind: "hit" | "hearts" | "star" | "light" | "rival", left, match: the round would have won the match }.
export function nearMiss({ score, bots, goal = null }) {
  const say = (kind, left) => ({ kind, left, match: score === KILLS_TO_WIN - 1 });
  if (goal?.id === "stars") return goal.wins - goal.got[0] === 1 ? say("star", 1) : null;
  if (goal?.id === "light") {
    const left = Math.max(1, Math.ceil(goal.wins - goal.got[0]));
    return left <= NEAR_SECONDS ? say("light", left) : null;
  }
  if (goal?.id === "rush") return goal.left === 1 ? say("rival", 1) : null;
  if (goal) return null; // Hush's memories have rules of their own
  const real = bots.filter((b) => b.trick !== "decoy"); // the copy of Boo has no hearts that count
  const sum = (key) => real.reduce((n, b) => n + Math.max(0, b[key]), 0);
  const left = real.reduce((n, b) => n + Math.ceil(Math.max(0, b.hp)), 0); // each on its own: two half hearts are two hits
  if (left < 1 || left > NEAR_HEARTS || left > sum("maxHp") / 2) return null;
  return left === 1 ? say("hit", 1) : say("hearts", left);
}

// How fast the heart of the music beats: 0 as always, 1 when the next point can end the match, 2 when one step of this
// round can. scores and hearts: of the player and of the rivals together.
export function tensionOf({ scores, hearts, goal = null }) {
  const last = [0, 1].filter((side) => scores[side] >= KILLS_TO_WIN - 1); // who can win the match with this round
  if (!last.length) return 0;
  const near = (side) => {
    if (goal?.id === "stars") return goal.wins - goal.got[side] <= 1;
    if (goal?.id === "light") return goal.wins - goal.got[side] <= NEAR_SECONDS;
    if (goal?.id === "rush" && side === 0) return goal.left <= 1;
    if (goal && goal.id !== "rush") return false;
    return hearts[1 - side] <= 1;
  };
  return last.some(near) ? 2 : 1;
}
