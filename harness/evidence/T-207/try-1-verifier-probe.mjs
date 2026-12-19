// Independent check: v1 code (HEAD copy) against the working tree. Args: <old root> <new root>
import { pathToFileURL } from "node:url";
const [o, n] = process.argv.slice(2);
const imp = (r, f) => import(pathToFileURL(`${r}/src/${f}`).href);
const store = new Map(); let writes = [];
globalThis.localStorage = { setItem: (k, v) => { writes.push(k.split(":")[1]); store.set(k, String(v)); }, getItem: (k) => store.get(k) ?? null, removeItem: (k) => store.delete(k) };
const O = await imp(o, "config/progress.js"), N = await imp(n, "config/progress.js"), R = await imp(n, "hero/roster.js"), H = await imp(n, "scenes/versus/versusHeroLayer.js").catch((e) => ({ err: e.message }));
let bad = 0; const ok = (name, c, info = "") => { if (!c) bad++; console.log(c ? "ok  " : "FAIL", name, info); };
const MAP = { pudd: "bonkle", chonk: "lug", ninja: "fizz", vector: "taper" };
// 1. daily seeds, 2026-12-01 + 400 days
let diff = 0; for (let i = 0; i < 400; i++) { const d = new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10); const a = O.dailyFor(d), b = N.dailyFor(d); if (JSON.stringify({ ...a, botHero: MAP[a.botHero] }) !== JSON.stringify(b)) diff++; }
ok("daily duel same for 400 days", diff === 0, `differences ${diff}`);
// 2. real v1 saves made by the v1 code at every length, then migrated
let lost = 0, notIdem = 0, backup = 0, worst = "";
for (let len = 0; len <= 120; len++) {
  store.clear(); writes = [];
  let s = O.createProgress();
  for (let i = 0; i < len; i++) s = O.recordMatch(O.openDay(s, `2026-12-${String(1 + (i >> 3)).padStart(2, "0")}`), { won: i % 3 !== 2, playerScore: 3, botScore: i % 5, rounds: [true], daily: i % 8 === 0, lockers: 1 }, `2026-12-${String(1 + (i >> 3)).padStart(2, "0")}`).state;
  O.saveProgress(s); const raw = store.get("bullet-dodge-arena:progress_v1"); writes = [];
  const m = N.loadProgress();
  for (const [kind, ids] of [["hero", Object.keys(MAP)], ["hat", ["beanie", "headband", "tophat", "fez", "bucket", "none"]], ["palette", ["mint", "coral", "sky", "lemon", "lavender", "bone"]], ["map", ["tower", "warehouse", "spire"]]])
    for (const id of ids) if (O.isUnlocked(s, kind, id) && !N.isUnlocked(m, kind, kind === "hero" ? MAP[id] : id)) { lost++; worst = `${len} ${kind}:${id}`; }
  if (m.stars !== s.stars || m.wins !== s.wins || m.botRank !== s.botRank) lost++;
  if (JSON.stringify(N.normalizeProgress(JSON.parse(JSON.stringify(m)))) !== JSON.stringify(m)) notIdem++;
  N.saveProgress(m); N.saveProgress(m); N.saveProgress(N.loadProgress());
  if (store.get("bullet-dodge-arena:progress_v1_backup") !== raw || writes.filter((w) => w === "progress_v1_backup").length !== 1 || writes[0] !== "progress_v1_backup") backup++;
}
ok("121 v1 saves lose nothing", lost === 0, `lost ${lost} ${worst}`);
ok("migration is idempotent", notIdem === 0); ok("backup written once, first, byte for byte", backup === 0);
// 3. older build writes into the v2 save, then reload
store.clear(); let s = N.createProgress(); s.stars = 100; N.saveProgress(s);
let v1 = O.loadProgress(); v1 = { ...v1, unlocked: [...v1.unlocked, "hero:ninja", "hero:fizz"], equipped: { ...v1.equipped, hero: "vector" } }; O.saveProgress(v1);
const c = N.loadProgress(); ok("re-dirtied save is clean", !JSON.stringify([c.unlocked, c.seen, c.equipped]).match(/pudd|chonk|ninja|vector|original/) && c.equipped.hero === "taper" && new Set(c.unlocked).size === c.unlocked.length, JSON.stringify(c.unlocked));
// 4. garbage
let threw = 0; const junk = [null, 0, 1, "", "x", [], {}, NaN, true, { a: 1 }, [null, {}, 3], -5, "hero:pudd"];
for (const f of Object.keys(N.createProgress())) for (const j of junk) { try { const g = N.normalizeProgress({ [f]: j }); N.recordMatch(g, { won: true, playerScore: 3, botScore: 0, rounds: [true], daily: true }, "2026-12-20"); R.kindled(g); N.isUnlocked(g, "hero", "fizz"); } catch (e) { threw++; if (threw < 6) console.log("   threw", f, JSON.stringify(j), e.message); } }
for (const j of ["{broken", "null", "7", "\"x\"", "[]"]) { store.set("bullet-dodge-arena:progress_v1", j); try { N.saveProgress(N.loadProgress()); } catch (e) { threw++; console.log("   threw raw", j, e.message); } }
ok("garbage never throws", threw === 0, `threw ${threw}`);
// 5. roster
const kinds = ["free", "firstWin", "road", "variety", "daily", "secret", "rounds", "rank"];
ok("8 entries, one earn rule each", R.ROSTER.length === 8 && R.ROSTER.every((e) => e.earn && !Array.isArray(e.earn) && kinds.includes(e.earn.kind)), R.ROSTER.map((e) => `${e.id}=${e.earn.kind}${e.earn.value ?? ""}${e.ready ? "" : "(no def)"}`).join(" "));
ok("DAILY_HEROES in ROSTER", N.DAILY_HEROES.every((id) => R.ROSTER.some((e) => e.id === id)), N.DAILY_HEROES.join(" "));
console.log("info getHeroDef in the working tree:", H.getHeroDef ? ["bonkle", "lug", "fizz", "taper"].map((id) => `${id}->${H.getHeroDef(id)?.id}`).join(" ") : H.err ?? "not exported");
console.log(bad ? `${bad} FAILED` : "all probes ok"); process.exit(bad ? 1 : 0);
