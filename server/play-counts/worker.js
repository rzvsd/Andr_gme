// The count server (T-401, A-401): a Cloudflare Worker that takes the play counts of the game (src/config/playCounts.js)
// and adds them to the table of schema.sql. It only takes: nobody can read counts here. The owner reads them in the
// Cloudflare account (README.md). It never looks at the address of the sender and writes no log. Once a year it empties
// the table (docs/PRIVACY.md promises that).

const ORIGINS = ["https://rzvsd.github.io", "https://localhost"]; // the web game, and the Android app (its web view)
const BATCH_MAX = 200; // QUEUE_MAX of the game
const BYTES_MAX = 64 * 1024;

const word = (v, shape) => typeof v === "string" && shape.test(v);
// The same rules as cleanCount in the game, but wider where a later version may grow: the levels and the kinds of match.
function cleanCount(c) {
  const level = Number.isInteger(c?.level) ? c.level >= 1 && c.level <= 1e6 : word(c?.level, /^[a-z]{2,12}$/);
  if (!level || !["win", "loss", "quit"].includes(c.result) || !["app", "web"].includes(c.platform)) return null;
  if (!Number.isInteger(c.seconds) || c.seconds < 0 || c.seconds > 3600) return null;
  if (!word(c.hero, /^[a-z0-9-]{1,24}$/) || !word(c.version, /^[\w. -]{1,24}$/)) return null;
  return { level: c.level, result: c.result, seconds: c.seconds, hero: c.hero, version: c.version, platform: c.platform };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    const known = ORIGINS.includes(origin);
    const answer = (status, text = null) => new Response(text, {
      status,
      headers: { "Cache-Control": "no-store", Vary: "Origin", ...(known ? { "Access-Control-Allow-Origin": origin } : {}) },
    });
    if (new URL(request.url).pathname !== "/add") return answer(404);
    if (request.method === "OPTIONS" && known) {
      const ok = answer(204);
      ok.headers.set("Access-Control-Allow-Methods", "POST");
      ok.headers.set("Access-Control-Allow-Headers", "Content-Type");
      ok.headers.set("Access-Control-Max-Age", "86400");
      return ok;
    }
    if (request.method !== "POST") return answer(405, "This server only takes counts.");
    if (!known) return answer(403);
    if (Number(request.headers.get("Content-Length")) > BYTES_MAX) return answer(413);

    const body = await request.text();
    if (body.length > BYTES_MAX) return answer(413);
    let counts;
    try {
      counts = JSON.parse(body);
    } catch {
      return answer(400);
    }
    if (!Array.isArray(counts)) return answer(400);
    // A line that is no count is left out and the rest is taken: the game would send a refused batch again and again.
    const good = counts.slice(0, BATCH_MAX).map(cleanCount).filter(Boolean);
    // One limit for everybody, by lines and not by batches, so the address of a player is not needed for it.
    if (!(await env.LIMIT.limit({ key: "all", delta: Math.max(1, good.length) })).success) return answer(429);
    if (good.length) {
      try {
        await env.DB.prepare(
          "INSERT INTO counts (level, result, seconds, hero, version, platform) " +
          "SELECT value->>'level', value->>'result', value->>'seconds', value->>'hero', value->>'version', value->>'platform' FROM json_each(?1)",
        ).bind(JSON.stringify(good)).run();
      } catch {
        return answer(503); // the free day is used up, or the table is away: the game tries again after its next match
      }
    }
    return answer(204);
  },

  // Every year on 1 July (the cron trigger "0 3 1 7 *").
  async scheduled(event, env) {
    await env.DB.prepare("DELETE FROM counts").run();
  },
};
