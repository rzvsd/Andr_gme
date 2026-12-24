# T-366, what became of the findings of panel round 3

Round 3 judged commit 282014e: code passed (4 minors), behaviour passed with 4.7 (3 minors), visual rubric passed with 2.9 (3 minors),
product 4.4 and 4.6 with 1 major (6 minors). Two builders fixed them at the same time; the parts were joined afterwards.

| Finding | Fix |
|---|---|
| Product 1 (major): the night lights are announced as a gift and never given | They are a gift like every other: the wrapped ball on Result, NEW LOOK, NIGHT LIGHTS and the key TURN ON; dots on HEROES, the glass of the hero and COLOURS, NEW on the switch, a line of the bubble. An old save lights nothing |
| Product 2: the ticket with a gift promises too many coins | UP TO stands over the coins |
| Product 3: NEXT GIFT has two answers | ROAD says NEXT ON THE ROAD, NEXT FROM THE LEVELS or THE ROAD IS DONE |
| Product 4: the bubble is silent about a hero won a moment ago | What the last match gave is never left out |
| Product 5: the bubble leads to a locked ticket without a key | It says 2 LEVELS BEFORE IT and its key is PLAY with the next level |
| Product 6: MAKE A TOY BIGGER, and the hero wears no toy | PUT A TOY ON FIRST, and no key that does nothing |
| Product 7: ROCKY FAMILY shows ZIP | A family card draws a hero of the family |
| Behaviour 1: two fingers buy two steps | A touch on a control that another finger holds, or whose action still waits, presses nothing |
| Behaviour 2: a double tap on SHARE says NOT SENT | One share sheet at a time |
| Behaviour 3: TODAY stays on yesterday | It looks at the date once a minute |
| Visual 1: stars of the sky on the words of the bar | None behind the words, on ROAD, Home and Settings |
| Visual 2: two sizes of words on the small keys of Result | One size, 16 px but for CHALLENGE beside HOME at 800x360 (14.5) |
| Visual 3: a long name touches the arrows on the hero page | 8 px or more at all three sizes |
| Code 1: the developer's hero sheet stops | It draws again, without the dark shape |
| Code 2: a released save is not told its nearest gift | The list of the gifts is sorted by level, with a test |
| Code 3: two rules written more than once | `playStarts` and `nextMatch` in `config/levels.js`, `useGift` in `config/gifts.js` |
| Code 4: rests | `LEDGE` is gone; the full light of a new hero's picture has its test |

Found while joining: the ticket of a locked level with a gift was too full. It leaves out the line A WIN GIVES and the name of the map,
whose plan stands over it.
