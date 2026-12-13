import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { COLORS } from "../../theme/tokens.js";

// Builds one options-page fighter from its plain data (directions.js): primitives merged per group
// with vertex colours, one toon material per fighter (it flashes), one emissive face material per
// fighter (it dims and flares), an inverted-hull team rim per solid group, bead chains as one
// InstancedMesh each, and the feet as one InstancedMesh. Dev page only.
//
// Hierarchy: root (x, y) > tilt (lean, knockout, screen plane) > mirror (scale.x = facing) >
//            feet | yaw (small turn toward the front) > squash (scale about the feet) > groups.
// Chains live in world space in `f.world`, which the page adds to the scene.

export const YAW = 0.35;
const TEAM_HEX = [COLORS.p1, COLORS.p2];

function makeGradient() {
  // three soft steps: the shadow side never goes black, so a pale body stays pale in a reveal
  const data = new Uint8Array([150, 205, 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

// Inverted hull pushed out along smooth normals by a width in world units (set per view so the rim
// stays about 2 px wide).
function makeHullMat(hex, widthUniform) {
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(0.85), side: THREE.BackSide });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uHull = widthUniform;
    shader.vertexShader = "uniform float uHull;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>",
      "vec3 transformed = position + normal * uHull;"
    );
  };
  mat.customProgramCacheKey = () => "optionsHull";
  return mat;
}

const hullWidth = { value: 0.1 };
export const shared = {
  hullWidth,
  gradient: makeGradient(),
  bead: new THREE.SphereGeometry(1, 10, 8),
  ring: new THREE.TorusGeometry(1, 0.28, 6, 14),
  hullMats: TEAM_HEX.map((hex) => makeHullMat(hex, hullWidth)),
  teamColors: TEAM_HEX.map((hex) => new THREE.Color(hex)),
};

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpS = new THREE.Vector3();
const tmpP = new THREE.Vector3();
const tmpC = new THREE.Color();

function primitive(part) {
  const d = part.d ?? [];
  switch (part.s) {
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
    default: throw new Error(`unknown shape ${part.s}`);
  }
}

// Geometry of one part in group-local space, painted with one colour, only position/normal/color.
function partGeometry(part, hex, pivot) {
  let g = primitive(part);
  if (g.index) g = g.toNonIndexed();
  for (const name of Object.keys(g.attributes)) if (name !== "position" && name !== "normal") g.deleteAttribute(name);
  const sc = part.sc ?? [1, 1, 1];
  const r = part.r ?? [0, 0, 0];
  const p = part.p ?? [0, 0, 0];
  tmpM.compose(tmpP.set(p[0], p[1], p[2]), tmpQ.setFromEuler(tmpE.set(r[0], r[1], r[2])), tmpS.set(sc[0], sc[1], sc[2]));
  g.applyMatrix4(tmpM);
  if (part.orbit) g.applyMatrix4(tmpM.makeRotationY(part.orbit));
  g.translate(-pivot[0], -pivot[1], -pivot[2]);
  tmpC.set(hex);
  const n = g.attributes.position.count;
  const colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) {
    colors[i * 3] = tmpC.r;
    colors[i * 3 + 1] = tmpC.g;
    colors[i * 3 + 2] = tmpC.b;
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return g;
}

function hullGeometry(geo) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", geo.attributes.position.clone());
  const welded = mergeVertices(g, 1e-3);
  g.dispose();
  welded.computeVertexNormals();
  return welded;
}

function footGeometry(feet, colors) {
  const pieces = [];
  if (feet.box) {
    pieces.push(partGeometry({ s: "box", d: feet.box, p: [0, feet.box[1] / 2, 0] }, colors[feet.c], [0, 0, 0]));
  } else {
    const sc = feet.sc ?? [1, 1, 1];
    pieces.push(partGeometry({ s: "sphere", d: [feet.r], sc, p: [0, feet.r * sc[1], 0] }, colors[feet.c], [0, 0, 0]));
  }
  if (feet.leg) {
    pieces.push(partGeometry({ s: "cyl", d: [0.035, 0.035, feet.leg, 6], p: [0, feet.leg / 2, 0] }, colors[feet.legC ?? feet.c], [0, 0, 0]));
  }
  // Splayed toe pads: small round pads fanned out around the foot (frog, gecko).
  for (const ang of feet.toes ?? []) {
    const reach = feet.toeReach ?? 0.16;
    pieces.push(partGeometry({ s: "sphere", d: [feet.toeR ?? 0.045], sc: [1, 0.6, 1],
      p: [Math.cos(ang) * reach, (feet.toeR ?? 0.045) * 0.6, Math.sin(ang) * reach] }, colors[feet.toeC ?? feet.c], [0, 0, 0]));
  }
  const merged = pieces.length > 1 ? mergeGeometries(pieces) : pieces[0];
  if (pieces.length > 1) pieces.forEach((p) => p.dispose());
  return merged;
}

