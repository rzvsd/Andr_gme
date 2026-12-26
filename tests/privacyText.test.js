import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COUNT_FIELDS, COUNT_MATCHES, COUNT_RESULTS, COUNT_SERVER, QUEUE_MAX } from "../src/config/playCounts.js";

// What the game counts and what its texts say must be the same (T-402, A-402). A new field fails here until it has words.
const WORDS = {
  level: ["the level", ...COUNT_MATCHES],
  result: COUNT_RESULTS,
  seconds: ["seconds"],
  hero: ["hero"],
  version: ["game version"],
  platform: ["app or web"],
};
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8").replace(/\s+/g, " ");
const policy = read("docs/PRIVACY.md");
const store = read("docs/STORE.md");
const counts = policy.slice(policy.indexOf("**Play counts"), policy.indexOf("- **No internet is needed"));

describe("the privacy texts name what the game counts", () => {
  it("has words for every field", () => {
    expect(Object.keys(WORDS).sort()).toEqual([...COUNT_FIELDS].sort());
    for (const text of [counts, store]) {
      for (const word of Object.values(WORDS).flat()) expect(text, word).toContain(word);
    }
    expect(counts).toContain("Settings > PRIVACY");
  });

  it(`says ${COUNT_SERVER ? "that they are sent" : "that nothing is sent"}, as the game does`, () => {
    if (COUNT_SERVER) {
      for (const old of ["No data is collected", "No data leaves", "sends none of it"]) expect(policy).not.toContain(old);
      for (const word of ["the game sends us one line", "internet address", "Cloudflare", "turn the counts off", `last ${QUEUE_MAX}`]) expect(counts, word).toContain(word);
      expect(store).not.toContain("No data collected, no data shared");
    } else {
      expect(counts).toContain("This version sends none of it.");
      expect(counts).toContain(`last ${QUEUE_MAX} matches`);
      expect(policy).toContain("No data leaves your phone");
      expect(store).toContain("No data collected, no data shared");
    }
  });
});
