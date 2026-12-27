// RECORDS, the third tab of the Star Book (harness/design/lobby.md 8): what a player has done, as a shelf of trophies.
// recordsOf() reads the numbers from the save and nothing else; drawRecords() paints them. A trophy that is not won yet is
// a pale shape on the wall, and a hero that is not opened yet a shape in its own colour, as on its card. The page has no control.
import { BOT_RANKS, dayKey, isUnlocked } from "../config/progress.js";
import { heroOrder } from "../hero/roster.js";
import { getHeroDef, lookOf } from "../scenes/versus/versusHeroLayer.js";
import { EGGS, secretCount } from "../tower/eggs.js";
import { COLORS, EASE, GRID, LOBBY, MOTION, ROAD_LOOK, TINTS, TROPHY, TYPE } from "../theme/tokens.js";
import { POD_COLORS } from "./hallWorld.js";
import { drawItem } from "./itemPicture.js";
import { drawShade, fadeInStill } from "./lanternCard.js";
import { put, sprite } from "./sprites.js";
import { stagger, tween } from "./motion.js";
import { darken, rankLine } from "./robotRanks.js";
import { glass, rect, star } from "./uiKit.js";
import { rivals } from "../config/rivalWord.js";

const TAU = Math.PI * 2;
export const DAYS = 28;

// ---------- the numbers ----------
const HEROES = heroOrder();

// The keys of the last 28 days, today last. By the calendar, so a day of 23 or 25 hours is one day.
export function lastDays(today = new Date(), n = DAYS) {
  return Array.from({ length: n }, (_, i) => dayKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - (n - 1 - i))));
}

// since: the save counts the wins of each hero, 3-0 wins, Daily Duels and goals from version 2 on. Every win since then
// is the win of a hero, so the wins no hero has are older, and those counts begin at the win after them. 0: from the start.
export function recordsOf(p, today = new Date()) {
  const played = new Set(p.days);
  const older = p.wins - Object.values(p.heroWins).reduce((sum, n) => sum + n, 0);
  const maps = Object.keys(EGGS);
  return {
    matches: p.matches, wins: p.wins, streak: p.streak, bestStreak: p.bestStreak, flawless: p.flawless,
    dayCount: p.dayCount, days: lastDays(today).map((key) => played.has(key)),
    dailyWins: p.dailyWins, dailyPlays: p.dailyPlays, goalsDone: p.goalsDone,
    rank: p.botRank, bestRank: p.bestRank,
    heroes: HEROES.map((id) => ({ id, owned: isUnlocked(p, "hero", id), wins: p.heroWins[id] ?? 0 })),
    flames: [...p.levels].reduce((sum, n) => sum + Number(n), 0), flamesMax: p.levels.length * 3,
    secrets: maps.reduce((sum, id) => sum + secretCount(p.eggs, id), 0), secretsMax: maps.reduce((sum, id) => sum + EGGS[id].length, 0),
    since: older > 0 ? older + 1 : 0,
  };
}

// ---------- where things stand (design px) ----------
const CUP = Object.freeze({ x: 146, y: 142, wide: 104, numberY: 214, wordY: 241, subY: 262 });
const SMALL = Object.freeze({ x: 264, y: 88, col: 192, row: 58, wide: 46, textX: 56, numberY: 14, wordY: 38 });
const FACES = Object.freeze({ headY: 215, y: 251, r: 25, cell: 72, countY: 287 });
const FOOT = Object.freeze({ y: 302, h: 82, headY: 19, lineY: 54, inset: 16, head: 12, lamp: 4.3, sag: 5 });

export function buildRecordsLayout() {
  const half = (GRID.right - GRID.left - GRID.gutter) / 2;
  return {
    cup: rect(GRID.left, SMALL.y, CUP.x * 2 - GRID.left * 2, CUP.subY + 10 - SMALL.y),
    small: Array.from({ length: 6 }, (_, i) => rect(SMALL.x + (i % 3) * SMALL.col, SMALL.y + Math.floor(i / 3) * SMALL.row, SMALL.col, SMALL.wide)),
    heroes: HEROES.map((id, i) => ({ id, x: SMALL.x + (i + 0.5) * FACES.cell, y: FACES.y, r: FACES.r })),
    days: rect(GRID.left, FOOT.y, half, FOOT.h),
    ranks: rect(GRID.right - half, FOOT.y, half, FOOT.h),
  };
}

