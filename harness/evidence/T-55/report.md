# T-55 Daily Duel, goals and share
- `dailyFor(day)`: map, bot hero, rank 1..4 and a twist (FLARE NIGHT, WHISPER ONLY, BOOMER BRAWL, SHORT FUSE 25 s, NO LAMPS), the same on every phone. Only the first try of the day counts; a daily never moves the bot rank.
- `src/platform/share.js`: Android share sheet via `@capacitor/share` 7.0.4 (official plugin, synced into `android/`), else Web Share, else clipboard.
- Tests in `tests/progress.test.js` (same date same duel, one counted try, share text). The Android share sheet itself is not checked yet: needs the phone (T-43).
- Result: pass for the rules (A-53); share sheet open on the phone.
