import { createDecipheriv, constants, generateKeyPairSync, privateDecrypt } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { lock } from "../scripts/pack-owner.mjs";
import { updateLine, watchUpdates } from "../src/platform/updates.js";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const flush = () => new Promise((r) => setTimeout(r));

// The owner's phone updates itself (docs/PHONE_UPDATES.md).
describe("the owner's phone looks for a new version", () => {
  let now, seen, page;
  beforeEach(() => {
    now = 0;
    page = { hidden: false, addEventListener: (_, f) => { page.fire = f; } };
    vi.stubGlobal("document", page);
  });
  afterEach(() => vi.unstubAllGlobals());

  const plugin = (answers) => {
    seen = [];
    return {
      ready: async () => void seen.push("ready"),
      check: async () => { seen.push("check"); const a = answers.shift() ?? "none"; if (a === "offline") throw new Error(a); return { state: a }; },
      restart: async () => void seen.push("restart"),
    };
  };
  const leaveFor = async (ms) => {
    page.hidden = true; page.fire();
    now += ms;
    page.hidden = false; page.fire();
    await flush();
  };

  it("at the start, and when the game comes back, at most every ten minutes", async () => {
    watchUpdates({ currentSceneName: "menu" }, plugin([]), () => now);
    await flush();
    expect(seen).toEqual(["ready", "check"]);
    await leaveFor(60e3);
    expect(seen).toHaveLength(2);
    await leaveFor(10 * 60e3);
    expect(seen).toEqual(["ready", "check", "check"]);
  });

  it("looks again at once after no internet", async () => {
    watchUpdates({ currentSceneName: "menu" }, plugin(["offline"]), () => now);
    await flush();
    await leaveFor(1000);
    expect(seen).toEqual(["ready", "check", "check"]);
  });

  it("opens a waiting version after a long absence, never in a match", async () => {
    const game = { currentSceneName: "versus" };
    watchUpdates(game, plugin(["waiting", "waiting"]), () => now);
    await flush();
    await leaveFor(6 * 60e3);
    expect(seen).not.toContain("restart");
    game.currentSceneName = "menu";
    await leaveFor(60e3);
    expect(seen).not.toContain("restart");
    await leaveFor(6 * 60e3);
    expect(seen).toContain("restart");
  });

  it("does nothing without the plugin, and ABOUT has a line for each state", () => {
    expect(() => watchUpdates({}, null)).not.toThrow();
    const lines = [updateLine(0, "off"), updateLine(1798000000, "none"), updateLine(1798000000, "waiting"), updateLine(1798000000, "app")];
    expect(lines[1]).toMatch(/^Owner's version of \d+ \w+,? \d\d:\d\d\.$/);
    for (const l of lines) expect(l.length, l).toBeLessThanOrEqual(44);
  });
});

describe("the update on the public page", () => {
  it("opens only with the private key", () => {
    const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const bin = lock(Buffer.from("progress_owner"), publicKey);
    expect(bin.includes("progress_owner")).toBe(false);
    const n = bin.readUInt16BE(4);
    const key = privateDecrypt({ key: privateKey, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: "sha256" }, bin.subarray(6, 6 + n));
    const aes = createDecipheriv("aes-256-gcm", key, bin.subarray(6 + n, 18 + n)).setAuthTag(bin.subarray(-16));
    expect(Buffer.concat([aes.update(bin.subarray(18 + n, -16)), aes.final()]).toString()).toBe("progress_owner");
  });

  it("the key stays out of git and out of the store build", () => {
    expect(read(".gitignore")).toContain("owner-update.properties");
    const gradle = read("android/app/build.gradle");
    expect(gradle.match(/ownerUpdate\.getProperty/g)).toHaveLength(1);
    expect(gradle).toMatch(/debug \{\s+buildConfigField 'String', 'UPDATE_KEY', "\\"\$\{ownerUpdate/);
  });

  // An update brings only the web part. When the app around it changes in a way the game needs (a new plugin, new Java the
  // game calls), raise appShell in package.json and change this list: phones then ask for an install in place of breaking.
  it("knows the app it needs", () => {
    const { appShell, dependencies } = JSON.parse(read("package.json"));
    const plugins = Object.keys(dependencies).filter((d) => d.startsWith("@capacitor/") && !/android|core/.test(d));
    const java = readdirSync(new URL("../android/app/src/main/java/com/andr/gme/", import.meta.url)).sort();
    expect({ appShell, plugins, java }).toEqual({
      appShell: 1,
      plugins: ["@capacitor/app", "@capacitor/haptics", "@capacitor/share"],
      java: ["MainActivity.java", "UpdatesPlugin.java", "WebUpdate.java"],
    });
  });
});
