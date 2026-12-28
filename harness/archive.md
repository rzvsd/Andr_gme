# Archive

Old entries moved out of `PROGRESS.md`, kept as written.

## Phase C (characters) run fields, closed 2026-12-22, moved here 2026-12-24
The run ended on 2026-12-22 (21 of 21 tasks, PR 6 merged); its state line still said running.
- **Mode:** swarm (Phase C characters, 2026-12-11; the launch work of T-22, T-43 and T-56 runs in other threads in normal mode)
- **Phase:** C-1 build (T-66 done 2026-12-17: `harness/DESIGN-DIRECTION-CHARACTERS.md` v2 after 69 critic points; A-62 pass). Owner added a big creature collection and earned cards on 2026-12-16.
- **Swarm state:** running
- **Integration branch:** `claude/project-thread-axop0g` (worked from worktree `.claude/worktrees/festive-wiles-c20464` since 2026-12-16; push with `git push origin HEAD:claude/project-thread-axop0g`)
- **Base commit:** b1386fd
- **Run id:** waves 1 and 2 done (wf_a4b429a7-6e9, wf_4abfed56-8bf); wave 3 (T-200, T-212) wf_5b733b77-d44
- **Greenfield:** no
- **Phase C checklist:** research ✓ (T-60..T-64) · directions draft ✓, critics ✓ · options page ✓, owner pick ✓ (Lantern Folk, 2026-12-16) · direction doc ✓ · foundation ○ · motion and feel ○ · cast, Locker and match ○ · cutover ○

<!-- moved from PROGRESS 2026-12-26 -->
- **Phone test 2026-11-02 (T-11 run 3):** first frame 1.43 s after launch (A-08 first-frame pass); 6 min of bot matches at avg 119.7 fps, no crash or ANR; the run was stopped at the owner's request before 10 min. Owner feedback became Phase 3 (A-18..A-20) in `harness/PRD.md`.

<!-- moved from PROGRESS 2026-12-27 -->
- **T-28 cleanup (2026-11-03):** removed the retired single-player mode (12 modules), 2 unused HUD modules, 3 tests, the unused sprites folder and the merged hero-lab worktree; tests 22 files / 158 pass, build passes, every remaining module is used. Report: `harness/evidence/T-28/report.md`.
- **Done today:** T-20 shot limit (3 shots, refill 3 s after the last shot, 3 hits kill, bot included): tests 25 files / 151 pass, build passes, real-scene sim and browser check in `harness/evidence/T-20/`. BUG-037 solved.
- **Menu world (T-99, 2026-12-22):** the owner found PR 7 "too simple, too plain". Every menu screen now stands in the painted world of a map, with glass panels, picture map cards and a richer PLAY. Same branch and PR 7. Open: the owner's look, phone run.

- **Phase 2 (5-star look):** T-13..T-18 done, A-12..A-17 pass.
