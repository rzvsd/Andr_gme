# Tasks — Bullet Dodge Arena

Historical build checklist: `task.md` (Phases 1–8) and `docs/BUILD_PHASES.md`. Context only.

Status: `todo` | `doing` | `done` | `blocked`.
A task is ready when every task in `depends` is `done`.
Tasks with no shared `owns` files can run in parallel.
Every task also runs `npm test` and `npm run build` (A-11) and saves output in `harness/evidence/T-xx/`.
Emulator: `GafferApi36` (start with `emulator -avd GafferApi36`); `adb` lives in `%LOCALAPPDATA%\Android\Sdk\platform-tools`.
Landscape viewport for browser checks: 844x390.

## T-01 Land pending menu and bot edits; stop vitest scanning the worktree
- status: done
- depends: —
- owns: `src/scenes/MenuScene.js`, `src/ai/VersusBotController.js`, `vite.config.js`, `tests/versusBotController.test.js`
- proves: A-10 (tests run once), A-11
- check: `npm test` shows 16 test files; dev server at 844x390: menu shows two columns, PVP and BOT DUEL buttons, Play visible, no clipped text (screenshot); bot burst behaviour covered by a test or a 60 s dev-server run where the bot moves between bursts.

## T-02 Dark arena rendering, reveal timers, divider removed
- status: done
- depends: T-01
- owns: `src/scenes/versus/versusRenderer.js`, `src/scenes/versus/versusConfig.js`, `src/scenes/versus/versusPlayers.js`, `src/scenes/versus/versusProjectiles.js`, `tests/versusDarkArena.test.js` (new)
- proves: A-02, A-04 (divider)
- check: unit test: reveal timer is 0.3 s after fire and 0.5 s after hit, 0 otherwise; dev server at 844x390: three screenshots (idle black with faint platforms and HUD, firing shows shooter, hit shows victim); no divider line; `npm test`, `npm run build`.

## T-03 Edge walls, remove fall deaths
- status: done
- depends: T-01
- owns: `src/systems/VersusCollisionSystem.js`, `src/scenes/versusArena.js`, `src/scenes/versus/versusMatch.js`, `tests/versusCollisionSystem.test.js`, `tests/versusArena.test.js`
- proves: A-03
- check: unit test: a player moving past a bridge end is clamped to the edge and stays grounded; no fall-death path remains; dev server 2-minute run holding left and right: zero fall events in console; `npm test`, `npm run build`.

## T-04 Bug reproduction pass on emulator, log and fix
- status: done
- depends: T-02, T-03, T-05
- owns: `project overview/BUGS.md`, `src/ui/VersusHUD.js`, `src/scenes/GameOverScene.js`, `src/scenes/versus/versusAssets.js`, `src/scenes/VersusGameScene.js`
- proves: A-01, A-04 (ninjas not boxes), A-05
- check: run the debug APK on the emulator; for each of: placeholder boxes, blank HUD values, zero Game Over stats, dead Retry or Menu: reproduce or mark not reproducible; new BUG-032+ rows for what reproduces, fixed in the same task; screenshots of menu, HUD and Game Over after a match with hits; console log of scene switch.

