import { createStage } from "./gl.js";
import { prepare, createActor, paintMatch } from "./scene.js";
import { IDS, loadHero } from "./roster.js";
import { unpack } from "./pack.js";

// The page the owner picks from: eight live heroes and the one of a kind, one row of moves, lights on or off, and a close-up.
const LOOK = { // backdrop, text
  shark: ["#ffd04f", "#1b1733"], dino: ["#a5e6c4", "#1b1733"], octopus: ["#ff9db0", "#1b1733"], ghost: ["#4b3fa8", "#ffffff"],
  cat: ["#7fcdf7", "#1b1733"], burger: ["#c3b0ff", "#1b1733"], frog: ["#ffb45e", "#1b1733"], chicken: ["#5aa9ff", "#1b1733"], gum: ["#2b1f6e", "#ffffff"],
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
    const x = el.offsetLeft, y = el.offsetTop, w = el.offsetWidth, h = el.offsetHeight;
    for (const c of [under, over]) { c.save(); c.setTransform(z, 0, 0, z, x * z, y * z); c.beginPath(); c.rect(0, 0, w, h); c.clip(); }
    draw(w, h, { w, h, z, left: Math.round(x * z), bottom: Math.round((H - y - h) * z) });
    under.restore(); over.restore();
  };
}

// one hero on its colour, feet on a floor; the view follows a jump part of the way
function lit(card, actor, big, w, h, live) {
  // the gum with its shoe is taller; on a wide card it stands right of its name
  const tall = !!card.def.days, ppu = Math.min(h / (big ? (tall ? 3.45 : 2.75) : 2.95), w / (tall && !big ? 2.3 : 2.55)), x = w * (tall && !big && w > h ? 0.7 : 0.5) - ppu * 0.06, s = actor.body.s;
  const y = h * (big ? 0.88 : 0.9) + s.y * ppu * 0.45, shift = s.act === "out" ? ppu * 0.42 : 0;
  under.fillStyle = card.floor; under.fillRect(0, y - ppu * 0.13, w, h);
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
  const days = !!card.def.days; $("grow").hidden = days; $("daily").hidden = !days;
  if (days) { card.big.body.s.shoe = card.small.body.s.shoe = card.day; card.swap = 4; sayDay(card); }
  $("bn").textContent = `${card.n} ${card.def.name}`; $("bw").textContent = card.def.what;
  $("fam").replaceChildren(...(card.def.family ?? "").split(", ").map((f) => Object.assign(document.createElement("li"), { textContent: f })));
  $("stage").style.cssText = `--c:${card.look[0]};--t:${card.look[1]}`; $("big").hidden = false; card.big.act("poke"); fire(card.small); $("close").focus({ preventScroll: true });
  if (location.hash !== `#${card.def.id}`) history.replaceState(null, "", `#${card.def.id}`);
}
function hide() { const k = open; open = null; if (k?.def.days) k.actor.body.s.shoe = k.day; $("big").hidden = true; history.replaceState(null, "", "#all"); k?.el.focus({ preventScroll: true }); }
const step = (d) => show(cards[(cards.indexOf(open) + d + cards.length) % cards.length]);
$("close").onclick = hide; $("next-day").onclick = () => open && nextDay(open); $("prev").onclick = () => step(-1); $("next").onclick = () => step(1);
$("stage").onpointerdown = () => open?.big.act("poke");
$("match").onpointerdown = () => open && fire(open.small);
addEventListener("keydown", (e) => { if (!open) return; if (e.key === "Escape") hide(); if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); });
addEventListener("hashchange", () => { const k = cards.find((q) => `#${q.def?.id}` === location.hash); if (k) show(k); else if (open) hide(); });

const shade = (hex, k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("")}`;

async function add(id, i) {
  const el = document.createElement("button"), look = LOOK[id];
  el.className = "card"; el.style.cssText = `--c:${look[0]};--t:${look[1]}`; id === "gum" ? $("grid").prepend(el) : $("grid").append(el);
  const card = { el, look, floor: shade(look[0], 0.9), n: i + 1 }; cards.push(card);
  const def = (card.def = await loadHero(id)), name = document.createElement("span"), num = document.createElement("b");
  name.innerHTML = '<span class="n"></span><small></small>'; name.firstChild.textContent = def.name; name.lastChild.textContent = def.what; num.textContent = card.n;
  el.append(name, num);
  if (def.days) { el.classList.add("star"); card.pill = document.createElement("i"); el.append(card.pill); card.day = 0; card.swap = 4; sayDay(card); }
  const r = await fetch(`baked/${id}.bin`); if (!r.ok) throw new Error(`${id}: ${r.status}`);
  card.hero = prepare(stage, def, unpack(def, await r.arrayBuffer()));
  card.actor = createActor(stage, card.hero, { seed: i * 0.7 }); card.next = 3 + i * 1.3;
  el.onpointerdown = () => card.actor.act("poke"); el.onclick = () => show(card);
  card.actor.act("jump");
  if (location.hash === `#${id}`) show(card);
}

if (!stage) {
  $("grid").outerHTML = '<p id="msg">This browser cannot draw the live heroes. Here they are as a picture.<img src="lineup.jpg" alt="The nine heroes side by side"></p>'; $("acts").hidden = true;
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
        else if (!dark && !calm.matches && now - touched > 5000 && (k.next -= dt) < 0) { k.next = 6 + Math.random() * 6; k.actor.act(["jump", "win", "shoot", "poke"][(Math.random() * 4) | 0]); }
        k.actor.tick(dt);
        put(k.el, (w, h, v) => (dark ? dim(k, k.actor, 21, w, h, v) : lit(k, k.actor, false, w, h, v)));
      }
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
