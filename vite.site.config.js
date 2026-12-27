import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

// The public web site: landing page and privacy page. `npm run build:site` adds the game itself in dist-site/play/.
// The Android app uses vite.config.js and dist/ only, so nothing here can reach it.
const path = (p) => fileURLToPath(new URL(p, import.meta.url));

// docs/PRIVACY.md is the one source of the privacy text. It uses a title, paragraphs, one list and bold or code words.
function privacyHtml() {
  const inline = (s) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/`(.+?)`/g, "<q>$1</q>");
  return readFileSync(path("docs/PRIVACY.md"), "utf8").replace(/\r/g, "").trim().split(/\n\n+/).map((block) => {
    if (block.startsWith("# ")) return `<h1>${inline(block.slice(2))}</h1>`;
    if (block.startsWith("- ")) return `<ul>${block.slice(2).split(/\n- /).map((li) => `<li>${inline(li)}</li>`).join("")}</ul>`;
    return `<p>${inline(block)}</p>`;
  }).join("\n");
}

export default defineConfig({
  root: path("site"),
  base: "./",
  publicDir: path("site/public"),
  server: { fs: { allow: [path(".")] } },
  plugins: [{ name: "privacy-text", transformIndexHtml: (html) => html.replace("<!-- docs/PRIVACY.md -->", privacyHtml) }],
  build: {
    outDir: path("dist-site"),
    emptyOutDir: true,
    target: ["es2020", "edge88", "firefox78", "chrome87", "safari14"], // the same floor as vite.config.js
    rollupOptions: { input: { index: path("site/index.html"), privacy: path("site/privacy/index.html") } },
  },
});
