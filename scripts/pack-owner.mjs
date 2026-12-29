// The owner's version as an automatic update for the owner's phone (docs/PHONE_UPDATES.md):
//   node scripts/pack-owner.mjs <built game> <out folder>   (npm run build:owner-update)
// Writes owner.json (which version) and owner.bin (the game, locked). The page it lands on is public, so the game is
// locked with android/owner-update.pub.pem; only the owner's phone has the key that opens it (WebUpdate.java).
import { spawnSync } from "node:child_process";
import { constants, createCipheriv, publicEncrypt, randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const MAGIC = "LOU1";

// Magic, length and RSA-wrapped AES key, 12-byte nonce, AES-256-GCM text with its tag.
export function lock(data, publicKey) {
  const key = randomBytes(32);
  const nonce = randomBytes(12);
  const wrapped = publicEncrypt({ key: publicKey, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: "sha256" }, key);
  const size = Buffer.alloc(2);
  size.writeUInt16BE(wrapped.length);
  const aes = createCipheriv("aes-256-gcm", key, nonce);
  return Buffer.concat([Buffer.from(MAGIC), size, wrapped, nonce, aes.update(data), aes.final(), aes.getAuthTag()]);
}

function run(command, args, options) {
  const r = spawnSync(command, args, { maxBuffer: 2 ** 28, ...options });
  if (r.status !== 0) throw new Error(`${command} failed: ${r.error?.message ?? r.stderr}`);
  return r.stdout;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [game, out] = process.argv.slice(2);
  if (!game || !out) throw new Error("usage: node scripts/pack-owner.mjs <built game> <out folder>");
  const root = new URL("../", import.meta.url);
  const { appShell } = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));
  const publicKey = process.env.OWNER_UPDATE_PUB ?? readFileSync(new URL("android/owner-update.pub.pem", root), "utf8");
  const build = Number(run("git", ["log", "-1", "--format=%ct"], { encoding: "utf8" })); // as __BUILD__ in vite.config.js
  const zip = run("zip", ["-q", "-r", "-", "."], { cwd: resolve(game) });
  const bin = lock(zip, publicKey);
  mkdirSync(out, { recursive: true });
  writeFileSync(`${out}/owner.bin`, bin);
  writeFileSync(`${out}/owner.json`, `${JSON.stringify({ build, app: appShell })}\n`);
  console.log(`owner update ${build}, app ${appShell}, ${(bin.length / 1e6).toFixed(1)} MB`);
}
