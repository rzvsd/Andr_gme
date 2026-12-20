# T-210 try 4: fixer notes (after review round 3)

## Major (privacy): the try 3 verify build log
- `try-3-verify-build.log` printed every output file with the absolute scratch folder. That path held the home
  folder and the Windows user name.
- I replaced that prefix with `<scratch>/` in that one log. Nothing else in the log changed.
- A new scan of this folder for the user name, home folder paths, temp folder paths and local IPs finds no hit in any log or
  evidence file. The only hits are the review files, which name the words of the scan, not a path.
- My own build in this try went to a scratch folder. I saved no build log here.

## Minors fixed (owned files only)
- Tuft moss, `creatures.js`: `lumpTop2` is now `tint` too, so all the top lumps carry the kin green.
  The strong-colour rule still passes.
- Poff landing, `creatures.js` and `synthAudio.js`: the new preset `bloop` (a short rising triangle and a soft
  low noise) replaces `squelch`. A Poff landing no longer sounds like a hit on Tuft.
- Bonkle's landing `bong` was the same as Lug's hit. Lug's hit is now the new preset `donk` (a low hollow knock).
  Bonkle keeps `bong`, because its name comes from that sound.
- Knockout voices: Lumbit `buzz` (same as Bonkle) is now the new preset `wilt` (a falling whistle). Poff `hiss`
  (same as Taper) is now the new preset `wheeze` (a long falling breath). No two creatures share a knockout voice.
- The four new presets are in `TEMPLATE.sounds`.
- `tests/audioMusic.test.js`: the landing case now also fails if a landing equals any creature's hit. A new case
  fails if two creatures share a knockout voice.
- `tests/versusHeroLayer.test.js`: the two slow loops over CREATURES are now one case per creature
  (`it.each(CREATURES)`): "paints only the body colour of $id, never its chains" and
  "$id shows the eight moments, and a respawn puts the rig back at rest".

## Checks
- The 4 owned test files: 192 tests pass.
- Full `npx vitest run`: 23 files, 685 tests pass.
- `node harness/evidence/T-210/check.mjs`: 0 failed.
- Build into a scratch folder: pass. `dist/` not touched. The repo has no lint script.
- Voice loudness (loudest 50 ms) in headless Chrome, all 28 presets: -20.5 to -18.5 dB (2.0 dB, inside 3 dB).
  New: bloop -20.1, donk -19.5, wilt -19.5, wheeze -19.0. Noise layers vary by about 0.3 dB per run.
- The dev server on 5187 is stopped. No new picture.

## Handoffs (files T-210 does not own)
1. Docs (DDC 6.5, 6.6, 6.7, 7.5; PRD; TASKS T-210 title): try-3-fixer-notes.md handoff 1, plus the sounds of this
   try: Lug hit `donk`; Lumbit ko `wilt`; Poff land `bloop`, ko `wheeze`; new presets bloop, donk, wilt, wheeze
   in the template list; Tuft `lumpTop2` is tint.
2. Dev page with all 8 and readouts in 8 lanes: try-2-fixer-notes.md item 7.
3. `normalizeProgress` keeps a worn hero that is not earned (src/config/progress.js:204): try-2-fixer-notes.md item 8.
4. Pictures over the cap (20, cap about 15): before the commit, drop dev-page.png, moments-large-lit.png,
   try-1-verify-dev-page.png, try-1-verify-moments-large-lit.png, try-2-verify-dev-page.png and
   try-2-verify-moments-large-lit.png. Keep the try-3-verify set and the try 2 picks.
