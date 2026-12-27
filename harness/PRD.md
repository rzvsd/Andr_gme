# PRD — Bullet Dodge Arena

Design detail lives in `docs/GAME_DESIGN.md` (rewritten in T-10 to match this PRD).
This file is the source of truth for scope and for what "done" means.

## Goal
Bring Bullet Dodge Arena to end-user playable status on Android: a versus-only duel game
(local PVP and Human vs Bot) in a dark arena, shipped as a release APK the owner signs and
plays for 10 minutes on a real phone without a crash.

## Users
- One or two people on one Android phone, landscape, touch only.
- Human vs Bot for solo play; local PVP shares the screen.
- Proof runs on the `GafferApi36` emulator (agents) and the owner's phone (owner).

## Out of scope
- Single-player wave mode. Its code was removed on 2026-11-03 (T-28); it is still in git history on `main`.
- Release signing by agents, monetization. (Online play and the Google Play release came into scope on 2026-11-02: Phase 4.)
- Hero-lab sandbox pages (`hero-lab.html`, `hero-gallery.html`) stay dev-only; they are not part of the Android app.
- Lit (classic) arena mode. Dark arena is the only mode.

## Acceptance checks
Each check must be provable. "How to prove" names a command, a screenshot, or a log.

| ID | Check | How to prove | Status |
|---|---|---|---|
| A-01 | Menu offers versus only (PVP, Bot duel); Play starts the selected mode | emulator screenshot of menu + console log of scene switch | pass (harness/evidence/T-04/verify-menu.png, emu-menu2.png) |
| A-02 | Dark arena: fighters hidden; revealed 0.3 s after firing and 0.5 s after being hit; platforms faint outlines; bullets and HUD always visible | unit test on reveal timers + three emulator screenshots (idle, firing, hit) | pass (browser: T-02, T-12; emulator: harness/evidence/T-12/emu-*.png) |
| A-03 | No fall deaths: a player walking to a bridge end stops there; no death line | unit test on edge clamp + 2-minute emulator log with zero fall events | pass in browser (harness/evidence/T-03/); emulator confirm in T-04 |
| A-04 | Fighters render as hero-lab characters (Pudd, Chonk, Ninja, Vector) within 2 s of match start, never placeholder boxes; no centre divider line | emulator screenshot compared with `project overview/game pictures/expectation.png` | pass (hero-lab rigs render in browser and on emulator: harness/evidence/T-12/, emu-firing2.png) |
| A-05 | After a match with hits, HUD values and Game Over stats are non-zero; Retry and Menu buttons work | emulator screenshots of HUD and Game Over + tap log | pass (harness/evidence/T-04/: verify-hud.png, emu2-gameover.png, retry-restarts-match.jpg, menu-button-returns.jpg) |
| A-06 | Immersive fullscreen (no status or nav bar), custom launcher icon and splash, hardware back = pause / exit confirm | emulator screenshots (launcher, splash, in-game) + `adb shell input keyevent 4` log | pass (harness/evidence/T-05/) |
| A-07 | SFX play after first touch; a music loop plays in menu and battle; mute silences both; owner picked the samples | WebView console log lines from audio managers + decision row below | pass (browser: harness/evidence/T-07/; emulator logcat: harness/evidence/T-08/logcat-soak.log) |
| A-08 | 10-minute bot duel on emulator: no crash or ANR, FPS overlay average 55+, first frame under 2 s after splash | `adb logcat` excerpt + overlay screenshot + timestamps | partial: emulator crash-free 10 min pass (harness/evidence/T-08/). Phone (S24 Ultra, 2026-11-02): first frame 1.43 s after launch, pass (harness/evidence/T-11/cold-start-run2.log, cold-run2/); fps avg 119.7, min window 105 in play, no crash or ANR over 6 min of bot matches (harness/evidence/T-11/soak-run2/); run stopped at the owner's request before 10 min |
| A-09 | `assembleRelease` yields an unsigned APK under 15 MB; `docs/RELEASE.md` explains signing; owner signed, installed, played 10 min on phone | build log + file size + owner's pass report recorded below | partial (unsigned APK 3.7 MB built, recipe written: harness/evidence/T-09/; owner phone test pending T-11) |
| A-10 | Docs match the product; new bugs logged in BUGS.md; `npm test` runs each test file once | doc diff + `npm test` summary (16 files, not 32) | pass (tests once: T-01; docs: T-10; BUG-032..036 logged: T-04) |
| A-11 | `npm test`, `npm run build` and CI pass | command output | pass (harness/evidence/T-01/) |

## Decisions
| Date | Decision | Why |
|---|---|---|
| 2026-10-30 | Harness set up; `docs/GAME_DESIGN.md` stays the design doc | Avoid two copies of the design |
| 2026-10-30 | Versus only; single-player wave mode cut | No menu entry, no recent work, keeps goal provable |
| 2026-10-30 | Dark arena is the only mode; reveal 0.3 s on fire, 0.5 s on hit; own fighter hidden too | Shared screen: hiding both is what makes "they don't see each other" true |
| 2026-10-30 | No falling: invisible walls at bridge ends, death line removed | Owner rule |
| 2026-10-30 | Divider line removed | expectation.png has none; bug4.png circles it |
| 2026-10-30 | Artifact = unsigned release APK + signing recipe; owner signs | Secrets stay with the owner |
| 2026-10-30 | Agents prove on emulator; owner does final 10-min phone test | Only the owner has the phone |
| 2026-10-30 | Quality bar: no crash in 10 min, 55+ fps avg on emulator, first frame < 2 s | Owner accepted suggestion |
| 2026-10-30 | Audio: research task, 2–3 samples, owner picks, then implement; WebAudio-generated first, CC0 files as fallback | No licence risk, no APK growth |
| 2026-10-30 | Old bug screenshots (bug1–3) belong to the cut scene; versus bugs get new BUG ids after emulator repro | Owner: "reproduce and log new bugs" |
| 2026-10-30 | Tasks may add unit test files under `tests/` for new mechanics | Owner approved |
| 2026-10-30 | Audio pick: loop C "Heartbeat Stalker" for battle, loop A "Dark Pulse" for menu (pause = A quieter, game over = C pad only), shared WebAudio SFX set from `dev/audio-lab.html` | Owner picked from the T-06 samples |
| 2026-10-30 | Fighters are the hero-lab roster (Pudd, Chonk, Ninja, Vector) rendered as a Three.js WebGL layer over the 2D duel canvas; the six fruit ninjas are retired. Branch `worktree-design-hero-character` is brought into the work branch. | Owner: "use the characters you built and showed earlier like Chonk, not the fruit ones"; WebGL layer keeps the approved look |

