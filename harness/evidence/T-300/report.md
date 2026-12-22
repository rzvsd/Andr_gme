## Try 1 (2026-12-22): pass
- `npm test`: 23 files, 782 tests pass (`test.log`). `npm run build` passes and `dist/` holds no landing file. `npm run build:site` passes.
- `node harness/evidence/T-300/check.mjs <folder with playwright-core>` against `vite preview` on port 5192: ALL PASS (`check.log`). A `scroll-padding-top` line and a search meta tag were added after this run.
- An earlier run failed on "images load" and one page timeout. The check opened many WebGL pages at once and waited 0.6 s. It now runs three at a time and waits for the images; the likely cause is load, not proven.
- Full-page captures can show empty picture frames. Normal scrolling at 390x844 shows the pictures (looked at Tuft, Lumbit, Poff, Glint, Tower, Depot, Spire).
- Not tested: a real phone, a real screen reader, Safari and Firefox.
- Design review: `harness/design/landing-page-review.md`.
