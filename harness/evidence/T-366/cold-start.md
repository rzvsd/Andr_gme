# T-366: the stop of the first start

**Cause (proven by a browser trace).** The picture stood still at the first draw of a hero whose shader is new to the
device. The shader was reported as built, but the graphics process finished it only at its first use: in the trace the
whole stop (0.70 s) is one `finish` in the graphics process, and no game code runs in it. The same cost came again for
every other hero: it was inside the pieces of 110 to 300 ms of the work ahead. A picture (still) of a hero that is ready
takes 15 to 30 ms.

**Change.**
1. `HeroLayer`: the first draw of a shader is 4 x 4 px that nobody sees, with a weapon and a toy so every shader is used.
   The hero shows when the graphics chip says it is through (`fenceSync`), at the latest after 3 s. One shader at a time,
   and no still is made meanwhile.
2. Home: the opening keeps its lights off until the hero can be drawn (at most `BRAND.waitMs`, 1.6 s), and it goes on where it was
   after any stop. Before, the landing, the wordmark on its way and the discs were jumped over.
3. The shaders of the other heroes are built after the opening.
4. Work ahead: the hero of ROAD and the hero in use of the hall come first.

**Measured here** (headless browser without a graphics card, 844x390, empty shader cache, dev server):
| | Before | After |
|---|---|---|
| Longest stop between the first frame and the end of the opening | 700 to 720 ms, in the landing | 85 to 205 ms, in 4 starts |
| Pieces of work ahead over 45 ms, first 24 s | not listed before; road hero alone 1562 ms when it had to wait for other shaders | 4 of 46, the longest 109 ms (first frame of the book) |
| ROAD opened about 3.6 s after the start | hero is a dark shape for about 0.5 s | hero is there in the first frame |

**What is left.** The first draw of each other hero still holds the graphics process for about 0.3 s here, once per device and
version, while the lobby rests. A machine without a graphics card says nothing about the length on the phone: T-367 measures that.
