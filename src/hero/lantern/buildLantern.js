import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { COLORS } from "../../theme/tokens.js";
import { HATS } from "../cosmetics.js";
import { PAINTS, RULES } from "./rules.js";

// Builds one Lantern Folk rig from a creature def (creatures.js) by the rig contract of DDC 3.1.
// Runs in Node (no WebGL needed): geometry and materials only.
//
// Hierarchy: root (fighter position) > tilt (lean, knockout) > mirror (scale.x = facing) >
//            feet | yaw (small turn toward the camera) > squash (scale about the feet) > groups.
// Chains (one InstancedMesh each) hang off `root`; their instance matrices are in root space.
// Facing: call `setFacing(f)`. It sets `nodes.mirror.scale.x` and moves the chain rest pose to match.
// (DDC 3.1 names `root.scale.x`; the rig mirrors one level down so the chains can stay unmirrored.)
//
// Resources (DDC 3.1, E-04, E-05):
// - Geometry is cached per def and refcounted. A rig never disposes it; the cache does at count 0.
// - Materials are per rig: body (toon), face, hull, plus per-group extras. A reveal on one rig never
//   lights another rig of the same creature.
// - Module-wide resources (gradient texture, bead and ring geometry) carry `userData.shared = true`. Nobody
//   else disposes them; this file counts the rigs that use them and frees the ones no rig uses (`users`).
// - The rim width is a per-rig uniform set by `setRimPx` right before each render (E-06).

export const YAW = 0.35;
const TEAM_HEX = [COLORS.p1, COLORS.p2];

function makeGradient() {
  // three soft steps: the shadow side never goes black, so a pale body stays pale in light
  const tex = new THREE.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

const markShared = (r) => {
  r.userData.shared = true;
  return r;
};

export const shared = Object.freeze({
  gradient: markShared(makeGradient()),
  bead: markShared(new THREE.SphereGeometry(1, 10, 8)),
  ring: markShared(new THREE.TorusGeometry(1, 0.28, 6, 14)),
  cut: markShared(new THREE.OctahedronGeometry(1.15)),
});

// Live rigs per shared resource. `dispose()` on a shared resource only makes every renderer drop its copy and its
// dispose listener; the object stays good and the next draw uploads it again. It is freed when its last rig goes while
// other rigs are left (every rig uses the gradient, so that count is the number of live rigs). When the last rig of a
// scene goes, the resources wait for the next build, which frees them first: so a match that ends never frees a
// resource itself (DDC 3.1), and its renderer is still let go.
const users = new Map(Object.values(shared).map((r) => [r, 0]));

function freeUnused() {
  for (const [r, n] of users) if (n === 0) r.dispose();
}

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpS = new THREE.Vector3();
const tmpP = new THREE.Vector3();
const tmpC = new THREE.Color();

// --- materials ----------------------------------------------------------------------------------

// Toon with two patches: a per-rig paint colour for body (shell) vertices, and an emissive that
// follows the vertex colour (the body lift of DDC 4.3 keeps each part's own colour).
function makeToon(extra = {}) {
  const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: shared.gradient, ...extra });
  mat.emissive.set(0xffffff);
  mat.emissiveIntensity = 0;
  const uniforms = { uPaint: { value: new THREE.Color(1, 1, 1) }, uPaintOn: { value: 0 } };
  mat.userData.paint = uniforms;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = "attribute float paint;\nvarying float vPaint;\n" + shader.vertexShader.replace(
      "#include <color_vertex>",
      "#include <color_vertex>\nvPaint = paint;"
    );
    shader.fragmentShader = "uniform vec3 uPaint;\nuniform float uPaintOn;\nvarying float vPaint;\n" + shader.fragmentShader
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, uPaint, vPaint * uPaintOn);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= diffuseColor.rgb;");
  };
  mat.customProgramCacheKey = () => "lanternToon";
  return mat;
}

