import { STILL_BOX, TOY_BOX, getHeroDef, heroLayer, lookWith } from "../scenes/versus/versusHeroLayer.js";
import { COLORS } from "../theme/tokens.js";

// The picture of one thing a player can earn, but a map: a hero in its world, a toy, or the hero in use with that colour
// or design. bottom: the y of its feet; height: of the whole picture, in design px. ready(): false waits for a later
// frame. False when nothing was drawn (no WebGL, or the picture is not made yet).
export function drawItem(ctx, { stills, progress, kind, id, x, bottom, height, px, unlit = false, glowUp = false, ready = () => true }) {
  const box = kind === "thing" ? TOY_BOX : STILL_BOX;
  const h = Math.round(height * px);
  const w = Math.round((h * box.w) / box.h);
  const look = kind === "thing" ? id : lookWith(progress, kind, id);
  const still = stills.get(`${kind === "thing" ? "toy" : "look"}|${look}|${unlit}|${glowUp}|${h}`, () => {
    if (!ready()) return null;
    return kind === "thing" ? heroLayer.toy(id, w, h) : heroLayer.snapshot(getHeroDef(look), unlit ? "unlit" : "idle", w, h, { glowUp, rim: COLORS.text });
  });
  if (!still) return false;
  const tall = h / px;
  ctx.drawImage(still, x - w / px / 2, bottom - tall + (box.floor * tall) / box.h, w / px, tall);
  return true;
}