| 2026-10-30 | Phase 2 opened: the owner judged the build not user-ready visually (overlapping text, flat boxes, no hierarchy). Research top-rated games, redesign the menu first, then match HUD/arena and result, target a 5-star look. Three directions mocked up in `harness/evidence/T-13/mockups/`; owner picks one before any screen is rebuilt. | Owner message 2026-10-30 23:05 |
| 2026-10-30 | Phase 2 direction: A (Blackout Arena) for menu and match, C-style split halves for the result screen. Owner approves every screen from mockups before it is built. Defaults to confirm on the mockups: mint accent, red/blue teams kept, Chakra Petch + Inter. | Owner: "mergi spre propunerea ta A si C, arata-mi inainte designul" |
| 2026-11-02 | Shooting: every fighter (players and bot) has 3 shots; the shots refill 3 s after its last shot; 3 hits win a kill; shots stay straight, so a fighter on another level is safe | Owner phone test: "no character should be able to continuously shoot, 3 shots then 3 sec pause"; owner accepted the refill, 3-hit and straight-shot recommendations |
| 2026-11-02 | Arena v2: zoom out (fighters about 56 of 411 px, hit area = drawn body) and ledges above each bridge, layout A (two levels) or B (three levels); shown as a mockup first, the owner picks before it is built | Owner: "characters and arena are too close", wants smaller platforms above to jump on and back down |
| 2026-11-02 | Arena v3 replaces A/B: fighters about 48 of 411 px (hit area = drawn body), four levels 62 px apart, five jump-through ledges and three solid blocks per side; blocks are half a fighter tall and stop shots (cover; a fighter on a block or in mid-jump shoots over it); jump about 76 px, never into the HUD band; layout C (two forts, each fighter keeps to its side) or D (open course, one floor and a middle bridge, fighters go anywhere). Mockup first, the owner picks C or D. | Owner on the A/B mockup: "the map should be a bit more complex. Think Mario. More platforms to jump on. To hide." |
| 2026-11-02 | Arena v3 layout C (two forts): each fighter keeps to its side; built in T-21 | Owner: "C, two forts" |
| 2026-11-02 | VS FRIEND means each player on their own phone (online or local network), not two players on one phone. How to connect the phones is not decided yet. | Owner: "me my phone - friend his phone. Not both from same phone." |
| 2026-11-02 | The game ships on Google Play and is played online by anyone, anywhere: QUICK MATCH against a random opponent and a friend invite by room code. | Owner: "This will be a Google Market game, so it should be playable online from any part of the world." and "Now let's prepare it for online game for anyone to play from any part of the world." |
| 2026-11-02 | Online server: Cloudflare Workers with Durable Objects (one object per match room, one for the quick-match queue), on the owner's own Cloudflare account. The owner creates the account and logs in; agents write, test and deploy the code. The free plan covers the start (about 100,000 billed requests a day, 20 incoming WebSocket messages per request). | Owner asked the agent to choose ("dai tu"); global edge network, no server machine to run, WebSockets built in. |
| 2026-11-02 | Online netcode: each phone moves its own fighter and sends its state and shots about 20 times a second; the phone that is hit decides the hit; the other fighter is drawn about 100 ms in the past and smoothed. Fighters never touch in layout C, so no shared physics is needed. | Simple, fair to the dodger, works at intercontinental delay. |
| 2026-11-03 | Delete old, unused code and files (T-28): the retired single-player wave mode (12 modules), 2 unused HUD modules, the 3 tests of that code, the unused sprites folder, and the `design-hero-character` worktree (all its work is already in the main folder; its branch stays as a backup). This replaces "code stays" for the wave mode. | Owner: "delete what is old - no longer used, like tests, worktrees, etc" and "i need the space" |
| 2026-12-11 | Mode switch normal to swarm for Phase C (characters). The goal is extended, not replaced. T-22 and T-56 stay with the launch thread; this run does not touch them. | Owner typed `/harness:swarm`; three threads run at the same time, so "extend" is the only reading |
| 2026-12-11 | Phase C integration branch: `claude/project-thread-axop0g`, base commit b1386fd (main_2 plus Phase 7). WP and phase branches stay local and merge with `git merge --no-ff` after a clean review; only the integration branch is pushed. Cutover is a PR into `main_2` and needs the owner's yes. | The session may push only this branch; `main` and `main_2` stay untouched |
| 2026-12-11 | Phase C order in phase D: draft directions, three critics, options page, owner pick, then the final doc | The owner asked for several options to choose from |
| 2026-12-11 | Raw research notes (`harness/research/`) stay out of git; the direction doc is committed | The repo is public; same rule as `reports/` and `research_notes/` |
| 2026-12-26 | Mode switch swarm to normal (the menu swarm is finished and merged); goal extended with "Audit follow-ups". Owner yes to sending anonymous play counts (fields in A-400) to a free server of ours, once the privacy text says so | Owner typed `/harness:harness` for the audit plan and answered "Approve for all" |

## Phase 2 (proposed 2026-10-30): 5-star look
Goal: a player who installs the game rates the menu and the match as polished, not as a prototype.
Direction proposal and research summary: `docs/VISUAL_DIRECTION.md`. Owner picked direction A (menu, match) with C-style split result on 2026-10-31; checks are active.

| ID | Check | Evidence | Status |
|---|---|---|---|
| A-12 | Menu follows the chosen direction: one primary PLAY button (56 to 64 px) that is the brightest element, no overlapping text at 891x411 and 844x390, no help line, hero preview idles with a reveal animation on switch, defaults preselected (one tap to play) | screenshots at both viewports + tap count | pass (menu T-15, result T-17, pause T-18: one primary each, no overlaps at 891x411 and 844x390) |
| A-13 | Every tap target is at least 48 x 48 px with 8 px gaps and sits 16 px inside the safe insets; nothing tappable within 40 px of the left or right edge | DOM/canvas hit-rect dump + screenshot overlay | pass (tests/home.test.js, tests/result.test.js and the other per-screen files (split 2026-12-23, T-360) check 48 px targets, gaps, insets, 40 px edge strips) |
| A-14 | Shared tokens (colours, 4-size type scale, 8 px spacing, motion durations) in one module; no hard-coded colours or font strings left in scenes | grep + unit test on the token module | pass (src/theme/tokens.js, tests/tokens.test.js; grep clean in scenes and ui) |
| A-15 | Match: HUD strip under 8 percent of the height, team-sided; arena has stage light, lit platform edges and vignette; reveal has rim light and floor spill; kill frame and tiered shake | emulator or phone screenshots idle / reveal / kill | pass (harness/evidence/T-16/: idle, reveal, kill frame; headless sim of kills and respawns) |
| A-16 | Result screen: split halves in team colours, winner named in its colour, one primary REMATCH | screenshot | pass (harness/evidence/T-17/result-p2wins-844x390.jpg) |
| A-17 | Menu sounds (tick, confirm, back) and press feedback (scale 0.96, 80 to 100 ms) on every button; fonts bundled offline (woff2) and loaded before first paint | console log + screenshot after cold start without network | partial: fonts bundled and loaded before first paint (T-14), press feedback on every button (T-15..T-17); pass: fonts bundled and loaded before first paint (T-14); press feedback on every button; menu sound family tick / confirm (PLAY, RESUME, REMATCH) / back (QUIT, MENU) in src/audio/synthAudio.js, mapped in AudioManager, tested in tests/audioMusic.test.js |

