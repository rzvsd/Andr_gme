import { unpackMesh } from "./body.js";

// The baked meshes of the family (scripts/bake-dots.mjs). `big` is for the menus, `small` for a match. Until a mesh is
// here the rig shows a stand-in ball (body.js), and the still pictures wait.
const FILES = import.meta.glob("./baked/*.bin", { query: "?url", import: "default", eager: true });
const meshes = new Map(); // "dot.big" -> mesh
const waiting = new Map(); // "dot.big" -> promise
const RETRY_MS = 2000; // the wait after a failed load; it doubles up to a minute
const RETRY_MAX_MS = 60000;

// Shapes made of these meshes stay in memory, and each renderer keeps a copy of what it drew. Every match has its own
// renderer, so at its end the match lets go of the copies (`letGo("small")`); the next draw makes them again.
const shapes = { big: new Set(), small: new Set() };
export function keep(geometry, size) {
  geometry.userData.shared = true; // the sweep at the end of a match leaves it alone (towerWorld.js)
  shapes[size].add(geometry);
  return geometry;
}
export function letGo(size) {
  for (const geometry of shapes[size]) geometry.dispose();
}

// The id of the baked mesh a def wears: its own, or that of the look it is made from (lightsout/guardians.js).
export const meshOf = (def) => def.mesh ?? def.id;
export const readyMesh = (id, size) => meshes.get(`${id}.${size}`) ?? null;

// The mesh, as soon as it is here. Without a network it keeps trying, so a rig on the screen gets its shape later.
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
    const keepTrying = (ms) => load().catch(async () => {
      await new Promise((resolve) => setTimeout(resolve, ms));
      return keepTrying(Math.min(ms * 2, RETRY_MAX_MS));
    });
    waiting.set(key, keepTrying(RETRY_MS));
  }
  return waiting.get(key);
}
