import { FREE, ROAD, equip, isUnlocked, itemKey, loadProgress, roadStep, saveProgress } from "../config/progress.js";
import { HATS, PALETTES, wearableLayers } from "../hero/cosmetics.js";
import { getHeroDef, heroLookId } from "./versus/versusHeroLayer.js";
import { ScreenBase, label, lockGlyph, panel, rect, star } from "../ui/uiKit.js";
import { itemName } from "../ui/itemNames.js";
import { COLORS, withAlpha } from "../theme/tokens.js";

// Locker: pick a hero, a hat and a colour. Locked items show the stars they need on the Star Road.
// Nothing here is sold.

const FIGHTER = { x: 176, feetY: 300, rig: 170 };
const TABS = Object.freeze(["hero", "hat", "palette"]);
const TAB_NAMES = Object.freeze({ hero: "HEROES", hat: "HATS", palette: "COLOURS" });
const HEROES = Object.freeze(["pudd", "chonk", "ninja", "vector"]);

export function itemsOf(kind) {
  if (kind === "hero") return HEROES;
  if (kind === "hat") return ["default", ...Object.keys(HATS)];
  return ["default", ...Object.keys(PALETTES)];
}

export function buildLockerLayout(kind) {
  const items = itemsOf(kind);
  const cols = 4;
  const w = 112;
  const h = 64;
  const gap = 8;
  const x0 = 372;
  return {
    back: rect(48, 16, 96, 48),
    done: rect(683, 331, 160, 56),
    tabs: TABS.map((t, i) => ({ id: t, rect: rect(372 + i * 162, 16, 154, 48) })),
    items: items.map((id, i) => ({ id, rect: rect(x0 + (i % cols) * (w + gap), 84 + Math.floor(i / cols) * (h + gap), w, h) })),
  };
}

export class LockerScene extends ScreenBase {
  constructor() {
    super();
    this.tab = "hero";
    this.preview = null;
  }

  onEnter(game) {
    this.enterBase(game);
    this.progress = loadProgress();
    this.tab = "hero";
    this.preview = null;
    this.layout();
  }

  onExit() {
    // Everything unlocked has now been seen: the dot on the Home LOCKER button goes away.
    const p = loadProgress();
    p.seen = [...p.unlocked];
    saveProgress(p);
    this.exitBase();
  }

  layout() {
    const box = buildLockerLayout(this.tab);
    this.box = box;
    this.controls = [
      { id: "back", rect: box.back, onPress: (g) => g?.switchScene?.("menu") },
      { id: "done", rect: box.done, kind: "primary", onPress: (g) => g?.switchScene?.("menu") },
      ...box.tabs.map((t) => ({ id: `tab:${t.id}`, rect: t.rect, onPress: () => this.setTab(t.id) })),
      ...box.items.map((it) => ({ id: `item:${it.id}`, rect: it.rect, itemId: it.id, onPress: () => this.pick(it.id) })),
    ];
  }

  setTab(tab) {
    this.tab = tab;
    this.preview = null;
    this.layout();
  }

  wearsLayers() {
    return wearableLayers(getHeroDef(this.progress.equipped.hero));
  }

  pick(id) {
    const kind = this.tab;
    if (kind !== "hero" && !this.wearsLayers()[kind === "hat" ? "hat" : "palette"]) return;
    if (!isUnlocked(this.progress, kind, id)) {
      this.preview = id; // show how it looks, and what it costs
      return;
    }
    this.preview = null;
    this.progress = saveProgress(equip(this.progress, kind, id));
  }

  update(dt) {
    this.tickPress(dt);
  }

  look() {
    const e = this.progress.equipped;
    const look = { hero: e.hero, hat: e.hat, palette: e.palette };
    if (this.preview) look[this.tab] = this.preview;
    return heroLookId(look.hero, look.hat, look.palette);
  }

