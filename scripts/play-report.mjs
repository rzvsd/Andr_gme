// The level report (T-403): where players lose and where they stop, from the play counts (src/config/playCounts.js).
// node scripts/play-report.mjs --file counts.json [--version "1.0.0 r3"]
// The file is a JSON list of counts, as the game sends them and as the server gives them back.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const RESULTS = ["win", "loss", "quit"];
export const FEW = 20; // under this many matches a level says little

const median = (list) => {
  const s = [...list].sort((a, b) => a - b), mid = s.length >> 1;
  return !s.length ? 0 : s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
};
// Levels by number, then the other matches (daily, duel, friend) by name.
const byLevel = (a, b) => (typeof a === typeof b ? (a > b ? 1 : -1) : typeof a === "number" ? -1 : 1);

export function levelReport(counts, { version } = {}) {
  const rows = new Map();
  let skipped = 0;
  for (const c of counts) {
    if (!RESULTS.includes(c?.result) || !(Number.isInteger(c.level) || typeof c.level === "string")) { skipped += 1; continue; }
    if (version && c.version !== version) continue;
    if (!rows.has(c.level)) rows.set(c.level, { level: c.level, win: 0, loss: 0, quit: 0, times: [] });
    const row = rows.get(c.level);
    row[c.result] += 1;
    row.times.push(Number(c.seconds) || 0);
  }
  const levels = [...rows.values()].sort((a, b) => byLevel(a.level, b.level)).map(({ times, ...r }) => {
    const matches = r.win + r.loss + r.quit;
    return { ...r, matches, wins100: Math.round((100 * r.win) / matches), quits100: Math.round((100 * r.quit) / matches), seconds: median(times) };
  });
  return { levels, skipped };
}

// The levels with enough matches that are won least, and those that are left most.
export function worst(levels, count = 3) {
  const enough = levels.filter((r) => typeof r.level === "number" && r.matches >= FEW);
  return {
    hardest: [...enough].sort((a, b) => a.wins100 - b.wins100).slice(0, count),
    left: [...enough].filter((r) => r.quit).sort((a, b) => b.quits100 - a.quits100).slice(0, count),
  };
}

export function reportText({ levels, skipped }) {
  const cells = levels.map((r) => [r.level, r.matches, r.win, r.loss, r.quit, `${r.wins100}%`, r.seconds, r.matches < FEW ? "few matches" : ""].map(String));
  const head = ["level", "matches", "wins", "losses", "quits", "won", "median s", ""];
  const width = head.map((h, i) => Math.max(h.length, ...cells.map((c) => c[i].length)));
  const line = (c) => c.map((v, i) => (i === 7 ? v : v.padStart(width[i]))).join("  ").trimEnd();
  const { hardest, left } = worst(levels);
  const names = (list, key) => list.map((r) => `${r.level} (${r[key]}%)`).join(", ") || `none yet: no level has ${FEW} matches`;
  return [
    line(head), ...cells.map(line), "",
    `Won least: ${names(hardest, "wins100")}`,
    `Left most: ${left.length || !hardest.length ? names(left, "quits100") : "nobody left"}`,
    ...(skipped ? [`Skipped ${skipped} lines that are no counts.`] : []),
  ].join("\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (name) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : undefined; };
  const file = arg("file");
  if (!file) {
    console.error('Use: node scripts/play-report.mjs --file counts.json [--version "1.0.0 r3"]');
    process.exit(1);
  }
  const counts = JSON.parse(readFileSync(file, "utf8"));
  if (!Array.isArray(counts)) throw new Error(`${file} holds no list of counts`);
  console.log(reportText(levelReport(counts, { version: arg("version") })));
}
