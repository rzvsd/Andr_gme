# Count server

Takes the play counts of the game (`src/config/playCounts.js`) and keeps them in one table. It runs in the owner's free
Cloudflare account as the Worker `play-counts` with the D1 database `play-counts` (stored in the EU). It is not published by
CI: a change of `worker.js` goes online only by the steps below.

- **Address:** `https://play-counts.blind-duel.workers.dev/add`. It takes a POST from the web game and from the Android app.
- **Reading:** nobody can read counts over the internet. The easy way for the owner: ask Claude, with the Cloudflare
  connector on, "show me the level report". Claude saves the rows of `SELECT * FROM counts` as a JSON list and runs
  `node scripts/play-report.mjs --file counts.json`; the file is deleted afterwards, only the totals are kept. By hand: sign in to Cloudflare, Storage & databases > D1 >
  `play-counts` > Console, and run
  `SELECT level, count(*) matches, sum(result='win') wins, sum(result='loss') losses, sum(result='quit') quits FROM counts GROUP BY level`.
- **Cost:** none. On the free plan Cloudflare stops at a daily limit and charges nothing; the game keeps its counts and
  tries again after its next match.
- **False counts:** somebody can write a program that sends invented lines. The server takes about 300 lines a minute at
  each Cloudflare location, so one such program needs hours to use up the free day (100,000 lines). D1 "Time Travel"
  brings the table back to an earlier moment, up to 7 days on the free plan.
- **Privacy:** no address of a sender is read or stored, and logs are off. Every year on 1 July the server empties the
  table (cron trigger). Save a report before, when you want to keep one. `docs/PRIVACY.md` promises all of this.

## Change it
A new field or kind of match: change and upload the server **before** the game that sends it.
1. Change `worker.js`, run `npx vitest run tests/countServer.test.js`.
2. Upload it with the Cloudflare connector (`PUT /accounts/{id}/workers/scripts/play-counts`) or paste it in the dashboard.
   Settings: main module `worker.js`; binding `DB` = the D1 database; binding `LIMIT` = rate limit 300 in 60 s;
   observability and logpush off; the workers.dev address on, preview addresses off; cron trigger `0 3 1 7 *`.
3. Run `node scripts/play-counts-check.mjs`: it sends one line with the version `check` and tries to read. Then delete that
   line: `DELETE FROM counts WHERE version = 'check'`.

From nothing (a new account): create the D1 database with the jurisdiction `eu` (it can be chosen only then), run
`schema.sql` in it, choose the workers.dev name of the account, then do the steps above and set `COUNT_SERVER`.

## Turn it off
- At once, also for games already on phones: turn off the workers.dev address of the Worker in Cloudflare. The game goes on
  as before; each phone keeps its last 200 counts.
- For good: set `COUNT_SERVER` in `src/config/playCounts.js` to `""` and put the texts of `docs/PRIVACY.md` and
  `docs/STORE.md` back; `tests/playCounts.test.js` and `tests/privacyText.test.js` say what is still missing.
