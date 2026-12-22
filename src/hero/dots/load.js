import { unpackMesh } from "./body.js";

// The baked meshes of the family (scripts/bake-dots.mjs). `big` is for the menus, `small` for a match. Until a mesh is
// here the rig shows a stand-in ball (body.js), and the still pictures wait.
const FILES = import.meta.glob("./baked/*.bin", { query: "?url", import: "default", eager: true });
const meshes = new Map(); // "dot.big" -> mesh
const waiting = new Map(); // "dot.big" -> promise

export const readyMesh = (id, size) => meshes.get(`${id}.${size}`) ?? null;

export function loadMesh(id, size) {
  const key = `${id}.${size}`;
  if (!waiting.has(key)) {
    const url = FILES[`./baked/${key}.bin`];
    const load = async () => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${key}: ${response.status}`);
      meshes.set(key, unpackMesh(await response.arrayBuffer()));
      return meshes.get(key);
    };
    waiting.set(key, load().catch(() => {
      waiting.delete(key); // no mesh now: the stand-in stays, and the next rig asks again
      return null;
    }));
  }
  return waiting.get(key);
}
