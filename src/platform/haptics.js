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

// Match feedback from existing bus events: the player is hit (payload team = the player's), a knockout.
// Returns a function that removes the listeners.
export function subscribe(eventBus) {
  const offs = [
    eventBus.on("versus:player_hit", (payload) => {
      if (payload?.team === PLAYER_TEAM) impactMedium();
    }),
    eventBus.on("versus:kill", () => impactHeavy()),
  ];
  return () => offs.forEach((off) => off?.());
}
