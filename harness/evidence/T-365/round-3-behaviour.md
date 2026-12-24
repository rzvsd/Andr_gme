# T-365, round 3, behaviour review

Result: **pass** (0 blockers, 0 majors, 7 minors). Behaviour score **4.7 of 5**.
Reviewed: HEAD 3712fd6 with the uncommitted changes in `src/scenes/MenuScene.js`, `src/ui/lobbyParts.js`,
`src/scenes/LevelsScene.js`, `tests/home.test.js` and `tests/levels.test.js`. The change of the level map came into the
folder while this review ran; everything about the map below was tested with it.

## Findings of round 2, checked again
| Finding | Now |
|---|---|
| After PLAY and a won level the stars do not fly | Fixed. Result, MAP: 27 to 31 stars and 240 to 300 coins count up on the map; Home after it shows 31 and 300 and does not play again |
| Two eyes in the sky when the sheet of a challenge link closes on a cold start | Fixed. Filmed every 17 ms from the touch on LATER: no eyes; the roof is empty for about 0.1 s, then the hero fades in |
| Cold start stops while the hero is first drawn | Open, finding 1 |
| The bubble can say one thing and lead to another | Unchanged, finding 6 |
| The hop after a win plays with REDUCE FLASHING | Unchanged, finding 7 |

## What was checked
In the running game at 844x390 with real touches and keys; matches ended through the match's own finish code with a set score.
- Home: a free duel won and lost, the Daily with its goal (27 to 38), two duels one after the other, a rematch that is left,
  Result, book, Result, MENU, and Escape after one level and after two. The counts only rise, end at the save, and are paid once.
- Map: a level won 3-0 and 3-1, lost 1-3, two levels by NEXT LEVEL and then MAP (27 to 34), a third level started from the
  map, the last gift of the road, a level that is left (no show). All are true and paid once.
- A touch in the show. Home: bubble, hero, PLAY, gear. Map: BACK, PLAY, the arrow, FREE DUEL, stars, coins, a stop.
  Keys: Tab on both. The true values stand at once and the tap still counts.
- A stop of the picture: 0.35, 0.9 and 1.7 s after the first frame on Home, 1.7 s on the map. The show waits and is whole.
- REDUCE FLASHING: no show on either page, true values from the start.
- Refused save (storage full): the old numbers and no show on both pages, and the controls still work.
- A challenge link on a cold start, while Home is open, and at the end of a match: LATER and PLAY both work.
- Every control of Home leads to its place and BACK returns to Home (by way of the hall for the hero page). Three pokes stay on Home.
- `tests/home.test.js`, `tests/levels.test.js`, `tests/tokens.test.js`: 92 of 92 pass. No page error was seen.
- `harness/research/` does not exist. The audits in `harness/evidence/T-360/study/` were used: no action was lost by this package.

## Findings

### Minor
1. **A cold start still stands still for about a second.**
   Where: `src/scenes/versus/versusHeroLayer.js` (first draw of the hero); not a file of this task.
   What: three cold starts of three had a stop of 0.9 to 1.1 s soon after the first frame of Home. In each, one wait for the
   answer to a shader question (`getProgramInfoLog`) took 0.79 to 0.99 s of it. In three returns after a match there was no such
   wait, and the longest gap was 0.21 s. Measured on a busy computer with the development build, so the length does not
   hold for the phone.
   Fix: handoff to T-366 or T-367: turn off the shader error check of the 3D library in the production build, then measure again.
2. **On the map a reached gift rings and vibrates, but nothing is shown.**
   Where: `src/scenes/LevelsScene.js:276`.
   What: the bar of the map has no gift ring. At the moment of the gift the player hears the chime and feels the win
   pattern, and sees only the star count. Section 7 of the brief wants picture, sound and vibration together.
   Fix: a pulse of the star glyph or a small ring round the count at `plan.giftMs`, or no chime there.
3. **On the map stars and coins fly over words.**
   Where: `src/scenes/LevelsScene.js:249` (`drawReward` is drawn last).
   What: coins cross "LEVEL 6" on the ticket when the hero stands on the right; stars cross the tab FREE DUEL when it stands
   on the left (level 11). About 0.3 s each. Home draws its flights behind the bubble so that no word is crossed.
   Fix: draw the flights before the ticket, and flatten the arc of the stars so that they stay under the bar until they land.
4. **When the hero walks on, the coins come out of the place it has left.**
   Where: `src/scenes/LevelsScene.js:271`; `RewardRun.draw` in `src/ui/lobbyParts.js` keeps the first `from`.
   What: with the map opened before the match, the hero walks from stop 5 to stop 6 during the show. The coins start at stop 5
   while it is already half way. The walk also runs on the plain clock, so a stop of the picture skips it but not the show.
   Fix: read the start point when each flight begins, or start the walk after the show; give the walk the clock of the visit.
5. **After a long stop the hero's hop leaves the screen for one frame.**
   Where: `hold` in `src/scenes/MenuScene.js` (it reads the jump before the hero layer steps it).
   What: Home after a win, the picture stops for 0.1 s or more right after the first frame: the next frame shows the roof of
   Dot's house cut by the top of the screen. The layer catches up 0.1 s in one frame, and the jump is held down only from the
   frame after. Without a stop the hop stays inside.
   Fix: read the jump for the limit after the layer has stepped, or let the hop catch up one step per frame.
6. **In the show the bubble can say one thing and lead to another.**
   Where: `drawNext` and `buildControls` in `src/scenes/MenuScene.js`. Read in the code, as in rounds 1 and 2.
   Fix: accept it, or keep the old target until the bubble turns.
7. **The hero still jumps and spins after a win with REDUCE FLASHING.**
   Where: `this.won` in `onEnter`, `src/scenes/MenuScene.js`. Older than this package.
   Fix: decide it in the review of the whole menu.

## Not checked
A real phone, sound and vibration by ear or hand, midnight during the show, the whole test run and the build (the verifier's).
