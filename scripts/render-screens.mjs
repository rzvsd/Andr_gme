// Render rig for Home and Settings (harness/DESIGN-DIRECTION.md 6, WP-1c). Renders each screen state of the
// real game through dev/screens.html and checks the renders against the direction.
//
//   node scripts/render-screens.mjs --out <dir>            renders + checks; exit 1 when a check fails
//   node scripts/render-screens.mjs --out <dir> --before   "before" PNGs of today's Home (4 states x 3 sizes), no checks
//   node scripts/render-screens.mjs --self-test            checks the check functions on fixed data (no browser)
// Options:
//   --url <base>     dev server of THIS checkout (env RENDER_URL, default http://localhost:5183; npm run dev uses 5173).
//                    Before it renders, the rig fetches from the server (?raw; a .html through Vite's html-proxy) this
//                    file, dev/screens.html, src/ui/uiKit.js, the Menu and Settings scenes and every changed or new
//                    src/ and dev/ file of `git status`, and exits 2 when one differs from the file on disk. This proves
//                    the server serves these files as they are here; other files are only covered by the commit.
//   --pw <dir>       folder whose node_modules holds Playwright (env PLAYWRIGHT_DIR, default <os tmp>/claude/s/978769540162/scratchpad/pw).
//                    Playwright is never a project dependency.
//   --only <text>    only shots whose name contains <text> (comma list allowed)
//   --reduce         REDUCE FLASHING on (stored true); file names end in "-reduce" (after the size), and so do the
//                    report names (render-report-reduce.json, render-before-reduce.json)
// An empty shot plan (for example a wrong --only) exits 2 and writes no report.
//
// Shots: Home first, mid, daily, all and Settings rest, reset, privacy, about at 844x390, 891x411, 800x360
// (PNG at 2x), plus a 700x330 smoke of Home mid and Settings rest. The date is frozen with page.clock.install();
// after the boot the clock pauses at a fixed instant, the page restarts the fighter rig with a seeded Math.random,
// and the frames are stepped from there, so two runs draw the same pixels.
// Checks per shot (the kit log is window.__kitLog, written each frame by src/ui/uiKit.js):
//   scene      the expected scene is current, no page errors
//   reduce     getSettings().reduceFlashing in the page equals --reduce (the seed took effect)
//   dialog     Settings reset / privacy / about: the open dialog's title is START OVER? / PRIVACY / ABOUT;
//              every other state: no dialog open. dev/screens.html also fails the state when its tap hits no
//              control or opens no dialog.
//   kit-log    the kit log exists and is not empty
//   type-floor every text at a Home / Settings TYPE token in real px (t2 12, t1 16, d2 24, d1 32) within 0.5 px
//              (principle 4; d0 56 is for Result only, principle 5)
//   strings    Home draws at most 25 strings (principle 8); other screens report the count. A string is one
//              kitLabel() call (principle 8: "one kit label() call"), so each text segment of a kitLine counts.
//   primary    filled accent controls: Home 1, Settings 0, a dialog 1 (principle 1)
//   width      800x360: each text inside its owner rect minus the padding of its kit log kind (2.2): chip 12,
//              block 0 (an unboxed line spans its owner), toggle 0 (the words sit in the 104 px track), dialog title
//              and body 32, every other kind 16. A text whose owner holds a toggle track (a row label) must also end
//              16 before the track (direction 5.2 label slot). A text with no owner must stay inside GRID.left..GRID.right.
//              Fails when no text has a rect (nothing was checked).
//   accent     Home: mint outside the stage <= 7% of all pixels, the PLAY rect grown by 16 holds >= 85% (principle 3)
//   grid       Home and Settings without a dialog: rects on column starts and ends, edges on multiples of 4,
//              inside the band or the content area; exceptions (a) equal rows with 10 gaps, (b) children (principle 7).
//              The 12 px stacking rule is left to the layout tests (the Settings right column has an empty slot).
//   copy       copy lint (scripts/design-lint.mjs) on the drawn strings; only the sub line of the primary control
//              (a "sub" entry with the owner of a "primary" entry) has no word limit (gate C1)
//   overlap    700x330 smoke only: no two texts overlap
// Live fighter (not with --before; --only live runs it alone): the real game at "/" with no fixed clock, 844x390,
// after the cold start, the way back from a lost Result and the Daily card closing: at least 50% of the fighter's
// body box must be bright (luminance >= 70). PNGs live-<case>-844x390[-reduce].png.
// Kit log entry contract (src/ui/uiKit.js): { text, realPx, kind, rect, owner }. rect and owner are design px
// ({ x, y, width, height }); owner may also be a control id. kind "primary" once per primary control, "sub" for its
// sub line. A missing or empty kit log fails every check that reads it.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { DESIGN_BOX, GRID, HIT, TYPE, colX, designBoxTransform } from "../src/theme/tokens.js";
import { GOALS } from "../src/config/progress.js";
import { copyLint } from "./design-lint.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SIZES = [[844, 390], [891, 411], [800, 360]];
const SMOKE = [700, 330];
const DPR = 2;
const FIXED_TIME = new Date("2026-12-11T10:00:00").getTime(); // local time; Daily #11
const FREEZE_AT = FIXED_TIME + 120000; // boot must finish before this fake instant
const SETTLE_MS = 600; // frames stepped after the freeze: longer than MOTION.slowMs
const TOL = 0.5;

// DESIGN-DIRECTION.md 5.1 (Option 2).
export const STAGE = { x: 48, y: 96, width: 316, height: 288 };
export const PLAY = { x: 592, y: 296, width: 248, height: 88 };
const PLAY_GLOW = 16;
const ACCENT_MAX = 7;
const PLAY_SHARE_MIN = 85;
const HOME_STRING_MAX = 25;
const TYPE_PX = [TYPE.t2, TYPE.t1, TYPE.d2, TYPE.d1]; // Home and Settings; d0 is Result only (principle 5)
const PAD = 16;
const CHIP_PAD = 12;
// Padding per kit log kind (src/ui/uiKit.js); kinds not listed pad PAD.
const PAD_BY_KIND = { chip: CHIP_PAD, block: 0, toggle: 0, title: 32, body: 32 };

const STATES = {
  home: { scene: "menu", states: { first: 1, mid: 1, daily: 1, all: 1 } },
  settings: { scene: "settings", states: { rest: 0, reset: 1, privacy: 1, about: 1 } }, // value = filled primaries
};
const DIALOG_TITLES = { reset: "START OVER?", privacy: "PRIVACY", about: "ABOUT" }; // DESIGN-DIRECTION.md 5.2, 5.3
const DIALOG_STATES = new Set(Object.keys(DIALOG_TITLES));
const GOAL_LABELS = Object.values(GOALS).map((g) => g.label);