// Inverted hull pushed out along smooth normals by a per-rig width in world units.
function makeHull(widthUniform) {
  const mat = new THREE.MeshBasicMaterial({ side: THREE.BackSide });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uHull = widthUniform;
    shader.vertexShader = "uniform float uHull;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>",
      "vec3 transformed = position + normal * uHull;"
    );
  };
  mat.customProgramCacheKey = () => "lanternHull";
  return mat;
}

// --- geometry -----------------------------------------------------------------------------------

function primitive(part) {
  const d = part.d ?? [];
  switch (part.prim) {
    case "sphere": return d[0] >= 0.3 ? new THREE.SphereGeometry(d[0], 16, 11) : d[0] >= 0.12 ? new THREE.SphereGeometry(d[0], 12, 8) : new THREE.SphereGeometry(d[0], 8, 6);
    case "capsule": return new THREE.CapsuleGeometry(d[0], d[1], 4, 12);
    case "box": return new THREE.BoxGeometry(d[0], d[1], d[2]);
    case "rbox": return new RoundedBoxGeometry(d[0], d[1], d[2], 2, d[3]);
    case "cyl": return new THREE.CylinderGeometry(d[0], d[1], d[2], d[3] ?? 16);
    case "cone": return new THREE.ConeGeometry(d[0], d[1], d[2] ?? 16);
    case "torus": return new THREE.TorusGeometry(d[0], d[1], d[2] ?? 6, d[3] ?? 20, d[4] ?? Math.PI * 2);
    case "shape": {
      const shape = new THREE.Shape(part.pts.map(([x, y]) => new THREE.Vector2(x, y)));
      for (const hole of part.holes ?? []) shape.holes.push(new THREE.Path(hole.map(([x, y]) => new THREE.Vector2(x, y))));
      return new THREE.ExtrudeGeometry(shape, { depth: part.depth ?? 0.04, bevelEnabled: false, curveSegments: 4 });
    }
    default: throw new Error(`unknown prim ${part.prim}`);
  }
}

// One part in group-local space: position, normal, colour, paint flag (1 = body colour, repaintable).
// `facets` (a flat part): [hex, paint] per cut face, used in turn.
function partGeometry(part, hex, pivot, paint, facets) {
  let g = primitive(part);
  if (g.index) g = g.toNonIndexed();
  if (part.flat) g.computeVertexNormals(); // no shared corners, so every face gets its own normal
  for (const name of Object.keys(g.attributes)) if (name !== "position" && name !== "normal") g.deleteAttribute(name);
  const sc = part.sc ?? [1, 1, 1];
  const r = part.r ?? [0, 0, 0];
  const p = part.p ?? [0, 0, 0];
  tmpM.compose(tmpP.set(p[0], p[1], p[2]), tmpQ.setFromEuler(tmpE.set(r[0], r[1], r[2])), tmpS.set(sc[0], sc[1], sc[2]));
  g.applyMatrix4(tmpM);
  g.translate(-pivot[0], -pivot[1], -pivot[2]);
  const n = g.attributes.position.count;
  const colors = new Float32Array(n * 3);
  const paints = new Float32Array(n);
  const normal = g.attributes.normal;
  let face = -1;
  for (let i = 0; i < n; i += 1) {
    if (!i || (facets && tmpP.fromBufferAttribute(normal, i).distanceTo(tmpS.fromBufferAttribute(normal, i - 1)) > 1e-3)) {
      face += 1;
      tmpC.set(facets ? facets[face % facets.length][0] : hex);
    }
    tmpC.toArray(colors, i * 3);
    paints[i] = (facets ? facets[face % facets.length][1] : paint) ? 1 : 0;
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  g.setAttribute("paint", new THREE.Float32BufferAttribute(paints, 1));
  return g;
}

function merge(pieces) {
  const geo = pieces.length > 1 ? mergeGeometries(pieces) : pieces[0];
  if (pieces.length > 1) pieces.forEach((p) => p.dispose());
  return geo;
}

// The hull grows along one normal per corner. Every face direction counts once, whatever its size: by area the top of a
// flat box would win, and the box would get no rim at its sides.
function hullGeometry(geo) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", geo.attributes.position.clone());
  const welded = mergeVertices(g, 1e-3);
  g.dispose();
  const { index, attributes: { position } } = welded;
  const sum = new Float32Array(position.count * 3);
  const ways = Array.from({ length: position.count }, () => []); // the face directions met at each corner
  const at = [tmpP, tmpS, new THREE.Vector3()];
  for (let i = 0; i < index.count; i += 3) {
    for (let k = 0; k < 3; k += 1) at[k].fromBufferAttribute(position, index.getX(i + k));
    at[2].sub(at[1]);
    at[0].sub(at[1]);
    const n = at[2].cross(at[0]);
    if (n.lengthSq() < 1e-14) continue; // the weld closed this face
    n.normalize();
    for (let k = 0; k < 3; k += 1) {
      const v = index.getX(i + k);
      if (ways[v].some((w) => w.dot(n) > 0.999)) continue;
      ways[v].push(n.clone());
      for (let a = 0; a < 3; a += 1) sum[v * 3 + a] += n.getComponent(a);
    }
  }
  welded.setAttribute("normal", new THREE.BufferAttribute(sum, 3));
  welded.normalizeNormals();
  return welded;
}

