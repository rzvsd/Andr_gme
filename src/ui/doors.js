// The pictures on the three doors of Home: small views of the real places, made with the painters of those places. The
// still part is painted once (`cached`), the heroes in it are the stills of the player's own heroes.
import { isUnlocked } from "../config/progress.js";
import { FEET, POD_COLORS, drawGlass, drawPod, paintHall, tubeOf } from "./hallWorld.js";
import { ISLAND, STOPS, drawBoat, drawStop, islandPicture, paintSea } from "./islandWorld.js";
import { drawItem } from "./itemPicture.js";
import { TABLE, drawTurntable, paintWorkshop } from "./workshopWorld.js";

// A canvas with a part of a place: `view` in the coordinates of the place, w x h design px large.
function part(view, r, px, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(r.width * px);
  canvas.height = Math.ceil(r.height * px);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const k = canvas.width / view.width;
  ctx.scale(k, k);
  ctx.translate(-view.left, -view.top);
  paint(ctx, { ...view, right: view.left + view.width, bottom: view.top + canvas.height / k, height: canvas.height / k });
  return canvas;
}

// Runs draw in the coordinates of the place.
function inside(ctx, view, r, draw) {
  const k = r.width / view.width;
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.scale(k, k);
  ctx.translate(-view.left, -view.top);
  draw(k);
  ctx.restore();
}

const HALL = Object.freeze({ left: 312, top: 97, width: 268 });
const SHOP = Object.freeze({ left: 52, top: 96, width: 268 });
const SEA = Object.freeze({ left: 60, top: 60, width: 420 });
const PODS = Object.freeze({ side: { width: 82, height: 148, cap: 9, base: 14 }, mid: { width: 108, height: 178, cap: 10, base: 16 } });

export const DOOR_COLORS = Object.freeze({ hall: "#7cc4ff", workshop: "#ffb25e", levels: "#5fe0d0" }); // the frame of each door

export const doorPictures = {
  // Three pods: the hero in use, and beside it the next two of the hall
  hall(ctx, r, { progress, stills, px, cached }) {
    const back = cached("hall", () => part(HALL, r, px, paintHall));
    if (back) ctx.drawImage(back, r.x, r.y, r.width, r.height);
    const order = ["zip", "gulp", "nova", "dot"].filter((id) => id !== progress.equipped.hero);
    inside(ctx, HALL, r, (k) => {
      [[order[0], 356, PODS.side], [order[1], 536, PODS.side], [progress.equipped.hero, 446, PODS.mid]].forEach(([id, x, size]) => {
        const pod = { ...size, x: x - size.width / 2, y: FEET - 14 - size.height };
        const open = isUnlocked(progress, "hero", id);
        const light = open ? 0.95 : 0.4;
        drawPod(ctx, pod, pod, { color: POD_COLORS[id], light });
        const t = tubeOf(pod, pod);
        ctx.save();
        if (!open) ctx.globalAlpha *= 0.7;
        drawItem(ctx, { stills, progress, kind: "hero", id, x, bottom: t.y + t.height - 3, height: t.width * 1.42, px: px * k });
        ctx.restore();
        drawGlass(ctx, pod, pod, { color: POD_COLORS[id], light, shut: 1 });
      });
    });
  },

  workshop(ctx, r, { progress, stills, px, cached }) {
    const back = cached("workshop", () => part(SHOP, r, px, paintWorkshop));
    if (back) ctx.drawImage(back, r.x, r.y, r.width, r.height);
    const { hero } = progress.equipped;
    inside(ctx, SHOP, r, (k) => {
      ctx.translate(0, -26);
      drawTurntable(ctx, 0.3, POD_COLORS[hero]);
      drawItem(ctx, { stills, progress, kind: "hero", id: hero, x: TABLE.x, bottom: TABLE.y + 5, height: 218, px: px * k });
    });
  },

  levels(ctx, r, { px, cached, chapter, ms }) {
    const back = cached(`levels:${chapter}`, () => part(SEA, r, px, (c, v) => {
      paintSea(c, { ...v, top: v.top - 90, height: v.height + 90 });
      const island = islandPicture(chapter, px * (r.width / SEA.width));
      if (island) c.drawImage(island, ISLAND.x, ISLAND.y, ISLAND.width, ISLAND.height);
      for (const { x, y } of STOPS) {
        drawStop(c, x, y, 15, { state: "won" });
      }
    }));
    if (back) ctx.drawImage(back, r.x, r.y, r.width, r.height);
    inside(ctx, SEA, r, () => drawBoat(ctx, 96, 112, ms));
  },
};
