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
- status: done (2026-12-17, v2 after 69 critic points: 64 adopted, 5 partly, 0 rejected; every blocker resolved)
- depends: T-65
- owns: `harness/DESIGN-DIRECTION-CHARACTERS.md`
- proves: A-62
- risk: medium
- check: the doc has the headings of the swarm design step that fit a character cast (principles, tokens per fighter, motion system, per-fighter plan, review rubric, decisions log, critique log) and the build plan as WP tasks in this file.

# Phase C-1: characters, foundation

Plan v2 (after 69 critic points). Every WP follows `harness/DESIGN-DIRECTION-CHARACTERS.md` v2 (cited DDC, with section
numbers) and runs `npm test` and `npm run build`. No new test files (DDC D-13): extend the named test files. "Shared
file, small edit" = a file other threads built (merged into `main_2`): change only what the WP needs and list the
changed line ranges in the evidence. A WP that touches `src/tower/towerWorld.js` first merges `main_2`. Evidence goes
to `harness/evidence/<own id>/`.
Waves (by depends, disjoint `owns` inside a wave): 1 = T-67, T-68; 2 = T-69, T-202, T-207; 3 = T-200, T-212;
4 = T-201; 5 = T-203; 6 = T-204, T-208; 7 = T-205, T-209; 8 = T-206, T-213; 9 = T-210, T-214; 10 = T-211; 11 = T-215;
12 = T-216. Card data (T-212) runs early because it is pure; the card render comes before the book because the
creature card is the book's shelf entry (DDC P-16).

## T-67 Move the fighter code to fighterView.js (no change of behaviour); test options
- status: done (2026-12-17; run wf_a4b429a7-6e9 ended at the round cap only on the `proves` row, because A-63/A-64 need later WPs; 0 majors; orchestrator accepted it as an enabler)
- depends: T-66
- owns: `src/tower/towerWorld.js` (shared file, small edit), `src/tower/fighterView.js` (new), `tests/towerMaps.test.js`
- proves: A-63, A-64 (makes their checks possible)
- risk: medium (the hottest file of the match; replay and visibility must not change)
- deliverables: DDC 8.1 item 1: fighter build, drive, visibility, replay apply and dispose move to `fighterView.js`; `createTowerWorld` takes `options.makeRenderer` and `options.random` (default `Math.random`; the bot uses it); no other change.
- check: `npm test` with new cases: a world made with a stub renderer and a seed runs a scripted 10 s input twice and gives the same state log both times; the scene light count is unchanged. `npm run build`. Browser: lit and dark screenshots per map at 844x390 before and after (same look), in `harness/evidence/T-67/`.

## T-68 Lantern rig in game code (builder, defs, rules, measure method)
- status: done (2026-12-17; run wf_a4b429a7-6e9 clean in round 2)
- depends: T-66
- owns: `src/hero/lantern/buildLantern.js`, `src/hero/lantern/creatures.js`, `src/hero/lantern/rules.js` (all new), `src/theme/tokens.js` (shared file, small edit: `KIN` tints), `tests/versusHeroLayer.test.js`, `tests/tokens.test.js`
- proves: A-63
- risk: medium (geometry must build in Node without WebGL)
- deliverables: DDC 3.1 rig contract with roles, refcounted geometry cache, per-rig materials, `userData.shared`, `setRimPx`, `stats`, `dispose`; the four starter defs in the template schema (DDC 6.7) with Bonkle in place of Bulb; `RULES` and the measure method of DDC 2.2; `KIN` tokens of DDC 7.3.
- check: `npm test` with new cases: each starter builds; `stats()` 16 calls or less, 6,000 triangles or less; face y within 0.15 of 1.15; dispose listeners fire for every owned resource and for no shared one; two Bonkles: `setReveal(1)` on one leaves the other's emissive at 0; the uniqueness key holds; kin tints pass the delta E and contrast rules (DDC 2.1). `npm run build`. Measured values of DDC 2.1 rows with the 2.2 method in `harness/evidence/T-68/measures.json`.

