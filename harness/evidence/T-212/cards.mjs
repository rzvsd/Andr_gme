// Prints the card table and the cards a full version 1 save gets. Run from the repo root: node harness/evidence/T-212/cards.mjs
import { CARDS } from "../../../src/hero/lantern/cards.js";
import { normalizeProgress } from "../../../src/config/progress.js";
for (const c of CARDS) console.log([c.id, c.finish ?? "by wins", c.target, c.prop ?? "-", c.title, c.rule, c.hints.join(" / ") || "-", c.ready ? "" : "(no def yet)"].join(" | "));
const eggs = ["tower.mug", "tower.chair", "depot.forklift", "depot.chicken", "spire.cuckoo", "spire.clock"];
const v1 = normalizeProgress({ version: 1, stars: 400, matches: 220, wins: 120, botRank: 5, eggs });
console.log(`\ncards in the table: ${CARDS.length}\nfull v1 save (${v1.cards.length} cards): ${v1.cards.join(", ")}`);
