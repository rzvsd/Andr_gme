# T-65 critic round 1: design director lens

Draft: `harness/design/character-directions.md` (draft v1, 2026-12-11).
Read with: `DESIGN.md`, `harness/research/character-appeal.md` (0 to 5, 12),
`harness/research/browse-reference-sites.md` (a, b), `harness/research/audit-characters.md` (0, 9, 10),
`project overview/game pictures/expectation.png`.
Frame: fighters are 40 px tall on black `#05060a`, seen only in reveals of 0.3 s (shot) and 0.5 s (hit).

Note: `expectation.png` shows the old light-blue bridge arena with Ninja fighters. It is not a fair
reference for this choice. The options page must compare against the Blackout Arena mockups
(`harness/evidence/T-13/mockups/a-*.jpg`) and a real tower match frame instead.

## Verdict per direction

**Direction 1, Lantern Folk.** Best fit to the game idea: the fighter is dark until it fires, then its own
light flares. That *is* the reveal rule. Two real problems: warm flame colours sit on the P1 red hue, and
an "iron" lantern (Lug) is dark and fails 7:1. Wick and Fizz are both "a stick with a lit top" and may
fail the silhouette test. Fixable.

**Direction 2, Paper Masks.** Strongest teen appeal and the cleanest face-as-light idea (light through a
cut-out). But a *dark* mask on a *black* arena erases the mask outline, and the mask is the signature.
At 40 px only the cut-out light survives. KO moments that pull the mask off expose an undefined face.
Needs a colour flip to work.

**Direction 3, Tower Critters.** Weakest at 40 px. Three fighters put a pair of points on top of the head
(Moth antennae, Owl tufts, Squeak ears) and two have tails (Gecko, Squeak). Natural animal colours are
brown and grey and fail 7:1. Two glowing animal eyes in the dark is the "scary in the dark" image that
rule 10 forbids. Lowest risk for ratings, highest risk for "too young" and for sameness.

**Direction 4, Wind-ups.** Best silhouette spread: fins, ball with sticks, block with antenna, box with
spring. The spring rig matches the theme, and the knockout (wind down, tip over, spring pops) is the best
"nobody is hurt" moment in the draft. Risks: the shared wind-up key adds a same-size bump to all four,
tin reads dark without real lights, and "dents and wear" are under the 4 px limit.

## Points

**D-01. Body classes break the fair hit box.**
Severity: blocker. Section 1, rules 2 and 7; all "small bean" and "wide block" fighters.
The hit box is 1.1 x 1.9 u = 23 x 40 px. A "small bean" drawn at 0.75 height (30 px) looks harder to hit
than it is. A "wide block" wider than 23 px looks easier to hit than it is. In a duel the drawn shape is
the player's only hit model. Rule 7 bounds height but not width.
Change: drawn outline (body plus signature) fills 36 to 44 px of height (0.9 to 1.1) and 18 to 30 px of
width (0.8 to 1.3 of the box). A "small" class gets its height back from the signature (Jack's spring,
Fizz's head). Rename "small bean" to "short body, tall top" so nobody draws a small target.

**D-02. Brightness hierarchy is not written down.**
Severity: major. Section 1, rules 4 and 6; `DESIGN.md` colour roles.
Rule 4 says the face is the brightest part. Rule 6 says the body is light (7:1). `DESIGN.md` says only
bullets, hits and the primary button reach full saturation. The draft never ranks them, and Lantern Folk
make whole bodies glow.
Change: add a rule "light order" with numbers, checked on a reveal frame: hit flash (white) > bullet >
face light > body > rim. Face light relative luminance at least 1.5 x the body's. Bullet at least 1.2 x
the face light, 7:1 or more on black. No fighter part above OKLCH chroma 0.15 except the bullet.

**D-03. Team colour channel is undefined and too thin at 40 px.**
Severity: major. Section 1, rule 6 ("A shape cue backs the colour (the team marker)"); `DESIGN.md`
"team glow, headband and bullet colour" (BUG-024).
The draft drops the headband and names a "team marker" without saying what it is. A rim light on a
40 px body is 1 px wide and vanishes in a 0.3 s reveal.
Change: rim or back glow at least 2 px wide at 40 px, plus the floor spill. Define the marker once for
all directions: for example a 6 x 4 px band on the trailing part, P1 solid, P2 two-segment. Add research
rule 13 as a check: greyscale reveal shots, 19 of 20 team calls correct.

**D-04. Team hue is not reserved; Lantern flames sit on P1 red.**
Severity: major. Section 1, rule 6; Direction 1 (Wick flame, Fizz sparks, "warm glass tints").
An orange flame on a P2 fighter reads as P1 in a short reveal. The draft did not carry over research rule
12.
Change: add rule "no fighter's main or second colour within 25 degrees of either team hue at saturation
over 50 %". For Lantern Folk, make the flames and glass near-white with a light tint (for example warm
white, pale green, pale violet), and let the team colour live only on rim, marker and bullet.

