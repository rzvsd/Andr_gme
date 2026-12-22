# Design brief: the menu is a place (T-99, 2026-12-22)

Owner's words on PR 7: "We are closer but still dont like it. Is to simple to plain. Continue development."

## Idea
The game is about lantern creatures in the dark. The menu shows where they live. The map in use is the world behind the
menu, so picking a map changes the whole screen.

| Map | World | Big light behind the creature | What moves |
|---|---|---|---|
| TOWER | City at night | Moon | Dust, blinking eyes |
| DEPOT | Warehouse with containers | Fan window | Fan, dust, eyes |
| SPIRE | Clock tower with tall windows | Clock face | Hands show the time of the phone; dust, eyes |

## Parts
- **Creature:** stands on a ledge in front of the big light, with a soft glow in the colour of its family.
- **Glass:** panels, chips, tiles and buttons are dark glass (`COLORS.glass`), so words stay readable.
- **Home:** bigger logo; road and goals in one panel; a round picture of the next unlock at the end of the road; map chips
  and the Daily Duel show the painted map.
- **Primary button:** a thick key, lit from above; on hero buttons a band of light crosses it every 5.2 s.
- **Settings, Lantern Book:** the big light stands top right under a 0.55 cover. **Result:** the world of the played map,
  covered 0.15 after a win and 0.45 after a loss.

## Limits
- REDUCE FLASHING: the world, the glow and the band of light stand still.
- Speed: all that stands still is one picture, copied pixel for pixel. Do not draw it moved by part of a pixel and do not
  stack full-screen covers: the first version did, and halved the frame rate.
- At most 4 worlds stay in memory. On Home the other maps are painted ahead, one at a time.
- Unchanged: one filled mint button per screen, touch sizes, 12 px text, at most 25 texts on Home.
