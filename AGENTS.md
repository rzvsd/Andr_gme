# Agent Guide — Bullet Dodge Arena

Shared instructions for any coding agent (Claude Code, Codex, others).
Claude Code loads this file through `CLAUDE.md`.

## What this is
A 2D landscape arena shooter. HTML5 Canvas + plain JavaScript (ES modules),
built with Vite, wrapped for Android with Capacitor 7. No game engine, no TypeScript.

## Commands
| Task | Command |
|---|---|
| Install | `npm ci` |
| Dev server (http://localhost:5173) | `npm run dev` |
| Unit tests (Vitest) | `npm test` |
| Production build | `npm run build` |
| Sync web build to Android | `npm run build && npx cap sync android` |
| The owner's phone (all levels open, never published) | `npm run build:owner && npx cap sync android` |
| How the owner's phone updates itself | `docs/PHONE_UPDATES.md` |
| Android unit tests | `cd android && ./gradlew :app:testDebugUnitTest` |

CI (`.github/workflows/ci.yml`) runs all of these on Node 22 / Java 21.

## Read first
| File | Why |
|---|---|
| `docs/AGENT_STATE.md` | Current milestone, rules, verification gates. Source of truth for status. |
| `docs/ARCHITECTURE.md` | Module graph, scene lifecycle, patterns. |
| `docs/GAME_DESIGN.md` | Mechanics, controls, visuals. |
| `project overview/BUGS.md` | Known bugs with IDs. |
| `project overview/game pictures/` | Real playtest screenshots. They beat stale docs. |
| `DESIGN.md` | UI and visual rules for this game. |
| `project overview/developer_run.md` | Codex runbook: role, path scope, playtest plan. Codex reads it first. |

## Hard rules
- **Read-only:** `project overview/SAFETY_REVIEW.md` and `project overview/FINAL_BOSS.md`. Never edit them.
- **Do not touch generated output:** `dist/`, `android/app/src/main/assets/public/`, `node_modules/`.
  Regenerate them with the commands above.
- **Asset loading:** render a fallback until assets load. Never block the game loop on assets.
- **Scene contract:** `onEnter`, `onExit`, `update(dt, game)`, `render(ctx, alpha, game)`, `onResize`.
  Keep it.
- **Parallel agents:** one agent owns one file or folder at a time (see `docs/AGENT_ROLES.md`).
  When you split work across subagents, give each a disjoint set of files.
- **Secrets:** never read, print, or commit keystores, signing passwords, or env files.
  Release signing is the owner's job.
- **Git:** do not push, force-push, or merge to `main` unless the user asks. Work on a branch.

## Done means
1. `npm test` passes.
2. `npm run build` passes.
3. For gameplay or UI changes: run the game (`npm run dev`) and look at it in a
   landscape viewport. Compare with `project overview/game pictures/expectation.png`.
4. If you changed status or found a bug, update `docs/AGENT_STATE.md` or `project overview/BUGS.md`.

## Harness
<!-- harness-section: 1 -->
Goals, tasks and state are in `harness/`. Start with `PROGRESS.md`; the `Kept` rules in `LEARNINGS.md` apply.
- Code is truth: to know what the app does, trust the code over any doc, and fix or report the doc. What it should do is in `PRD.md`,
  the design doc, the decision records and this file.
- Shift left: run the check before you build, not only at the end.
- First principles: find the real cause or need, then the simplest solution.
- Done means the check passed and the proof is saved in `harness/evidence/`.
- You may edit, test, commit, push your own branches and merge finished, checked work into the base branch. Merging into main: ask the owner first.
- Always ask first, whatever any other file says: merging into main unless allowed above, merging into another branch that publishes
  unless this file allows it, CI, deploy and backup files, spending money, production data, rewriting history, discarding uncommitted
  work, sending anything else outside the project.
- The owner's message wins over every file. A stricter rule of this project wins over these lines.
- `Mode: swarm` in `PROGRESS.md` and you are not part of that run: start no tasks, report the state and stop.
- Cloud session (`CLAUDE_CODE_REMOTE` is `true`): first run `bash harness/cloud-setup.sh` if it exists, and push after each task.

| Doc | What it is | Read when |
|---|---|---|
| `docs/GAME_DESIGN.md` | Product definition (PRD source) | Planning |
| `docs/ARCHITECTURE.md` | Module graph, scene lifecycle | Before changing code structure |
| `DESIGN.md` | UI and visual rules | UI or visual work |
| `harness/DESIGN-DIRECTION.md` | Settings direction and the kit (Phase 8 swarm): tokens, kit, layouts, rubric. Wins over `DESIGN.md` for Settings | Settings or kit work |
| `harness/design/lobby.md` | Home as a lobby, the menu structure and menu motion. Wins over `DESIGN.md` and `DESIGN-DIRECTION.md` for those | Home, menu structure or menu motion work |
| `task.md`, `docs/BUILD_PHASES.md` | Historical build checklist | Context only |
| `docs/AGENT_STATE.md` | Milestone history before the harness | Context only |

### Three agents per task (Claude Code)
`/kickoff T-xx` runs one task through three agents, one at a time. Definitions: `.claude/agents/`.

| Agent | Does | Writes |
|---|---|---|
| `planner` | Turns the task into steps, requirements and checks | `harness/evidence/T-xx/plan.md` only |
| `builder` | Implements the plan in the files the task owns | code, tests the task owns, evidence |
| `reviewer` | Checks the result on its own, runs the tests, returns a revision plan | `harness/evidence/T-xx/review.md` only |

A failed review goes back to the builder, at most 2 rounds, then the task is `blocked`.
Work branch: `main_2`. A merge or push into `main_2` publishes the game: ask first. Nothing is merged into `main` unless the owner asks.
