# T-301 Landing page online
## Try 1 (2026-12-22)
- Owner said yes to a public address on 2026-12-22.
- `npm test`: 23 files, 830 tests pass. `npm run build` and `npm run build:site` pass.
- Live check: after the first deployment (Try 2).
## Try 2 (2026-12-22): live site
PR 10 merged, first deployment succeeded. `node harness/evidence/T-301/live.mjs <tools> https://rzvsd.github.io/Andr_gme/` in desktop Chrome with phone-size screens:
```
pass privacy: no errors 
pass privacy: no requests to other sites 
pass home: no errors 
pass home: no requests to other sites 
pass privacy: current text
pass home: preview picture loads
pass home: Play now opens the game
pass game: no errors 
pass game: no requests to other sites 
pass challenge: no errors 
pass challenge: no requests to other sites 
ALL PASS
```
Not checked: a real phone, Safari, Firefox.
