# T-216 phone run (owner-assisted)

The owner does this run on his own phone. It closes A-65 and rubric item C20 (DDC 9), and the owner's calls on Q-2,
BUG-044, BUG-045 and the bot strength. It takes about 25 minutes. Agents prepared it; no agent reaches the phone.

What the browser already showed (headless Chrome, software WebGL, so slow numbers): `probe.json`, `try-1-browser.log`.
Those numbers are relative only. The phone is the real gate.

## 1. Build and install (about 5 minutes)

Run these from the repo root, on the branch that holds T-216:

1. `npm run build`
2. `npx cap sync android`
3. `cd android` then `./gradlew assembleDebug`
4. Connect the phone (USB or wireless adb), then `adb install -r app/build/outputs/apk/debug/app-debug.apk`

A debug APK is enough: it holds the same production web build as a release APK. A signed release build stays the
owner's job (AGENTS.md, Secrets).

Phone setup before you play:
- Display: motion smoothness at 120 Hz (adaptive), so the 120 Hz picture is tested.
- Power saving off. Brightness at full for the first match, low for the last one.
- Settings in the game: reduceFlashing OFF for matches 1 and 2. Turn it ON for match 3 if the Settings screen shows it
  (the Home and Settings branch adds the switch; this branch only keeps the saved value).

## 2. FPS overlay

- Three taps in the top-left corner (the first 90 x 90 px) within 1.2 s turn the overlay on or off. It shows the
  current, average and worst fps. Each toggle resets the numbers.
- Turn it on in the match, after the intro, while you stand still: in the match that corner is inside the move stick
  zone, so taps there can move your creature. Then the average holds only match frames.
- If the overlay already shows when the match starts, triple tap twice (off, then on) to reset the numbers.
- With the overlay on, one `[FPS]` line goes to the log every 30 s: `adb logcat | grep "\[FPS\]"` shows it
  (current, avg, worst, scene).

## 3. The matches (3 or more, about 12 minutes)

Play each match to its end (first to 3). Two creatures are in every match: yours and the bot's.

| Match | Map | Your creature | What to note |
|---|---|---|---|
| 1 | TOWER | Bonkle or Lug | average fps at the end; any stutter |
| 2 | DEPOT (or TOWER if it is locked) | Fizz or Taper | average fps; the jump feel (Q-2) |
| 3 | SPIRE (or the map you have) | a creature with its glow-up ON (Locker, GLOW-UP switch), Lug or Glint if you have them | average fps; is the glow-up visible at match size? |

Pass for A-65: the average is 55 fps or more in every match. Write the worst value too.

## 4. What to judge while you play

1. **Q-2, the faster fall.** A jump now falls faster than it rises (fall 42, rise 30). Does the jump feel good? Answer
   "keep" or "back to 30".
2. **Bot strength.** Since T-200 the bot hits more often: about 3.2 to 4.0 hits a minute at ROOKIE, 4.9 to 7.3 at
   LEGEND. Play ROOKIE first (a fresh save starts there; each win moves the bot one rank up, 2 losses one rank down).
   Is ROOKIE fair for a new player? Is the top rank you reach too hard, right, or too easy?
3. **BUG-044.** Stand on a single crate and shoot a rival on the floor: the level shot flies over it. A rival on the
   floor can hit you. Answer "accept" (a crate top is a lookout) or "change" (crate or muzzle height).
4. **BUG-045.** BOOMER: its top pellet clears a single crate and hits a rival 3 units behind it. Answer "accept"
   (BOOMER beats low cover) or "change" (a lower spread).
5. **Faint glow-ups.** Lug's and Glint's glow-ups are faint at match size (`match-glint-glowup-near.png` shows Glint
   from close by). Can you see the glow-up in a match? Answer "fine" or "too faint".
6. **120 Hz picture.** In a match the camera, the bullets and the creatures should move every frame, with no judder
   and no double image. Answer "smooth" or describe what jumps.
7. **One early hitch.** In the browser probe one frame on TOWER and DEPOT took about 5 s in software WebGL
   (`probe.json`, `slowFrames`, frame 47). The cause: the first landing dust of a creature. Its program was compiled
   at match start, but software WebGL builds the pipeline only at the first draw. The fix in try 2: the match draws
   its scene once at match start, offscreen, with every hidden part shown. After the fix the probe shows no slow frame
   and no first use of a program in play. Watch the first landing in match 1: is there one visible stop? Answer
   "none" or "a stop of about ... s".

## 5. Screens to time (about 5 minutes)

Use Chrome on the PC: open `chrome://inspect`, pick the game's WebView, then the Performance panel. Press record,
do the step, stop, and read the longest frames (the red marks on the Frames row). Write the longest frame in ms.

| Step | What to do | What to time | Target |
|---|---|---|---|
| A | Win a match that gives a new card | the Result screen's first 10 frames, and the card moment (each card still is made in its own frame) | no frame over about 50 ms |
| B | On the Result screen, tap the big card when the moment ends | the first frames of the Lantern Book at that card | no frame over about 50 ms |
| C | In the Lantern Book, open the MOMENTS tab | the first frames of the full page (one new card still a frame; about 230 ms each in software WebGL) | no frame over about 50 ms |
| D | Open one card in the book | the frame that makes its still | no frame over about 50 ms |

If a step goes over 50 ms, note it. The fix is to spread the work over more frames (a follow-up task, not a defect of
this run).

Also look, without timing:
- At the end of the Result card moment with a guest creature (one you met but do not own): its glass is empty for a
  moment. Is that fine, or does it look broken?
- A fast double tap on the big Result card skips the moment and does NOT open the book. A tap a moment later opens it.

## 6. Results (the owner fills this in)

| Item | Result |
|---|---|
| Match 1 average / worst fps | |
| Match 2 average / worst fps | |
| Match 3 average / worst fps | |
| A-65 (55 fps or more average) | pass / fail |
| Q-2 | keep / back to 30 |
| Bot strength | |
| BUG-044 | accept / change |
| BUG-045 | accept / change |
| Faint glow-ups (Lug, Glint) | fine / too faint |
| 120 Hz picture | smooth / what jumps |
| Early hitch in match 1 | none / about ... s |
| Step A longest frame (ms) | |
| Step B longest frame (ms) | |
| Step C longest frame (ms) | |
| Step D longest frame (ms) | |
| Guest's empty glass | fine / looks broken |
