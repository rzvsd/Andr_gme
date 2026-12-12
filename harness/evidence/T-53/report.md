# T-53 Home and Locker
- Home (`src/scenes/MenuScene.js`, rewritten): fighter left (tap: Locker), PLAY primary with bot rank, map chips (locked ones show stars), DAILY DUEL (or SHARE when done), Star Road and today's 3 goals right, days played and best streak top left, sound top right.
- Locker (`src/scenes/LockerScene.js`): HEROES, HATS, COLOURS tabs; locked items preview on the fighter and show the stars needed; NEW tags; a dot on LOCKER while something new is unseen.
- `tests/menuLayout.test.js`: touch rules (48 px, 8 px gaps, 40 px edge strips, insets) for Home, all Locker tabs and Result; PLAY is the biggest target.
- Screenshots (local, not committed): 844x390 in this folder, 891x411 in `891/`; 1920x1080 in `docs/store/`.
- DESIGN.md check: one primary per screen, tokens only, no hex in scenes. Exception kept on purpose: control hints in round 1 of the very first match (the playable tutorial from the brief).
- Result: pass (A-51).