// ---------- geometry ----------

const asRect = (r) => {
  if (!r || typeof r !== "object") return null;
  const out = { x: Number(r.x), y: Number(r.y), width: Number(r.width ?? r.w), height: Number(r.height ?? r.h) };
  return Object.values(out).every(Number.isFinite) ? out : null;
};
const right = (r) => r.x + r.width;
const bottom = (r) => r.y + r.height;
const near = (a, b) => Math.abs(a - b) <= TOL;
const sameRect = (a, b) => near(a.x, b.x) && near(a.y, b.y) && near(a.width, b.width) && near(a.height, b.height);
const contains = (outer, inner) =>
  inner.x >= outer.x - TOL && inner.y >= outer.y - TOL && right(inner) <= right(outer) + TOL && bottom(inner) <= bottom(outer) + TOL;
const fmt = (r) => `(${r.x}, ${r.y}, ${r.width}, ${r.height})`;
const COL_STARTS = Array.from({ length: 12 }, (_, n) => colX(n));
const COL_ENDS = COL_STARTS.map((x) => x + GRID.col);
const onStart = (x) => COL_STARTS.some((s) => near(x, s));
const onEnd = (x) => COL_ENDS.some((e) => near(x, e));
const on4 = (v) => near(v, Math.round(v / 4) * 4);

// ---------- checks (pure; each returns { name, ok, note }) ----------

const texts = (log) => (log ?? []).filter((e) => typeof e.text === "string" && e.text.length > 0);
// Every check that reads the kit log fails without one: a missing log is not a pass.
const hasLog = (log) => Array.isArray(log) && log.length > 0;
const noLog = (name) => result(name, false, "no kit log");
const result = (name, ok, note) => ({ name, ok: Boolean(ok), note });
const list = (items, n = 4) => items.slice(0, n).join("; ") + (items.length > n ? `; +${items.length - n} more` : "");

export function checkKitLog(log) {
  return result("kit-log", Array.isArray(log) && log.length > 0, Array.isArray(log) ? `${log.length} entries` : "window.__kitLog missing");
}

export function checkTypeFloor(log) {
  if (!hasLog(log)) return noLog("type-floor");
  const bad = texts(log).filter((e) => !(e.realPx >= TYPE.floorReal - TOL) || !TYPE_PX.some((t) => near(e.realPx, t)));
  return result("type-floor", bad.length === 0, bad.length ? list(bad.map((e) => `"${e.text}" ${e.realPx} px`)) : `${texts(log).length} texts on tokens`);
}

export function checkStrings(log, max) {
  if (!hasLog(log)) return noLog("strings");
  const n = texts(log).length;
  return result("strings", (max == null || n <= max), max == null ? `${n} strings` : `${n} strings (max ${max})`);
}

const ownerKey = (e) => e.ownerId ?? (e.owner ? fmt(e.owner) : e.rect ? fmt(e.rect) : e.text);

export function checkPrimary(log, expected) {
  if (!hasLog(log)) return noLog("primary");
  const owners = new Set((log ?? []).filter((e) => e.kind === "primary").map(ownerKey));
  return result("primary", owners.size === expected, `${owners.size} filled accent control(s), expected ${expected}`);
}

// The owner is a rect (the kit today) or a control id. The padding comes from the kit log kind; the control
// (kind, part or a "map:" id) is only a fallback when the entry has no known kind. No owner: the content edges.
const CONTENT = { x: GRID.left, y: GRID.top, width: GRID.right - GRID.left, height: GRID.bottom - GRID.top };
function ownerOf(e, controls) {
  const c = e.owner
    ? controls.find((x) => [x.visual, x.touch].some((r) => r && sameRect(r, e.owner)))
    : controls.find((x) => x.id === e.ownerId);
  const rect = e.owner ?? c?.visual ?? c?.touch;
  if (!rect) return { rect: CONTENT, pad: 0, edge: true };
  if (e.kind != null && Object.hasOwn(PAD_BY_KIND, e.kind)) return { rect, pad: PAD_BY_KIND[e.kind] };
  const chip = c && (c.kind === "chip" || c.part === "chip" || c.id.startsWith("map:"));
  return { rect, pad: chip ? CHIP_PAD : PAD };
}

export function checkWidth(log, controls) {
  if (!hasLog(log)) return noLog("width");
  const bad = [];
  let checked = 0;
  let edge = 0;
  // Toggle tracks (the owner of a "toggle" entry): a row label must end PAD before the track in its row.
  const tracks = (log ?? []).filter((e) => e.kind === "toggle" && e.owner).map((e) => e.owner);
  for (const e of texts(log)) {
    if (!e.rect) continue;
    const owner = ownerOf(e, controls ?? []);
    checked += 1;
    if (owner.edge) edge += 1;
    let limit = right(owner.rect) - owner.pad;
    const track = e.kind !== "row" || owner.edge ? null : tracks.find((t) => contains(owner.rect, t) && !sameRect(owner.rect, t));
    if (track) limit = Math.min(limit, track.x - PAD);
    if (e.rect.x < owner.rect.x + owner.pad - TOL || right(e.rect) > limit + TOL) {
      bad.push(`"${e.text}" ${fmt(e.rect)} in ${owner.edge ? "content edges " : ""}${fmt(owner.rect)} pad ${owner.pad}${track ? `, ends by ${limit} (toggle)` : ""}`);
    }
  }
  if (checked === 0) return result("width", false, `${texts(log).length} texts, none has a rect: nothing checked`);
  return result("width", bad.length === 0, bad.length ? list(bad) : `${checked} texts fit (${edge} against the content edges)`);
}

export function checkDialog(data, state) {
  const want = DIALOG_TITLES[state] ?? null;
  const got = data.dialogTitle ?? null;
  if (want) return result("dialog", got === want, got ? `dialog "${got}", expected "${want}"` : `no dialog open, expected "${want}"`);
  return result("dialog", got == null, got ? `dialog "${got}" open, expected none` : "no dialog open");
}

export function checkReduce(data, reduce) {
  const got = data.reduceFlashing;
  return result("reduce", got === Boolean(reduce), `reduceFlashing ${got} in the page, expected ${Boolean(reduce)}`);
}

export function checkOverlap(log) {
  if (!hasLog(log)) return noLog("overlap");
  const t = texts(log).filter((e) => e.rect);
  const bad = [];
  for (let i = 0; i < t.length; i += 1) {
    for (let j = i + 1; j < t.length; j += 1) {
      const a = t[i].rect;
      const b = t[j].rect;
      const w = Math.min(right(a), right(b)) - Math.max(a.x, b.x);
      const h = Math.min(bottom(a), bottom(b)) - Math.max(a.y, b.y);
      if (w > TOL && h > TOL) bad.push(`"${t[i].text}" x "${t[j].text}"`);
    }
  }
  return result("overlap", bad.length === 0, bad.length ? list(bad) : `${t.length} texts, none overlap`);
}

