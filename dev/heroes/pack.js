import { heroParts, heroBones } from "./rig.js";

// A mesh as a small binary: positions in 1/8000 units, normals and bone weights in bytes.
export function pack(m) {
  const n = m.pos.length / 3, t = m.idx.length, b = new ArrayBuffer(8 + n * 6 + n * 4 + n * 6 + t * 2 + 8), v = new DataView(b);
  if (n > 65535) throw new Error("too many points");
  v.setUint32(0, n, true); v.setUint32(4, t, true); let o = 8;
  for (const p of m.pos) { v.setInt16(o, Math.round(p * 8000), true); o += 2; }
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) v.setInt8(o++, Math.round(m.nor[i * 3 + k] * 127)); v.setUint8(o++, Math.round(m.misc[i * 2 + 1] * 255)); }
  for (let i = 0; i < n; i++) { v.setUint8(o++, m.misc[i * 2]); v.setInt8(o++, m.bone[i * 4]); v.setInt8(o++, m.bone[i * 4 + 2]); v.setUint8(o++, 0); v.setUint8(o - 1, Math.round(Math.min(1.6, m.bone[i * 4 + 1]) * 159)); v.setInt16(o, Math.round(m.bone[i * 4 + 3] * 8000), true); o += 2; }
  for (const q of m.idx) { v.setUint16(o, q, true); o += 2; }
  return b;
}
export function unpack(def, b) {
  const v = new DataView(b), n = v.getUint32(0, true), t = v.getUint32(4, true); let o = 8;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), misc = new Float32Array(n * 2), bone = new Float32Array(n * 4), idx = new Uint32Array(t);
  for (let i = 0; i < n * 3; i++, o += 2) pos[i] = v.getInt16(o, true) / 8000;
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) nor[i * 3 + k] = v.getInt8(o++) / 127; misc[i * 2 + 1] = v.getUint8(o++) / 255; }
  for (let i = 0; i < n; i++, o += 6) { misc[i * 2] = v.getUint8(o); bone[i * 4] = v.getInt8(o + 1); bone[i * 4 + 2] = v.getInt8(o + 2); bone[i * 4 + 1] = v.getUint8(o + 3) / 159; bone[i * 4 + 3] = v.getInt16(o + 4, true) / 8000; }
  for (let i = 0; i < t; i++, o += 2) idx[i] = v.getUint16(o, true);
  return { pos, nor, misc, bone, idx, bones: heroBones(def), parts: heroParts(def), tris: t / 3 };
}
