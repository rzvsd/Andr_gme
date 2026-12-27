# Review round 1: T-486, T-487, T-488 (LIGHTS OUT story screens, step 1C)

Reviewer: independent reviewer agent. Branch claude/project-thread-ztd9y6, commit cfd8111. I changed no project file;
this file is the only thing I wrote.

## Verdict: REVISE

Two major issues are open: the memory card fades its hero in by ramping the rig dim, which DESIGN.md forbids, and the
REDUCE FLASHING intro cuts to black at every beat instead of cross-fading. Everything else works. The remaining points
are minor.

## Checks I ran
- `npx vitest run tests/storyScreens.test.js`: pass, 24 of 24.
- `npm test`: pass, 66 files, 2169 tests.
- `npm run build`: pass. Only the usual warning that a chunk is larger than 500 kB.
- `node scripts/design-lint.mjs` on the three scenes and storyParts.js: 0 findings.
- Scope: commit cfd8111 adds only the 11 new files. No existing file was edited and the working tree is clean. No
  generated folder, secret or owner-only file was touched. story-lab.html follows the pattern of hero-lab.html and is
  not built, because vite builds index.html only.

## What works
- Scene contract. Every scene has onEnter, onExit, update(dt), render(ctx, alpha, game), and onResize from ScreenBase.
  Key handlers are created once in the constructor, added in onEnter and removed in onExit, so they do not leak and
  are never added twice.
- Double navigation. The intro has its own `left` guard. On the card and on the form screen, Game.travel lets only the
  first queued travel go. A fade switches at once, and onExit clears the press that is still waiting. So a CONTINUE
  followed quickly by Back moves only once.
- Back. Android Back and Escape (platform/back.js calls onBack) skip the intro and continue the card, and on the form
  screen they go to `back`. Back always does something.
- Intro (T-486). Four beats of 3 s each, in the story order. Captions are always on. The crack starts at 1.6 s, the
  hand comes at 3 s, the crunch is at 4.6 s, black is at 5.2 s. Then "GULP!" / "It was already broken!", then the grin
  draws itself and flies to where SHOOT stands, ending as a ring. SKIP (122x56, inside x 718..840), Enter, Space and
  Back skip it. It ends by itself at 12 s and keeps nothing in the save, so it can be replayed. Without REDUCE
  FLASHING there is one soft white frame (peak alpha 0.55, 300 ms). Counted with the blackout 600 ms later, that is 3
  light changes in about one second, which is exactly the limit. With REDUCE FLASHING there is no flash, no shake and
  no flight.
- Cards and lines (T-487). Card 10: bite mark in the clock, Gulp says "Okay. That part looks bad.", GULP JOINS YOU.
  Card 20: the lens was already cracked before the bite, Nap says "I was awake. Don't tell anyone.", NAP JOINS YOU, and
  a shadow with two eyes plus "Something moved in the shadow..." as the first hint of the villain. All of this matches
  03-STORY.md. There are 20 short English lines after a win, adapted from 08-FIRST-20.md for ages 8 to 12.
  drawStoryLine fades in after 600 ms, and at once with REDUCE FLASHING. CONTINUE is the only primary and ends at
  840,384.
- Form screen (T-488). formView opens form 4 only with 8 wins AND a beaten champion, or when the logic sends
  `open: true`. A locked form 4 is never shown in use (form 4 falls back to 1). The player chooses with a tap or with
  the main key, and can go back to BABY at any time. A locked tap shakes and plays the lock sound. NOT SAVED shows
  when choose() returns false, and the screen reads the state back. The touch rects follow the 48/56/10 rule: the
  stages are 16 apart, the gap from a stage to the key is 14, and the key ends at 840,384. There is one primary. The
  screen names "+1 HEART · STRONGER POWER" and applies nothing, as asked.
- Tokens. No hex colour in the scenes. The story colours are in the new src/theme/storyTokens.js, because tokens.js
  could not be edited in this step. Folding them into tokens.js is listed in the hooks.

## Issues

### Major
1. The memory card fades its hero in by ramping the rig dim. In StoryCardScene.js, render, about line 116, the hero
   gets `dim: s.quote`, which goes from 0 to 1 over 300 ms. DESIGN.md says: "To fade a menu fighter in or out, set
   the scene's heroFade. Never ramp the rig dim." MenuScene.js:529 gives the reason: the meshes share materials, so a
   dim ramp can leave the rig black. The cause is that the fade was put on the rig instead of on the fighter canvas.
2. With REDUCE FLASHING the intro does not cross-fade. It goes black at every beat. In storyFlow.js introAt, the
   reduce branch gives `fade: ramp(t, beat*beatMs, stillFadeMs)`. StoryIntroScene.drawStage paints only the current
   beat at alpha `fade` over the bg colour. So at 3 s, 6 s and 9 s the full picture cuts to black, then fades in over
   400 ms. That is a sudden light change in the mode meant to be the calm one, and it is not what the code comments,
   the report and the hooks promise ("four still cards that cross-fade"). The test at tests/storyScreens.test.js:58
   even checks for that black frame (`fade` is 0 at 3000 ms).

