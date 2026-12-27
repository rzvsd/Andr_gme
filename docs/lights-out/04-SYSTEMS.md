# Manual evolution and progression

Play → read the next danger → earn a memory → choose a build → try it immediately → light a room. Mastery belongs to a hero. Seals belong to the save. Equipment choices belong to the player. Keep classic modes unchanged.

| Tier | Hero campaign wins | Distinct island clears | Part slots |
|---|---:|---:|---:|
| Baby | 0 | 0 | 0 |
| Signature | 3 | 1 | 1 |
| Mega | 15 | 3 | 2 |
| Cosmic | 45 | 6 | 3 |

Both thresholds must be met. Count a completed replay win once per distinct attempt. Count one seal per island even for champion pairs. Never spend seals. Show a silhouette, both counters and a next-action hint. Pick an unused part and tap Confirm once per tier. No automatic evolution on a win, reload or recruit. Keep tier and appearance independent forever. Free fitting and swaps outside a fight. Playable Baby appearance at Cosmic power. Offer a temporary starter part on new recruits until Signature. Avoid wiping inherited upgrade steps.

## Four choices, three slots maximum
- Guard adds one starting and maximum heart after normal bonuses. Gulp’s ring thickens. Nap holds a padded pillow. With four base hearts and single-heart hits you now survive hit four.
- Focus adds 0.25 heart damage to the first qualifying aimed hit per fight, once only. Use existing aimed-hit detection. Keep base reload at three seconds and preserve the existing QUICK reward. Do not award extra star or light points.
- Grip reduces ice slide and wind drift by 25%. Never affect normal jump reach. Warn on unrelated maps. Test required jumps with and without Grip.
- Reserve heals one heart once per fight on the player’s first opponent knockout, capped at maximum. Trigger only if a fight continues. Show a spent indicator. Reset on a new match.
- Guard + Focus + Reserve for pair fights. Focus + Grip + Reserve for Ice Peak rematches. The four parts are available from the first evolution. Show their effect before confirmation. The player can refuse. Prevent duplicate stacking. Appearance toys grant no new bonus.

## Difficulty and safeguards
Keep coins, permanent upgrades, nine weapons, map pickups and existing catch-up. Inspect heroStrength.js, powers.js, armPower.js and championGate.js at the current tip. Do not double-count existing design hearts. In Story only, base champion readiness on actual equipment and island targets. Remove extra champion hearts based on unspent wallet balance. Never secretly increase bot health in response to fitting a part. Preserve classic gate and old challenge links. Keep local versus on mirrored stats. Story links stay disabled until versioned loadouts round-trip.

Show a reason to customise. “You landed the first aimed hit. Try Focus for a stronger opening.” Only use recorded events. Otherwise give a map tip. After three losses offer a free single-attempt trial part, including a temporary extra slot for Baby, capped at three and never persisted as ownership. Preserve existing difficulty relief. Verify meaningful late-game benefit without a mandatory purchase, endless grind or forced wardrobe change. Checkpoint targets in 06-REVIEW.md are hypotheses.

## Home and collection
Sparks are the album. Completed distinct island memories equal seals. Coins remain the only spendable currency. One room per family, still artwork first. At 1, 3 and 6 own-chapter memories reveal the room, activate the prop, then invite the rival. At chapter end install the lens. Pilot lights a shared elevator window. Prologue and final chapters restore the shared lighthouse. Keep first-clear flags separate from replayable story cards.

Later optional ambient interactions: Gulp raids the fridge, Nap sleeps through Zip’s race, Clunk serves Thorn tea. Preserve the earlier five-step Kitchen idea as optional decoration tiers at family mastery 1/5/10/20/50: cave, kitchen, fridge, secret lab, pet black hole, floating fortress including the starting cave. Use repeatable family wins for that future track, not scarce island seals. Keep daily gifts, weekly event, medals, champion costumes and home world editor. No paid power, advertising or required accounts.

## Map direction
Preserve the existing map generator, world/shape/rule constraints, seed and movement validation. Tower → Ice Peak → Moon Hop → Bouncy Wood → Sunken Ship → Gear Works → Spooky Manor → Lava Temple → Cake Town → Windy Isles → Neon Arcade. Themes are narrative overlays. Keep adjacent-rule variety. Optional later props: Voids use refrigerator portals and low gravity, Dreamers use mattresses, curtains and silent floors, Embers use rising lava and crumbling pillars, Bolts use conveyors and electrical switches, Sprouts use vines and snapping flowers, Royals use mirrors and rotating gold platforms. Prototype each rule alone before adding to generation. No extra physics in the pilot.
