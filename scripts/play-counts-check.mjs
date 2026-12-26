// Checks the live count server (T-401, A-401): it takes a count of the game and lets nobody read.
// node scripts/play-counts-check.mjs [address]
// The line it sends has the version "check": delete it afterwards (server/play-counts/README.md).
import { readFileSync } from "node:fs";

const server = process.argv[2] ?? readFileSync(new URL("../src/config/playCounts.js", import.meta.url), "utf8").match(/COUNT_SERVER = "([^"]+)"/)?.[1];
if (!server) throw new Error("The game has no COUNT_SERVER.");
const COUNT = [{ level: 1, result: "quit", seconds: 0, hero: "dot", version: "check", platform: "web" }];
const post = (origin) => ({ method: "POST", headers: { "Content-Type": "application/json", ...(origin ? { Origin: origin } : {}) }, body: JSON.stringify(COUNT) });

const checks = [
  ["one insert from the web game is accepted", "/add", post("https://rzvsd.github.io"), 204],
  ["a sender that is not the game is refused", "/add", post("https://other.example"), 403],
  ["a public read is refused", "/add", {}, 405],
  ["there is no list to read", "/counts", {}, 404],
];
let failed = 0;
for (const [what, path, options, expected] of checks) {
  const answer = await fetch(new URL(path, server), options);
  const text = await answer.text();
  const ok = answer.status === expected && !text.includes("dot");
  if (!ok) failed += 1;
  console.log(`${ok ? "pass" : "FAIL"}  ${what}: ${answer.status}${ok ? "" : ` (expected ${expected})`}`);
}
process.exit(failed ? 1 : 0);
