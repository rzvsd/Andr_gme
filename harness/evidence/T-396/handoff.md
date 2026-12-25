# T-396 handoffs (for T-399 and the owners of these files)

The hall shows the champions' wing now. A beaten champion is lit, but the save of today refuses it in use, so the
hall shows BEATEN / READY SOON and PLAY goes on with the hero in use. `HallScene.wearable(id)` turns the USE path
(equip, UPGRADE, PLAY as it) on by itself once both changes below are in. Test of that path: tests/championHall.test.js
("puts a beaten champion in use like a hero once the save can hold it"), with a mocked save.

1. src/config/progress.js:350 `isUnlocked(state, "hero", id)`: also true for an owned champion, e.g.
   `|| ownedChampions(state).includes(creatureId(id))` (`ownedChampions` from src/hero/roster.js). equip() (l. 607)
   goes through it. Keep `kindled()` as it is: the cards, marks, gifts and bots read it.
2. src/config/progress.js:234 normalizeProgress: `ROSTER.some((c) => c.id === worn)` resets a worn champion to dot on
   every load. Accept `CHAMPION_ROSTER` ids too (the check at l. 276 then keeps it only while owned).
3. src/config/progress.js:262 `upgrades`: only ROSTER ids are kept; add CHAMPION_ROSTER ids so champion upgrades
   survive a load.
4. src/scenes/WorkshopScene.js: reads POWERS[hero] / POD_COLORS[hero]; for a champion use championPower(id)
   (src/hero/championPowers.js) and podColor(id) (src/ui/hallWorld.js). The hall shows UPGRADE for a champion only once (1)+(2) are in.
5. src/ui/itemNames.js:10: itemName("hero", champion) gives the id ("CRATER"); use championEntry(id).name
   (roster.js) so PLAY's line says "AS SIR CRATER".
6. Optional, src/core/nav.js:76 PAGE_TABS: add "hall". The hall marks its tab controls as "slide" itself
   (HallScene.layout); with this the override can go.
