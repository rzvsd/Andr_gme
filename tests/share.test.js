import { afterEach, describe, expect, it, vi } from "vitest";
import { shareText } from "../src/platform/share.js";

// What a share answers (platform/share.js). The screens say COPIED or NOT SENT by it, and nothing for the rest.
const native = vi.hoisted(() => ({ on: false, share: null }));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => native.on } }));
vi.mock("@capacitor/share", () => ({ Share: { share: (o) => native.share(o) } }));

const refuse = (name, message) => () => Promise.reject(Object.assign(new Error(message), { name }));
const works = () => Promise.resolve();

describe("sharing a card", () => {
  afterEach(() => {
    native.on = false;
    vi.unstubAllGlobals();
  });

  it.each([
    ["the sheet of the browser", { share: works }, "shared"],
    ["its sheet, closed by the player", { share: refuse("AbortError", "Share canceled") }, "closed"],
    ["its sheet, refused by the browser", { share: refuse("NotAllowedError", "Permission denied") }, "failed"],
    ["the clipboard", { clipboard: { writeText: works } }, "copied"],
    ["the clipboard, refused", { clipboard: { writeText: refuse("NotAllowedError", "Document is not focused") } }, "failed"],
    ["neither of the two", {}, "failed"],
  ])("%s", async (_name, navigator, result) => {
    vi.stubGlobal("navigator", navigator);
    expect(await shareText("card")).toBe(result);
  });

  it.each([
    ["sent", works, "shared"], ["closed", refuse("Error", "Share canceled"), "closed"], ["broken", refuse("Error", "No activity found"), "failed"],
  ])("the sheet of Android, %s", async (_name, share, result) => {
    native.on = true;
    native.share = vi.fn(share);
    expect(await shareText("card")).toBe(result);
    expect(native.share.mock.calls[0][0]).toMatchObject({ text: "card" });
  });
});