export function checkGrid(controls) {
  const all = [];
  for (const c of controls) {
    for (const r of [c.touch, c.visual]) if (r && !all.some((x) => sameRect(x, r))) all.push(r);
  }
  // (b) a child inside another box is placed by the parent's padding.
  const top = all.filter((r) => !all.some((o) => o !== r && contains(o, r) && !sameRect(o, r)));
  // (a) a row of equal controls: same y, height and width, inner gaps exactly HIT.touchGap.
  const rows = [];
  for (const r of top) {
    const row = rows.find((g) => near(g[0].y, r.y) && near(g[0].height, r.height) && near(g[0].width, r.width));
    if (row) row.push(r);
    else rows.push([r]);
  }
  const bad = [];
  const grouped = new Set();
  for (const row of rows) {
    if (row.length < 2) continue;
    row.sort((a, b) => a.x - b.x);
    const gaps = row.slice(1).map((r, i) => r.x - right(row[i]));
    if (!gaps.every((g) => near(g, HIT.touchGap))) continue;
    row.forEach((r) => grouped.add(r));
    if (!onStart(row[0].x) || !onEnd(right(row[row.length - 1]))) bad.push(`row ${row.map(fmt).join(" ")} not on column lines`);
  }
  for (const r of top) {
    if (!grouped.has(r) && (!onStart(r.x) || !onEnd(right(r)))) bad.push(`${fmt(r)} not on a column start and end`);
  }
  for (const r of all) {
    if (!on4(r.y) || !on4(bottom(r))) bad.push(`${fmt(r)} edge not on 4`);
    const inBand = r.y >= GRID.bandTop - TOL && bottom(r) <= GRID.bandBottom + TOL;
    const inContent = r.y >= GRID.top - TOL && bottom(r) <= GRID.bottom + TOL;
    if (!inBand && !inContent) bad.push(`${fmt(r)} outside the band and the content area`);
  }
  return result("grid", controls.length > 0 && bad.length === 0, controls.length ? (bad.length ? list(bad) : `${all.length} rects on the grid`) : "no controls");
}

// Mint pixels on a screenshot (RGBA bytes). Self-contained: it also runs inside the browser.
export function accentStats(data, width, height, viewW, viewH, stage, play, grow, boxW, boxH) {
  const s = Math.min(viewW / boxW, viewH / boxH);
  const ox = (viewW - boxW * s) / 2;
  const oy = (viewH - boxH * s) / 2;
  const dpr = width / viewW;
  const box = (r, g) => [(ox + (r.x - g) * s) * dpr, (oy + (r.y - g) * s) * dpr, (ox + (r.x + r.width + g) * s) * dpr, (oy + (r.y + r.height + g) * s) * dpr];
  const st = box(stage, 0);
  const pl = box(play, grow);
  const inside = (b, x, y) => x >= b[0] && x < b[2] && y >= b[1] && y < b[3];
  let mint = 0;
  let out = 0;
  let inPlay = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      const r = data[i] / 255;
      const g = data[i + 1] / 255;
      const b = data[i + 2] / 255;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const v = max;
      const sat = max === 0 ? 0 : (max - min) / max;
      if (v <= 0.35 || sat <= 0.25) continue;
      const d = max - min;
      let h = max === r ? (g - b) / d : max === g ? 2 + (b - r) / d : 4 + (r - g) / d;
      h = ((h * 60) % 360 + 360) % 360;
      if (h < 144 || h > 180) continue;
      mint += 1;
      if (inside(st, x, y)) continue;
      out += 1;
      if (inside(pl, x, y)) inPlay += 1;
    }
  }
  const total = width * height;
  return { allPct: (100 * mint) / total, outsidePct: (100 * out) / total, playPct: out ? (100 * inPlay) / out : 0 };
}

export function checkAccent(stats) {
  const ok = stats.outsidePct <= ACCENT_MAX && stats.playPct >= PLAY_SHARE_MIN;
  return result("accent", ok, `outside stage ${stats.outsidePct.toFixed(2)}% (max ${ACCENT_MAX}), PLAY holds ${stats.playPct.toFixed(0)}% (min ${PLAY_SHARE_MIN})`);
}

export function checkCopy(log, controls, dialog) {
  if (!hasLog(log)) return noLog("copy");
  // The PLAY sub line has no word limit: a text of the primary control (kind "primary", a "sub" with the owner of a
  // "primary" entry, or an owner id whose control is primary). A secondary button's sub line keeps the 3-word limit.
  const primaryOwners = new Set((log ?? []).filter((e) => e.kind === "primary").map(ownerKey));
  const primaryOwned = (e) => e.kind === "primary" || (e.kind === "sub" && primaryOwners.has(ownerKey(e))) || (controls ?? []).find((c) => c.id === e.ownerId)?.kind === "primary";
  const t = texts(log);
  const problems = copyLint(t.map((e) => e.text), { dialog, longLabels: GOAL_LABELS, exempt: t.filter(primaryOwned).map((e) => e.text) });
  return result("copy", problems.length === 0, problems.length ? list(problems.map((p) => `${p.rule} "${p.text}"${p.note ? ` ${p.note}` : ""}`)) : `${t.length} strings clean`);
}

// ---------- shots ----------

export function planShots({ before = false, reduce = false, only = [] } = {}) {
  const suffix = reduce ? "-reduce" : "";
  const shots = [];
  const add = (screen, state, [w, h], kind, name) => shots.push({ screen, state, w, h, kind, reduce, name: `${name}-${w}x${h}${suffix}` });
  if (before) {
    for (const state of Object.keys(STATES.home.states)) for (const size of SIZES) add("home", state, size, "before", `home-before-${state}`);
  } else {
    for (const [screen, { states }] of Object.entries(STATES)) {
      for (const state of Object.keys(states)) for (const size of SIZES) add(screen, state, size, "full", `${screen}-${state}`);
    }
    add("home", "mid", SMOKE, "smoke", "smoke-home-mid");
    add("settings", "rest", SMOKE, "smoke", "smoke-settings-rest");
  }
  return only.length ? shots.filter((s) => only.some((o) => s.name.includes(o))) : shots;
}