## Phase 3 (2026-11-02): owner phone-test feedback
Source: owner message after the 2026-11-02 phone run. Mockup: `harness/evidence/T-19/` (artifact https://claude.ai/artifact/BBNPtJDDfXF19Bi3ZLocTu).

| ID | Check | Evidence | Status |
|---|---|---|---|
| A-18 | Each fighter fires at most 3 shots; the shots refill 3 s after its last shot; 3 hits kill; the bot follows the same rule; holding fire no longer keeps a fighter visible | unit tests on the shot limit and damage + headless sim (P1 holds fire 10 s, visible under half the time) | pass (harness/evidence/T-20/: tests/versusShots.test.js; real-scene sim: bursts of 3, 4-shot spans 3467 ms P1 and 3567 ms bot, P1 visible 28.9 %; browser 891x411) |
| A-19 | HUD shows each fighter's shots left (3 pips under its score panel) and the refill progress | screenshots at 891x411 and 844x390 | pass (harness/evidence/T-21/: pip test in tests/versusDarkArena.test.js; browser-891-*.jpg, browser-844-ledge-fire.jpg) |
| A-21 | Shooting is clear: a SHOOT button bottom right that shows the shots left on its ring (the same layout for any player on their own phone); moving never fires; the mute button moves to the top band | unit tests on input + screenshots at 891x411 and 844x390 + phone run | open (T-22, mockup waiting for the owner) |
| A-20 | Arena v3: fighters about 48 px tall on the 411 px frame with a hit area matching the body; four levels of ledges and solid blocks per the owner's pick (C or D); blocks stop shots and block walking; every level reachable by a jump, no jump into the HUD band; swipe down drops through a ledge; no fall deaths | unit tests on layout and physics + phone screenshots | pass (harness/evidence/T-21/: unit tests, headless sim, browser 891x411 / 844x390, phone run 60 s at avg 119.9 fps with screenshots phone-*.jpg) |

## Phase 4 (2026-11-02): online for anyone, anywhere, on Google Play
Source: owner messages 2026-11-02 (decision rows above). Order: design first, then server, sync, deploy, store.

| ID | Check | How to prove | Status |
|---|---|---|---|
| A-22 | Online lobby: the menu offers QUICK MATCH (anyone) and a friend invite (HOST shows a 4-letter code, JOIN takes one); a searching screen with CANCEL; after 20 s with nobody found it offers the bot; owner approved the mockup first | mockup + browser screenshots at 891x411 and 844x390 | open (T-23) |
| A-23 | Match server: create and join a room by code, pair two players from the quick-match queue, relay messages, close idle or empty rooms | unit tests + a local `wrangler dev` run with two clients | open (T-24) |
| A-24 | Online match: both phones show the same fighters, shots, hits, kills and result; rematch works; a lost connection ends the match with a clear message | two clients (phone + PC browser) against the local server, screenshots + logs | open (T-25) |
| A-25 | Worldwide: the server runs on the owner's Cloudflare account; phone vs PC browser over the internet; round trip measured; still playable with 150 ms added delay | deploy log + latency log + phone screenshots | open (T-26) |
| A-26 | Store ready for online play: privacy policy that covers online play, Data safety answers, INTERNET permission, version code; release signing stays with the owner | files + checklist in `docs/RELEASE.md` | open (T-27) |

## Phase 5 (2026-11-09): direction B "Tower"
Source: owner messages 2026-11-09 ("too simple, users would not get hooked"; "I like B"; "just do and tell me").
Mockup: https://claude.ai/artifact/MJuoNrYKtBaSBGaLF4astH. Ideas and research: `harness/ENHANCEMENTS.md`.
The owner asked for a plan without an interview. Rows marked "default" are the planner's choice; the owner can change them.

| Date | Decision | Why |
|---|---|---|
| 2026-11-09 | Direction B: side view, an arena of several floors larger than one screen, a camera that follows the own fighter, a mini map that marks loud sounds | Owner: "I like B" |
| 2026-11-09 | The look stays as built: Blackout Arena tokens, the 3D fighters, score pills, SHOOT button. New parts get a mockup on a real screenshot before they are built | Owner asked; answer confirmed with "yes" |
| 2026-11-09 | Nothing that needs legal work: no real money, no prizes, no paid random items | Owner: "avoid what is related to legal" |
| 2026-11-09 | default: the first task is a grey-box test on the owner's phone (camera, arena size, fighter size) before any other Phase 5 work | B has the least proof of the three directions; a fighter drops from about 48 px to about 30 px |
| 2026-11-09 | default: 3 shots, 3 hits and first to 5 stay; VS BOT only in Phase 5 | The research supports the format; online is the expensive part |
| 2026-11-09 | default: Phase 4 (T-23 to T-27) waits until T-39 passes. Its netcode decision assumed fighters that keep to their own side; in the tower they meet, and a hidden position must not reach the other phone. Review it before T-24 | Online play on the old arena would be work in the wrong order |
| 2026-11-09 | default: E-03 to E-07 (loser picks, rewards, more arenas, measurement, friend play) and video export stay ideas | Keep Phase 5 small enough to test |

| ID | Check | How to prove | Status |
|---|---|---|---|
| A-27 | Tower test: a grey-box arena at least 2 screens wide and 2 screens high; the camera follows the own fighter; on the owner's phone the average is 55 fps or more, and the owner says the fighter and the floors are readable | phone screenshots + FPS overlay reading + owner's verdict recorded here | open (T-29) |
| A-28 | The owner approved mockups on real screenshots for: the arena layout, the mini map, the locker, the pickups | review page + owner's pick recorded here | open (T-30) |
| A-29 | Tower arena: the approved layout; every floor is reachable from every other floor; both sides are mirror images; no fall deaths; shots stop at floors and blocks | unit tests on reachability and symmetry + screenshots at 891x411 and 844x390 | open (T-31) |
| A-30 | Tells: running leaves footstep marks the other player sees; a slow walk leaves none; a landing makes a ripple; every sound has a visual mark; each player sees a faint outline of their own fighter | unit tests on the tell rules + screenshots of each tell | open (T-32) |
| A-31 | Mini map: top centre; shows the tower, the own position and each loud sound for a short time; never shows the live position of a hidden fighter; no tap target; does not cover the score pills | unit test (no hidden position in the mini map data) + screenshots at 891x411 and 844x390 | open (T-33) |
| A-32 | Locker: a fighter inside makes no sound and cannot shoot, and a shot at the locker hits the fighter. Reacting objects: a lamp swings for at least 2 s after a fighter passes | unit tests + screenshots | open (T-34) |
| A-33 | Four pickups (wide loud shot, quiet exact shot, flare, trap), each with limited uses and its own reveal time; the base gun is unchanged; the trap reveals and does one hit, it never kills from full health | unit tests + screenshots of each pickup in use | open (T-35) |
| A-34 | The bot plays the tower: it changes floors, goes to sound marks, takes pickups and is never stuck for more than 10 s | headless sim of 5 matches + log | open (T-36) |
| A-35 | Meeting rules: a round timer, a pickup point in the centre, and lights on in overtime; no round lasts more than 90 s | unit tests + headless sim (two passive fighters still end the round) | open (T-37) |
| A-36 | Reveal replay: after each kill the round plays again for 3 to 5 s with both fighters visible; a tap skips it | unit tests on the recorder + screenshots | open (T-38) |
| A-37 | The owner plays 10 minutes of the tower against the bot on the phone with no crash, and says if he wants one more match | owner's report recorded here | open (T-39) |

## Phase 6 (2026-11-10): delivery

The owner gave the project to Claude on 2026-11-10 ("this codebase is yours ... make it a delivery ready game for this
new generation of kids playing"). From this date Claude makes the product decisions and records them here.

| Decision (Claude, 2026-11-10) | Why |
|---|---|
| Players: about 10 to 16 years old, on Android phones | The owner's words: the TikTok generation |
| Free game. No ads, no purchases, no real money, no accounts, no chat, no data leaves the phone | Young players; the owner's rule "avoid what is related to legal"; store rules stay simple |
| The tower lab is the match. The phone test and mockup gates of Phase 5 (T-29, T-30) are dropped | The owner saw the lab and said the look is good; a second gate adds no information |
| Rules: first to 5, 3 hits, 3 shots; dark play; lights on in the round intro, after a knockout, and after 60 s of a round | Short rounds; the lights-on moment is the pay-off of a dark round |
| 2026-12-22, owner after a phone match ("too easy - totally too easy"): 5 full shots knock a fighter out; 3 shots, then a 3 second pause, with every weapon; the robot follows the player and shoots, from the first match | Replaces "3 hits". Base values: `FIGHTER` in `src/tower/towerData.js`; robot strength: `src/tower/botRanks.js` (T-311) |
| One mode, VS BOT, until online play exists | A mode that does not work must not be on the menu |
| Work stays on `main_2`; nothing is merged into `main` unless a person asks | The earlier owner rule; `main` is still the way back |

| ID | Check | Proof | Status |
|---|---|---|---|
| A-38 | A tower match runs in the app from the menu to the result screen | browser run + `harness/evidence/T-40/report.md` | pass (T-40) |
| A-39 | The menu and the result screen show only things that work | screenshots + tests | open (T-41) |
| A-40 | No unused source module; the docs describe the tower match | usage map | open (T-42) |
| A-41 | Phone: 55 fps or more on average, every touch control works, 10 minutes with no crash | phone run | open (T-43) |
| A-42 | Bot: three levels, never stalls over 10 s | scripted run | open (T-44) |
| A-43 | Reveal replay after each knockout | screenshots | open (T-45) |
| A-44 | The tower has its own sounds; distance changes the volume | tests | open (T-46) |
| A-45 | Wins are saved and unlock heroes or hats; nothing is sold | tests | open (T-47) |
| A-46 | Release build, store text, screenshots and privacy note are ready | `docs/STORE.md` | open (T-48) |

## Phase 7 (2026-12-09): the come-back loop and launch

Owner command 2026-12-09: make the game ready to launch and give players a reason to come back; "u decide" on
modes, maps, rewards and when to play what. Brief and research: `harness/design/come-back-loop.md`.
Decisions are in the brief. Short form: vs bot offline, first to 3, 3 maps, Star Road, bot ranks, Daily Duel with
share card, 3 daily goals, replay after each knockout, nothing sold, nothing that punishes absence.
This phase replaces A-42, A-43 and A-45 of Phase 6 (the same goals, larger).

| ID | Check | Proof | Status |
|---|---|---|---|
| A-47 | Progress is saved on the phone: stars, road unlocks, bot rank, days played, best streak; pure functions tested | `tests/progress.test.js` | pass (T-49) |
| A-48 | Three maps, every floor reachable, mirror-fair spawns | `tests/towerMaps.test.js` + screenshots | pass (T-50) |
| A-49 | Six bot ranks that differ in reaction, aim and hearing; no stall over 10 s | scripted run log | pass (T-51) |
| A-50 | Replay of the last seconds with the lights on after each knockout; SKIP works | screenshots | pass (T-52) |
| A-51 | Home shows fighter, PLAY, DAILY DUEL, map chips, road and goals; Locker equips unlocked items only | screenshots 844x390 and 891x411 + tests | pass (T-53) |
| A-52 | Result shows stars, road fill, unlocks, rank change; Daily result can be shared | screenshots + tests | pass (T-54) |
| A-53 | Daily Duel is the same for everyone on a date and counts once; goals reset daily without loss | tests | pass (T-55) |
| A-54 | Android targets API 36; name, version, store text, privacy note ready | `docs/STORE.md` | open (T-56) |

## Phase C (2026-12-11): characters (swarm)

Owner command 2026-12-11: `/harness:swarm` "characters how they look move feel - multiple characters options to
design, looks etc". This extends the goal; nothing of the earlier phases is replaced.
Goal: a player (a teenager on a phone) meets a small cast of fighters and wants one of them. Each fighter is
different in three ways: how it looks (silhouette, face, colours, outfit), how it moves (run, jump, land, turn,
idle) and how it feels (response of the controls, weight, sounds, tells in the dark, win and knockout moments).
The owner chooses between several character directions before anything is built into the match.
Quality bar: the best thing the game has now, the hero lab rig (`hero-lab.html`, Pudd with its jelly arms, hat
spring and deadpan win). Every new fighter must be at least that alive.
Ids A-60 to A-69 and T-60 to T-69 belong to this phase, then 200 and up (the menu swarm has 55 to 59 and 90 up, the maps swarm 70 to 89 and 100 up).

| Decision (Phase C) | Why |
|---|---|
| 2026-12-16 owner picked direction 1 **Lantern Folk** (Taper, Bulb, Lug, Fizz) from the options page https://claude.ai/artifact/8JVzZWrAGM5QUEyd9Y5HzW; owner: "Ok agreed" to Claude's recommendation | The look explains the game: they keep their light shut and flare it only on a shot or a hit |
| 2026-12-16 owner: "think something like digimon, pokemon direction. A lot of characters interesting and unique". Lantern Folk becomes a large collection of original light creatures in 7 kin; Taper, Bulb, Lug, Fizz are the starters; 12 at launch (default), 30 or more by updates; Phase C builds 8. Strictly original: no look, name, icon, evolution visual or UI of Pokemon or Digimon | Owner message; design in `harness/DESIGN-DIRECTION-CHARACTERS.md` sections 6 and 7 |
| 2026-12-16 owner: "collectible cards when winning and advancing and things". Lantern cards: one per creature (earning it adds the creature) plus moment, road, daily and secret cards; each has one known rule; finish shows how hard the rule is, never power; no packs, no sale, no trade; a short reveal on the Result screen | Owner message; design in `harness/DESIGN-DIRECTION-CHARACTERS.md` section 7.8; WPs T-208 to T-210 |
| 2026-12-17 T-66: direction doc v1 written (`harness/DESIGN-DIRECTION-CHARACTERS.md`) and build plan T-67..T-69, T-200..T-211 added to `TASKS.md`; A-62 stays open until three critics have run | Swarm design step: critics before code |
| 2026-12-17 T-66 v2 after the critic panel (69 points: 64 adopted, 5 partly, 0 rejected; every blocker resolved). Coordinator calls: more living kin (9 kin, measured tints), Bulb renamed **Bonkle**, glow-up inside Phase C at 10 wins (cosmetic), pace ladder with secret hints, on-screen words FAMILY / LIT / GOLD, 3 : 4 arched card with one frame colour, cached stills in the Lantern Book, fixed menu lights, first match WP moves fighter code to `fighterView.js`, idempotent save migration with a backup. Plan v2: T-67..T-69, T-200..T-216 | Critique log in `harness/DESIGN-DIRECTION-CHARACTERS.md` section 12; critic files in `harness/evidence/T-66/` |

| ID | Check | Proof | Status |
|---|---|---|---|
| A-60 | Research is written: audit of the present fighters, a sweep of at least 10 reference games or sites, what makes a character wanted by players of 10 to 16, movement-feel numbers, what the phone can draw | files in `harness/research/` | pass (T-60..T-64, evidence in `harness/evidence/T-60/` to `T-64/`) |
| A-61 | Options page: at least 3 character directions, each with at least 3 fighters, shown moving (idle, run, jump, land, shoot, hit, knockout, win) at match size (about 48 px) and large, in the dark arena and with lights on; the owner picks one | options page + the owner's pick in `Decisions` | pass (T-65; Lantern Folk, 2026-12-16) |
| A-62 | `harness/DESIGN-DIRECTION-CHARACTERS.md` (characters) is final after three critics; every rule can be checked by a reviewer | the doc with its critique log | pass (T-66 v2, 2026-12-17: 69 critic points logged, all 9 blockers resolved) |
| A-63 | The chosen cast is in the game: each fighter passes the black-fill silhouette test against every other at 40 px (DDC 2.3), has its own motion numbers, tells, sounds, knockout and win moment; the Locker shows and equips them | renders + tests | open (T-67..T-69, T-202..T-204, T-206..T-216) |
| A-64 | Movement feel follows the numbers of the direction doc (acceleration, jump arc, coyote time, jump buffer, landing, turn) and is the same on 60 Hz and 120 Hz | unit tests + headless sim | open (T-67, T-69, T-200, T-201, T-205) |
| A-65 | Two fighters in a match keep 55 fps or more on the owner's phone; `npm test` and `npm run build` pass | phone run + command output | open (T-203, T-216) |

## Phase 8 (2026-12-11): three worlds (swarm)

Owner command 2026-12-11: "/harness:swarm map 1, 2 and 3 (atm just 3). lets have different backgrounds, arms,
surprises, easter eggs, all. do not forget we fight in dark - only shooting brings lights".
Goal: TOWER, DEPOT and SPIRE become three different worlds. Each has its own background, its own weapon ("arm"),
its own surprise and its own easter eggs. The dark stays the hero: a new thing may show only in the light of a
shot, a flare, the round intro, the replay or overtime. This goal extends Phases 6 and 7; nothing is replaced.
Ids for this phase are A-100+ and T-100+ (agreed with the other threads) (other threads work on `harness/` at the same time).
Direction doc: `harness/DESIGN-DIRECTION-MAPS.md` (written in phase D). Research: `harness/research/`.

| Decision (2026-12-11) | Why |
|---|---|
| Mode switch normal → swarm, goal extended; owner typed `/harness:swarm` | Owner command |
| Integration branch `claude/project-thread-rmr32w`, base commit b1386fd (main_2 plus Phase 7). Only this branch is pushed. Phase and WP branches stay local and merge with `git merge --no-ff` after a clean review | This thread may push one branch only; `main` and `main_2` stay untouched until the owner says so |
| Remote `origin` = github.com/rzvsd/Andr_gme (public). No secrets or personal data in commits or evidence | Existing remote; the thread branch was assigned to this work |
| Default: ceiling lamps are dark in play until a shot hits them; then they burn for a few seconds | "only shooting brings lights". The owner can overrule |
| WPs share this one checkout with disjoint `owns` (no WP worktrees on the owner's PC; the thread rule asks for the owner's word before new worktrees). Each WP still gets an independent review before its commit | Thread rule on worktrees; files never overlap |
| Default: easter eggs are our own jokes. No names, characters or logos of other games, films or brands | Owner rule: nothing that needs legal work |

| ID | Check | Proof | Status |
|---|---|---|---|
| A-100 | Each map has its own background; with the lights on the three maps are told apart at a glance | screenshot per map, lights on, 844x390 | pass (T-104, T-108 `try-1-lit-side-by-side.png`) |
| A-101 | Dark rule: in play, with no shot, flare or shot-lit object, the screen outside the player's own glow stays black on every map | scripted browser run with pixel measure per map | pass (T-108 `try-1-dark.log`: old build 1.3..3.2 % fails, new build 0 % passes) |
| A-102 | Each map has one weapon found only there; the bot uses it; rules are tested | `npm test` + screenshots | pass (T-105 12 rule cases and shots; T-108 `try-1-bot.log`) |
| A-103 | Each map has one surprise that changes a round, is the same for both sides, and never knocks out a fighter alone | `npm test` + scripted run | pass (T-106 36 browser checks; 6 surprise cases in `tests/towerMaps.test.js`) |
| A-104 | Each map has at least two easter eggs; found eggs are saved on the phone; none uses a third-party name or figure | `npm test` + screenshots + list in the direction doc | pass (T-107 six secrets, 26 browser checks; 6 secret cases; ids saved in `eggs`) |
| A-105 | Map rules still hold (every floor reachable, mirror-fair) and the frame time on each map is not more than 1.25x the Phase 7 value in the same browser | `tests/towerMaps.test.js` + frame-time log | pass (map rule tests; T-108 `try-1-probe.log` within 1.25 x on all three maps) |
| A-106 | `npm test` and `npm run build` pass on the integration branch | logs | pass (T-108 `try-1-test.log` 205 tests, `try-1-build.log`) |

## Landing page (2026-12-22, normal mode)

Goal: a public web page that presents Blind Duel and lets a visitor play at once. Brief: `harness/design/landing-page.md`.
Ids A-300+ and T-300+ belong to this thread.

| ID | Check | Proof | Status |
|---|---|---|---|
| A-300 | First screen at 1280x800 and 390x844 shows the name, what the game is and one main button, with no sideways scroll from 360 to 1440 px | renders + script log | pass (T-300) |
| A-301 | PLAY NOW starts the real game from the built site | scripted browser run on `dist-site` | pass (T-300) |
| A-302 | The dark tower works by touch, mouse and keyboard; reduced motion and no WebGL have their own state | renders + script log | pass (T-300) |
| A-303 | No request leaves the page's own address; no cookie; the page text passes AA contrast | script log | pass (T-300) |
| A-304 | The Android bundle does not change: `dist/` holds no landing file; `npm test` and `npm run build` pass | logs | pass (T-300) |

## Level ladder (2026-12-22, normal mode)

Goal: levels without end, made by rules, each with one clear change: a new map, better arms, a stronger rival, more
arms, two rivals, or an old map again with more of them. Brief: `harness/design/level-ladder.md`. Ids A-330+ and T-330+.

| ID | Check | Proof | Status |
|---|---|---|---|
| A-330 | Any level from 1 to 999999 is a whole level: a map that keeps the map rules, weapons that exist, one or two rivals, true words | `tests/progress.test.js`, `tests/towerMaps.test.js`, scan of 10,007 maps | pass (T-330) |
| A-331 | Two levels in a row never have the same change, and every chapter of ten has all of them | `tests/progress.test.js` | pass (T-330) |
| A-332 | The robots find and beat a player who stands still, on made maps too | simulated matches on 336 levels | pass (T-330) |
| A-333 | Levels stay winnable: a player as good as the robot wins on every kind of level | simulated matches | pass (T-330), the owner's play decides |
| A-334 | Home, LEVELS, match, result and NEXT LEVEL work by touch at 844x390, 891x411 and 800x360 | browser runs with pictures | pass (T-330), phone run open |
| A-335 | A level link gives a friend the same level; a version 1 link still opens its duel | browser runs, `tests/progress.test.js` | pass (T-330) |

## Dot family (2026-12-22, normal mode)
Owner: "Dot it is. Now for the rest of characters = DOT family", better weapons, "new enhancements", "new design", "You are
free to make it production ready". Brief: `harness/design/dot-family.md`. Ids A-340+ and T-340.

| Id | Check | How | Status |
|---|---|---|---|
| A-340 | Eight heroes, each named right from its picture by people who never saw them | blind test, `harness/evidence/T-340/report.md` | seven of eight; Gulp, the black hole, is a guess (T-340) |
| A-341 | An old save keeps its heroes, wins, stars and unlocks; an old link still opens | `tests/progress.test.js`, browser run with an old save | pass (T-340) |
| A-342 | A player can put, move, grow and take off toys, change colour and design, and sees it in the menu, the match, the result and on the cards | browser runs with pictures | pass (T-340), phone run open |
| A-343 | Looks never change the match | seeded test in `tests/towerMaps.test.js` | pass (T-340) |
| A-344 | No old hero is left in the game, the web page, the app icon and the store pictures | search, pictures | pass (T-340); the store video is old |

## Open questions
- Phase 8 (default taken, we proceed): are the ceiling lamps allowed to burn in play? Default: no, a lamp lights only for a few seconds after a shot hits it.
- Phase 8 (default taken, we proceed): rounds still light up at the intro, in the replay and after 60 s. These are not "the fight".
## Phase 8 (2026-12-11): Home and Settings, swarm run

Owner command 2026-12-11 (`/harness:swarm`): "landing page of the game. how everything is placed set options etc".
Reading: the Home screen (the first screen after launch) and a Settings screen, which does not exist yet. This
**extends** the launch goal; nothing of Phase 7 is replaced.

**Goal:** a player of 10 to 16 opens the game and knows in one look who they are (fighter), what to do (PLAY) and
why to come back (Daily Duel, road, goals). Every option a player expects is one tap away in Settings. The screen
must feel made by a studio: calm, ordered, one loud thing.
**Quality bar:** the match itself (dark tower, spotlight, mint accent) and the Phase 2 mockups in
`harness/evidence/T-13/mockups/a-*.jpg`.
**Out of scope:** match rules, the tower, bot, progress rules, online play, anything sold, accounts.

| Decision (2026-12-11) | Why |
|---|---|
| Mode switch normal → swarm for this goal; goal change = extend. Default taken, told to the owner in the thread | The owner typed `/harness:swarm`; replacing would archive launch work |
| T-22 and T-56 (`doing`) stay with the thread "Make Blind Duel launch ready"; the swarm does not touch their files (`android/`, `docs/STORE.md`, `docs/PRIVACY.md`, `capacitor.config.json`) | Two live threads; one owner per file |
| Integration branch `claude/project-thread-47l1qi`, base commit b1386fd (tip of PR 4). Only this branch is pushed (origin, public repo `rzvsd/Andr_gme`). Phase and WP branches stay local and merge with `git merge --no-ff` after a clean review | The thread may push one branch only; `main` and `main_2` untouched |
| Phases in use: R, D, 1 (Foundation: render rig, lint, kit parts), 3 (Screens: Home, Settings, matching edits), Cutover = PR into `main_2` on the owner's yes. Phases 2, 4a and 4b are not used | One screen group; motion parts are small and go with the kit |
| File ownership across the three swarm threads (coordinator notes 2026-12-11): characters thread owns `src/hero/`, `src/scenes/LockerScene.js`, `src/scenes/versus/versusHeroLayer.js`, `src/theme/playerRoster.js` (ids A-60+, T-60+); maps thread owns `src/tower/*` (ids A-70..A-89, T-70..T-89). This run does not edit those files; it writes a handoff request instead. This run owns `src/scenes/MenuScene.js`, the new Settings scene and `harness/DESIGN-DIRECTION.md` | One owner per file |
| `harness/research/` stays out of git: it is in this clone's `.git/info/exclude` (set before this run) and the repo is public. Research files stay on this PC; each research task commits a short `harness/evidence/T-xx/report.md` with its key findings instead | Respect the existing local ignore; no web notes in a public repo without the owner's yes |
| Android Back comes from the launch thread: `src/platform/back.js` (`@capacitor/app` listener, phone-verified, merged here at 6909b40). Settings and other scenes hook in through `backAction()`; vibration adds `@capacitor/haptics` in this run. `appCategory="game"` and `allowBackup="false"` are done there | Launch thread answer to the handoff, 2026-12-11 |
| At most 2 agents at once on this PC | Learning 2026-10-31 |
| `AGENTS.md` has no `### Modes` part. Not changed now; every swarm agent is told "In swarm mode, `steps/swarm.md` replaces the one-task loop in `AGENTS.md`" | Ask the owner at a check-in, not a blocker |

| ID | Check | Proof | Status |
|---|---|---|---|
| A-55 | Research exists: audit of the current Home, Locker, Result and UI kit with file:line; a sweep of at least 10 reference sites or apps with measured values; category and Android platform notes | files in `harness/research/` | open (T-57, T-58, T-59) |
| A-56 | `harness/DESIGN-DIRECTION.md` is final: testable rules, tokens, per-screen plan for Home and Settings with mockups at 844x390 and 891x411, critique log from three critics | the file + mockups in `harness/evidence/T-90/` | open (T-90, T-91) |
| A-57 | The owner saw the Home and Settings mockups and said go | owner's words recorded in Decisions | open |
| A-58 | Home is built as the direction says: every element at its planned place, touch rules hold (48 px, 8 px gaps, 40 px side margin), one tap from cold start to a match, all states render (first launch, mid progress, daily done, all unlocked) at both widths | renders + `tests/home.test.js` and the other per-screen files (split 2026-12-23, T-360) | open |
| A-59 | Settings is one tap from Home; every option works and is saved on the phone; back (button and Android back) returns to Home; no dead control | renders + tests + browser run | open |
| A-90 | The phase panel passes in one round: build and tests, behaviour 4.5 of 5 or more, rubric (no 0, starred items 3, average 2.3 or more), product | panel files in the WP-INT evidence folder | open |
| A-91 | `npm test` and `npm run build` pass on the integration branch; Locker, Result and the match still work | command output + browser run | open |
| A-92 | The owner saw the built screens on the phone and approved the PR into `main_2` | owner's words recorded in Decisions | open |
| A-93 | From Home a player picks a creature by its picture and starts a match in 3 taps; Home, creature screen, Lantern Book and Settings share one kit; the other routes (back, Escape, book, left-handed) work | tests, render rig, browser run, pictures in `harness/evidence/T-98/` | pass (2026-12-22, browser; phone open) |
| A-94 | The menu is a lively place: every menu screen shows the painted world of a map, it stands still with REDUCE FLASHING, words stay readable, and it is not slower than 55 fps in the desktop browser test | tests, render rig, side by side speed test, pictures in `harness/evidence/T-99/` | pass (2026-12-22, browser; owner's look and phone open) |

## Open questions
- Phase 8 (default taken): which options Settings holds. Default: sound, music, vibration, left-handed controls, reset progress (with confirm), privacy note, version. The research may change the list; the owner can overrule on the mockups.
- Phase 8 (default taken): what bothers the owner most on the current Home was asked on 2026-12-11; with no answer the research decides.
- Phase 8: put the `### Modes` part into `AGENTS.md` (older project)? Default: no change until the owner says yes.
- Phase 5: if T-29 fails (fighter too small or the camera hides too much), the owner picks between a smaller tower that fits one screen and direction A (top view).
- Phase 5: the research says a small arena reads better whole than through a camera and a mini map. T-29 and T-39 are the checks for this.
- Phase 4: the owner needs a Cloudflare account (free) before T-26; agents cannot create accounts.
- Resolved: owner phone is a Samsung Galaxy S24 Ultra (SM-S928B), Android 17, 1440x3120 at dpr 3.5, 120 Hz (seen over adb 2026-10-30 23:00).
- Phase 2: accent colour, team colours and display font are defaults in the mockups until the owner confirms them.
- Phase C default: `AGENTS.md` has no `### Modes` part yet. We proceed with the default: `AGENTS.md` is not edited (other threads work in it); every swarm agent is told that `steps/swarm.md` replaces the one-task loop.
- Phase C default: fighters stay cosmetic. No fighter gets different speed, health or damage; "feel" is animation, response, sound and tells. The owner can overrule after the options page.
- Phase C default (superseded 2026-12-16 by the owner's collection message: 12 creatures at launch, 8 built in Phase C): the cast is 4 to 6 fighters at launch; hats and palettes of the Locker stay and fit every new body.
- Phase C default: nothing sold and no real brands or look-alikes of known game characters.
- Phase C resolved (Q-1, 2026-12-17): `Bulb` is renamed `Bonkle` (player critic P-03, coordinator call).
- Phase C default (Q-2, we proceed): the fall gets faster (42 u/s² down, 30 up), which changes the jump players know. Default: adopt it; the owner judges it on the phone in T-216 and can return to 30.
- Phase C default (Q-3, we proceed): old hats become small caps on a side anchor of each creature, ids kept; old palettes become pale shell paints (coral shifts to peach, sky to pale steel). Default: yes; the other choice is to retire hats.
- Phase C default (Q-4, we proceed): Taper and Lug keep the names the owner saw on the options page, though the player critic finds them weak (P-03). Default: keep; the owner can ask for new names.

## Menu run (2026-12-24): the menu and the first page, swarm
Owner, 2026-12-23: "we need to go even more into smoothness. Into elegancy. I talk specifically about the menu and what
first page shows, how it behaves. Is too simplistic", "First screen and also the menu orchestration, the menu hierarchy.
Is not so simple as ours". 2026-12-24: "yea is fine continue", then `/harness:swarm` with no goal.
**Goal:** a player opens the game into a living lobby, always knows where they are and what comes next, and moves between
places without a cut or a stop. Brief: `harness/design/lobby.md`. **Quality bar:** the Home of commit a79dcde.
What the owner wants, from their messages: not simple or plain, not overloaded; kids like it and understand it; the soft,
squishy movement stays; players come back, share, change and improve their hero; the hero hall "like Iron man suite"; 3 shots
then a 3 second pause, 5 full hits to go down; no real money, prizes, paid random items or accounts; full depth in reviews.

| Decision (2026-12-24) | Why |
|---|---|
| The command is read as swarm mode for T-360, which was running; goal change = extend. Told to the owner in the thread | It came right after "continue" on this work, and no other goal was given |
| The Phase C swarm state is closed, not resumed | Its 21 tasks are done and merged (PR 6), and its cast was replaced by the Dot family |
| One branch, one work folder: WPs have disjoint files and no worktree or branch of their own; the orchestrator commits | This run may push one branch, the owner wants the work kept in this folder, and the PC has 8 GB of memory |
| No PR per WP. One PR into `main_2` only on the owner's yes | Every merge into `main_2` publishes the game |
| At most 2 agents at once, one browser each | Memory and processor of this PC |
| In the cloud (from 2026-12-24 on): the four panel reviewers work at the same time. The work starts from `main_2`, never from GitHub's default `main` | Owner: "let help here to parralel subagents for this work", "start the session from the main_2 branch" |

| ID | Check | Proof | Status |
|---|---|---|---|
| A-360 | No black and no cut between menu places; a repeat visit has no frame over 50 ms in the desktop browser; REDUCE FLASHING gives a 150 ms cross-fade | films, frame log | pass: no black, no cut, the cross-fade (`harness/evidence/T-366/report.md`); the frame times were taken on the owner's phone instead of a desktop browser (`harness/evidence/T-367/`) |
| A-361 | Every page shares one top bar: BACK names its target, stars and coins stand still between pages; every page is within two taps of Home | tests, stills at 800x360, 844x390 and 891x411 | pass (`harness/evidence/T-361/round-2.md`, tests) |
| A-362 | ROAD, TODAY and RECORDS are real pages and each number on them equals the save | tests, stills for a new, a middle and a rich save | pass (`harness/evidence/T-362/`, `T-364/round-4.md`, tests) |
| A-363 | A "new" dot clears only when its own tile was on screen for 400 ms | tests with real scenes | pass (`harness/evidence/T-363/round-4.md`, tests) |
| A-364 | After a match the stars fly once and count true, on Home or (after a level) on the map, in 1.6 s at most; any tap ends it at the true values | tests, film | pass (`harness/evidence/T-365/`, tests) |
| A-365 | The whole-menu panel passes in one round (build and tests, behaviour 4.5 of 5 or more, rubric, product) | `harness/evidence/T-366/` | pass (round 5: `round-P5-*.md`, `report.md`) |
| A-366 | On the owner's phone the menu keeps 55 frames a second or more in 20 journeys | phone log | pass (119 to 120, `harness/evidence/T-367/`) |
| A-367 | The owner played it and said yes to the merge | owner's words | yes to the merge on 2026-12-25 (PR 16, a tap on "Merge now"); the owner's word after playing is open |

## Ladder, coins and champions (2026-12-25): three parallel swarms
Owner, 2026-12-25 (`/harness:swarm`): "each map has up to 10 levels I think. The ai fighter should be a bit just a bit
easier. But last level the strongest one (sometime one fighter sometimes two). In order to win that u need to keep
improvize ur fighter" · "Fighters as they fight (not necessarily win) get coins. Which can be used to improve skills. Get
awards. Make them stronger ... Even if they lose they get new coins (less then when they win). More if they win. So they
can do upgrades. And we keep this ladder of difficulty for ever" · "adversari should always be something that look
stronger. Look badass. At least lvl10 ones. Once u beat that u can unlock it. And use it next but ofc also upgrade it" ·
"3 x different thread pls all with same harness".
**Goal:** an endless climb where every island is one map with ten levels, the tenth is a champion that a player beats by
coming back stronger, every match pays coins toward upgrades without end, and each champion looks fearsome and joins the
player's heroes once beaten.
What stays: 3 shots then a 3 s pause, 5 full hits to go down (player); no real money, paid random items, ads or accounts;
kids understand and like it; the squishy movement; the menus of PR 16.

| Decision (2026-12-25, planner defaults; the owner can overrule) | Why |
|---|---|
| Three threads, one per stream: L ladder (T-370..T-379, A-370..A-379), C coins and upgrades (T-380..T-389, A-380..A-389), B champions (T-390..T-398, A-390..A-398). T-399 joins them | Owner: three threads, same harness. Disjoint files (tasks' `owns`) so they never edit the same file |
| Each thread starts from commit of this plan on `claude/project-thread-kc6f3v` (= `main_2` 7537ddc + records), runs its own swarm on its own branch, and opens its own PR into `main_2` only on the owner's yes | Every merge into `main_2` publishes the game |
| Each thread edits only its own section of `PRD.md` and `TASKS.md` and its own `Stream` line in `PROGRESS.md` | Three orchestrators share these files; separate sections keep merges clean |
| One island = one map = ten levels; level 10 is the champion. One champion on odd islands, two champions on even islands from island 2 | "each map has up to 10 levels", "sometime one fighter sometimes two" |
| Robots on levels 1 to 9 a little easier: a hero without upgrades wins its first try about 10 points more often than today in automatic matches | "just a bit easier" |
| A champion is the strongest of its island: a hero without the upgrades of that island wins it in at most 15 of 100 automatic matches; with the upgrades the coins of levels 1 to 9 buy (wins and losses), in at least 50 of 100 | "In order to win that u need to keep improve ur fighter" |
| The ease after losses (levels.js EASE) stays, but stops before a champion gets easier than its island's goal above | A stuck child still gets through; upgrades stay the main road |
| A loss pays coins, a win always pays more (at least twice the loss) | "less then when they win" |
| Upgrades never end: after the current steps, each track goes on with rising prices and smaller gains, kept in step with the champions' growth | "we keep this ladder of difficulty for ever" |
| Awards: medals for deeds (first champion, ten tries without giving up, a flawless round ...) that pay coins once and show in the hall; no streaks that punish a day off | "Get awards" |
| Champions: eight hand-made fearsome looks (bigger, armour, glowing eyes, spikes; kid-safe, no blood), then later islands bring them back in stronger tiers (new armour and colour). Mockups first; the owner picks before they are built | "look badass", like the hero mockups before |
| A beaten champion joins the hall as a playable hero with its own power and the same upgrades as every hero | "Once u beat that u can unlock it. And use it next but ofc also upgrade it" |
| `LEVEL_RULES` goes to 3: level links shared before break (they open the new level of that number) | The levels change; the owner accepted the same for LEVEL_RULES 2 |

Contract between the threads (do not change without telling the other two threads):
- L: `levelFor(n)` keeps its shape; a champion level gets `champion: { island, count }` with `island` = chapter index from
  0, `count` 1 or 2. `CHAPTER` stays 10.
- B: new `src/hero/champions.js` exports `championOf(island)` → `{ id, name, tier }` and `CHAMPION_IDS`; champion powers
  in `src/hero/championPowers.js`, shaped like `POWERS` entries in `src/config/powers.js`.
- C: `stepsOf`, `priceOf`, `stepsMax` and the match's upgrade effects keep their names and work for any hero id, also
  champion ids; `stepsMax` may return `Infinity`. Challenge links carry steps of any size.
- Hot spots (`src/scenes/TowerScene.js`, `src/scenes/MenuScene.js`, `src/main.js`, `src/ui/topBar.js`, `src/ui/frame.js`,
  `package.json`) are edited by nobody but T-399. A stream that needs a change there writes a handoff in its report.

Q-L3 (stream L, 2026-12-25): with stream C's coins (a87def3, cheapest step first) one island's levels 1-9 buy too little on
some islands for A-372's window: islands 5 and 10 are won as often before as after those coins, whatever the champion's
hearts (`harness/evidence/T-371/champions-joint.txt`). Default: T-399 tunes champion hearts and island pay together, and
may judge A-372 over two islands' coins instead of one if one island stays too little.

Stream C defaults (2026-12-25): ladder pay grows a quarter per island; HEARTS has no end (800 x step) because hearts decide champion fights; 12 medals, a save from before gets its earned ones with their coins.

Open questions (we proceed with the defaults above): Q-L1 one or two champions on which islands; Q-L2 how much easier;
Q-C1 loss and win coin amounts; Q-B1 which champion looks (asked with the mockups).

| ID | Check | Proof | Status |
|---|---|---|---|
| A-370 | Every island is one map, levels 1 to 10 on it, level 10 a champion (1 on odd, 2 on even islands from island 2), for islands 1 to 1000 | tests | pass (`tests/islands.test.js`, verifier try 1 `harness/evidence/T-371/report.md`) |
| A-371 | Levels 1 to 9: first-try win rate of a hero without upgrades about 10 points over today | automatic matches, before and after | pass (66% → 78%, verifier re-run 65% → 77%, 540 matches; `harness/evidence/T-371/levels-1-9.txt`) |
| A-372 | Champions: at most 15 of 100 won without the island's upgrades, at least 50 of 100 with them, on islands 1, 2, 5, 10, 50 | automatic matches | pass (T-399: without 0-3 / 100, with 65-99 / 100 on all five; `harness/evidence/T-399/tuning.md`) |
| A-380 | Every match pays coins; a win pays at least twice a loss; the Result shows the lines | tests, still | pass (T-384) |
| A-381 | Upgrades go on without end: prices rise, gains shrink, never NaN or Infinity in the match; old saves keep their steps | tests | pass (T-384; a power that counts, STAR BURST, ends at its 8 stars: the match draws 8) |
| A-382 | Awards: at least 8 medals, each paid once, shown in the hall; a save from before gets the ones it already earned | tests, still | pass (medals, Result row; the hall wall is a T-399 handoff) |
| A-390 | Eight champion mockups; the owner picked | owner's words | pass (2026-12-25: "Keep all eight", page https://claude.ai/artifact/Mocni1L34iUPApiBBFhWwx) |
| A-391 | Each champion level shows its champion in the match with an entrance; a child panel reads it as strong, not scary | stills, film, panel | open (entrance built and in stills, T-395; in the match after T-399) |
| A-392 | A beaten champion opens in the hall, plays with its own power, and takes upgrades | tests, still | open (hall and powers built, T-394/T-396; equip and upgrades after T-399) |
| A-399 | All three streams joined: tests and build pass, a new player and a level-50 save both play through an island | tests, films | partly: joined, 1881 tests and build pass, every screen checked with a champion worn (round 3); a person playing a whole island is still to come |

## Audit follow-ups (2026-12-26, normal mode)
Owner, 2026-12-26: "we need to really be honest here and do a honest audit gap versus games that have success". Audit:
https://claude.ai/artifact/JbpdpznRWtnjPai1Zjmazs (thread "Audit gaps versus successful games"). Owner on the plan
questions: "Approve for all" (every suggestion below).
**Goal:** close the gaps of the audit that are not difficulty or hero strength: we learn from real players where they
lose and quit, a new player gets a real reward in the first minutes, there is something new tomorrow and next week, the
menus read easily for children of 8 to 12, and the game is tested by children and on a phone before launch.
Not here: the difficulty climb and hero strength (owned weapons, damage, power number, new heroes starting fair): thread
"Balance the difficulty climb", section "Difficulty climb and hero strength", T-420..T-449, A-420..A-449.
What stays: no real money, paid random items, ads or accounts; nothing that tracks a person.

| Decision (2026-12-26, owner yes to all suggestions) | Why |
|---|---|
| Ids: this section T-400..T-419, A-400..A-419; the balance thread T-420..T-449, A-420..A-449. Each edits only its own section of `PRD.md` and `TASKS.md` | Two threads plan at the same time |
| Players are children of 8 to 12. Words on buttons: one or two short words; numbers and icons before sentences | Owner yes (Q1) |
| Play counts: anonymous counts sent to a small free server of ours: level, win or loss, seconds played, hero, game version, phone or web. No name, no device or advertising id, no ads or analytics SDK. Off switch in Settings, PRIVACY; it shows once there is a server. A match that is no level of the ladder is counted as `duel`, `daily` or `friend`. Counts made before there is a server are never sent. Privacy policy and the Play data safety text say so before the first count is sent | Owner yes (Q2 a); the only way to tune from real players. Google Play's Families rules allow it when disclosed and no ids are sent |
| Server: a Cloudflare Worker with a D1 table on the owner's own free Cloudflare account; anybody can add counts, nobody can read them over the internet: only the sign-in of the owner opens the table. It is emptied every 1 July | Owner picked it on a card (2026-12-26). The free Supabase plan holds 2 active projects and both are in use |
| First minutes: the tutorial gets a short "shoot to see" moment that explains the dark maps. The other two parts of Q3 (a reward for winning level 1, a second hero on level 3) were found to be in the game already on 2026-12-26 | Owner yes (Q3); the audit had said they were missing, which was wrong |
| Come back: a daily gift (no streak that punishes a missed day) and a weekly event island with one twist and its own reward, the same for everybody that week | Owner yes (Q4); no online play against people for now |
| Kids test: a one-page guide; the owner runs it with 3 to 5 children, 15 minutes each, and sends the notes | Owner yes (Q5) |
| English only for launch; the words of the screens this section changes live in one module so Romanian can be added | Owner yes (Q6) |
| Order: play counts, first minutes, menu words, come back, then the phone and kids tests | Owner yes (Q7) |

| ID | Check | How to prove | Status |
|---|---|---|---|
| A-400 | A finished or abandoned match adds one count (level, result, seconds, hero, version, platform) to a queue on the phone; no id of a person or device is in it; the queue is sent in one batch when online and a server is set, never blocks a frame, and the Settings switch off stops both | `npx vitest run tests/playCounts.test.js` (queue, fields, no-id scan, switch, failure keeps the queue) | pass (harness/evidence/T-400/; not on a real phone yet) |
| A-401 | The count server takes a batch and gives counts to nobody: there is no way to read over the internet, only the owner's Cloudflare sign-in opens the table | `node scripts/play-counts-check.mjs` logs one insert accepted and one public read refused | pass (harness/evidence/T-401/, live) |
| A-402 | The privacy policy (repo and site) and the store data safety text name exactly the fields of A-400 and the off switch | `npx vitest run tests/privacyText.test.js` compares the field list in `src/config/playCounts.js` with `docs/PRIVACY.md` and `docs/STORE.md` | pass (harness/evidence/T-402/) |
| A-403 | A report gives, per level, matches, wins, losses, quits and the median seconds, from the server or a saved file | `node scripts/play-report.mjs --file harness/evidence/T-403/sample.json` prints the table for the sample | pass (harness/evidence/T-403/) |
| A-404 | A new save plays a "shoot to see" moment in the tutorial: it asks for a shot, and the shot lights the place (the reward for winning level 1 is already there: medal, coins, stars, the next toy) | `npx vitest run tests/firstMinutes.test.js` + screenshots at 844x390 by a script in `harness/evidence/T-404/` | pass (harness/evidence/T-404/; not on a real phone yet) |
| A-405 | A second hero opens on level 3, and the ticket of level 3 shows it | stills in `harness/evidence/T-405/`; `earn` in `src/hero/dots/family/zip.js` | pass (already in the game before this plan) |
| A-406 | Home, Levels, Hall, Workshop and Result take their words from one module; no button label there has more than 2 words or 12 letters | `npx vitest run tests/words.test.js` | pass (harness/evidence/T-406/): every phrase is in `src/ui/words.js`; names of things (heroes, weapons, rewards, goals, medals) stay with the things |
| A-407 | A daily gift can be taken once a day; a missed day takes nothing away | `npx vitest run tests/dailyGift.test.js` (clock moved in the test) | pass (harness/evidence/T-407/): goes by the date of the phone, as the Daily Duel does |
| A-408 | A weekly event island: the same twist and reward for everybody in the same week, a new one next week, reachable from Home | `npx vitest run tests/weeklyEvent.test.js` + a screenshot of Home at 844x390 | pass (harness/evidence/T-408/) |
| A-409 | The kids test guide fits one printed page and holds what to say, what to watch and a notes table | `docs/playtest/kids-test.md` under 60 lines (`wc -l`), owner's notes saved in `harness/evidence/T-409/` | guide pass (harness/evidence/T-409/); the owner's notes are open |
| A-410 | The current build runs 10 minutes on the owner's phone with no crash, menus and a whole island checked | Owner runs `harness/evidence/T-410/phone-run.md` on the PC; log saved there | open |

## Difficulty climb and hero strength (2026-12-25, T-420..T-449)
Owner, 2026-12-25: "adversaries are too strong from start. It must [grow] as we go up the ladder. Also our personas must be
stronger as a new one is used, as more designs or more weapons are being added or used." The audit thread (ids T-400..T-419)
found the cause: the robot curve rose fastest on the first levels, and the automatic matches that tuned it played the human
side with a robot brain whose aim grew with the robots'.

| id | check | how |
|---|---|---|
| A-420 | Island 1 robots are TRAINEE (under the old NOVICE level 1), 3 then 4 hearts; every island climbs from its level 1 to its champion; a new island never starts harder than the last one ended | `tests/difficultyClimb.test.js` |
| A-421 | A player of FIXED skill (robot brain at power -2, a stand-in for a child) with the model kit wins every normal level of islands 1-5 at least 28 / 30 and the first champion at least 15 / 30; champions and late islands still need skill or upgrades | `harness/evidence/T-420/v2-*.txt` |
| A-422 | A later hero brings hearts of its own; every two designs won are a heart for every hero; a new hero or champion starts at 3 / 4 of the best hero's steps; the player starts rounds with its newest blaster | `tests/difficultyClimb.test.js`, stills `harness/evidence/T-420/stills/` |
| A-423 | The owner plays islands 1 and 2 by hand and says the climb feels right | owner |

Decisions taken without the owner (each easy to change in one constant): FAIR_SHARE 0.75 (`powers.js`), tier hearts 0/1/1/2/2,
champions 2 + 1 per 3 islands, 1 heart per 2 designs (`heroStrength.js`), LEVEL_CAP RANGER and CHAMPION_CAP LEGEND, robots
grow in hearts at 3 / 4 of the expected player's (`levels.js`). LEVEL_RULES 3 → 4: level challenge links shared before this
change open as an old link.

Owner, 2026-12-26: "The two things u mentioned = yes. Also afterwards merge" (hits that take more than one heart, and weapons
the player keeps and upgrades). The merge of PR 20 is approved with it.

| id | check | how |
|---|---|---|
| A-424 | A weapon the ladder has shown is the player's for good; the chosen one (else the newest) fills up with every clip; a hit of the player takes 1 + 0.25 hearts a level, a hit of a robot always 1 | `tests/armoury.test.js`, `harness/evidence/T-421/stills/` |
| A-425 | Weapons are chosen and upgraded for coins on a view of UPGRADES, for every hero and champion; a challenge link carries the weapon | `tests/workshop.test.js`, `tests/armoury.test.js` |
| A-426 | With the model player's weapon a fixed player of power -2 wins levels 1-9 of islands 1-5 and most champions there | `harness/evidence/T-421/*.txt` |

Defaults: prices 200 x level, robots' hearts grow by 0.6 of what the model player's weapon gains (`ARM_SHARE`), each of two
champions at 0.6 over the island's start (`PAIR_POWER`; level 20 was a wall). The Daily has no kept weapon: the same match for all.

## Worlds and match feel (2026-12-26, T-450..T-459)
Owner, 2026-12-26: "i want not all maps to be exactly the same. Or small changes. Big changes rather (!). Up to 1000 in a
professional and easy to do way. BUT only after all ongoing threads are done and merged." And the quality pass (owner's
"Yes"): make the first 10 levels feel as good as the best phone games to a 10-year-old; keep Dot's family, the menu style,
the difficulty and all saves; a fresh critic, then another full pass; before and after clips on a private test page.
Brief: `harness/design/worlds.md`.

| Decision (2026-12-26) | Why |
|---|---|
| Ten maps first, on a private page; the 1000 after the owner has seen them and said yes | Order agreed with the owner |
| A map = world x shape x rule, mixed by a plan; nobody draws a thousand maps by hand | "professional and easy"; one new part gives many maps |
| `WORLDS_IN_LADDER = 10` in `src/config/levels.js` is the one number that opens more maps to players | So the 1000 cannot slip in without the yes |
| The place is a dim night painting, never black. A rival close by on the same floor is seen: near in dim light, up to four bodies away as a dark shape with eyes. Everything else about the dark stays | Critics and films: black screens; the owner's rule "only shooting brings light" stays for the rest |
| Robots step and run off while they reload, no harder than before | They stood like posts |
| LEVEL_RULES 4 → 5: level links shared before open as an old link | Other maps on the levels |

| ID | Check | How to prove | Status |
|---|---|---|---|
| A-450 | Islands 2 to 11 have ten maps that differ in world, shape and rule | `npx vitest run tests/worlds.test.js`, stills `harness/evidence/T-450/ten-maps.jpg` | pass |
| A-451 | A thousand map numbers give a fair map each, no two in a row share a world, a shape or a rule; none of them past 10 is in the game | `node scripts/check-worlds.mjs`, log `harness/evidence/T-453/check-worlds.txt` | pass |
| A-452 | The ladder is as hard as before | `harness/evidence/T-452/fair.md` | pass with automatic matches; children not measured |
| A-453 | A hit, a shot, a landing, a win can be seen and heard in the first frames after them; two fresh critics, a full pass after each | `harness/evidence/T-451/report.md`, films | pass (critics: 5.5, then 6 of 10; the last pass was not judged by a third) |
| A-454 | A match keeps its frame rate on the owner's phone on all ten maps | phone run | open (owner) |
| A-455 | The owner played the private page and said yes or no to the merge and to the 1000 | owner | merge: yes (2026-12-26); the 1000: open |

## LIGHTS OUT! Story pilot (2026-12-27, T-480..T-489, swarm of three threads)
Owner, 2026-12-27 (approved the whole plan, its proposals included, and typed `/harness:swarm`): a new Story mode of 20
levels on today's maps, Dot, Gulp and Nap in forms 1 and 4, eyes and grin in the dark, story cards, the first clue at 20.
Plan: Claude Doc https://claude.ai/artifact/JPHK1yh2GksjZtpz7P3DV7. Contract: `harness/design/story-contract.md`.
Codex background: `docs/lights-out/`. Not a yes to any merge: a merge into `main_2` is public and needs the owner's yes.

| Decision (2026-12-27) | Why |
|---|---|
| The story is levels 1-20 of the one ladder, in the one save `progress_lights_out`, made once from `progress_v1`, which stays untouched | Owner, 2026-12-27 18:34 UTC: all of the old game visible, "dar integrate pe noul plan"; no save is ever lost. Replaces the separate mode with its own save |
| Story level n = Classic level n (map, goal, rivals' strength); only the rivals' looks change | One set of live rules; the map rules keep holding |
| Gulp f1 on 1-9, Gulp f4 champion at 10 (then joins); Nap f1 on 11-19, Nap f4 + a shadow at 20 (then joins) | Plan, owner-approved |
| Form 4: 8 story wins with the hero AND a beaten story champion; the player chooses; +1 heart, power x1.2 | Plan, owner-approved (the champion counts per phone: default) |
| Darkness, 3 s reload, four match kinds stay | Owner rules |
| Only Dot, Gulp and Nap are played and met; the old heroes and champions stand dark and locked, COMES LATER, and return later each with a creepy smile, weapons, traits and a story of its own | Owner, 2026-12-27 18:08, 18:37 and 18:38 UTC |
| Ladder, coins, stars, Star Road, daily gift, Daily Duel, weekly event, book and challenge links are visible and work with the three (table in the contract, "round 2"); `src/config/edition.js` still holds the game of before | Owner, 2026-12-27 18:34 UTC |

| ID | Check | How to prove | Status |
|---|---|---|---|
| A-480 | Base branch with codex docs and hero drawings; levels 1-20 match the plan's table | `harness/evidence/T-480/levels-1-20.tsv`, `tests/storyLogic.test.js` | pass (builder; verifier in step 3) |
| A-481 | 20 story levels on the ladder, Gulp joins at 10 and Nap at 20 once, cards once, an old save carried over and left untouched | `npx vitest run tests/storyLogic.test.js` | open |
| A-482 | Form 4 opens only by the rule, is chosen, never forged by a save | `tests/storyLogic.test.js` | open |
| A-483 | Forms 1 and 4 of Dot, Gulp, Nap play in a match | `tests/lightsOutHeroes.test.js`, stills | open (B built) |
| A-484 | Only eyes and grin show in the dark, at the three moments, a sign per hero | B's stills, step 3 frame check | open |
| A-486 | Intro, memory cards at 10 and 20, a line after each win, the form screen | `tests/storyScreens.test.js`, `tests/storyFilm.test.js`, stills | pass (tests; verifier pass 2 for the cards, lines and forms; the film run at 844x390 when joined) |
| A-489 | PLAY leads intro -> levels 1-20 with story rivals -> clues and cards -> on up the ladder; every old part is reachable from Home and shows only the three heroes; old heroes and champions dark | `tests/storyEdition.test.js`, verifier, 844x390 run | pass on 333bdfd (verifier pass 2); the short check of the version with the film is open |
| A-490 | Owner played it on the private page and the phone | owner | open |
