## Principles

[S] = seen only in a search summary, page not opened; treat as a convention, not a verified figure.

1. **Springs answer the finger.** Press sinks at once; release overshoots and settles. A spring pressed again mid-motion "doesn't miss a beat", so fast taps never look broken. Example tuning: damping 0.75, frequency 5 (damping 1 = no overshoot). Material springs: damping 0.9, stiffness 700 default, 1400 fast. Squash keeps volume: wider as it gets shorter. Press 0.95–0.98 in under 100 ms; release 150–300 ms, overshoot 1.02–1.03 [S].
https://gamedeveloper.com/game-platforms/instant-game-feel---springs-explained · https://github.com/material-components/material-components-android/blob/master/docs/theming/Motion.md

2. **One touch = picture, sound and vibration together.** Android: design all three as one; out of sync, the phone feels "broken". Press stronger than release. A click lasts 10–20 ms; motors ring 20–50 ms longer, so "buzzy haptics or no haptics: choose no haptics". Frequent events subtle, rare ones stronger.
https://developer.android.com/develop/ui/views/haptics/haptics-principles

3. **A short brand moment, then a finished lobby.** Android cites research that an animated logo makes start-up feel shorter. At most 1000 ms, start delay at most 166 ms, skippable once ready, exit example 200 ms; never reveal a half-built screen; never on a hot return.
https://developer.android.com/develop/ui/views/launch/splash-screen

4. **Arrival follows one path.** Things appear in reading order along one focal path, overlapping, never all at once; one element leads; nothing shifts afterwards. Gap at most 20 ms (Material); 30–80 ms for groups [S]. The eye is led to PLAY instead of scanning a dashboard.
https://m1.material.io/motion/choreography.html

5. **Arrive soft, leave fast.** Enter 225 ms decelerating (0,0,0.2,1); leave 195 ms accelerating (0.4,0,1,1); normal 300 ms, full screen 375 ms; over 400 ms "may feel too slow". Newer curves: decelerate (0.05,0.7,0.1,1), accelerate (0.3,0,0.8,0.15).
https://m1.material.io/motion/duration-easing.html

6. **Travel shows how screens relate.** The tapped thing grows into its screen (container transform): 300 ms in, 250 ms back. Sibling or next step: shared axis, 300 ms. Unrelated: fade through, 300 ms. Dialog: fade 150 ms in, 75 ms out. Back mirrors forward, so the player learns the map.
Motion.md (above) · https://developer.apple.com/design/human-interface-guidelines/motion

7. **The menu is a place, not a panel.** Hearthstone's team: "our game is UI"; a physical box with trays made packs and keys feel valuable. Strong lobbies keep the hero in open space, navigation fixed, and use popups so the previous place stays visible. [S]
https://gdcvault.com/play/1022036/Hearthstone-How-to-Create-an · https://discover.therookies.co/2020/02/24/game-design-ux-best-practices-detailed-breakdown-of-clash-royale/

8. **Idle life: few, slow, purposeful.** "Every animation needs a purpose"; a button bouncing for two seconds is noise; one gentle pulse on the one main action [S]. Apple (written for headsets): avoid sustained swaying near 0.2 Hz, keep amplitude low. No source gave a shine interval: every 6–8 s, paused while touched (my judgment).
https://www.designer-daily.com/micro-animations-that-keep-users-playing-lessons-from-gaming-ui-212365 · Apple motion page (above)

9. **The number changes when the coin lands.** Spark at 0 ms, value about 80 ms later; coins arc on curves with random scatter and staggered starts; the counter bumps on each landing; the next step waits for the last coin; count-up starts after the heading settles [S]. Unsourced: flight 400–700 ms, stars 150–250 ms apart (my judgment).
https://dev.to/patilrb/the-reward-moment-is-the-product-43h6 · https://sstyles93.github.io/blogs/mmgs_bezier · https://defold.com/tutorials/level-complete

10. **Never make the player wait.** Apple: let people cancel motion, above all motion seen repeatedly; feedback brief and precise; steady 30–60 fps.
Apple motion page (above)

11. **Less motion is not no motion.** Triggers: scaling, spinning, parallax, multi-axis or multi-speed movement, endless loops. Replace with dissolve, highlight fade or colour shift; stop decorative loops; keep changes that carry meaning.
https://developer.apple.com/help/app-store-connect/manage-app-accessibility/reduced-motion-evaluation-criteria

## Patterns we can build with code-painted art

Numbers here are my judgment unless they repeat a principle.

1. **Door zoom.** The tapped tile's cached picture grows to full screen (300 ms, decelerate). The hero canvas lies above, so it fades out in the first 90 ms; the place's details fade in behind. Back: 250 ms shrink into the tile. Calm: 150 ms fade.
2. **Spring kit.** One spring per pressable in kitPress: sink to 0.96 with 2 % widening, release to 1.03, settle. Click sound pitched by key rank; 10–20 ms vibration on press only.
3. **Lobby arrival, about 600 ms.** World, hero drops with a squash, top bar, doors cascading 30–40 ms apart, PLAY last with overshoot. Touch live from the first frame.
4. **Brand moment.** Logo drawn by strokes, at most 1000 ms, tap to skip, 200 ms opening into the world.
5. **Living world.** Three painted layers drifting at different speeds, a light sweep, hero breathing, one shine across PLAY. All stop under calm().
6. **Coin flight.** 5–8 coins on curved paths, 40–60 ms apart; counter ticks and bumps per landing.
7. **Sheet over the place.** Veil 150 ms in, 75 ms out; panel scales from the tapped control; the place stays visible.
8. **Menu map.** Each place has a fixed direction from Home; going and returning mirror.

## Traps

- Everything moving at once, or several things shining: no focal point, reads cheap and busy.
- Bounce on every element, overshoot above about 5 %, long wobble: childish (my judgment).
- Transitions over 400 ms, input blocked during arrival, the logo on every return: slow by the tenth visit.
- Loops that never rest; idle motion at the screen edges.
- Long buzzing vibration; sound or vibration late to the picture.
- Counter jumps before the coins arrive; layout shifts after arrival.
- Reduced motion that removes all feedback.

Not confirmed: "Juice it or lose it" and Material's transition-pattern page could not be read; no studio source gave lobby timings.