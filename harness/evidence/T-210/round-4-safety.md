# T-210 round 4: safety audit (gates.md section 5, first two bullets)

Scope: the WP diff only. That is the uncommitted change in the files T-210 owns, plus harness/evidence/T-210/.
GameOverScene.js and tests/menuLayout.test.js belong to T-214 and are out of scope.

## Result: pass

0 blockers, 0 majors, 1 minor.

## 1. Secrets and tokens

- Files scanned: the added lines of the diff in synthAudio.js, buildLantern.js, creatures.js, motion.js, voices.js,
  roster.js, audioMusic.test.js and versusHeroLayer.test.js (726 added lines). playerRoster.test.js and
  lanternCard.js have no change. I also scanned every text file in harness/evidence/T-210/.
- Patterns: api key, secret, token, password, bearer, private key blocks, AWS, GitHub, Slack, Google and sk- keys.
- Hits: none are real. One hit in creatures.js is a game term: `earn: { kind: "secret", value: "depot" }`.
  The evidence hits are the same game term, "Token compliance" rubric rows and tests/tokens.test.js lines.
- The scripts start Chrome with a temporary profile and vite on 127.0.0.1:5187. They read no keys.

## 2. Personal data

- The Windows user name, the git user name, home folder paths, `Users/`, `AppData`, e-mail addresses and private
  IP ranges (10.x, 172.16-31.x, 192.168.x) appear nowhere in the diff or in the evidence folder.
- Round 3 M-1 is fixed. try-3-verify-build.log no longer holds the home folder path or the user name.
- The 22 PNG files have no text chunks (no tEXt, iTXt or other metadata). They are canvas captures of the game and
  its dev page. I checked try-4-verify-dev-page.png by eye: game art and buttons only, no browser UI.
- Only loopback URLs appear (127.0.0.1:5187 and the CDP port). No dev server log is saved.

## Minor

### m-1: test and build logs keep the absolute checkout path
- Where: try-1..4-verify-npm-test.log and try-1..4-verify-owned-tests.log line 2, and try-4-verify-build.log
  lines 6 to 11.
- What: vitest prints the checkout root, and the failed try-4 build prints the stack frames with that root. The
  path is a drive and game folder (`D:/Games/...`). It is not a home folder and holds no user name, so the run
  rule is not broken. try-4-verify-build.log also shows `C:\Program Files\Git\dist`, a Git Bash path conversion
  artefact. It is generic and holds no personal data.
- Fix (optional): replace the checkout root with `<repo>/` in those lines, or save only the summary lines.
