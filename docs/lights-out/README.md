# LIGHTS OUT! · The Blind Duel development guide

**Six families. One broken universe. Someone ate the light.**

A face appears for an instant. One eye opens wider than the other. The grin has a missing tooth. You fire at it. Gulp has already moved.

![Gulp in darkness, attacking, surprised and celebrating](art/Gulp.jpg)

**Status** · Design proposal on codex, based on [main_2 at PR #33](MAIN_2.md). The game, production settings and current player saves are unchanged. This branch is for communicating the direction before implementation.

## Read first

| Reader | Start here |
|---|---|
| Owner | [12-page visual guide](LightsOut-Guide.pdf) · [Interactive atlas](LightsOut-Offline.html) — download the raw HTML and open it locally |
| Lead agent | [Copyable first prompt](START-HERE.md) · [Implementation order and ownership](05-TASKS.md) |
| Artist | [Darkness and facial acting](01-CREATIVE.md) · [All 24 character briefs and 96 looks](02-CAST.md) |
| Narrative designer | [First 20 fights](08-FIRST-20.md) · [Every island, story clue and ending](03-STORY.md) |
| Gameplay developer | [Progression and families](04-SYSTEMS.md) · [What changes where and why](07-INTEGRATION.md) |
| Data and QA | [Campaign JSON](LightsOut-Campaign.json) · [Data checks](verify.mjs) · [Acceptance tests](06-REVIEW.md) |

## What should the player remember?

Clunk is powerful enough to crack a mountain and terrified of breaking his tiny pink teacup. Nap has a pillow because every fight is interrupting something more important. Zip arrives upside down. Gulp could be the villain, or the only witness who tried to save everyone.

![The cast stuck together in an elevator](art/Cast.jpg)

## Family gallery

Each row follows one character. Read from left to right for Baby, Signature, Mega and Cosmic. The player chooses when to evolve and can keep a favourite earlier appearance.

| Voids · Gulp, Bite, Blob, Maw | Dreamers · Nap, Luna, Snore, Boo |
|---|---|
| [![Voids](art/Voids.jpg)](art/Voids.jpg) | [![Dreamers](art/Dreamers.jpg)](art/Dreamers.jpg) |
| **Embers · Clunk, Pop, Ash, Ruby** | **Bolts · Zip, Watt, Buzz, Crash** |
| [![Embers](art/Embers.jpg)](art/Embers.jpg) | [![Bolts](art/Bolts.jpg)](art/Bolts.jpg) |
| **Sprouts · Dot, Mochi, Thorn, Pip** | **Royals · Ray, Nova, Hoop, Eclipse** |
| [![Sprouts](art/Sprouts.jpg)](art/Sprouts.jpg) | [![Royals](art/Royals.jpg)](art/Royals.jpg) |

## First playable milestone

Keep the PR #33 opening tour, then Ice Peak. Two islands, seven distinct arenas, twenty fights. Give the player a first choice after the Tower champion. After the Ice Peak pair, show a reflection proving the lens cracked before the bite. Nap joins the team. “I was awake. Don’t tell anyone.”

**Next action for agents** · LO-00 planning and baseline evidence only. Keep the full roster and the 1,000-fight campaign in the backlog until the pilot is evaluated. Always read the current repository harness before taking a task.

![Concept screens for selection, a duel and results](art/Screens.jpg)

The screen art illustrates mood and proportions. Preserve existing controls, the real match goals and the visibility rules. The two fully visible fighters here are an illustrative flash frame.
