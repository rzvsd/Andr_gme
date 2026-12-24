# Handoff: the menu run moves from the PC to the cloud (2026-12-24)

Branch: `claude/project-thread-68to8e`. Task: T-360, "the menu and the first page as smooth, elegant and layered as the
best mobile games". The run was paused between two steps; no source file is half changed. Delete this file when the menu
run is closed.

**Rule that matters most:** every push to `main_2` publishes the game (`.github/workflows/pages.yml`). The owner was asked
about the merge of this branch and has not said yes. No merge without their own yes. `main` is never touched.

## Read in this order
1. `harness/design/lobby.md`: the brief. It wins over the other design files for Home, menu structure and menu motion.
2. `harness/PRD.md`, "Menu run (2026-12-24)": decisions and checks A-360..A-367.
3. `harness/TASKS.md`, "Menu run, phase M-3": T-361..T-367 with the files each task owns.
4. `harness/evidence/T-362`, `T-363`, `T-365`: the reviews so far. `harness/evidence/T-360/plan.md` and `hall-spikes.md`: background.

## What is done
| Part | State |
|---|---|
| Travel between places and the new Home (commit a79dcde) | Done, three reviews |
| T-362 ROAD | Passed review round 2 |
| T-365 flying rewards | Passed review round 3 (commit 03c46e3). They now also play on the map after a level |
| T-363 hero hall and hero page | Built. Review round 1: behaviour pass (4.6 of 5), code review **failed** with 1 major. The fix was not started |
| T-364 book with RECORDS, Settings, free duel | Built, **not reviewed** |
| T-361 top bar, MAP tabs | Built, **not reviewed** |
| T-366 joining work, whole-menu check by four reviewers | Not started |
| T-367 the phone | Not started. The phone still has the version before this run (T-350) |

## What is left, in order
1. **T-363, fix after round 1** (`round-1-code.md`, finding 1): in `src/scenes/WorkshopScene.js` the pictures for the next tab
   are made ahead, but `dress` and `pressGlow` do not start that work again. After any change to the hero the next tab
   opens with dark tiles. Set `aheadMs = nowMs() + WARM_GAP_MS` in both, add the test it describes, take the cheap minors
   along, then review round 2.
2. **Reviews of T-364 and T-361**: behaviour review and code review each, then fixes, at most 5 rounds. Diffs: T-361 is
   `a79dcde..0de693e`; the others are `0de693e..HEAD`, limited to the files each task owns.
   For T-364: `LanternBookScene.js` marks every card of an open tab as seen, also those off the screen. A-363 wants only
   the ones that were visible. RECORDS is missing in the tabs of `src/core/nav.js`.
3. **T-366**, open handoffs:
   - `roadOf` and `roadProgress` are two rules for the next gift: move one to `src/config/progress.js` and use it everywhere.
   - The road can open at an old gift long after a ticket (`ledTo`).
   - The hero page does not read the gift id (`item`) that SEE IN WORKSHOP hands over.
   - Tab dot vanishes in one frame; NOVA's flying star is cut by the top bar; tile pictures come late after a tab slide.
   - `tests/helpers/menuScreens.js` moves the real clock, so a slow machine can make hall, book and workshop tests fail.
     Give it a clock that only the test moves, as `tests/home.test.js` does.
   - Work done ahead at rest had single pieces of 110 to 181 ms (`src/ui/placeCache.js` `warmOne`, `HallScene.js`). Split those over about 30 ms.
   - Decide if the win jump of the hero plays with REDUCE FLASHING.
   - Docs: `docs/ARCHITECTURE.md`, `docs/AGENT_STATE.md`, `DESIGN.md`, `harness/evidence/T-360/report.md`.
   - Then the whole-menu check: four independent reviewers, repeated until all pass in one round, then a safety check.
4. **T-367, the phone** (needs the owner's PC, see below): 20 journeys, worst 55 frames per second or better.
5. Show the owner pictures and ask for the merge in one clear question.

## Known problem: Home can freeze for up to about one second
- Cold start with an empty shader cache: in 5 of 6 logged starts the script waited 0.9 to 1.1 s in one graphics call at the
  hero's first draw, although its shaders were reported ready (`src/scenes/versus/versusHeroLayer.js`).
- Tried, did not help: turning off the shader error check; building the shaders of the other heroes later.
- Not tried: draw the hero once in a tiny off-screen view while the opening is still dark.
- After a match a stop of 0.8 to 1.0 s was seen before; it did not come back in 3 returns and its cause is not proven.
- All of this was seen in a headless browser on the PC. Measure the built game on the phone before changing much.
- A stop no longer spoils the reward show: the show runs on a clock that never jumps more than 90 ms.

## Install, test, build
CI uses Node 20 and Java 21; the PC ran Node 24. No keys or env files are needed for any of this.
```
npm ci
npm test
npm run build
npm run lint:design
npx vite --port 5190 --strictPort
```
Always judge in landscape: 844x390, 891x411 and 800x360.

Android (SDK platform 36, build tools 36.0.0; `.github/workflows/ci.yml` shows a clean install):
```
npm run build && npx cap sync android
cd android && ./gradlew :app:testDebugUnitTest
./gradlew assembleDebug
```
`cap sync` can touch `android/app/capacitor.build.gradle` and `android/capacitor.settings.gradle`; do not commit them when only
line endings changed. A release build without signing data stays unsigned. Signing is the owner's job.

Pictures and films of the running game (Playwright; `strip.py` needs Pillow):
```
node scripts/film/journey.cjs OUTDIR 844x390 mid tap=heroes film=12x60@walk
python scripts/film/strip.py OUTDIR walk sheet.png
node scripts/film/screen.cjs OUTDIR 844x390 SCREEN/STATE     (list: dev/screens.html)
```
A cloud machine has no graphics card, so frame times there say nothing about the phone.

## Only on the owner's PC
- **The phone.** It is reached from the PC over wireless adb. The app on it is signed with the debug key of that PC, so an
  APK built elsewhere cannot be installed over it without removing the app and its saves. Build and install from the PC.
- **Older pictures and logs** in `harness/evidence/*` (git-ignored on purpose), research notes and early reports. Not needed.
- **Backups** of this branch as bundles. Not needed, everything in them is on GitHub.

## Other branches saved from the PC on this day (not part of the menu, nothing to do now)
| Branch | What |
|---|---|
| `pc/inkfall-unfinished` | Five small unfinished edits of the separate game Inkfall, on top of `inkfall` |
| `pc/old-home-t41` | Unfinished Home and Result work of T-41 from November, replaced since |
| `pc/home-settings-first-run` | History of the first Home and Settings run; its result came into `main_2` with PR 7 |

## What the owner wants
- Not simple or plain, not overloaded. Kids must like it and understand it. Keep the soft, squishy movement.
- Players come back, share, change and improve their hero. The hero hall "like Iron man suite".
- Fight: 3 shots then a 3 second pause, 5 full hits to go down, the robot hunts and shoots.
- No real money, prizes, paid random items, accounts or anything that needs legal work.
- Full depth in the reviews.

## How the reviews were run
One task after the other; for each: a verifier who runs all checks, a behaviour reviewer who plays the running game, a code
reviewer, then a fixer. Severity: blocker = broken, false or lost for the player; major = a clear breach of the brief or
something the owner would call unprofessional; the rest is minor. Judge real pictures and film strips, not code alone.
Evidence files hold no private names, paths or network addresses, because the repository is public.