const isLight = (key) => key.startsWith("light");

export function buildOptionFighter(def) {
  const geos = [];
  const mats = [];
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
  const world = new THREE.Group(); // chains (world space)
  world.name = `${def.id}-chains`;

  const toon = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: shared.gradient });
  const faceMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  mats.push(toon, faceMat);
  const toonMats = [toon];
  const faceMats = [faceMat];

  // --- groups ---
  const groupDefs = { body: {}, ...def.groups };
  const groups = {};
  const order = Object.keys(groupDefs).sort((a, b) => (groupDefs[a].parent ? 1 : 0) - (groupDefs[b].parent ? 1 : 0));
  for (const name of order) {
    const gd = groupDefs[name];
    const pivot = gd.pivot ?? [0, 0, 0];
    const obj = new THREE.Group();
    obj.name = name;
    const parentDef = gd.parent ? groupDefs[gd.parent] : null;
    const parentPivot = parentDef?.pivot ?? [0, 0, 0];
    obj.position.set(pivot[0] - parentPivot[0], pivot[1] - parentPivot[1], pivot[2] - parentPivot[2]);
    (gd.parent ? groups[gd.parent] : squash).add(obj);
    obj.userData.rest = { p: obj.position.clone(), r: obj.rotation.clone(), s: obj.scale.clone() };
    obj.userData.def = gd;
    obj.userData.pivot = pivot;
    if (gd.hidden) obj.visible = false;
    groups[name] = obj;
  }

  const solidMeshes = [];
  const hullMeshes = [];
  const lightMeshes = [];
  const groupMats = {};
  for (const name of order) {
    const gd = groupDefs[name];
    const obj = groups[name];
    const parts = def.parts.filter((p) => (p.g ?? "body") === name);
    const solidParts = parts.filter((p) => !isLight(p.c));
    const lightParts = parts.filter((p) => isLight(p.c));
    if (solidParts.length) {
      const pieces = solidParts.map((p) => partGeometry(p, def.colors[p.c], obj.userData.pivot));
      const geo = mergeGeometries(pieces);
      pieces.forEach((p) => p.dispose());
      geos.push(geo);
      let mat = toon;
      if (gd.ownMat) {
        mat = toon.clone();
        mats.push(mat);
        toonMats.push(mat);
      }
      groupMats[name] = mat;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = `${name}-solid`;
      mesh.userData.soft = !!gd.soft;
      obj.add(mesh);
      solidMeshes.push(mesh);
      if (gd.hull) {
        const hgeo = hullGeometry(geo);
        geos.push(hgeo);
        const hull = new THREE.Mesh(hgeo, shared.hullMats[0]);
        hull.name = `${name}-hull`;
        obj.add(hull);
        hullMeshes.push(hull);
      }
    }
    if (lightParts.length) {
      const pieces = lightParts.map((p) => partGeometry(p, def.colors[p.c], obj.userData.pivot));
      const geo = mergeGeometries(pieces);
      pieces.forEach((p) => p.dispose());
      geos.push(geo);
      let mat = faceMat;
      if (gd.transparent) {
        mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: gd.transparent, depthWrite: false });
        mats.push(mat);
        faceMats.push(mat);
      }
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = `${name}-light`;
      mesh.userData.soft = !!gd.soft;
      obj.add(mesh);
      lightMeshes.push(mesh);
    }
  }

  // --- face marker (flash glow position) ---
  const faceMarker = new THREE.Object3D();
  faceMarker.position.set(...def.face);
  squash.add(faceMarker);

  // --- chains ---
  const chains = (def.chains ?? []).map((cd, ci) => {
    const group = groups[cd.group ?? "body"];
    const pivot = group.userData.pivot;
    const strands = cd.strands.map((sd, si) => {
      const anchor = new THREE.Object3D();
      anchor.position.set(sd.at[0] - pivot[0], sd.at[1] - pivot[1], sd.at[2] - pivot[2]);
      group.add(anchor);
      const n = sd.offs.length;
      const markers = [];
      const restA = [];
      const restB = [];
      const seg = new Float32Array(n);
      const acc = new THREE.Vector3();
      const curl = cd.curlTo?.[si];
      const accB = new THREE.Vector3();
      for (let i = 0; i < n; i += 1) {
        acc.add(tmpP.fromArray(sd.offs[i]));
        seg[i] = tmpP.length();
        const m = new THREE.Object3D();
        m.position.copy(acc);
        anchor.add(m);
        markers.push(m);
        restA.push(acc.clone());
        if (curl) accB.add(tmpP.fromArray(curl[i]));
        restB.push(curl ? accB.clone() : acc.clone());
      }
      return { anchor, markers, restA, restB, seg, n, pos: new Float32Array(n * 3), prev: new Float32Array(n * 3), ready: false };
    });
    const perStrand = strands[0].n;
    const total = strands.reduce((s, st) => s + st.n, 0);
    const radii = new Float32Array(perStrand);
    for (let i = 0; i < perStrand; i += 1) {
      radii[i] = cd.r.length === perStrand ? cd.r[i] : cd.r[0] + (cd.r[cd.r.length - 1] - cd.r[0]) * (perStrand > 1 ? i / (perStrand - 1) : 0);
    }
    const mat = cd.light
      ? new THREE.MeshBasicMaterial({ color: 0xffffff })
      : new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: shared.gradient });
    mats.push(mat);
    if (cd.light) faceMats.push(mat);
    else toonMats.push(mat);
    const mesh = new THREE.InstancedMesh(cd.shape === "ring" ? shared.ring : shared.bead, mat, total);
    mesh.name = `${def.id}-chain${ci}`;
    mesh.frustumCulled = false;
    const baseColors = [];
    for (let s = 0; s < strands.length; s += 1) {
      for (let i = 0; i < perStrand; i += 1) {
        const key = cd.cs ? cd.cs[i] : cd.c;
        baseColors.push(new THREE.Color(def.colors[key]));
      }
    }
    world.add(mesh);
    return { def: cd, strands, radii, mesh, baseColors, perStrand, light: !!cd.light, curl: 0, k: 0, c: 0, grav: 0, limp: false };
  });

  // --- feet ---
  let feet = null;
  if (def.feet) {
    const geo = footGeometry(def.feet, def.colors);
    geos.push(geo);
    feet = new THREE.InstancedMesh(geo, toon, 2);
    feet.name = `${def.id}-feet`;
    feet.frustumCulled = false;
    feetG.add(feet);
    for (let i = 0; i < 2; i += 1) feet.setMatrixAt(i, tmpM.makeTranslation((i ? 1 : -1) * def.feet.sep * 0.5, 0, 0));
    feet.userData.soft = false;
  }

  const f = {
    def, root, tilt, mirror, feetG, yaw, squash, world, groups, groupMats, toonMats, faceMats, faceMat,
    solidMeshes, hullMeshes, lightMeshes, chains, feet, faceMarker, team: 0,
    setTeam(team) {
      f.team = team;
      for (const h of hullMeshes) h.material = shared.hullMats[team];
      for (const ch of chains) {
        const n = ch.perStrand;
        const band = n >= 4 ? (team === 0 ? [1, 2] : [1, 3]) : team === 0 ? [1, 2] : [0, 2];
        let k = 0;
        for (let s = 0; s < ch.strands.length; s += 1) {
          for (let i = 0; i < n; i += 1, k += 1) {
            ch.mesh.setColorAt(k, band.includes(i) ? shared.teamColors[team] : ch.baseColors[k]);
          }
        }
        ch.mesh.instanceColor.needsUpdate = true;
      }
    },
    // dark arena: the body only during a reveal, the face light also during its own flash
    setVisible(bodyOn, faceOn) {
      for (const m of solidMeshes) m.visible = bodyOn;
      for (const m of hullMeshes) m.visible = bodyOn;
      for (const m of lightMeshes) m.visible = bodyOn || faceOn;
      for (const ch of chains) ch.mesh.visible = bodyOn;
      if (feet) feet.visible = bodyOn;
    },
    dispose() {
      root.removeFromParent();
      world.removeFromParent();
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      for (const ch of chains) ch.mesh.dispose();
      if (feet) feet.dispose();
    },
  };
  f.setTeam(0);
  return f;
}
