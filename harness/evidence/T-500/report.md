# T-500: So Close, faster retry, heartbeat near the end

## Try 1
Razvan, 2026-12-31, on the card "Build the small improvements from the 20 ideas?": "Build the three small ones". No level, robot,
weapon or reward changes. Links are the same (LINK_RULES 14).

- **So Close:** a lost match that was nearly won says so under the title, "So close! One more hit to win." It goes by the last
  round: 1 or 2 hearts of the rivals and no more than half, 1 star, 3 seconds of light, 1 rival of a rush. Else nothing is said.
  "that round" is added when the round would not have won the match. Rules: `src/config/closeMatch.js`.
- **Glim** says "Almost. I saw it." only then. Before, it came by level number (2, 6, 10 ...), after a 0-3 too, which broke the
  plan's rule that he never says anything false.
- **Retry:** TRY AGAIN has an intro of 1 s. Before 1.6 s, or 3 s with a line of the rival, and the boss's entrance again.
- **Heartbeat:** 1.2 s between beats, 0.92 when a side has 2 points, 0.7 when one step can end the match. It holds over a pause.

Checks: tests/closeMatch.test.js; whole suite, then the files of the 5 tests that named the old payload of TRY AGAIN again; build;
design lint; 844x390 in Chromium on levels 3, 10, 11, 15 with a match set near its end (lose page, words, intro, tension, no page
errors). Not checked: the sound by ear, a real phone, a child.

## Try 2
Review finding: two rivals with half a heart each read as "One more hit to win". Hearts are now rounded up per rival. New test failed before the fix, passes after; closeMatch and result files: 174 passed.
