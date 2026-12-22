# T-65 critic round 1: the player's view

Lens: DOMAIN USER. The player is 10 to 16, on Google Play. They play short 1v1 duels against a bot in a
dark tower. They pick a fighter in the Locker.
Draft read: `harness/design/character-directions.md` (draft v1, 2026-12-11).
Background read: `harness/research/character-appeal.md`, `harness/research/browse-reference-sites.md` (a to c).
I did not write the draft. I changed no project file except this one.

How I judge: I imagine three players. A 10-year-old who likes funny and cute. A 13-year-old who wants
"cool" and fears "babyish". A 16-year-old who only picks something dry, odd or quiet. A direction is good
when each of them finds one fighter they want.

## Verdict per direction

### Direction 1: Lantern Folk. WANT IT.
This is the only direction where the look *is* the game. You hide in the dark, you shoot, your own light
flares. Players will get that in one match. The candle that goes out and relights is the best knockout
joke in the draft. Problems: Wick is very close to a known Pokemon candle. Fizz "burns out" reads as a
creature that burns to death. Bulb's win and knockout are both "the light blinks", so they look the same.
The cosmetic slot (glass tint and a cap) is the weakest prize in the draft.

### Direction 2: Paper Masks. MAYBE.
The 14 to 16 group will like this most. Masks as earned trophies are the best cosmetic idea in the draft.
But dark masks with a circle, a triangle and a slot on pale bodies look like the guard masks of a
famous 18+ TV show that every teen knows. A zigzag cut lit from behind looks like a grin of teeth in the
dark. "Crosses arms" is a try-hard pose. The 10-year-old will find these a bit creepy. Fixable, but it
needs real changes before an owner sees it.

### Direction 3: Tower Critters. SKIP (as written).
Easy to love for a 10-year-old. A 14-year-old will call it a kids' game. Two fighters hit known mascots
hard: a mouse with two big round ears is the most famous mascot outline in the world, and a gecko named
Gecko is an insurance mascot. Owl with big round eyes and a slow blink is near a language-app owl. The
knockouts (flips on its back, tail limp; drifts down like a leaf) look like a dead animal. That is the
saddest knockout set in the draft, not the funniest.

### Direction 4: Wind-ups. WANT IT (second).
The knockout is the best idea in the draft: the key slows, the toy winds down, a spring pops out. Nobody
is hurt, and it is funny every time. Kids get it, teens can smile at it. The risk is "toys = babyish",
and the draft's answer (worn, dented, deadpan) is right but not shown in the table. Jack in the box is a
classic horror jump scare; in a dark arena it needs care. The names are flat.

## Points