## T-05 Android shell: fullscreen, back key, icon, splash, debug APK on emulator
- status: done
- depends: T-01
- owns: `android/app/src/main/java/`, `android/app/src/main/res/`, `android/app/src/main/AndroidManifest.xml`, `capacitor.config.json`, `android/README.md`, `src/core/Input.js` (only to receive the back key), `.claude/launch.json` (only if an emulator entry helps)
- proves: A-06
- check: `npm run build && npx cap sync android`; `cd android && ./gradlew assembleDebug` (set `JAVA_HOME` to Android Studio's `jbr` if `java` is missing); `adb install`; screenshots: launcher icon, splash, in-game with no status or nav bar; `adb shell input keyevent 4` during a match opens pause or exit confirm (screenshot); `:app:testDebugUnitTest` passes.

## T-06 Audio research: samples page for the owner's pick
- status: done (owner picked C battle / A menu on 2026-10-30)
- depends: T-01
- owns: `dev/audio-lab.html` (new, dev only, not in `dist`), `harness/evidence/T-06/`
- proves: A-07 (owner pick)
- check: a subagent researches options that fit a dark duel game (WebAudio-generated loops first, CC0 sources as fallback with licences noted); the page plays 2–3 loop candidates and a matching SFX set (shoot, hit, kill, dodge, jump, click) in the browser; report lists each candidate with size and licence; task ends `blocked` on the owner's pick, recorded in `harness/PRD.md` Decisions.

## T-07 Audio implementation from the owner's pick
- status: done
- depends: T-06
- owns: `src/audio/`, `public/audio/`, `tests/audioPools.test.js`, `tests/audioMusic.test.js` (new)
- proves: A-07
- check: unit test: music manager switches tracks on scene change and mute stops both; dev server: console lines show SFX after first click and music in menu and battle; mute silences both; emulator: same console lines via `adb logcat`; `npm test`, `npm run build`.

## T-08 FPS overlay and 10-minute soak on emulator
- status: blocked (environment: emulator software GPU gives 4-8 fps and a 14 s cold start; crash-free soak and overlay pass; fps and first-frame to be measured on the owner's phone in T-11)
- depends: T-04, T-07, T-12
- owns: `src/core/Game.js`, `src/main.js`, `index.html`
- proves: A-08
- check: dev-only FPS overlay toggled by `?fps=1` or triple-tap top-left; emulator bot duel for 10 minutes with `adb logcat` saved: no `FATAL`, no ANR; overlay screenshot at minute 9 with average 55+; splash-to-first-frame under 2 s from logcat timestamps.

## T-09 Release APK and signing recipe
- status: done
- depends: T-05, T-12 (final APK size)
- owns: `android/app/build.gradle`, `docs/RELEASE.md` (new), `README.md` (Quick Start section only)
- proves: A-09 (build half)
- check: `./gradlew assembleRelease` produces `app-release-unsigned.apk`; size under 15 MB (`ls -l` saved); `docs/RELEASE.md` gives keystore creation, `keystore.properties` format, signing and `adb install` steps without any secret values; `.gitignore` already excludes keystores.

## T-10 Rewrite GAME_DESIGN.md; update DESIGN.md and README
- status: done
- depends: T-02, T-03
- owns: `docs/GAME_DESIGN.md`, `DESIGN.md`, `README.md` (Game Concept section only), `docs/AGENT_STATE.md`
- proves: A-10
- check: GAME_DESIGN.md describes versus-only, dark arena with reveal rules, no falling, bot duel and local PVP, touch controls as implemented; old wave content removed; DESIGN.md gets dark-arena readability rules; AGENT_STATE.md points to `harness/PROGRESS.md`; `npm run build` still passes.

## T-11 Owner phone test, result recorded
- status: todo
- depends: T-08, T-09, T-10, T-12
- owns: `harness/PRD.md`
- proves: A-09 (phone half); confirms A-01 to A-08 on real hardware
- check: owner installs the release APK (signed per `docs/RELEASE.md`) or sideloads `android/app/build/outputs/apk/debug/app-debug.apk`, plays 10 minutes of bot duel and one PVP round, triple-taps the top-left corner during a match to show the FPS overlay and reads the avg after 2 minutes, notes the time from tap-to-open until the menu appears; reports phone model, Android version, pass or fail per check; result written to PRD Decisions and check statuses.

## T-12 Hero-lab roster in the duel (WebGL layer)
- status: done
- depends: T-02, T-03, T-04
- owns: `src/hero/` (brought in from branch `worktree-design-hero-character`), `src/scenes/versus/versusHeroLayer.js` (new), `src/scenes/versus/versusRenderer.js` (fighter draw path only), `src/scenes/versus/versusAssets.js`, `src/theme/playerRoster.js`, `src/scenes/MenuScene.js` (preview and roster cards), `index.html` (second canvas), `package.json`, `package-lock.json`, `vite.config.js`, `hero-lab.html`, `hero-gallery.html`, `docs/HERO_LAB.md`, `docs/CUSTOMIZATION.md`, `tests/versusHeroLayer.test.js` (new)
- proves: A-04 (hero-lab fighters render), A-02 (reveal rules still hold with the new fighters)
- check: `three` installed; a transparent WebGL canvas sits over the 2D game canvas and resizes with it; in a match each fighter is a hero-lab rig at the fighter's world position, facing, and animation state, visible only while its reveal timer runs (0.3 s fire, 0.5 s hit); menu preview and roster cards show the four heroes; `npm test` (new unit test maps fighter state to layer state), `npm run build` (lab pages excluded from `dist` or kept out of the Android bundle), dev-server screenshots at 844x390 of menu, idle, firing, hit; emulator screenshot of a match with a hero visible.

## T-13 Visual direction: audit, research, three menu mockups
- status: done (research and mockups); owner decision pending
- depends: T-12
- owns: `docs/VISUAL_DIRECTION.md`, `harness/evidence/T-13/`
- proves: none directly; unblocks A-12 to A-17
- check: audit screenshots of menu, match and result at 891x411; research notes with sources for mobile arena games, indie duel games and platform UI rules; reference moodboard; three menu mockups rendered with the real hero rigs; direction document with a recommendation and the open decisions listed.

## T-14 Design tokens and bundled fonts
- status: done (2026-10-31: tokens.js, fonts.js via @fontsource, design box helper, hero layer light presets, rim/spot lights, silhouette and dim; P2 fighter plumbing)
- depends: T-13
- owns: `src/theme/tokens.js` (new), `public/fonts/`, `index.html` (font preload), `tests/tokens.test.js` (new)
- proves: A-14, A-17 (fonts half)
- check: one module exports colours, type scale (4 sizes), spacing scale, motion durations; woff2 files served offline; `grep` finds no hard-coded `#` colours or font strings in `src/scenes/` and `src/ui/`; `npm test` passes.

## T-15 Menu rebuilt in the chosen direction
- status: done (2026-10-31, workflow implement-direction-a; evidence in harness/evidence/T-15/)
- depends: T-14
- owns: `src/scenes/MenuScene.js`, `src/scenes/versus/versusHeroLayer.js` (menu stage lighting only), `src/audio/synthAudio.js` (menu SFX family), `DESIGN.md` (menu rules)
- proves: A-12, A-13, A-17 (sound and press feedback)
- check: screenshots at 891x411 and 844x390 with no overlaps; hit-rect dump shows 48 px targets and 16 px insets; one tap from cold start to a match; reveal flicker on hero switch visible in a 3-frame capture; menu tick/confirm sounds in the console log.

## T-16 Match HUD and arena polish
- status: done (2026-10-31, workflow implement-direction-a; evidence in harness/evidence/T-16/)
- depends: T-14
- owns: `src/ui/VersusHUD.js`, `src/scenes/versus/versusRenderer.js`, `src/scenes/versus/versusEffects.js`, `src/scenes/versus/versusConfig.js`
- proves: A-15
- check: HUD under 8 percent of the height; stage light, lit platform edges, vignette and dust visible on black; reveal rim light and floor spill; kill frame freeze and shake; emulator or phone screenshots idle / reveal / kill; fps on the phone still 55+.

## T-17 Result screen as a beat
- status: done (2026-10-31, workflow implement-direction-a; evidence in harness/evidence/T-17/)
- depends: T-14, T-16
- owns: `src/scenes/GameOverScene.js`
- proves: A-16
- check: split halves in team colours, winner hero spotlit, loser dim, "<NAME> WINS" in the winner colour, REMATCH primary; screenshot at 891x411.

## T-18 Pause screen (Back key) in direction A
- status: done (2026-10-31; evidence in harness/evidence/T-18/)
- depends: T-14, T-16
- owns: `src/scenes/VersusGameScene.js` (pause state and input), `src/ui/VersusPauseOverlay.js` (new), `tests/versusPause.test.js` (new, optional)
- proves: A-12 (one primary per screen), A-17 (press feedback); owner rule: back key = pause / exit confirm
- check: Back or Escape pauses the match (simulation frozen, scene recoloured, HUD still readable), RESUME primary, QUIT TO MENU secondary, SFX and MUSIC toggles; a second Back while paused resumes; screenshot at 891x411 matches `harness/evidence/T-13/mockups/a-pause.jpg`.

## T-19 Arena mockup and owner pick
- status: done (2026-11-02: round 1 A/B too simple; round 2 `mockups/arena-v3.*`, owner picked C, two forts)
- depends: T-16
- owns: `harness/evidence/T-19/`
- proves: A-19 and A-20 (design approval only)
- check: mockup on the 891x411 frame with the real rigs shows the zoomed-out match, layouts C (two forts) and D (open course) with hiding behind a block, shooting over a block, and the shots-left pips; review page published; the owner's pick recorded as a PRD decision row.

## T-20 Shot limit: 3 shots, refill, 3-hit kills
- status: done (2026-11-02; evidence in harness/evidence/T-20/)
- depends: none
- owns: `src/scenes/versus/versusShots.js` (new: clip, refill, damage), `src/scenes/versus/versusProjectiles.js` (fire path), `src/scenes/versus/versusPlayers.js` (respawn refill), `src/scenes/VersusGameScene.js` (pause shifts the refill), `tests/versusShots.test.js` (new, owner-approved for new mechanics). The bot needs no change: its shots go through the same fire path.
- proves: A-18
- check: `npm test` (shot limit, refill timing, 3 hits kill, bot holds the same limit), `npm run build`, headless sim: P1 holds fire 10 s and is visible under half the time; browser check at 891x411.

## T-21 Arena v3 build: zoom out, ledges, blocks, shots-left HUD
- status: done (2026-11-02: layout C built; tests, build, sim, browser and a 1-minute phone run pass. Evidence in harness/evidence/T-21/)
- depends: T-19, T-20
- owns: `src/scenes/versusArena.js`, `src/scenes/versus/versusConfig.js`, `src/scenes/versus/versusPlayers.js` (one-way ledges, drop-down), `src/core/VersusInput.js` (swipe down), `src/systems/VersusCollisionSystem.js` (solid blocks: side and top contact; bullets already stop on platform bodies), `src/ai/VersusBotController.js` (ledge and block use), `src/scenes/versus/versusRenderer.js`, `src/scenes/versus/versusHeroLayer.js` (rig size), `src/ui/VersusHUD.js` (pips), tests for these. Also touched: `src/ai/versusBotCourse.js` (new: bot routes), `src/entities/Player.js` (drop input), `src/scenes/versus/versusEffects.js` (any platform can flash), `src/scenes/VersusGameScene.js` (platform kind, bot platform list)
- proves: A-19, A-20, fixes BUG-038
- check: `npm test`, `npm run build`, browser screenshots at 891x411 and 844x390 compared with the picked layout in `harness/evidence/T-19/mockups/arena-c-*.jpg` or `arena-d-*.jpg`, phone run with the FPS overlay.

## T-22 SHOOT button
- status: doing (2026-11-02: built for VS BOT, owner said go ("dai tu"); tests 25 files / 165, build and a headless scene check pass; left: a visual check (the browser pane was hidden) and the owner's play on the phone, where the APK is installed. The same-phone frame `shoot-friend.jpg` is dropped: VS FRIEND will be online)
- depends: T-21
- owns: `src/core/VersusInput.js` (shoot only from the button; the move zone moves, jumps and drops), `src/ui/VersusHUD.js` (SHOOT button with the shots ring, mute in the top band), `src/scenes/VersusGameScene.js` (button presses), `src/scenes/versus/versusRenderer.js` (button state), tests for these
- proves: A-21, fixes BUG-039
- check: `npm test`, `npm run build`, browser screenshots at 891x411 and 844x390 compared with `harness/evidence/T-22/mockups/shoot-*.jpg`, phone run: holding to move fires nothing, the button fires.

## T-23 Online lobby mockup and owner pick
- status: todo
- depends: T-22
- owns: `harness/evidence/T-23/`
- proves: A-22 (design approval only)
- check: mockups on the 891x411 frame: menu with PLAY ONLINE (QUICK MATCH, INVITE A FRIEND, JOIN), searching with CANCEL, the bot offer after 20 s, host code, join code entry, connection lost; review page published; owner's pick recorded.

## T-24 Match server (Cloudflare Workers + Durable Objects)
- status: todo
- depends: none (can start before T-23)
- owns: `server/` (new: worker, room object, queue object, protocol), `wrangler` dev dependency, `tests/server*.test.js` (new, owner-approved for new mechanics)
- proves: A-23
- check: unit tests on rooms, codes, queue pairing, relay and timeouts; `wrangler dev` run with two scripted clients; no account needed yet.

## T-25 Online match in the game
- status: todo
- depends: T-22, T-23, T-24
- owns: `src/net/` (new: connection, protocol, clock), `src/scenes/VersusGameScene.js` and `src/scenes/versus/*` (online mode: own fighter local, other fighter smoothed, shots relayed, the hit phone decides), menu and lobby screens per T-23, tests for these
- proves: A-24
- check: `npm test`, `npm run build`, phone vs PC browser against the local server: same kills and result on both, rematch, pull the network on one side.

## T-26 Deploy worldwide on the owner's Cloudflare account
- status: blocked (needs the owner's Cloudflare account and login; agents cannot create accounts)
- depends: T-25
- owns: `server/wrangler.toml` (deploy settings), the server address in the app config
- proves: A-25
- check: deploy log; phone vs PC browser over the internet; round-trip times logged; a match with 150 ms added delay stays playable.

## T-27 Google Play readiness for online play
- status: todo
- depends: T-26
- owns: `docs/RELEASE.md`, `docs/PRIVACY.md` (new), `android/app/build.gradle` (version)
- proves: A-26
- check: privacy policy text, Data safety answers, permission list, version bump; owner signs and uploads.

## T-28 Cleanup: old code, tests and worktree
- status: done (2026-11-03)
- depends: none (owner request)
- owns: dead `src/` modules, their tests and sprites, `src/main.js` (scene list), docs that named them, `.claude/worktrees/`
- proves: no unused source module is left; the game still runs
- check: `npm test` (22 files / 158 pass), `npm run build`, usage map from the HTML entry pages (62 of 62 modules used), browser run at 891x411 (menu, match, SHOOT button). Evidence: `harness/evidence/T-28/`.

# Phase 5: direction B "Tower" (planned 2026-11-09)

Order: test on the phone first (T-29), then mockups (T-30), then build. T-23 to T-27 wait until T-39 passes (PRD, Phase 5 decisions).
All Phase 5 work is VS BOT. Colours and fonts come from `src/theme/tokens.js` only.

## T-29 Tower test on the phone (grey box)
- status: dropped (replaced by Phase 6 on 2026-11-10)
- depends: none
- owns: `src/scenes/versusArena.js` (a second, larger test layout behind a dev flag), `src/core/Camera.js` and `src/scenes/versus/versusRenderer.js` (follow camera), `harness/evidence/T-29/`
- proves: A-27
- check: `npm test`, `npm run build`; a grey-box arena 2 screens wide and 2 high with plain floors and gaps; the camera follows the own fighter; browser screenshots at 891x411 and 844x390; debug APK on the owner phone: FPS overlay average, screenshots, and the owner verdict on fighter size. No new art, no mini map yet.

## T-30 Tower mockups and owner pick
- status: dropped (replaced by Phase 6 on 2026-11-10)
- depends: T-29
- owns: `harness/evidence/T-30/`
- proves: A-28
- check: mockups on real screenshots from T-29 for the arena layout (two or three options: floors, gaps, ladders or jump-through ledges, blocks), the mini map, the locker and the four pickups; review page published; the owner pick recorded in the PRD.

## T-31 Tower arena build
- status: dropped (replaced by Phase 6 on 2026-11-10)
- depends: T-30
- owns: `src/scenes/versusArena.js`, `src/scenes/versus/versusConfig.js`, `src/scenes/versus/versusPlayers.js` (movement between floors), `src/scenes/versus/versusProjectiles.js` (shots stop at floors and blocks), `tests/versusArena*.test.js`
- proves: A-29
- check: `npm test` (reachability of every floor, mirror symmetry, no fall deaths, shots stop), `npm run build`, screenshots at 891x411 and 844x390 compared with the T-30 pick.

## T-32 Tells: footsteps, landing, silent walk, own outline
- status: dropped (replaced by Phase 6 on 2026-11-10)
- depends: T-29
- owns: `src/scenes/versus/versusEffects.js`, `src/scenes/versus/versusTells.js` (new), `src/core/VersusInput.js` (walk and run from the stick), `src/audio/synthAudio.js`, `tests/versusTells.test.js` (new)
- proves: A-30
- check: `npm test` (run leaves marks, slow walk leaves none, landing makes a ripple, every sound has a mark), `npm run build`, screenshots of each tell and of the own outline.

## T-33 Mini map with sound marks
- status: dropped (replaced by Phase 6 on 2026-11-10)
- depends: T-31, T-32
- owns: `src/ui/VersusMiniMap.js` (new), `src/ui/VersusHUD.js`, `tests/versusMiniMap.test.js` (new)
- proves: A-31
- check: `npm test` (the mini map data never holds the live position of a hidden fighter; marks fade), `npm run build`, screenshots at 891x411 and 844x390 compared with the T-30 pick; the score pills stay clear.

## T-34 Lockers and reacting objects
- status: dropped (replaced by Phase 6 on 2026-11-10)
- depends: T-31, T-32
- owns: `src/scenes/versus/versusObjects.js` (new), `src/scenes/versusArena.js` (object places only), `tests/versusObjects.test.js` (new)
- proves: A-32
- check: `npm test` (no sound and no shot inside a locker, a shot at the locker hits, the lamp swings 2 s or more), `npm run build`, screenshots.

## T-35 Four weapon pickups
- status: dropped (replaced by Phase 6 on 2026-11-10)
- depends: T-31
- owns: `src/scenes/versus/versusPickups.js` (new), `src/scenes/versus/versusShots.js`, `src/scenes/versus/versusProjectiles.js` (pickup shots only), `tests/versusPickups.test.js` (new)
- proves: A-33
- check: `npm test` (uses, reveal time per weapon, base gun unchanged, the trap never kills from full health), `npm run build`, screenshots of each pickup in use. Not in parallel with T-31: both own `versusProjectiles.js`.

## T-36 Bot for the tower
- status: dropped (replaced by Phase 6 on 2026-11-10)
- depends: T-31, T-32, T-35
- owns: `src/ai/VersusBotController.js`, `src/ai/versusBotCourse.js`, `tests/versusBot*.test.js`
- proves: A-34
- check: `npm test`, `npm run build`, headless sim of 5 matches: the bot changes floors, goes to sound marks, takes pickups, is never stuck over 10 s; log saved.

## T-37 Meeting rules: timer, centre pickup, lights-on overtime
- status: dropped (replaced by Phase 6 on 2026-11-10)
- depends: T-31, T-35
- owns: `src/scenes/VersusRoundManager.js`, `src/scenes/versus/versusMatch.js`, `tests/versusRound*.test.js`
- proves: A-35
- check: `npm test`, `npm run build`, headless sim with two passive fighters: every round ends within 90 s.

## T-38 Reveal replay
- status: dropped (replaced by Phase 6 on 2026-11-10)
- depends: T-31
- owns: `src/scenes/versus/versusReplay.js` (new), `src/scenes/VersusGameScene.js` (replay state), `src/scenes/versus/versusRenderer.js` (lights-on pass), `tests/versusReplay.test.js` (new)
- proves: A-36
- check: `npm test` (recorder keeps positions and shots of one round, playback matches), `npm run build`, screenshots of the replay; a tap skips it. Not in parallel with T-29 or T-37 work on the same files.

## T-39 Owner phone test of the tower
- status: dropped (replaced by Phase 6 on 2026-11-10)
- depends: T-33, T-34, T-36, T-37, T-38
- owns: `harness/evidence/T-39/`
- proves: A-37
- check: debug APK on the owner phone; the owner plays 10 minutes against the bot and reports: crash or not, FPS, and "one more match" yes or no; result written to the PRD.

# Phase 6: delivery (planned 2026-11-10)

The owner gave the project to Claude on 2026-11-10: "make it a delivery ready game". Claude decides; see PRD Phase 6.
Phase 5 tasks T-29 to T-39 are dropped: the tower lab was built, the owner said its look is good, and T-40 made it the match.
What Phase 5 still wanted lives here: bot (T-44), replay (T-45), phone run (T-43). Online (T-23 to T-27) waits until T-48.

## T-40 Tower match in the game
- status: done
- depends: none
- owns: `src/tower/`, `src/scenes/TowerScene.js`, `src/main.js`
- proves: A-38
- check: `npm test`, `npm run build`, browser run at 891x411 from the menu to the result screen. Evidence: `harness/evidence/T-40/report.md`.

## T-41 Menu and result screen show only what works
- status: superseded by T-53 and T-54 (2026-12-09)
- depends: T-40
- owns: `src/scenes/MenuScene.js`, `src/config/versusMatchMode.js`, `src/scenes/GameOverScene.js`, their tests
- proves: A-39
- check: `npm test`, `npm run build`; the menu has no VS FRIEND cell and no P2 picker; the result screen has no DODGED tile; screenshots at 891x411 and 844x390.

## T-42 Remove the old match code
- status: todo
- depends: T-41
- owns: `src/scenes/VersusGameScene.js`, `src/scenes/versus/` (keep `versusHeroLayer.js`), `src/scenes/versusArena.js`, `src/scenes/VersusRoundManager.js`, `src/ai/`, `src/ui/VersusHUD.js`, `src/core/VersusInput.js`, `src/systems/`, `src/entities/`, their tests, `docs/GAME_DESIGN.md`, `docs/ARCHITECTURE.md`, `AGENTS.md` ("What this is")
- proves: A-40
- check: `npm test`, `npm run build`; a usage map from `index.html` shows no unused module; the docs describe the tower match.

## T-43 Phone run
- status: todo
- depends: T-40
- owns: `harness/evidence/T-43/`
- proves: A-41
- check: debug APK on a real phone over adb: FPS overlay average during 10 minutes of play, every touch control works (stick, JUMP, SHOOT, pause, ladder, locker), no crash. Needs a phone on adb; an agent cannot hold the phone, so the play part needs a person.

## T-44 Bot levels
- status: superseded by T-51 (2026-12-09)
- depends: T-40
- owns: `src/tower/towerBot.js` (move the bot out of `towerWorld.js`), `src/tower/towerWorld.js`
- proves: A-42
- check: three levels (easy, normal, hard) that differ in reaction time and hearing; the level rises after a player win and falls after a loss; a scripted run of 5 matches per level with no stall over 10 s.

## T-45 Reveal replay
- status: superseded by T-52 (2026-12-09)
- depends: T-40
- owns: `src/tower/towerReplay.js`, `src/scenes/TowerScene.js`
- proves: A-43
- check: after each knockout the last 4 s play again with the lights on and both fighters visible; a tap skips it; browser screenshots.

## T-46 Sounds of the tower
- status: todo
- depends: T-40
- owns: `src/audio/synthAudio.js`, `src/audio/AudioManager.js`, `src/scenes/TowerScene.js`
- proves: A-44
- check: own sounds for footstep, landing, pickup, flare, trap, locker and lights on; the bot's sounds are quieter with distance; `npm test`.

## T-47 Wins that count
- status: superseded by T-49 and T-53 (2026-12-09)
- depends: T-41
- owns: `src/config/progress.js`, `src/scenes/MenuScene.js`, `src/scenes/GameOverScene.js`
- proves: A-45
- check: wins and the best win streak are saved on the device; a hero or a hat unlocks at set win counts; nothing is sold; `npm test`.

## T-48 Store readiness
- status: superseded by T-56 (2026-12-09)
- depends: T-42, T-43
- owns: `android/` (name, icon, version), `docs/STORE.md`, `docs/PRIVACY.md`
- proves: A-46
- check: release build passes; store text, screenshots and a privacy note (no data leaves the device) are ready; signing and the Play account are steps for a person, listed in `docs/STORE.md`.

# Phase 7: the come-back loop and launch (planned 2026-12-09)

Brief: `harness/design/come-back-loop.md`. Checks A-47 to A-54 in `PRD.md`. Each UI task saves renders at
844x390 and 891x411 in its evidence folder; every task runs `npm test` and `npm run build`.

## T-49 Progress save and rules
- status: done (2026-12-09)
- depends: none
- owns: `src/config/progress.js`, `tests/progress.test.js`
- proves: A-47
- check: `npm test` covers stars per result, road unlocks, rank up and down, days played, daily goals, daily seed.

## T-50 Three maps
- status: done (2026-12-09)
- depends: none
- owns: `src/tower/towerMaps.js`, `src/tower/towerData.js`, `src/tower/towerWorld.js` (map input), `tests/towerMaps.test.js`
- proves: A-48
- check: `npm test` (reachability, mirror, spawns on floors, pickups on floors), browser screenshot of each map.

## T-51 Bot ranks
- status: done (2026-12-09)
- depends: T-50
- owns: `src/tower/towerWorld.js` (bot), `src/tower/botRanks.js`, `harness/evidence/T-51/`
- proves: A-49
- check: headless sim log: 6 ranks x 3 maps, no stall over 10 s, harder ranks win more against a scripted runner.

## T-52 Reveal replay
- status: done (2026-12-09)
- depends: T-50
- owns: `src/tower/towerReplay.js`, `src/tower/towerWorld.js` (record and play), `src/scenes/TowerScene.js`
- proves: A-50
- check: screenshots of a replay with both fighters visible; SKIP ends it.

## T-53 Home and Locker
- status: done (2026-12-09)
- depends: T-49
- owns: `src/scenes/MenuScene.js` (rewrite), `src/scenes/LockerScene.js`, `src/scenes/versus/versusHeroLayer.js` (looks), `src/main.js`, `tests/menuLayout.test.js`
- proves: A-51
- check: screenshots of Home (first launch, mid progress, daily done) and Locker at both widths.

## T-54 Result screen with rewards
- status: done (2026-12-09)
- depends: T-49, T-53
- owns: `src/scenes/GameOverScene.js` (rewrite), `tests/resultLayout.test.js`
- proves: A-52
- check: screenshots of win, loss, unlock, daily result.

## T-55 Daily Duel, goals and share
- status: done (2026-12-09)
- depends: T-49, T-50
- owns: `src/config/daily.js`, `src/platform/share.js`, `src/scenes/TowerScene.js` (twists), `package.json`
- proves: A-53
- check: `npm test` (same date same duel, one counted try, goals by date), share falls back to clipboard on the web.

## T-56 Launch readiness
- status: doing (Android build waits for CI and the owner PC)
- depends: T-53, T-54
- owns: `android/` (name, version, API 36), `capacitor.config.json`, `index.html` (title), `docs/STORE.md`, `docs/PRIVACY.md`
- proves: A-54
- check: `npm run build`; Android build on the owner PC (`./gradlew bundleRelease` needs the owner's key); store text and screenshots in `docs/STORE.md`.

# Phase C-R: characters, research (swarm, planned 2026-12-11)

Checks A-60 to A-65 in `PRD.md`. Research tasks change no code and write one file each in `harness/research/`.
A research task is `done` when the verifier finds its file with the listed content.

## T-60 Audit of the present fighters
- status: done (2026-12-11)
- depends: none
- owns: `harness/research/audit-characters.md`
- proves: A-60
- risk: low
- check: the file lists, with file:line: the five fighters and their data, the rig and its parts, every motion and its numbers, tells, sounds, cosmetics and Locker, how the tower match draws and moves a fighter (speed, jump, gravity, input to motion delay), cost per fighter (draw calls, triangles), what looks or feels weak and why, the tests that must keep passing.

## T-61 Reference sweep (at least 10 games or sites)
- status: done (2026-12-11)
- depends: none
- owns: `harness/research/browse-reference-sites.md`
- proves: A-60
- risk: low
- check: at least 10 references seen in a real browser, at least 4 of them phone action games with small characters; per reference: look, best ideas, port verdict for this rig; a ranked top 10 to 15 and a "not doing, and why" list; sources cited.

## T-62 What makes a fighter wanted (players of 10 to 16)
- status: done (2026-12-11)
- depends: none
- owns: `harness/research/character-appeal.md`
- proves: A-60
- risk: low
- check: shape language, silhouette at 48 px, faces, colour on black, personality through motion, cast variety, cosmetics that players value; ends in a list of rules a reviewer can test; sources cited, unverified claims marked.

## T-63 Movement feel in numbers
- status: done (2026-12-11)
- depends: none
- owns: `harness/research/movement-feel.md`
- proves: A-60
- risk: low
- check: numbers from known platform and arena games and from talks or articles (acceleration, top speed, jump height and time, gravity up and down, coyote time, jump buffer, squash and stretch, anticipation and recoil, hit stop, screen shake), next to the present numbers of this game, with a proposal per number; sources cited.

## T-64 What the phone can draw
- status: done (2026-12-11)
- depends: none
- owns: `harness/research/webview-character-playbook.md`
- proves: A-60
- risk: low
- check: three.js r186 in an Android WebView: budget per fighter (draw calls, triangles, materials), procedural rig against skinned mesh against 2D canvas, outline and glow methods, 120 Hz timing, each idea tagged `[now]` or `[needs change]`; sources cited.

# Phase C-D: characters, direction (swarm)

## T-65 Character directions and the owner's pick
- status: done (2026-12-16, owner picked Lantern Folk)
- depends: T-60, T-61, T-62, T-63, T-64
- owns: `harness/design/character-directions.md`, `character-options.html`, `src/hero/options/`
- proves: A-61
- risk: medium
- check: at least 3 directions with at least 3 fighters each run on the real rig in a dev page (not in the game build); every listed motion plays; shown at 48 px and large, dark and lit; three critics read the draft before the page is shown; the owner's pick is written in `Decisions`.

## T-66 Direction doc for the chosen cast
- status: doing
- depends: T-65
- owns: `harness/DESIGN-DIRECTION-CHARACTERS.md`
- proves: A-62
- risk: medium
- check: the doc has the headings of the swarm design step that fit a character cast (principles, tokens per fighter, motion system, per-fighter plan, review rubric, decisions log, critique log) and the build plan as WP tasks in this file.

# Phase C-1: characters, foundation

Every WP follows `harness/DESIGN-DIRECTION-CHARACTERS.md` (cited DDC, with section numbers) and runs `npm test` and
`npm run build`. No new test files (DDC D-13): extend the named test files. "Shared file, small edit" means a file
that other threads built (merged into `main_2`): change only what the WP needs and list the change in the evidence.
Waves (by depends): 1 = T-67, T-68; 2 = T-69, T-200, T-204; 3 = T-201, T-203; 4 = T-202, T-205; 5 = T-206, T-207,
T-208; 6 = T-209; 7 = T-210; 8 = T-211.

## T-67 Shared muzzle: the bullet starts at the same point for every fighter
- status: todo
- depends: T-66
- owns: `src/tower/towerWorld.js` (shared file, small edit), `tests/towerMaps.test.js`
- proves: A-63 (equal in play), A-64
- risk: low (the PLUMB bolts and the bot's column check read the old hand position)
- deliverables: `MUZZLE = { x: 0.75, y: 1.15 }` exported from `towerWorld.js` (DDC 8.1 item 1); `fire()` uses it for the bullet, the flash and the `ARMS[...].fire` start; the bot's PLUMB column check (`towerWorld.js:431`) uses it; `aliveLayer.muzzleWorld` is no longer called by the match (the hand is still drawn).
- check: `npm test` with new cases in `tests/towerMaps.test.js`: a pure `muzzleOf(f)` gives feet + 1.15 and x + facing x 0.75 for every hero of today's roster, standing, mid-jump and on the landing tick; PLUMB bolts start on that x. `npm run build`. Browser: one screenshot per hero firing at 844x390 in `harness/evidence/T-67/`.

## T-68 Lantern rig in game code (builder, defs of the 4 starters, rules)
- status: todo
- depends: T-66
- owns: `src/hero/lantern/buildLantern.js`, `src/hero/lantern/creatures.js`, `src/hero/lantern/rules.js` (all new), `tests/versusHeroLayer.test.js`
- proves: A-63
- risk: medium (three.js geometry must build in the test runner without WebGL)
- deliverables: the rig contract of DDC 3.1 (root, groups, chains as one InstancedMesh, lights, anchors, `setTeam`, `setDark`, `setReveal`, `setTint`, `setCap`, `stats`, `dispose`), moved from `src/hero/options/buildOptionFighter.js`; the Taper, Bulb, Lug and Fizz defs with the DDC 2 tokens, `rig: "lantern"`, kin, body class, anchors; `RULES` from `directions.js`. The options page is not changed here (T-203 points it at these files).
- check: `npm test` with new cases: each starter builds; `stats()` gives 16 calls or less and 6,000 triangles or less; face light y within 0.15 u of 1.15; `dispose()` frees every geometry and material it made (count before and after); two rigs of one creature share geometry; no `THREE.Light` in the rig. `npm run build`.

## T-69 Movement feel numbers (A-64) and press latch
- status: todo
- depends: T-67 (same file `towerWorld.js`)
- owns: `src/tower/movement.js` (new, pure), `src/tower/towerWorld.js` (shared file, small edit), `src/scenes/TowerScene.js` (shared file, small edit: press latch only), `tests/towerMaps.test.js`
- proves: A-64
- risk: high (fall gravity changes jump reach; the bot paths and the hole widths of all three maps must still work)
- deliverables: DDC 5: constants and `stepMove(f, input, map, dt)` in `movement.js` (ground accel 70, decel 90, turn 110, air 45, rise gravity 30, fall gravity 42, max fall 22, coyote 5 ticks, jump buffer 6 ticks, shoot buffer 6 ticks); `towerWorld.js` calls it in place of its own lines (`towerWorld.js:26`, the walk and jump block of `updateFighter`); `TowerScene` latches jump and shoot presses (pointer down sets a flag; the next tick reads and clears it).
- check: `npm test` with a case per row of DDC 5 (each tolerance in the table); a headless reach test: every hole in every map is crossable in both directions; the 60 Hz and 120 Hz frame schedules of `Game.js` give the same tick states for a scripted 10 s input. Headless bot run: 5 matches per map, no stall over 10 s (log in `harness/evidence/T-69/`). `npm run build`.

# Phase C-2: characters, motion and feel

## T-200 Lantern motion: personalities, eight moments, rigStateOf
- status: todo
- depends: T-68
- owns: `src/hero/lantern/motion.js`, `src/hero/lantern/rigState.js` (both new), `tests/versusHeroLayer.test.js` (after T-68)
- proves: A-63
- risk: medium (the options motion has its own physics; it must read state only)
- deliverables: DDC 4: `createMotion(def)`, `step(state, dt)`, `apply(rig, alpha)`; the four personalities (DDC 4.1); the eight moments and the win and knockout jokes of the starters (DDC 4.2, 6.1 to 6.4); reveal and face light timing (DDC 4.3); reduceFlashing table (DDC 4.4); `rigStateOf(f)` and the `ev` bits (DDC 8.1 item 2). Moved from `optionMotion.js` without `PLAY` and its run and jump. No allocation in `step`.
- check: `npm test` with new cases: motion never writes to the state object (frozen input); squash stays 0.75 to 1.25 and returns into 0.9 to 1.1 in 12 ticks per personality; knockout travel 6 px or less; with `reduce: true` no frame has the white flag and no flicker term is used; the four personalities differ by 3 px in two measures. `npm run build`.

## T-201 The match drives the lantern rig (legacy path kept)
- status: todo
- depends: T-69, T-200
- owns: `src/tower/towerWorld.js` (shared file, small edit), `src/tower/towerReplay.js` (shared file, small edit), `tests/towerMaps.test.js`
- proves: A-63, A-65
- risk: high (the hottest file of the match; replay, reveal and visibility rules must not change)
- deliverables: DDC 8.1 items 2 to 6: for `def.rig === "lantern"` the world builds the lantern rig and drives it with `rigStateOf` and `motion`; knockout, win and respawn as events (no root tip); body emissive lift on a reveal (DDC 2); team rim and trailing band; replay rows carry `ev` and replay the moments; no light per creature; event payloads name the creature (`voice: def.id`) for T-203. Old defs keep the old path.
- check: `npm test` with new cases: replay frames carry `ev`; the scene light count is the same with old and lantern fighters; a lantern match and an old match give the same gameplay states for the same input. Browser (dev query that forces two starters): reveal screenshots with the readout of body contrast (7 : 1 or more) and light order, at 844x390, in `harness/evidence/T-201/`. `npm run build`.

## T-202 Draw between ticks (60 Hz and 120 Hz)
- status: todo
- depends: T-201 (same files)
- owns: `src/scenes/TowerScene.js` (shared file, small edit), `src/tower/towerWorld.js` (shared file, small edit), `tests/towerMaps.test.js`
- proves: A-64
- risk: medium (camera and bullets must not lag the simulation by more than one tick)
- deliverables: DDC 4.5: `TowerScene.render(ctx, alpha)` passes alpha; `world.render(alpha)` draws fighters, bullets and the camera at `prev + (cur - prev) x alpha`; rig poses from the last two motion states; replay also interpolates.
- check: `npm test` with a pure interpolation case (alpha 0, 0.5, 1); a headless frame log at a 120 Hz schedule shows the drawn x changes every frame while the tick x changes every second frame. `npm run build`. A probe run: frame time within 1.1 x of before (log in `harness/evidence/T-202/`).

## T-203 The four starters finished: voices, tells, anchors, proof renders
- status: todo
- depends: T-200
- owns: `src/hero/lantern/creatures.js` (after T-68), `src/hero/lantern/voices.js` (new), `src/hero/options/`, `character-options.html`, `src/audio/synthAudio.js` (shared file, small edit), `tests/audioMusic.test.js`
- proves: A-63
- risk: medium (the 7 : 1 match contrast of Fizz is near the limit)
- deliverables: DDC 6.1 to 6.4: sound colour per starter (synth presets, one loudness), footstep mark shapes (same area, life, alpha), cap anchors and tint keys, the originality table (DDC 6.5) checked; the options page imports the game defs and motion, so its readouts measure game data.
- check: `npm test` with new cases: every voice preset has the same peak gain; tell marks differ only in shape. `npm run build`. Dev page: readout with no red value for the four; IoU matrix (idle and run); renders of all eight moments at 40 px and large, dark and lit, with and without reduceFlashing, in `harness/evidence/T-203/`.

# Phase C-3: characters, the cast, Locker and match

## T-204 Roster, earn rules and save version 2
- status: todo
- depends: T-68 (creature ids)
- owns: `src/hero/roster.js` (new), `src/theme/playerRoster.js`, `src/config/progress.js` (shared file, small edit), `tests/progress.test.js`, `tests/playerRoster.test.js`
- proves: A-63
- risk: high (a broken migration loses a player's unlocks)
- deliverables: `ROSTER` of creature entries with `earn` (DDC 7.5); `version: 2` and the migration of DDC 8.4 (hero ids, `unlocked`, `equipped`, `seen`, local storage keys); new fields `heroWins`, `dailyWins`, `cards`, `cardDates` with guards; `recordMatch` counts `heroWins` for `state.equipped.hero`; `pickRandomPlayerCharacterKey` picks from the kindled roster.
- check: `npm test` with new cases: a v1 save with every old unlock loads as v2 with the mapped ids; a v2 save loads unchanged; garbage fields fall back; every roster entry has one earn way and no random choice; the banned-word list (DDC P13) is not in any roster string. `npm run build`.

## T-205 Menu hero layer and Locker show the creatures
- status: todo
- depends: T-201, T-203, T-204
- owns: `src/scenes/versus/versusHeroLayer.js`, `src/scenes/LockerScene.js`, `src/hero/cosmetics.js`, `src/ui/uiKit.js` (shared file, small edit), `src/ui/itemNames.js` (shared file, small edit), `tests/versusHeroLayer.test.js`, `tests/menuLayout.test.js`
- proves: A-63
- risk: medium (the Home stage and the Locker share one WebGL layer)
- deliverables: DDC 8.2 and 8.3: `getHeroDef` returns creature defs; rig height per def; dispose on swap; Locker hero tab from `ROSTER` with wins per creature; CAPS and TINTS tabs with the old ids (DDC 6.7); from here the match gets lantern defs.
- check: `npm test` (layout cases: 48 px targets, 8 px gaps, no overlap). `npm run build`. Browser: Home and Locker screenshots at 891x411 and 844x390; a heap reading after 20 creature swaps within 5 %; a match from the menu with two starters, screenshots dark and lit, in `harness/evidence/T-205/`.

## T-206 Creature factory: 4 more creatures from the template (to 8)
- status: todo
- depends: T-205
- owns: `src/hero/lantern/creatures.js` (after T-203), `src/hero/lantern/motion.js` (new jokes only, after T-200), `src/hero/lantern/voices.js` (after T-203), `src/hero/roster.js` (after T-204), `tests/playerRoster.test.js` (after T-204)
- proves: A-63 (and proves the template of DDC 6.6)
- risk: medium (classes E and F are new; IoU against 7 others)
- deliverables: Tuft, Crinkle, Facet and Coop through the template (DDC 6.6, 7.4), each with earn rule, originality table and name check.
- check: `npm test` (roster cases pass for 8 entries). `npm run build`. Dev page: no red readout; IoU matrix of all 8 by DDC P7; renders of the eight moments per new creature in `harness/evidence/T-206/`; a critic signs the four originality tables.

## T-207 Lantern Book: the collection screen
- status: todo
- depends: T-205
- owns: `src/scenes/LanternBookScene.js` (new), `src/scenes/LockerScene.js` (entry button, after T-205), `src/main.js` (shared file, small edit: register the scene), `tests/menuLayout.test.js` (after T-205)
- proves: A-63
- risk: medium (one WebGL layer shared with the Locker)
- deliverables: DDC 7.6: CREATURES tab with shelves per kin, kindled creatures lit with wins, unlit lanterns with the earn line for the rest; a CARDS tab placeholder for T-209; back returns to the Locker.
- check: `npm test` (layout cases). `npm run build`. Screenshots at 891x411 and 844x390 with a fresh save and a full save in `harness/evidence/T-207/`.

## T-208 Card data and earn rules
- status: todo
- depends: T-204
- owns: `src/hero/lantern/cards.js` (new, pure), `src/config/progress.js` (shared file, small edit, after T-204), `tests/progress.test.js` (after T-204)
- proves: A-63
- risk: medium (the creature card and the creature unlock must be one event)
- deliverables: DDC 7.8: the card table (creature, moment, road, daily, secret) with rule and finish; pure `cardsEarned(state)`; `recordMatch`, `foundEgg` and the road return new card ids in the summary; earning a creature card kindles the creature; v1 back-fill.
- check: `npm test` with new cases: each rule earns its card exactly once; finish follows the rule table; no card is earned by chance (same input, same result); a creature card adds the creature; the v1 back-fill gives the cards the history meets. `npm run build`.

## T-209 Card render and the CARDS tab
- status: todo
- depends: T-207, T-208
- owns: `src/ui/lanternCard.js` (new), `src/scenes/LanternBookScene.js` (after T-207), `tests/menuLayout.test.js` (after T-207)
- proves: A-63
- risk: medium (cached canvas images must stay small on the phone)
- deliverables: DDC 7.8 card design: own frame, front and detail, three finishes (Glow is a still gradient with reduceFlashing), unlit cards with their rule; cached canvas per card; the CARDS tab of the book.
- check: `npm test` (layout cases). `npm run build`. Renders of each card kind and finish, earned and unlit, with and without reduceFlashing; a critic checks the banned card parts of DDC 7.8; memory of 40 cached cards logged; in `harness/evidence/T-208/`.

## T-210 Result-screen card moment
- status: todo
- depends: T-208, T-209
- owns: `src/scenes/GameOverScene.js` (shared file, small edit), `tests/menuLayout.test.js` (after T-209)
- proves: A-63
- risk: low
- deliverables: DDC 7.8 Result moment: one card face down, light on, turn, 1.2 s or less, tap skips, "+N MORE" opens the book; reuses the unlock reveal (`GameOverScene.js:164`); reduceFlashing fade.
- check: `npm test` (layout case: no overlap at 891x411 and 844x390). `npm run build`. Frame timing log of the reveal and screenshots at both sizes in `harness/evidence/T-209/`.

## T-211 Integration, cleanup, phone run (A-65)
- status: todo
- depends: T-202, T-206, T-210
- owns: `src/tower/towerWorld.js` (shared file, small edit: remove the legacy rig path), `src/scenes/TowerScene.js` (shared file, small edit), `src/hero/` old rig files (leave the game build, stay for `hero-lab.html`), `docs/ARCHITECTURE.md`, `harness/evidence/T-210/`
- proves: A-63, A-64, A-65 (and the A-62 rubric on the build)
- risk: medium (the phone run needs the owner)
- deliverables: the old path out of the match; usage map shows no unused module in the game build; ARCHITECTURE updated; full rubric pass (DDC 9); a release build for the phone; the owner plays at least 3 matches with two creatures.
- check: `npm test`, `npm run build`; copy lint (DDC P13) over `src/` is clean; frame-time probe per map; phone run with the FPS overlay: 55 fps or more on average with two creatures (owner-assisted; the owner also judges Q-2, the faster fall); evidence in `harness/evidence/T-210/`.

# Phase C cutover: PR into `main_2`, only with the owner's yes

# Phase 8 (2026-12-11): three worlds (swarm)

Swarm mode: `harness/PRD.md` Phase 8. Ids start at T-100. WP tasks of the build phase are added when phase D ends.

## Phase R: research

## T-100 Audit of the tower match (light, drawing, maps, hooks)
- status: done (2026-12-11)
- depends: none
- owns: `harness/research/maps-audit-tower.md`
- proves: none (input to T-102)
- check: the file exists with: the light model (every light, what shows in the dark), the cost of lights and meshes per map, where a map theme, a weapon, a surprise and an egg can hook in, the tests that must keep passing, files the other open branches change.

## T-101 Reference sweep (at least 10 sources) and category research
- status: done (2026-12-11)
- depends: none
- owns: `harness/research/maps-reference-sweep.md`
- proves: none (input to T-102)
- check: the file exists with at least 10 browsed sources, a port verdict per source, a ranked top 10 to 15 of ideas for dark maps, map weapons, surprises and eggs, and a "not doing, and why" list.

## Phase D: direction

## T-102 Direction doc with critic panel
- status: done (2026-12-11, v1.0, 57 critic points logged)
- depends: T-100 (maps-audit-tower.md), T-101 (maps-reference-sweep.md)
- owns: `harness/DESIGN-DIRECTION-MAPS.md`
- proves: none (sets the WP tasks for A-100..A-106)
- check: the file exists with the three world sheets (background, weapon, surprise, eggs), the dark rules as testable rules, the build plan, the rubric, the decisions log and the critique log of three critics.

## Phase 1: build

All WPs work in this one checkout (`claude/project-thread-rmr32w`), with disjoint `owns`; no per-WP worktrees on the
owner's PC. Every WP follows `harness/DESIGN-DIRECTION-MAPS.md` v1.0 (cited DD) and its section numbers. Every WP runs
`npm test` and `npm run build`. No new test files: extend `tests/towerMaps.test.js` and `tests/progress.test.js`.

## T-103 Wave 0: hooks, light pool, sleeping lamps, dark rule, data rows
- status: done (2026-12-11, clean in review round 2; tests 178 pass, build passes; point lights 5 in intro, play and replay; probe within 1.25 x)
- depends: T-102 (DD sections 2, 3, 5)
- owns: `src/tower/towerWorld.js`, `src/tower/towerReplay.js`, `src/tower/towerData.js`, `src/tower/towerMaps.js`, `src/tower/lightPool.js` (new), `src/tower/lamps.js` (new), stubs of `src/tower/mapThemes.js`, `src/tower/mapArms.js`, `src/tower/mapEvents.js`, `src/tower/eggs.js` (new, interface only, no behaviour), `src/scenes/TowerScene.js`, `src/config/progress.js`, `tests/towerMaps.test.js`, `tests/progress.test.js`
- proves: part of A-101, A-105, A-106
- deliverables: the `ctx` object and every hook of DD 5 in tW, in the DD 5 order (bullet loop with x0/y0 and "stop"/"keep", `filterSound` in `sound()`, `update(dt, active)`, `resetRound` resets, replay `extra`, `pool.releaseAll()` at replay start); light pool of 4 with priorities and handles (DD 3), used by flash, flare in flight, burning flare, lamps; lamps sleep in play and wake by `lampZoneHit` (DD 2), reveal only while burning, LIT pip data for the HUD, bulb ring 0.12, `lampsOff` = burn 2 s; dark-rule material changes of DD 2 (opacities, lit toon vents, edges, pads, snare dot, hemi 0 in play); all materials and hidden meshes made at build, `renderer.compile` once; shared geometry and material for sparks and bullets; range counted with hypot plus y exits; `crateBoxes` with `id`, `kind`, `meshes`; data: the three map weapon rows in tD (full rows of DD 4), the pickup pairs replaced in tM, the firework crate `{ x: 0, level: 0, stack: 1, kind: "firework" }` in DEPOT; pg: `eggs: []`, `seenTips: []`, guards in `normalizeProgress`, pure `foundEgg(state, id)` and `seenTip(state, id)`; tS: wires the world events `egg`, `surprise`, `tip` (save at once, small lines of DD 4, LIT pip, world `hud()` data) and passes progress data to the world. Stubs: `getTheme` returns today's colours and an empty `build`; `ARMS` empty; `createMapEvents` and `createEggs` return no-op objects with the DD 5 shape.
- check: `npm test` with new cases in the two test files: every pickup weapon exists in WEAPONS with finite speed, range, spread; firework crate on a floor and off ladders; `lampZoneHit` (level shot, vertical bolt, fast WHISPER over 0.6 per step, wrong floor); light pool keeps the scene light count after many claims and priority rules hold; `normalizeProgress` with missing, garbage and good `eggs`; `foundEgg` twice gives the same state; `recordMatch` keeps `eggs`. `npm run build`. Browser: dev page `harness/evidence/T-103/probe.js` medians ≤ 1.25 x `baseline.json`; log of the scene point-light count in intro, play and replay (equal); one dark and one lit screenshot per map at 844x390 in `harness/evidence/T-103/`.
- reviewers must check: no behaviour beyond DD; nothing in the stubs; the four new module files import nothing from towerWorld.js.

## T-104 Three backgrounds and trims
- status: done (2026-12-13, verifier pass, code/safety/rubric reviews pass; budget ALL PASS)
- depends: T-103 (the `getTheme` stub and `ctx`)
- owns: `src/tower/mapThemes.js`
- proves: A-100
- deliverables: DD 4 per map: wall colour, edge colour, trim band, floor colour per level, background set and repeating motif as merged lit meshes in the z band, within the budget; moving parts (pendulum swing in lit phases, SPIRE clock hands state readable by eggs through a small exported API on the theme: `theme.props` with named meshes for mug, chair, forklift, pallet top, cuckoo door, clock hands, valve, rope, bell) built hidden or static as DD says; value rule.
- handoff from T-103: `theme.build(ctx)` runs before `ctx.lamps` exists; do not read lamps at build time.
- check: `npm test`, `npm run build`; lit screenshot per map at 844x390 side by side; greyscale lit screenshot per map; dark screenshot per map (background black); mesh and triangle counts per map logged (budget DD 4).

## T-105 Three map weapons
- status: done (2026-12-13, 3 review rounds, behaviour 4.7/5; 12 weapon rule cases)
- depends: T-103 (ARMS hooks, tD rows, tM pickups)
- owns: `src/tower/mapArms.js`, `tests/towerMaps.test.js`
- proves: A-102
- deliverables: BOUNCER, PUNCH, PLUMB per DD 4: models (lime), fire, step ("keep" rules, bounce push-out, pierce per crate id, vertical bolts with 0.75 column and floor sparks), bot hints (`aim`, `vertical`, min rank); pure helper functions for bounce, pierce and vertical hit that the tests call.
- handoff from T-103: until this WP lands the map weapons fire plain bullets and PLUMB (2 pellets, spread 0) takes 2 HP per shot. PLUMB must never use the default bullet spawn; the two bolts go up and down.
- check: `npm test` with cases: bounce flips vx and pushes out of the crate; owner never hit; pierce passes one crate and stops at the next; vertical bolt hits within 0.75 and not at 1; bolt range 12.5 along its path. `npm run build`. Browser screenshot of each weapon fired.

## T-106 Three surprises
- status: done (2026-12-13, verifier pass, 36 browser checks, 38 pure cases handed to T-108)
- depends: T-103 (mapEvents hooks, firework crate data, `filterSound`, `hud()`)
- owns: `src/tower/mapEvents.js`
- proves: A-103
- deliverables: SPRINKLERS, FIREWORK CRATE, THE BELL per DD 4 with wind-up, effect, cooldown, HUD data (line with who started it, wet level, bell timer), replay state; pure state functions (trigger box tests, timers, `filterSound`) exported for tests; never calls `hit`.
- handoff from T-103: the firework crate (0, level 0) sits in the lamp box of the DEPOT lamp at (0, level 0), so a shot into it also wakes that lamp (accepted). `hud().wetLevel` is a level index or null; `bellT` is seconds left of 3.
- check: `npm test` (the cases are added by T-108 to `tests/towerMaps.test.js` from this WP's exported functions; this WP writes them as a handoff list in its evidence), `npm run build`, scripted browser run per map that starts each surprise with a shot.

## T-107 Six secrets
- status: done (2026-12-16, 26 browser checks and 24 pure cases pass; trigger cases handed to T-108)
- depends: T-103 (eggs hooks, pg `foundEgg`), T-104 only for the prop meshes (it falls back to its own small meshes when `theme.props` lacks one)
- owns: `src/tower/eggs.js`, `tests/progress.test.js`
- proves: A-104
- deliverables: the six secrets of DD 4 with their triggers (player bullets only), effects, sounds by event name, `onEvent("egg", { id, total: 2 })` once per match; round and match counters; pure trigger functions exported.
- check: `npm test` (progress cases for eggs; trigger cases handed to T-108 like T-106), `npm run build`, browser screenshot of each secret found.

## T-108 Integration, sounds, tips, measures, panel
- status: done (2026-12-17; tests 205, build, A-101 dark log, probe log, bot log, lit and dark shots per map; one fresh code review)
- depends: T-104, T-105, T-106, T-107
- owns: `src/tower/towerWorld.js`, `src/scenes/TowerScene.js`, `src/audio/`, `tests/towerMaps.test.js` (after T-105), `harness/evidence/T-108/`
- proves: A-101, A-105, A-106 (and the final run of A-100, A-102..A-104)
- deliverables: final wiring; from the T-103 review: tip and secret line timers (draw the round-1 tip in the intro, clear lines at round start), the menu handoff for the twist label SHORT LAMPS; handoffs from the Home/Settings thread: H-8 left-handed controls (`loadSettings().leftHanded ?? false`, or `getSettings().leftHanded` once it exists: mirror STICK, BTN_SHOOT, BTN_JUMP centres x -> 891 - x and the stick zone `p.x < 330` -> `p.x > 561`; pills stay) and H-2 `reduceFlashing` (when on: no lamp or firework flicker, no firework sweep flashes, no screen shake); the DD 4 sound list, first-match tips and first-pickup lines, surprise and secret test cases from the T-106 and T-107 handoffs, the A-101 pixel script and run (today's build fails, new build passes), probe run (A-105), browser run of all three maps, panel review.
- check: `npm test`, `npm run build`, A-101 log per map, probe log per map, screenshots lit and dark per map, scripted bot log per map (bot fires the map weapon).
