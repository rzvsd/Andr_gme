import * as THREE from "three";
import { ARMS_DEF } from "./arms.js";
import { partsOf } from "./body.js";
import { loadMesh, readyMesh } from "./load.js";

// A weapon that lies in the arena: the same shape as in a hand, but in the materials of the scene, so the dark hides it.
// toon(color) -> material. The geometry is shared and stays in memory; the materials are the caller's.

const LONGEST = 0.66; // every weapon has this size on its longest side
const EMPTY = new THREE.BufferGeometry();
EMPTY.userData.shared = true;

let shapes = null; // part index -> geometry
const frames = new Map(); // weapon id -> { middle, scale }
function cut(mesh) {
  const attribute = (array, n) => new THREE.BufferAttribute(array, n);
  const [position, normal] = [attribute(mesh.pos, 3), attribute(mesh.nor, 3)];
  shapes = mesh.runs.map(([from, count]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", position);
    g.setAttribute("normal", normal);
    g.setIndex(attribute(mesh.idx.slice(from, from + count), 1));
    g.userData.shared = true;
    return g;
  });
}
function frameOf(id, parts) {
  if (!frames.has(id)) {
    const box = new THREE.Box3();
    const p = new THREE.Vector3();
    for (const i of parts) {
      const { index, attributes } = shapes[i];
      for (let k = 0; k < index.count; k += 1) box.expandByPoint(p.fromBufferAttribute(attributes.position, index.getX(k)));
    }
    const size = box.getSize(new THREE.Vector3());
    frames.set(id, { middle: box.getCenter(new THREE.Vector3()), scale: LONGEST / Math.max(size.x, size.y) });
  }
  return frames.get(id);
}

export function armModel(id, toon) {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);
  const parts = partsOf(ARMS_DEF).flatMap((p, i) => (p.arm === id ? [i] : []));
  const meshes = parts.map((i) => new THREE.Mesh(EMPTY, toon(partsOf(ARMS_DEF)[i].color)));
  inner.add(...meshes);
  const fill = (mesh) => {
    if (!mesh) return;
    if (!shapes) cut(mesh);
    const { middle, scale } = frameOf(id, parts);
    meshes.forEach((m, k) => { m.geometry = shapes[parts[k]]; });
    inner.scale.setScalar(scale);
    inner.position.copy(middle).multiplyScalar(-scale);
  };
  const ready = readyMesh("arms", "small");
  if (ready) fill(ready);
  else loadMesh("arms", "small").then(fill);
  return group;
}
