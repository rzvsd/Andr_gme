{
 "scores": [
  {
   "proposal": "A-stage-first",
   "owner_taste": 8.5,
   "clarity": 7.5,
   "structure": 7.5,
   "feasibility": 6,
   "performance_and_safety": 7,
   "strongest_point": "The only lobby that reads as a stage: biggest hero (target 14 % of the screen), boxes down to 14 %, moon moved out from behind the hero, calm rest. Travel is a clip between two unscaled pictures, so nothing shimmers; the hero survives the plate tap and steps aside for the sheet. Motion is a pure function of time (back(4.3) does peak at 1.025, checked), cheap to test. Claims are honest: silent brand moment (audio is locked until the first touch, confirmed in AudioManager.js), no challenge entry the save cannot feed.",
   "weakest_point": "The level map drops to two taps inside a section named DUELS, behind a thin hub page. BACK needs a polygon(evenodd) clip on the WebGL canvas, untested in the WebView. Rig 250 does not fit the tallest look (2.85 units against hitH 1.9 gives 375 px, the room is 334). The far-layer drift doubles world pictures for 4 px. Rewards can run about 2.5 s. No rail inside pages, and the workshop band is an exception to its own frame."
  },
  {
   "proposal": "B-motion-first",
   "owner_taste": 6,
   "clarity": 6,
   "structure": 7.5,
   "feasibility": 5.5,
   "performance_and_safety": 5.5,
   "strongest_point": "The clearest motion grammar tied to depth (lens for sections, slide for pages, sheet for details, iris for a match) and one coherent picture: a house whose lit windows are the sections, with the hero jumping into the window and out again. Springs are fully specified and keep their speed under a second press. Five sections and a HOME slot on every page.",
   "weakest_point": "The noisiest rest state of the four: five window lights, a breathing PLAY glow, a shine, switching far windows, a bobbing boat, a shooting star. Smallest hero (10.5 %, barely above today). Section pictures inside 56 px windows (49 real px at 800x360) will not read and sit 10 px apart for a child's thumb. Travel is the slowest (90 press + 110 jump + 300 lens + stagger, over 500 ms) with four things moving at once, a live scene scaled 1.08 to 1 (kit text is snapped to whole pixels, so it will shimmer), and place heroes still ghost-fade in."
  },
  {
   "proposal": "C-delight-first",
   "owner_taste": 8,
   "clarity": 8.5,
   "structure": 6.5,
   "feasibility": 6.5,
   "performance_and_safety": 7,
   "strongest_point": "The best restraint and the truest world: one attention loop, one pointer, the hero's own glance leads the eye, rewards capped at 1.6 s, opened heroes stand on the roof and eyes blink in the dark only for heroes not opened (EYES in menuWorld.js already carries hero ids). Nine tappables, level map and Star Book one tap away. Paints the target place inside the held press, and asks for a phone verdict before the new pages are built.",
   "weakest_point": "The thinnest hierarchy: three rail items, one card and a bubble are five different kinds of entry, there is no home for the duels, the wallet is not a control. The owner said 'too simplistic' twice; this is the proposal most likely to hear it a third time. Cold start still holds black with a wordmark for 400 ms. New rigs of the next place (seven hall pods) would show over the old copy outside the circle; not addressed. Sound on release while vibration is on press splits one touch in two."
  },
  {
   "proposal": "D-structure-first",
   "owner_taste": 6.5,
   "clarity": 7.5,
   "structure": 9,
   "feasibility": 4,
   "performance_and_safety": 5.5,
   "strongest_point": "The real answer to the second message: a frame with rail and bar on every screen that never moves during travel, a tree with depth 0, 1, 2 and sheets, BACK labelled with its destination, new things as dots and things to do in one NEXT card from a pure nextThing() function. Also the best brand moment (eyes open in the dark, then lights on) and the best idle idea (one actor per turn, quiet after 60 s).",
   "weakest_point": "The lobby is still a dashboard: a rail column on the left, three stacked boxes sharing the edges 572 and 840 on the right, 26 % box cover, hero only 11 %, LEVEL 5 written twice, and the word PLAY on the rail and on the key. Ten packages, every place laid out again for the rail, three new scenes, and a 2D camera that must match a CSS matrix on the hero canvas frame for frame while live text is scaled: not a two-day build. Claims a lights-on chord at cold start that cannot sound before the first touch; the FRIEND card is empty on most days."
  }
 ],
 "winner": "A-stage-first",
 "graft": [
  "From D: the brand moment. Two eyes in the hero's tint open on black, the wordmark rises under them, one blink, lights on; the blink hides the swap to the rig. It is ours (a duel in the dark), costs two ellipses, and covers the 84-92 ms first frame. Replaces A's two words closing.",
  "From D: the idle director. One 2D actor per turn in a 12 s round (PLAY shine, hero glance, bubble), a touch pauses it, after 60 s only breath, blink and the world go on. Guarantees 'never two loops at once'.",
  "From D: nextThing(progress, today) as a pure, tested function that feeds A's bubble, and the split 'a dot is a new thing you own, a thing to do goes to the bubble or the TODAY card'. Also move(full, calm) as the one switch every move passes through, and BACK labelled with where it returns (HOME, HALL).",
  "From D: the top bar is drawn last and kept out of the travelling picture, so stars and coins never blink during travel; and spent coins fly from the counter to the bought card in the workshop.",
  "From C: MAP as a rail section with tabs ISLANDS and FREE DUEL, in place of A's DUELS hub. The level map stays one tap away, the two existing scenes are reused, one new scene less.",
  "From C: the world tells the save. Opened heroes stand as small stills on the roof; eyes in the dark only for heroes not opened yet (filter EYES by isUnlocked). Stills stand still; no bobbing.",
  "From C: the hero leads the eye. It glances at the bubble every 8-10 s, looks at a pressed control, hops when PLAY is released, and greets differently by dayKey.",
  "From C: paint the target place inside the held press (press + 70 ms) into a shared cache that enterBase no longer clears; the hitch hides under a key that is already down.",
  "From C: the mark table with 'cleared by' for each leaf (Daily mark gone when played or at midnight), the test 'an old save shows no mark', the 1.6 s cap on the reward show, and the phone verdict after touch, travel and lobby before any new page is built.",
  "From B: a slide between tabs of one section (old page 48 px out and fade in 110 ms, new one 24 px in over 220 ms); A defines no tab move. Also Timeline with named cues and snap() for the skippable arrival, 'a fast BACK just reverses', and the hero looking at PLAY after 12 s without a touch."
 ],
 "cut": [
  "DuelsScene, the hub of three cards: it puts the richest place (the island map) two taps away under a name that does not say 'map', and it is a thin page. MAP with tabs replaces it; the Daily lives on the TODAY card and sheet.",
  "The drifting far layer (4 px over 24 s): a second full picture per world (about 5 MB each, up to four kept), 1 px steps every 3 s, and seams with the fan and clock patches, for a move almost nobody will see. Keep one picture; let the specks, eyes and hero carry the life.",
  "polygon(evenodd) on the hero canvas for BACK: the riskiest CSS in the plan. Keep the hero canvas hidden until the closing shape has passed the hero, then land the hero with a poke() squash.",
  "The flight of 5-8 coins after the star flight: with stars, bar, gift pulse and goal checks the show reaches about 2.5 s after every match. Stars fly; coins count up with one bump and one coin sound; 1.6 s in all.",
  "A light buzz on every small press and at the cold-start landing: Android motors ring 20-50 ms and the plugin is loaded on first use. Vibrate on PLAY, a locked tap, a gift and a new hero; widen only after the phone proves it is crisp.",
  "The shooting star outside the TOWER world: the DEPOT is under a roof and the SPIRE behind windows. Tower only, one per 30 s or more, or none.",
  "The Records calendar of all 400 days: show the last 28 days and the total; a wall of dots is padding.",
  "The workshop's own band (tabs in the top bar, coins only): tabs go after the title like on every other page, so the frame has no exception."
 ],
 "must_fix": [
  "The approved rules and tests forbid this lobby: D:\\Games\\Bullet-Dodge-Arena\\.claude\\worktrees\\elated-aryabhata-0104be\\harness\\DESIGN-DIRECTION.md rules 5, 7, 10 ('Nothing opens by itself on Home'), 12 ('Nothing on a control lasts over 250 ms', 'Nothing loops on Home') and 13, and tests\\menuLayout.test.js (81 tests on today's grid). Package 0: the owner's yes, rewritten rules, a new layout test. Otherwise npm test and lint:design fail on the first lobby commit.",
  "Place pictures are repainted on every entry: ScreenBase.enterBase calls onResize, which clears this.cache (src\\ui\\uiKit.js lines 133-150), so the first frame costs 12-37 ms and the hall spikes to 69-300 ms. Move place pictures to a module cache keyed by screen size, paint ahead, and trace the hall spike (p95 22-25 ms breaks 60 fps by itself) before any travel ships.",
  "Prove the travel on the phone before building on it: a per-frame clip-path (inset or circle only) on #hero-canvas in the Android WebView; the copy of the WebGL canvas must be taken in the same task as its render (the renderer has no preserveDrawingBuffer; HeroLayer.#still already works this way); one reusable copy canvas. Keep a flag that hides the hero canvas during travel.",
  "Hero size: RULES.hitH is 1.9 units and the tallest look 2.85 (STILL_BOX comment). Rig 250 gives a 375 px look, the room from y 18 to the ledge at 352 is 334. Compute the rig from the worn look, then check eight heroes with the tallest toy at 891x411, 844x390 and 800x360. The name must not lie under the hero or across the ledge line (A's plate 328..384 straddles y 352).",
  "renderHeroes takes one rig height for the whole frame (unitPx is global). The carry from Home to the hero page needs a per-actor scale on the actor's place group, and exitBase must not call heroLayer.clear() during travel. Say what the new place's other rigs do: visible only inside the clip, or in the fallback a 100 ms fade after travel ends.",
  "Sound and vibration are not wired for menus: ui_click fires on release only (uiKit.js activate), haptics.js has no menu listener and imports its plugin on the first call (a late first buzz), voice() has no pitch, and id 'back' is missing from UI_BACK_SOURCES. Add ui_down, preload the plugin at start, add pitch, and keep picture, sound and buzz in one frame.",
  "Marks: seed 'seen' once for every newly tracked kind (cards, maps) so an old save lights nothing; clear a leaf only after its own tile was on screen 400 ms, per tab; tests for 'leaf clears alone', 'parent follows', 'old save shows none'. Today leaving the workshop clears marks never looked at (WorkshopScene.js:130).",
  "Every new move needs its calm() cut, and a film that proves it is a cut or a 150 ms fade. Route all of them through one move(full, calm) so none is forgotten; idle director, shine and bubble pulse are off under REDUCE FLASHING.",
  "Nothing of today may be lost: Android Back still minimises on the lobby; Result still goes to the map after a level and to the Star Book with back: result; the Daily result keeps SHARE with its challenge link (dailyChallenge and the saved score exist); the friend's challenge from a link stays the one thing that may open by itself. Add a walk test: every action of today within two taps, PLAY in one."
 ],
 "recommended_final": "MAP. Lobby, then a rail of four sections: MAP (tabs ISLANDS, FREE DUEL with the six robot ranks and map secrets), HEROES (hall, then hero page: UPGRADES, TOYS, COLOURS, DESIGNS, night lights, wins and card finish), ROAD (14 gifts on a painted road, a small hero at the star count, gift ticket), BOOK (HEROES, MOMENTS, RECORDS). TODAY card opens a sheet: Daily Duel (PLAY DAILY, or result and SHARE), three goals with bars, next gift. Shortcuts: name to hero page, stars to ROAD, coins to UPGRADES, gear to SETTINGS. Frame on every menu screen: BACK labelled with its destination (history stack), HOME key at depth 2, tabs after the title, stars, coins, one tool slot, primary key bottom right. Marks are pure functions of the save: one mint dot for a new owned thing, parents follow, cleared after 400 ms on screen. Things to do go to one bubble from nextThing().\n\nHOME. World edge to edge, no veil. Hero big (rig fitted to its look, about 14 % of the screen), turned to the player, empty hands. Opened heroes as small stills on the roof; eyes in the dark only for heroes not opened. PLAY 216x96 with LEVEL n; TODAY card above it; bubble (none or one); rail discs with glyph and word; unboxed name, stars with gift ring, coins, gear.\n\nBEHAVIOUR. Cold start, once: eyes open in the dark, wordmark, blink, lights on, hero lands with a squash, rail 40 ms apart, PLAY last; about 1 s, any tap skips and counts. Rest: one actor per turn (PLAY shine, hero glance), quiet after 60 s. Press: 70 ms squash to 0.94, PLAY sinks 5 px, release peaks once at 1.025. Sounds from existing voices; vibration on PLAY, locked taps and rewards. The hero answers a poke. After a match: stars fly, the count changes on each landing, gift ring pulses, coins count up; 1.6 s at most.\n\nTRAVEL. No black. Forward 320 ms: the old frame is copied, the new place shows through a shape growing from the tapped control, nothing scaled, hero canvas clipped to the same shape. BACK 250 ms mirrored; the lobby hero lands once the shape has passed. Name to hero page: the same rig hops over. Tabs: 220 ms slide. Sheet 220 in, 120 out, hero steps aside. PLAY: hero takes its blaster, iris closes on it in 240 ms. REDUCE FLASHING: cuts and 150 ms fades through one move(full, calm).\n\nBUILD ORDER.\n0. Rules and layout test, with the owner's yes.\n1. Tokens and ui/motion.js.\n2. Touch, sound, vibration.\n3. Place cache, hall spike, travel, nav stack; phone spike of the clip.\n4. Lobby, marks, nextThing.\nPhone verdict by the owner.\n5. Frame on all pages, MAP tabs.\n6. Arrival, rewards, carry, sheet.\n7. ROAD and RECORDS."
}