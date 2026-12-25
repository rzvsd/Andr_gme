# T-384 report: stream C (coins, endless upgrades, medals)

## Try 1
Branch `claude/project-thread-pmmmkd`, from plan commit 0410391 (`main_2` 7537ddc + plan). Owner's ask (2026-12-25):
fighters get coins from every fight, fewer for a loss, more for a win, to improve skills, get awards and grow stronger,
on a ladder that goes on forever.

### What changed
- **Coins (T-381, A-380).** Every match pays. Free duel or challenge: win 15, loss 5. Daily: 40 / 15. Ladder: first win
  30 + 10 a new flame (+60 on a champion), a lost level 10 (20 on a champion level), a beaten level won again 2x its loss
  plus new flames. Ladder pay grows a quarter per island (`islandPay`). A win always pays at least 2x the loss of the same
  match (tested on every kind, levels 1 to 10000). The Result's coins row says what for: COINS FOR TRYING, LEVEL 7 COINS,
  CHAMPION COINS, WIN COINS, DAILY COINS.
- **Endless upgrades (T-382, A-381).** POWER, CHARGE and SPEED go on after their first steps: price 60 + 80s + 20s^2 (480,
  700, 960 ...), gains fade by 0.95 a step toward a ceiling (shield at most 4.8 s, charge at least 6 s, speed at most +24%).
  HEARTS goes on too: one heart a step at 800 x step (hearts decide champion fights, stream L's runs). Saves and links keep
  steps of any size and of any hero id (champions). Links: 4 digits as before, or `12-3-1-10` past 9. Workshop: pips plus
  `+n`, hero LEVEL n; the bubble asks for a further step once every first step is bought.
- **Medals (T-383, A-382).** 12 medals in `src/config/awards.js`, each paid once (20 to 300 coins): FIRST WIN, NEVER GIVE
  UP (10 losses), PERFECT, CHAMPION DOWN, STRONGER, BEST FRIENDS, DAILY HERO, GOAL GETTER, SECRET FINDER, ISLAND HERO,
  LEVEL 50, 100 MATCHES. No streaks. A save from before gets its earned medals once. The Result has a MEDAL row.
  `src/ui/medalShelf.js` paints the shelf for the hall (T-399 places it).

### Proof
- `npm test`: 44 files, 1805 tests pass. `npm run build` passes.
- Stills 844x390: `result-loss.png`, `result-first-win-medal.png`, `workshop-past-first-steps.png`, `medal-shelf.png`
  (script `stills.mjs`).
- Economy table for A-372: `economy.md` (script `economy.mjs`): hit points at the champion with cheapest-step-first
  buying: 5 (island 1), 9 (20), 17 (50), 31 (100).
- Independent review round 1: `round-1-verifier.md` (all checks pass, 1 major), `round-1-code.md` (0 blockers, 2 majors).
  Fixed: medals earned between matches are now named on the next Result; STAR BURST gains a star at each of the first two
  steps after (no dead steps there); folded medal coins say COINS; a broken medal list is never paid again; the Result reads
  a champion's power through `powerOf`. The HP pips are a handoff (below).

### Handoffs (files outside stream C)
- **T-399, `src/scenes/TowerScene.js:614`:** the HP pips are `40 / maxHp - 2` wide and vanish from about 20 hit points;
  players can now have up to 100 (and champions 18+). Draw one bar when maxHp is over 10.
- **T-399, `src/main.js`:** call `addPowers(CHAMPION_POWERS)` (powers.js) at start, before any save loads, so champion
  powers have their names and numbers. `TowerScene.js:282`, `MenuScene.js:304` read `POWERS[id]`: use `powerOf(id)`.
- **Stream B / T-399, `src/scenes/HallScene.js:220,480,500`:** `isFull` now means "every first step bought"; the hall
  then offers DRESS UP only, but steps go on: keep a way to UPGRADES. Read `powerOf(id)`. Place `paintMedalShelf` in the
  hall (A-382 "shown in the hall").
- **Stream L, `src/scenes/LevelsScene.js:493`:** "+10 PER NEW FLAME" should read `flameCoins(n)` (more on later islands).
- **T-399:** re-run A-372 with these tracks (economy.mjs has the coin model).

## Try 2
Round 2 (`round-2-verifier.md`): 1 blocker, 1 major. STAR BURST counted more stars than the match draws (8 star props in
`src/tower/powerMoves.js`), so POWER step 4 and up froze the match; and many of its far steps bought nothing.
Fixed: a power that counts ends at its first steps (`countsPower`, `priceOf(steps, id, hero)` gives null; `powerValue`
never passes the last count, also for a link that says more). Nova's CHARGE, HEARTS and SPEED still go on. New match-world
test in `tests/powers.test.js`: every hero plays its power with steps 4, 40 and 9999 (it fails on the old code).
Comment on broken medal lists corrected. `npm test` 1813 pass, `npm run build` passes.
- **Handoff, stream B (`src/tower/powerMoves.js`):** if Nova should get more stars, make more star props there, then lift
  `countsPower`'s end in powers.js to that number.

## Try 3
Round 3 (`round-3-verifier.md`): 0 blockers, 1 major. B-1 and M-1 fixed (played in the browser with a link of steps
9999-9999-95-9999 as Nova: 8 stars, no error). M-2: the SPEED line ("FASTER +13.2% > +13.7%") ran past its card at
800x360 from step 4. Fixed: when the line would pass the card's padding, the word before the numbers goes and the next
number gets a fit. Browser check of every card line at 800x360, 844x390, 891x411, steps 3, 4, 9, 30, 200:
`card-width.mjs`, `card-width.log` (PASS; the old code fails 9 of 15). Unit test of the same (its stub font is narrow, so
the browser run is the proof). Minors: the far-steps match test now checks the power started; A-381 in the PRD names the
STAR BURST end. m-5 (saves of this unreleased branch with Nova POWER over 3) left as is. Tests 1814 pass, build passes.

## Try 4
Round 4 (`round-4-verifier.md`): clean, zero blockers and majors. 192 browser renders (8 heroes, steps 0 to 9999, three
screens) keep every card line inside. Deferred minors: m-6 the word before the numbers drops on the smallest screen (CHARGE
reads "10 S > 9.8 S"); m-7 the `+N` beside the pips meets a 6-digit price from about step 70 (island 250 or later); m-8 the
checks measure 10 px in, not the 12 px chip padding. T-384 done.
