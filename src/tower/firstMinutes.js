// The first round of a player's first match (T-404, A-404): the tower goes dark, the robot sleeps and the round clock
// stands until a shot of the player has lit a lamp. So the main idea of the game, a shot makes light, is something the
// player does and not a line to read. Pure: no drawing, no storage; TowerScene.js runs and draws it.
import { rivals } from "../config/rivalWord.js";

const LIGHT_SECONDS = 2.4; // the lamp burns 4 s: time to look at it, and light left to go on
const FIND_SECONDS = 2.2;
const GIVE_UP_SECONDS = 25; // a player who does something else gets the match all the same
const SAME_FLOOR = 0.6;
const NEAR = 4, FAR = 24; // the BLASTER flies 26

const WORDS = {
  dark: ["SHOOT THE LAMP", "SEE WHO IS THERE"],
  missed: ["SHOOT THE LAMP", "TURN TO IT FIRST"], // two shots gone, and no light: the player turned or left the floor
  light: ["LIGHT!", "LAMPS SHOW WHO IS NEAR"],
  find: [rivals("FIND THE ROBOT"), "IT SHINES WHEN IT SHOOTS"],
};
// One more thing to know before each of the next rounds of that match, where the first round had them all.
const ROUND_HINTS = ["", "LADDER: STICK UP OR DOWN", "LOCKER: STICK DOWN TO HIDE", "SMALL PUSH: QUIET WALK", "RIPPLES: SOMEBODY WALKS THERE"];
export const roundHint = (round) => ROUND_HINTS[round] ?? "";

// The lamp a shot from this start lights: the nearest one ahead on its floor, in reach, with no crate in between. Null
// when there is none.
export function lampAhead({ lamps, crates }, start) {
  const ahead = (o) => (o.x - start.x) * start.facing;
  const sameFloor = (o) => Math.abs(o.y - start.y) < SAME_FLOOR;
  const [lamp] = lamps.filter((l) => sameFloor(l) && ahead(l) >= NEAR && ahead(l) <= FAR).sort((a, b) => ahead(a) - ahead(b));
  return lamp && !crates.some((c) => sameFloor(c) && ahead(c) > 0 && ahead(c) < ahead(lamp)) ? lamp : null;
}

// The lesson on this map ({ lamps, crates, spawns }), or null where no start has a lamp ahead: that match starts as
// always. `start`: which of the map's starts the first round takes, so that one tap on SHOOT is all it needs.
export function createLesson(map) {
  const start = map.spawns.findIndex(([player]) => lampAhead(map, player));
  if (start < 0) return null;
  const lamp = lampAhead(map, map.spawns[start][0]);
  let step = "dark", t = 0, shots = 0;
  const go = (next) => { step = next; t = 0; };
  return {
    lamp,
    start,
    get step() { return step; },
    get done() { return step === "done"; },
    // While it runs the robot sleeps and the round clock stands.
    get holds() { return step === "dark" || step === "light"; },
    get words() { return step === "done" ? null : WORDS[step === "dark" && shots >= 2 ? "missed" : step]; },
    shot() { if (step === "dark") shots += 1; },
    lampLit() { if (step === "dark") go("light"); },
    stop() { go("done"); }, // somebody was hit: the match is on
    update(dt) {
      if (step === "done") return;
      t += dt;
      if (step === "dark" && t >= GIVE_UP_SECONDS) go("find");
      else if (step === "light" && t >= LIGHT_SECONDS) go("find");
      else if (step === "find" && t >= FIND_SECONDS) go("done");
    },
  };
}