  render(ctx, _alpha, game) {
    const p = this.progress;
    const box = this.box;
    const c = (id) => this.controls.find((x) => x.id === id);
    this.beginBox(ctx);

    this.button(ctx, c("back"), "BACK");
    for (const t of box.tabs) {
      const ctl = c(`tab:${t.id}`);
      ctl.highlight = this.tab === t.id;
      this.button(ctx, ctl, TAB_NAMES[t.id]);
    }

    this.spotlight(ctx, FIGHTER.x, FIGHTER.feetY, FIGHTER.rig, this.preview ? COLORS.dim : COLORS.structure);
    const lookName = this.preview ? itemName(this.tab, this.preview) : itemName("hero", p.equipped.hero);
    label(ctx, lookName, FIGHTER.x, FIGHTER.feetY + 16, { size: 16, display: true, align: "center" });
    if (this.preview) {
      const step = roadStep({ kind: this.tab, id: this.preview });
      label(ctx, `UNLOCKS AT ${step?.stars ?? "?"} STARS · YOU HAVE ${p.stars}`, FIGHTER.x, FIGHTER.feetY + 40, { size: 11, color: COLORS.muted, align: "center" });
    }

    const flat = this.tab !== "hero" && !this.wearsLayers()[this.tab === "hat" ? "hat" : "palette"];
    for (const it of box.items) {
      const ctl = c(`item:${it.id}`);
      const kind = this.tab;
      const unlocked = isUnlocked(p, kind, it.id);
      const equipped = p.equipped[kind] === it.id;
      const fresh = unlocked && !(FREE[kind] ?? []).includes(it.id) && !(p.seen ?? []).includes(itemKey(kind, it.id));
      ctl.disabled = flat;
      this.withPress(ctx, ctl, () => {
        const r = it.rect;
        panel(ctx, r, {
          fill: equipped ? withAlpha(COLORS.accent, 0.12) : this.preview === it.id ? COLORS.surface2 : COLORS.surface,
          stroke: equipped ? COLORS.accent : COLORS.line,
          width: equipped ? 2 : 1,
          radius: 12,
        });
        const cx = r.x + r.width / 2;
        const swatch = kind === "palette" && it.id !== "default" ? PALETTES[it.id].body : kind === "hero" ? getHeroDef(it.id).palette.body : null;
        if (swatch) {
          ctx.beginPath();
          ctx.arc(r.x + 18, r.y + 22, 7, 0, Math.PI * 2);
          ctx.fillStyle = unlocked && !flat ? swatch : withAlpha(swatch, 0.3);
          ctx.fill();
        }
        label(ctx, itemName(kind, it.id), swatch ? r.x + 32 : cx, r.y + 23, { size: 11, color: unlocked && !flat ? COLORS.text : COLORS.dim, align: swatch ? "left" : "center" });
        if (!unlocked) {
          const step = roadStep({ kind, id: it.id });
          lockGlyph(ctx, cx - 18, r.y + 46, COLORS.dim);
          label(ctx, String(step?.stars ?? ""), cx + 4, r.y + 45, { size: 11, color: COLORS.muted, align: "center" });
          star(ctx, cx + 22, r.y + 45, 5, COLORS.muted);
        } else if (equipped) {
          label(ctx, "ON", cx, r.y + 45, { size: 11, color: COLORS.accent, align: "center" });
        } else if (fresh) {
          label(ctx, "NEW", cx, r.y + 45, { size: 11, color: COLORS.accent, align: "center" });
        }
      });
    }
    if (flat) label(ctx, `${itemName("hero", p.equipped.hero)} WEARS ITS OWN LOOK`, 600, 330, { size: 11, color: COLORS.muted, align: "center" });

    this.button(ctx, c("done"), "DONE", "", "primary");
    this.endBox(ctx);
    this.renderHeroes(game, FIGHTER.rig, [{ slot: "locker-p1", heroId: this.look(), x: FIGHTER.x, feetY: FIGHTER.feetY, facing: 1, dim: this.preview ? 0.55 : 1 }]);
  }
}

export { ROAD };
