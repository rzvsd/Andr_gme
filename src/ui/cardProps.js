import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { CARD_COLORS, COLORS, TINTS } from "../theme/tokens.js";

// The small thing that stands behind a hero on a moment card (D-19): one per id in CARD_PROPS (cards.js), with a toon
// look and an outline. Feet at 0, about one unit wide. Only token colours.
const PROP_COLORS = {
  brass: CARD_COLORS.frame, gold: CARD_COLORS.edge, steel: COLORS.structure, dark: COLORS.dim, pale: COLORS.text,
  amber: TINTS.ray, peach: CARD_COLORS.peach, rose: TINTS.hoop, lemon: TINTS.nova, light: TINTS.nova,
};
const Q = Math.PI / 2;
const part = (prim, d, p, c, r, sc) => ({ prim, d, p, c, r, sc });
const wheels = (xs, z) => xs.map((x) => part("cyl", [0.15, 0.15, 0.12, 14], [x, 0.15, z], "dark", [Q, 0, 0]));

export const PROPS = Object.freeze({
  cup: [ // a trophy cup that holds light
    part("cyl", [0.26, 0.32, 0.14, 18], [0, 0.07, 0], "brass"),
    part("cyl", [0.07, 0.12, 0.3, 12], [0, 0.28, 0], "brass"),
    part("cyl", [0.42, 0.17, 0.52, 20], [0, 0.68, 0], "gold"),
    part("torus", [0.17, 0.045, 6, 16], [-0.43, 0.72, 0], "brass"),
    part("torus", [0.17, 0.045, 6, 16], [0.43, 0.72, 0], "brass"),
    part("sphere", [0.36], [0, 0.96, 0], "light", undefined, [1, 0.72, 1]),
  ],
  lamp: [ // a desk lamp that is on
    part("cyl", [0.28, 0.32, 0.1, 18], [0, 0.05, 0], "steel"),
    part("cyl", [0.045, 0.045, 0.72, 8], [0, 0.42, 0], "steel"),
    part("sphere", [0.2], [0, 0.74, 0], "light"),
    part("cyl", [0.2, 0.46, 0.4, 20], [0, 0.98, 0], "brass"),
  ],
  crate: [
    part("box", [0.72, 0.74, 0.72], [0, 0.4, 0], "peach"),
    ...[0.08, 0.72].map((y) => part("box", [0.82, 0.14, 0.82], [0, y, 0], "brass")),
    part("box", [0.1, 0.72, 0.04], [0, 0.4, 0.37], "brass", [0, 0, 0.84]),
  ],
  bell: [
    part("torus", [0.11, 0.04, 6, 16], [0, 1.02, 0], "steel"),
    part("sphere", [0.27], [0, 0.72, 0], "gold"),
    part("cyl", [0.27, 0.42, 0.48, 20], [0, 0.48, 0], "gold"),
    part("cyl", [0.5, 0.5, 0.09, 22], [0, 0.23, 0], "brass"),
    part("sphere", [0.11], [0, 0.12, 0], "dark"),
  ],
  mug: [
    part("cyl", [0.36, 0.33, 0.72, 20], [-0.08, 0.36, 0], "pale"),
    part("cyl", [0.37, 0.37, 0.1, 20], [-0.08, 0.4, 0], "peach"),
    part("torus", [0.19, 0.055, 6, 16], [0.34, 0.38, 0], "pale"),
  ],
  chair: [ // an office chair on wheels
    ...[0, Math.PI / 3, (2 * Math.PI) / 3].map((a) => part("box", [0.74, 0.06, 0.09], [0, 0.12, 0], "dark", [0, a, 0])),
    ...[-0.34, 0, 0.34].map((x) => part("sphere", [0.07], [x, 0.06, x ? 0 : 0.32], "dark")),
    part("cyl", [0.05, 0.05, 0.34, 8], [0, 0.3, 0], "steel"),
    part("rbox", [0.68, 0.15, 0.6, 0.06], [0, 0.5, 0], "peach"),
    part("box", [0.08, 0.34, 0.08], [-0.34, 0.68, 0], "steel"),
    part("rbox", [0.14, 0.58, 0.56, 0.06], [-0.36, 0.96, 0], "peach", [0, 0, 0.12]),
  ],
  forklift: [
    part("rbox", [0.62, 0.36, 0.5, 0.06], [-0.16, 0.36, 0], "amber"),
    part("box", [0.2, 0.2, 0.46], [-0.36, 0.6, 0], "amber"),
    ...[-0.42, 0.1].map((x) => part("box", [0.05, 0.56, 0.05], [x, 0.8, 0.2], "dark")),
    part("box", [0.62, 0.06, 0.5], [-0.16, 1.08, 0], "dark"),
    part("box", [0.08, 1.02, 0.4], [0.24, 0.58, 0], "steel"),
    part("box", [0.3, 0.06, 0.4], [0.42, 0.2, 0], "steel"),
    ...wheels([-0.36, 0.06], 0.24),
  ],
  chicken: [ // a rubber chicken that stands up straight
    ...[-0.1, 0.1].map((x) => part("cyl", [0.03, 0.03, 0.26, 6], [x, 0.14, 0], "amber")),
    ...[-0.07, 0.13].map((x) => part("box", [0.17, 0.05, 0.12], [x, 0.03, 0.03], "amber")),
    part("sphere", [0.31], [0, 0.46, 0], "lemon", undefined, [1, 0.95, 0.85]),
    part("cyl", [0.11, 0.18, 0.4, 12], [0.06, 0.82, 0], "lemon", [0, 0, -0.1]),
    part("sphere", [0.17], [0.09, 1.04, 0], "lemon"),
    part("cone", [0.075, 0.22, 10], [0.33, 1.02, 0], "amber", [0, 0, -Q]),
    ...[[0, 1.2], [0.1, 1.24], [0.19, 1.19]].map(([x, y]) => part("sphere", [0.065], [x, y, 0], "rose")),
    part("sphere", [0.035], [0.16, 1.09, 0.15], "dark"),
    part("cone", [0.13, 0.3, 10], [-0.34, 0.58, 0], "lemon", [0, 0, 0.9]),
  ],
  cuckoo: [ // a clock house with its bird out
    part("box", [0.66, 0.62, 0.36], [0, 0.46, 0], "peach"),
    ...[-1, 1].map((s) => part("box", [0.58, 0.1, 0.48], [s * 0.2, 0.9, 0], "brass", [0, 0, s * -0.7])),
    part("cyl", [0.2, 0.2, 0.06, 20], [0, 0.4, 0.2], "pale", [Q, 0, 0]),
    part("box", [0.03, 0.15, 0.03], [0, 0.46, 0.25], "dark"),
    part("box", [0.11, 0.03, 0.03], [0.05, 0.4, 0.25], "dark"),
    part("sphere", [0.12], [0.02, 0.8, 0.32], "lemon"),
    part("cone", [0.045, 0.12, 8], [0.17, 0.8, 0.34], "amber", [0, 0, -Q]),
    ...[-0.14, 0.14].map((x) => part("capsule", [0.05, 0.1], [x, 0.11, 0.1], "brass")),
  ],
  clock: [ // a round clock whose hands hang down
    part("cyl", [0.5, 0.5, 0.16, 26], [0, 0.6, 0], "pale", [Q, 0, 0]),
    part("torus", [0.5, 0.06, 8, 28], [0, 0.6, 0.02], "brass"),
    part("box", [0.05, 0.32, 0.04], [0.06, 0.46, 0.12], "dark", [0, 0, 0.35]),
    part("box", [0.05, 0.24, 0.04], [-0.06, 0.5, 0.12], "dark", [0, 0, -0.5]),
    part("sphere", [0.05], [0, 0.6, 0.12], "dark"),
    ...[[0, 1], [0.4, 0.6], [0, 0.2], [-0.4, 0.6]].map(([x, y]) => part("box", [0.05, 0.05, 0.03], [x, y, 0.1], "steel")),
    ...[-0.28, 0.28].map((x) => part("capsule", [0.06, 0.12], [x, 0.12, 0], "brass", [0, 0, x])),
  ],
});

