// The relics in the match (story/relics.js; the story plan, "Relics"), for the player only. createRelics(ctx, worn, eyes):
//   Dream Jar: the moment the clip runs empty, a copy of the player stays behind that shows only its eyes. For JAR.lasts
//     seconds the rivals go for it, unless the player shows itself by a shot; a shot that meets it, or a rival that reaches
//     it, makes it pop. Then the jar fills again.
//   Brass Latch: swallows one shot a round.
//   Ember Heart: one heart more (story/relics.js relicHearts), warm while the player moves: the first hit on a player who
//     stands takes it along.
//   Power Cartridge: the POWER button fills faster while the player moves.
//   Crown Lens: every LENS.every seconds on the move the rivals show for a moment in the dark.
//   Root Seed: once a round, after a while on the move without a hit, a lost heart grows back.
// All of them help only a player who moves (`stays`: on one spot for a while, hops included). Without that, standing still and
// tapping SHOOT won 7 of 9 automatic matches of level 41 (T-493), which no level may allow (harness/design/map-rules.md).
// The rules only: `eyes` ({ show(x, y, facing), hide() }) is the picture of the copy.
import { BODY_H } from "./movement.js";
import { STORY_COLORS } from "../theme/storyTokens.js";

export const JAR = Object.freeze({ lasts: 2.4, fills: 11, reach: 1.1, half: 0.55 }); // seconds, seconds, units, units
export const CARTRIDGE = 0.35; // so much more charge
export const LENS = Object.freeze({ every: 11, lasts: 1.4 }); // seconds
export const SEED = Object.freeze({ grows: 9 }); // seconds

export function createRelics({ p1, fx, onEvent, clock, stays, reveal }, worn, eyes) {
  const has = { jar: worn.includes("jar"), latch: worn.includes("latch"), heart: worn.includes("heart"), cartridge: worn.includes("cartridge"), seed: worn.includes("seed"), lens: worn.includes("lens") };
  let looks = 0; // seconds on the move since the lens last showed them
  let grown = 0; // seconds the seed has grown in this round, Infinity once it gave its heart
  let cold = false; // the Ember Heart is spent, until the player starts anew with full hearts
  let latched = false; // the latch has eaten its shot of this round
  let copy = null, left = 0, wait = 0, sinceShot = 0;

  function pop() {
    if (!copy) return;
    fx.pick(copy.x, copy.y + 0.9, STORY_COLORS.dream);
    onEvent("jar_pop", { team: 0, x: copy.x, y: copy.y });
    copy = null;
    eyes.hide();
  }

  return {
    // The clip of the player is empty: the copy stays where the player stands.
    emptied() {
      if (!has.jar || copy || wait > 0 || p1.ko > 0 || stays(p1)) return;
      // What the rivals' heads read of a rival: the player's own fields, but standing here.
      copy = Object.assign(Object.create(p1), { x: p1.x, y: p1.y, vx: 0, vy: 0, facing: p1.facing, onGround: true, climbing: null, locker: null, door: null, ride: null, mount: null, ko: 0, safe: 0, reveal: 1 });
      left = JAR.lasts;
      wait = JAR.fills;
      sinceShot = clock();
      eyes.show(copy.x, copy.y, copy.facing);
      fx.pick(copy.x, copy.y + 0.9, STORY_COLORS.dream);
      onEvent("jar", { team: 0, x: copy.x, y: copy.y });
    },
    // Whom the rivals go for in place of the player, or null.
    lure: () => copy,
    // A shot of a rival that has not met the player may meet the copy, which pops.
    stops(b) {
      if (!copy || b.owner.team === p1.team) return false;
      const met = Math.abs(b.x - copy.x) < JAR.half + Math.abs(b.x - b.prevX) && b.y > copy.y && b.y < copy.y + BODY_H;
      if (met) pop();
      return met;
    },
    // A hit on the player. True: the latch ate it.
    swallows(weapon) {
      if (!has.latch || latched || weapon === "trap" || stays(p1)) return false;
      latched = true;
      fx.pick(p1.x, p1.y + 1, STORY_COLORS.brass);
      onEvent("latch", { team: 0, x: p1.x, y: p1.y });
      return true;
    },
    // The hearts a hit takes along with its own: the Ember Heart of a player who stands.
    chills() {
      if (!has.heart || cold || !stays(p1)) return 0;
      cold = true;
      onEvent("cold", { team: 0, x: p1.x, y: p1.y });
      return 1;
    },
    warm() { cold = false; },
    // A hit on the player: the seed starts again.
    struck() {
      if (grown !== Infinity) grown = 0;
    },
    // How much faster the power charges now.
    hurries: () => (has.cartridge && !stays(p1) ? 1 + CARTRIDGE : 1),
    tick(dt, rivals) {
      if (wait > 0) wait -= dt;
      if (has.seed && p1.hp < p1.maxHp && p1.ko <= 0 && !stays(p1) && (grown += dt) >= SEED.grows && grown !== Infinity) {
        grown = Infinity;
        p1.hp += 1;
        fx.pick(p1.x, p1.y + 1, STORY_COLORS.leaf);
        onEvent("grown", { team: 0, x: p1.x, y: p1.y });
      }
      if (has.lens && p1.ko <= 0 && !stays(p1) && (looks += dt) >= LENS.every) {
        const there = rivals.filter((g) => g.ko <= 0 && !g.out && g.trick !== "decoy"); // a copy of Boo has no body to show
        if (there.length) {
          looks = 0;
          for (const g of there) reveal(g, LENS.lasts);
          onEvent("lens", { team: 0, x: p1.x, y: p1.y });
        }
      }
      if (!copy) return;
      left -= dt;
      const found = rivals.some((g) => g.ko <= 0 && !g.out && Math.hypot(g.x - copy.x, g.y - copy.y) < JAR.reach);
      if (left <= 0 || found || p1.ko > 0 || (p1.lastShot ?? -9) > sinceShot) pop();
    },
    // What the HUD shows: 1 ready, less while it fills or when it is used up.
    ready: (id) => (id === "jar" ? (copy ? 1 : 1 - Math.max(0, wait) / JAR.fills) : id === "latch" ? (latched ? 0 : 1) : id === "heart" ? (cold ? 0 : 1) : id === "seed" ? (grown === Infinity ? 0 : 1) : id === "lens" ? Math.min(1, looks / LENS.every) : 1),
    reset() {
      latched = false;
      grown = 0;
      looks = LENS.every * 0.5; // the first look comes early in a round
      copy = null;
      left = wait = 0;
      eyes.hide();
    },
    hide: () => eyes.hide(), // in a replay
  };
}
