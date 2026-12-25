# T-399 report: the join of streams L, C and B

## Try 1 (2026-12-25)
Branch `claude/project-thread-pmmmkd` (PR 19), on origin/main_2 with PR 18 (krrxq8, island levels), PR 17 (7pcl8r,
champions) and stream C merged; conflicts only in PRD and PROGRESS.

Wired: beaten champions are heroes (unlock, kept when worn, powers, upgrades in the workshop, match kit and POWER button,
colour via heroTint); champion levels draw the champions with an entrance the camera follows, the intro names them, the
ticket draws them; hit points past 10 as one bar; the hall has a MEDALS wing and UPGRADE always leads to the upgrades;
LevelsScene shows the flame pay of the level. A champion's workshop has the UPGRADES tab only; look gifts go on Dot.

Tuned (A-372 pass): `tuning.md`. Prices after the first steps rise in a straight line; champion hearts follow the model
player; a player that holds its island's coins meets the champion with more hearts (ticket: UPGRADE; challenge links
carry it).

Checks: `npx vitest run` 1881 passed; `npm run build` passes; stills in `stills/` (stills.mjs); review rounds 1 (3
blockers, 3 majors), 2 (1 blocker, 1 major), 3 (0 blockers, 0 majors) in `round-*-review.md`.

Open minors (round 3): MAKE A TOY BIGGER on Result opens a worn champion's page on UPGRADES; a loss to a champion can
carry the coins over the line; a crafted far level computes the model once; the match intro and a friend's link say
UPGRADE; no power show behind a champion in the workshop. Not checked by anyone: a person playing a whole island, sound.
