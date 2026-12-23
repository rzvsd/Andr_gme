import { FAMILY } from "../src/hero/dots/family/index.js";
import { TINTS } from "../src/theme/tokens.js";

// Landing page: the hero windows, the four worlds, the map lights, the clip and the dark tower (tower.js, loaded after first paint).
const $ = (id) => document.getElementById(id);
const media = import.meta.glob("./media/*.webp", { eager: true, query: "?url", import: "default" });
const url = (name) => media[`./media/${name}.webp`];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const picture = (name, w, h, alt = "") => {
  const img = new Image(w, h);
  Object.assign(img, { loading: "lazy", decoding: "async", alt, src: url(name) });
  return img;
};

// ---------- heroes ----------
for (const c of FAMILY) {
  const li = document.createElement("li");
  const frame = document.createElement("div");
  frame.className = "window";
  frame.style.setProperty("--tint", TINTS[c.id]);
  frame.append(picture(`${c.id}-idle`, 480, 640), picture(`${c.id}-win`, 480, 640));
  const name = document.createElement("h3");
  name.textContent = c.name;
  // the bio lines read "LIKES: leftovers", "HIDES FROM: ...", "HABIT: ..."
  const [likes, hides] = c.bio.map((line) => line.split(": ")[1]);
  const bio = document.createElement("p");
  bio.append(`Likes ${likes}.`, document.createElement("br"), `Hides from ${hides}.`);
  li.append(frame, name, bio);
  $("folk").append(li);
  const small = picture(`${c.id}-win`, 480, 640);
  small.loading = "eager"; // the same files as the windows above
  $("lineup").append(small);
}

// ---------- one planet, four worlds ----------
for (const [name, alt] of [["town", "Dot with a house and a tree"], ["farm", "Dot in mint with a windmill, a tree and mushrooms"], ["lava", "Dot in lava red with stripes, a volcano and a rocket"], ["night", "Dot in purple with stars, a moon, a lighthouse and lit windows"]]) $("worlds").append(picture(`world-${name}`, 480, 640, alt));

// ---------- maps ----------
for (const view of document.querySelectorAll(".view")) {
  const map = view.dataset.map;
  const title = view.parentElement.querySelector("h2").textContent;
  const button = document.createElement("button");
  button.type = "button";
  const show = (dark) => {
    view.classList.toggle("dark", dark);
    button.textContent = dark ? "Lights on" : "Lights off";
    button.setAttribute("aria-label", `${button.textContent}, ${title}`);
  };
  button.addEventListener("click", () => show(!view.classList.contains("dark")));
  view.append(picture(`${map}-lit`, 1600, 900, `${title} with the lights on`), picture(`${map}-dark`, 1600, 900), button);
  show(false);
}

// ---------- clip ----------
{
  const clip = $("clip");
  const button = $("clip-toggle");
  let stopped = calm; // the visitor's choice wins over the scroll position
  const label = () => { button.textContent = clip.paused ? "Play clip" : "Pause clip"; };
  clip.addEventListener("play", label);
  clip.addEventListener("pause", label);
  button.addEventListener("click", () => {
    stopped = !clip.paused;
    if (stopped) clip.pause();
    else clip.play().catch(() => {});
  });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) clip.pause();
    else if (!stopped) clip.play().catch(() => {});
  }, { threshold: 0.3 }).observe(clip);
}

// ---------- the dark tower ----------
const hero = $("hero");
import("./tower.js")
  .then(({ startTower }) => startTower({ hero, canvas: $("tower"), hunt: $("hunt"), found: $("found"), shoot: $("shoot"), calm }))
  .catch(() => {
    $("hunt").hidden = true;
    hero.classList.add("still");
  });
