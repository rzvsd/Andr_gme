import { ARM_BOX, STILL_BOX, TOY_BOX, getHeroDef, heroLayer, lookWith } from "../scenes/versus/versusHeroLayer.js";
import { COLORS } from "../theme/tokens.js";

// The picture of a weapon (config/armoury.js), its middle at x, y. False as below.
export function drawArm(ctx, { stills, id, x, y, height, px, ready = () => true }) {
  const h = Math.round(height * px);
  const w = Math.round((h * ARM_BOX.w) / ARM_BOX.h);
  const still = stills.get(`arm|${id}|${h}`, () => (ready() ? heroLayer.arm(id, w, h) : null));
  if (!still) return false;
  ctx.drawImage(still, x - w / px / 2, y - h / px / 2, w / px, h / px);
  return true;
}

// The picture of one thing a player can earn, but a map: a hero in its world, a toy, or the hero in use with that colour
// or design. bottom: the y of its feet; height: of the whole picture, in design px. ready(): false waits for a later
// frame. False when nothing was drawn (no WebGL, or the picture is not made yet).
export function drawItem(ctx, { stills, progress, kind, id, x, bottom, height, px, glowUp = false, ready = () => true }) {
  const box = kind === "thing" ? TOY_BOX : STILL_BOX;
  const h = Math.round(height * px);
  const w = Math.round((h * box.w) / box.h);
  const look = kind === "thing" ? id : lookWith(progress, kind, id);
  const still = stills.get(`${kind === "thing" ? "toy" : "look"}|${look}|${glowUp}|${h}`, () => {
    if (!ready()) return null;
    return kind === "thing" ? heroLayer.toy(id, w, h) : heroLayer.snapshot(getHeroDef(look), "idle", w, h, { glowUp, rim: COLORS.text });
  });
  if (!still) return false;
  const tall = h / px;
  ctx.drawImage(still, x - w / px / 2, bottom - tall + (box.floor * tall) / box.h, w / px, tall);
  return true;
}

