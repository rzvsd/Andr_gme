# T-384 round 1: code review (correctness only)

Scope: `git diff 0410391..HEAD -- src tests` on claude/project-thread-pmmmkd. Reviewer did not edit project files.
`npm test` (vitest run): 44 files, 1805 tests passed. A throwaway probe test checked kitOf, gainText, normalize idempotency and gotRows. It was deleted afterwards.

## Blocker
None.

## Major
1. src/scenes/TowerScene.js:614-618 (caller that assumed few hearts). The HP pips are `pip = 40 / g.maxHp`, each `pip - 2` wide. From maxHp 20 (15 hearts bought) the width is 0 or less, so the player's HP bar disappears. Negative widths draw as a blob. maxHp can now reach 100: HEARTS_LIMIT 95 (powers.js:79). A friend's link can carry hearts up to 95, and challenge.js:52-54 accepts that, so this is reachable with no grinding.
2. src/config/powers.js:95-101 (powerValue). For a count power (`unit: ""`, nova STAR BURST), the value after the first steps is `Math.round`ed. Steps 4 and 5 both give 8, the same as step 3. Steps 4 and 5 cost 480 and 700 coins and change nothing. The Workshop shows "8 -> 8". The whole endless track adds only 4 stars (12 max), so many later steps are dead buys too. Fix: give count powers whole-number steps (+1 per N steps), or leave them out of the price.

## Minor
3. src/scenes/LevelsScene.js:493. It still prints `+${COINS.flame} PER NEW FLAME` (10). Flames now pay `pay(n, flames*COINS.flame)`, scaled by island and rounded to fives: 1 flame on island 1 pays 15, and 2 flames pay 25. `flameCoins` (progress.js:501) was added for this page but nothing uses it.
4. src/scenes/HallScene.js:220,500. `this.full = isFull(...)` now means "first steps bought". After that, the Hall's side button opens the dress-up tab and reads DRESS UP. The endless upgrades can no longer be reached from the Hall.
5. src/scenes/HallScene.js:480, TowerScene.js:282, MenuScene.js:304, GameOverScene.js:824. These still read `POWERS[id].name` directly. powers.js now supports other hero ids (powerOf/addPowers), and progress.js keeps upgrades for any id. A champion hero id reaching these scenes would throw on `.name`. That cannot happen yet, but the change claims champion support.
6. src/ui/resultParts.js:45-51. When the stars do not leave room (`roomy` false, e.g. ROWS_MAX-1 with a toy row), the medal coins go into the coins row. Its label still says e.g. "COINS FOR TRYING" or "LEVEL 11 COINS". The sum is right, the label is wrong. Separately, `starRows` can still return more rows than asked (up to 3 non-goal rows plus the goals row), so `slice(0, max)` can cut the coins row. That cut predates this change, but the extra medal row makes it more likely.
7. src/config/challenge.js:8 (comment). It says an older build "reads only the digits". An older build also rejects 4-digit links whose steps pass its old caps, e.g. hearts 2 written as "0020", because its stepsMax was prices.length. Such links are unreadable there too. Only the comment is wrong. This build decodes all old links correctly.
8. src/config/progress.js:530. `const before = grantMedals(state)` is never read. Medals earned between matches (e.g. STRONGER after buying steps) are paid silently, and nothing anywhere says so. The spec asks for this, but the player's coins jump with no row.

## Checked, no bug found
- normalizeProgress is idempotent. Medals are granted only when `raw.medals` is not an array. Probe: an old save gave 270 coins and [firstWin, neverGiveUp, champion]; normalizing again gave the same. recordMatch grants each medal once. Medal coins are added after `coinsFrom`, so `to - from` = match lines + new medals. gotRows subtracts them from the coins row and shows them in the medal row, so the rows add up (probe: 80 + 40 = 390 - 270).
- kitOf always returns finite numbers. Steps are clamped to stepsMax, and at 9999: value 12, charge 6 s, speed 1.24, hearts 95. priceAt is finite up to 9998 (about 2e9) and null at the cap. buyUpgrade stops there.
- No loop runs up to stepsMax. The Workshop pips loop to firstSteps. digits() runs at most 3 times. islandCoins loops CHAMPION_EVERY-1 times.
- decodeUpgrades: old 4-digit links decode as before. The dash form needs exactly 4 numbers with no leading zeros, at most 4 digits each, and each at or below stepsMax. An all-single-digit dash form is rejected (one way to write a link). An empty tail is rejected, as before.
- Coins: every match pays, and a ladder win pays at least twice the loss of the same level (old-level win = 2 x lossCoins). A challenge never pays ladder coins, because recordMatch sets level to null for challenges.
- nextThing.upgradeReady: it ends (finite hero list) and offers a further step only after every open hero has all its first steps.
