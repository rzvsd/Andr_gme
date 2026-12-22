// Cosmetic layers that sit on top of a body (CharacterDef). Equipping is a
// data merge, never new geometry code: body × hat × palette → one def.
// Nothing here may touch physics: hats change the look, not the hitbox.
// On a lantern creature a hat is a small cap and a palette recolours the body only (DDC 6.8).
import { PAINTS } from "./lantern/rules.js";

const hats = {
  bucket: {
    name: "Bucket hat",
    shape: { crownRadius: 0.3, crownBase: 0.36, crownHeight: 0.3, brimRadius: 0.56, brimHeight: 0.06 },
  },
  beanie: {
    name: "Beanie",
    shape: { crownRadius: 0.22, crownBase: 0.5, crownHeight: 0.34, brimRadius: 0.53, brimHeight: 0.12 },
  },
  headband: {
    name: "Headband",
    shape: {
      crownRadius: 0,
      crownBase: 0,
      crownHeight: 0,
      brimRadius: 0.44,
      brimHeight: 0.09,
      offsetY: -0.3,
      tail: [
        { length: 0.3, at: [-0.56, -0.04, -0.1], angle: 0.5 },
        { length: 0.3, at: [-0.82, -0.16, -0.1], angle: -0.7 },
      ],
    },
  },
  tophat: {
    name: "Top hat",
    shape: { crownRadius: 0.27, crownBase: 0.27, crownHeight: 0.5, brimRadius: 0.46, brimHeight: 0.05 },
  },
  fez: {
    name: "Fez",
    shape: { crownRadius: 0.2, crownBase: 0.27, crownHeight: 0.3, brimRadius: 0.27, brimHeight: 0.02, offsetY: -0.02 },
  },
  crown: {
    name: "Crown",
    // the last Star Road step; on a lantern creature `points` puts a ring of points on the crown (buildLantern.js)
    shape: { crownRadius: 0.3, crownBase: 0.3, crownHeight: 0.3, brimRadius: 0.32, brimHeight: 0.04, points: 5 },
  },
};
// "No cap" was the last Star Road step until the crown. It looks like the free default (BARE), so no list shows it:
// it is not enumerable, and Object.keys(HATS) leaves it out. HATS.none still works, so an old save that has it loads
// and wears it.
Object.defineProperty(hats, "none", {
  enumerable: false,
  value: {
    name: "No cap",
    // a brim too small to see keeps the shared hat code (spring, KO fly-off) happy
    shape: { crownRadius: 0, crownBase: 0, crownHeight: 0, brimRadius: 0.001, brimHeight: 0.001 },
  },
});
export const HATS = Object.freeze(hats);

// Body colors: every `body` is the measured paint of the same id. The other fields
// are for the old fighters of the hero lab only; accent is the hat.
export const PALETTES = Object.freeze({
  mint: { name: "Mint", body: PAINTS.mint, bodyShade: "#5dcaa5", accent: "#f0997b", accentShade: "#d85a30", glow: "#eafff6" },
  lavender: { name: "Lavender", body: PAINTS.lavender, bodyShade: "#9c82e0", accent: "#f5c242", accentShade: "#d99a1a", glow: "#f3ecff" },
  lemon: { name: "Lemon", body: PAINTS.lemon, bodyShade: "#d9c21f", accent: "#3b8bea", accentShade: "#1f5fb3", glow: "#fffbd6" },
  coral: { name: "Coral", body: PAINTS.coral, bodyShade: "#e0523f", accent: "#2ec4b6", accentShade: "#1a8f85", glow: "#ffe9e5" },
  sky: { name: "Sky", body: PAINTS.sky, bodyShade: "#3fa9e8", accent: "#ff6fae", accentShade: "#d6397f", glow: "#e8f7ff" },
  bone: { name: "Bone", body: PAINTS.bone, bodyShade: "#c9bda3", accent: "#2c2c2a", accentShade: "#111111", glow: "#ffffff" },
});

// Which layers a body can wear. Flat art (sprite, vector) draws its own clothes.
export function wearableLayers(def) {
  const flat = Boolean(def.sprite) || def.art === "vectorFighter";
  return { hat: !flat, palette: !flat };
}

export function composeDef(base, { hat, palette } = {}) {
  const layers = wearableLayers(base);
  const hatDef = layers.hat && hat ? HATS[hat] : null;
  const pal = layers.palette && palette ? PALETTES[palette] : null;
  if (!hatDef && !pal) return base;
  const nextPalette = pal
    ? { ...base.palette, body: pal.body, bodyShade: pal.bodyShade, accent: pal.accent, accentShade: pal.accentShade, glow: pal.glow }
    : base.palette;
  return Object.freeze({
    ...base,
    palette: nextPalette,
    shape: hatDef ? { ...base.shape, hat: hatDef.shape } : base.shape,
    // the bullet is the identity in the dark, so it follows the body color
    bullet: pal ? { ...base.bullet, color: pal.body } : base.bullet,
    cosmetics: { hat: hat ?? null, palette: palette ?? null },
  });
}