// ---------- the trophies ----------
// Each is painted in a box of 44 x 44, once, lit or dark.
const fill = (c, color) => {
  c.fillStyle = color;
  c.fill();
};
const disc = (c, x, y, r, color) => {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  fill(c, color);
};
const poly = (c, points, color) => {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.lineJoin = "round"; // round corners: a stroke of its own colour
  c.lineWidth = 2;
  c.strokeStyle = color;
  c.stroke();
  fill(c, color);
};
const flame = (c, x, y, r, color) => {
  c.beginPath();
  c.moveTo(x + r * 0.1, y - r * 1.5);
  c.bezierCurveTo(x + r * 0.5, y - r * 0.7, x + r * 1.15, y - r * 0.3, x + r, y + r * 0.35);
  c.bezierCurveTo(x + r * 0.8, y + r * 1.25, x - r * 0.8, y + r * 1.25, x - r, y + r * 0.35);
  c.bezierCurveTo(x - r * 1.05, y - r * 0.25, x - r * 0.3, y - r * 0.4, x + r * 0.1, y - r * 1.5);
  fill(c, color);
};
const PAINT = {
  cup(c) {
    c.lineWidth = 3.4;
    c.strokeStyle = TROPHY.goldDeep;
    for (const s of [-1, 1]) { // the handles
      c.beginPath();
      c.ellipse(22 + s * 12.5, 13.5, 5.6, 6.6, 0, 0, TAU);
      c.stroke();
    }
    c.beginPath(); // the foot
    c.roundRect(12.5, 37, 19, 5, LOBBY.radius.bar);
    fill(c, TROPHY.goldDeep);
    poly(c, [[17, 36], [27, 36], [24, 28], [20, 28]], TROPHY.goldDeep);
    const bowl = (dx) => {
      c.beginPath();
      c.moveTo(8.6 + dx, 4);
      c.lineTo(35.4, 4);
      c.bezierCurveTo(35.4, 20, 30, 30, 22, 30);
      c.bezierCurveTo(14 + dx, 30, 8.6 + dx, 20, 8.6 + dx, 4);
    };
    bowl(0);
    fill(c, TROPHY.gold);
    c.save();
    bowl(0);
    c.clip();
    c.beginPath(); // its shaded side
    c.ellipse(41, 15, 13, 24, 0.25, 0, TAU);
    fill(c, TROPHY.goldDeep);
    c.beginPath();
    c.ellipse(13.6, 12, 1.9, 7, 0.14, 0, TAU);
    fill(c, TROPHY.goldLight);
    c.restore();
    c.beginPath();
    c.roundRect(7, 2, 30, 4.4, LOBBY.radius.bar);
    fill(c, TROPHY.goldLight);
    star(c, 21.4, 16.4, 6, TROPHY.goldLight);
  },
  streak(c) { // three steps up to a star: win after win
    [[2.5, 33, TROPHY.stepDeep], [14.5, 27, TROPHY.step], [26.5, 21, TROPHY.gold]].forEach(([x, y, color]) => {
      c.beginPath();
      c.roundRect(x, y, 14, 41 - y, LOBBY.radius.bar);
      fill(c, color);
      c.beginPath();
      c.roundRect(x, y, 14, 3.6, LOBBY.radius.bar); // the light on its top
      fill(c, TROPHY.goldLight);
    });
    star(c, 33.5, 10.6, 9.6, TROPHY.goldLight);
  },
  flawless(c) {
    const shield = (k) => {
      c.beginPath();
      c.moveTo(22, 22 - 19 * k);
      c.quadraticCurveTo(29 * k + 22 * (1 - k), 22 - 14 * k, 22 + 16 * k, 22 - 13 * k);
      c.bezierCurveTo(22 + 17 * k, 22 + 6 * k, 22 + 10 * k, 22 + 15 * k, 22, 22 + 20 * k);
      c.bezierCurveTo(22 - 10 * k, 22 + 15 * k, 22 - 17 * k, 22 + 6 * k, 22 - 16 * k, 22 - 13 * k);
      c.quadraticCurveTo(15 * k + 22 * (1 - k), 22 - 14 * k, 22, 22 - 19 * k);
    };
    shield(1);
    fill(c, TROPHY.iceDeep);
    shield(0.8);
    fill(c, TROPHY.ice);
    star(c, 22, 21, 9.4, TROPHY.targetLight);
  },
  flames(c) {
    flame(c, 22, 25, 14.6, TROPHY.sunDeep);
    flame(c, 22, 27, 11.6, TROPHY.flame);
    flame(c, 22, 31, 6.4, TROPHY.flameCore);
  },
  daily(c) {
    c.lineCap = "round";
    c.lineWidth = 4;
    c.strokeStyle = TROPHY.gold;
    c.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i * TAU) / 8;
      c.moveTo(22 + Math.cos(a) * 15.4, 22 + Math.sin(a) * 15.4);
      c.lineTo(22 + Math.cos(a) * 18.4, 22 + Math.sin(a) * 18.4);
    }
    c.stroke();
    disc(c, 22, 22, 11.6, TROPHY.sunDeep);
    disc(c, 21.2, 21.2, 10.4, TROPHY.sun);
    disc(c, 17.8, 17.4, 2.6, TROPHY.goldLight);
  },
  goals(c) {
    disc(c, 21, 24, 17, TROPHY.target);
    disc(c, 21, 24, 12.4, TROPHY.targetLight);
    disc(c, 21, 24, 8, TROPHY.target);
    disc(c, 21, 24, 3.4, TROPHY.targetLight);
    c.lineCap = "round";
    c.lineWidth = 2.8;
    c.strokeStyle = TROPHY.goldDeep;
    c.beginPath(); // an arrow in its middle
    c.moveTo(21, 24);
    c.lineTo(36, 9);
    c.stroke();
    poly(c, [[34, 11], [34.6, 5.4], [38.4, 2.8], [38.8, 6.4], [42, 6.8], [39.4, 10.4]], TROPHY.gold);
  },
  secrets(c) {
    poly(c, [[12, 9], [32, 9], [40, 19], [22, 39], [4, 19]], TROPHY.gemDeep);
    poly(c, [[13, 10], [31, 10], [29, 19], [15, 19]], TROPHY.gem);
    poly(c, [[15, 20], [29, 20], [22, 36]], TROPHY.gem);
    poly(c, [[14.6, 11.4], [21, 11.4], [17, 17.4]], TROPHY.gemLight);
  },
};
export function trophy(cache, px, id, size, lit) {
  return sprite(cache, `trophy:${id}:${size}:${lit}`, px, size, size, 2, (c) => {
    c.save();
    c.scale(size / 44, size / 44);
    PAINT[id](c);
    c.restore();
    if (!lit) darken(c, size, size, ROAD_LOOK.dark.edge);
  });
}