export function checksFor(shot, data, stats) {
  const rows = [];
  const scene = STATES[shot.screen].scene;
  const errs = [...new Set([data.error, ...data.errors].filter(Boolean).map((e) => String(e).split("\n")[0].replace(/^console: /, "")))];
  rows.push(result("scene", data.scene === scene && errs.length === 0, errs.length ? list(errs, 2) : `scene ${data.scene}`));
  rows.push(checkReduce(data, shot.reduce));
  if (shot.kind === "before") return rows;
  const log = data.kitLog;
  rows.push(checkKitLog(log));
  if (shot.kind === "smoke") {
    rows.push(checkOverlap(log));
    return rows;
  }
  const dialog = DIALOG_STATES.has(shot.state);
  rows.push(checkDialog(data, shot.state));
  rows.push(checkTypeFloor(log));
  rows.push(checkStrings(log, shot.screen === "home" ? HOME_STRING_MAX : null));
  rows.push(checkPrimary(log, STATES[shot.screen].states[shot.state]));
  if (shot.w === 800 && shot.h === 360) rows.push(checkWidth(log, data.controls));
  if (shot.screen === "home") rows.push(checkAccent(stats));
  if (!dialog) rows.push(checkGrid(data.controls));
  rows.push(checkCopy(log, data.controls, dialog));
  return rows;
}

// Runs in the page: the current scene, its controls and the kit log, as plain data.
function collect() {
  const asRect = (r) => {
    if (!r || typeof r !== "object") return null;
    const out = { x: Number(r.x), y: Number(r.y), width: Number(r.width ?? r.w), height: Number(r.height ?? r.h) };
    return Object.values(out).every(Number.isFinite) ? out : null;
  };
  const g = window.__game;
  const controls = (g?.currentScene?.controls ?? [])
    .filter((c) => c && !c.hidden)
    .map((c) => ({ id: String(c.id), kind: c.kind ?? null, part: c.part ?? null, touch: asRect(c.touch ?? c.rect), visual: asRect(c.visual) }));
  const kitLog = Array.isArray(window.__kitLog)
    ? window.__kitLog.map((e) => ({
        text: e?.text == null ? null : String(e.text),
        realPx: Number(e?.realPx),
        kind: e?.kind ?? null,
        rect: asRect(e?.rect),
        ownerId: typeof e?.owner === "string" ? e.owner : e?.owner?.id != null ? String(e.owner.id) : null,
        owner: typeof e?.owner === "string" ? null : asRect(e?.owner?.visual ?? e?.owner?.touch ?? e?.owner?.rect ?? e?.owner),
      }))
    : null;
  const dlg = g?.currentScene?.dlg;
  const dialogTitle = dlg && dlg.closingAtMs == null ? String(dlg.spec?.title ?? "") : null;
  return { scene: g?.currentSceneName ?? null, error: window.__screens?.error ?? null, reduceFlashing: window.__screens?.reduceFlashing ?? null, controls, kitLog, dialogTitle };
}

export async function renderShot(browser, helper, shot, opts) {
  const context = await browser.newContext({ viewport: { width: shot.w, height: shot.h }, deviceScaleFactor: DPR });
  // No Vite HMR socket: a file saved by another agent mid-run must not reload the page.
  await context.routeWebSocket(/./, () => {});
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
  try {
    await page.clock.install({ time: FIXED_TIME });
    const query = `screen=${shot.screen}&state=${shot.state}${opts.reduce ? "&reduce=1" : ""}`;
    // The page's module runs before the load event that goto() waits for, and its run() sets window.__screens
    // before its first await. So window.__screens still unset after goto() means the module never ran (for example
    // a renamed import in dev/screens.html, which Chrome reports only as a 404 console error): fail at once.
    // Every failure names the collected errors.
    try {
      await page.goto(`${opts.url}/dev/screens.html?${query}`);
      if (await page.evaluate(() => window.__screens == null)) throw new Error("dev/screens.html failed to load (its module did not run)");
      await page.waitForFunction(() => window.__screens?.ready === true, null, { timeout: 30000 });
    } catch (error) {
      throw new Error(`${String(error.message ?? error).split("\n")[0]}${errors.length ? ` | ${list(errors, 3)}` : ""}`);
    }
    const now = await page.evaluate(() => Date.now());
    if (now >= FREEZE_AT) throw new Error(`boot took past the freeze instant (${now - FIXED_TIME} ms)`);
    await page.clock.pauseAt(FREEZE_AT);
    await page.evaluate(() => window.__screens.freeze());
    await page.clock.runFor(SETTLE_MS);
    const data = { ...(await page.evaluate(collect)), errors };
    const file = join(opts.out, `${shot.name}.png`);
    const png = await page.screenshot({ path: file });
    let stats = null;
    if (shot.screen === "home" && shot.kind === "full") {
      stats = await helper.evaluate(
        async ({ b64, src, args }) => {
          const img = new Image();
          img.src = `data:image/png;base64,${b64}`;
          await img.decode();
          const c = document.createElement("canvas");
          c.width = img.width;
          c.height = img.height;
          const ctx = c.getContext("2d");
          ctx.drawImage(img, 0, 0);
          const fn = new Function(`return (${src})`)();
          return fn(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height, ...args);
        },
        { b64: png.toString("base64"), src: accentStats.toString(), args: [shot.w, shot.h, STAGE, PLAY, PLAY_GLOW, DESIGN_BOX.width, DESIGN_BOX.height] }
      );
    }
    return { file, data, stats };
  } finally {
    await context.close();
  }
}

// ---------- live fighter ----------
// The shots above freeze the clock, so they never run the real Home entrance. This check boots the real game at "/"
// (no fixed clock) and looks at the fighter after the three Home entries that run the reveal: the cold start, the
// way back from a Result, and the Daily card closing. It fails when the fighter's body is near black.
export const LIVE_CASES = ["cold-start", "after-match", "daily-card-close"];
const LIVE_SIZE = [844, 390];
const LIVE_WAIT_MS = 900; // past MOTION.revealMs (300) and the entrance (250), with headroom
export const LIVE_BRIGHT_MIN = 0.5; // share of body-box pixels with luminance >= LIVE_LUMA

// Share of bright pixels in a box (CSS px) of a screenshot (RGBA bytes). Self-contained: it runs in the browser.
export const LIVE_LUMA = 70;
export function brightShare(data, width, viewW, box, luma) {
  const dpr = width / viewW;
  const [x0, y0, x1, y1] = [box.x, box.y, box.x + box.width, box.y + box.height].map((v) => Math.round(v * dpr));
  let bright = 0;
  let all = 0;
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const i = (y * width + x) * 4;
      all += 1;
      if (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2] >= luma) bright += 1;
    }
  }
  return all ? bright / all : 0;
}

