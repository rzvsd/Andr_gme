## Principles
"(snippet)" = seen only in a search summary, page not opened. No source gave screen-share sizes or element counts; those are (my judgment). No usable UI source turned up for runners and party games (Subway Surfers, Stumble Guys, Fall Guys, Candy Crush); claims about them are (my judgment).

1. **One dominant verb.** Menus may hold news, events and stores, but Play/Battle must be "the most dominant" element. Brawl Stars: one big bright-yellow button; Clash Royale: Battle is the hub's central action; Royal Match: a single Play button that also advances every live event. Why: nothing stands between player and fun; regulars tap without reading. Minimum target 44x44 pt. Play about 20-25 % of width, bottom-right under the thumb (my judgment). [Apple 2017](https://developer.apple.com/videos/play/wwdc2017/811) · [Pratt](https://ixd.prattsi.org/2025/02/design-critique-brawl-stars/) · [GameGrin](https://www.gamegrin.com/articles/what-can-online-apps-learn-from-clash-royales-user-interface) · [Funovus, snippet](https://funovus.com/blogs/royal-match-dominates-match-3-what-can-all-designers-learn)

2. **The hero owns a light centre.** Brawl Stars shows the chosen brawler in the centre with rank and trophies; lesser actions go to the sides, grouped by theme. Why: the hero is what the player owns; an uncluttered centre reads in one glance. Staging: hero 55-70 % of screen height, three-quarter pose turned toward Play, on ground with a contact shadow, lit warmer than the world (my judgment). [Samurai Gamers, snippet](https://samurai-gamers.com/brawl-stars/main-menu-guide/) · [Medium, snippet](https://medium.com/swlh/brawl-stars-what-makes-it-great-3861dfb169fb)

3. **Edges hold grouped chrome.** Supercell's Clash of Clans revamp: "the right buttons in the right place", "almost nothing was actually removed"; Battle and Build mirrored in the bottom corners; each control sits where it is used; only spendable currencies shown. Why: stable places build muscle memory. About 8-12 visible tappables: one primary, two or three secondary, the rest small icons (my judgment). [Supercell](https://supercell.com/en/games/clashofclans/blog/news/weve-revamped-the-clash-of-clans-user-interface/) · [Apple 2017](https://developer.apple.com/videos/play/wwdc2017/811)

4. **The world stays visible.** Supercell keeps the village visible behind menus; Apple wants the first screen in the game's own style, edge to edge. Why: a place, not a page. World plus hero at least half the pixels (my judgment). Same two sources.

5. **Progress is a road with the next step in sight.** Clash Royale: Trophy Road as a map of milestones; chest slots with visible timers build anticipation. Why: the next reward is the reason to press Play again. [GameGrin](https://www.gamegrin.com/articles/what-can-online-apps-learn-from-clash-royales-user-interface)

6. **Events arrive one at a time, in a tray.** Royal Match introduces events singly, one home icon each; Brawl Stars dresses events in their own art; Clash of Clans pins an event tray and shows some icons only when relevant. Why: novelty without relearning. [Playbook, snippet](https://mechanics-playbook-next.pages.dev/case-studies/royal-match/) · Pratt · Supercell (above)

7. **Two screens to play; details one tap away.** Apple praises "only two screens before you're in and playing". Clash Royale: collection, shop, social one tap from home, no hidden submenus. Brawl Stars critique: tapping the hero on Home should open that hero. Apple 2017 · GameGrin · Pratt (above)

8. **Motion budget.** Mobile transition ~300 ms, full-screen ~375, entering 225, leaving 195; above 400 feels slow. NN/g: feedback ~100 ms, screen change 200-300, ceiling 500, entrances longer than exits. Arrive on cubic-bezier(0,0,0.2,1), leave on (0.4,0,1,1). Why: fast start feels responsive, soft landing feels elegant. [Material](https://m1.material.io/motion/duration-easing.html) · [NN/g](https://www.nngroup.com/articles/animation-duration/)

9. **Overshoot is seasoning.** Apple: bounce 0 is the versatile default; 0.15 "a little more brisk"; 0.3 "noticeable bounciness"; above ~0.4 "too exaggerated for a UI element"; example durations 0.4-0.6 s. Springs keep velocity continuous, so interrupted motion never jerks. Why: playful, not toy-like. [Apple 2023](https://developer.apple.com/videos/play/wwdc2023/10158/)

10. **Staggered arrival.** Items never appear all at once: at most 20 ms apart, whole sequence within 500 ms. Why: the eye is led world, hero, Play, chrome (order: my judgment). [Material, snippet](https://m1.material.io/motion/choreography.html) · [Carbon, snippet](https://carbondesignsystem.com/elements/motion/choreography/)

11. **Frequency rule.** The more often an animation is seen, the shorter and subtler it must be. Brand moment once per cold start; reveal Skip on tap. NN/g · Apple 2017 (above)

12. **Honest states.** Normal, pressed, disabled; show locked things disabled, not hidden: it "lets people know the control's location". Apple 2017 (above)

## Patterns we can build with code-painted art
Numbers come from principles 8-10; composition is (my judgment).
1. **Stage, not grid:** hero on a painted ground disc with contact shadow and warm light pool (2D, under the hero canvas); world in three parallax layers drifting a few pixels.
2. **Play key with mode chip:** one big key bottom-right carrying the current mode; the six equal tiles become a small icon rail and corners.
3. **Cold-start arrival:** brand mark once, world fades 300 ms, hero lands by CSS transform with bounce 0.2-0.3, Play scales in at 0.15, chrome staggered 20 ms. Warm return: 225 ms. Input live from frame one.
4. **Travelling doors:** the tapped tile grows into the place in 300-375 ms deceleration while the hero canvas slides and scales in the same move; back reverses in ~200 ms. No black.
5. **Squishy press:** down in ~100 ms to 94 % with squash, release on a 0.25-bounce spring, one synthesized sound family pitched by importance, a short haptic tick. calm(): plain fade.
6. **Next-goal strip** beside the hero; coins fly into a counter that counts up.
7. **One event slot** that rotates (daily challenge, friend challenge) and vanishes when empty.
8. **Hero is a door:** tap the hero for the hall; it squishes and looks at the finger.

## Traps
- **Cheap:** equal-weight tile grids, several accents competing with Play, text pills, a hero floating without ground or shadow (my judgment).
- **Busy:** "featuritis", every feature adding a home button (Pratt); badges everywhere and stacked launch popups (my judgment).
- **Childish:** bounce above 0.4 (Apple 2023); everything wobbling at once, pulsing on more than the one primary key (my judgment).
- **Slow on visit 100:** anything over 400-500 ms, ease-in starts that feel unresponsive, ignoring reduce-motion (Material, NN/g); unskippable intros (Apple 2017); staggers that block taps, heroes popping in after the screen, cuts to black (my judgment).