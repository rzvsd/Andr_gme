# T-59 report: category and platform notes

## Try 1
Result: pass. Files (local only): `harness/research/mobile-game-home-apps.md` (34 testable rules, 20 ranked ideas) and
`harness/research/android-canvas-playbook.md` (10 device tests listed, none run). Game-layout facts are mostly from memory
and marked [M]; no phone was used.

Key findings:
1. targetSdk 36 on Android 16: `onBackPressed` is not called, so back leaves the app from every screen, mid-match too.
   Fix: AndroidX `OnBackPressedCallback` + `scene.onBack()` [now], or `@capacitor/app` (MIT). On Home, back leaves the app.
2. Text floor must hold after the box scale: size 11 is 10.4 px at 844x390 and 9.6 px at 800x360. Canvas is capped at
   dpr 2 and stretched on the phone. Add an 800x360 check viewport.
3. Landscape references (Brawl Stars, Stumble Guys): fighter biggest, PLAY bottom right with the mode choice beside it,
   one progress number, gear in a top corner.
4. Edge-to-edge is forced on target 36; the canvas draws under the cut-out. Side rule becomes max(40 px, inset + 8)
   from `env(safe-area-inset-*)`. Manifest lacks `android:appCategory="game"`.
5. Families policy applies (ages 10 to 16): privacy text in the game, no links out. `allowBackup="true"` copies saves to
   the user's Google Drive, which conflicts with "no data leaves the phone". Vibration needs `VIBRATE` or `@capacitor/haptics`.
