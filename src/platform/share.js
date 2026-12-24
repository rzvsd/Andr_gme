// Share a text card. Android: the system share sheet through the official Capacitor plugin. Web: the Web Share
// API, else the clipboard. Nothing leaves the phone unless the player taps Share and picks an app.
// Returns "shared", "copied", "closed" (the player left the share sheet, or one is open already: nothing to say) or
// "failed" (nothing was sent or copied).

import { Capacitor } from "@capacitor/core";

let running = null; // { visit }: the share that has not answered yet

// One share at a time: a further tap while the sheet of the first one is open asks for no second sheet. visit: an object
// that stands for this visit of the page. Some sheets never answer: then only that visit waits for them, and once its
// page was left sharing works again.
export async function shareText(text, visit) {
  if (running && running.visit === visit) return "closed";
  const mine = { visit };
  running = mine;
  try {
    return await send(text);
  } finally {
    if (running === mine) running = null;
  }
}

async function send(text) {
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
  } catch (error) {
    // The player closed the sheet: the Web Share API says AbortError, the Android plugin "Share canceled". A sheet of a
    // page that was left is still open: InvalidStateError, and "Can't share while sharing is in progress".
    if (["AbortError", "InvalidStateError"].includes(error?.name) || /cancel|in progress/i.test(error?.message ?? "")) return "closed";
  }
  return "failed";
}