function glow(cache, px, r, colors) {
  return sprite(cache, `glow:${r}:${colors[0]}`, px, r * 2, r * 2, 0, (c) => {
    const g = c.createRadialGradient(r, r, 0, r, r, r);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    c.fillStyle = g;
    c.fillRect(0, 0, r * 2, r * 2);
  });
}

// ---------- the page ----------
// at: the ms of its first frame; the parts come up one after another from then on. calm, or at -Infinity: all stands.
// kit: the scene. fresh: () => may a new still be made in this frame. waits: a Map for fadeInStill.
export function drawRecords(kit, ctx, box, records, { progress, cache, px, now, at, calm, stills, waits, fresh }) {
  const come = (i) => (calm ? 1 : tween(now, at + stagger(i, MOTION.staggerMs), MOTION.popMs, EASE.settle));
  const popped = (x, y, k, paint) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    paint();
    ctx.restore();
  };
  const show = (id, x, y, size, lit, i) => popped(x, y, 0.6 + 0.4 * come(i), () => {
    ctx.globalAlpha *= lit ? 1 : LOBBY.dim;
    put(ctx, trophy(cache, px, id, size, lit), -size / 2, -size / 2);
  });
  const r = records;

  // The cup of all wins: the largest thing on the page.
  if (r.wins) put(ctx, glow(cache, px, CUP.wide, [TROPHY.glow, TROPHY.glowMid, TROPHY.glowOff]), CUP.x - CUP.wide, CUP.y - CUP.wide);
  show("cup", CUP.x, CUP.y, CUP.wide, r.wins > 0, 0);
  const mid = { align: "center", kind: "record", owner: box.cup };
  kit.kitLabel(ctx, String(r.wins), CUP.x, CUP.numberY, { ...mid, size: TYPE.d1, role: "display" });
  kit.kitLabel(ctx, r.wins === 1 ? "WIN" : "WINS", CUP.x, CUP.wordY, { ...mid, size: TYPE.t1 });
  kit.kitLabel(ctx, r.matches ? `OF ${r.matches} ${r.matches === 1 ? "MATCH" : "MATCHES"}` : "THE CUP WAITS", CUP.x, CUP.subY, { ...mid, color: COLORS.mutedOn });

  const mark = r.since ? " *" : ""; // counted from a later win on
  const rows = [
    ["streak", r.bestStreak, "BEST STREAK", r.streak ? `NOW ${r.streak}` : ""],
    ["flawless", r.flawless, `3-0 WINS${mark}`, ""],
    ["flames", r.flames, "FLAMES", r.flamesMax ? `OF ${r.flamesMax}` : ""],
    ["daily", r.dailyWins, `DAILY WINS${mark}`, r.dailyPlays > r.dailyWins ? `OF ${r.dailyPlays}` : ""],
    ["goals", r.goalsDone, `GOALS DONE${mark}`, ""],
    ["secrets", r.secrets, "SECRETS", `OF ${r.secretsMax}`],
  ];
  rows.forEach(([id, n, word, more], i) => {
    const b = box.small[i];
    show(id, b.x + SMALL.wide / 2, b.y + SMALL.wide / 2, SMALL.wide, n > 0, 1 + i);
    const o = { kind: "record", owner: b };
    kit.kitLine(ctx, [{ text: String(n), size: TYPE.d2, role: "display" }, ...(more ? [{ text: more, color: COLORS.mutedOn }] : [])], b.x + SMALL.textX, b.y + SMALL.numberY, o);
    kit.kitLabel(ctx, word, b.x + SMALL.textX, b.y + SMALL.wordY, { ...o, color: COLORS.mutedOn });
  });

  kit.kitLabel(ctx, `WINS WITH EACH HERO${mark}`, SMALL.x, FACES.headY);
  if (r.since) kit.kitLabel(ctx, `* COUNTED SINCE WIN ${r.since}`, GRID.right, FACES.headY, { align: "right" });
  const top = Math.max(...r.heroes.map((h) => h.wins));
  box.heroes.forEach((spot, i) => {
    const hero = r.heroes[i];
    popped(spot.x, spot.y, 0.6 + 0.4 * come(3 + i), () => face(ctx, hero, spot.r, { progress, cache, px, now, stills, waits, fresh, best: top > 0 && hero.wins === top }));
    if (hero.owned || hero.wins) kit.kitLabel(ctx, String(hero.wins), spot.x, FACES.countY, { size: TYPE.t1, role: "display", align: "center", kind: "record" });
  });

  drawDays(kit, ctx, box.days, r, { cache, px, now, at, calm });
  glass(ctx, box.ranks, { stroke: LOBBY.edge, radius: LOBBY.radius.card });
  const f = box.ranks;
  kit.kitLine(ctx, [{ text: rivals("ROBOT"), color: COLORS.mutedOn }, { text: BOT_RANKS[r.rank], size: TYPE.t1, role: "display" }], f.x + FOOT.inset, f.y + FOOT.headY, { owner: f, kind: "record" });
  kit.kitLine(ctx, [{ text: "BEST", color: COLORS.mutedOn }, { text: BOT_RANKS[r.bestRank], color: TROPHY.gold }], f.x + f.width - FOOT.inset, f.y + FOOT.headY, { align: "right", owner: f, kind: "record" });
  rankLine(kit, ctx, f, { cache, px, now: r.rank, best: r.bestRank, y: f.y + FOOT.lineY + 2, size: FOOT.head, pop: (i) => 0.6 + 0.4 * come(6 + i) });
}

