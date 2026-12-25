# T-360: the slow frames of the hero hall, and the first frame of each place

Measured 2026-12-23 on this PC (Intel UHD, ANGLE D3D11, 844x390, dpr 2, real time, CPU profile per run). The trace was
cut off before its report; this file is written from its saved runs (rAF gaps, time inside `game.render`, self time per
function). Other work used the CPU during most runs, so the function names count more than the wall times.

> Correction, later the same day: the build showed that the stop at the first opening sits on the GPU side (the first draw of the
> new pictures), not mainly in the shader link named below. Drawing the hall once off-screen while Home rests cut it from
> 217-333 ms to 17-67 ms (headless desktop browser, not yet measured on a phone).

## 1. The cause of the big spikes: a shader program is linked inside the frame
On the first visit of a session the hall makes its stills one per frame. Time of each `heroLayer.snapshot`, in order:

| Save | Snapshot ms, first visit | Second visit |
|---|---|---|
| first | 2, 2, 46, 91, 130, 130, 163 | 2, 2, 2, 1, 2, 1, 2 |
| first | 2, 2, 58, 185, 134, 175, 99 | 2, 1, 2, 2, 1, 2, 2 |
| mid | 2, 2, 34, 108, 104, 107, 102 | 1, 2, 2, 2, 2, 1, 1 |
| rich | 2, 2, 37, 121, 106, 79, 110 | 2, 2, 1, 1, 2, 2, 1 |

The two heroes that were already drawn (the hero in use and Dot) cost 2 ms. Each of the other five costs 35 to 185 ms.
The profile of those frames: 35 to 218 ms of self time in `getProgramInfoLog`. That is three.js reading the result of
a shader link, which makes the driver finish compiling and linking that hero's program at once. So: 9 to 14 frames over
20 ms and 465 to 899 ms lost in the first 1.5 s of the first visit. A second visit has 1 to 8 late frames.
A warm driver cache does not help (37, 118, 117, 129, 124 ms). The same thing hits the level map once (2 stills, 133 ms,
one first frame of 237 ms) and the book (3 to 9 late frames on a first visit).
A smaller cost in the same frames: `decodeWorld` (`src/hero/dots/world.js:70`), 5 to 13 ms.

## 2. At rest the hall is fine in JS, heavy on the GPU side
From 1.5 s to 20 s: work inside `render` p50 3.8 to 4.2 ms, p95 about 5 ms. In quiet runs no gap is over 20 ms. The long
gaps of busy runs (33 to 600 ms with 3 ms of work and an idle main thread) are the other programs on this PC.
One experiment drew the pods and the glass three ways:

| Pods and glass | JS work per frame p50/p95 | GPU process, 2D canvas, ms per frame |
|---|---|---|
| live (today: gradients and paths every frame) | 3.7 / 6.7 | 13.7 |
| baked (from a cached picture) | 1.6 / 2.1 | 3.6 |

So the hall's 2D drawing costs the GPU process about four times what it needs. On a phone this is the likely reason for
dropped frames at rest.

## 3. The first frame after entering a place (work inside `render`, ms)
| Place | First visit | Second visit | What it pays for |
|---|---|---|---|
| Hall | 19 to 24 | 7 to 10 | the place picture; then the stills of section 1 |
| Home, coming back | 18 to 31 | 13 to 25 | 5 stills (8 ms) and its pictures (7 ms, 7 canvases), every time |
| Workshop | 12 to 13 | 5 to 6 | the place picture |
| Level map | 16 to 23 (237 once) | 7 to 11 | the sea, islands, 2 stills |
| Free duel | 8 to 9 | 5 | 3 map pictures |
| Book | 13 to 30 | 7 | stills |
| Settings | 3 to 6 | 1.5 | nothing big |

Home never gets cheaper: `enterBase` calls `onResize`, which clears the scene cache on every entry.

## 4. Fixes, smallest first
1. Do not clear a scene's cache on entry when the size did not change (plan S8.1). Saves about 15 ms on every return Home.
2. Keep the stills across visits in one cache for the menu (plan S8.4). No still is made while a travel runs.
3. Build shader programs ahead and without blocking: `renderer.compileAsync(root, camera)` (parallel compile is on in
   this browser) before a look is first drawn or snapped; the pod shows its dark stand-in until then. Warm one hero per
   idle slot of the lobby, so the hall finds all eight ready. Check `renderer.info.programs.length` after all eight are
   shown: if the looks could share one program, one link would do.
4. Bake the pods and the glass of the hall into cached pictures; draw only what moves live.
5. `decodeWorld`: keep the decoded world per string.
Expected: no frame over 33 ms in the first second of the hall; the hall's GPU cost at rest a quarter of today's.

Raw runs and scripts are outside the repo (the measuring agent's scratch folder).
