// The owner's version as an automatic update for the owner's phone (docs/PHONE_UPDATES.md):
//   node scripts/pack-owner.mjs <built game> <out folder>   (npm run build:owner-update)
// Writes owner.json (which version), owner.bin (the list of its files) and files/<sha-256>.bin (each file). The page they
// land on is public, so all but owner.json is locked with android/owner-update.pub.pem; only the owner's phone has the key
// that opens it (WebUpdate.java). They are in <out folder>/v2. The first app that updated itself (T-498, 29 Dec 2026) reads
// <out folder> itself, with the whole game as one zip in owner.bin: it goes when the owner's phone has the newer app. One file at a time: the phone needs little memory and downloads only what changed.
import { execFileSync } from "node:child_process";
import { constants, createCipheriv, createHash, publicEncrypt, randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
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

// Every file below `dir`, with its path as the phone writes it.
const filesIn = (dir) => readdirSync(dir, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => join(f.parentPath, f.name).slice(join(dir, "/").length).replaceAll("\\", "/"))
  .sort();

export function pack(game, out, publicKey) {
  mkdirSync(join(out, "files"), { recursive: true });
  let size = 0;
  const index = filesIn(game).map((path) => {
    const data = readFileSync(join(game, path));
    const hash = createHash("sha256").update(data).digest("hex");
    writeFileSync(join(out, "files", `${hash}.bin`), lock(data, publicKey));
    size += data.length;
    return `${hash} ${path}\n`;
  });
  writeFileSync(join(out, "owner.bin"), lock(Buffer.from(index.join("")), publicKey));
  return { files: index.length, size };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [game, out] = process.argv.slice(2);
  if (!game || !out) throw new Error("usage: node scripts/pack-owner.mjs <built game> <out folder>");
  const root = new URL("../", import.meta.url);
  const { appShell } = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));
  const publicKey = process.env.OWNER_UPDATE_PUB ?? readFileSync(new URL("android/owner-update.pub.pem", root), "utf8");
  const build = Number(execFileSync("git", ["log", "-1", "--format=%ct"], { encoding: "utf8" })); // as __BUILD__ in vite.config.js
  const { files, size } = pack(game, join(out, "v2"), publicKey);
  const zip = execFileSync("zip", ["-q", "-r", "-", "."], { cwd: game, maxBuffer: 2 ** 28 });
  writeFileSync(join(out, "owner.bin"), lock(zip, publicKey));
  for (const dir of [out, join(out, "v2")]) writeFileSync(join(dir, "owner.json"), `${JSON.stringify({ build, app: appShell })}\n`);
  console.log(`owner update ${build}, app ${appShell}, ${files} files, ${(size / 1e6).toFixed(1)} MB`);
}
