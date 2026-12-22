import { createStage } from "./gl.js";
import { prepare, createActor, paintMatch } from "./scene.js";
import { IDS, loadHero } from "./roster.js";
import { unpack } from "./pack.js";

// The page the owner picks from: eight live heroes, the one of a kind and the one a player builds, one row of moves, lights on or off, and a close-up.
const LOOK = { // backdrop, text
  shark: ["#ffd04f", "#1b1733"], dino: ["#a5e6c4", "#1b1733"], octopus: ["#ff9db0", "#1b1733"], ghost: ["#4b3fa8", "#ffffff"],
  cat: ["#7fcdf7", "#1b1733"], burger: ["#c3b0ff", "#1b1733"], frog: ["#ffb45e", "#1b1733"], chicken: ["#5aa9ff", "#1b1733"], gum: ["#2b1f6e", "#ffffff"], dot: ["#14224d", "#ffffff"],
};
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const ACTS = [["run", "Run"], ["jump", "Jump"], ["shoot", "Shoot"], ["hit", "Hit"], ["out", "Knockout"], ["win", "Win"]];
const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const stage = createStage(64);
const cards = [];
let dark = false, running = false, open = null, touched = -1e5;

// Three layers over the cards: 2D (floor, shadow, match), the heroes in WebGL, 2D (sparks, shots).
const view = document.createElement("div"), under = document.createElement("canvas").getContext("2d"), over = document.createElement("canvas").getContext("2d");
view.className = "view"; if (stage) view.append(under.canvas, stage.canvas, over.canvas);
function begin(host) {
  if (view.parentNode !== host) host.append(view);
  const W = host.clientWidth, H = host.clientHeight, z = Math.min(2, devicePixelRatio || 1, Math.sqrt(3.2e6 / (W * H)));
  for (const c of [under.canvas, stage.canvas, over.canvas]) if (c.width !== Math.round(W * z) || c.height !== Math.round(H * z)) { c.width = Math.round(W * z); c.height = Math.round(H * z); }
  for (const c of [under, over]) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height); }
  return (el, draw) => { // draws inside the box of one card
    const x = el.offsetLeft, y = el.offsetTop, w = el.offsetWidth, h = el.offsetHeight; if (!w || !h) return;
    for (const c of [under, over]) { c.save(); c.setTransform(z, 0, 0, z, x * z, y * z); c.beginPath(); c.rect(0, 0, w, h); c.clip(); }
    draw(w, h, { w, h, z, left: Math.round(x * z), bottom: Math.round((H - y - h) * z) });
    under.restore(); over.restore();
  };
}

// one hero on its colour, feet on a floor; the view follows a jump part of the way
function lit(card, actor, big, w, h, live) {
  // the gum with its shoe is taller and the planet has a moon round it; on a wide card they stand right of their name
  const tall = !!card.def.days, build = !!card.def.worlds, star = tall || build;
  const ppu = Math.min(h / (big ? (tall ? 3.45 : build ? 3.35 : 2.75) : 2.95), w / (build ? 2.35 : tall && !big ? 2.3 : 2.55)), x = w * (star && !big && w > h ? 0.7 : 0.5) - ppu * 0.06, s = actor.body.s;
  const y = h * (big ? 0.88 : 0.9) + s.y * ppu * 0.45, shift = s.act === "out" ? ppu * 0.42 : 0;
  if (build) { under.fillStyle = "#ffffff66"; for (let i = 0; i < 16; i++) { under.beginPath(); under.arc(((i * 0.618 + 0.07) % 1) * w, ((i * 0.377 + 0.11) % 1) * (y - ppu * 0.3), 1 + (i % 3) * 0.7, 0, 7); under.fill(); } }
  under.fillStyle = card.floor; under.fillRect(0, y - ppu * 0.13, w, h); if (big) card.geo = { x: x + shift, y, ppu };
  actor.shadow(under, x, y, ppu, "rgba(20,10,50,.24)"); actor.paint(under, x + shift, y, ppu, { live }); actor.effects(over, x + shift, y, ppu);
}
// player 1 has a red edge, player 2 a blue one; a shot lights the hero up, and a move asked for in the dark is lit while it lasts
const fire = (actor) => { actor.shotAt = performance.now(); actor.act("shoot"); };
const dim = (card, actor, ppu, w, h, live) => {
  const now = performance.now(), lamp = Math.max(0, Math.min(1, Math.max(2200 - (now - touched), 1500 - (now - (actor.shotAt ?? -1e5))) / 400));
  paintMatch(under, actor, w, h, ppu, { live, over, light: lamp, rim: card.n % 2 ? "#ff5e57" : "#4ea3ff" });
};

