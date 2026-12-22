# T-206 round 1: code review

Result: **pass**. 0 blockers, 0 majors, 6 minors.

What I did: read the diff of every owned file and the new files `voices.js` and `lanternOption.js`. I ran the three owned
test files (341 pass) and the full suite (613 pass, 23 files). I measured the drawn area of the tell marks and the gain
of each preset with two small scripts outside the repo. I did not run the build or a browser: the build result is from
the verifier's log, and the sound levels are from `try-1-verify-browser.log`. I did not listen to the sounds.

## Findings

1. **minor** `tests/audioMusic.test.js:207` (case "all with the same peak gain"), `src/audio/synthAudio.js:400`
   - What: the test adds up the envelope gains only. It does not see `boost`, which is a second gain in the same path.
     With `boost` the sums are 0.26 (`hiss`) to 1.17 (`gutter`), and the test reads 0.40 for all. A preset with a wrong
     `boost` passes, so the test does not guard "one loudness" (DDC 1 rule 2). T-210 adds more presets to this file.
     The real output today is close, not equal: loudest 50 ms from -22.4 dB (`puff`) to -17.7 dB (`creak`).
   - Fix: change the comment to say what is equal (the envelope sum, before `boost`). Bring the presets nearer with
     `boost` and `part`, and put the measured level of each preset under a stated limit, for example 3 dB, in the check.

2. **minor** `src/hero/lantern/voices.js:36` (`spark`)
   - What: the area rule is +/- 10 % (DDC 6.1). The lines of the spark mark overlap near the middle when it is small.
     Area against the plain ring for a step: 0.76 at 0 s, 0.83 at 0.05 s, 0.88 at 0.1 s, 0.93 at 0.2 s. Landing: 0.89
     at 0 s, 0.94 at 0.05 s. Ember and soot are 0.93 or more in every frame. The test sums line length, so it passes.
   - Fix: use ticks that do not cross, and test the drawn area at r = 4 and r = 10.

3. **minor** `src/scenes/TowerScene.js:215`
   - What: on the spire map the bell drops every sound event for 3 s: no ripple, and the bot hears nothing
     (`DESIGN-DIRECTION-MAPS.md`, THE BELL). The new `land` event does not go through that filter. So the player
     hears the rival land while the bell hides it, and the bot has no such help. The sound gives the time, not the place.
     Found by reading the code, not by a run.
   - Fix: do not emit `land` for the rival while the bell is on (`bellT > 0` in the map HUD data).

4. **minor** `src/hero/lantern/creatures.js:157`, `:204` (`sounds` of Lug and Fizz)
   - What: the landing of Fizz is `tink`, the same sound as the shot of Bonkle. In a match of these two, a landing in the
     dark sounds like a shot. Lug uses `bong` for a hit and for a landing. DDC 6.3 and 6.4 ask for a thud and a click,
     but the preset list of DDC 6.7 has neither name.
   - Fix: add the presets `thud` and `click` (and their names in `TEMPLATE.sounds`), or log the shared sounds as a
     decision.

5. **minor** `src/hero/options/buildOptionFighter.js:196`, `:222`, `:281`, `src/hero/options/optionMotion.js:596`
   - What: the old Lantern Folk data was the only user of `ownMat`, `transparent`, `shape: "ring"` and `flicker`. No
     direction that is left uses them, so this change made that code dead. Dev page only.
   - Fix: delete these branches, `groupMats`, and the words in the header comment of `directions.js`.

6. **minor, handoff** `src/hero/lantern/motion.js:635` (not owned)
   - What: Fizz's smoke ring is not finished. `try-1-builder-notes.md` says "the edit is in the handoff", but no file in
     this folder holds the edit.
   - Fix: the orchestrator gives `motion.js` to a later WP. The rubric review (its finding 3) has a proposed edit, which
     is not tested. The builder writes the tried edit into the notes.

## What I checked and found right
- Owned files only. `menuLayout.test.js` and `src/ui/lanternCard.js` are T-213's.
- New parameters have defaults: `play(name, wait = 0)`, `limitLight(material, cap = ...)`. Old sounds ignore `wait`.
- The payload without a voice, or with an old hero, keeps the old sounds and the plain ripple.
- A knockout sends `ko` and not `hit`, so the two voices never play for one shot.
- `bodyCap` is one uniform object per rig. The program is shared and the value is not. The replay sets it back to full,
  and the next tick sets the dark level again.
- The own face rule also holds with every paint: 0.6 x the face against 0.3 x the body is above 1.5.
- The posts of Lug stay inside the width of its box (0.545 against 0.55 u). No code names the two removed parts of Bonkle.
- The old directions keep their own pair rule in the dev page readout.
- There is no lint script in this repo. No raw colours outside the creature data.
- No user name, home path or local network address in the evidence files. The only address is 127.0.0.1. 12 pictures.
