// Share a text card. Android: the system share sheet through the official Capacitor plugin. Web: the Web Share
// API, else the clipboard. Nothing leaves the phone unless the player taps Share and picks an app.
// Returns "shared", "copied" or "failed".

import { Capacitor } from "@capacitor/core";

export async function shareText(text) {
  try {
    if (Capacitor.isNativePlatform()) {
      const { Share } = await import("@capacitor/share");
      await Share.share({ text, dialogTitle: "Share" });
      return "shared";
    }
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      await navigator.share({ text });
      return "shared";
    }
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return "copied";
    }
  } catch {
    // The player closed the sheet, or the browser refused: nothing to do.
  }
  return "failed";
}