// a new day: the old shoe is pulled off and the next one lands
function nextDay(card) {
  card.day = (card.day + 1) % 7; card.swap = 5;
  for (const a of open ? [open.big, open.small] : [card.actor]) { a.body.s.shoe = (card.day + 6) % 7; a.act("swap"); }
  setTimeout(sayDay, 320, card);
}
const sayDay = (card) => { const t = `${DAYS[card.day]}: ${card.def.days[card.day].toLowerCase()}`; card.pill.textContent = t; if (open === card) $("day").textContent = t; };

// --- the planet a player builds: things from the tray, a finger moves them, a tap makes them bigger ----------------
const YAW = 0.66, TILT = 0.09, world = (card) => card.def.worlds[card.at];
// where a point of the hero is on the stage (px), and back: the place on the planet that is under a finger
function toStage(geo, p) {
  const c = Math.cos(YAW), n = Math.sin(YAW), z = -p[0] * n + p[2] * c, d = 1 - (p[1] * Math.sin(TILT) + z * Math.cos(TILT)) * 0.07;
  return [geo.x + ((p[0] * c + p[2] * n) * geo.ppu) / d, geo.y - ((p[1] * Math.cos(TILT) - z * Math.sin(TILT)) * geo.ppu) / d];
}
function toPlanet(geo, def, px, py) {
  const c = Math.cos(YAW), n = Math.sin(YAW), ct = Math.cos(TILT), st = Math.sin(TILT), R = def.radius, cy = def.centre[1] * ct, cz = def.centre[1] * st;
  const X = (px - geo.x) / geo.ppu, Y = (geo.y - py) / geo.ppu, rim = R * 0.985;
  let vx = 0, vy = 0, vz = cz + R * 0.7;
  for (let i = 0; i < 4; i++) { // the view narrows a little with depth, so close in on the answer
    const d = 1 - vz * 0.07; vx = X * d; vy = Y * d - cy;
    const r = Math.hypot(vx, vy); if (r > rim) { vx *= rim / r; vy *= rim / r; }
    vz = cz + Math.sqrt(R * R - vx * vx - vy * vy);
  }
  const v = [vx / R, vy / R, (vz - cz) / R], y = v[1] * ct + v[2] * st, z = -v[1] * st + v[2] * ct, low = 0.5;
  const at = [v[0] * c - z * n, y, v[0] * n + z * c];
  if (at[1] < low) { const k = Math.sqrt(1 - low * low) / Math.hypot(at[0], at[2]); at[0] *= k; at[2] *= k; at[1] = low; } // the world is on its head: nothing goes over the face
  return at;
}
// the places where a thing reads best: near the top, or at the sides where the player sees it from the side. The best first
const SPOTS = [[0, 0], [46, -46], [42, 112], [34, 200], [56, 150], [48, 40], [58, -84], [26, 66]];
function freeSpot(def, W) { // the best place with room round it; with no room left, the emptiest one
  const D = Math.PI / 180, all = SPOTS.map(([a, b]) => [-Math.sin(a * D) * Math.sin(b * D), Math.cos(a * D), Math.sin(a * D) * Math.cos(b * D)]);
  const near = (p) => Math.max(-1, ...W.things.filter((t, i) => t && def.things[i] !== "Moon").map((t) => t.n[0] * p[0] + t.n[1] * p[1] + t.n[2] * p[2]));
  return all.find((p) => near(p) < 0.875) ?? all.reduce((a, b) => (near(b) < near(a) ? b : a));
}
const thingAt = (card, it, i, lift = 0.2) => { // the middle of a thing, in the hero's own space
  const def = card.def, [cx, cy, cz] = def.centre, R = def.radius, m = def.stand(it.n, i), l = lift * def.sizes[it.size - 1];
  if (def.things[i] !== "Moon") return [cx + it.n[0] * R + m[0] * l, cy + it.n[1] * R + m[1] * l, cz + it.n[2] * R + m[2] * l];
  return def.orbit(card.big.body.s.t);
};
function showWorld(card) {
  const W = world(card), n = card.def.worlds.length;
  for (const a of [card.big, card.small]) a.body.s.world = W;
  [...$("tray").children].forEach((b, i) => b.setAttribute("aria-pressed", !!W.things[i]));
  $("who").textContent = W.who; $("visit").textContent = card.at === n - 1 ? "Back to your world" : card.at ? "Next friend" : "Visit a friend";
}
let hold = null;
function grab(e) {
  if (!open) return;
  if (!open.def.worlds || dark || !open.geo) { open.big.act("poke"); return; }
  const r = $("stage").getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, W = world(open), geo = open.geo;
  let best = null;
  W.things.forEach((it, i) => { if (!it) return; const q = toStage(geo, thingAt(open, it, i)), d = Math.hypot(q[0] - px, q[1] - py); if (d < Math.max(28, geo.ppu * 0.26) && !(best?.d < d)) best = { i, d, x: px, y: py, q }; });
  if (!best) { open.big.act("poke"); return; }
  const foot = toStage(geo, thingAt(open, W.things[best.i], best.i, 0)); hold = { ...best, dx: foot[0] - px, dy: foot[1] - py, moved: false };
  $("stage").setPointerCapture(e.pointerId);
}
function slide(e) {
  if (!hold || !open) return;
  const r = $("stage").getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, it = world(open).things[hold.i];
  if (!hold.moved && Math.hypot(px - hold.x, py - hold.y) < 8) return;
  hold.moved = true; if (it && open.def.things[hold.i] !== "Moon") it.n = toPlanet(open.geo, open.def, px + hold.dx, py + hold.dy);
}
function drop(e) {
  const h = hold; hold = null; if (!h || h.moved || e.type !== "pointerup" || !open) return;
  const it = world(open).things[h.i], geo = open.geo; if (!it) return;
  it.size = (it.size % 3) + 1; // small, middle, big, and round again
  for (let i = 0; i < 6; i++) open.big.fx.push({ kind: "spark", x: (h.q[0] - geo.x) / geo.ppu, y: (geo.y - h.q[1]) / geo.ppu, a: i * 1.05, t: 0, T: 0.3, r: 0.45 });
}