function footGeometry(feet, colors) {
  const paint = feet.c === "body";
  const part = feet.box ? { prim: "box", d: feet.box } : { prim: "sphere", d: [feet.r], sc: feet.sc ?? [1, 1, 1] };
  const y = feet.box ? feet.box[1] / 2 : feet.r * part.sc[1];
  return merge((feet.legs ?? [0]).map((x) => partGeometry({ ...part, p: [x, y, 0] }, colors[feet.c], [0, 0, 0], paint)));
}

const isGlow = (part) => part.role === "face" || String(part.c).startsWith("light");

// Groups in parent-first order (by depth). Throws a clear error for an unknown parent or a cycle.
function groupDefsOf(def) {
  const groupDefs = { body: {}, ...def.groups };
  const depth = {};
  const depthOf = (name, seen = []) => {
    if (depth[name] !== undefined) return depth[name];
    if (seen.includes(name)) throw new Error(`${def.id}: group parent cycle at "${name}"`);
    const parent = groupDefs[name].parent;
    if (parent && !groupDefs[parent]) throw new Error(`${def.id}: group "${name}" has unknown parent "${parent}"`);
    depth[name] = parent ? depthOf(parent, [...seen, name]) + 1 : 0;
    return depth[name];
  };
  const order = Object.keys(groupDefs).sort((a, b) => depthOf(a) - depthOf(b));
  return { groupDefs, order };
}

function checkGroup(def, groupDefs, name, what) {
  if (!groupDefs[name]) throw new Error(`${def.id}: ${what} uses unknown group "${name}"`);
}

// Team band on a chain of n beads (C5): P1 one solid run of two, P2 two separate beads. Of the candidates,
// the one that covers the fewest kin-tint beads wins (ties keep the default), so a tint accent bead stays
// visible where the bead count allows it. `tintAt[i]` is true when bead i has the colour key "tint".
export function teamBand(n, team, tintAt = []) {
  let best = n >= 4 ? (team ? [1, 3] : [1, 2]) : team ? [0, 2] : [1, 2];
  const covered = (c) => c.filter((i) => tintAt[i]).length;
  let score = covered(best);
  for (let i = 0; i < n && score > 0; i += 1) {
    for (let j = i + 1; j < n && score > 0; j += 1) {
      if (team ? j - i < 2 : j - i !== 1) continue;
      const s = covered([i, j]);
      if (s < score) {
        best = [i, j];
        score = s;
      }
    }
  }
  return best;
}

