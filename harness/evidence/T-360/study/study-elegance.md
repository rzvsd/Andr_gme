† = seen only in a search summary, page not read.

## Principles

1. **Three layers, one job each.** World, hero stage, thin floating controls. Apple reserves glass for the layer of controls and navigation that floats above content, and says to use it rarely; a card-game interface write-up splits its screen into environment, models and overlay. Why: depth separates scenery from tappable things without boxes. [Apple materials](https://developer.apple.com/design/human-interface-guidelines/materials) · [Card-game UI](https://gamedeveloper.com/design/contrast-and-user-focus-in-ui-design-for-an-online-ccg)

2. **One dominant PLAY.** Apple's game design talk: menus may carry news and stores, but the call to play must be "the most dominant" element; its example reaches play in two screens. Why: one obvious next step. (My judgment) about twice the area of any door, and the only saturated warm shape. [WWDC17](https://developer.apple.com/videos/play/wwdc2017/811)

3. **Quiet chrome, loud content.** A neutral interface lets colourful art stand out; a bright strip that pulls the eye is a fault; the best interface goes unnoticed. One accent means "go", other colour only carries meaning (my judgment). [Card-game UI](https://gamedeveloper.com/design/contrast-and-user-focus-in-ui-design-for-an-online-ccg)

4. **Same frame everywhere.** Apple: controls in predictable places on every screen; its bad example has Back wandering and Settings vanishing. Breakdowns of two leading mobile games: persistent navigation bar, pop-ups that keep the screen behind visible, back left and home right on every sub-screen†. Why: one mental map. [WWDC17](https://developer.apple.com/videos/play/wwdc2017/811) · [Clash Royale breakdown†](https://discover.therookies.co/2020/02/24/game-design-ux-best-practices-detailed-breakdown-of-clash-royale/) · [Brawl Stars analysis†](https://medium.com/swlh/brawl-stars-what-makes-it-great-3861dfb169fb)

5. **Arrival, not appearance.** Android: animated brand mark at most 1,000 ms, start delay at most 166 ms, skippable; animation shortens perceived start time and feels premium; reveal only a finished, stable interface. Apple: first screen in the game's own style. [Android splash](https://developer.android.com/develop/ui/views/launch/splash-screen) · [WWDC17](https://developer.apple.com/videos/play/wwdc2017/811)

6. **Motion budgets.** Material: 300 ms typical, 225 ms entering, 195 ms leaving, 375 ms full screen; above 400 ms feels slow. Decelerate in (0, 0, 0.2, 1), accelerate out (0.4, 0, 1, 1). Why: exits clear fast, entries land softly. [Material easing](https://m1.material.io/motion/duration-easing.html)

7. **Something carries over.** Material: a new surface grows from the touch point; keep one shared focal element; few movers, no crossing paths; stagger at most 20 ms per item, one direction; reserve space so nothing pops in late. Why: the player sees where they went. [Material choreography](https://m1.material.io/motion/choreography.html)

8. **Small bounce.** Apple springs: bounce 0 is the default, 0.15 brisk, 0.3 clearly bouncy, above 0.4 too much for interface parts; 0.5 s in its demos; springs keep velocity, so interrupted motion stays smooth. A game-feel guide: press to 95 %, release overshoots to 102 %, identical on every key†. [WWDC23 springs](https://developer.apple.com/videos/play/wwdc2023/10158/) · [UI feedback†](https://gamejuice.pages.dev/articles/ui-feedback-design)

9. **Round and toy-like.** Circles read friendly, squares stable, triangles dangerous†. Gloss on top, darker lip below, soft contact shadow; group by spacing, not outlines (my judgment). [Shape theory†](https://gamedeveloper.com/design/shape-theory-in-level-design)

10. **Big targets, picture plus word.** NN/g: 2 cm × 2 cm for under-nines, 1 cm for adults; a 5 mm close button was missed again and again. Material: 48 dp minimum, 8 dp gaps, 8 dp grid†; Apple 44 pt. Google: icon navigation always visible, no text-only buttons. Labelled icons were understood 88 % of the time against 60 %†. In our box 1 cm is about 63 px (my arithmetic). [NN/g children](https://www.nngroup.com/articles/children-ux-physical-development/) · [Google kids](https://developers.google.com/building-for-kids/designing-engaging-apps) · [Icon labels†](https://www.usertesting.com/blog/user-friendly-ui-icons/) · [Material spacing†](https://material.io/design/layout/spacing-methods.html)

11. **Honest pull.** Google: reward completion with animation and sound; parent area behind an adult gate. UK children's code: no nudges that exploit bias; nudge towards breaks†. Badges rarely, or players stop seeing them†. [Google kids](https://developers.google.com/building-for-kids/designing-engaging-apps) · [ICO nudges†](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/13-nudge-techniques/) · [Red dots†](https://www.braze.com/resources/articles/beware-red-dot-badging)

12. **Few sizes, much air (my judgment).** Three type sizes, two weights; about a third of Home left empty around the hero.

## Patterns we can build with code-painted art

1. **Brand arrival (at most 1 s, tap skips, cold start only).** World already drifting; the mark springs in (bounce 0.3), then shrinks into its top-bar place and stays; hero hops in; doors rise 20 ms apart.
2. **Parallax world.** Three cached layers drifting at different speeds; a painted ground ellipse and contact shadow under the hero so the WebGL layer looks rooted.
3. **Cheap glass.** Blur the cached world once (draw at quarter size, scale up), clip it into the rail, add a 35 % dark veil (Apple's dimming figure) and a 1 px light top edge. No live blur.
4. **Door becomes the place.** The tapped tile expands from its own rectangle in 300 to 375 ms, decelerating; siblings leave in 195 ms; the hero canvas slides and scales by CSS transform to its spot in the next place instead of popping; Back reverses.
5. **Toy key.** Press to 95 % in about 90 ms; spring release to 102 to 104 %; gloss streak slides; one synth note family pitched by importance; short haptic tick (my judgment). Calm mode: plain fade.
6. **Fixed frame.** Back or home, coins and settings at identical coordinates on all screens; only the centre changes.
7. **Living idle (my judgment).** Hero glances at the last touched door; PLAY breathes about 2 % every few seconds; never two loops at once.
8. **One dot.** A single "new" dot on Home, cleared on visit.

## Traps

- Cheap: outlines on every tile, an equal-weight grid, several saturated colours, text-only pills, cuts to black, heroes popping in late.
- Busy: more than one pulsing thing, badges everywhere, a bright top bar, glass on glass.
- Childish, not friendly (my judgment): bounce above 0.4, rainbow palettes, everything wobbling.
- Slow on the hundredth visit: anything above 400 ms, input blocked during motion, an unskippable intro, long staggers, the same flourish every time.
- Kids: targets under 1 cm, small close buttons, timers and streak pressure.

Not confirmed: no first-hand studio talk on lobby hierarchy was found; a write-up of a console maker's interface talk returned 403; minimum text sizes were not retrieved; the Game UI Database was not consulted.