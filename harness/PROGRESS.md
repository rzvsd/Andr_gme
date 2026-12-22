# Progress — Bullet Dodge Arena

Keep under 60 lines. Move old entries to `harness/archive.md`.
Milestone history before the harness: `docs/AGENT_STATE.md`.

- **Updated:** 2026-12-22
- **Challenge a friend (T-310, 2026-12-22):** a link carries one duel and its score; the friend plays the same duel and tries to beat it. No server. Branch `claude/project-thread-lcm5af`, PR into `main_2`. Open: a public address (`CHALLENGE_PAGE`), phone run.
- **Menu world (T-99, 2026-12-22):** the owner found PR 7 "too simple, too plain". Every menu screen now stands in the painted world of a map, with glass panels, picture map cards and a richer PLAY. Same branch and PR 7. Open: the owner's look, phone run.
- **Menu flow (T-98, 2026-12-22):** the Home and Settings redesign (T-90..T-97) is on top of `main_2` with the Lantern Folk; new creature screen with picture tiles and PLAY. Branch `claude/project-thread-vrpcry`, PR into `main_2`. Open: phone run.
- **Phase 8 (maps, 2026-12-11, swarm):** T-100..T-108 done, A-100..A-106 pass (`harness/evidence/T-108/`); merged into `main_2` as PR 5 on 2026-12-16. Not yet played on a phone.
- **Current task:** T-56 launch readiness (doing): the Android build on API 36 waits for CI and the owner PC.
- **Phase 7 (2026-12-09, owner: "u decide", make it launch ready):** brief `harness/design/come-back-loop.md`. Built T-49..T-55: progress save, Star Road, bot ranks ROOKIE..LEGEND, maps TOWER/DEPOT/SPIRE, replay after each knockout, new Home, Locker and Result, Daily Duel with share card, 3 daily goals, first to 3. Tests 161 pass, build passes. Store kit: `docs/STORE.md`, `docs/PRIVACY.md`, `docs/store/`. Branch `claude/project-thread-puxozh` (from main_2), PR into main_2.
- **Done today:** T-20 shot limit (3 shots, refill 3 s after the last shot, 3 hits kill, bot included): tests 25 files / 151 pass, build passes, real-scene sim and browser check in `harness/evidence/T-20/`. BUG-037 solved.
- **Phone test 2026-11-02 (T-11 run 3):** first frame 1.43 s after launch (A-08 first-frame pass); 6 min of bot matches at avg 119.7 fps, no crash or ANR; the run was stopped at the owner's request before 10 min. Owner feedback became Phase 3 (A-18..A-20) in `harness/PRD.md`.
- **Owner decisions 2026-11-02:** 3-shot rule with refill after 3 s, 3 hits per kill, straight shots (levels act as cover), arena mockup before building zoom and ledges. Round 2: a richer course ("think Mario"), more platforms and places to hide; owner picked layout C (two forts).
- **Phase 1 (playable on Android):** T-01..T-07, T-09, T-10, T-12 done. T-08 blocked on the environment. T-11 partial: still missing a full 10-minute run, one PVP round and the owner's own play and verdict.
- **Phase 2 (5-star look):** T-13..T-18 done, A-12..A-17 pass.
- **Notes for Android builds:** `npm run build && npx cap sync android && cd android && ./gradlew assembleDebug` (JAVA_HOME = Android Studio jbr). The debug APK on the phone has T-20 and T-21 (installed 2026-11-02 21:04). Phone over wireless adb: the address changes, use `adb mdns services` then `adb connect`; `MSYS_NO_PATHCONV=1` in Git Bash. Phone test scripts: `harness/evidence/T-11/scripts/`; kill a driver loop from PowerShell by command line (see LEARNINGS Proposed).
- **Broken / blocked:** none open. BUG-038 solved by T-21. Watch in play: a full-speed hop over a ground block can land on the ledge above.
- **Owner play test 2026-11-02:** "Not clear when and how it shoots. Maybe we should have shoot button on right side." Cause: any held finger fires, so moving also shoots (BUG-039). T-22 mockup: `harness/evidence/T-22/mockups/shoot-*.jpg`.
- **Owner 2026-11-02:** VS FRIEND means two phones, one per player (PRD decision row). The same-phone mode no longer matches; how the phones connect is still open.
- **T-22 SHOOT button (2026-11-02):** built for VS BOT and installed on the phone (21:59): the right side fires, the left side only moves, jumps and drops; the ring shows shots left; mute moved to the top band. Seen in the browser at 891x411 on 2026-11-03 (`harness/evidence/T-28/browser-891-match.jpg`); 844x390 and the owner's phone play still open.
- **Phase 4 (online, anyone, anywhere, Google Play):** planned in `harness/PRD.md` (A-22..A-26) and `harness/TASKS.md` (T-23..T-27): lobby mockup, Cloudflare match server, online sync, deploy, store readiness.
- **T-28 cleanup (2026-11-03):** removed the retired single-player mode (12 modules), 2 unused HUD modules, 3 tests, the unused sprites folder and the merged hero-lab worktree; tests 22 files / 158 pass, build passes, every remaining module is used. Report: `harness/evidence/T-28/report.md`.
- **Owner 2026-11-09:** this game is the one project to take to Google Play. The game feels "too simple" to hook a player; ideas E-01..E-07 are in `harness/ENHANCEMENTS.md` (from the 2026-11-09 research; ideas, not tasks yet; nothing that needs legal work).
- **Phase 5 (2026-11-09):** the owner chose direction B "Tower" from three mockups (https://claude.ai/artifact/MJuoNrYKtBaSBGaLF4astH): side view, several floors, follow camera, mini map with sound marks. Planned without an interview at the owner's request; planner defaults are marked in the PRD. Checks A-27..A-37, tasks T-29..T-39. The look stays as built; every new part gets a mockup first.
- **Other thread (launch readiness):** owner PC: `npm ci && npm run build && npx cap sync android && cd android && ./gradlew assembleDebug`, install, play 10 minutes (T-43). Then T-42 (remove the old match code, now also `versusMatchMode.js` and the old menu helpers) and signing per `docs/STORE.md`.
- **Branch:** `main_2` (owner, 2026-11-09: Phase 5 is built here). `main` stays as it was on 2026-11-09 (commit d1b73db) and is the way back if the tower is dropped. `main_2` also holds the two CI fixes of PR 3.
- **Owner 2026-11-10:** the owner gave the project to Claude: "make it a delivery ready game for this new generation of kids". Claude decides from now on; decisions are in `harness/PRD.md` Phase 6.
- **T-40 (2026-11-10):** the tower lab became the match (`src/tower/`, `src/scenes/TowerScene.js`); crates are solid; rounds, first to 5, lights on at intro, knockout and after 60 s; the bot uses ladders, hears the player and takes pickups. Tests 22 files / 158 pass, build passes, browser run in `harness/evidence/T-40/report.md`. The old match modules are still in the repo, unused (T-42). Not checked on a phone.
- **Mode:** swarm (Phase C characters, 2026-12-11; the launch work of T-22, T-43 and T-56 runs in other threads in normal mode)
- **Phase:** C-1 build (T-66 done 2026-12-17: `harness/DESIGN-DIRECTION-CHARACTERS.md` v2 after 69 critic points; A-62 pass). Owner added a big creature collection and earned cards on 2026-12-16.
- **Swarm state:** running
- **Integration branch:** `claude/project-thread-axop0g` (worked from worktree `.claude/worktrees/festive-wiles-c20464` since 2026-12-16; push with `git push origin HEAD:claude/project-thread-axop0g`)
- **Base commit:** b1386fd
- **Run id:** waves 1 and 2 done (wf_a4b429a7-6e9, wf_4abfed56-8bf); wave 3 (T-200, T-212) wf_5b733b77-d44
- **Greenfield:** no
- **Phase C checklist:** research ✓ (T-60..T-64) · directions draft ✓, critics ✓ · options page ✓, owner pick ✓ (Lantern Folk, 2026-12-16) · direction doc ✓ · foundation ○ · motion and feel ○ · cast, Locker and match ○ · cutover ○
- **Phase C done (2026-12-22):** T-67..T-69, T-200..T-217 (21 of 21): 782 tests, build passes. The owner skipped the phone run and closed the phase. Follow-up: the phone run in `harness/evidence/T-216/phone-run.md` (A-65 frame rate, Q-2), the T-216 handoffs in TASKS. Dottle shows as Lumbit (DDC A-13). Phone check: BUG-044, BUG-045, bot strength, 120 Hz picture, card still time, Result and book first frames, faint glow-ups.