function act(name) {
  touched = performance.now();
  const list = open ? [open.big, open.small] : cards.map((k) => k.actor);
  if (name === "run") { running = !running; $("run").setAttribute("aria-pressed", running); for (const k of cards) k.actor?.act(running ? "run" : "idle"); if (open) for (const a of list) a.act(running ? "run" : "idle"); return; }
  for (const [i, a] of list.entries()) if (a) setTimeout(() => a.act(name), open ? 0 : i * 45);
}

for (const [k, label] of ACTS) {
  const b = document.createElement("button"); b.id = k; b.textContent = label; if (k === "run") b.setAttribute("aria-pressed", "false");
  b.onclick = () => act(k); $("acts").append(b);
}
{
  const b = document.createElement("button"); b.id = "dark"; b.textContent = "Lights off"; b.setAttribute("aria-pressed", "false");
  b.onclick = () => { dark = !dark; b.setAttribute("aria-pressed", dark); document.body.classList.toggle("dark", dark); if (dark) act("shoot"); }; $("acts").append(b);
}
addEventListener("resize", () => $("big").style.setProperty("--nav", `${$("acts").offsetHeight}px`));
dispatchEvent(new Event("resize"));

function show(card) {
  if (!card?.hero) return;
  open = card; card.big = createActor(stage, card.hero); card.small = createActor(stage, card.hero, { seed: 1 });
  if (running) { card.big.act("run"); card.small.act("run"); }
  const days = !!card.def.days, build = !!card.def.worlds; $("grow").hidden = days || build; $("daily").hidden = !days; $("build").hidden = $("who").hidden = !build; $("big").classList.toggle("build", build);
  if (build) {
    card.at = 0; card.geo = null;
    $("tray").replaceChildren(...card.def.things.map((name, i) => { const b = document.createElement("button"); b.textContent = name;
      b.onclick = () => { const W = world(card); W.things[i] = W.things[i] ? null : { size: 1, n: freeSpot(card.def, W) }; showWorld(card); card.big.act("poke"); }; return b; }));
    showWorld(card);
  }
  if (days) { card.big.body.s.shoe = card.small.body.s.shoe = card.day; card.swap = 4; sayDay(card); }
  $("bn").textContent = `${card.n} ${card.def.name}`; $("bw").textContent = card.def.what;
  $("fam").replaceChildren(...(card.def.family ?? "").split(", ").map((f) => Object.assign(document.createElement("li"), { textContent: f })));
  $("stage").style.cssText = `--c:${card.look[0]};--t:${card.look[1]}`; $("big").hidden = false; card.big.act("poke"); fire(card.small); $("close").focus({ preventScroll: true });
  if (location.hash !== `#${card.def.id}`) history.replaceState(null, "", `#${card.def.id}`);
}
function hide() { const k = open; open = null; hold = null; if (k?.def.days) k.actor.body.s.shoe = k.day; if (k?.def.worlds) { k.actor.body.s.world = world(k); k.pill.textContent = world(k).who; k.swap = 4; } $("big").hidden = true; history.replaceState(null, "", "#all"); k?.el.focus({ preventScroll: true }); }
const step = (d) => show(cards[(cards.indexOf(open) + d + cards.length) % cards.length]);
$("close").onclick = hide; $("next-day").onclick = () => open && nextDay(open); $("prev").onclick = () => step(-1); $("next").onclick = () => step(1);
$("stage").onpointerdown = grab; $("stage").onpointermove = slide; $("stage").onpointerup = $("stage").onpointercancel = drop;
$("colour").onclick = () => { if (!open?.def.worlds) return; const W = world(open), all = open.def.colours; W.pal = all[(all.indexOf(W.pal) + 1) % all.length]; open.big.act("poke"); };
$("visit").onclick = () => { if (!open?.def.worlds) return; open.at = (open.at + 1) % open.def.worlds.length; showWorld(open); open.big.act("poke"); };
$("match").onpointerdown = () => open && fire(open.small);
addEventListener("keydown", (e) => { if (!open) return; if (e.key === "Escape") hide(); if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); });
addEventListener("hashchange", () => { const k = cards.find((q) => `#${q.def?.id}` === location.hash); if (k) show(k); else if (open) hide(); });