**D-05. "At most 3 hues" does not say if the team colour and the face light count.**
Severity: minor. Section 1, rule 6.
Change: write it as "3 own hues (body about 60 to 70 %, second 20 to 30 %, accent under 10 %), plus the
team colour, plus the face light". Shades of one hue count once. This is research rule 11.

**D-06. Some bodies fail 7:1 by their own theme.**
Severity: major. Direction 1 Lug (iron), Direction 3 all (animal browns and greys), Direction 4 (tin).
Iron, fur and tin are dark or need specular light, and rule 12 forbids extra real lights.
Change: give each fighter a body hex in the brief now and its contrast on `#05060a`. Lug becomes a pale
enamel lantern. Critters use light coats (cream, sand, pale grey). Wind-ups use light paint (cream, pale
mint, pale yellow), flat toon shading, no metal shader.

**D-07. Dark masks erase the Paper Masks signature.**
Severity: major. Direction 2 intro ("a flat dark mask"), rule 3.
On black, a dark mask has no edge. The mask outline (tall, round, triangle, half moon) is the signature
and it disappears. Only the cut-out light reads.
Change: flip it. Light paper mask (7:1 or more), the cut-out glows brighter (D-02 order), the body is a
mid-light tone under it. Or keep the dark mask and give it a 2 px light paper edge. Test it in the 40 px
black strip before the owner sees it.

**D-08. Critters repeat the same outline breaker.**
Severity: major. Direction 3: Moth (antennae), Owl (ear tufts), Squeak (ears), Gecko and Squeak (tails).
Research: "two attachments of the same size merge into noise". Rule 3 says no other fighter has the
signature, and Squeak's tail is a second tail next to Gecko's.
Change: one top pair in the direction, at most. Keep Squeak ears. Owl drops the tufts and gets a wide flat
"brow ledge" that overhangs the body by 4 px each side. Moth keeps antennae but swept back, not up. Squeak
trails a short scarf or a seed it carries, not a tail.

**D-09. Lantern Folk: Wick and Fizz have the same idea.**
Severity: major. Direction 1, Wick (candle, flame on top) and Fizz (match head).
Both are a stick with a lit top. A match is tall and thin, not a bean. IoU risk is high.
Change: Fizz becomes a squat match *box* that pops a match head up on jump, or a round spark ball with no
stick. Run IoU between all pairs in the strip before round 2.

**D-10. The wind-up key is a fifth bump on every Wind-up.**
Severity: minor. Direction 4 intro ("small wind-up key as the family mark").
A same-size key on all four makes them share an outline part and competes with each signature.
Change: key at most 5 px at 40 px, on the back at mid height, never more than half the signature size.
Better: let the key be the trailing part's anchor and the facing cue (it turns while moving). Then it
earns its place.

**D-11. Signature placement under the body.**
Severity: minor. Direction 1 Bulb (screw base under the body), Direction 4 Rocket (fins at the base).
The bottom touches the floor, is lost against platform outlines and is the first part hidden by a ledge.
Research section 2: put it at the top or the back.
Change: Rocket fins rise to at least 40 % of the body height and flare 4 px out. Bulb's signature becomes
the screw cap on top (bulb upside down, like a lamp bulb hanging) or a filament loop that pokes above the
glass by 10 px.

**D-12. Face lights are too small in places, and some read scary.**
Severity: major. Section 1, rule 4; Direction 2 Dots (three dots), Direction 1 Fizz (two sparks),
Direction 3 Gecko and Moth (glowing animal eyes).
Three dots on a small half-moon mask at 40 px are about 2 px each and merge. Two glowing round animal
eyes in the dark are the classic creature-in-the-dark image.
Change: add numbers to rule 4: each light shape at least 3 px, a single shape at least 4 px, gaps at
least 2 px. Never red, never slit, never paired eyes alone on a dark head: pair them with a lit body or
make the face one shape (ring, slot, flame). Dots keeps two dots, not three.

**D-13. Motion personalities are mostly below one pixel or outside the reveal.**
Severity: major. Section 2 table; rule 8.
At 40 px: breathing 1 to 2.5 % is 0.4 to 1 px (invisible, the audit says the same). Recoil 0.92 vs 0.93
is 0.4 px apart. Drift lean 5 deg vs Slab 4 deg is under 1 px of top shift. A 2-tick recoil at 60 Hz is
33 ms inside a 300 ms reveal. Landing and breathing are rarely inside a reveal at all. What the player
really sees is: run lean, shot recoil, trailing part lag, hit reaction.
Change: add rule "every pair of personalities differs by 3 px or more in at least two of: run lean (top
shift), recoil depth, trailing part lag (tip offset at full run), hit lean". Suggested: lean Snap 12 deg,
Drift 6 deg with a 2 px float bob, Slab 0 deg (upright, stubborn), Boing 8 deg plus 6 % step bob. Recoil
Snap 0.88 for 3 ticks, Drift 0.92 and slides back 3 px, Slab 0.97 with a 7-puff floor dust, Boing 0.85
then 1.08. Keep breathing for the menu stage only and say so.

