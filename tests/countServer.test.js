import { describe, expect, it, vi } from "vitest";
import server from "../server/play-counts/worker.js";
import { COUNT_FIELDS, COUNT_MATCHES, COUNT_RESULTS } from "../src/config/playCounts.js";

// The count server (T-401, A-401): it takes a batch of the game, and gives nothing back.
const GAME = "https://rzvsd.github.io";
const COUNT = { level: 3, result: "win", seconds: 61, hero: "dot", version: "1.0.0 r4", platform: "web" };

async function send(body, { method = "POST", path = "/add", origin = GAME, free = true, broken = false } = {}) {
  const run = vi.fn(async () => { if (broken) throw new Error("daily limit"); });
  const bind = vi.fn(() => ({ run }));
  const env = { DB: { prepare: vi.fn(() => ({ bind })) }, LIMIT: { limit: vi.fn(async () => ({ success: free })) } };
  const headers = { "CF-Connecting-IP": "192.0.2.7", ...(origin ? { Origin: origin } : {}) };
  const hasBody = method === "POST";
  const answer = await server.fetch(new Request(`https://counts.example${path}`, { method, headers, ...(hasBody ? { body: typeof body === "string" ? body : JSON.stringify(body) } : {}) }), env);
  return { status: answer.status, headers: answer.headers, text: await answer.text(), rows: bind.mock.calls.length ? JSON.parse(bind.mock.calls[0][0]) : null, env };
}

describe("the count server", () => {
  it("takes every kind of count the game makes, from the web game and from the app", async () => {
    const batch = [COUNT, ...COUNT_MATCHES.map((level) => ({ ...COUNT, level })), ...COUNT_RESULTS.map((result) => ({ ...COUNT, result, platform: "app" }))];
    for (const origin of [GAME, "https://localhost"]) {
      const { status, rows, headers } = await send(batch, { origin });
      expect([status, headers.get("Access-Control-Allow-Origin")]).toEqual([204, origin]);
      expect(rows).toEqual(batch);
    }
  });

  it("keeps the six fields only, and leaves out what is no count", async () => {
    const { status, rows } = await send([{ ...COUNT, email: "a@b", ip: "1.2.3.4" }, null, 7, { ...COUNT, level: 0 }, { ...COUNT, seconds: "61" }, { ...COUNT, hero: "<b>" }, { ...COUNT, version: "x".repeat(30) }]);
    expect(status).toBe(204);
    expect(rows).toEqual([COUNT]);
    expect(Object.keys(rows[0]).sort()).toEqual([...COUNT_FIELDS].sort());
  });

  it("gives no counts to anybody", async () => {
    for (const method of ["GET", "HEAD", "PUT", "DELETE"]) {
      const { status, text, env } = await send(null, { method });
      expect(status, method).toBe(405);
      expect(text).not.toMatch(/dot|win/);
      expect(env.DB.prepare).not.toHaveBeenCalled();
    }
    for (const path of ["/", "/counts", "/add/"]) expect((await send(null, { method: "GET", path })).status, path).toBe(404);
  });

  it("answers the question a browser asks before it sends", async () => {
    const { status, headers } = await send(null, { method: "OPTIONS" });
    expect([status, headers.get("Access-Control-Allow-Methods"), headers.get("Access-Control-Allow-Headers")]).toEqual([204, "POST", "Content-Type"]);
    expect((await send(null, { method: "OPTIONS", origin: "https://other.example" })).headers.get("Access-Control-Allow-Origin")).toBeNull();
  });

  it("refuses other senders, a flood, too much and nonsense, and never needs the address of the sender", async () => {
    for (const origin of ["https://other.example", null]) expect((await send([COUNT], { origin })).status).toBe(403);
    const flood = await send([COUNT], { free: false });
    expect([flood.status, flood.rows]).toEqual([429, null]);
    expect((await send([COUNT, null, COUNT])).env.LIMIT.limit).toHaveBeenCalledWith({ key: "all", delta: 2 }); // by lines
    expect((await send("x".repeat(70000))).status).toBe(413);
    const text = vi.fn();
    const announced = { url: "https://counts.example/add", method: "POST", headers: new Map([["Origin", GAME], ["Content-Length", "70000"]]), text };
    expect([(await server.fetch(announced, {})).status, text.mock.calls.length]).toEqual([413, 0]); // not even read
    for (const body of ["{", "7", "{}"]) expect((await send(body)).status, body).toBe(400);
    expect((await send(Array(300).fill(COUNT))).rows).toHaveLength(200);
    expect((await send([COUNT], { broken: true })).status).toBe(503); // not 2xx: the game keeps the batch
  });

  it("takes a kind of match that a later version adds, but no free text", async () => {
    const { rows } = await send(["event", "a", "Event", "my name is", "x".repeat(13), "7"].map((level) => ({ ...COUNT, level })));
    expect(rows.map((r) => r.level)).toEqual(["event"]);
  });

  it("empties the table once a year, as the privacy policy says", async () => {
    const run = vi.fn(async () => {});
    const prepare = vi.fn(() => ({ run }));
    await server.scheduled({}, { DB: { prepare } });
    expect([prepare.mock.calls, run.mock.calls.length]).toEqual([[["DELETE FROM counts"]], 1]);
  });
});
