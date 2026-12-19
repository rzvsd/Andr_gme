// Nested garbage inside a save: v1 code (HEAD copy) against the working tree. Args: <old root> <new root>
import { pathToFileURL } from "node:url";
globalThis.localStorage = { setItem() {}, getItem: () => null, removeItem() {} };
const [o, n] = process.argv.slice(2);
const imp = (r) => import(pathToFileURL(`${r}/src/config/progress.js`).href);
const O = await imp(o), N = await imp(n);
const day = "2026-12-20";
const cases = { "goals.ids null": { goals: { day, ids: null } }, "goals.ids unknown": { goals: { day, ids: ["zzz"], counts: {}, done: [] } },
  "goals.counts null": { goals: { day, ids: ["play3"], counts: null, done: [] } }, "goals.done null": { goals: { day, ids: ["play3"], counts: {}, done: null } },
  "daily.rounds null": { daily: { day, played: true, rounds: null } }, "days junk": { days: [null, 3, {}] }, "equipped.map junk": { equipped: { map: 7 } },
  "unlocked deep": { unlocked: [["hero:ninja"], { a: 1 }, "hero:"] }, "cardDates junk": { cardDates: { a: null } }, "version 99": { version: 99, stars: 3 }, "huge": { stars: 1e999, wins: "1e3" } };
const run = (P, raw) => { try { const s = P.normalizeProgress(JSON.parse(JSON.stringify(raw))); P.recordMatch(s, { won: true, playerScore: 3, botScore: 0, rounds: [true], daily: true }, day); P.shareText(s); return "ok"; } catch (e) { return `THROWS ${e.message}`; } };
for (const [k, raw] of Object.entries(cases)) console.log(k.padEnd(20), "| HEAD:", run(O, raw), "| T-207:", run(N, raw));