const PRIMS = {
  sphere: (r) => new THREE.SphereGeometry(r, 16, 11),
  capsule: (r, h) => new THREE.CapsuleGeometry(r, h, 4, 12),
  box: (...d) => new THREE.BoxGeometry(...d),
  rbox: (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 2, r),
  cyl: (...d) => new THREE.CylinderGeometry(...d),
  cone: (...d) => new THREE.ConeGeometry(...d),
  torus: (...d) => new THREE.TorusGeometry(...d),
};

function partGeometry({ prim, d, p = [0, 0, 0], c, r = [0, 0, 0], sc = [1, 1, 1] }) {
  const made = PRIMS[prim](...d);
  const g = made.index ? made.toNonIndexed() : made;
  g.deleteAttribute("uv");
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...sc)));
  const color = new THREE.Color(PROP_COLORS[c]);
  const n = g.attributes.position.count;
  g.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: n }, () => color.toArray()).flat(), 3));
  return g;
}

// The outline grows along one normal per corner. Every face direction counts once, whatever its size: by area the top of
// a flat box would win, and the box would get no outline at its sides.
function hullGeometry(geo) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", geo.attributes.position.clone());
  const welded = mergeVertices(g, 1e-3);
  const { index, attributes: { position } } = welded;
  const ways = Array.from({ length: position.count }, () => []); // the face directions met at each corner
  const at = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < index.count; i += 3) {
    for (let k = 0; k < 3; k += 1) at[k].fromBufferAttribute(position, index.getX(i + k));
    const n = at[2].sub(at[1]).cross(at[0].sub(at[1]));
    if (n.lengthSq() < 1e-14) continue; // the weld closed this face
    n.normalize();
    for (let k = 0; k < 3; k += 1) {
      const met = ways[index.getX(i + k)];
      if (!met.some((w) => w.dot(n) > 0.999)) met.push(n.clone());
    }
  }
  const normal = ways.flatMap((met) => met.reduce((sum, n) => sum.add(n), new THREE.Vector3()).normalize().toArray());
  welded.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  return welded;
}

