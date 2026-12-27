# Hooks for the joining step (T-489): the story screens of step 1C

Thread C (T-486..T-488) built only new files. The joining thread owns the menus, the match and `src/story/`; these
are the places where existing files have to open the new screens. Nothing below is done yet.

## New files (owned by step 1C)
| File | What |
|---|---|
| `src/scenes/StoryIntroScene.js` | the 12 s intro, `story_intro` |
| `src/scenes/StoryCardScene.js` | the memory cards at levels 10 and 20, `story_card` |
| `src/scenes/FormScene.js` | the form screen, `story_form`; `setFormSource()` is the plug for the story logic |
| `src/ui/storyWords.js` | every word (intro captions, the 20 lines after a win, the two cards, form words), English |
| `src/ui/storyFlow.js` | pure timing and data: `introAt`, `cardAt`, `formView`, `FORM_WINS` |
| `src/ui/storyParts.js` | 2D drawing: night, lighthouse, hand, eyes, grin, card paper and pictures, `drawStoryLine` |
| `src/theme/storyTokens.js` | story colours, light, shapes and times (fold into `tokens.js` if wanted) |
| `tests/storyScreens.test.js` | 30 tests |
| `story-lab.html`, `src/storyLab.js` | dev page, not in the build: `?scene=intro`, `card&level=20`, `form&hero=gulp&wins=5&champion=1`, `line` |

## Hooks in files the joining step owns
1. `src/main.js`: `game.registerScene("story_intro", new StoryIntroScene())`, the same for `story_card` (StoryCardScene)
   and `story_form` (FormScene).
2. `src/core/nav.js`: add the three names to `SCENES`. `story_form` gets a parent (`hall` or the story map) and depth 2.
   `story_intro` and `story_card` need no parent: their own `onBack` goes on (skip / continue).
3. First Story start (the Story button on Home, step 2): `game.travel("story_intro", { next: { scene: "versus", payload: <level 1 of the story> } })`.
   A "watch the intro again" item (Settings or the story map) opens it with `next` back to where it was.
4. Result after a won story level (`GameOverScene`, owned by the menus): draw the line with
   `drawStoryLine(this, ctx, rect, afterWinLine(level), { ms: msSinceResultOpened, reduce: this.reduceFlashing })`
   in a free row (about 388 x 32 design px); it fades in after 600 ms so it never covers the score.
5. After the win of level 10 or 20 (the first time, story logic decides): the Result's main key goes to
   `story_card` with `{ level, next: { scene: <where the result would have gone>, payload } }` instead of straight on.
   `memoryCard(level)` is null for every other level.
6. Form screen: open with `{ hero, back: { scene, payload, word }, play: { scene, payload } }` from the hero page
   or the hall (a FORMS key; the main key leads to `play` while form 4 is shut). Plug the story logic once at start:
   `setFormSource({ read: (hero) => ({ form, wins, winsNeeded, championBeaten, open }), choose: (hero, form) => saved })`.
   `open` from the logic wins over the plan's rule (8 story wins AND a champion), so the rule lives in one place.
   The screen names what form 4 gives (+1 heart, stronger power); the match must apply it.
7. Hero looks: the screens draw `gulp1`/`gulp4`/`nap1`/`nap4`/`dot1`/`dot4` through `getHeroDef`, i.e. the
   `getMember` hook of thread B (`src/hero/dots/family/index.js` + `src/hero/dots/lightsout/`). Without it they fall back
   to the family hero (`formLook`, `speakerLook`).
8. `scripts/design-lint.mjs` `DEFAULT_FILES`: add the three scenes and `src/ui/storyParts.js` (they pass it today:
   `node scripts/design-lint.mjs src/scenes/StoryIntroScene.js src/scenes/StoryCardScene.js src/scenes/FormScene.js src/ui/storyParts.js`).
9. The intro ends with the grin flying to x 780, y 318 (design px), where SHOOT stands in the match. If the match's
   SHOOT key sits elsewhere (left-handed), pass it or move `INTRO_LAYOUT.shoot`.
10. The page frame of the form screen: today it draws its own BACK and title only, because `frameControls()` needs a
    parent in `nav.js`. Once `story_form` is in the tree, switch to `this.frameControls({ title: "FORMS" })` and
    `this.drawFrame(ctx)` so stars, coins and HOME show as on every page (lobby.md 2).
11. One rule for the form in use: the match must take the form that `formView(state).form` gives (form 4 only while
    it is open), so a save that says 4 but has lost the right never fights as COSMIC.
12. `setFormSource()` is required in the game. The screen catches a `read()` or `choose()` that throws, shows the payload's
    state and says NOT SAVED; it trusts only what `read()` gives back after `choose()`, never `choose()`'s answer alone.
13. The screens keep nothing in the save. The story logic records that the intro was seen (so it plays once, then only
    on request) and that a memory card was shown (so a replayed level 10 does not show it again, unless from the album).