// Builds every geometry of a def once: one piece per (group, role, kind, glow-up extra), one hull per
// hull group, the foot.
function buildGeometrySet(def) {
  const { groupDefs, order } = groupDefsOf(def);
  for (const part of def.parts) checkGroup(def, groupDefs, part.g ?? "body", `part "${part.id}"`);
  for (const cd of def.chains ?? []) checkGroup(def, groupDefs, cd.group ?? "body", "a chain");
  const extra = new Set(def.glowUp?.extra ?? []);
  const meshes = [];
  for (const name of order) {
    const gd = groupDefs[name];
    const pivot = gd.pivot ?? [0, 0, 0];
    const buckets = new Map();
    const hullPieces = [];
    for (const part of def.parts) {
      if ((part.g ?? "body") !== name) continue;
      const glow = isGlow(part);
      const isExtra = extra.has(part.id);
      const key = `${part.role}|${glow ? "glow" : "solid"}|${isExtra ? 1 : 0}`;
      if (!buckets.has(key)) buckets.set(key, { role: part.role, glow, extra: isExtra, pieces: [] });
      const facets = part.cs?.map((c) => [def.colors[c], c === "body"]);
      buckets.get(key).pieces.push(partGeometry(part, def.colors[part.c], pivot, part.c === "body", facets));
      if (gd.hull && !glow && !isExtra) hullPieces.push(partGeometry(part, def.colors[part.c], pivot, false));
    }
    for (const b of buckets.values()) meshes.push({ group: name, role: b.role, glow: b.glow, extra: b.extra, geo: merge(b.pieces) });
    if (hullPieces.length) {
      const merged = merge(hullPieces);
      meshes.push({ group: name, role: "rim", groupRole: gd.role ?? "body", hull: true, geo: hullGeometry(merged) });
      merged.dispose();
    }
  }
  const feet = def.feet ? footGeometry(def.feet, def.colors) : null;
  const all = meshes.map((m) => m.geo);
  if (feet) all.push(feet);
  return { meshes, feet, all };
}

const geometryCache = new Map(); // def -> { refs, set }

function acquireGeometry(def) {
  let entry = geometryCache.get(def);
  if (!entry) {
    entry = { refs: 0, set: buildGeometrySet(def) };
    geometryCache.set(def, entry);
  }
  entry.refs += 1;
  return entry.set;
}

function releaseGeometry(def) {
  const entry = geometryCache.get(def);
  if (!entry) return;
  entry.refs -= 1;
  if (entry.refs > 0) return;
  for (const g of entry.set.all) g.dispose();
  geometryCache.delete(def);
}

// Live cache refs for a def (tests and the dev page readout).
export function geometryRefs(def) {
  return geometryCache.get(def)?.refs ?? 0;
}

// A small cap from the old hat shapes, scaled to the cap limit (DDC 6.8: 0.3 u or less).
function capGeometry(id, hex) {
  const s = HATS[id]?.shape;
  if (!s || id === "none") return null;
  const pieces = [];
  const brimH = Math.max(0.02, s.brimHeight);
  pieces.push(partGeometry({ prim: "cyl", d: [s.brimRadius, s.brimRadius, brimH, 14], p: [0, brimH / 2, 0] }, hex, [0, 0, 0], false));
  if (s.points) { // a crown: a low band with a ring of points, so it never reads as a plain cap
    const band = s.crownHeight * 0.45;
    const tip = s.crownHeight - band;
    pieces.push(partGeometry({ prim: "cyl", d: [s.crownRadius, s.crownBase, band, 14], p: [0, brimH + band / 2, 0] }, hex, [0, 0, 0], false));
    for (let i = 0; i < s.points; i += 1) {
      const a = (i / s.points) * Math.PI * 2;
      const at = [Math.sin(a) * s.crownRadius * 0.7, brimH + band + tip / 2, Math.cos(a) * s.crownRadius * 0.7];
      pieces.push(partGeometry({ prim: "cone", d: [s.crownRadius * 0.32, tip, 8], p: at }, hex, [0, 0, 0], false));
    }
  } else if (s.crownHeight > 0) {
    pieces.push(partGeometry({ prim: "cyl", d: [s.crownRadius, s.crownBase, s.crownHeight, 14], p: [0, brimH + s.crownHeight / 2, 0] }, hex, [0, 0, 0], false));
  }
  const geo = merge(pieces);
  const size = Math.max(2 * s.brimRadius, 2 * s.crownBase, brimH + s.crownHeight);
  const k = 0.3 / size;
  geo.scale(k, k, k);
  return geo;
}

