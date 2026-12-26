# T-410 phone run: about 12 minutes

The owner plays; no agent reaches the phone. Play it on the newest
phone build, best one with the difficulty changes (T-420 and up) in it.
A new build comes from the PC folder `D:\Blind Duel` only (the same signing key, so the saves stay):
`git pull`, `npm ci`, `npm run build`, `npx cap sync android`, `cd android`, `./gradlew assembleDebug`,
`adb install -r app/build/outputs/apk/debug/app-debug.apk`.

| Step | Do | Write down |
|---|---|---|
| 1 | Swipe the game away, open it again | seconds until Home; anything strange |
| 2 | Open MAP, HEROES, ROAD, BOOK, the gear, and go back each time | a page that stutters or a button that needs two taps |
| 3 | In a match, tap three times in the top-left corner: the frame counter shows | the average at the end of a match (55 or more is good) |
| 4 | Play five levels in a row, up to the island's champion if you are near it | the level where it felt too hard or too easy |
| 5 | Spend coins on UPGRADES, play the same level again | do you feel the upgrade: yes or no |
| 6 | In a match, press the phone's home button, wait 10 seconds, come back | does the match wait for you: yes or no |
| 7 | Lock and unlock the phone in a match | the same |
| 8 | Turn on airplane mode and play one match | does all work: yes or no |

Pass (A-410): 10 minutes or more of play, no crash, no freeze, steps 6 to 8 all yes.

Result (owner): date ...., version ...., crash or freeze: ...., notes: ....