// The picture of a hero in its window, with its feet at 0, feet. False while it is not made. The book makes them ahead with
// this too, so the page opens with its heroes.
const HEAD = Object.freeze({ tall: 2.9, feet: 1.04 }); // of the radius of the window
export const RECORD_HEROES = HEROES;
export const heroPicture = (ctx, id, { stills, progress, px, ready }) => drawItem(ctx, {
  stills, progress, kind: "hero", id, x: 0, bottom: FACES.r * HEAD.feet, height: FACES.r * HEAD.tall, px, ready,
});

// A hero in its round window. best: the gold ring of the most wins.
function face(ctx, { id, owned }, r, { progress, cache, px, now, stills, waits, fresh, best }) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fillStyle = COLORS.dialog;
  ctx.fill();
  ctx.clip();
  ctx.globalAlpha *= owned ? 1 : LOBBY.dim;
  put(ctx, glow(cache, px, r, [TINTS[id], POD_COLORS[id]]), -r, -r); // the light of its card
  ctx.globalAlpha /= owned ? 1 : LOBBY.dim;
  const def = getHeroDef(lookOf(progress, id));
  const shade = () => drawShade(ctx, def, 0, r * HEAD.feet, r * HEAD.tall);
  if (!owned) shade();
  else fadeInStill(ctx, waits, id, now, shade, () => heroPicture(ctx, id, { stills, progress, px, ready: fresh }));
  ctx.restore();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.strokeStyle = best ? TROPHY.gold : owned ? LOBBY.rim : LOBBY.edge;
  ctx.lineWidth = best ? 2.5 : 1.5;
  ctx.stroke();
}