**D-14. Hit lean contradicts the lean cap.**
Severity: minor. Section 1, rule 7 ("lean 12 degrees at most") vs section 2 "Hit lean" (0.25 to
0.6 rad = 14 to 34 deg).
Change: write rule 7 as "run and idle lean 12 deg at most; hit lean up to 35 deg for 16 ticks or less;
the drawn body stays within the hit box plus 4 px in every pose" (research rule 20).

**D-15. Knockout and win jokes that confuse the read.**
Severity: minor. Direction 1 Wick (relights after going out), Direction 2 Slot and Dots (mask slips off,
bounces away), Direction 4 Drum (rolls away), Direction 3 Owl (no trailing part, then "a feather tuft on
the head" which breaks rule 5).
A knockout that relights looks like a respawn. A mask that comes off shows a face the brief never
defines. A body that rolls away leaves the kill spot the freeze frame points at.
Change: Wick's flame goes out and only a smoke wisp stays. Masks tilt and slide down to cover the cut-out
(light goes dark), never off. Drum tips and rocks in place, at most 6 px of travel. Owl gets one real
trailing part (a loose belly feather or a scarf) or the rule allows "none" and says how facing reads.

**D-16. Detail and gimmicks to cut at match size.**
Severity: minor. Direction 4 ("worn, slightly dented"), Direction 2 (string ties, pom-pom, tassel),
Direction 1 (door swings open), Direction 3 (fuzzy Moth), rule 12 (20 draw calls).
All of these are under 4 px. They cost draw calls and turn into noise. 20 draw calls per fighter is twice
the audit target (under 30 for two fighters).
Change: one busy area per fighter (the head). Dents, fuzz and strings exist only in the menu model or not
at all. Budget: 12 draw calls and 3,000 triangles per fighter in the match.

**D-17. Rule 2 needs a setup and a motion check.**
Severity: minor. Section 1, rule 2.
"Overlap by IoU 0.70" has no pose, no alignment and no scale. The numbers (0.70, 10 %) are research
proposals, not tested values.
Change: idle pose, scaled to 40 px tall, aligned at the feet centre, both facing right. Keep 0.70 and
10 %, and add research rule 16: a 1 s black-fill run loop, 4 of 5 testers name the fighter. Add the
signature size as a check: at least 10 px *outside* the body outline, not just 10 px long.

**D-18. Originality check is a list, not a test.**
Severity: minor. Section 1, rule 11.
Near misses in the draft: Slot's "one long slot" and Boxer's slot visor drift toward the visor bean;
Wick sits near famous candle characters; Jack-in-the-box is a startle toy (rule 10 too).
Change: adopt research rule 24 as the check (nearest known character, at most 2 of its 5 traits shared,
saved as a table). Show that table on the options page per direction.

**D-19. Six at launch needs two more classes.**
Severity: minor. Section 5 ("6 at launch after the pick").
Four classes cover four fighters. Research rule 5: no shape used by more than 2 fighters in a cast of 6.
Change: each direction names fighters 5 and 6 in one line with their class (for example "tall pole" and
"top-heavy bell") so the owner judges whether the direction can grow without repeats.

**D-20. The options page must default to the real view and be fair between directions.**
Severity: major. Section 4.
As written, the page opens on a lit stage, and nothing makes the four directions equal in finish. The
owner will pick the best-built mock, not the best direction.
Change, must show:
1. Default view: black arena `#05060a`, 40 px, with faint platform outlines and real bullets. Lit stage
   and large size are toggles, not the default.
2. A "blind glance" mode: one random fighter of one direction flashes for 0.3 s at a random spot;
   the owner says who and which team. Keep a score.
3. P1 and P2 of the same fighter in the same frame, plus GREYSCALE, DEUTERANOPIA and PROTANOPIA toggles.
4. The 40 px strip of all 16 fighters plus today's Pudd, Chonk, Ninja and Vector as the baseline.
5. Per fighter readout: body contrast on black, face-to-body luminance ratio, IoU against each
   other fighter, width-to-height ratio, draw calls, triangles. Red when a rule fails.
6. The black-fill run loop per fighter (rule 2 motion check).
7. A cosmetic toggle (cap, mask paper, present hat, sticker) to show rule 3 holds.
8. The menu stage at about 175 px under the spotlight, since that is where the owner and players meet
   the fighter first.
9. A short card per direction: one-line pitch, top two risks, look-alike table (D-18).
10. Equal finish: same rig quality, same number of moments and same shader for all four directions.
    Unfinished parts shown as grey blocks in every direction, not polished in one.

## Ranking

1. **Wind-ups.** Clearest silhouette spread, best knockout, motion style matches the spring rig. Fix
   D-06 (tin colour), D-10 (key) and D-11 (fins).
2. **Lantern Folk.** Best concept fit with Blackout Arena (light = reveal). Fix D-04 (team hue), D-06
   (Lug), D-09 (Wick vs Fizz). Could rise to first after round 2 if those pass.
3. **Paper Masks.** Best teen tone and face idea, but the signature vanishes on black until D-07 is fixed,
   and the KO jokes need D-15.
4. **Tower Critters.** Repeated outline parts (D-08), dark coats (D-06), scary-eyes risk (D-12), young
   read. Most work for the least gain.
