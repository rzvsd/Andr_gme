import { loadGameFonts } from "../theme/fonts.js";
import { LENGTH, drawFilm } from "./smile.js";
import { renderScore, wavBase64 } from "./score.js";

// The film lab: puts the words, the title and the cracked screen over the built pictures of the intro film, one picture
// at a time. A dev page (not in the build); scripts/film/intro-record.cjs feeds it.
//   /film-lab.html?t=62&w=1280&h=592   what is drawn on top at 62 seconds, over black
const q = new URLSearchParams(window.location.search);
const W = Number(q.get("w") ?? 1280), H = Number(q.get("h") ?? 592);
const canvas = document.getElementById("film");
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext("2d");
ctx.imageSmoothingQuality = "high";

async function picture(url) {
  if (!url) return null;
  const im = new Image();
  im.src = url;
  await im.decode();
  return im;
}

window.film = {
  length: LENGTH,
  // url: the built picture as a data url, or "" for black. Gives back the finished picture as a JPEG data url.
  async frame(t, url, options) { drawFilm(ctx, await picture(url), t, W, H, options); return canvas.toDataURL("image/jpeg", 0.96); },
  async sound() { return wavBase64(await renderScore(LENGTH)); },
};
loadGameFonts(3000).then(() => { drawFilm(ctx, null, Number(q.get("t") ?? 0), W, H); window.film.done = true; }).catch((e) => { window.film.error = String(e); });