// The last 28 days as lamps on a wire, today at the right end.
function drawDays(kit, ctx, box, r, { cache, px, now, at, calm }) {
  glass(ctx, box, { stroke: LOBBY.edge, radius: LOBBY.radius.card });
  const o = { owner: box, kind: "record" };
  const lit = r.days.filter(Boolean).length;
  kit.kitLine(ctx, [{ text: String(r.dayCount), size: TYPE.t1, role: "display" }, { text: r.dayCount === 1 ? "DAY PLAYED" : "DAYS PLAYED", color: COLORS.mutedOn }], box.x + FOOT.inset, box.y + FOOT.headY, o);
  kit.kitLabel(ctx, `${lit} OF THE LAST ${DAYS}`, box.x + box.width - FOOT.inset, box.y + FOOT.headY, { ...o, color: COLORS.mutedOn, align: "right" });
  const step = (box.width - FOOT.inset * 2) / DAYS;
  const spot = (i) => ({ x: box.x + FOOT.inset + step * (i + 0.5), y: box.y + FOOT.lineY + FOOT.sag * Math.sin((Math.PI * ((i % 7) + 0.5)) / 7) });
  ctx.beginPath();
  r.days.forEach((_, i) => ctx[i ? "lineTo" : "moveTo"](spot(i).x, spot(i).y - FOOT.lamp));
  ctx.strokeStyle = TROPHY.wire;
  ctx.lineWidth = 1;
  ctx.stroke();
  r.days.forEach((on, i) => {
    const { x, y } = spot(i);
    disc(ctx, x, y, FOOT.lamp, TROPHY.lampOff);
    if (i === DAYS - 1) {
      ctx.beginPath();
      ctx.arc(x, y, FOOT.lamp + 2.6, 0, TAU);
      ctx.strokeStyle = COLORS.text;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    const k = calm ? 1 : tween(now, at + stagger(i, MOTION.staggerMs / 2), MOTION.fadeMs, EASE.outQuad);
    if (!on || k <= 0) return;
    ctx.save();
    ctx.globalAlpha *= k;
    disc(ctx, x, y, FOOT.lamp * 1.6, TROPHY.lampGlow);
    disc(ctx, x, y, FOOT.lamp, TROPHY.lamp);
    ctx.restore();
  });
}