## T-69 Shared muzzle
- status: done (2026-12-19; run wf_4abfed56-8bf clean in round 4; 380 tests, build pass)
- depends: T-67
- owns: `src/tower/fighterView.js` (after T-67), `src/tower/towerWorld.js` (shared file, small edit), `project overview/BUGS.md`, `tests/towerMaps.test.js`
- proves: part of A-63, A-64 (this WP's check only; the A rows close in T-216)
- risk: low
- handoff from T-67: log the old bug in BUGS.md: in a replay, `alive.update` (src/hero/aliveLayer.js:108) overwrites the knockout tilt that `applyReplayRow` sets, so the replayed loser does not tip over. Fix it here or in T-204.
- deliverables: DDC 8.1 item 2: `MUZZLE` for bullet, flash, `ARMS[...].fire` start and the bot's PLUMB column check; BUGS.md entries for the legacy hand gap and the known match allocations (DDC 8.1 item 9).
- check: `npm test` with new cases through the seeded world: the start point `ARMS.plumb.fire` receives and every base bullet start are feet + 1.15 and x + facing x 0.75, standing, mid-jump and on the landing tick; the bot's `colDx` uses the constant. `npm run build`. Screenshot per hero firing in `harness/evidence/T-69/`.

## T-200 Movement numbers (A-64)
- status: done (2026-12-19; run wf_5b733b77-d44 clean in round 1; the orchestrator applied the proved minors; 497 tests, build pass)
- depends: T-69
- owns: `src/tower/movement.js` (new, pure), `src/tower/towerWorld.js` (shared file, small edit: call `stepMove`, bot jump point), `tests/towerMaps.test.js`
- proves: part of A-64 (this WP's check only; the A rows close in T-216)
- risk: high (fall gravity changes reach; bot paths)
- handoff: BUG-046 (the bot shoots into a crate between it and a still rival): fix it with the bot jump point if the edit stays small.
- deliverables: DDC 5 rows except the latch and buffers: accel 70, decel 90, turn 110, air 45, fall gravity 42, max fall 22, edge help 0.35, coyote 5 ticks; the bot jumps on its last tick on the floor (DDC A-9).
- check: `npm test`: one pure case per DDC 5 row within its tolerance; the crossable gap set per map is the same as today, with reach derived from the constants (no hard-coded `JUMP_GAP`). Browser, seeded dev query: 5 bot matches per map, no stall over 10 s, log in `harness/evidence/T-200/`. `npm run build`.

## T-201 Press latch and buffers
- status: done (2026-12-20; run wf_fd55b979-9b1 clean in round 1; the orchestrator fixed the waiting jump at a pause; 514 tests, build pass)
- depends: T-200
- owns: `src/scenes/TowerScene.js` (shared file, small edit: latch, cleared in `resetInput` and on every phase change), `src/tower/movement.js` (after T-200: jump and shoot buffers), `tests/towerMaps.test.js`
- proves: part of A-64 (this WP's check only; the A rows close in T-216)
- risk: medium
- handoff: put the jump and shoot buffers beside `stepMove` (it takes `{ moveX, jumpEdge }`, returns `{ jumped, landVy }`; the coyote counter is `f.coyote`).
- deliverables: DDC 5: press latch, jump buffer 6 ticks, shoot buffer 6 ticks.
- check: `npm test`: pointer down and up between two ticks at 60 Hz and 120 Hz frame schedules give one jump; a tap during the replay does not jump at the round start; buffer cases of DDC 5. `npm run build`.

# Phase C-2: characters, motion and feel

## T-202 Lantern motion: personalities, moments, faces, quirks, rigStateOf
- status: done (2026-12-19; run wf_4abfed56-8bf clean in round 4; DDC A-7, A-8)
- depends: T-68
- owns: `src/hero/lantern/motion.js`, `src/hero/lantern/rigState.js` (both new), `tests/versusHeroLayer.test.js` (after T-68)
- proves: part of A-63 (this WP's check only; the A rows close in T-216)
- risk: medium
- deliverables: DDC 4.1 to 4.4: four personalities, eight moments, 3 face states, idle quirks, the starters' jokes with the shape table, reveal timing, flashing and reduceFlashing rows, `rigStateOf(f, out)`; no page physics, no allocation in `step`.
- check: `npm test`: motion never writes to a frozen state; `step` and `rigStateOf` return the same object each call; squash limits per personality; knockout travel 6 px or less; no light term changes over 50 % more than 3 times per second; with `reduce: true` no white flag and the shot flare rises by a fixed step per tick to 1.3 x; at most 2 creatures per joke shape. `npm run build`.

## T-203 The match drives the lantern rig (legacy path kept)
- status: done (2026-12-20; run wf_cc9a6ee2-01f clean in round 1; minors applied by the orchestrator)
- depends: T-201, T-202
- owns: `src/tower/fighterView.js` (after T-69), `src/tower/towerWorld.js` (shared file, small edit: `ev` clear at the top of `step()`, `setWinner`, dispose skip), `src/scenes/TowerScene.js` (shared file, small edit: dev query `?fighters=`, `setWinner` call), `tests/towerMaps.test.js`
- proves: part of A-63, A-65 (this WP's check only; the A rows close in T-216)
- risk: high
- handoff: set `hitDir` in `hit(g, dir)` (DDC A-8); set the respawn bit for both fighters at a new round, after `resetRound`, or the winner keeps its win pose; check Bonkle's face in a lit room.
- handoff: `stepMove` can return `jumped` and `landVy` on the same tick, and the lantern motion reads `EV.land` first: on a tick with `jumped` set `EV.jump` and leave out `EV.land`, but keep the landing sound.
- deliverables: DDC 8.1 items 3, 4, 6, 7: lantern path in `fighterView.js`, `ev` rule, win 1.6 s or less during the knockout, body emissive lift, team rim and band with `setRimPx`, shared resources skipped on dispose, event payloads name the creature (`voice`).
- check: `npm test` (seeded world, stub renderer): a bullet hit in tick N sets `ev & 2` in tick N; lantern and old fighters give the same gameplay states for the same input and seed; the scene light count is the same. Browser with `?fighters=taper,bonkle`: reveal screenshots with the DDC 2.2 readout (body 7 : 1 or more, face 1.5 x) and, after a match, the menu `renderer.info.programs.length` unchanged; in `harness/evidence/T-203/`. `npm run build`.

## T-204 Replay with moments
- status: done (2026-12-20; run wf_04f68275-b37 clean in round 1; minors applied by the orchestrator, incl. cap and paint in the match)
- depends: T-203
- owns: `src/tower/towerReplay.js` (shared file, small edit), `src/tower/fighterView.js` (after T-203), `src/tower/towerWorld.js` (shared file, small edit), `tests/towerMaps.test.js`
- proves: part of A-63 (this WP's check only; the A rows close in T-216)
- risk: medium
- handoff: `applyFrame` passes the slowed dt, so the replay motion runs at 0.7 speed per recorded frame: pass the recorded `frame.dt`. Rows need `ev`, `reveal`, `hitDir`, `climbing`. Fix the replay knockout tilt of old fighters (T-67 handoff) if it is still open. Decision: the winning bot gets empty input during the knockout, so that its win shows.
- deliverables: DDC 8.1 item 5: ring-buffer recorder with `Float32Array` rows and `ev`; replay motion steps once per recorded frame; alpha between frames; motion reset at `startReplay`; legacy rows keep `tilt`.
- check: `npm test`: recorder `push` allocates nothing after warm-up (same buffers); replay rows carry the bits; a recorded shot replays the recoil once. `npm run build`. Replay screenshots of a shot and a knockout in `harness/evidence/T-204/`.

## T-205 Draw between ticks (60 Hz and 120 Hz)
- status: done (2026-12-20; runs wf_524d5201-8b3 and wf_fcbd58b9-e87, clean; the orchestrator fixed the step back after a pause; 590 tests, build pass)
- depends: T-204
- owns: `src/scenes/TowerScene.js` (shared file, small edit), `src/tower/towerWorld.js` (shared file, small edit), `src/tower/fighterView.js` (after T-204), `src/tower/towerReplay.js` (shot id only), `tests/towerMaps.test.js`
- proves: part of A-64 (this WP's check only; the A rows close in T-216)
- risk: medium
- handoff: in the replay only the lantern creature blends between frames. Bullets, the camera and old fighters step per frame: use `replay.index`, `replay.end` and `alpha` in `replayStep`. Shots have no id in a recorded frame, so blending them needs one (add `src/tower/towerReplay.js` to owns).
- deliverables: DDC 4.5: `render(ctx, alpha)` and `world.render(alpha)`; `prev` and `cur` for fighters, bullets, pool lights that follow meshes, `selfLight` and the camera; `toScreen()` uses the drawn camera; replay interpolation.
- check: `npm test`: interpolation cases (alpha 0, 0.5, 1). Browser frame log at a 120 Hz schedule: camera x, one bullet x and one fighter x change every frame; frame time within 1.1 x of before; in `harness/evidence/T-205/`. `npm run build`.

## T-206 The four starters finished: voices, tells, proof renders
- status: done (2026-12-20; run wf_8a5a9f37-cbc clean; the orchestrator applied the proved minors)
- depends: T-205 (TowerScene for the tell mark), T-202
- owns: `src/hero/lantern/creatures.js` (after T-68), `src/hero/lantern/voices.js` (new), `src/tower/fighterView.js` (body light level in the dark only), `tests/versusHeroLayer.test.js`, `tests/towerMaps.test.js` (cases for these changes only), `src/hero/options/`, `character-options.html`, `src/audio/synthAudio.js` (shared file, small edit), `src/audio/AudioManager.js` (shared file, small edit: read the `voice` payload), `src/scenes/TowerScene.js` (shared file, small edit: tell mark shape at the ripple draw), `tests/audioMusic.test.js`
- proves: part of A-63 (this WP's check only; the A rows close in T-216)
- risk: medium (Fizz contrast near 7 : 1)
- handoff: finish Fizz's smoke ring (thicker corner puffs, one fade for the whole ring).
- handoff: Lug trim #b9c7b5 to about #ccd8c8 (now 6.83 : 1 two ticks after a shot, needs 7 : 1); take Lug's inner door and frame and Bonkle's shine out of the hull groups; own face in the dark is faint (1.3 x the body): try a lower body cap in `fighterView.js` while `rig.state.dark` (add the file to owns); put `land` on the event bus; events carry `voice`.
- handoff: move Bonkle's face ring a little off the glass (a notch shows at hero size); take Lug's slot and knob out of the hull groups too.
- handoff: the paint MINT and the own body colour of Bonkle (delta E 3.0) and Lug (2.95) look the same, and LEMON is close to Fizz (4.8): change the body colours, not the paints, to delta E 6 or more from every paint. Keep 7 : 1 and the kin tint rules.
- deliverables: DDC 6.1 to 6.4: sound presets per starter at one loudness; tell mark shapes; bios; cap anchors; the dev page reads the game defs and motion.
- check: `npm test`: every preset has the same peak gain; tell marks differ only in shape. Dev page: no red readout for the four; IoU matrix (idle, run phase 0.25); renders of the eight moments at 40 px and large, dark and lit, with and without reduceFlashing; in `harness/evidence/T-206/`. `npm run build`.

# Phase C-3: characters, the cast, Locker, cards and match

## T-207 Roster, kindling and save version 2
- status: done (2026-12-19; run wf_4abfed56-8bf hit the round cap on one major outside its owned files; the orchestrator applied the handoff edits in versusHeroLayer.js, LockerScene.js and TowerScene.js; 380 tests, build and browser run pass: `harness/evidence/T-207/fixed-*.png`)
- depends: T-68
- owns: `src/hero/roster.js` (new), `src/theme/playerRoster.js`, `src/config/progress.js` (shared file, small edit), `tests/progress.test.js`, `tests/playerRoster.test.js`
- proves: part of A-63 (this WP's check only; the A rows close in T-216)
- risk: high (a broken migration loses unlocks)
- deliverables: DDC 7.5, 7.6, 8.4: `ROSTER` with `earn`; pure `kindled(state)`; idempotent id map on every load; `progress_v1_backup` written once; new counters; `FREE`, `ROAD` hero steps and `DAILY_HEROES` changed; `recordMatch` counts `heroWins`, `dailyPlays`, `flawless`, `goalsDone`, `bestRank`; bot pick by rank from the whole roster; `met` list.
- check: `npm test`: v1 to v2; a v2 save with old ids written in again loads clean; the backup is written once; garbage falls back; every roster entry has one earn rule; `DAILY_HEROES` ids are all in `ROSTER`; past daily seeds keep their bot index; the pace test of DDC 7.4 for the 8 creatures. `npm run build`.

## T-208 Hero layer: creature defs, fixed lights, dispose, snapshot
- status: done (2026-12-20; run wf_04f68275-b37 clean in round 1; minors applied by the orchestrator, incl. cap and paint in the match)
- depends: T-203, T-207
- owns: `src/scenes/versus/versusHeroLayer.js`, `src/hero/lantern/buildLantern.js` (dispose of shared parts only), `src/ui/uiKit.js` (shared file, small edit), `src/ui/itemNames.js` (shared file, small edit), `tests/versusHeroLayer.test.js` (after T-202)
- proves: part of A-63 (this WP's check only; the A rows close in T-216)
- risk: medium
- handoff: `removeActor` does not dispose (menu geometries go from 8 to 24 over one match); refcount the shared bead, ring and gradient of buildLantern.js so old renderers leave no dispose listener.
- deliverables: DDC 8.2: `getHeroDef` returns creature defs (the match now gets lantern defs from the menu); rig height per def; fixed lights per preset; dispose on swap; fixed 60 Hz motion clock; `setRimPx` before each render; `snapshot(def, pose, w, h)` returning an `ImageBitmap`.
- check: `npm test` (def mapping, no per-actor light for lantern rigs). Browser: scene light count the same with 1, 4 and 12 actors and after 20 swaps; `renderer.info.memory` back to baseline after 20 swaps; match rim width in px the same after a Locker visit; a match from the menu with two starters, dark and lit; in `harness/evidence/T-208/`. `npm run build`.

## T-209 Locker: roster pages, caps, paints
- status: done (2026-12-20; runs wf_524d5201-8b3 and wf_fcbd58b9-e87, clean; the orchestrator fixed the step back after a pause; 590 tests, build pass)
- depends: T-208
- owns: `src/scenes/LockerScene.js`, `src/hero/cosmetics.js`, `src/scenes/versus/versusHeroLayer.js` (the `palette` helper field only), `tests/menuLayout.test.js`
- proves: part of A-63 (this WP's check only; the A rows close in T-216)
- risk: low
- handoff: write the locked text from the creature's `earn` rule (today Fizz reads 'UNLOCKS AT ? STARS') and list only ROSTER entries with `ready: true`.
- handoff: replace `getHeroDef(it.id).palette.body` with `getHeroDef(it.id).colors.tint`, then remove the `palette` helper field from `HERO_DEFS` in `versusHeroLayer.js`.
- deliverables: DDC 8.3 and 6.8: hero tab from `ROSTER` with pages and wins; CAPS tab; COLOURS tab with the paint hexes.
- check: `npm test`: layout with 30 fake roster entries at 891x411 and 844x390 (48 px targets, 8 px gaps, nothing over DONE); paint delta E and ring contrast rules. `npm run build`. Screenshots in `harness/evidence/T-209/`.

## T-210 Creature factory: Tuft, Lumbit, Poff, Glint (to 8)
- status: done (2026-12-21; run wf_e0bc1b5f-08a clean; the orchestrator applied the proved minors)
- depends: T-206, T-207, T-209
- owns: `src/hero/lantern/creatures.js` (after T-206), `src/hero/lantern/motion.js` (new jokes and quirks, after T-202), `src/hero/lantern/voices.js` (after T-206), `src/hero/roster.js` (after T-207), `src/audio/synthAudio.js` (new presets, after T-206), `tests/playerRoster.test.js` (after T-207), `src/hero/lantern/buildLantern.js` (hull normals, new part shapes only if needed), `tests/versusHeroLayer.test.js`, `tests/audioMusic.test.js` (cases for these changes only), `src/ui/lanternCard.js` (`ROOM` only)
- proves: part of A-63 (and the template of DDC 6.7) (this WP's check only; the A rows close in T-216)
- risk: medium (class E is new; IoU against 7 others)
- handoff: a creature with the earn kind `rounds` or `rank` needs a row in `EARN` (cards.js) and in `RULES` (roster.js).
- handoff: Fizz's smoke ring in `stepBeads` (motion.js): the tried edit is in T-206 run notes: `close = 1 - smooth(u, 0.8, 1)`, `r = (0.16 + 0.14 * u) * close`, `long = r * 1.2 * Math.tan(Math.PI / b.n)`, `thick = (0.07 + 0.05 * u) * close`, and `fade = 1` for a ring.
- handoff: the spark tell mark overlaps itself when small (drawn area 0.75 to 0.89 of the plain ring): use ticks that do not cross and test the drawn area at r = 4 and r = 10 for every mark. New marks (dot, leaf, drop) go in `TELL_MARKS`.
- handoff: voices: raise the boost of `puff` from 2.8 to about 3.6; measured loudness of all presets inside 3 dB; new presets `thud` (Lug land) and `click` (Fizz land), so a landing never sounds like another creature's shot.
- handoff: the hull of a flat box hardly grows to the side (Lug lid and foot have no team rim at hero size): give each face direction one equal weight in `hullGeometry`.
- handoff: the card tests run over every creature; if one is larger than the room, change `ROOM` in lanternCard.js or make it smaller.
- deliverables: DDC 6.5: the four through the template, each with earn rule, bio, glow-up data, originality table and name test.
- check: `npm test`: roster cases for 8 entries (fields, key, shapes, budgets); a save that meets each new rule kindles exactly that creature. Dev page: no red readout; IoU matrix of all 8; renders of the eight moments per new creature; a critic signs the four originality tables; in `harness/evidence/T-210/`. `npm run build`.

## T-211 Glow-up (10 wins, cosmetic only)
- status: done (2026-12-21; run wf_5896e57c-760 clean in round 2; the glow-up look shows in the Locker only until T-217)
- depends: T-210, T-212
- owns: `src/hero/lantern/glowups.js` (new), `src/hero/lantern/motion.js` (trim moment, after T-210), `src/scenes/LockerScene.js` (switch, after T-209), `src/config/progress.js` (shared file, small edit: `glowUps`, after T-212), `tests/progress.test.js` (after T-212)
- proves: part of A-63 (this WP's check only; the A rows close in T-216)
- risk: low
- handoff: the last Star Road step (240 stars, `hat:none`, NO CAP) looks the same as the free default cap BARE: give another visible reward there and keep the id valid in old saves. The Locker bottom row x 524 to 675, y 335 to 383 is free for the switch.
- handoff: in the Locker `pick()`, after `saveProgress`, compare `loadProgress().equipped[kind]` with the pick; if they differ show NOT SAVED ON THIS PHONE (same line and colour as the Result screen).
- deliverables: DDC 7.9 for all 8 creatures: glow-up tint and extra light detail, the Locker switch after 10 wins, the 0.6 s trim moment, the glow-up moment card hook.
- check: `npm test`: the switch unlocks at 10 wins with that creature and not before; gameplay numbers unchanged. Renders base vs glow-up at 40 px with the IoU readout (0.90 or more) and the trim moment with reduceFlashing on and off, in `harness/evidence/T-211/`. `npm run build`.

## T-212 Card data and earn rules
- status: done (2026-12-19; run wf_5b733b77-d44 clean in round 1; the orchestrator applied the proved minors; 497 tests, build pass)
- depends: T-207
- owns: `src/hero/lantern/cards.js` (new, pure), `src/config/progress.js` (shared file, small edit, after T-207), `tests/progress.test.js` (after T-207)
- proves: part of A-63 (this WP's check only; the A rows close in T-216)
- risk: medium
- deliverables: DDC 7.7: the card table (kinds, rules, finishes, props, hint lines); pure `cardsEarned(state)`; the summary of `recordMatch`, `foundEgg` and the road returns new card ids; the creature card follows `kindled(state)`; creature finish by wins; v1 back-fill from kept fields only.
- check: `npm test`: each rule earns its card once; same input gives the same cards; finishes follow the table; a full v1 save gets exactly the listed cards; the pace test (DDC 7.4) passes with cards. `npm run build`.

## T-213 Card render
- status: done (2026-12-20; run wf_8a5a9f37-cbc clean; the orchestrator applied the proved minors)
- depends: T-208, T-209, T-212
- owns: `src/ui/lanternCard.js` (new), `tests/menuLayout.test.js` (after T-209)
- proves: part of A-63 (this WP's check only; the A rows close in T-216)
- risk: medium (memory on the phone)
- handoff: one mesh per id in `CARD_PROPS`; rule text 'LIGHT IT UP: ' + `card.rule`; `cardProgress`, `cardHints`, `cardFinish`; no `cardDates` entry means no date shown.
- handoff: stills: `heroLayer.snapshot(getHeroDef(id), 'idle' | 'win' | 'unlit', w, h)` in whole device px returns an ImageBitmap or null without WebGL; the caller must `close()` it.
- deliverables: DDC 7.7: 3 : 4 arched card, one brass frame, front and detail sides, PLAIN, GOLD and GLOW finishes, unlit cards with rule, bar, MET and hints, non-creature card template; stills from `heroLayer.snapshot`, LRU 24.
- check: `npm test`: card ratio 3 : 4 and the arch; text 11 px or more. Renders of each kind and finish, earned and unlit, reduceFlashing on and off; a critic checks the banned card parts; cache bytes after opening 40 cards (24 MB or less); in `harness/evidence/T-213/`. `npm run build`.

## T-214 Result-screen card moment
- status: done (2026-12-21; run wf_e0bc1b5f-08a clean; the orchestrator applied the proved minors)
- depends: T-212, T-213
- owns: `src/scenes/GameOverScene.js` (shared file, small edit), `tests/menuLayout.test.js` (after T-213)
- proves: part of A-63 (this WP's check only; the A rows close in T-216)
- risk: low
- handoff: read `summary.cards`; let `saveProgress` report a failed write and show NOT SAVED on the Result screen.
- handoff: add `win: won` to the `result-p1` actor in `renderHeroes` (DDC D-21): the layer already plays the full win.
- handoff: the Locker also shows a pick as ON when the save was refused: use the same NOT SAVED line there if it is a small edit.
- handoff: small card faces: `drawCard` at 48 px wide (picture only under 72 px); `lit: false` then the default for the light-up; `turn` 0 to 1 for the turn. Skip cards with `ready: false`.
- deliverables: DDC 7.8: moment card 1,000 ms; creature card 2,000 ms with step-out and PLAY IT; REMATCH always works; card faces row; next-up line; reduceFlashing fade.
- check: `npm test`: layout at 891x411 and 844x390 with 0, 1 and 4 new cards. Frame timing log and screenshots in `harness/evidence/T-214/`. `npm run build`.

## T-215 Lantern Book
- status: done (2026-12-21; run wf_97f98f8b-678 clean in round 2; the orchestrator applied the proved minors)
- depends: T-211, T-213, T-214
- owns: `src/scenes/LanternBookScene.js` (new), `src/scenes/LockerScene.js` (book button, after T-211), `src/main.js` (shared file, small edit: register the scene), `tests/menuLayout.test.js` (after T-214)
- proves: part of A-63 (this WP's check only; the A rows close in T-216)
- risk: medium
- handoff: keep `chevron` in LockerScene.js for now and import it from there (T-216 may move it to uiKit.js).
- handoff: the glow-up switch in the Locker takes x 532 to 675, y 335 to 383; keep the book button clear of it.
- handoff: use `cardRect`, `drawCard`, `cardRig` (`live: true`, only when turn is 1) and `cardStills.clear()` in `onExit`. `px = transform.scale * game.dpr` without a press scale. At most 24 different stills on screen at once. Measure the cost of one new still; if slow, make the first page over several frames. No cards with `ready: false`.
- handoff: register the book as scene "book" with payload `{ card: id }` (the Result faces open it so). When `payload.back` is set, BACK calls `switchScene(payload.back.scene, payload.back.payload)`; the Result then opens as it ended (`payload.seen`). A book opened from '+N' has no `card`.
- deliverables: DDC 7.10: CREATURES and MOMENTS tabs, shelves with counts and signs, cards as entries, detail card with live pose, USE, entry from the Locker and the Result card faces.
- check: `npm test`: layout cases. Browser: draw calls on the book are one rig plus one quad per visible card; screenshots with a fresh, a mid and a full save at 891x411 and 844x390; in `harness/evidence/T-215/`. `npm run build`.

## T-217 Glow-up everywhere, Result card fixes, the last road cap
- status: done (2026-12-21; run wf_97f98f8b-678 clean in round 1; the orchestrator applied the proved minors)
- depends: T-211, T-214
- owns: `src/scenes/versus/versusHeroLayer.js`, `src/ui/uiKit.js` (`renderHeroes` only), `src/tower/fighterView.js` (P1 glow-up only), `src/scenes/MenuScene.js` (P1 actor only), `src/scenes/GameOverScene.js`, `src/ui/lanternCard.js`, `src/hero/lantern/creatures.js` (glowUp data only), `src/hero/cosmetics.js`, `src/hero/lantern/buildLantern.js` (cap shape only), `src/hero/lantern/cards.js` (roadsEnd only), `src/config/progress.js` (ROAD only), `tests/versusHeroLayer.test.js`, `tests/towerMaps.test.js`, `tests/progress.test.js` (cases for these changes only)
- proves: part of A-63 (this WP's check only; the A rows close in T-216)
- risk: medium (shared files; T-215 runs at the same time in other files)
- handoff: hero layer actor entries take `glowUp` and `trim`: in `#updateActor` call `actor.motion.trim(entry.trim)` when a new boolean arrives and `wearGlowUp(actor, Boolean(entry.glowUp))` before `applyPose`; `renderHeroes` passes both. Home and Result pass `glowUp: wearsGlowUp(progress, hero)` on the P1 actor. The match sets `rig.setGlowUp(wearsGlowUp(loadProgress(), id))` on the P1 rig only; the bot stays plain. The card still of a glow-up card (`glowUpOfCard`) uses `setGlowUp(true)`. Do not edit LockerScene.js (T-215 owns it; T-216 removes `dressHero`).
- handoff: a trim that starts must take its start look from the rig, not from `!on` (two taps in one frame show the ON look for 15 ticks). `motion.trim(on, from)`.
- handoff: glow-up data: Lug's lit frame 0.06 u thick or a lit door window; a stronger tint for Glint and Taper; 40 px IoU against the base 0.90 or more.
- handoff: Star Road step 240 gives NO CAP, which looks like the free BARE cap: add a new cap id to HATS with its shape in `capGeometry`, point the 240 step and `roadsEnd.items` at it; keep `none` valid for old saves. The builder edit is in `harness/evidence/T-211/try-1-builder-notes.md` (Deferred).
- handoff: Result screen: the guest's facing stays 1 (done); on BACK from the book (`seen`) make one still a frame, not all at once; after the moment the big card opens the book (`this.openBook`), disabled when there is no book scene; add a `dim` option to `drawCard` and remove `withDimPictures`; `' · VS BOT'` with no map has a leading separator.
- deliverables: the glow-up look on Home, Result, the match (P1) and card stills; a real reward at road step 240; the Result fixes above.
- check: `npm test`: Home, Result and match P1 rigs wear the glow-up when the switch is ON and the bot never does; road step 240 gives a cap that is not BARE; an old save with `hat:none` still loads. Browser: Home, Result and a match with the glow-up ON, and a glow-up card, at 891x411, in `harness/evidence/T-217/`. `npm run build`.

## T-216 Integration, cleanup, phone run (A-65)
- status: done (2026-12-22: 782 tests, build, browser checks pass, 3 review rounds with no major. The owner skipped the phone run; it stays a follow-up in `harness/evidence/T-216/phone-run.md`. Open handoffs: tri-state `reduceFlashing` when the Home and Settings branch merges, drop `ROW.tilt` in `towerReplay.js`, remove `scenePointerUtils.js` with T-42, book re-check when a kin has a second creature)
- depends: T-205, T-206, T-215, T-217
- owns: `src/tower/towerWorld.js` and `src/tower/fighterView.js` (remove the legacy path), `src/scenes/TowerScene.js` (shared file, small edit), `src/scenes/versus/versusHeroLayer.js` (old imports), `src/scenes/LockerScene.js` (`wearableLayers`), `src/theme/playerRoster.js` (old sheets), old rig files in `src/hero/` (leave the game build, stay for `hero-lab.html`), `DESIGN.md` (Theme and Look lines), `docs/ARCHITECTURE.md`, `project overview/BUGS.md`, `harness/evidence/T-216/`
- proves: A-63, A-64, A-65
- risk: medium (the phone run needs the owner)
- handoff: play check of the bot at every rank, ROOKIE first: since T-200 it hits more often (rank 0: 3.2 to 4.0 per minute, rank 5: 4.9 to 7.3); owner decides BUG-044 and BUG-045.
- handoff: `normalizeSettings` drops `reduceFlashing`, so nobody can turn it on here; the Home and Settings branch adds it: check after that merge, else add it.
- handoff: the unused old match scene (`VersusGameScene`, `versusRenderer`) still imports `heroLayer` and `HERO_RIG_HEIGHT_UNITS`.
- deliverables: the old path out; a usage map with no unused module in the game build; DESIGN.md and ARCHITECTURE updated; the full rubric (DDC 9) scored; a release build for the phone.
- handoff: dead code on the dev page: `ownMat`, `transparent`, `shape: "ring"`, `flicker`, `groupMats` in `src/hero/options/`.
- handoff: the dev page readouts overlap with 8 lanes: a smaller font or two lines a column (`src/hero/options/page.js`).
- handoff: phone run: time the warm-up frames of the Result card moment and one card still; if one is over about 50 ms, spread them over more frames. The guest's empty glass at the end of the moment: judge it on the phone.
- handoff: remove `LockerScene.dressHero` once the hero layer takes `glowUp` (T-217); a tap on the switch during an idle quirk drops the quirk pose in one tick (optional blend over 0.08 s).
- handoff: Lantern Book CREATURES tab: one card per kin shelf leaves the screen mostly empty and repeats the kin on the card face: put the creatures in one grid (or two kins a row) and drop the kin line on book faces. The LANTERN BOOK button in the Locker reads as a fourth tab: move it next to BACK.
- handoff: one `stillKey` in lanternCard.js that `drawStill` and the book's `picture()` both use; a `picture: false` option on `drawCard` in place of `{ ...card, ready: false }` in the book.
- handoff: the match glow-up: pass `wearsGlowUp` from TowerScene through `createTowerWorld` to the team 0 view when the view is made (no `loadProgress()` in a game tick, no plain first frame). Lug's and Glint's glow-ups are faint at match size: judge on the phone.
- handoff: an old save that wears `none` shows no ON chip on the CAPS tab: show BARE as ON. A fast double tap on the big Result card skips the moment and opens the book: open it only 0.3 s after a skip.
- handoff: time the first frames of the full MOMENTS page on the phone (one new still a frame, about 230 ms each in software WebGL).
- check: `npm test`, `npm run build`; copy lint (DDC P13) clean over `src/`; frame-time probe per map; phone run with the FPS overlay: 55 fps or more on average with two creatures; the owner plays 3 matches or more and judges Q-2 (owner-assisted); evidence in `harness/evidence/T-216/`.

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

# Landing page (2026-12-22, normal mode)

## T-300 Landing page, browser build of the game and privacy page
- status: done
- depends: none
- owns: `site/`, `vite.site.config.js`, the `build:site` script in `package.json`, `harness/design/landing-page.md`, `harness/evidence/T-300/`
- risk: low (new files only; the game source is read, never changed)
- proves: A-300..A-304
- check: `npm test`, `npm run build`, `npm run build:site`, then `node harness/evidence/T-300/check.mjs` (renders at 1280x800 and 390x844 of each state, overflow at 360 to 1440, PLAY run, request log, contrast); each rule of `~/.claude/design.md` answered in the report.

# Phase 8-R: Home and Settings, research (swarm, planned 2026-12-11)

Checks A-55 to A-59 and A-90 to A-92 in `PRD.md` (A-60+ and T-60+ are reserved by the characters swarm thread, Phase C; this run uses T-57..T-59 and T-90+). Research agents change no code. Output goes to `harness/research/`.
The WP tasks of Phase 8-1 and 8-3 are added when the direction is final (end of T-91).

## T-57 Audit of Home, Locker, Result and the UI kit
- status: done (2026-12-11; file is local only, `harness/research/` is in `.git/info/exclude`)
- depends: none
- owns: `harness/research/audit-home-screens.md`, `harness/evidence/T-57/`
- risk: normal
- proves: A-55
- check: the file exists with: tokens in use and where they are bypassed (file:line), every button, panel and label style, layout of each screen in the 891x411 box, touch rule breaks, what moves, missing states, missing options, what a player of 10 to 16 wants here, a ranked fix list, the tests that must keep passing.

## T-58 Reference sweep
- status: done (2026-12-11; file is local only, `harness/research/` is in `.git/info/exclude`)
- depends: none
- owns: `harness/research/browse-reference-sites.md`, `harness/evidence/T-58/`
- risk: normal
- proves: A-55
- check: the file covers at least 10 sites or apps opened in a real browser (4 or more are mobile game home or settings screens), each with look, best ideas, measured values where they could be sampled and a port verdict for a Canvas 2D landscape phone game; a ranked top 10 to 15; a "Not doing, and why" list.

## T-59 Category and platform notes
- status: done (2026-12-11; files local only, see the T-58 note)
- depends: none
- owns: `harness/research/mobile-game-home-apps.md`, `harness/research/android-canvas-playbook.md`, `harness/evidence/T-59/`
- risk: normal
- proves: A-55
- check: both files exist with sources: what leading mobile games put on the home screen and in settings and in what order, rules for players of 10 to 16 and for Google Play Families; Android WebView limits that shape the screens (safe areas and cut-outs, back button, haptics through Capacitor, reduced motion, font and canvas sharpness), each idea tagged `[now]` or `[needs plugin]`.

# Phase 8-D: direction

## T-90 Design direction draft with mockups
- status: done (2026-12-11)
- depends: T-57 (audit-home-screens.md), T-58 (browse-reference-sites.md), T-59 (both notes)
- owns: `harness/DESIGN-DIRECTION.md`, `harness/evidence/T-90/`
- risk: wide (every build agent follows this file)
- proves: A-56
- check: the file has the ten headings of the direction template, rules with numbers, a per-screen plan for Home and Settings, and mockups at 844x390 and 891x411 saved in the evidence folder.

## T-91 Critic panel and final direction
- status: done (2026-12-11)
- depends: T-90 (DESIGN-DIRECTION.md draft)
- owns: `harness/DESIGN-DIRECTION.md` (critique log, final version), `harness/evidence/T-91/`
- risk: wide (every build agent follows this file)
- proves: A-56
- check: three critic files (player, design director, platform engineer) in the evidence folder; every point is in the critique log as adopted, partly or rejected with a reason; the version is bumped; the WP tasks of the build phases are in this file.

# Phase 8-1 and 8-3: foundation and screens (WPs from the final direction)

Plan source: `harness/DESIGN-DIRECTION.md` v1.0 section 6. Order: T-92 -> (T-93 || T-94) -> (T-95 || T-96) -> T-97.
WP and phase branches are local (`wp/T-xx`), merged into `claude/project-thread-47l1qi` with `git merge --no-ff` after a
clean review. Not owned by any WP: `src/scenes/TowerScene.js` (maps thread), `src/scenes/LockerScene.js`,
`src/hero/`, `src/scenes/versus/versusHeroLayer.js`, `src/theme/playerRoster.js` (characters thread), `src/tower/*`,
`android/`, `src/ui/VersusPauseOverlay.js`, `tests/versusPause.test.js`. No new test files (owner rule); edits to
existing test files only.

## T-92 WP-0 Seams (day-0 serial commit)
- status: done (2026-12-11, merged f639c90)
- depends: T-91 (DESIGN-DIRECTION.md v1.0 sections 2, 4.1, 5.4)
- owns: `src/theme/tokens.js`, `tests/tokens.test.js`, `src/config/settings.js`, `tests/settings.test.js`, `src/platform/back.js`, `src/platform/haptics.js` (new), `src/scenes/SettingsScene.js` (new stub), `src/main.js`, `package.json`, `package-lock.json`, `vite.config.js`
- risk: wide (tokens, settings and back are read by every screen)
- proves: A-59 (part)
- check: additive tokens only (no existing value changes); 8 settings keys with `getSettings()`; `handleBack` + Escape router with `backAction()` unchanged; haptics module with a dynamic import and no-op fallback; `@capacitor/haptics` in package.json; Settings stub registered; `__APP_VERSION__`. `npm test` (existing tests unchanged except the two `toEqual` objects in `settings.test.js`), `npm run build`; desktop: Escape on the Settings stub returns Home, Escape in a match pauses once.

## T-93 WP-1b Kit
- status: done (round 2 clean; evidence/T-93/report.md)
- depends: T-92 (new tokens and `getSettings()`)
- owns: `src/ui/uiKit.js`
- risk: wide (every screen draws with the kit)
- proves: A-58, A-59 (part)
- check: section 3 parts under new names, old API frozen; press hold, slide-off cancel; screen-space text at real px; cached glow; DEV kit log. `npm test`, build; Locker and Result renders before and after identical; kit sheet at 844x390, 891x411, 800x360.

## T-94 WP-1c Render rig and lint
- status: done (round-5 cap on 2 non-code blockers, closed by orchestrator; dialog renders moved to T-96; evidence/T-94/report.md Try 6)
- depends: T-92 (Settings scene registered)
- owns: `scripts/render-screens.mjs`, `scripts/design-lint.mjs`, `scripts/design-lint.allow.json`, `dev/screens.html`
- risk: normal
- proves: A-58, A-59 (proof tooling)
- check: Playwright from a scratch folder (no package.json change), frozen clock, seeded saves; renders Home (4 states) and Settings (rest, reset, privacy, about) at 3 sizes + 700x330 smoke; checks for type floor, string count, filled-accent count, accent share and grid; design and copy lint with a passing self-test; "before" PNGs of today's Home.

## T-95 WP-3a Home
- status: done (round 2 clean; option 2; rig 172 per direction v1.1)
- depends: T-93 (kit API), T-94 (rig), A-57 (owner's layout pick; default option 2)
- owns: `src/scenes/MenuScene.js`, `tests/menuLayout.test.js`
- risk: normal
- proves: A-58
- check: layout test matches every rect of direction 5.1 within 0.5 px and the touch, gap and grid rules; `npm test`, build; lint 0 on MenuScene; 4 states x 3 sizes; at most 25 strings; accent share at most 7% outside the stage with PLAY at least 85% of it.

## T-96 WP-3b Settings
- status: done (round 1 clean)
- depends: T-93 (kit), T-92 (settings keys, haptics), T-94 (rig)
- owns: `src/scenes/SettingsScene.js` (after T-92), `src/config/progress.js`, `tests/progress.test.js`, `tests/settings.test.js` (after T-92, layout cases)
- risk: normal
- proves: A-59
- check: `buildSettingsLayout()` per direction 5.2; privacy, about and reset dialogs; back closes a dialog with the safe answer; `resetProgress` keeps settings; REPLAY TUTORIAL starts the tutorial match; LEFT-HANDED row hidden (`SHOW_LEFT_HANDED = false`) until the maps thread lands T-108. `npm test`, build, lint 0; renders at 3 sizes, including the reset, privacy and about dialog states of the rig (moved from T-94); browser: each toggle survives a reload.

## T-97 WP-INT Integration and phase panel
- status: done for the build (round-5 cap on 3 non-code blockers, closed by orchestrator, evidence/T-97/report.md Try 6); phase panel next; phone fps unproven, inset clamp open
- depends: T-95 (Home), T-96 (Settings)
- owns: `src/core/Game.js`, `src/config/constants.js`, `src/scenes/GameOverScene.js`, `src/audio/MusicManager.js`, `tests/gameCore.test.js`, `DESIGN.md`, `docs/ARCHITECTURE.md`, `package.json` (scripts only, from T-94), `src/scenes/SettingsScene.js` (keyboard focus only, after T-96)
- risk: wide (scene switching)
- proves: A-90, A-91
- check: scene fade with `switchScene` still synchronous; Result on kit parts; `onBack` in the scene contract; DESIGN.md updated; phase panel passes in one round; `npm test`, build; Escape on every screen; on the phone Home at rest averages 110 fps or more. From T-93/T-94 handoffs: npm scripts `lint:design`, `lint:design:self-test`, `render:self-test`; keyboard focus (moveFocus/pressFocused) on Settings like Home; cut-out inset clamp (direction 2.3) needs a platform inset source.

## T-98 Menu flow: from opening the game to playing a creature
- status: done (2026-12-22, `harness/evidence/T-98/report.md`); phone run open
- depends: T-97, T-217
- owns: `src/scenes/LockerScene.js`, `src/scenes/LanternBookScene.js`, `src/scenes/MenuScene.js`, `src/scenes/GameOverScene.js`, `src/scenes/SettingsScene.js`, `src/ui/uiKit.js`, `dev/screens.html`
- risk: normal
- proves: A-93
- check: brief `harness/design/menu-flow.md`; `npm test`, build, lint 0, render rig; pictures at 844x390, 891x411, 800x360; a browser run by touch from cold start to a match.

## T-99 Menu world: a painted place behind every menu screen
- status: done (2026-12-22, `harness/evidence/T-99/report.md`); phone run and the owner's look open
- depends: T-98
- owns: `src/ui/menuWorld.js`, `src/ui/uiKit.js`, `src/theme/tokens.js`, `src/scenes/MenuScene.js`, `src/scenes/LockerScene.js`, `src/scenes/GameOverScene.js`, `dev/screens.html`
- risk: normal
- proves: A-94
- check: brief `harness/design/menu-world.md`; `npm test`, build, lint 0, render rig; pictures of the three maps; frame rate against the version before; still with REDUCE FLASHING.

# Phase 8 cutover: PR into `main_2` on the owner's yes

## T-310 Challenge a friend: a link that carries one duel and its score
- status: done (2026-12-22, `harness/evidence/T-310/`); public address set in T-301
- depends: T-55 (Daily Duel and share card), T-99
- owns: `src/config/challenge.js`, `src/config/progress.js` (recordMatch), `src/scenes/TowerScene.js`, `src/scenes/GameOverScene.js`, `src/scenes/MenuScene.js`, `src/main.js`, `docs/PRIVACY.md`, `tests/progress.test.js`, `tests/menuLayout.test.js`
- risk: normal
- check: brief `harness/design/challenge-friend.md`; `npm test`, build, lint 0; browser at 844x390: link opens the card, PLAY plays spire vs Stalker Fizz with flare night, Result shows the verdict, CHALLENGE shares a valid link back.

## T-301 Put the landing page and browser game online
- status: doing (live check open, `harness/evidence/T-301/report.md`)
- depends: T-300, T-310
- owns: `.github/workflows/pages.yml`, `site/public/`, `site/index.html`, `vite.site.config.js`, `src/config/challenge.js`, `docs/PRIVACY.md`, `docs/STORE.md`
- risk: normal
- check: `npm test`, both builds; the live landing, privacy and game pages load without errors; a live challenge link opens its card.

## T-320 New main hero: ten mockups, the owner picks one
- status: done (2026-12-22): the owner picked number 10, Dot, and asked for a Dot family (T-340)
- depends: none
- owns: `dev/heroes/`
- risk: none for the game (nothing in `src/` changes before the pick)
- check: `dev/heroes/README.md`; page https://claude.ai/artifact/9vMiasYjt7guUiPaA9KbHR; fresh reviewers name all eight right in colour, in the dark and as black shapes; 59 fps or more at 1280x760, 720x760 and 390x760; no sideways scroll, no console errors.
- added 2026-12-22: the owner loves all eight and asked for one more, "unique, something that makes people get back to the game". Number 9 is Gumbo, a chewing gum with a shoe stuck on its head; a new shoe lands every day. Idea for the game, not built: everybody gets the same shoe that day, win one duel to keep it, missed shoes come round again. No streaks, no countdown, no purchases.
- added 2026-12-22 (later): the owner asked for number 10, "totally different", with rules: players come back to it, share it, edit it, want to improve it and use it; "not basic"; mockup only. Number 10 is Dot, a tiny planet: the player builds a world on its head (nine things, each in three sizes, dragged to its place; six colour sets). Idea for the game, not built: a win gives a new thing or one size up, nothing is ever lost, the world travels in the challenge link (T-310) so a friend can visit it. No accounts, no purchases, no streaks, no timers. Three fresh viewers named the idea right ("a little planet, you build your own world and show it to a friend"); weak points they found and that stay: at match size only the biggest thing reads, and the body (a ball with feet) is close to other ball heroes.
- next: branch the picked hero into the cast, port it to the game renderer, keep the squishy moves.

## T-311 A robot that hunts and shoots; 3 shots then a pause; 5 hits
- status: done (2026-12-22, `harness/evidence/T-311/report.md`); the owner's play verdict open
- depends: T-99
- owns: `src/tower/towerWorld.js`, `src/tower/botRanks.js`, `src/tower/towerData.js`, `src/scenes/TowerScene.js`, `tests/towerMaps.test.js`
- risk: normal
- check: `npm test`, build, lint 0; the robot reaches a still player on every floor of every map; simulated matches per rank; HUD picture at 891x411.

## T-330 The level ladder: levels without end, made by rules
- status: done (2026-12-22, `harness/evidence/T-330/report.md`); the owner's play verdict and the phone run open
- depends: T-311, T-310
- owns: `src/config/levels.js`, `src/tower/mapMaker.js`, `src/tower/levelArms.js`, `src/utils/seeded.js`, `src/scenes/LevelsScene.js`, `src/ui/levelGlyphs.js`, `src/config/progress.js`, `src/config/challenge.js`, `src/tower/towerWorld.js`, `src/tower/movement.js`, `src/scenes/MenuScene.js`, `src/scenes/TowerScene.js`, `src/scenes/GameOverScene.js`, `src/scenes/LockerScene.js`, `dev/screens.html`, `tests/progress.test.js`, `tests/towerMaps.test.js`, `tests/menuLayout.test.js`
- risk: normal
- proves: A-330..A-335
- check: brief `harness/design/level-ladder.md`; `npm test`, build, lint 0; scan of maps 3 to 10009; simulated matches; browser runs at 844x390, 891x411, 800x360; an independent review.
- note: the first commits say T-320 and T-321; T-320 is the hero mockups of another thread.

## T-340 The Dot family: eight heroes, a world to build, weapon models
- status: done (2026-12-23, `harness/evidence/T-340/report.md`); merged on the owner's yes; the play verdict and the phone run open
- depends: T-320, T-330
- owns: `src/hero/**`, `src/scenes/versus/versusHeroLayer.js`, `src/tower/fighterView.js`, `src/scenes/LockerScene.js`, `src/scenes/LanternBookScene.js`, `src/scenes/MenuScene.js`, `src/scenes/GameOverScene.js`, `src/ui/lanternCard.js`, `src/ui/itemNames.js`, `src/config/progress.js`, `src/config/challenge.js`, `scripts/bake-dots.mjs`, `site/`, `docs/store/`, `docs/STORE.md`, app icons, the tests of these files
- risk: normal
- proves: A-340..A-344
- check: brief `harness/design/dot-family.md`; `npm test`, both builds, lint 0; browser runs at 844x390 of every screen and of a match in the dark and in the light; the web page at 1280x800 and 390x844; an old save.

## T-350 Hero hall, superpowers, workshop with upgrades, level map as islands
- status: done (2026-12-23, `harness/evidence/T-350/report.md`); the merge into `main_2` and the owner's play verdict open
- depends: T-330, T-340
- owns: `src/config/powers.js`, `src/config/progress.js`, `src/tower/powerMoves.js`, `src/tower/towerWorld.js`, `src/tower/movement.js`, `src/tower/towerReplay.js`, `src/scenes/TowerScene.js`, `src/scenes/HallScene.js`, `src/scenes/WorkshopScene.js`, `src/scenes/LevelsScene.js`, `src/scenes/DuelScene.js`, `src/scenes/MenuScene.js`, `src/scenes/GameOverScene.js`, `src/ui/hallWorld.js`, `src/ui/workshopWorld.js`, `src/ui/islandWorld.js`, `src/ui/doors.js`, `src/ui/powerShow.js`, `src/ui/powerGlyphs.js`, `src/ui/cardGlyph.js`, `src/ui/uiKit.js`, `src/audio/synthAudio.js`, `src/theme/tokens.js`, `dev/screens.html`, `scripts/design-lint.mjs`, the tests of these files
- risk: normal
- check: brief `harness/design/hero-hall.md`; `npm test`, build, lint 0; 25 or more simulated rounds per power; browser runs of every screen at 844x390 and 800x360; a match with each power; an old save; the phone.

## T-360 Home as a lobby, a real menu structure, motion that answers
- status: doing (2026-12-23)
- depends: T-350
- owns: `src/theme/tokens.js`, `src/ui/motion.js`, `src/ui/uiKit.js`, `src/ui/frame.js`, `src/ui/lobbyParts.js`, `src/ui/placeCache.js`, `src/ui/menuWorld.js`, `src/ui/roadWorld.js`, `src/core/Game.js`, `src/core/nav.js`, `src/platform/back.js`, `src/platform/haptics.js`, `src/audio/AudioManager.js`, `src/audio/synthAudio.js`, `src/config/marks.js`, `src/config/nextThing.js`, `src/config/progress.js`, `src/scenes/MenuScene.js`, `src/scenes/RoadScene.js`, the other menu scenes, their tests
- risk: normal
- check: brief `harness/design/lobby.md`; `npm test`, build, lint 0; films of the real game at 844x390 (cold start, press, every travel kind, calm mode); stills at 800x360 and 891x411; an independent review by film and by code; a phone run.

# Menu run, phase M-3: screens (swarm, 2026-12-24)
Phases R, D and foundation of this run are done inside T-360 (commits 4ff9f05, 655c2f1, a79dcde). Brief for all: `harness/design/lobby.md`.

## T-361 One top bar on every page, MAP tabs
- status: done (2026-12-24, review round 2 passed, 4.6)
- depends: T-360 (reads the kit and travel of a79dcde)
- owns: `src/ui/frame.js`, `src/ui/topBar.js`, `src/ui/uiKit.js`, `src/scenes/LevelsScene.js`, `src/scenes/DuelScene.js` (bar), `src/ui/islandWorld.js`, `tests/frame.test.js`, `tests/kitTouch.test.js`, `tests/levels.test.js`, `tests/duel.test.js`, `dev/screens.html`, `scripts/design-lint.mjs`
- risk: normal
- proves: A-361
- check: `npm test`, lint 0; stills of both MAP pages at three sizes; strip of the tab slide with a still bar

## T-362 ROAD: the road of stars and TODAY
- status: done (2026-12-24, review round 2 passed)
- depends: T-361 (uses its bar)
- owns: `src/scenes/RoadScene.js`, `src/ui/roadWorld.js`, `src/main.js`, `src/ui/placeCache.js`, `tests/road.test.js`, `tests/placeCache.test.js`; shared, own lines only: `src/theme/tokens.js`, `dev/screens.html`
- risk: normal
- proves: A-362
- check: `tests/road.test.js`; stills for three saves; strips of open, swipe, ticket, tab, close, PLAY DAILY

## T-363 Hero hall and hero page under the bar, marks per tile
- status: done (2026-12-24, review round 4 passed, 4.6)
- depends: T-361 (uses its bar)
- owns: `src/scenes/HallScene.js`, `src/ui/hallWorld.js`, `src/scenes/WorkshopScene.js`, `src/ui/workshopWorld.js`, `src/ui/tileMarks.js`, `tests/hall.test.js`, `tests/workshop.test.js`; shared, own lines only: `dev/screens.html`
- risk: normal
- proves: A-363
- check: own tests; stills of the hall and four tabs; strips of the walk there and back

## T-364 Book with RECORDS, Settings and free duel under the bar
- status: done (2026-12-24, review round 4 passed, 4.7)
- depends: T-361 (uses its bar)
- owns: `src/scenes/LanternBookScene.js`, `src/ui/lanternCard.js`, `src/scenes/SettingsScene.js`, `src/scenes/DuelScene.js` (content), `src/scenes/GameOverScene.js`, `src/ui/recordsPage.js`, `src/ui/robotRanks.js`, `src/core/nav.js` (the RECORDS tab), `tests/nav.test.js`, `tests/records.test.js`, `src/config/progress.js`, `tests/progress.test.js`, `tests/starBook.test.js`, `tests/starCard.test.js`, `tests/settings.test.js`, `tests/duel.test.js`, `tests/result.test.js`
- risk: normal
- proves: A-362
- check: own tests, also with an old save; stills of the three tabs, Settings and free duel

## T-365 Rewards that fly, last rough edges of Home
- status: done (2026-12-24, review round 3 passed)
- depends: T-361 (Home's counters are drawn by its bar)
- owns: `src/scenes/MenuScene.js`, `src/ui/lobbyParts.js`, `src/ui/menuWorld.js`, `src/theme/tokens.js`, `tests/home.test.js`, `tests/tokens.test.js`, `src/scenes/LevelsScene.js` and `tests/levels.test.js` (the show on the map only)
- risk: normal
- proves: A-364
- check: `tests/home.test.js`; strips of a win with 4 stars, a loss with 1, a tap in the middle, calm mode

## T-366 WP-INT: wiring, films of the whole menu, docs
- status: done (2026-12-24, panel round 5 passed in all four parts; round 1 failed in four, round 2 in two, rounds 3 and 4 in one: `fixes-round-P1.md` to `-P5.md`, `report.md`)
- depends: T-361..T-365 (reviews the joined result)
- owns: handoffs from T-361..T-365, `docs/ARCHITECTURE.md`, `docs/AGENT_STATE.md`, `DESIGN.md`, `harness/evidence/T-366/`
- risk: normal
- proves: A-360
- check: `npm test`, `npm run build`, lint 0; films of every travel kind between the menu places with their frame log. The panel result itself is A-365 and is recorded by the orchestrator.

## T-367 The menu on the owner's phone
- status: done (2026-12-25, `harness/evidence/T-367/`)
- depends: T-366 (installs its build)
- owns: `harness/evidence/T-367/`
- risk: normal
- proves: A-366
- check: 20 journeys on the phone with the frame log; never while the owner uses another app
- needs the owner's PC: the app on the phone is signed with the debug key of that PC, so an APK built elsewhere cannot be
  installed over it without removing the app and its saves. Build and install there: `npm ci && npm run build && npx cap sync
  android && cd android && ./gradlew assembleDebug`. A cloud machine has no graphics card; its frame times say nothing.

# Ladder, coins and champions (2026-12-25, three parallel swarms)
Plan and contract: `harness/PRD.md` section "Ladder, coins and champions". Each stream adds its own tasks only under its
own heading, inside its own id range, and only its own thread edits that heading.

## Stream L: one map per island, ten levels, a champion at the top (thread "Ladder")
## T-370 Ladder stream: plan, build and prove (split into T-371..T-379 by the stream's orchestrator)
- status: doing (T-371, T-373 done; T-372 waits for T-399, see Q-L3)
- depends: none
- owns: `src/config/levels.js`, `src/tower/botRanks.js`, `src/tower/mapMaker.js`, `src/tower/towerMaps.js`, `src/tower/mapThemes.js`, `src/scenes/LevelsScene.js`, `src/ui/islandWorld.js`, `src/ui/levelGlyphs.js`, `harness/design/level-ladder.md`, the tests of these files, `harness/evidence/T-370..T-379/`
- risk: high (changes every shared level; LEVEL_RULES 3)
- proves: A-370, A-371, A-372
- check: `npm test`, `npm run build`; automatic matches before and after (scripts from `harness/evidence/T-330/`), saved in evidence

## T-371 One map per island, ten levels, robots a bit easier (WP of T-370)
- status: done (verifier try 1 pass for A-370, A-371: `harness/evidence/T-371/report.md`)
- depends: none
- owns: `src/config/levels.js`, `src/tower/botRanks.js`, `src/ui/levelGlyphs.js`, `tests/islands.test.js`, `tests/levels.test.js`, the level-ladder describe of `tests/progress.test.js`, `harness/design/level-ladder.md`
- proves: A-370, A-371
- check: `npm test`, `npm run build`; `harness/evidence/T-371/sim/run.mjs` before (0410391) and after

## T-372 Champions at level 10: one or two, beaten with upgrades (WP of T-370)
- status: done (tuned with stream C's coins in T-399: `harness/evidence/T-399/tuning.md`, A-372 pass)
- depends: T-371
- owns: `src/config/levels.js` (champion part), `tests/islands.test.js`
- proves: A-372
- check: `harness/evidence/T-371/sim/champ.mjs` on islands 1, 2, 5, 10, 50, 100 matches each; with C merged use `sim/kits-joint.mjs`
- handoff to T-399: re-tune `championHearts` / `CHAMPION_POWER` in `src/config/levels.js` together with C's `islandPay`; LevelsScene's "+10 PER NEW FLAME" should read C's `flameCoins(n)`

## T-373 Island screen and match look (WP of T-370)
- status: done (844x390 stills of LEVELS islands 1, 2, 3, 5, 18 and level 10 / 20 matches, no page errors; local in `harness/evidence/T-373/`)
- depends: T-371
- owns: `src/scenes/LevelsScene.js` (unchanged in the end: the ticket already names the island's map)
- proves: A-370 (look)
- check: browser run at 844x390

## Stream C: coins from every match, upgrades without end, awards (thread "Coins")
## T-380 Coins stream: plan, build and prove (split into T-381..T-389 by the stream's orchestrator)
- status: done
- depends: none
- owns: `src/config/powers.js`, `src/config/progress.js`, `src/config/challenge.js`, `src/config/nextThing.js`, `src/config/marks.js`, new `src/config/awards.js`, `src/scenes/WorkshopScene.js`, `src/ui/workshopWorld.js`, `src/scenes/GameOverScene.js`, `src/ui/resultParts.js`, `src/ui/powerGlyphs.js`, the tests of these files, `harness/evidence/T-380..T-389/`
- risk: high (save format, challenge links)
- proves: A-380, A-381, A-382
- check: `npm test`, `npm run build`; old saves from `tests/` load unchanged; stills of Workshop and Result at 844x390

Stream C plan (2026-12-25, orchestrator of thread "Coins"): T-381..T-384 done on branch `claude/project-thread-pmmmkd`; deferred minors m-6..m-8 in `harness/evidence/T-384/report.md`.

## T-381 Coins from every match, a win at least twice a loss
- status: done
- depends: none
- owns: `src/config/progress.js` (COINS, coinsOf, island pay), `src/ui/resultParts.js`, `src/scenes/GameOverScene.js`, `tests/progress.test.js`, `tests/result.test.js`
- risk: normal
- proves: A-380
- check: tests: every kind of match (free duel, level, old level, champion, Daily, challenge) pays coins, each win line at least 2x the loss of the same match kind, pay grows with the island; Result still at 844x390 shows the coin lines

## T-382 Upgrades without end
- status: done
- depends: none
- owns: `src/config/powers.js`, `src/config/challenge.js`, `src/config/nextThing.js`, `src/scenes/WorkshopScene.js`, `src/ui/workshopWorld.js`, `src/ui/powerGlyphs.js`, `tests/powers.test.js`, `tests/workshop.test.js`, `tests/share.test.js`, `tests/nextThing.test.js`
- risk: high (save format, challenge links)
- proves: A-381
- check: tests: POWER, CHARGE and SPEED have no last step (HEARTS keeps one), prices rise and gains shrink to step 500, kitOf is finite and a whole number of stars, old saves keep their steps, old links read the same, links carry steps over 9, any hero id (champions) gets steps; Workshop still at 844x390 with a hero past step 9

## T-383 Medals
- status: done
- depends: T-381 (both edit `progress.js`: T-383 runs after it on the same branch)
- owns: new `src/config/awards.js`, new `src/ui/medalShelf.js`, `src/config/progress.js` (medals part), `src/config/marks.js`, `tests/awards.test.js` (new)
- risk: normal
- proves: A-382
- check: tests: at least 8 medals, each paid once, a save from before gets the medals it earned (once), Result names a new medal; still of the medal shelf and of a Result with a medal at 844x390. The hall wall is a handoff to T-399 (HallScene belongs to stream B)

## T-384 Stream C proof and handoffs
- status: done
- depends: T-381, T-382, T-383
- owns: `harness/evidence/T-380..T-389/`, the stream C lines of PRD, TASKS and PROGRESS
- risk: normal
- proves: A-380, A-381, A-382 (independent review)
- check: independent verifier and code review with zero blockers and majors; `npm test`, `npm run build`; island coin table for stream L (what levels 1 to 9 pay and buy); handoffs for T-399 written
- handoffs: in `harness/evidence/T-384/report.md` (TowerScene HP pips past 20 hit points, addPowers at start, HallScene way to UPGRADES and the medal shelf, LevelsScene flameCoins)

## Stream B: fearsome champions you can win and play (thread "Champions")
## T-390 Champions stream: mockups, owner's pick, build and prove (split into T-391..T-398 by the stream's orchestrator)
- status: doing (built; waits for the owner's yes on the PR, then T-399)
- depends: none (the build part waits for the owner's pick, A-390)
- owns: `src/hero/**` (with `roster.js`, new `champions.js`, `championPowers.js`), `src/tower/powerMoves.js`, `src/tower/fighterView.js`, `src/scenes/HallScene.js`, `src/ui/hallWorld.js`, `harness/design/champions.md`, the tests of these files, `harness/evidence/T-390..T-398/`; also `scripts/bake-dots.mjs` (one line: bake the champions)
- risk: normal
- proves: A-390, A-391, A-392
- check: `npm test`, `npm run build`; mockup page for the owner; stills and a film of a champion entrance at 844x390; child panel
- branch: `claude/project-thread-7pcl8r` (from 0410391). Report: `harness/evidence/T-390/report.md`

### T-391 Champion mockups (WP-B1)
- status: done (owner kept all eight, 2026-12-25)
- owns: `src/hero/dots/champions/**`, `src/hero/dots/body.js` (eye glow), `src/hero/dots/baked/<champion>.*.bin`, `harness/evidence/T-391/`
- proves: A-390
- check: page https://claude.ai/artifact/Mocni1L34iUPApiBBFhWwx; lab `/harness/evidence/T-391/lab/index.html` (`?tier=2`)

### T-392 Champion order per island (WP-B2)
- status: done
- depends: T-391
- owns: `src/hero/champions.js`, `src/hero/dots/family/index.js` (getMember draws champions), `tests/champions.test.js`
- check: tests: every island 1..1000 has new champions, tiers, two different on two-champion islands

### T-393 Stronger tiers (WP-B3)
- status: done
- depends: T-392
- owns: `src/hero/dots/champions/tiers.js`, tests
- check: stills of tiers 2 and 3 (`harness/evidence/T-391/tier2.jpg`, `tier3.jpg`, local)

### T-394 Champion powers (WP-B4)
- status: done
- depends: T-392
- owns: `src/hero/championPowers.js`, `src/tower/powerMoves.js`, `tests/championPowers.test.js`
- check: each champion's power starts, ends and does its base job in a real match world

### T-395 Champion entrance (WP-B5)
- status: done (built and in stills; in the match after T-399)
- depends: T-392
- owns: `src/tower/fighterView.js`, `src/hero/dots/motion.js`, `tests/championEntrance.test.js`, `harness/evidence/T-395/`
- proves: A-391 (part)
- check: stills 844x390 `harness/evidence/T-395/*.png` (local); family motion checksums unchanged

### T-396 Champions wing in the hall (WP-B6)
- status: done (equip waits for the T-399 handoffs)
- depends: T-392, T-394
- owns: `src/hero/roster.js`, `src/scenes/HallScene.js`, `src/ui/hallWorld.js`, `tests/hall.test.js`, `tests/championHall.test.js`, `harness/evidence/T-396/`
- proves: A-392 (part)
- check: tests; stills `harness/evidence/T-396/*.png` (local); handoffs `harness/evidence/T-396/handoff.md`

### T-397 Stream B review (WP-B7)
- status: done (round 1: 2 majors fixed in ad0b381; round 2 clean)
- check: `harness/evidence/T-397/round-1-review.md`, `round-2-review.md`

### T-398 Stream B report and PR (WP-B8)
- status: doing
- depends: T-397
- check: `npm test` (1840 pass), `npm run build` (passes); PR into `main_2` only on the owner's yes
- handoffs for T-399 (stream B): (1) `src/config/powers.js` `kitOf`, `gainText`, `gainSays` fall back to `championPower(id)`; (2) `src/scenes/TowerScene.js:282` `POWERS[data.hero].name` falls back to `championPower(data.hero)?.name`; (3) TowerScene: a champion level's robots are `championsOf(level.champion.island, level.champion.count).map((c) => getHeroDef(c.look))`; after `world.resetRound(round)` call `bot.view.entrance()` for each, and hold the intro while `world.bots.some((b) => b.view.entering)`; (4) `src/config/progress.js:234` `normalizeProgress` keeps a worn champion, `:262` keeps champion upgrades, `:350` `isUnlocked("hero", id)` true for `ownsChampion(state, id)`; (5) `WorkshopScene.js` uses `championPower(id)` and `podColor(id)`; (6) `itemNames.js:10` champion names ("AS SIR CRATER"); (7) optional champion sounds in `synthAudio.js`. Details: `harness/evidence/T-396/handoff.md`.

## T-399 WP-INT: join the three streams
- status: done (by thread "Build coins, upgrades and awards" before any merge, on `claude/project-thread-pmmmkd`; A-372 pass; review round 3 clean: `harness/evidence/T-399/round-3-review.md`; a person playing a whole island still open, A-399)
- depends: T-370, T-380, T-390 (wires their outputs: champion of a level, champion powers into the match, upgrades of champions)
- owns: the hot spots in the PRD contract, the handoffs of the three streams, `docs/ARCHITECTURE.md`, `docs/GAME_DESIGN.md`, `harness/evidence/T-399/`
- risk: high
- proves: A-399
- check: `npm test`, `npm run build`; re-run A-372 with the real upgrades and champions; films of a new player and a level-50 save
- done by the thread whose PR merges last, on top of the other two

## Audit follow-ups (2026-12-26, normal mode): T-400..T-419
Section owner: thread "Audit gaps versus successful games". The balance thread owns `src/config/levels.js`,
`src/tower/botRanks.js`, `src/config/powers.js`, `src/config/championGate.js`, `src/tower/towerWorld.js`; no task here touches them.

### T-400 Play counts on the phone
- status: done (2026-12-26, try 1 pass, wide review no blocker; its minors 1 to 3 fixed after it, 1899 tests and build pass: `harness/evidence/T-400/`)
- handoff to T-401: a batch is a JSON list of counts, at most 200, POST; when an answer is lost the batch comes again, so the server may hold a few counts twice; `tests/playCounts.test.js` "has no server yet" changes with the address
- known: leaving during the very last replay counts as a quit; a browser without Web Locks still counts a match twice when a second tab opens during it (review of PR 21, fixed for all others)
- depends: none
- owns: `src/config/playCounts.js` (new), `tests/playCounts.test.js` (new), the start and end calls in `src/scenes/TowerScene.js`, the switch in `src/scenes/SettingsScene.js` (PRIVACY dialog), the `playCounts` key in `src/config/settings.js` and `tests/settings.test.js`
- risk: wide (TowerScene is a hot spot; sends data outside once a server is set)
- proves: A-400
- check: `npx vitest run tests/playCounts.test.js`; `npm test`; `npm run build`. With no server set nothing is sent
### T-401 Count server
- status: done (2026-12-26: `harness/evidence/T-401/report.md`. A-401 passed in all 3 tries. What failed was the off switch in corners: two open tabs (fixed, try 3 pass) and a phone that refuses to save (fixed after try 3, unit tests only; the T-406 check runs those two scripts again))
- live: `https://play-counts.blind-duel.workers.dev/add`, the owner's free Cloudflare account; `server/play-counts/README.md`
- note: the published game sends only after the merge into `main_2`, which needs the owner's yes
- depends: T-400 (the batch shape in playCounts.js)
- owns: `server/play-counts/` (new), `scripts/play-counts-check.mjs` (new), `src/config/playCounts.js`, `savedSetting` and `saveSettings` in `src/config/settings.js`, `docs/PRIVACY.md`, `docs/STORE.md`, `tests/countServer.test.js` (new)
- risk: wide (outside service, public write)
- proves: A-401
- check: `node scripts/play-counts-check.mjs`
### T-402 Privacy and store text
- status: done (2026-12-26, try 1 pass: `harness/evidence/T-402/report.md`)
- handoff to T-401: `docs/STORE.md` holds the texts and Data safety answers for the day the server goes on
- depends: T-400 (the field list)
- owns: `docs/PRIVACY.md`, the privacy page of the site, `docs/STORE.md`, `tests/privacyText.test.js` (new)
- risk: normal (public once merged)
- proves: A-402
- check: `npx vitest run tests/privacyText.test.js`
### T-403 Level report
- status: done (2026-12-26, try 1 pass: `harness/evidence/T-403/report.md`)
- depends: T-400 (the count fields)
- owns: `scripts/play-report.mjs` (new), `harness/evidence/T-403/`
- risk: normal
- proves: A-403
- check: `node scripts/play-report.mjs --file harness/evidence/T-403/sample.json`
### T-404 First minutes: shoot to see
- status: done (2026-12-26, try 3 pass: `harness/evidence/T-404/report.md`; not on a real phone yet)
- note: narrowed 2026-12-26: the first win already gives a medal, coins, stars and shows the next toy (`harness/evidence/T-384/result-first-win-medal.png`), so no new reward screen. What is missing: the tutorial is three lines of small text, then a nearly black screen (`harness/evidence/T-405/tutorial-after-2s.png`)
- depends: T-400 (TowerScene edits go one after the other)
- owns: `src/tower/firstMinutes.js` (new), tutorial hints in `src/scenes/TowerScene.js`, `resetRound` in `src/tower/towerWorld.js` (a round without pickups), `tests/firstMinutes.test.js` (new)
- risk: wide (TowerScene)
- proves: A-404
- check: `npx vitest run tests/firstMinutes.test.js`; screenshots at 844x390
### T-405 Second hero on level 3
- status: done (2026-12-26, nothing to build: Zip has opened on level 3 since the hero hall; the audit had missed it)
- evidence: `harness/evidence/T-405/ticket-level-3-gives-zip.png`, `home-after-level-3-new-hero.png`; `src/hero/dots/family/zip.js` `earn`
- depends: none
- owns: the `earn` values in `src/hero/roster.js`, `src/config/gifts.js`, cases in `tests/firstMinutes.test.js`
- risk: normal (tell the balance thread: new heroes' starting strength is theirs)
- proves: A-405
- check: `npx vitest run tests/firstMinutes.test.js`
### T-406 Menu words for 8 to 12
- status: done (2026-12-26, try 2 pass: `harness/evidence/T-406/report.md`; try 1 failed on one long key and on phrases still in config/; one wide review)
- depends: none
- owns: `src/ui/words.js` (new), the words of `MenuScene.js`, `LevelsScene.js`, `HallScene.js`, `WorkshopScene.js`, `GameOverScene.js` (text only); by the review also the same words in `RoadScene.js`, `DuelScene.js`, the Book, `src/config/{nextThing,challenge,levels}.js`, `tests/words.test.js` (new)
- risk: wide (MenuScene hot spot, many screens)
- proves: A-406
- check: `npx vitest run tests/words.test.js`; screenshots at 844x390 of the five screens
### T-407 Daily gift
- status: done (2026-12-26, try 2 pass: `harness/evidence/T-407/report.md`; try 1 failed on a phone that refuses to save; one wide review found a double tap and a win pose that stayed, both fixed)
- depends: none
- owns: `src/config/dailyGift.js` (new), its save field in `src/config/progress.js`, its line in the bubble of Home (`src/scenes/MenuScene.js`, `src/ui/lobbyParts.js`), `tests/dailyGift.test.js` (new)
- risk: wide (save format)
- proves: A-407
- check: `npx vitest run tests/dailyGift.test.js`
### T-408 Weekly event island
- status: done (2026-12-26, try 2 pass: `harness/evidence/T-408/report.md`; try 1 failed on a save whose event lies ahead because the clock was set forward once; one wide review found the same and two small ones, all fixed)
- depends: T-407 (the save field pattern in progress.js), T-406 (the words module)
- owns: `src/config/weeklyEvent.js`, `src/config/eventDuel.js`, `src/scenes/EventScene.js` (new), its door on Home in `src/scenes/MenuScene.js` and `src/ui/lobbyParts.js`, its save field in `src/config/progress.js`, its tab in `src/core/nav.js`, its match and Result in `src/scenes/TowerScene.js` and `src/scenes/GameOverScene.js`, its island in `src/ui/islandWorld.js`, its colours in `src/hero/dots/world.js` and `src/scenes/WorkshopScene.js`, its words, `tests/weeklyEvent.test.js` (new)
- risk: wide (MenuScene)
- proves: A-408
- check: `npx vitest run tests/weeklyEvent.test.js`; screenshot of Home at 844x390
### T-409 Kids test guide
- status: done (2026-12-26, the guide; try 1 failed on the private tab, fixed as the verifier said: close all private tabs before each child). A-409 stays open for the owner's notes
- depends: none
- owns: `docs/playtest/kids-test.md` (new), `harness/evidence/T-409/`
- risk: normal
- proves: A-409 (the guide; the notes come from the owner)
- check: `wc -l docs/playtest/kids-test.md` under 60
### T-410 Phone run of the current build
- status: todo
- note: the owner runs it on the PC
- depends: none
- owns: `harness/evidence/T-410/phone-run.md` (new)
- risk: normal
- proves: A-410
- check: the owner's run log in `harness/evidence/T-410/`

## Difficulty climb and hero strength (T-420..T-449; the audit thread has T-400..T-419)

### T-420 Gentle start, island climb, hero strength
- status: done (PR into `main_2` waits for the owner's yes; A-423 open)
- owns: `src/config/levels.js`, `src/tower/botRanks.js`, `src/config/powers.js`, `src/config/heroStrength.js`, `src/tower/towerWorld.js` (round start weapon), `src/scenes/TowerScene.js` (match steps), `src/scenes/WorkshopScene.js` (hearts number), `src/config/progress.js` (saved steps), their tests, `harness/evidence/T-420/`
- proves: A-420, A-421, A-422
- check: `npm test`, `npm run build`, `harness/evidence/T-420/report.md`

### T-421 Shot damage and kept weapons
- status: done
- depends: T-420
- owns: `src/config/armPower.js`, `src/config/armoury.js`, `src/config/challenge.js`, the files of T-420, `src/scenes/versus/versusHeroLayer.js` (weapon stills), `src/ui/itemPicture.js`, their tests, `harness/evidence/T-421/`
- proves: A-424, A-425, A-426
- check: `npm test`, `npm run build`, `harness/evidence/T-421/report.md`

## Worlds and match feel (T-450..T-459)

### T-450 Worlds: look x shape x rule, ten maps
- status: done (PR 22, merged into `main_2` with the owner's yes, 2026-12-26)
- owns: `src/worlds/`, `src/tower/towerMaps.js` (w-maps, painted TOWER), `src/tower/movement.js` (gravity, ice, belts, bounce), `src/ui/islandWorld.js` (islands of the worlds)
- proves: A-450
- check: `npx vitest run tests/worlds.test.js tests/towerMaps.test.js`
### T-451 Match feel
- status: done
- owns: `src/tower/matchFx.js`, `src/scenes/versus/matchHud.js`, `src/scenes/TowerScene.js`, `src/tower/towerWorld.js` (light, robots' feet, eyes in the dark), `src/tower/firstMinutes.js`
- proves: A-453
- check: films, two fresh critics, `harness/evidence/T-451/report.md`
### T-452 Same difficulty
- status: done
- depends: T-450, T-451
- owns: `MAP_HEARTS`, `WORLDS_IN_LADDER`, LEVEL_RULES in `src/config/levels.js`
- proves: A-452
- check: `harness/evidence/T-452/fair.md`
### T-453 Plan and check for a thousand maps
- status: done
- depends: T-450
- owns: `src/worlds/plan.js`, `src/worlds/check.js`, `scripts/check-worlds.mjs`, `tests/worlds.test.js`
- proves: A-451
- check: `node scripts/check-worlds.mjs`
### T-454 Private test page with clips
- status: done (the owner has not played it yet)
- depends: T-450, T-451
- owns: `harness/evidence/T-454/`
- proves: A-455 (with the owner)
- check: the page opens at 844x390, every map starts, nothing is sent to the count server
### T-455 Open the thousand
- status: blocked (needs the owner's yes after T-454)
- depends: T-454
- owns: `WORLDS_IN_LADDER`, tips and names of mixed maps, films of a sample
- proves: A-455
- check: `node scripts/check-worlds.mjs`, `harness/evidence/T-452/fair.md` for a sample of the new islands

## T-460: rebuild the first ten levels after the owner verdict (2026-12-26)
- status: done (checks passed; owner play and a fresh owner verdict pending)
- owns: src/tower/towerWorld.js (bot), src/config/levels.js (island 1), src/worlds/stage.js (night), src/scenes/TowerScene.js (tips, hidden pickups, Daily power), tests that pinned the old numbers
- check: `npm test`, `npm run build`, `npx vite-node harness/evidence/T-460/sim/scan.mjs -- '{"seeds":40}'` (still player wins ≤ 3 of 40 on every level, mover ≥ 70% on levels 1-9), stills in landscape
- evidence: harness/evidence/T-460/report.md

## T-461: make the duel need skill after the second owner verdict (2026-12-26)
- status: done (verdict of a third fresh owner pending)
- owns: src/tower/towerWorld.js, src/tower/levelArms.js, src/config/levels.js, src/config/championGate.js, src/scenes/TowerScene.js (glow ring, tip), src/config/weeklyEvent.js (TWIN line), tests/robotGlow.test.js
- check: `npm test`, `npm run build`, `npx vite-node harness/evidence/T-460/sim/scan.mjs -- '{"seeds":20}'` (still ≤ 25%, mover ≥ 85% on levels 1-9), `sim/stall.mjs` (every hiding hero found)
- evidence: harness/evidence/T-460/report.md "Try 2"

## T-462/T-463: third and fourth owner verdicts (6, 6.5): clock kit, styles, firmer bodies (2026-12-27)
- status: done
- evidence: harness/evidence/T-460/report.md "Try 3", "Try 4"

## T-464: fifth owner verdict (6/10): aim help, DODGED word, shorter waits (2026-12-27)
- status: done (sixth owner: 6/10)
- owns: src/tower/towerWorld.js, src/scenes/TowerScene.js, tests/robotGlow.test.js
- check: `npm test`, `npm run build`, `sim/scan.mjs -- '{"seeds":12}'` (no worse than round 4), a fresh owner verdict ≥ 8
- evidence: harness/evidence/T-460/report.md "Try 5"

## T-465: sixth owner verdict (6/10): camera room, crate hop, RELOAD on the button (2026-12-27)
- status: done (seventh owner: 6/10)
- owns: src/tower/towerWorld.js, src/scenes/TowerScene.js
- check: `npm test`, `npm run build`, `sim/scan.mjs -- '{"seeds":12}'`, a fresh owner verdict ≥ 8
- evidence: harness/evidence/T-460/report.md "Try 6"

## T-466: seventh owner verdict (6/10) and Razvan's darker rooms (2026-12-27)
- status: done (eighth owner: 6.5/10)
- owns: src/tower/towerWorld.js, src/scenes/TowerScene.js, src/worlds/stage.js, src/worlds/toys.js, src/config/levels.js
- check: `npm test`, `npm run build`, `sim/scan.mjs -- '{"seeds":12}'` also with ease 1, a fresh owner verdict >= 8
- evidence: harness/evidence/T-460/report.md "Try 7"

## T-467: eighth owner verdict (6.5/10): the on-the-spot trick, the stuck forest robot (2026-12-27)
- status: done (ninth owner: 7/10, approve with conditions)
- owns: src/tower/towerWorld.js, src/worlds/nav.js, tests/robotGlow.test.js
- check: `npm test`, `npm run build`, `sim/scan.mjs` with styles still, bouncer, mover, a fresh owner verdict >= 8
- evidence: harness/evidence/T-460/report.md "Try 8"

## T-468: ninth owner verdict (7/10, approve with conditions), any level for the owner (2026-12-27)
- status: done (tenth owner: 7/10, approve with conditions)
- owns: src/worlds/stage.js, src/tower/towerWorld.js, src/config/levels.js, harness/evidence/T-460/ownerkit
- check: `npm test`, `npm run build`, `sim/scan.mjs`, `sim/later.mjs` (no level at 0), a fresh owner verdict >= 8
- evidence: harness/evidence/T-460/report.md "Try 9"

## T-469: the lessons of ten owners on every level and map (Razvan, 2026-12-27)
- status: done (eleventh owner: 6.5/10, approve with conditions)
- owns: harness/design/map-rules.md, scripts/check-lessons.mjs, tests/lessons.test.js, src/tower/towerWorld.js, src/tower/levelArms.js, src/worlds/nav.js, src/config/levels.js
- check: `npm test`, `npm run build`, `scripts/check-worlds.mjs`, `scripts/check-lessons.mjs` on levels 1 to 110, a fresh owner verdict >= 8
- evidence: harness/evidence/T-460/report.md "Try 10"

## T-470: not every level is the same duel (eleventh owner; Razvan's pick on the card, 2026-12-27)
- status: done (merged on Razvan's word, 2026-12-27 15:49 local, with no further owner review; the twelfth owner was stopped before a verdict)
- owns: src/tower/matchGoals.js, src/scenes/versus/goalHud.js, src/tower/towerWorld.js, src/scenes/TowerScene.js, src/config/levels.js, tests/matchGoals.test.js
- check: `npm test`, `npm run build`, `scripts/check-worlds.mjs`, `scripts/check-lessons.mjs` on levels 1 to 110, a fresh owner verdict >= 8
- evidence: harness/evidence/T-460/report.md "Try 11", harness/evidence/T-470/stills

## T-480: LIGHTS OUT step 0: base branch, contract, check of levels 1-20
- status: done
- depends: —
- owns: harness/PRD.md, harness/TASKS.md, harness/design/story-contract.md, harness/evidence/T-480
- proves: A-480
- check: `npx vitest run tests/storyLogic.test.js` (table test); `levels-1-20.tsv`
- evidence: harness/evidence/T-480/build-notes.md

## T-481: Story levels and the story save
- status: done
- depends: T-480
- owns: src/story/foes.js, src/story/index.js, tests/storyLogic.test.js (since T-489 round 2 on the one ladder and save)
- proves: A-481
- check: `npx vitest run tests/storyLogic.test.js`, `npm test`, `npm run build`

## T-482: Gulp and Nap join, the form 4 rule
- status: done
- depends: T-481
- owns: src/story/storyRules.js, tests/storyLogic.test.js
- proves: A-481, A-482
- check: `npx vitest run tests/storyLogic.test.js`

## T-483: Forms 1 and 4 ready to play (thread B)
- status: done
- owns: src/hero/dots/lightsout/, tests/lightsOutHeroes.test.js
- proves: A-483
- evidence: harness/evidence/T-485/report.md

## T-484: Eyes and grin in the dark (thread B)
- status: done
- owns: src/hero/haunt.js, src/hero/dots/buildDot.js, src/hero/dots/paint.js
- proves: A-484
- evidence: harness/evidence/T-485/report.md

## T-485: A sign per hero in the dark (thread B)
- status: done
- owns: src/hero/dots/lightsout/
- proves: A-484
- evidence: harness/evidence/T-485/report.md

## T-486: Story intro (thread C; Razvan asked for a longer one, about 30 s, 2026-12-27)
- status: done (a film of 47 s in the game, 17cd4e8; nobody has listened to its sound yet)
- owns: src/scenes/StoryIntroScene.js, src/ui/storyParts.js, src/ui/storyWords.js, src/theme/storyTokens.js
- proves: A-486
- evidence: harness/evidence/T-486/report.md

## T-487: Memory cards and the line after a win (thread C)
- status: done
- owns: src/scenes/StoryCardScene.js, src/ui/storyFlow.js
- proves: A-486
- evidence: harness/evidence/T-488/report.md

## T-488: Form screen (thread C)
- status: done
- owns: src/scenes/FormScene.js, tests/storyScreens.test.js, story-lab.html, src/storyLab.js
- proves: A-486
- evidence: harness/evidence/T-488/report.md

## T-489: Joining: one game, the story on levels 1-20, everything of before visible and tied to the three heroes (thread A)
- status: done (merged into main_2 as PR 35, 4a798d1, 2026-12-27, with Razvan's yes; the new intro film followed as PR 36, 9bff732; notes harness/evidence/T-489/build-notes.md)
- depends: T-481, T-482, T-483, T-484, T-485, T-487, T-488
- owns: src/main.js, src/core/nav.js, src/scenes/MenuScene.js and the menu pages, src/scenes/GameOverScene.js, src/scenes/TowerScene.js, src/tower/towerWorld.js, src/config/ (edition, progress, levels and what reads them), scripts/design-lint.mjs, tests/storyEdition.test.js
- proves: A-489
- check: `npm test`, `npm run build`, design lint, 844x390 run Home -> intro -> level 1 -> win -> clue; level 10 win -> card; every rail and tab; an old save; an old link

## T-490: Align the game to the ten-chapter story, chapters 1 and 2 and the ladder (thread "Align the game to the new story")
- status: done (merged into main_2 as PR 37, 1f1f195, on Razvan's "pls do merge full"; report harness/evidence/T-490/build-notes.md)
- depends: T-489; the story plan (Claude Doc https://claude.ai/artifact/PaTjVK5nAwyyBzDicAguwH, "Aligning the game", Now: steps 1-12)
- owns: src/config/levels.js, src/config/challenge.js, src/story/, src/ui/glim*.js, src/ui/storyWords.js, src/hero/dots/lightsout/ (gulpdark, boo), src/scenes/ (Hall, Story, Form, Levels, Menu, GameOver, Tower, StoryEndFilm), src/tower/towerWorld.js (boss tricks), scripts/film/blender/endings.py, scripts/film/endings-sound.py, public/film/chapter-*.mp4
- proves: A-490
- check: `npm test`, `npm run build`, `GAME=lights-out npx vite-node scripts/check-lessons.mjs -- levels 1 100 3` (lazy play loses, a moving child wins), an old level 20 and 25 link opens the old level, 844x390 run of levels 10 and 20 with their films and cards

## T-491: Chapters 3 and 4 of the story (thread "Align the game to the new story")
- status: done (merged into main_2 as PR 40, 0b82626, on Razvan's yes; report harness/evidence/T-491/build-notes.md)
- depends: T-490; the story plan, chapters 3 (Bottomless Kitchen) and 4 (Mount Meltdown); Razvan 2026-12-28 12:10: "chapter 3 and 4 now"
- owns: src/story/foes.js, src/hero/dots/lightsout/ (bite1, mawking, clunk1, clunk4, ruby, embers.js), src/hero/roster.js (Clunk joins at 40), src/tower/towerWorld.js and lamps.js (Maw's and Ruby's tricks), src/ui/storyWords.js, src/ui/glimWords.js, src/ui/storyParts.js (latch, heart), src/scenes/StoryScene.js (two chapters a page), scripts/film/blender/endings.py, scripts/film/endings-sound.py, public/film/chapter-3.mp4, chapter-4.mp4
- check: `npm test`, `npm run build`, `GAME=lights-out npx vite-node scripts/check-lessons.mjs -- levels 21 40 3` (lazy play loses, a moving child wins), 844x390 run of levels 25, 30, 40, cards 30 and 40, the story page
- not in it: Bite as a playable hero (rival only), world looks after a boss, the Voids' and Embers' secrets

## T-492: The owner's version (chapters 1-4 always open) and the film at every start (thread "Unlock all levels for me")
- status: doing (built and checked on branch claude/project-thread-4x6kgp; waits for the merge and the phone)
- owns: src/config/owner.js, src/config/introGate.js, src/platform/back.js, vite.config.js, tests/ownerBuild.test.js, tests/openAgain.test.js
- check: `npm test`; `npm run build` holds no "progress_owner"; `npm run build:owner` at 844x390: film, SKIP, book, level 35, Settings ABOUT switch gives the real save back

## T-493: Steps 1-3 of the story spine: chapters 1-4 make sense, Light and Glim's Workshop, relics, Cosmic (thread "Build your team, Light and relics")
- status: doing (built and checked on branch claude/project-thread-ffqd22; the merge waits for Razvan's own yes; notes harness/evidence/T-493/build-notes.md)
- depends: T-491, T-492; the plan https://claude.ai/artifact/3Kii6pf28v1qE36RSPmSEa, build order 1-3; Razvan 2026-12-28 20:01: "Build the whole plan"
- owns: src/story/ (team, relics, glim, storyRules), src/tower/relicPowers.js, src/config/moneyWord.js, formSource.js, challenge.js, src/scenes/ (Form, Workshop), src/hero/roster.js (Bite joins at 30)
- check: `npm test`, `npm run build`, design lint, `RELICS=latch,heart GAME=lights-out npx vite-node scripts/check-lessons.mjs -- levels 41 50 5` against `RELICS=none`, 844x390 run of levels 11, 13, 21, 31, 41, the Workshop, the relics, the form screen, the result of 20 and 40

## T-494: Chapters 5 and 6 of the story (thread "Align the game to the new story")
- status: doing (branch claude/project-thread-h2zcdh, not merged; report harness/evidence/T-494/build-notes.md)
- depends: T-491; the whole-game story plan (https://claude.ai/artifact/3Kii6pf28v1qE36RSPmSEa), step 4; Razvan 2026-12-28 20:01: "Build the whole plan"
- owns: src/story/foes.js, src/tower/bossTricks.js, src/hero/dots/lightsout/ (zip1, zip4, crash, mochi1, mochi4, thorn), src/scenes/StoryTalkScene.js, src/ui/storyWords.js, src/ui/glimWords.js, src/ui/storyParts.js (screen, roots), scripts/film/ (films 5, 6), public/film/chapter-5.mp4, chapter-6.mp4
- check: `npm test`, `npm run build`, `GAME=lights-out npx vite-node scripts/check-lessons.mjs -- levels 41 60 3` (lazy play loses, a moving child wins), 844x390 run of levels 41, 50, 51, 60, the talk after 59, cards 50 and 60, the story page
- not in it: Light, the Workshop, the first three relics and the new Cosmic rule (T-493, thread "Build your team, Light and relics")

## T-495: Chapters 7 and 8 of the story (thread "Align the game to the new story")
- status: doing (built on top of T-494, not merged; notes harness/evidence/T-495/build-notes.md)
- depends: T-494; the whole-game story plan, step 5; Razvan 2026-12-28 20:01: "Build the whole plan"
- owns: src/story/foes.js, src/tower/bossTricks.js, src/hero/dots/lightsout/ (ray1, ray4, nova1, nova4, eclking, hollow, guardians), src/ui/storyWords.js, src/ui/glimWords.js, src/ui/storyParts.js (painting, key), the Crown Lens in src/tower/relicPowers.js, scripts/film/ (films 7, 8), public/film/chapter-7.mp4, chapter-8.mp4
- check: `npm test`, `npm run build`, design lint, `GAME=lights-out npx vite-node scripts/check-lessons.mjs -- levels 61 80 3` (lazy play loses, a moving child wins), 844x390 run of levels 61, 70, 71, 73, 80, cards 70 and 80, the hall, the Workshop, the story page

## T-496: Chapters 9 and 10 of the story (thread "Align the game to the new story")
- status: doing (built on top of T-495, not merged; notes harness/evidence/T-496/build-notes.md)
- depends: T-495; the whole-game story plan, step 6; Razvan 2026-12-28 20:01: "Build the whole plan"
- owns: src/story/foes.js, src/tower/bossTricks.js, src/worlds/look/lighthouse.js, src/hero/dots/lightsout/ (keeper, hush, hoop1, hoop4), src/scenes/StoryTalkScene.js, src/scenes/StoryFinaleScene.js, src/ui/storyWords.js, src/ui/glimWords.js, src/ui/storyParts.js (names, lamp), scripts/film/ (films 9, 10), public/film/chapter-9.mp4, chapter-10.mp4
- check: `npm test`, `npm run build`, design lint, `GAME=lights-out npx vite-node scripts/check-lessons.mjs -- levels 81 100 3` (lazy play loses, a moving child wins), 844x390 run of levels 81, 90, 91, 100 (all three parts), the talk before 100, cards 90 and 100, the 90.9% screen

## T-497: Levels 101 to 110, the true ending, Hush as a hero, Glim's return (thread "Align the game to the new story")
- status: doing (built on top of T-496, not merged; notes harness/evidence/T-497/build-notes.md)
- depends: T-496; the whole-game story plan, step 7; Razvan 2026-12-28 20:01: "Build the whole plan"
- owns: src/story/memories.js, src/tower/memoryGoals.js, src/scenes/StorySmileScene.js, src/scenes/StoryKeyScene.js, src/hero/dots/lightsout/ (hush1, hush4, hushdark), src/story/glim.js, src/ui/storyWords.js, scripts/film/ (film 11), public/film/chapter-11.mp4, tests/memories.test.js
- check: `npm test`, `npm run build`, design lint, `GAME=lights-out npx vite-node scripts/check-lessons.mjs -- levels 101 110 4` (lazy play loses, a moving child wins), 844x390 run of levels 101-110, the smile, the key, card 110, Home after 110, a match as Hush

## T-498: The owner's phone updates itself after each merge (thread "Update the phone app automatically")
- status: doing (built on branch claude/project-thread-jygqdo; waits for the merge and one install by USB)
- owns: scripts/pack-owner.mjs, src/platform/updates.js, android/app/src/main/java/com/andr/gme/, .github/workflows/pages.yml, docs/PHONE_UPDATES.md, tests/phoneUpdates.test.js
- check: `npm test`; `cd android && ./gradlew :app:testDebugUnitTest`; `npm run build` holds no "progress_owner"; on Android: an update, a broken update, no internet (harness/evidence/T-498/report.md)

## T-499: A map of its own for every level of the story (thread "Align the game to the new story")
- status: doing (built and checked, not merged; notes harness/evidence/T-499/build-notes.md)
- depends: T-497; Razvan 2026-12-29 17:51Z on a card: "A new map on every level"
- check: no map twice in a chapter; ten shapes, no trick twice in a row; every map without a fault (tests/storyMaps.test.js); check-lessons passes on 1-110; links of rules 8-13 open the same level as before

## T-500: So Close, faster retry, heartbeat near the end (thread "Check game against 20 fun ideas")
- status: doing (built and checked on branch claude/project-thread-f7iprb, not merged; report harness/evidence/T-500/report.md)
- depends: T-499; Razvan 2026-12-31 on a card: "Build the three small ones"
- owns: src/config/closeMatch.js, tests/closeMatch.test.js; small changes in TowerScene.js, GameOverScene.js, MusicManager.js, synthAudio.js, glim.js, glimWords.js, words.js
- check: `npm test`, `npm run build`, design lint; a lost match of levels 3, 10, 11, 15 at 844x390