export async function liveFighter(browser, helper, opts) {
  const [w, h] = LIVE_SIZE;
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: DPR });
  await context.routeWebSocket(/./, () => {});
  // A played save with today's Daily done, so the Daily card can open. Written before the game boots.
  await context.addInitScript((reduce) => {
    const P = "bullet-dodge-arena:";
    for (const key of Object.keys(localStorage)) if (key.startsWith(P)) localStorage.removeItem(key);
    const d = new Date();
    const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    localStorage.setItem(`${P}progress_v1`, JSON.stringify({
      version: 1, stars: 12, matches: 4, wins: 2, tutorialDone: true, unlocked: ["thing:moon", "palette:mint"], seen: ["thing:moon", "palette:mint"],
      daily: { day, played: true, won: true, score: [3, 1], rounds: [true, false, true, true] },
    }));
    if (reduce) localStorage.setItem(`${P}settings`, JSON.stringify({ reduceFlashing: true }));
  }, Boolean(opts.reduce));
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  const rows = [];
  try {
    await page.goto(`${opts.url}/`);
    await page.waitForFunction(() => { const g = window.__game; if (g?.currentSceneName === "story_intro") g.currentScene.finish(g); return g?.currentSceneName === "menu"; }, null, { timeout: 30000 });
    const steps = {
      "cold-start": async () => {},
      "after-match": async () => {
        await page.evaluate(() => {
          // A loss: Result dims its fighter (dim 0.45), the case most likely to leave a dark rig behind.
          const progress = { won: false, breakdown: [{ label: "PLAYED", stars: 1 }], starsFrom: 12, starsTo: 13, rankFrom: 0, rankTo: 0, unlocked: [] };
          window.__game.switchScene("game_over", { daily: false, map: "tower", botRank: 0, stats: { p1Kills: 1, p2Kills: 3 }, progress });
        });
        await page.waitForTimeout(600);
        await page.evaluate(() => window.__game.switchScene("menu"));
      },
      "daily-card-close": async () => {
        await page.evaluate(() => window.__game.currentScene.openDailyCard());
        await page.waitForTimeout(400);
        await page.evaluate(() => window.__game.currentScene.closeDialog());
      },
    };
    for (const name of LIVE_CASES) {
      await steps[name]();
      await page.waitForTimeout(LIVE_WAIT_MS);
      // The body box: the middle of the rig, from the feet up, in CSS px (the kit transform of the page).
      const box = await page.evaluate(() => {
        const s = window.__game.currentScene;
        const f = { ...s.layoutBox.hero, rig: s.look.rig };
        const t = s.transform;
        const px = (x, y) => [t.offsetX + x * t.scale, t.offsetY + y * t.scale];
        const [x0, y0] = px(f.x - f.rig * 0.25, f.feetY - f.rig * 0.85);
        const [x1, y1] = px(f.x + f.rig * 0.25, f.feetY - f.rig * 0.1);
        return { x: x0, y: y0, width: x1 - x0, height: y1 - y0, dialog: Boolean(s.activeDialog?.()), scene: window.__game.currentSceneName };
      });
      const file = join(opts.out, `live-${name}-${w}x${h}${opts.reduce ? "-reduce" : ""}.png`);
      const png = await page.screenshot({ path: file });
      const share = await helper.evaluate(
        async ({ b64, src, args }) => {
          const img = new Image();
          img.src = `data:image/png;base64,${b64}`;
          await img.decode();
          const c = document.createElement("canvas");
          c.width = img.width;
          c.height = img.height;
          const ctx = c.getContext("2d");
          ctx.drawImage(img, 0, 0);
          return new Function(`return (${src})`)()(ctx.getImageData(0, 0, c.width, c.height).data, c.width, ...args);
        },
        { b64: png.toString("base64"), src: brightShare.toString(), args: [w, box, LIVE_LUMA] }
      );
      const ok = box.scene === "menu" && !box.dialog && share >= LIVE_BRIGHT_MIN && errors.length === 0;
      rows.push(result(`live ${name}`, ok, `${(share * 100).toFixed(1)}% bright body pixels (min ${LIVE_BRIGHT_MIN * 100}%), scene ${box.scene}${box.dialog ? ", dialog open" : ""}${errors.length ? ` | ${list(errors, 2)}` : ""}`));
    }
  } catch (error) {
    rows.push(result("live", false, String(error.message ?? error).split("\n")[0]));
  } finally {
    await context.close();
  }
  return rows;
}

// ---------- self-test ----------

