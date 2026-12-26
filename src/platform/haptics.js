// Vibration feedback (harness/DESIGN-DIRECTION.md 4). Loads @capacitor/haptics only on a native platform.
// On the web, in tests or without the plugin every call is a no-op. Each call reads the VIBRATION setting
// at call time.
import { Capacitor } from "@capacitor/core";
import { getSettings } from "../config/settings.js";

const PLAYER_TEAM = 0;

let loading = null;

async function plugin() {
  if (!Capacitor.isNativePlatform()) return null;
  loading ??= (async () => {
    try {
      return await import("@capacitor/haptics");
    } catch {
      return null;
    }
  })();
  return loading;
}

async function run(call) {
  if (!getSettings().vibration) return;
  try {
    const m = await plugin();
    if (m) await call(m);
  } catch {
    // No vibrator or the call failed: feedback is optional.
  }
}

export const impactLight = () => run((m) => m.Haptics.impact({ style: m.ImpactStyle.Light }));
export const impactMedium = () => run((m) => m.Haptics.impact({ style: m.ImpactStyle.Medium }));
export const impactHeavy = () => run((m) => m.Haptics.impact({ style: m.ImpactStyle.Heavy }));
export const win = () => run((m) => m.Haptics.notification({ type: m.NotificationType.Success }));

// Loads the plugin ahead, so the first tick does not wait for it. Nothing happens on the web.
export function warm() {
  plugin().catch(() => {});
}

// A tick for a press on a menu control (harness/design/lobby.md 7), by the strength the kit sends with ui_down:
// "medium" on the primary key, "light" on a locked tap, nothing for any other value. The calls go over an async
// bridge, so at most one tick starts per TICK_GAP_MS. True when a tick was asked for.
const TICKS = { light: impactLight, medium: impactMedium };
const TICK_GAP_MS = 50;
let lastTickMs = Number.NEGATIVE_INFINITY;
const clockMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export function tick(strength, now = clockMs()) {
  const fire = Object.hasOwn(TICKS, strength) ? TICKS[strength] : null;
  if (!fire || now - lastTickMs < TICK_GAP_MS) return false;
  lastTickMs = now;
  fire();
  return true;
}

// Feedback from bus events. In a match: the player is hit (payload team = the player's), a knockout. In the menus:
// the press of a kit control (ui_down, sent at touch down). The first touch of any kind loads the plugin.
// Returns a function that removes the listeners.
export function subscribe(eventBus) {
  const offs = [
    eventBus.on("versus:player_hit", (payload) => {
      if (payload?.team === PLAYER_TEAM) impactMedium();
      else impactLight(); // the player's own shot has landed
    }),
    eventBus.on("versus:kill", () => impactHeavy()),
    eventBus.on("ui_down", (payload) => {
      warm();
      tick(payload?.haptic);
    }),
  ];
  const page = globalThis.window;
  if (typeof page?.addEventListener === "function") {
    page.addEventListener("pointerdown", warm, { once: true, capture: true, passive: true });
    offs.push(() => page.removeEventListener?.("pointerdown", warm, { capture: true }));
  }
  return () => offs.forEach((off) => off?.());
}
