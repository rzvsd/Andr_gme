# T-69 round 1, behaviour review

Verdict: **not passed**. Score **4.0 / 5**. 0 blockers, 2 majors, 2 minors.

The muzzle itself is right. Two match actions that worked before no longer work, because shots now fly at 1.15.

## How it was checked
- Full test run: 23 files, 310 tests, all pass. Production build (written outside the repo): passes.
- Browser, port 5187, 844x390, `shots.mjs` run again: bullet and flash at 0.75, 1.15 for base and PLUMB, 0 page errors. The
  server was stopped.
- Headless comparison of the old code (`git archive HEAD`) and the code now, with the real `createTowerWorld` and a stub
  renderer. Heroes: PUDD, CHONK, NINJA, VECTOR (ORIGINAL needs a DOM).

| Case | Before | Now |
|---|---|---|
| Base shot starts the DEPOT firework crate (5 distances x 8 moments: standing and 7 jump times) | 10 to 15 of 40 | 0 of 40, every hero |
| Shooter on a single crate (top 1.1), standing; rival on the floor 5 away; base, WHISPER, BOUNCER, PUNCH | hit with CHONK, NINJA and VECTOR; missed with PUDD | no hit, every hero checked |
| Shooter on the floor, rival on that crate; base | no hit | hit, every hero |
| Bot on that crate, still player on the floor 3 or 6 away, lights on, ranks 0, 3, 5 | knockout in 2.0 to 6.7 s, 3 shots | no knockout in 30 s, 10 to 20 shots, 0 hits, the bot never moves |
| TOWER mug, TOWER chair, DEPOT chicken, SPIRE cuckoo secrets, standing base shot | work (mug and chicken not with every hero) | work with every hero |
| Free bot play against a still player, 40 seeds per map, rank 3 | 13 / 13 / 22 knockouts | 13 / 13 / 22, so no general drop |

## Findings

### 1. Major: the BLASTER can no longer start the DEPOT surprise
- Where: `src/tower/mapEvents.js:26-27` (trigger box top 1.1) against `src/tower/towerWorld.js:31-33, 149` (shot at 1.15).
- What: the firework crate is the main surprise of DEPOT. The direction doc for the maps says a bullet that hits the crate
  starts it. Now the bullet stops at the crate and nothing happens. BUG-043 says only "a standing shot". Jump shots
  failed too (0 of 40), because the shot never starts below 1.15. The builder log shows that BOOMER still does it.
- Fix: the trigger box must use the same top as `shotCrates` (0.09 more). The file is outside the T-69 `owns` list, so the
  orchestrator must allow this one line now, or give it to a named task before the wave is accepted. Add a test that
  a standing base shot starts it. Correct the BUG-043 text.

### 2. Major: a fighter on a crate shoots over a rival on the floor, and the bot gets stuck doing it
- Where: `src/tower/towerWorld.js:427-430` (`sees`) and `:446-457` (the bot stands still and shoots).
- What: from a crate top the shot flies at 2.25 and a body is 1.9 tall, so a level shot always misses. The bot's `sees` test
  accepts any height gap under 1.5, so it stands on the crate and shoots over the player without end. The player has the
  same loss, and a rival on the floor can now hit a fighter on the crate. The crate top went from the better place to the
  worse place. The builder notes and BUGS.md do not name this.
- How often: rare in free play (no stuck run in 120 seeded runs), but it does not end by itself while the player stands still.
- Fix: for level weapons, let the bot shoot only when its muzzle height is inside the rival's body
  (`foe.y < f.y + MUZZLE.y < foe.y + BODY_H`); else it walks on towards the rival and leaves the crate. Add a test
  with the bot on a crate. The player side follows from the fixed muzzle height (D-11): log it in BUGS.md for a decision.

### 3. Minor: single crates no longer cover against BOOMER
- Where: `src/tower/towerWorld.js:149`, `harness/evidence/T-69/crate-shots-after.log`.
- What: a standing BOOMER from 3 away hit the rival behind every single crate (23 of 23 on three maps; before 0 of 23). It is in
  the builder notes but not in BUGS.md.
- Fix: log it in BUGS.md with a decision: accept it, or lower the pellet spread.

### 4. Minor: the crate cover test has no case for the surprise or for a fighter on a crate
- Where: `tests/towerMaps.test.js`, "crate cover on %s".
- What: the suite is green with findings 1 and 2 present.
- Fix: the two cases named in findings 1 and 2.

## Passed
- Start point of bullet, flash and `ARMS.plumb.fire`: standing, mid-jump, landing tick; `colDx` uses the constant.
- PLUMB bot: fewer turns (4.4 to 1.1 per run), 36 runs without a shot against 35 before, all beside crates (builder sweep).
- Base, WHISPER and BOUNCER cover behind a crate. A FLARE that meets a crate still ignites (code read).
- Replay: the knocked-out rig tips over (BUG-040, test). No caller of the removed `view.muzzle`.
- Save, network, empty data and back stack: T-69 does not touch them.

## Note for the orchestrator, not a T-69 finding
With the uncommitted T-207 save mapping in this checkout, an equipped CHONK, NINJA or VECTOR is drawn as PUDD in a match: the
saved id becomes a creature id and `getHeroDef` falls back to PUDD. So the `try-1-verify-*` pictures all show PUDD. The
builder's `after-*` pictures show the real heroes.