| Id | Point | Severity | Touches | Concrete change |
|---|---|---|---|---|
| P-01 | The Paper Masks set (dark flat masks with a circle, a triangle and a slot cut-out, on pale bodies) is very close to the guard masks of a well-known 18+ survival TV show. Teens will name it in the first second. That is a look-alike and a rating smell. | blocker | Direction 2, all four masks, intro text | Drop the circle / triangle / slot set on dark masks. Use light masks with a soft colour, and cut-outs that are not plain geometry: a crescent moon, a keyhole, a star, a leaf. Make the bodies a colour, not "pale". Run the stranger test (research rule 24) on this direction first. |
| P-02 | Squeak (small round body, two big round ears) has the outline of the world's most famous cartoon mouse. Rule 11 bans "known mascot shape", and this breaks it. | blocker | Direction 3, Squeak | Change the animal or the ears. For example a bat with tall pointed ears, or a mouse with long thin ears that fold back. No two round circles on top of a round head. |
| P-03 | Wick (white candle, flame on top, small glowing eyes, name ends in "wick") is near a known candle Pokemon. Players on Google Play will comment on it. | major | Direction 1, Wick | Keep the candle but change two traits: make it a short, wide, melted stub with wax drips (not a tall clean candle), and give it a new name. Keep the flame-out knockout; that part is ours. |
| P-04 | Gecko is named after its animal, and a green gecko is a big insurance mascot. Owl (wide body, big round eyes, slow blink) is near a language-app owl if it is green. | major | Direction 3, Gecko and Owl | Rename both. Ban green for the owl and the gecko. Give the owl a narrow, sleepy eye shape, not two big round discs. |
| P-05 | Zig's zigzag cut, lit from behind on a dark mask, reads as a mouth full of teeth in the dark. Rule 10 bans teeth. | major | Direction 2, Zig | Replace the zigzag with a shape that cannot read as a mouth: two short bars, or a wave line placed at eye height only. Check every cut-out on a black frame at 40 px: if it looks like a grin, change it. |
| P-06 | Several knockouts look like death, not like a funny flop. Gecko "flips on its back, tail limp" is the dead-animal pose. Moth "drifts down like a leaf" is a dying insect. Fizz "burns out to a black tip" is a creature burnt up. Kids find a dead animal sad, and parents notice it. | major | Directions 1 and 3, knockout column (Gecko, Moth, Fizz, Squeak) | Give every knockout a comic beat and a sign of life. Gecko lands on its back and its tail ties itself in a knot, then it blinks. Moth bonks into the wall and sees stars. Fizz goes out, then puffs one tiny spark and a sulky blink. Rule: the fighter's eyes or light must show once after the knockout. |
| P-07 | The wins are too quiet for the player who just won. "Slow deadpan blink", "one slow blink", "floats up 2 px", "a short hover" are fine for a 16-year-old but feel like nothing to a 10-year-old after a hard round. Winning a duel is the payoff of the whole game. | major | All directions, win column; shared rule 9 | Keep deadpan, but add a punchline the eye can catch at 40 px: a big shape change or a prop. Example: Bulb blinks, then its light pops to full bright for a beat. Drum does the roll and the stick flies off. Add a rule: every win has one big outline change and lasts 0.8 to 1.5 s. |
| P-08 | There is no reason to switch fighters. All are equal in play (good), but the draft gives no per-fighter goal. A player picks one in the Locker and never looks again. | major | Section 5, "Power" and "Cast"; Locker | Add per-fighter progress: wins with a fighter unlock that fighter's own cosmetic and its second and third win pose (the research says 3 or 4 earned win poses are valued). Show a small win count per fighter in the Locker. No random rewards. |
| P-09 | The four directions use the same grid: tall wedge = Snap, round ball = Drift, wide block = Slab, small bean = Boing, in the same order. So each direction is the same cast with a new theme. The real choice is only "which theme". The small fast one is always the bouncy cute one, which is the most childish slot. | major | Section 3 structure; section 2 mapping | Keep body classes, but let each direction mix the personality per body. For example, in Wind-ups the small one could be Snap (a twitchy tin bird) and the tall one Boing. Make sure each direction has one fighter from the research list "the cool quiet one" and one "odd one". |
| P-10 | Critters and Wind-ups have no clear "cool" pick for a 13 to 16 player. Lanterns have Lug (maybe), Masks have Slot. A teen who finds no cool fighter skips the game, not just the fighter. | major | Directions 3 and 4 | Name one cool fighter per direction in the brief. Wind-ups: make Rocket the cool one (still, upright, a single cold porthole, small hover win). Critters: add a bat or a still gecko with slow eyes, per the research note. |
| P-11 | The working names are object labels: Bulb, Ring, Dots, Slot, Gecko, Owl, Moth, Drum, Rocket. A player says "I main ___". "I main Ring" means nothing. Wick and Rocket also hit famous names (an action-film hitman, a well-known raccoon and a car-football game). | major | All tables, Fighter column | Give each fighter a short name with a sound and a personality (two syllables, easy to say, not the object word). Run the name test from research section 9. Keep the object word as the type line under the name in the Locker. |
| P-12 | Jack (a head on a spring that pops up) is a classic horror jump scare. In a dark arena, a head that springs up during a reveal flash can startle a young player. | major | Direction 4, Jack | Keep the spring, lose the head-in-a-box. Make Jack a round tin ball on a spring base (a bobble toy). Its jump stretch shows the spring; no box, no lid, no pop-out face. |
| P-13 | Masks: when a mask slips off (Slot) or bounces away (Dots) on knockout, what is under it? A blank head is creepy. A face breaks rule 4. Players will ask. | major | Direction 2, Slot and Dots knockouts | Never remove the mask. The mask spins on the head, flips upside down, or the string ties go limp. The body is the clown, the mask stays on. |
| P-14 | Lanterns: if the fighter *is* a light, a player asks "why can't I see it in the dark between shots?". The theme fights the hide rule unless the draft explains it. | major | Direction 1 intro; shared rule 4 | Add one line: lanterns are dark (shuttered, wick low) while hiding, and only flare when they shoot or get hit. Show this on the options page: idle in the black arena must show nothing. |
| P-15 | Cosmetic slots differ a lot in value. Masks get earned masks (high value). Lanterns get a glass tint and a cap; Wind-ups get paint and a sticker. The research says a colour swap feels like the smallest prize. The default must also look finished, or "default" becomes an insult. | minor | Section 3, cosmetic slot per direction; section 5 "Hats" | Give every direction a slot that changes the outline a bit, not just colour: lanterns get earned cages or shades with their own shape; wind-ups get earned keys (star key, heart key, gear key) as the visible earned item. Keep the base look the best-looking one. |
| P-16 | "Crosses arms" (Zig) and "raises one arm" (Boxer) are attitude poses. The research lists these as the cringe kind. Boxer is also a fighting word for a tin robot. | minor | Direction 2 Zig win; Direction 4 Boxer | Replace with a dry action: Zig straightens its mask and looks away. Boxer's win: it raises an arm, the arm sticks up, and it has to wind its key to lower it. Rename Boxer. |
| P-17 | Dots has a pom-pom on a string. It is the most kiddie item in the "oldest skewing" direction and breaks its mood. | minor | Direction 2, Dots | Use a paper streamer or a long knot tail instead of a pom-pom. |
| P-18 | The draft never says what each direction shoots. The shot is the thing the player sees most, and it is part of the fighter's identity. Wind-ups could shoot corks, Lanterns sparks, Masks paper darts. | minor | Section 5 "Shots"; each direction intro | Keep speed, size and brightness equal (rule 7), but give each direction one shot shape and one hit puff that fits the theme. Show it on the options page next to SHOOT. |
| P-19 | Bulb's win ("slow blink") and knockout ("flickers off") are both a light change. At 40 px a player cannot tell if Bulb won or lost. | minor | Direction 1, Bulb | Make the knockout a body move: the bulb unscrews from its base and rolls a little, then the light dims. |
| P-20 | The options page judges fighters at 40 px in the arena, but the player meets them large: in the Locker and on the win screen. That is where "I want this one" happens. | minor | Section 4, options page | Add a LOCKER view toggle: one fighter large, idle habit playing, on the real Locker background, plus the win pose at large size. |

## Ranking (player's view)

1. **Lantern Folk.** Fits the game best, has a cool, a cute and an odd fighter, best single joke. Needs P-03, P-06, P-14.
2. **Wind-ups.** Best knockout, safest weapon story, funny for all ages. Needs P-10, P-11, P-12.
3. **Paper Masks.** Coolest for older teens and best cosmetics, but two hard problems (P-01, P-05) and a creepy edge for the 10-year-old.
4. **Tower Critters.** Too young for half the audience, two mascot collisions (P-02, P-04), and sad knockouts (P-06).

Show first: Lantern Folk, because it is the only direction where a new player understands the game rule just by looking at the fighter.
