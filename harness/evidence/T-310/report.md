# T-310 evidence

## Try 1 (2026-12-22)
- `npm test`: 23 files, 830 tests pass (new cases in tests/progress.test.js "challenge a friend" and the result layout cases with CHALLENGE).
- `npm run build`: passes. `npm run lint:design`: 0 findings.
- Browser, 844x390, dev server: opened `/#c=1.spire.fizz.3.flares.31.1011` → Home shows the challenge card (1). PLAY → Spire,
  STALKER Fizz, flare night, banner "CHALLENGE · BEAT IT: WIN 3–0", control hints for a new player. Match ended 3-2 from the
  console → "NOT BEATEN YET · THEIRS 3–1", TRY AGAIN, CHALLENGE top left as a creature card came (2). TRY AGAIN, ended 1-3 →
  CHALLENGE beside MENU (3); it shared `BLIND DUEL · CHALLENGE / LOST 1-3 · SPIRE · VS STALKER FIZZ · FLARE NIGHT / 🟦🟥🟦🟦 /
  Can you beat it? http://localhost:5191/#c=1.spire.fizz.3.flares.13.0100`. Setting that hash on Home opened the card
  again ("They lost 1–3 … Beat it: score 2 or win."). No console errors.
- Not checked: a phone, and a real match played by hand to the end (the score was set from the console).
