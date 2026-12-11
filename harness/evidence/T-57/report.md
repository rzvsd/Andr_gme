# T-57 report: audit of Home, Locker, Result and the UI kit

## Try 1
Result: pass. Full audit (536 lines, file:line throughout): `harness/research/audit-home-screens.md` (local only).

Key findings:
1. Android back does nothing on Home and Locker (MenuScene handles only Enter/Space; MainActivity sends a synthetic Escape). With targetSdk 36 predictive back may skip `onBackPressed`; check on the phone. No scene history for a Settings screen yet.
2. Only `soundEnabled` and `musicEnabled` are live. `sfxVolume`/`musicVolume` are read once at boot, `setVolume` has no caller, `controlScheme` has no reader. `tests/settings.test.js` pins the five keys exactly.
3. At 844x390 the box scale is 0.947: 26 labels of size 11 render at 10.4 px, 48 px targets at 45.5 px. Tests check design px only. Menu, Locker and Result use no TYPE/SPACE/HIT/RADII/MOTION tokens; size 13 is off-scale.
4. Home hierarchy: PLAY is 5.2% of the screen and smaller than both right panels; three top lines (84/110/118); gaps 12 then 46; composition 19 px right of centre; hero name in team red; accent in 9 places.
5. First launch offers DAILY, and playing it first skips the tutorial for good. No scene fade, no press hold before a scene change, toast overlaps goals, no fighter fallback without WebGL, two button systems (kit and pause), road panel drawn twice.