export function selfTest() {
  const out = [];
  const check = (name, ok) => out.push({ name, ok: Boolean(ok) });
  const R = (x, y, width, height) => ({ x, y, width, height });
  const home = [
    { id: "settings", touch: R(660, 20, 180, 56), visual: R(660, 24, 180, 48) },
    { id: "stage", touch: R(48, 96, 316, 288) },
    { id: "plate", touch: R(116, 328, 180, 56) },
    { id: "map:tower", kind: "chip", touch: R(388, 228, 144, 56) },
    { id: "map:warehouse", kind: "chip", touch: R(542, 228, 144, 56) },
    { id: "map:spire", kind: "chip", touch: R(696, 228, 144, 56) },
    { id: "daily", touch: R(388, 296, 180, 88) },
    { id: "play", kind: "primary", touch: R(592, 296, 248, 88) },
  ];
  check("grid: direction 5.1 Home rects pass", checkGrid(home).ok);
  const settings = [
    { id: "back", touch: R(48, 20, 112, 56) },
    ...[96, 164, 232].map((y, i) => ({ id: `l${i}`, touch: R(48, y, 384, 56) })),
    ...[96, 164].map((y, i) => ({ id: `r${i}`, touch: R(456, y, 384, 56) })),
    { id: "reset", touch: R(48, 328, 384, 56) },
    { id: "privacy", touch: R(456, 328, 180, 56) },
    { id: "about", touch: R(660, 328, 180, 56) },
  ];
  check("grid: direction 5.2 Settings rects pass", checkGrid(settings).ok);
  check("grid: off-column rect fails", !checkGrid([{ id: "x", touch: R(50, 96, 316, 288) }]).ok);
  check("grid: edge off 4 fails", !checkGrid([{ id: "x", touch: R(48, 98, 316, 286) }]).ok);
  check("grid: rect across band and content fails", !checkGrid([{ id: "x", touch: R(48, 60, 112, 56) }]).ok);
  check("grid: chip row with 8 gaps fails", !checkGrid(home.map((c) => (c.id === "map:spire" ? { ...c, touch: R(694, 228, 146, 56) } : c))).ok);
  check("grid: no controls fails", !checkGrid([]).ok);

  const t = (text, realPx, extra = {}) => ({ text, realPx, kind: null, rect: null, owner: null, ownerId: null, ...extra });
  check("type-floor: tokens pass", checkTypeFloor([t("A", 12), t("B", 16.4), t("C", 24), t("D", 32)]).ok);
  check("type-floor: 11 px fails", !checkTypeFloor([t("A", 11)]).ok);
  check("type-floor: 14 px fails", !checkTypeFloor([t("A", 14)]).ok);
  check("type-floor: d0 56 px fails on Home and Settings", !checkTypeFloor([t("3 - 1", 56)]).ok);
  check("type-floor: missing log fails", !checkTypeFloor(null).ok);
  check("kit-log: empty fails", !checkKitLog([]).ok);
  check("an empty kit log fails the checks that read it", [checkTypeFloor([]), checkStrings([], 25), checkPrimary([], 0), checkWidth([], []), checkOverlap([]), checkCopy([], [], false)].every((r) => !r.ok));
  check("strings: 25 pass, 26 fail", checkStrings(Array(25).fill(t("A", 12)), 25).ok && !checkStrings(Array(26).fill(t("A", 12)), 25).ok);
  const primary = [t("PLAY", 32, { kind: "primary", ownerId: "play" }), t("VS HUNTER", 12, { kind: "primary", ownerId: "play" })];
  check("primary: label and sub line of one control count once", checkPrimary(primary, 1).ok);
  check("primary: two controls fail when 1 expected", !checkPrimary([...primary, t("CLOSE", 24, { kind: "primary", ownerId: "close" })], 1).ok);
  check("primary: 0 expected and 0 found pass", checkPrimary([t("BACK", 12)], 0).ok);
  const chip = [{ id: "map:tower", kind: "chip", touch: R(388, 228, 144, 56) }];
  check("width: text inside chip padding passes", checkWidth([t("TOWER", 12, { rect: R(400, 250, 120, 12), ownerId: "map:tower" })], chip).ok);
  check("width: text into chip padding fails", !checkWidth([t("WAREHOUSE", 12, { rect: R(395, 250, 130, 12), ownerId: "map:tower" })], chip).ok);
  check("width: owner rect form works", !checkWidth([t("X", 12, { rect: R(0, 0, 100, 12), owner: R(0, 0, 100, 56) })], []).ok);
  check("width: owner rect of a chip pads 12", checkWidth([t("TOWER", 12, { rect: R(400, 250, 120, 12), owner: R(388, 228, 144, 56) })], chip).ok);
  // Real kit entry shapes (src/ui/uiKit.js): owner is a rect, kind names the part.
  check("width: kit kind chip pads 12 with no matching control", checkWidth([t("WAREHOUSE", 12, { kind: "chip", rect: R(400, 250, 120, 12), owner: R(388, 228, 144, 56) })], []).ok);
  check("width: kit kind chip into its padding fails", !checkWidth([t("WAREHOUSE", 12, { kind: "chip", rect: R(395, 250, 130, 12), owner: R(388, 228, 144, 56) })], []).ok);
  check("width: block value flush right passes", checkWidth([t("12 DAYS", 12, { kind: "block", rect: R(740, 98, 100, 12), owner: R(388, 92, 452, 24) })], []).ok);
  check("width: block value past its owner fails", !checkWidth([t("12 DAYS", 12, { kind: "block", rect: R(745, 98, 100, 12), owner: R(388, 92, 452, 24) })], []).ok);
  check("width: toggle OFF at x+14 passes", checkWidth([t("OFF", 12, { kind: "toggle", rect: R(714, 106, 24, 12), owner: R(700, 100, 104, 36) })], []).ok);
  check("width: toggle word outside the track fails", !checkWidth([t("OFF", 12, { kind: "toggle", rect: R(698, 106, 24, 12), owner: R(700, 100, 104, 36) })], []).ok);
  check("width: dialog body pads 32", checkWidth([t("No ads.", 16, { kind: "body", rect: R(216, 190, 300, 16), owner: R(184, 76, 520, 308) })], []).ok
    && !checkWidth([t("No ads.", 16, { kind: "body", rect: R(200, 190, 300, 16), owner: R(184, 76, 520, 308) })], []).ok);
  check("width: row label pads 16", !checkWidth([t("MUSIC", 16, { kind: "row", rect: R(56, 170, 80, 16), owner: R(48, 164, 384, 56) })], []).ok);
  // Direction 5.2 row: 384 wide, toggle track 104 at x + w - 16 - 104 = 312, so the label ends by 312 - 16 = 296.
  const track = (x) => [t("OFF", 12, { kind: "toggle", rect: R(x + 14, 186, 24, 12), owner: R(x, 174, 104, 36) }), t("ON", 12, { kind: "toggle", rect: R(x + 70, 186, 16, 12), owner: R(x, 174, 104, 36) })];
  check("width: row label before its toggle passes", checkWidth([t("MUSIC", 16, { kind: "row", rect: R(64, 184, 80, 16), owner: R(48, 164, 384, 56) }), ...track(312)], []).ok);
  check("width: row label under its toggle fails", !checkWidth([t("REDUCE FLASHING NOW", 16, { kind: "row", rect: R(64, 184, 300, 16), owner: R(48, 164, 384, 56) }), ...track(312)], []).ok);
  check("width: a toggle in another row does not limit the label", checkWidth([t("MUSIC", 16, { kind: "row", rect: R(64, 184, 300, 16), owner: R(48, 164, 384, 56) }), ...track(720)], []).ok);
  check("width: text with no owner inside the content edges passes", checkWidth([t("SETTINGS", 24, { rect: R(184, 36, 120, 24) })], []).ok);
  check("width: text with no owner past GRID.right fails", !checkWidth([t("SETTINGS", 24, { rect: R(800, 36, 120, 24) })], []).ok);
  check("width: texts with no rect fail (nothing checked)", !checkWidth([t("A", 12), t("B", 12)], []).ok);
  check("dialog: reset needs START OVER?", checkDialog({ dialogTitle: "START OVER?" }, "reset").ok && !checkDialog({ dialogTitle: "PRIVACY" }, "reset").ok);
  check("dialog: privacy with no dialog fails", !checkDialog({ dialogTitle: null }, "privacy").ok);
  check("dialog: rest with a dialog open fails", !checkDialog({ dialogTitle: "ABOUT" }, "rest").ok && checkDialog({ dialogTitle: null }, "mid").ok);
  check("reduce: page value must equal the flag", checkReduce({ reduceFlashing: true }, true).ok && !checkReduce({ reduceFlashing: false }, true).ok && !checkReduce({ reduceFlashing: null }, false).ok);
  check("grid: rows group within 0.5 px", checkGrid([{ id: "a", touch: R(388, 228, 144, 56) }, { id: "b", touch: R(542, 228.3, 144, 56) }, { id: "c", touch: R(696, 228, 144, 56) }]).ok);
  check("overlap: apart passes", checkOverlap([t("A", 12, { rect: R(0, 0, 10, 10) }), t("B", 12, { rect: R(10, 0, 10, 10) })]).ok);
  check("overlap: crossing fails", !checkOverlap([t("A", 12, { rect: R(0, 0, 10, 10) }), t("B", 12, { rect: R(5, 5, 10, 10) })]).ok);
  check("copy: 4-word caps label fails", !checkCopy([t("TAP HERE TO PLAY", 12)], [], false).ok);
  const playR = R(592, 296, 248, 88);
  check("copy: goal label and PLAY sub line pass", checkCopy([t("WIN A ROUND, NO HITS", 12), t("PLAY", 32, { kind: "primary", owner: playR }), t("ROOKIE · FIRST TO 3 WINS", 12, { kind: "sub", owner: playR })], [], false).ok);
  check("copy: a secondary sub line of 4 words fails", !checkCopy([t("DAILY", 16, { kind: "secondary", owner: R(388, 296, 180, 88) }), t("PLAYED TODAY, BACK TOMORROW", 12, { kind: "sub", owner: R(388, 296, 180, 88) }), t("PLAY", 32, { kind: "primary", owner: playR })], [], false).ok);

  // Accent: a 891x411 view at 1x, mint #5ef0b8 painted into rects.
  const W = 891;
  const H = 411;
  const img = new Uint8ClampedArray(W * H * 4);
  const paint = (r, rgb) => {
    for (let y = r.y; y < r.y + r.height; y += 1) for (let x = r.x; x < r.x + r.width; x += 1) img.set([...rgb, 255], (y * W + x) * 4);
  };
  paint(PLAY, [0x5e, 0xf0, 0xb8]);
  let s = accentStats(img, W, H, W, H, STAGE, PLAY, PLAY_GLOW, DESIGN_BOX.width, DESIGN_BOX.height);
  check("accent: PLAY alone is 5.96% and holds 100%", near(s.outsidePct, (100 * PLAY.width * PLAY.height) / (W * H)) && s.playPct === 100);
  check("accent: PLAY alone passes", checkAccent(s).ok);
  paint(R(100, 120, 100, 100), [0x5e, 0xf0, 0xb8]);
  s = accentStats(img, W, H, W, H, STAGE, PLAY, PLAY_GLOW, DESIGN_BOX.width, DESIGN_BOX.height);
  check("accent: mint inside the stage is not counted outside", s.playPct === 100 && s.allPct > s.outsidePct);
  paint(R(388, 100, 300, 40), [0x5e, 0xf0, 0xb8]);
  s = accentStats(img, W, H, W, H, STAGE, PLAY, PLAY_GLOW, DESIGN_BOX.width, DESIGN_BOX.height);
  check("accent: mint outside PLAY lowers its share and fails", s.playPct < PLAY_SHARE_MIN && !checkAccent(s).ok);
  paint(R(388, 150, 100, 40), [0xff, 0x5e, 0x57]);
  check("accent: team red is not mint", near(accentStats(img, W, H, W, H, STAGE, PLAY, PLAY_GLOW, DESIGN_BOX.width, DESIGN_BOX.height).outsidePct, s.outsidePct));
  const t2 = designBoxTransform(800, 360);
  check("box transform matches tokens", near(t2.scale, Math.min(800 / DESIGN_BOX.width, 360 / DESIGN_BOX.height)));
  check("plan: 26 shots, before: 12", planShots().length === 26 && planShots({ before: true }).length === 12);
  check("plan: --only with the size matches a reduce shot", planShots({ reduce: true, only: ["home-mid-844x390"] }).map((x) => x.name).join() === "home-mid-844x390-reduce");
  check("plan: a wrong --only plans nothing", planShots({ only: ["nope"] }).length === 0);
  check("out path: inside the repo is relative", shownPath("D:/repo/harness/evidence/T-94", "D:/repo") === "harness/evidence/T-94");
  check("out path: another drive or .. shows <out>", shownPath("C:/Users/x/tmp/out", "D:/repo") === "<out>" && shownPath("D:/other", "D:/repo") === "<out>");
  check("server: export default with a source map decodes", servedText("a.js", 'export default "x\\ny"\n//# sourceMappingURL=data:application/json;base64,AA==') === "x\ny");
  check("server: plain raw body passes through", servedText("a.mjs", "const a = 1;\n") === "const a = 1;\n");
  check("server: html-proxy drops Vite ?t= and the source map", servedText("p.html", 'import("/src/main.js?t=17");\n//# sourceMappingURL=data:x') === 'import("/src/main.js");'
    && diskText("p.html", '<p>x</p><script type="module">import("/src/main.js");</script>') === 'import("/src/main.js");');
  check("server: a BOM file served plain equals the disk text", sameText("const a = 1;\n", "\uFEFFconst a = 1;\r\n"));
  check("server: a changed file still differs", !sameText("const a = 1;\n", "\uFEFFconst a = 2;\n"));
  return out;
}