// Three soft steps: the shadow side never goes black.
const gradient = new THREE.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, THREE.RedFormat);
gradient.needsUpdate = true;

// The prop in the light or in the dark, as a still shows a hero (versusHeroLayer.js). The outline is neutral: the red one
// belongs to the player's hero. rimUnits: the width of the outline in units.
export function buildProp(id, lit, rimUnits) {
  const pieces = PROPS[id].map(partGeometry);
  const geometry = mergeGeometries(pieces);
  const paint = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: gradient });
  if (!lit) paint.color.set(COLORS.dim).multiplyScalar(0.25);
  const hull = new THREE.MeshBasicMaterial({ side: THREE.BackSide, color: lit ? COLORS.muted : COLORS.dim });
  hull.onBeforeCompile = (shader) => {
    shader.uniforms.uHull = { value: rimUnits };
    shader.vertexShader = `uniform float uHull;\n${shader.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position + normal * uHull;")}`;
  };
  hull.customProgramCacheKey = () => "propHull";
  const outline = hullGeometry(geometry);
  const root = new THREE.Group();
  root.name = `prop-${id}`;
  root.add(new THREE.Mesh(geometry, paint), new THREE.Mesh(outline, hull));
  return {
    root,
    dispose() {
      root.removeFromParent();
      for (const resource of [geometry, outline, paint, hull]) resource.dispose();
    },
  };
}
