import { ScreenBase, label, rect } from "../ui/uiKit.js";
import { GRID, HIT, TYPE, colX, span } from "../theme/tokens.js";

// Settings: stub from WP-0 (T-92) so the scene, Back and Escape can be wired before the screen is built.
// WP-3b (T-96) replaces it with the rows and dialogs of harness/DESIGN-DIRECTION.md 5.2.

export class SettingsScene extends ScreenBase {
  onEnter(game) {
    this.enterBase(game);
    this.controls = [
      { id: "back", rect: rect(GRID.left, GRID.bandTop, span(2), HIT.touch), onPress: (g) => g?.switchScene?.("menu") },
    ];
  }

  onExit() {
    this.exitBase();
  }

  update(dt) {
    this.tickPress(dt);
  }

  render(ctx) {
    this.beginBox(ctx);
    this.button(ctx, this.controls[0], "BACK");
    label(ctx, "SETTINGS", colX(2), (GRID.bandTop + GRID.bandBottom) / 2, { size: TYPE.d2, display: true });
    this.endBox(ctx);
  }
}