const shade = (hex, k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("")}`;

async function add(id, i) {
  const el = document.createElement("button"), look = LOOK[id];
  el.className = "card"; el.style.cssText = `--c:${look[0]};--t:${look[1]}`; id === "gum" || id === "dot" ? $("grid").prepend(el) : $("grid").append(el);
  const card = { el, look, floor: shade(look[0], 0.9), n: i + 1 }; cards.push(card);
  const def = (card.def = await loadHero(id)), name = document.createElement("span"), num = document.createElement("b");
  name.innerHTML = '<span class="n"></span><small></small>'; name.firstChild.textContent = def.name; name.lastChild.textContent = def.what; num.textContent = card.n;
  el.append(name, num);
  if (def.days || def.worlds) { el.classList.add("star", def.days ? "last" : "first"); card.pill = document.createElement("i"); name.append(card.pill); card.swap = 4; }
  if (def.days) { card.day = 0; sayDay(card); }
  if (def.worlds) { card.at = 0; card.pill.textContent = world(card).who; }
  const r = await fetch(`baked/${id}.bin`); if (!r.ok) throw new Error(`${id}: ${r.status}`);
  card.hero = prepare(stage, def, unpack(def, await r.arrayBuffer()));
  card.actor = createActor(stage, card.hero, { seed: i * 0.7 }); card.next = 3 + i * 1.3;
  el.onpointerdown = () => card.actor.act("poke"); el.onclick = () => show(card);
  card.actor.act("jump");
  if (location.hash === `#${id}`) show(card);
}

if (!stage) {
  $("grid").outerHTML = '<p id="msg">This browser cannot draw the live heroes. Here they are as a picture.<img src="lineup.jpg" alt="The ten heroes side by side"></p>'; $("acts").hidden = true;
} else {
  Promise.all(IDS.map(add)).catch((e) => { console.error(e); });
  let last = performance.now(), tDark = 0, tOne = 0;
  const seen = new Set(); const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))));
  const watch = new MutationObserver(() => document.querySelectorAll(".card").forEach((c) => io.observe(c))); watch.observe(document.body, { childList: true, subtree: true });
  document.querySelectorAll(".card").forEach((c) => io.observe(c));
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (open) {
      if (open.def.days && !dark && !calm.matches && open.big.body.s.act === "idle" && (open.swap -= dt) < 0) nextDay(open);
      tOne += dt; if (tOne > 2.2) { tOne = 0; fire(open.small); }
      open.big.tick(dt); open.small.tick(dt);
      const put = begin($("big"));
      put($("stage"), (w, h, v) => (dark ? dim(open, open.big, Math.min(h / 4.2, 90), w, h, v) : lit(open, open.big, true, w, h, v)));
      put($("match"), (w, h, v) => dim(open, open.small, 21, w, h, v));
    } else {
      if (dark) { tDark += dt; if (tDark > 2.4) { tDark = 0; for (const k of cards) if (k.actor) setTimeout(() => dark && !open && fire(k.actor), k.n * 60); } }
      const put = begin($("grid"));
      for (const k of cards) {
        if (!k.actor || !seen.has(k.el)) continue;
        // left alone, they play by themselves
        if (k.def.days) { if (!dark && !calm.matches && k.actor.body.s.act === "idle" && (k.swap -= dt) < 0) nextDay(k); }
        else if (k.def.worlds) { if (!dark && !calm.matches && (k.swap -= dt) < 0) { k.swap = 4.5; k.at = (k.at + 1) % k.def.worlds.length; k.actor.body.s.world = world(k); k.pill.textContent = world(k).who; k.actor.act("poke"); } } // one hero, a different world for every player
        else if (!dark && !calm.matches && now - touched > 5000 && (k.next -= dt) < 0) { k.next = 6 + Math.random() * 6; k.actor.act(["jump", "win", "shoot", "poke"][(Math.random() * 4) | 0]); }
        k.actor.tick(dt);
        put(k.el, (w, h, v) => (dark ? dim(k, k.actor, 21, w, h, v) : lit(k, k.actor, false, w, h, v)));
      }
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