### Minor
3. The form screen has no full menu frame. FormScene.js render draws its own BACK and title, but no stars, no coins
   and no HOME tool. lobby.md section 2 says the frame is the same on every menu page and has HOME at depth 2. The
   cause: frameControls() needs `story_form` in nav.js, and the joining step owns that file. hooks.md does not say
   this has to be done.
4. Without a source, a choice is shown as saved when it is not. In FormScene.js choose, about line 128, with no
   setFormSource the choice lives only in memory, yet the screen plays the upgrade sound, cheers and shows no NOT
   SAVED. This is fine for the lab, but if T-489 forgets the plug, a child's choice is lost without a word.
5. The cheer trusts the return value of choose(), not the state read back. In FormScene.js choose, the line
   `kept = source.choose(...) !== false` decides the cheer and the sound. If choose() returns true but read() shows the
   old form, the hero cheers for a form that is not in use. Use `kept && this.view.form === form`, as lobby.md 4 says
   ("shows what the phone keeps").
6. If source.read() throws, the screen crashes. FormScene.read is called from onEnter without a guard, so a throw
   there stops the scene from opening. Fall back to the payload state and show NOT SAVED.
7. Without `play`, the locked main key lies. FormScene.pressMain: when `play` is missing, WIN 3 MORE takes the player
   back to the hall. hooks.md item 6 says to pass `play`, but the screen could show the key only when `play` exists, or
   say so in the hooks.
8. Gaps in the tests:
   - The intro test is named "SKIP, Back, Enter...", but it never sends Enter.
   - No test removes the keydown listener on onExit.
   - No test renders with REDUCE FLASHING to show that no impact colour is painted.
   - No test checks the card hero fade (issue 1).
   - No test covers the case where choose() returns true but the read-back disagrees (issue 5).
   - The flash test counts flash starts only, not all the light changes in one second (flash plus blackout).
9. Old screenshots. harness/evidence/T-488/form-gulp-locked-844x390.jpg shows the old title "FORMS · GULP".
   form-nap-cosmic-in-use-844x390.jpg shows the "COSMIC: +1 HEART" line under the name while form 4 is open, which the
   current code hides. There are no REDUCE FLASHING pictures of the intro or of a card.
10. hooks.md is close, but it should add:
    - (a) T-489 must use frameControls/drawFrame on story_form once nav.js knows the name (issue 3).
    - (b) The match must use the same effective form as formView (form 4 only while it is open), so the screen and the
      match never disagree.
    - (c) setFormSource is required before the screen can be reached (issue 4), and what read() and choose() may throw.
    - (d) The story logic records "intro seen" and "card shown", and these screens keep nothing.
11. The crunch has no caption. Beat 1 says "Then something took a bite.", and the crunch sound has no words. "Captioned"
    may want a sound caption such as "CRUNCH!". The owner decides.
12. The main key of the locked form screen vibrates "medium". It opens the map, not a match, so set `haptic: "none"`,
    as the USE key already does.

## Not verified
- The owner's phone: how the intro feels, whether it is readable, and whether the hand reads as a hand.
- The owner's eye on the mockups and screenshots.
- On a device: whether the grin's flight lines up with the real SHOOT key.
- In the live game: the echo guard between the Result key and CONTINUE, which sit in the same place. It exists in
  Game.isEcho, but it cannot be checked until T-489 joins the screens.

## Revision plan (ordered)
1. StoryCardScene.js: give the hero `dim: 1` and fade it with `this.heroFade = s.quote` (reset to 1 in setUp). Keep
   `s.quote > 0` as the condition for drawing the hero.
2. storyFlow.js plus StoryIntroScene.js: make the REDUCE FLASHING intro a real cross-fade. Return the previous beat
   (`from`), draw it at alpha 1 - fade under the current beat, so the screen never cuts to black. Update the test so
   that no reduce frame between beats is empty.
3. FormScene.js choose: cheer and play the sound only when `kept && this.view.form === form`, and show NOT SAVED when
   the read-back differs. Guard source.read and source.choose with try/catch: fall back to the payload state and show
   NOT SAVED.
4. FormScene.js: give the locked main key `haptic: "none"`. When there is no `play`, show the locked key as a plain
   counter, or document that `play` is required.
5. tests/storyScreens.test.js: add tests for Enter on the intro and the card, for listener removal on onExit (count
   add and remove on a window stub), for a REDUCE render that never paints COLORS.impact, for the read-back mismatch,
   and for the card hero fade.
6. hooks.md: add items 10a to 10d.
7. Retake form-gulp-locked and form-nap-cosmic-in-use from the current code, and add one REDUCE FLASHING frame of
   the intro and one of a card.
