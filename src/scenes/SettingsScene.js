import { moneyOf } from "../config/moneyWord.js";
import { FRAME } from "../ui/frame.js";
import { ScreenBase, rect } from "../ui/uiKit.js";
import { COLORS, GRID, HIT, colX, span } from "../theme/tokens.js";
import { getSettings, saveSettings, settingsStored } from "../config/settings.js";
import { COUNT_SERVER, playCounts } from "../config/playCounts.js";
import { isFreshProgress, loadProgress, replayTutorial, resetProgress } from "../config/progress.js";
import { updateLine } from "../platform/updates.js";
import { OWNER_BUILD, allLevelsOpen, openAllLevels } from "../config/owner.js";
import * as haptics from "../platform/haptics.js";

// Settings (harness/DESIGN-DIRECTION.md 5.2, 5.3): one page, two 6-column columns of rows, the rare and
// destructive items on the bottom line. Every tap applies and saves at once; there is no Save button.
// Dialogs (reset, privacy, about) come from the kit; Back closes an open dialog with its safe answer.
// The top bar is the one of every page: BACK to the place that opened Settings, the title, the stars and the coins.

const APP_VERSION = typeof __APP_VERSION__ === "string" ? __APP_VERSION__ : "";

// Design-px rects of direction 5.2. Rows are 56 tall, 12 apart; the bottom line sits on GRID.bottom.
export function buildSettingsLayout() {
  const w = span(6);
  const rowY = (i) => GRID.top + i * (HIT.row + GRID.row);
  const lineY = GRID.bottom - HIT.row;
  const rows = [
    { id: "sound", text: "SOUND EFFECTS", key: "soundEnabled", touch: rect(colX(0), rowY(0), w, HIT.row) },
    { id: "music", text: "MUSIC", key: "musicEnabled", touch: rect(colX(0), rowY(1), w, HIT.row) },
    { id: "vibration", text: "VIBRATION", key: "vibration", touch: rect(colX(0), rowY(2), w, HIT.row) },
    { id: "reduce", text: "LESS FLASHING", key: "reduceFlashing", touch: rect(colX(6), rowY(0), w, HIT.row) },
    { id: "tutorial", text: "REPLAY TUTORIAL", arrow: true, touch: rect(colX(6), rowY(1), w, HIT.row) },
    { id: "left", text: "LEFT-HANDED", key: "leftHanded", hands: true, touch: rect(colX(6), rowY(2), w, HIT.row) },
  ];
  return {
    rows,
    reset: rect(colX(0), lineY, w, HIT.row),
    privacy: rect(colX(6), lineY, span(3), HIT.row),
    about: rect(colX(9), lineY, span(3), HIT.row),
  };
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// Dialog specs for the kit (uiKit openDialog). Panel heights and body tops from direction 5.2 and 5.3.
export function resetDialogSpec(progress, onReset) {
  const lost = [
    ...(progress.levels.length ? [plural(progress.levels.length, "level", "levels")] : []),
    plural(progress.stars, "star", "stars"),
    ...(progress.coins ? [moneyOf(progress.coins)] : []),
  ];
  return {
    title: "START OVER?",
    height: 264,
    bodyTop: 88,
    top: GRID.bandBottom, // so RESET lies clear of RESET PROGRESS under it: two taps on one spot must never erase a game
    lines: [{ text: `You lose ${lost.join(", ")}` }, { text: "and all you unlocked." }, { text: "Settings stay. This cannot be undone.", color: COLORS.muted }],
    buttons: [
      { id: "reset:confirm", text: "RESET", kind: "outline", onPress: onReset },
      { id: "reset:keep", text: "KEEP PROGRESS", kind: "primary" },
    ],
    safeId: "reset:keep",
  };
}

// With a server for the play counts (config/playCounts.js) it says what they hold, and has their switch.
export function privacyDialogSpec({ server = COUNT_SERVER, on = false, onSwitch } = {}) {
  if (server) {
    return {
      title: "PRIVACY",
      height: 308,
      bodyTop: 96,
      lines: [
        { text: "No ads, nothing to buy, no account." },
        { text: "Sent to us: level, win, loss or quit, time," },
        { text: "hero, version, app or web. Not who you are." },
        { text: "Share sends your match, score and a link." },
      ],
      buttons: [
        { id: "privacy:counts", text: on ? "COUNTS: ON" : "COUNTS: OFF", kind: "outline", width: 200, keepOpen: true, onPress: onSwitch },
        { id: "privacy:close", text: "CLOSE", kind: "primary" },
      ],
      safeId: "privacy:close",
    };
  }
  return {
    title: "PRIVACY",
    height: 308,
    bodyTop: 96,
    lines: [
      { text: "No ads, nothing to buy, no account." },
      { text: "No data collected: all stays on this phone." },
      { text: "Share and Challenge send the match, your" }, // what shareText() and challengeText() hold
      { text: "score and a link to the game. No name." },
    ],
    buttons: [{ id: "privacy:close", text: "CLOSE", kind: "primary" }],
    safeId: "privacy:close",
  };
}

// The credit line ("Made by ...") is left out until the owner gives its text (direction 8.4).
// owner: only in the owner's build (config/owner.js), { on, onSwitch } of its switch ALL LEVELS.
export function aboutDialogSpec(version = APP_VERSION, owner = null) {
  return {
    title: "ABOUT",
    height: 308,
    bodyTop: 96,
    lines: [
      { text: version ? `Blind Duel ${version}.` : "Blind Duel." },
      { text: "Fonts: Chakra Petch, Inter (OFL 1.1)." },
      { text: "3D: Three.js (MIT License)." },
      ...(OWNER_BUILD && owner ? [{ text: updateLine(), color: COLORS.accent }] : []),
    ],
    buttons: [...(OWNER_BUILD && owner ? [{ id: "about:levels", text: owner.on ? "ALL LEVELS: ON" : "ALL LEVELS: OFF", kind: "outline", width: 220, onPress: owner.onSwitch }] : []), { id: "about:close", text: "CLOSE", kind: "primary" }],
    safeId: "about:close",
  };
}

export class SettingsScene extends ScreenBase {
  sceneName = "settings";

  constructor() {
    super();
    // Keyboard, as on Home: Tab and the arrows move the kit focus (a dialog's own buttons while it is up), Enter and
    // Space press the focused control. Escape goes through the back router (onBack).
    this.onKeyDown = (event) => {
      if (event.repeat) return; // a held key presses once
      if (event.code === "Tab" || event.code.startsWith("Arrow")) {
        const back = (event.code === "Tab" && event.shiftKey) || event.code === "ArrowLeft" || event.code === "ArrowUp";
        this.moveFocus(back ? -1 : 1);
        event.preventDefault?.();
      } else if (event.code === "Enter" || event.code === "Space") {
        this.pressFocused(this.game);
        event.preventDefault?.();
      }
    };
  }

  onEnter(game, transition) {
    this.enterBase(game, transition);
    // Every scene reloads progress on enter (direction 5.3).
    this.progress = loadProgress();
    this.notSaved = false; // a switch works, but the phone did not keep it
    const L = buildSettingsLayout();
    this.rows = [
      ...L.rows.map((r) => ({ ...r, onPress: (g) => (r.arrow ? this.startTutorial(g) : this.flip(r.key, g)) })),
      { id: "reset", touch: L.reset, disabled: isFreshProgress(this.progress), onPress: () => this.openDialog(resetDialogSpec(this.progress, (g) => this.startOver(g))) },
      { id: "privacy", touch: L.privacy, onPress: () => this.openPrivacy() },
      { id: "about", touch: L.about, onPress: () => this.openAbout() },
    ];
    this.controls = [...this.frameControls({ title: "SETTINGS" }), ...this.rows];
    globalThis.window?.addEventListener("keydown", this.onKeyDown); // no window in the node tests
  }

  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
    this.exitBase();
  }

  // Android back and Escape: an open dialog closes with its safe answer; otherwise the router goes Home.
  onBack() {
    return this.dialogBack();
  }

  // The owner's switch changes the save the game plays on, so it leads Home, where the other one shows.
  openAbout() {
    const owner = OWNER_BUILD ? { on: allLevelsOpen(), onSwitch: (g) => { openAllLevels(!allLevelsOpen()); this.go(g, "menu"); } } : null;
    this.openDialog(aboutDialogSpec(APP_VERSION, owner));
  }

  openPrivacy({ instant = false } = {}) {
    const onSwitch = (g) => {
      this.flip("playCounts", g);
      this.openPrivacy({ instant: true }); // the same dialog, with the new word on its switch
    };
    this.openDialog({ ...privacyDialogSpec({ on: getSettings().playCounts, onSwitch }), instant });
  }

  // Applies at once: saved, then the side effect. reduceFlashing flips the effective value and so stores a
  // boolean; every other tap keeps it as stored (null follows the system).
  // Named flip, not toggle: the kit's row() draws with this.toggle().
  flip(key, game) {
    const on = !getSettings()[key];
    saveSettings({ [key]: on });
    this.notSaved = !settingsStored();
    if (key === "soundEnabled") game?.audioManager?.setEnabled(on);
    else if (key === "musicEnabled") game?.musicManager?.setEnabled(on);
    else if (key === "vibration" && on) haptics.impactLight();
    else if (key === "playCounts") playCounts.setOn(on); // off: what waits on the phone is not sent either
  }

  // Storage refused the save: stay here and say so; else TowerScene would start a ranked match, not the tutorial.
  startTutorial(game) {
    if (replayTutorial()) {
      this.go(game, "versus"); // TowerScene takes the map and rank from the save, and sees tutorialDone false
      return;
    }
    this.openDialog({
      title: "NOT SAVED",
      lines: [{ text: "This phone did not save it. Try again." }],
      buttons: [{ id: "tutorial:failed", text: "CLOSE", kind: "primary" }],
      safeId: "tutorial:failed",
    });
  }

  // Storage refused a key: stay here and say so in one line; the player must not think the reset happened.
  startOver(game) {
    if (resetProgress()) {
      this.go(game, "menu");
      return;
    }
    this.openDialog({
      title: "NOT RESET",
      lines: [{ text: "This phone kept your progress. Try again." }],
      buttons: [{ id: "reset:failed", text: "CLOSE", kind: "primary" }],
      safeId: "reset:failed",
    });
  }

  update(dt) {
    this.tickPress(dt);
  }

  render(ctx) {
    this.beginScreen(ctx);
    const settings = getSettings();
    this.drawFrame(ctx);
    if (this.notSaved) this.kitLabel(ctx, "NOT SAVED", FRAME.stars.x - GRID.gutter, FRAME.titleY, { align: "right" }); // in the bar, beside the title: no room for more
    for (const c of this.rows) {
      if (c.id === "reset") this.outline(ctx, c, "RESET PROGRESS");
      else if (c.id === "privacy") this.secondary(ctx, c, "PRIVACY");
      else if (c.id === "about") this.secondary(ctx, c, "ABOUT");
      else this.row(ctx, c, c.text, c.arrow ? { arrow: true } : { on: Boolean(settings[c.key]), hands: c.hands });
    }
    this.dialog(ctx);
    this.endBox(ctx);
  }
}
