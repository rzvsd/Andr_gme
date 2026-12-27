# Engineering decisions • main_2 after PR #33

## Preserve the new matches
The first island now visits six arenas. The seventh distinct pilot arena is Ice Peak on island two. Keep the existing level factory, target selection, weapon progression, timers, enemy roles, cooldowns and loss relief. Story provides narrative context and a separate progression state. Use [the encounter sheet](08-FIRST-20.md) to review the opening. The script in [levels.js](../../src/config/levels.js) is authoritative if balance changes later.

| Mode | Existing rule | Story treatment | Regression to catch |
|---|---|---|---|
| Duel | Knockout decides the round | Witness challenges your account | A motionless player wins by tapping |
| Star Hunt | Three stars win, a knockout also gives one | Each star is a glint of evidence | Story Sparks accidentally increase the score |
| Light Race | Eight seconds alone in moving light, two seconds per knockout | Hold a memory in focus | Hero glow leaks a position or counts as the scoring zone |
| Robot Rush | One life, up to two opponents active with replacements | Protect a recovered fragment | A new spawn resets Reserve or restores the lost life |

Star Hunt and Light Race use respawns. Keep the existing HUD, the warning before a robot fires, aimed interruptions, style cues, timers, retries and the end condition. Show the memory once after a successful completed fight. A round, respawn or mid-match star never unlocks a story reward. Determine the real match completion callback before wiring.

## Where the change belongs
| Touchpoint | Proposed change | Reason and boundary |
|---|---|---|
| [levels](../../src/config/levels.js) and [world plan](../../src/worlds/plan.js) | Wrap the level descriptor in a separate Story adapter. Retain the tour maps, including map-specific heart tuning. | Changing the global ladder count would move classic saves onto different maps. Never infer the first ten map IDs from island alone. |
| [match goals](../../src/tower/matchGoals.js) | Observe existing results through integration hooks | A duplicate objective engine would drift from live rules. No story scoring inside the simulation. |
| [hero catalogue](../../src/hero/dots/family/index.js) and [champion tiers](../../src/hero/dots/champions/tiers.js) | Append a separate roster adapter keyed by story ID. Preserve legacy indexes and look IDs. | A saved champion called maw or eclipse must stay a champion. Use the story IDs for the new variants. |
| [rendering](../../src/hero/dots/buildDot.js) | Share the current motion and lighting path. Add visibility-aware face and costume attachments. | Test occlusion and reveal deadlines before introducing more rigs. Keep an asset-loading fallback. |
| [champion gate](../../src/config/championGate.js) | Keep historical behaviour for Classic. Compare two wallets with identical gear in Story. | A saver should see the same opponent as a spender with equal stats. Fitting a part must improve real outcomes. |
| [map rules](../../harness/design/map-rules.md) | Run these checks on every new map before enabling it | Repeated tapping, unreachable paths, unsafe spawns and excessive difficulty invalidate a beautiful map. |

## Data contract
Run **node docs/lights-out/verify.mjs** from the repository root. Read **LightsOut-Campaign.json** as an authoring snapshot. Only an enabled subset belongs in the runtime. No game code should load this entire directory.

- families contains ordered rows matching the six art sheets. heroes[].at is the proposed first completed fight for a new Story recruit. 0 means starter. Existing ownership wins over a later narrative unlock.
- tiers specifies cumulative hero wins plus account-wide distinct island clears. Both conditions enable a button. Neither writes a higher tier by itself.
- chapters and islands describe the host, rival, anchor map, clue, next hero and ending. opponents is the number of champions on fight ten only.
- fights[n-1] gives the proposed encounter ID, map, kind and goal. The duel string corresponds to null in the live level descriptor. The schedule follows LEVEL_RULES 7, chapterKinds and goalOf on the pinned base. Recheck against the real factory after changes. Never overwrite the live seeded generator.
- recipes contains w1–w1000. Tower is separate. After the 110 existing slots, proposed maps w11–w99 need fresh reachability and balance proof. w100–w1000 are reserve. A valid JSON reference says nothing about movement or difficulty.

## Example • one durable transaction
A player wins fight 10 with Gulp. On the first completion record the attempt, add the win, clear island 1, queue the clock memory and light the window in the same save. Show Signature eligibility. Closing the app here must restore Baby with one unspent choice. After explicit selection, persist tier and part together. On reopening, replaying the card must award nothing. A separate won replay can increase mastery, never the number of distinct seals.

## Current decisions and unresolved work
Keep the three-second base reload and existing skill-based shortening. Replace the old passive Quick idea with a provisional Focus bonus on the first aimed hit. Test damage rounding with the real weapon model. If the bonus has no effect, leave it disabled and report evidence. Preserve dark maps. No permanent eyes. No changes to the store name, signing, production deployments, analytics endpoints or monetisation.

The proposed chapters and character timings can be revised after playtests. Validate whether waiting until fight 20 for Nap feels too long, whether one starting hero is enough, and whether players recognise Hush without narration. The opening still needs an owner playtest on the actual phone. Future work on more human opponents or robot styles remains separate from the story rollout.