function trisOf(mesh) {
  const g = mesh.geometry;
  const n = g.index ? g.index.count : g.attributes.position.count;
  return (n / 3) * (mesh.isInstancedMesh ? mesh.count : 1);
}

function visibleInTree(obj, root) {
  for (let o = obj; o; o = o.parent) {
    if (!o.visible) return false;
    if (o === root) return true;
  }
  return true;
}

// --- the rig ------------------------------------------------------------------------------------

export function buildLantern(def) {
  if (!def || !def.parts) throw new Error("buildLantern needs a creature def (getCreature returns null for an unknown id)");
  freeUnused();
  const set = acquireGeometry(def);
  const { groupDefs, order } = groupDefsOf(def);

  const root = new THREE.Group();
  root.name = def.id;
  const tilt = new THREE.Group();
  const mirror = new THREE.Group();
  const feetG = new THREE.Group();
  const yaw = new THREE.Group();
  const squash = new THREE.Group();
  root.add(tilt);
  tilt.add(mirror);
  mirror.add(feetG, yaw);
  yaw.add(squash);
  yaw.rotation.y = YAW;

  // per-rig materials
  const body = makeToon();
  const face = new THREE.MeshBasicMaterial({ vertexColors: true });
  const hullWidth = { value: RULES.rimPx / RULES.unitPx };
  const hull = makeHull(hullWidth);
  const owned = [body, face, hull]; // every material this rig frees
  const toons = [body]; // shell toons: paint and reveal
  const chainToons = []; // chain toons: reveal only (bead geometry has no paint attribute)
  const ownMats = new Map(); // group -> toon
  const glassMats = new Map(); // group -> transparent glow material

  const groups = {};
  for (const name of order) {
    const gd = groupDefs[name];
    const pivot = gd.pivot ?? [0, 0, 0];
    const obj = new THREE.Group();
    obj.name = name;
    const parentPivot = gd.parent ? groupDefs[gd.parent].pivot ?? [0, 0, 0] : [0, 0, 0];
    obj.position.set(pivot[0] - parentPivot[0], pivot[1] - parentPivot[1], pivot[2] - parentPivot[2]);
    (gd.parent ? groups[gd.parent] : squash).add(obj);
    obj.userData.rest = { p: obj.position.clone(), r: obj.rotation.clone(), s: obj.scale.clone() };
    obj.userData.def = gd;
    obj.userData.pivot = pivot;
    obj.userData.role = gd.role ?? "body";
    groups[name] = obj;
  }

  const meshes = [];
  const lights = [];
  const extras = [];
  for (const m of set.meshes) {
    const gd = groupDefs[m.group];
    let mat;
    if (m.hull) mat = hull;
    else if (m.glow && gd.transparent) {
      if (!glassMats.has(m.group)) {
        const g = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: gd.transparent, depthWrite: false });
        glassMats.set(m.group, g);
        owned.push(g);
      }
      mat = glassMats.get(m.group);
    } else if (m.glow) mat = face;
    else if (gd.ownMat) {
      if (!ownMats.has(m.group)) {
        const t = makeToon();
        ownMats.set(m.group, t);
        owned.push(t);
        toons.push(t);
      }
      mat = ownMats.get(m.group);
    } else mat = body;
    const mesh = new THREE.Mesh(m.geo, mat);
    mesh.name = `${m.group}-${m.role}${m.glow ? "-glow" : ""}${m.extra ? "-extra" : ""}`;
    mesh.userData.role = m.role;
    if (m.hull) mesh.userData.groupRole = m.groupRole;
    groups[m.group].add(mesh);
    meshes.push(mesh);
    if (m.glow && m.role === "face" && !m.extra) lights.push(mesh);
    if (m.extra) {
      mesh.visible = false;
      extras.push(mesh);
    }
  }

  // feet: one InstancedMesh with two instances, role body
  let feet = null;
  if (set.feet) {
    feet = new THREE.InstancedMesh(set.feet, body, 2);
    feet.name = `${def.id}-feet`;
    feet.frustumCulled = false;
    feet.userData.role = "body";
    for (let i = 0; i < 2; i += 1) feet.setMatrixAt(i, tmpM.makeTranslation((i ? 1 : -1) * def.feet.sep * 0.5, 0, 0));
    feetG.add(feet);
    meshes.push(feet);
  }

  // anchors: cap on the body (squashes with it), weapon at the shared muzzle (mirrors with facing)
  const cap = new THREE.Group();
  cap.name = "cap-anchor";
  const capDef = def.anchors?.cap ?? [0, RULES.hitH, 0];
  cap.position.set(capDef[0], capDef[1], 0);
  cap.rotation.z = THREE.MathUtils.degToRad(capDef[2] ?? 0);
  squash.add(cap);
  const weapon = new THREE.Object3D();
  weapon.name = "weapon-anchor";
  weapon.position.set(RULES.muzzle.x, RULES.muzzle.y, 0);
  mirror.add(weapon);

  // chains: rest pose in root space, role trailing
  const toRoot = new THREE.Matrix4();
  const restChain = (ch) => {
    root.updateMatrixWorld(true);
    toRoot.copy(root.matrixWorld).invert();
    let k = 0;
    for (const st of ch.strands) {
      for (let i = 0; i < ch.perStrand; i += 1, k += 1) {
        st.markers[i].getWorldPosition(tmpP).applyMatrix4(toRoot);
        tmpQ.setFromEuler(tmpE.set(0, ch.def.shape === "ring" && i % 2 ? Math.PI / 2 : 0, 0));
        ch.mesh.setMatrixAt(k, tmpM.compose(tmpP, tmpQ, tmpS.setScalar(ch.radii[i])));
      }
    }
    ch.mesh.instanceMatrix.needsUpdate = true;
  };
  const chains = (def.chains ?? []).map((cd, ci) => {
    const group = groups[cd.group ?? "body"];
    const pivot = group.userData.pivot;
    const strands = cd.strands.map((sd) => {
      const anchor = new THREE.Object3D();
      anchor.position.set(sd.at[0] - pivot[0], sd.at[1] - pivot[1], sd.at[2] - pivot[2]);
      group.add(anchor);
      const markers = [];
      const acc = new THREE.Vector3();
      for (const off of sd.offs) {
        acc.add(tmpP.fromArray(off));
        const mk = new THREE.Object3D();
        mk.position.copy(acc);
        anchor.add(mk);
        markers.push(mk);
      }
      return { anchor, markers, n: markers.length };
    });
    const perStrand = strands[0].n;
    const radii = new Float32Array(perStrand);
    for (let i = 0; i < perStrand; i += 1) {
      radii[i] = cd.r.length === perStrand ? cd.r[i] : cd.r[0] + (cd.r[cd.r.length - 1] - cd.r[0]) * (perStrand > 1 ? i / (perStrand - 1) : 0);
    }
    const mat = cd.light ? new THREE.MeshBasicMaterial({ color: 0xffffff }) : makeToon({ vertexColors: false, color: 0xffffff });
    owned.push(mat);
    if (!cd.light) chainToons.push(mat);
    const count = strands.length * perStrand;
    const mesh = new THREE.InstancedMesh(shared[cd.shape] ?? shared.bead, mat, count);
    mesh.name = `${def.id}-chain${ci}`;
    mesh.frustumCulled = false;
    mesh.userData.role = "trailing";
    const keyAt = (i) => (cd.cs ? cd.cs[i] : cd.c);
    const baseColors = [];
    for (let s = 0; s < strands.length; s += 1) {
      for (let i = 0; i < perStrand; i += 1) baseColors.push(new THREE.Color(def.colors[keyAt(i)]));
    }
    const tintAt = Array.from({ length: perStrand }, (_, i) => keyAt(i) === "tint");
    const bands = [teamBand(perStrand, 0, tintAt), teamBand(perStrand, 1, tintAt)];
    root.add(mesh);
    meshes.push(mesh);
    const ch = { def: cd, mesh, strands, radii, baseColors, perStrand, bands, light: !!cd.light };
    restChain(ch);
    return ch;
  });

  const teamColor = new THREE.Color();
  const glowTint = new THREE.Color(1, 1, 1);
  const state = {
    team: 0, facing: 1, dark: false, reveal: 0, paint: "default", cap: "none", glowUp: false,
    bodyOn: true, faceOn: true, disposed: false,
  };
  let capMesh = null;

  const applyFace = () => {
    const base = state.dark ? RULES.faceDark : 1;
    const level = base + (RULES.faceFlare - base) * state.reveal;
    face.color.copy(glowTint).multiplyScalar(level);
    // the glow-up tint also goes on the glass (DDC 7.9)
    for (const g of glassMats.values()) g.color.copy(glowTint);
  };
  const applyVisible = () => {
    const { bodyOn, faceOn } = state;
    for (const m of meshes) {
      if (extras.includes(m) && !state.glowUp) m.visible = false;
      else m.visible = m.userData.role === "face" ? bodyOn || faceOn : bodyOn;
    }
    if (capMesh) capMesh.visible = bodyOn;
  };

  const rig = {
    def, root, groups, chains, lights, meshes,
    nodes: { tilt, mirror, feet: feetG, yaw, squash },
    anchors: { cap, weapon },
    materials: { body, face, hull, hullWidth, owned },
    state,

    setTeam(team) {
      if (state.disposed) return;
      state.team = team ? 1 : 0;
      hull.color.copy(teamColor.set(TEAM_HEX[state.team])).multiplyScalar(0.85);
      // trailing band: P1 one solid run of two beads, P2 two separate beads (C5), off the tint bead if it can
      for (const ch of chains) {
        const n = ch.perStrand;
        const band = ch.bands[state.team];
        teamColor.set(TEAM_HEX[state.team]);
        let k = 0;
        for (let s = 0; s < ch.strands.length; s += 1) {
          for (let i = 0; i < n; i += 1, k += 1) ch.mesh.setColorAt(k, band.includes(i) ? teamColor : ch.baseColors[k]);
        }
        ch.mesh.instanceColor.needsUpdate = true;
      }
    },
    // own creature in the dark arena: face light at 0.6 x until a reveal
    setDark(on) {
      if (state.disposed) return;
      state.dark = !!on;
      applyFace();
    },
    // k 0..1: face light toward 1.7 x and the body emissive lift (DDC 4.3); per rig only
    setReveal(k) {
      if (state.disposed) return;
      state.reveal = Math.min(1, Math.max(0, Number(k) || 0));
      for (const t of toons) t.emissiveIntensity = RULES.bodyLift * state.reveal;
      for (const t of chainToons) t.emissiveIntensity = RULES.bodyLift * state.reveal;
      applyFace();
    },
    // dark arena visibility: the body only during a reveal, the face light also during its own flash
    setVisible(bodyOn, faceOn) {
      if (state.disposed) return;
      state.bodyOn = !!bodyOn;
      state.faceOn = !!faceOn;
      applyVisible();
    },
    // f < 0 faces -x, else +x; the chain rest pose follows (motion overwrites it once it runs)
    setFacing(f) {
      if (state.disposed) return;
      state.facing = f < 0 ? -1 : 1;
      mirror.scale.x = state.facing;
      for (const ch of chains) restChain(ch);
    },
    // shell parts only (vertex paint flag 1); chain toons are skipped (DDC 6.8)
    setPaint(id) {
      if (state.disposed) return;
      const hex = Object.prototype.hasOwnProperty.call(PAINTS, id) ? PAINTS[id] : null;
      state.paint = hex ? id : "default";
      for (const t of toons) {
        t.userData.paint.uPaintOn.value = hex ? 1 : 0;
        if (hex) t.userData.paint.uPaint.value.set(hex);
      }
    },
    setCap(id) {
      if (state.disposed) return;
      if (capMesh) {
        capMesh.removeFromParent();
        capMesh.geometry.dispose();
        capMesh = null;
      }
      const hex = Object.entries(def.colors).find(([k]) => k !== "body" && k !== "tint" && !k.startsWith("light"))?.[1] ?? def.colors.body;
      const geo = capGeometry(id, hex);
      state.cap = geo ? id : "none";
      if (!geo) return;
      capMesh = new THREE.Mesh(geo, body);
      capMesh.name = "cap";
      capMesh.userData.role = "soft";
      cap.add(capMesh);
      applyVisible();
    },
    setGlowUp(on) {
      if (state.disposed) return;
      state.glowUp = !!on;
      glowTint.set(state.glowUp && def.glowUp?.tint ? def.glowUp.tint : 0xffffff);
      applyVisible();
      applyFace();
    },
    // rim width in px at the renderer's px per unit; call right before each render. Non-finite input is ignored.
    setRimPx(px, unitPx) {
      if (state.disposed || !Number.isFinite(px) || !Number.isFinite(unitPx)) return;
      hullWidth.value = px / Math.max(1e-6, unitPx);
    },
    // draw calls and triangles of what is visible now; body zone in px at match size from the vertices
    // of the zone roles in the current pose, without the rim (the 2.2 pixel measure is the reference)
    stats() {
      let calls = 0;
      let tris = 0;
      root.traverse((o) => {
        if ((o.isMesh || o.isInstancedMesh) && visibleInTree(o, root)) {
          calls += 1;
          tris += trisOf(o);
        }
      });
      root.updateMatrixWorld(true);
      const toRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
      const local = new THREE.Matrix4();
      const inst = new THREE.Matrix4();
      const zone = new THREE.Box3();
      for (const m of meshes) {
        if (!RULES.zoneRoles.includes(m.userData.role) || !visibleInTree(m, root)) continue;
        local.multiplyMatrices(toRoot, m.matrixWorld);
        const pos = m.geometry.attributes.position;
        const n = m.isInstancedMesh ? m.count : 1;
        for (let i = 0; i < n; i += 1) {
          if (m.isInstancedMesh) m.getMatrixAt(i, inst);
          else inst.identity();
          inst.premultiply(local);
          for (let j = 0; j < pos.count; j += 1) zone.expandByPoint(tmpP.fromBufferAttribute(pos, j).applyMatrix4(inst));
        }
      }
      return {
        calls,
        tris: Math.round(tris),
        zoneW: Math.round((zone.max.x - zone.min.x) * RULES.unitPx),
        zoneH: Math.round((zone.max.y - zone.min.y) * RULES.unitPx),
      };
    },
    // frees what this rig owns: its materials, instanced buffers, cap; drops its geometry ref
    dispose() {
      if (state.disposed) return;
      state.disposed = true;
      root.removeFromParent();
      if (capMesh) capMesh.geometry.dispose();
      for (const ch of chains) ch.mesh.dispose();
      if (feet) feet.dispose();
      for (const m of owned) m.dispose();
      releaseGeometry(def);
      for (const r of uses) {
        users.set(r, users.get(r) - 1);
        if (users.get(r) === 0 && users.get(shared.gradient) > 0) r.dispose();
      }
    },
  };
  const uses = new Set([shared.gradient, ...chains.map((ch) => ch.mesh.geometry)]);
  for (const r of uses) users.set(r, users.get(r) + 1);
  rig.setTeam(0);
  rig.setReveal(0);
  return rig;
}