// ---------- CLI ----------

// The server must serve this checkout: each file below, as the server serves it, must equal the file on disk.
const SERVED_FILES = ["scripts/render-screens.mjs", "dev/screens.html", "src/ui/uiKit.js", "src/scenes/MenuScene.js", "src/scenes/SettingsScene.js"];

// Vite answers ?raw with the file or with export default "<file>", plus a source map comment. An .html file is
// compared by its first inline module script (Vite's html-proxy); Vite may add ?t=<n> to its imports.
export function servedText(path, body) {
  const b = body.replace(/\n?\/\/# sourceMappingURL=\S*\s*$/, "");
  if (path.endsWith(".html")) return b.replace(/\?t=\d+&/g, "?").replace(/[?&]t=\d+/g, "");
  return b.startsWith("export default ") ? JSON.parse(b.slice(15).replace(/;?\s*$/, "")) : b;
}
// A fetch body loses a leading BOM (res.text() decodes it away) while readFileSync keeps it; line ends may differ.
export const sameText = (a, b) => {
  const norm = (t) => t.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  return norm(a) === norm(b);
};
export function diskText(path, text) {
  if (!path.endsWith(".html")) return text;
  return text.match(/<script type="module">([\s\S]*?)<\/script>/)?.[1] ?? text;
}

async function checkServer(url) {
  // -uall lists each new file, not only its folder.
  const changed = (git("status", "--porcelain", "--untracked-files=all", "--", "src", "dev") ?? "").split("\n").filter(Boolean)
    .map((l) => l.slice(3).split(" -> ").pop().replace(/^"|"$/g, ""))
    .filter((f) => /^(src|dev)\/.*\.(js|mjs|html)$/.test(f) && existsSync(join(ROOT, f)));
  const files = [...new Set([...SERVED_FILES, ...changed])];
  // Vite fills its html-proxy cache (?html-proxy&index=0.js) only when it serves the page, so a fresh server answers
  // 500 and an edited page gives a stale module. Serve each page once first.
  for (const file of files.filter((f) => f.endsWith(".html"))) {
    try {
      const res = await fetch(`${url}/${file}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await res.arrayBuffer();
    } catch (error) {
      throw new Error(`cannot read ${file} from ${url} (${error.message ?? error}); start the dev server of this checkout`);
    }
  }
  for (const file of files) {
    let served;
    try {
      const res = await fetch(`${url}/${file}${file.endsWith(".html") ? "?html-proxy&index=0.js" : "?raw"}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      served = servedText(file, await res.text());
    } catch (error) {
      throw new Error(`cannot read ${file} from ${url} (${error.message ?? error}); start the dev server of this checkout`);
    }
    if (!sameText(served, diskText(file, readFileSync(join(ROOT, file), "utf8")))) {
      throw new Error(`${url} serves another checkout or an older copy: its ${file} differs from the file on disk`);
    }
  }
  return files.length;
}

function git(...args) {
  try {
    return execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).replace(/\s+$/, "");
  } catch {
    return null;
  }
}

// Which code the renders show: the commit and the files that differ from it.
function gitState() {
  const status = git("status", "--porcelain");
  return { head: git("rev-parse", "HEAD"), dirty: status == null ? null : status.split("\n").filter(Boolean) };
}

// The out folder relative to the repo; outside it (another drive, or ..) only "<out>", so no user path is printed.
export function shownPath(out, root = ROOT) {
  const rel = relative(root, out).replaceAll("\\", "/");
  return rel === "" ? "." : isAbsolute(rel) || rel.startsWith("..") ? "<out>" : rel;
}

function parseArgs(argv) {
  const opts = { out: null, url: process.env.RENDER_URL || "http://localhost:5183", pw: process.env.PLAYWRIGHT_DIR || join(tmpdir(), "claude/s/978769540162/scratchpad/pw"), only: [], before: false, reduce: false, selfTest: false };
  const value = (i, flag) => {
    const v = argv[i];
    if (v == null || v.startsWith("--") || !v.trim()) throw new Error(`${flag} needs a value`);
    return v;
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--out") opts.out = resolve(ROOT, value(++i, a));
    else if (a === "--url") opts.url = value(++i, a).replace(/\/$/, "");
    else if (a === "--pw") opts.pw = value(++i, a);
    else if (a === "--only") opts.only = value(++i, a).split(",").filter(Boolean);
    else if (a === "--before") opts.before = true;
    else if (a === "--reduce") opts.reduce = true;
    else if (a === "--self-test") opts.selfTest = true;
    else throw new Error(`unknown argument ${a}`);
  }
  return opts;
}

async function main(argv) {
  const opts = parseArgs(argv);
  if (opts.selfTest) {
    const rows = selfTest();
    for (const r of rows) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}`);
    const failed = rows.filter((r) => !r.ok).length;
    console.log(`SELF-TEST ${rows.length - failed} passed, ${failed} failed`);
    return failed ? 1 : 0;
  }
  if (!opts.out) throw new Error("--out <dir> is required (for example harness/evidence/T-xx)");
  const shots = planShots(opts);
  const live = !opts.before && (opts.only.length === 0 || opts.only.some((o) => "live-fighter".includes(o)));
  if (shots.length === 0 && !live) {
    console.error(`no shots match --only ${opts.only.join(",")}; nothing rendered, no report written`);
    return 2;
  }
  const source = gitState();
  const servedCount = await checkServer(opts.url);
  let chromium;
  try {
    ({ chromium } = createRequire(join(opts.pw, "package.json"))("playwright"));
  } catch {
    // Node's own message holds the require stack and the user's path; print neither.
    console.error("cannot load playwright from --pw (or PLAYWRIGHT_DIR); install it in a scratch folder and pass that folder");
    return 2;
  }
  // Only after Playwright loads, so a bad --pw leaves no empty out folder behind.
  mkdirSync(opts.out, { recursive: true });
  console.log(`RENDER ${shots.length} shots${live ? " + live fighter" : ""} from ${opts.url} (${servedCount} files match the disk) into ${shownPath(opts.out)}`);
  const browser = await chromium.launch();
  const helper = await (await browser.newContext()).newPage();
  const report = { url: opts.url, date: new Date(FIXED_TIME).toString(), dpr: DPR, reduce: opts.reduce, source, shots: [] };
  let failed = 0;
  try {
    for (const shot of shots) {
      let rows;
      let strings = [];
      try {
        const { data, stats } = await renderShot(browser, helper, shot, opts);
        rows = checksFor(shot, data, stats);
        strings = texts(data.kitLog).map((e) => e.text);
        if (stats) report.accent = { ...report.accent, [shot.name]: stats };
      } catch (error) {
        rows = [result("render", false, String(error.message ?? error).split("\n")[0])];
      }
      const bad = rows.filter((r) => !r.ok).length;
      failed += bad;
      report.shots.push({ name: shot.name, file: `${shot.name}.png`, checks: rows, strings });
      console.log(`${bad ? "FAIL" : "PASS"}  ${shot.name}`);
      for (const r of rows) console.log(`      ${r.ok ? "ok  " : "FAIL"} ${r.name}: ${r.note}`);
    }
    if (live) {
      const rows = await liveFighter(browser, helper, opts);
      const bad = rows.filter((r) => !r.ok).length;
      failed += bad;
      report.shots.push({ name: `live-fighter${opts.reduce ? "-reduce" : ""}`, checks: rows, strings: [] });
      console.log(`${bad ? "FAIL" : "PASS"}  live-fighter${opts.reduce ? "-reduce" : ""}`);
      for (const r of rows) console.log(`      ${r.ok ? "ok  " : "FAIL"} ${r.name}: ${r.note}`);
    }
  } finally {
    await browser.close();
  }
  const checks = report.shots.flatMap((s) => s.checks);
  report.summary = { shots: report.shots.length, checks: checks.length, failed };
  writeFileSync(join(opts.out, `${opts.before ? "render-before" : "render-report"}${opts.reduce ? "-reduce" : ""}.json`), `${JSON.stringify(report, null, 2)}\n`);
  console.log(`RENDER ${report.shots.length} shots, ${checks.length - failed} checks passed, ${failed} failed`);
  return failed ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).then(
    (code) => (process.exitCode = code),
    (error) => {
      console.error(String(error.message ?? error));
      process.exitCode = 2;
    }
  );
}
