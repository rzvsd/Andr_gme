# Design brief: landing page

2026-12-22. Lane: **ship** (one page that ships). Owner's order: "work on the landing page ... use harness design ...
inform yourself about other designs, why they are success, why they are easy to use, and apply for our game".
The interview was skipped and defaults were taken, so the work does not wait. Everything here is easy to change.

## 1. The six parts
1. **Inputs.** Real text from `docs/STORE.md` and `docs/PRIVACY.md`, the eight creatures and their bios from
   `src/hero/lantern/creatures.js`, the three maps, real gameplay recorded from the current build. No made-up reviews,
   player numbers or awards.
2. **Direction.** The page is the game: it starts in the dark, each shot brings light, and it ends with the lights on.
   Fonts and base colours of `src/theme/tokens.js` (Chakra Petch, Inter, arena black, one mint button). The three maps
   bring their own wall colours, and the last band is warm lamp light.
3. **Structure.** See the outline below.
4. **Build.** `site/` with its own Vite config, output in `dist-site/`, never in the Android app. The game itself is
   built into `dist-site/play/`. Widths 360 to 1440. Files owned: `site/`, `vite.site.config.js`, this brief.
5. **Gotchas.** The menu is being redesigned in another thread: no menu pictures on the page. No dead store button: the
   game is not on Google Play yet, so the page says so in plain text. No sound. No harmful flashing (3 light changes a
   second at most; reduced motion is respected). No tracking, no cookies, no outside requests. Words of DDC P13 only.
6. **References.** Below.

## 2. References (looked at on 2026-12-22, 1280 x 800, first screen)
| Page | Why it works, and what we take | What we avoid |
|---|---|---|
| Brawl Stars | One big character looks at you; you know the mood in a second | Company menu above the game |
| Clash Royale | Logo, one picture of the world, then a phone with real play | News before the reason to play |
| Fall Guys | The characters fill the screen; download is always in the same corner | Seven menu links and two download bars |
| Stumble Guys | One huge PLAY NOW button | A blank screen while the video loads; shop links |
| Duolingo | One sentence, one coloured button, nothing else to decide | A second button of the same size |
| Poki (Subway Surfers) | The game starts in the browser: no install, no account | Other games and ad spaces around it |
| Krunker | The address is the game | A bare spinner with no word on what is coming |
| Alto's Odyssey | The page has the mood of the game, almost no words | Nothing to press on the first screen |
| Limbo | Dark page for a dark game | Grey text on black that is hard to read |
| Among Us | One sentence tells the whole game | An empty black box until the video loads |
| Subway Surfers (official) | | A cookie wall before the game. We set no cookies, so we need none |
| Vampire Survivors (Steam) | Moving gameplay comes before the text | Sale and bundle boxes |

What they share: a character or real play in the first second, one main button, few words, and a start with very few
taps. Sources on game pages: Game Developer, "Best Practices: Game Websites and Landing Pages"; presskit.gg, "Developer
website guide"; Unbounce on one goal per page.

**Applied to Blind Duel:** visitors play the idea before they read about it. The first screen is a dark tower. Seven
creatures hide in it and leave sound ripples, as in a match. A tap shoots, the shot lights that corner, and a creature
that is found keeps its light on. The main button starts the real game in the browser: one click, no install.

## 3. Outline
1. **First screen:** name, one sentence, PLAY NOW, "Coming to Google Play", the dark tower.
   States: dark, some found, all seven found (lights on, everyone does the win move), reduced motion (soft light, no
   flashes), no WebGL (a picture of the same scene).
2. **A real duel:** recorded gameplay with three short facts: listen, shoot, replay.
3. **The creatures:** eight lantern windows with name, family and one joke from the bio.
4. **The maps:** TOWER, DEPOT, SPIRE, each in its own colour, with its own weapon and surprise.
5. **Lights on:** no ads, no purchases, no account, works offline. PLAY NOW again.
6. **Footer:** privacy page (Google Play needs it as a public page).

## 4. Defaults taken for the owner (say so if one is wrong)
- The game can be played for free in the browser from this page. The store version stays the main goal.
- No newsletter, no form, no analytics.
- The page is built and shown privately. Putting it on a public address waits for the owner's yes.
