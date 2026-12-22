// Headless Chrome with one page. Used by browser.mjs; vite.mjs must run.
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const PORT = 9400 + (process.pid % 400); // a new one per run: the last Chrome may still hold its port
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function openChrome() {
  const chrome = spawn(process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", [
    "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "t206-chrome-"))}`,
    "--no-first-run", "--window-size=844,390", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "about:blank",
  ], { stdio: "ignore" });
  let url;
  for (let i = 0; i < 100 && !url; i += 1) {
    await wait(200);
    url = await fetch(`http://127.0.0.1:${PORT}/json/list`).then((r) => r.json()).then((l) => l.find((p) => p.type === "page")?.webSocketDebuggerUrl).catch(() => null);
  }
  if (!url) { chrome.kill(); throw new Error("no Chrome page"); }
  const ws = new WebSocket(url);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.addEventListener("message", (m) => {
    const msg = JSON.parse(m.data);
    if (msg.method === "Runtime.exceptionThrown") errors.push(msg.params.exceptionDetails?.exception?.description ?? "exception");
    if (msg.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(msg.params.type)) errors.push(msg.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 300));
    pending.get(msg.id)?.(msg);
    pending.delete(msg.id);
  });
  const send = (method, params = {}) => new Promise((r) => { id += 1; pending.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description?.split("\n")[0]);
    return r.result?.result?.value;
  };
  await send("Runtime.enable");
  const size = (width, height, deviceScaleFactor = 1) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor, mobile: false });
  return {
    errors, evaluate, size,
    async open(address, ready) {
      await send("Page.navigate", { url: address });
      for (let i = 0; i < 300; i += 1) {
        await wait(100);
        if (await evaluate(`Boolean(${ready})`).catch(() => false)) return;
      }
      throw new Error(`not ready: ${address.replace(/^https?:\/\/[^/]+/, "")} ${errors.join(" | ")}`);
    },
    async shot(file, clip) {
      const r = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: clip.scale ?? 1 } } : {}) });
      writeFileSync(file, Buffer.from(r.result.data, "base64"));
    },
    close() { ws.close(); chrome.kill(); },
  };
}
