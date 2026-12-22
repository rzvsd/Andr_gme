import * as THREE from "three";
import { COLORS, FONTS, HIT, RADII, SPACE } from "../../theme/tokens.js";
import { loadGameFonts } from "../../theme/fonts.js";
import { PUDD, CHONK, NINJA, VECTOR } from "../characterDef.js";
import { buildCharacter } from "../buildCharacter.js";
import { AliveLayer } from "../aliveLayer.js";
import { DIRECTIONS, RULES } from "./directions.js";
import { buildOptionFighter, shared } from "./buildOptionFighter.js";
import { buildLanternOption, measureLantern } from "./lanternOption.js";
import { RULES as GAME_RULES } from "../lantern/rules.js";
import { PERSONALITIES, STEP, createMotion, resetMotion, stepFighter, hitFighter, knockOut, startWin } from "./optionMotion.js";

// Direction 1 is the game's own cast: its data, rig, motion and match light, measured with the game's method (T-206).
// Character options page (T-65): the four directions of harness/design/character-directions.md v2,
// all sixteen fighters moving, on the match scale (21 px per unit) and the black arena with the
// reveal rule. Dev page only; not part of the game build.

const MOMENTS = ["idle", "run", "jump", "shoot", "hit", "knockout", "win", "playall"];
const PLAYALL = [["idle", 1.2], ["run", 2.4], ["jump", 1.3], ["shoot", 1.5], ["hit", 1.3], ["knockout", 3.4], ["win", 2.4]];
const BULLET_SPEED = 22;
const LIT_BG = new THREE.Color("#252c3a");
const DARK_BG = new THREE.Color(COLORS.bg);
const WHITE_BG = new THREE.Color("#ffffff");

// --- seeded random (fixed seed, section 4) ---
let seed = 65;
function rand() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// --- page chrome ---
const root = document.documentElement;
for (const [k, v] of Object.entries(COLORS)) root.style.setProperty(`--${k}`, v);
root.style.setProperty("--font-display", FONTS.display);
root.style.setProperty("--font-text", FONTS.text);
root.style.setProperty("--hit", `${HIT.min}px`);
root.style.setProperty("--gap", `${SPACE.s2}px`);
root.style.setProperty("--radius", `${RADII.control}px`);
root.style.setProperty("--notap", `${SPACE.noTapX}px`);
loadGameFonts();

const stageEl = document.getElementById("stage");
const canvas = document.getElementById("opt-canvas");
const labelsEl = document.getElementById("labels");
const msgEl = document.getElementById("glance-msg");

// --- renderer, scene, camera ---
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.info.autoReset = false;
const scene = new THREE.Scene();
scene.background = DARK_BG;
const camera = new THREE.OrthographicCamera(-10, 10, 5, -5, 0.1, 100);
camera.position.set(0, 0, 20);

// One reveal light for the whole arena (scene lights, never one per fighter, rule 19). The dark
// arena uses it while a fighter is revealed; the lit stage adds a key light on top.
const hemi = new THREE.HemisphereLight("#eef2ff", "#4a4e58", 1.0);
const sun = new THREE.DirectionalLight("#ffffff", 0.75);
sun.position.set(3, 6, 10);
scene.add(hemi, sun);
const REVEAL_LIGHT = { hemi: 1.55, sun: 1.0 };
const LIT_LIGHT = { hemi: 1.5, sun: 1.5 };
function applyLight(l) {
  hemi.intensity = l.hemi;
  sun.intensity = l.sun;
}

// --- floors ---
const floorGroup = new THREE.Group();
scene.add(floorGroup);
const MAX_FLOOR_VERTS = 400;
const floorLineGeo = new THREE.BufferGeometry();
floorLineGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(MAX_FLOOR_VERTS * 3), 3));
const floorLines = new THREE.LineSegments(floorLineGeo, new THREE.LineBasicMaterial({ color: COLORS.structure, transparent: true, opacity: 0.55 }));
floorLines.frustumCulled = false;
const floorBand = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: "#1a1f2a" }));
floorBand.position.z = -2;
floorGroup.add(floorBand, floorLines);
const floorRows = []; // { y, x0, x1, lanes: [{ cx, w, scroll }] }

// --- effects pools ---
function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.55)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const fxGroup = new THREE.Group();
scene.add(fxGroup);
const GLOWS = 160;
const BULLETS = 40;
const DUST = 120;
const glowMesh = new THREE.InstancedMesh(
  new THREE.PlaneGeometry(1, 1),
  new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }),
  GLOWS
);
glowMesh.frustumCulled = false;
glowMesh.renderOrder = 10;
const bulletMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffffff" }), BULLETS);
bulletMesh.frustumCulled = false;
bulletMesh.renderOrder = 9;
const dustMesh = new THREE.InstancedMesh(
  new THREE.SphereGeometry(1, 8, 6),
  new THREE.MeshToonMaterial({ color: "#d9dee7", gradientMap: shared.gradient }),
  DUST
);
dustMesh.frustumCulled = false;
fxGroup.add(dustMesh, bulletMesh, glowMesh);
const glows = Array.from({ length: GLOWS }, () => ({ life: 0, max: 1, x: 0, y: 0, size: 1, color: new THREE.Color() }));
const bullets = Array.from({ length: BULLETS }, () => ({ alive: false, x: 0, y: 0, vx: 0, team: 0, t: 0 }));
const dust = Array.from({ length: DUST }, () => ({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0.1, sy: 1, pop: false }));
const ZERO_M = new THREE.Matrix4().makeScale(0, 0, 0);
const WHITE = new THREE.Color("#ffffff");
const tM = new THREE.Matrix4();
const tP = new THREE.Vector3();
const tQ = new THREE.Quaternion();
const tS = new THREE.Vector3();

function addGlow(x, y, size, color, life) {
  for (let i = BULLETS; i < GLOWS; i += 1) {
    const g = glows[i];
    if (g.life <= 0) {
      Object.assign(g, { x, y, size, life, max: life });
      g.color.copy(color);
      return;
    }
  }
}
function addDust(x, y, z, vx, vy, vz, size, life, sy = 1, pop = false) {
  for (const d of dust) {
    if (d.life <= 0) {
      Object.assign(d, { x, y, z, vx, vy, vz, size, life, max: life, sy, pop });
      return;
    }
  }
}

const fx = {
  bullet(x, y, facing, team) {
    const b = bullets.find((q) => !q.alive);
    if (!b) return;
    Object.assign(b, { alive: true, x, y, vx: facing * BULLET_SPEED, team, t: 0 });
  },
  flash(x, y, team, reduce, scale = 1) {
    if (!reduce) addGlow(x, y, 0.9 * scale, WHITE, 0.08);
    addGlow(x, y, 1.4 * scale, shared.teamColors[team], reduce ? 0.18 : 0.12);
  },
  hit(x, y, team, reduce) {
    if (reduce) {
      addGlow(x, y, 1.6, shared.teamColors[team], 0.3);
    } else {
      addGlow(x, y, 2.2, WHITE, 0.1);
      for (let i = 0; i < 3; i += 1) addGlow(x + (rand() - 0.5) * 0.8, y + (rand() - 0.5) * 0.8, 0.5, WHITE, 0.14);
    }
  },
  dust(kind, x, y, facing, frameVx) {
    const drift = -frameVx * 0.6;
    if (kind === "snap") for (const s of [-1, 1, -1]) addDust(x + s * 0.3, y + 0.08, 0.3, s * 3.2 + drift, 0.4, 0, 0.09, 0.22);
    else if (kind === "drift") for (const s of [-1, 1]) addDust(x + s * 0.25, y + 0.1, 0.3, s * 0.3 + drift, 1.4, 0, 0.06, 0.55, 2.6);
    else if (kind === "slab") {
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2;
        addDust(x + Math.cos(a) * 0.4, y + 0.08, Math.sin(a) * 0.35, Math.cos(a) * 1.6 + drift, 0.5, Math.sin(a) * 1.2, 0.11, 0.4);
      }
    } else if (kind === "boing") {
      for (let i = 0; i < 4; i += 1) addDust(x + (i - 1.5) * 0.28, y + 0.1, 0.3, (i - 1.5) * 1.2 + drift, 1.2, 0, 0.08, 0.3, 1, true);
    } else if (kind === "puff") {
      for (let i = 0; i < 5; i += 1) addDust(x + (rand() - 0.5) * 0.4, y + rand() * 0.3, 0.4, (rand() - 0.5) * 0.6, 0.9, 0, 0.14, 0.8);
    }
  },
};

function updateFx(dt) {
  for (let i = 0; i < BULLETS; i += 1) {
    const b = bullets[i];
    if (b.alive) {
      b.x += b.vx * dt;
      b.t += dt;
      if (b.t > 1.2) b.alive = false;
    }
    if (b.alive) {
      tM.compose(tP.set(b.x, b.y, 1), tQ.identity(), tS.set(2.4, 1, 1));
      bulletMesh.setMatrixAt(i, tM);
      glows[i].life = 1;
      glows[i].max = 1;
      glows[i].x = b.x - Math.sign(b.vx) * 0.1;
      glows[i].y = b.y;
      glows[i].size = 0.8;
      glows[i].color.copy(shared.teamColors[b.team]);
    } else {
      bulletMesh.setMatrixAt(i, ZERO_M);
      glows[i].life = 0;
    }
  }
  bulletMesh.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < GLOWS; i += 1) {
    const g = glows[i];
    if (i >= BULLETS) g.life -= dt;
    if (g.life > 0) {
      const k = i < BULLETS ? 1 : g.life / g.max;
      tM.compose(tP.set(g.x, g.y, 2), tQ.identity(), tS.set(g.size * (0.6 + 0.4 * k), g.size * (0.6 + 0.4 * k), 1));
      glowMesh.setMatrixAt(i, tM);
      glowMesh.setColorAt(i, tmpCol.copy(g.color).multiplyScalar(k));
    } else {
      glowMesh.setMatrixAt(i, ZERO_M);
    }
  }
  glowMesh.instanceMatrix.needsUpdate = true;
  if (glowMesh.instanceColor) glowMesh.instanceColor.needsUpdate = true;
  for (let i = 0; i < DUST; i += 1) {
    const d = dust[i];
    if (d.life > 0) {
      d.life -= dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      d.vx *= 0.9;
      d.vz *= 0.9;
      const u = 1 - d.life / d.max;
      const s = d.pop ? d.size * (0.6 + 1.2 * u) : d.size * (1 - u * 0.7);
      tM.compose(tP.set(d.x, d.y, d.z), tQ.identity(), tS.set(s, s * d.sy, s));
      dustMesh.setMatrixAt(i, d.life > 0 ? tM : ZERO_M);
    } else {
      dustMesh.setMatrixAt(i, ZERO_M);
    }
  }
  dustMesh.instanceMatrix.needsUpdate = true;
}
const tmpCol = new THREE.Color();

// --- fighters ---
const buildFighter = (def) => (def.rig === "lantern" ? buildLanternOption(def) : buildOptionFighter(def));
const fighters = []; // { f, m, dir, slot, runDir, nextEvent }
for (const [di, dir] of DIRECTIONS.entries()) {
  for (const [slot, def] of dir.fighters.entries()) {
    const f = buildFighter(def);
    const m = createMotion(f);
    scene.add(f.root, f.world);
    fighters.push({ f, m, di, slot, runDir: slot % 2 ? -1 : 1, label: null });
  }
}

// Today's cast as a baseline row in the compare tab (read-only use of the hero rigs).
const baseline = [PUDD, CHONK, NINJA, VECTOR].map((def) => {
  const rig = buildCharacter(def);
  scene.add(rig.root, ...rig.worldParts);
  const state = { x: 0, y: 0, vx: 0, vy: 0, onGround: true, facing: 1, floorY: 0 };
  return { def, rig, alive: new AliveLayer(rig), state, reveal: 0, label: null };
});

// --- state ---
const state = {
  tab: 0, moment: "playall", momentT: 0, lit: false, large: false, team: "both", silhouette: false,
  grey: false, reduce: false, numbers: false, glance: null, metrics: null, time: 0,
};
let ppu = RULES.unitPx;

function active() {
  if (state.tab < 4) return fighters.filter((q) => q.di === state.tab);
  return fighters;
}

function teamOf(q) {
  if (state.team === "p1") return 0;
  if (state.team === "p2") return 1;
  return q.slot % 2;
}

// --- layout ---
// Large view: four centred lanes, each 2.0 u wide (a standing fighter with its hands and tail);
// fighters stand about 58 % of the stage height when the width allows it. A 2.1 u fighter cannot
// lie flat inside a 2.0 u lane, so in the large view the knockout falls back into the depth
// (LARGE_KO_DEPTH rad off the screen plane) and its picture stays about one unit long.
const LARGE_LANE_U = 2.0;
const LARGE_HEIGHT_SHARE = 0.58;
const LARGE_KO_DEPTH = 1.3;

function layout() {
  const W = Math.max(200, stageEl.clientWidth);
  const H = Math.max(150, stageEl.clientHeight);
  renderer.setSize(W, H, false);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  const compare = state.tab === 4;
  const large = state.large && !compare;
  floorRows.length = 0;
  for (const q of fighters) {
    q.f.root.visible = false;
    q.f.world.visible = false;
  }
  for (const b of baseline) {
    b.rig.root.visible = false;
    for (const p of b.rig.worldParts) p.visible = false;
  }
  labelsEl.textContent = "";
  if (!compare) {
    const laneW = W / active().length;
    ppu = large ? Math.min((H * LARGE_HEIGHT_SHARE) / 1.9, laneW / LARGE_LANE_U) : RULES.unitPx;
    const floorPx = large ? Math.max(30, Math.round((H - 18 - 1.9 * ppu) / 2)) : Math.round(H * 0.3);
    camera.left = -W / 2 / ppu;
    camera.right = W / 2 / ppu;
    camera.bottom = -floorPx / ppu;
    camera.top = (H - floorPx) / ppu;
    const row = { y: 0, x0: camera.left, x1: camera.right, lanes: [] };
    active().forEach((q, i) => {
      const cx = (-W / 2 + (i + 0.5) * laneW) / ppu;
      placeFighter(q, cx, 0, large ? 0.4 : laneW / 2 / ppu - 1.0, large);
      row.lanes.push({ cx, w: laneW / ppu, scroll: 0, q });
      q.label = addLabel(q, (i + 0.5) * laneW, 4, laneW);
    });
    floorRows.push(row);
  } else {
    ppu = RULES.unitPx;
    const rows = 5;
    const rowH = H / rows;
    const labelW = 76;
    const colW = (W - labelW) / 4;
    camera.left = 0;
    camera.right = W / ppu;
    camera.bottom = 0;
    camera.top = H / ppu;
    for (let r = 0; r < rows; r += 1) {
      const floorY = (H - (r + 1) * rowH + 8) / ppu;
      const row = { y: floorY, x0: labelW / ppu - 0.2, x1: W / ppu, lanes: [] };
      const name = r < 4 ? DIRECTIONS[r].name : "Today (baseline)";
      const rl = document.createElement("div");
      rl.className = "row-label";
      rl.style.left = "4px";
      rl.style.top = `${r * rowH + rowH / 2 - 8}px`;
      rl.textContent = name;
      labelsEl.append(rl);
      for (let c = 0; c < 4; c += 1) {
        const cx = (labelW + (c + 0.5) * colW) / ppu;
        if (r < 4) {
          const q = fighters.find((x) => x.di === r && x.slot === c);
          placeFighter(q, cx, floorY, colW / 2 / ppu - 0.9, false);
          row.lanes.push({ cx, w: colW / ppu, scroll: 0, q });
          const tag = document.createElement("div");
          tag.className = "mini-label";
          tag.style.left = `${labelW + (c + 0.5) * colW + 22}px`;
          tag.style.top = `${(r + 1) * rowH - 24}px`;
          tag.textContent = q.f.def.name;
          labelsEl.append(tag);
        } else {
          const b = baseline[c];
          b.state.x = cx;
          b.state.y = floorY;
          b.state.floorY = floorY;
          b.rig.root.position.set(cx, floorY, 0);
          b.rig.root.visible = true;
          for (const p of b.rig.worldParts) p.visible = true;
          const tag = document.createElement("div");
          tag.className = "mini-label";
          tag.style.left = `${labelW + (c + 0.5) * colW + 22}px`;
          tag.style.top = `${(r + 1) * rowH - 24}px`;
          tag.textContent = b.def.name ?? b.def.id;
          labelsEl.append(tag);
        }
      }
      floorRows.push(row);
    }
  }
  camera.updateProjectionMatrix();
  shared.hullWidth.value = (large ? 3 : 2.2) / ppu;
  for (const q of fighters) q.f.setRim?.(large ? 3 : GAME_RULES.rimPx, ppu);
  floorBand.visible = state.lit && !state.silhouette && state.tab !== 4;
  floorBand.scale.set(camera.right - camera.left, 30 / ppu, 1);
  floorBand.position.set((camera.left + camera.right) / 2, floorRows[0]?.y - 15 / ppu, -2);
  resetAll();
}

function placeFighter(q, cx, floorY, range, treadmill) {
  q.m.home = cx;
  q.m.floorY = floorY;
  q.m.range = Math.max(0.3, range);
  q.m.treadmill = treadmill;
  q.m.jumpScale = treadmill ? 0.68 : 1;
  q.f.root.visible = true;
  q.f.world.visible = true;
}

// A lane narrower than this gets its readout in more, shorter lines and a smaller font, so 8 lanes do not overlap.
const NARROW_LANE_PX = 200;
const READOUT_FONT = { narrow: "10px", narrowLine: "12px" };
function addLabel(q, xPx, yPx, laneW) {
  const el = document.createElement("div");
  el.className = "readout";
  el.style.left = `${xPx}px`;
  el.style.top = `${yPx}px`;
  q.narrow = laneW < NARROW_LANE_PX;
  if (q.narrow) {
    el.style.fontSize = READOUT_FONT.narrow;
    el.style.lineHeight = READOUT_FONT.narrowLine;
  }
  labelsEl.append(el);
  fillReadout(q, el);
  return el;
}

const fmt = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d).replace(/^0\./, ".") : "–");
function span(text, bad) {
  return `<span class="${bad ? "bad" : ""}">${text}</span>`;
}
function failCount(r) {
  return [r.calls > RULES.drawCap, r.tris > RULES.triCap, r.iou.some((v) => v > RULES.iouMax), r.iouRunMax > RULES.iouMax,
    r.zoneBad, r.ratioBad, r.contrast < RULES.contrastMin, r.faceRatio < RULES.faceOverBody, r.softBad, r.hueBad].filter(Boolean).length;
}
function fillReadout(q, el) {
  const def = q.f.def;
  const p = PERSONALITIES[def.pers];
  const r = state.metrics?.[def.id];
  const fails = r ? failCount(r) : 0;
  let html = `<b class="${fails ? "bad" : ""}">${def.name}${fails ? " ●" : ""}</b>`;
  if (!state.numbers) {
    el.innerHTML = html;
    el.title = fails ? `${fails} rule(s) fail — turn NUMBERS on` : "";
    return;
  }
  html += ` · ${p.label}${def.tag ? ` · ${def.tag}` : ""}<br>`;
  if (r) {
    html += `${span(`${r.calls} dc`, r.calls > RULES.drawCap)}${r.calls > RULES.drawTarget && r.calls <= RULES.drawCap ? "*" : ""} · ${span(`${(r.tris / 1000).toFixed(1)}k tri`, r.tris > RULES.triCap)}<br>`;
    // In a narrow lane the IoU list takes two lines (twoLines) and zone and w/h one line each.
    const iou = r.iou.map((v) => span(fmt(v), v > RULES.iouMax));
    const twoLines = q.narrow ? [iou.slice(0, Math.ceil(iou.length / 2)), iou.slice(Math.ceil(iou.length / 2))] : [iou];
    const cut = q.narrow ? "<br>" : " · ";
    html += `IoU ${twoLines.map((part) => part.join(" ")).join("<br>")}${cut}run ${span(fmt(r.iouRunMax), r.iouRunMax > RULES.iouMax)}<br>`;
    html += `zone ${span(`${r.zoneW}×${r.zoneH}`, r.zoneBad)}${cut}w/h ${span(fmt(r.ratio), r.ratioBad)}${r.softTop ? ` · top ${span(r.softTop, r.softBad)}` : ""}<br>`;
    html += `C ${span(fmt(r.contrast, 1), r.contrast < RULES.contrastMin)} · face ${span(`×${fmt(r.faceRatio, 1)}`, r.faceRatio < RULES.faceOverBody)}${r.hueBad ? ` · ${span(r.softTop === undefined ? "hue" : "colour", true)}` : ""}`;
  } else {
    html += "measuring…";
  }
  el.innerHTML = html;
}

// --- moments director ---
function resetAll() {
  state.momentT = 0;
  for (const q of fighters) {
    q.m.facing = 1;
    resetMotion(q.f, q.m);
    q.m.reduce = state.reduce;
    q.runDir = q.slot % 2 ? -1 : 1;
    q.f.setTeam(teamOf(q));
  }
  for (const b of bullets) b.alive = false;
  for (const g of glows) g.life = 0;
  for (const d of dust) d.life = 0;
}

function crossed(prev, cur, at, period) {
  if (cur < 0) return false;
  const a = prev < 0 ? -1 : prev % period;
  const b = cur % period;
  if (prev >= 0 && Math.floor(prev / period) !== Math.floor(cur / period)) return at <= b || at > a;
  return a < at && at <= b;
}

function playallSegment(t) {
  const total = PLAYALL.reduce((s, [, d]) => s + d, 0);
  let u = t % total;
  for (const [name, d] of PLAYALL) {
    if (u < d) return { name, t: u, loop: Math.floor(t / total) };
    u -= d;
  }
  return { name: "idle", t: 0, loop: 0 };
}

function direct(q, prevT, curT) {
  const m = q.m;
  const f = q.f;
  let moment = state.moment;
  let pt = prevT;
  let ct = curT;
  if (moment === "playall") {
    const a = playallSegment(Math.max(0, prevT));
    const b = playallSegment(Math.max(0, curT));
    moment = b.name;
    ct = b.t;
    pt = a.name === b.name && a.loop === b.loop ? a.t : -1;
    if (pt < 0 && (b.name === "win" || b.name === "idle")) {
      const keepFacing = m.facing;
      resetMotion(f, m);
      m.facing = keepFacing;
      m.flip = keepFacing;
    }
  }
  if (ct < 0) return;
  m.input.move = 0;
  switch (moment) {
    case "run":
      if (m.x > m.range) q.runDir = -1;
      if (m.x < -m.range) q.runDir = 1;
      m.input.move = q.runDir;
      break;
    case "jump":
      if (crossed(pt, ct, 0.15, 1.3)) m.input.jump = true;
      break;
    case "shoot":
      if (crossed(pt, ct, 0.2, 0.75)) m.input.shoot = true;
      break;
    case "hit":
      if (crossed(pt, ct, 0.2, 1.3)) hitFighter(f, m, fx);
      break;
    case "knockout":
      if (crossed(pt, ct, 0.15, 3.9)) {
        knockOut(f, m, fx);
        // Large view: fall back into the depth, to the right (the last lane to the left), so each
        // lying fighter stays near its own lane and on the stage.
        m.koDepth = state.large && state.tab < 4 ? LARGE_KO_DEPTH : 0;
        if (m.koDepth) m.koDir = q.slot === 3 ? 1 : -1;

      }
      if (state.moment === "knockout" && crossed(pt, ct, 3.6, 3.9)) resetMotion(f, m);
      break;
    case "win":
      if (crossed(pt, ct, 0.15, 2.4)) startWin(f, m);
      break;
    default:
      break;
  }
  // a run lane: drift home when not running
  if (moment !== "run" && m.mode === "play" && m.onGround && Math.abs(m.x) > 0.3 && moment !== "knockout") {
    m.input.move = -Math.sign(m.x);
  }
}

// --- blind glance ---
function startGlance() {
  const pool = active();
  const q = pool[Math.floor(rand() * pool.length)];
  const facing = rand() < 0.5 ? -1 : 1;
  const xSpan = (camera.right - camera.left) * 0.35;
  state.glance = { q, t: 0, shown: false, facing };
  for (const p of fighters) {
    p.f.root.visible = false;
    p.f.world.visible = false;
  }
  for (const b of baseline) {
    b.rig.root.visible = false;
    for (const p of b.rig.worldParts) p.visible = false;
  }
  labelsEl.style.visibility = "hidden";
  const row = floorRows[state.tab === 4 ? q.di : 0];
  q.m.home = (camera.left + camera.right) / 2 + (rand() * 2 - 1) * xSpan;
  q.m.floorY = row.y;
  q.m.treadmill = false;
  q.m.facing = facing;
  resetMotion(q.f, q.m);
  q.f.root.visible = true;
  q.f.world.visible = true;
  q.m.reveal = 0.3;
  q.m.faceFlash = 0.12;
  fx.flash(q.m.home + facing * RULES.muzzle[0], q.m.floorY + RULES.muzzle[1], q.f.team, state.reduce);
  msgEl.textContent = "";
}
function updateGlance(dt) {
  const g = state.glance;
  g.t += dt;
  if (g.t > 1.2 && !g.shown) {
    g.shown = true;
    msgEl.textContent = `That was ${g.q.f.def.name} (${DIRECTIONS[g.q.di].name})`;
  }
  if (g.t > 3.4) {
    state.glance = null;
    msgEl.textContent = "";
    labelsEl.style.visibility = "";
    layout();
  }
}

// --- loop ---
let acc = 0;
let last = performance.now();
let simSteps = 0;
function tick() {
  const prev = state.momentT;
  state.momentT += STEP;
  state.time += STEP;
  simSteps += 1;
  const list = state.glance ? [state.glance.q] : active();
  list.forEach((q, i) => {
    if (!state.glance) direct(q, prev - i * 0.07, state.momentT - i * 0.07);
    stepFighter(q.f, q.m, fx, STEP);
  });
  if (state.glance) updateGlance(STEP);
  if (state.tab === 4 && !state.glance) {
    baseline.forEach((b, c) => {
      b.reveal = fighters[c].m.reveal; // same shot and hit beats as the fighter above it in column c
      b.alive.update(STEP, b.state);
    });
  }
  updateFloorScroll();
  updateFx(STEP);
}

function updateFloorScroll() {
  const pos = floorLineGeo.attributes.position.array;
  let v = 0;
  const push = (x, y) => {
    if (v >= MAX_FLOOR_VERTS) return;
    pos[v * 3] = x;
    pos[v * 3 + 1] = y;
    pos[v * 3 + 2] = -1;
    v += 1;
  };
  for (const row of floorRows) {
    push(row.x0, row.y);
    push(row.x1, row.y);
    for (const lane of row.lanes) {
      if (!lane.q) continue;
      if (lane.q.m.treadmill) lane.scroll -= lane.q.m.vx * STEP;
      const spacing = 0.6;
      const n = Math.floor(lane.w / spacing);
      const off = ((lane.scroll % spacing) + spacing) % spacing;
      for (let k = 0; k < n; k += 1) {
        const x = lane.cx - lane.w / 2 + k * spacing + off;
        push(x, row.y - 0.03);
        push(x - 0.14, row.y - 0.18);
      }
    }
  }
  floorLineGeo.setDrawRange(0, v);
  floorLineGeo.attributes.position.needsUpdate = true;
}

function renderFrame() {
  const sil = state.silhouette;
  const dark = !state.lit && !sil;
  scene.background = sil ? WHITE_BG : dark ? DARK_BG : LIT_BG;
  scene.overrideMaterial = sil ? silMat : null;
  applyLight(dark ? REVEAL_LIGHT : LIT_LIGHT);
  fxGroup.visible = !sil;
  dustMesh.visible = !dark;
  floorGroup.visible = !sil;
  floorBand.visible = state.lit && !sil && state.tab !== 4;
  const list = state.glance ? [state.glance.q] : active();
  for (const q of list) {
    const m = q.m;
    const bodyOn = !dark || m.reveal > 0 || m.mode === "ko";
    const faceOn = m.faceFlash > 0;
    q.f.setVisible(bodyOn, faceOn);
  }
  if (state.tab === 4 && !state.glance) {
    for (const b of baseline) {
      const on = !dark || b.reveal > 0;
      b.rig.root.visible = on;
      for (const p of b.rig.worldParts) p.visible = on;
    }
  }
  renderer.setRenderTarget(null);
  renderer.render(scene, camera);
}
const silMat = new THREE.MeshBasicMaterial({ color: "#000000" });

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!state.metrics) return;
  acc += dt;
  while (acc >= STEP) {
    acc -= STEP;
    tick();
  }
  renderFrame();
}


// --- metrics (fixed idle pose, 40 px, aligned at the feet) ---
const LUM_BG = relLum(new THREE.Color(COLORS.bg));
function relLum(c) {
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; // THREE.Color is linear
}
function hueOf(hex) {
  const c = new THREE.Color(hex);
  const hsl = {};
  c.getHSL(hsl, THREE.SRGBColorSpace);
  return hsl;
}
function hueBad(def) {
  for (const hex of Object.values(def.colors)) {
    const { h, s, l } = hueOf(hex);
    if (s < 0.25 || l > 0.93 || l < 0.2) continue;
    for (const t of RULES.teamHues) {
      const d = Math.abs(((h * 360 - t + 540) % 360) - 180);
      if (d < RULES.hueGapDeg) return true;
    }
  }
  return false;
}

function computeMetrics() {
  const SW = 96;
  const SH = 64;
  const rt = new THREE.WebGLRenderTarget(SW, SH);
  const BIG = 160;
  const rtBig = new THREE.WebGLRenderTarget(BIG, BIG);
  const buf = new Uint8Array(SW * SH * 4);
  const bufBig = new Uint8Array(BIG * BIG * 4);
  const cam = new THREE.OrthographicCamera(-SW / 2 / 21, SW / 2 / 21, SH / 21 - 0.6, -0.6, 0.1, 100);
  cam.position.set(0, 0, 20);
  const camBig = new THREE.OrthographicCamera(-1.4, 1.4, 2.5, -0.3, 0.1, 100);
  camBig.position.set(0, 0, 20);
  const hideAll = () => {
    for (const q of fighters) {
      q.f.root.visible = false;
      q.f.world.visible = false;
    }
    for (const b of baseline) {
      b.rig.root.visible = false;
      for (const p of b.rig.worldParts) p.visible = false;
    }
    fxGroup.visible = false;
    floorGroup.visible = false;
  };
  const maskOf = (pixels, w, h) => {
    const mask = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i += 1) mask[i] = pixels[i * 4] < 128 ? 1 : 0;
    return mask;
  };
  const bbox = (mask, w, h) => {
    let x0 = w, x1 = -1, y0 = h, y1 = -1;
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (mask[y * w + x]) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    return { w: x1 - x0 + 1, h: y1 - y0 + 1 };
  };
  const shoot = (target, c, override, bg, pixels, w, h) => {
    scene.overrideMaterial = override;
    scene.background = bg;
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.info.reset();
    renderer.render(scene, c);
    const info = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
    renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels);
    renderer.setRenderTarget(null);
    scene.overrideMaterial = null;
    return info;
  };
  const meanLum = (pixels, mask, n) => {
    let sum = 0;
    let cnt = 0;
    for (let i = 0; i < n; i += 1) {
      if (!mask[i]) continue;
      sum += 0.2126 * (pixels[i * 4] / 255) + 0.7152 * (pixels[i * 4 + 1] / 255) + 0.0722 * (pixels[i * 4 + 2] / 255);
      cnt += 1;
    }
    return cnt ? sum / cnt : 0;
  };

  const out = {};
  const masks = {};
  hideAll();
  applyLight(REVEAL_LIGHT);
  const savedHull = shared.hullWidth.value;
  shared.hullWidth.value = 2.2 / 21;
  for (const q of fighters) {
    const { f, m } = q;
    m.home = 0;
    m.floorY = 0;
    m.treadmill = true;
    m.jumpScale = 1;
    m.facing = 1;
    resetMotion(f, m);
    f.setTeam(teamOf(q));
    f.root.visible = true;
    f.world.visible = true;
    if (f.motion) {
      const { row, full, run } = measureLantern(renderer, f, m);
      masks[f.def.id] = { full, run };
      out[f.def.id] = row;
      f.root.visible = false;
      continue;
    }
    f.setVisible(true, true);
    for (let i = 0; i < 120; i += 1) stepFighter(f, m, NO_FX, STEP);
    // full silhouette and draw calls
    shoot(rt, cam, silMat, WHITE_BG, buf, SW, SH);
    const full = maskOf(buf, SW, SH);
    const info = shoot(rt, cam, null, DARK_BG, buf, SW, SH);
    // body zone: no soft parts, no chains, no hands
    const hidden = [];
    for (const mesh of [...f.solidMeshes, ...f.lightMeshes]) if (mesh.userData.soft) { mesh.visible = false; hidden.push(mesh); }
    for (const mesh of f.hullMeshes) if (mesh.parent.userData.def.soft) { mesh.visible = false; hidden.push(mesh); }
    f.world.visible = false;
    shoot(rt, cam, silMat, WHITE_BG, buf, SW, SH);
    const zone = bbox(maskOf(buf, SW, SH), SW, SH);
    // body contrast as lit in a reveal: solid, non-soft meshes only
    const offList = [...f.hullMeshes, ...f.lightMeshes];
    if (f.feet) offList.push(f.feet);
    for (const mesh of offList) if (mesh.visible) { mesh.visible = false; hidden.push(mesh); }
    shoot(rtBig, camBig, silMat, WHITE_BG, bufBig, BIG, BIG);
    const bodyMask = maskOf(bufBig, BIG, BIG);
    shoot(rtBig, camBig, null, DARK_BG, bufBig, BIG, BIG);
    const bodyLum = meanLum(bufBig, bodyMask, BIG * BIG);
    // face light luminance
    for (const mesh of f.solidMeshes) mesh.visible = false;
    for (const mesh of f.lightMeshes) if (!mesh.userData.soft) mesh.visible = true;
    shoot(rtBig, camBig, silMat, WHITE_BG, bufBig, BIG, BIG);
    const faceMask = maskOf(bufBig, BIG, BIG);
    shoot(rtBig, camBig, null, DARK_BG, bufBig, BIG, BIG);
    const faceLum = meanLum(bufBig, faceMask, BIG * BIG);
    for (const mesh of f.solidMeshes) mesh.visible = true;
    for (const mesh of hidden) mesh.visible = true;
    f.setVisible(true, true);
    f.world.visible = true;
    // one frame of the run
    for (let i = 0; i < 24; i += 1) {
      m.input.move = 1;
      stepFighter(f, m, NO_FX, STEP);
    }
    shoot(rt, cam, silMat, WHITE_BG, buf, SW, SH);
    const run = maskOf(buf, SW, SH);
    f.root.visible = false;
    f.world.visible = false;
    const fb = bbox(full, SW, SH);
    masks[f.def.id] = { full, run };
    out[f.def.id] = {
      calls: info.calls, tris: info.tris, zoneW: zone.w, zoneH: zone.h,
      zoneBad: zone.w < RULES.zoneW[0] || zone.w > RULES.zoneW[1] || zone.h < RULES.zoneH[0] || zone.h > RULES.zoneH[1],
      silW: fb.w, silH: fb.h, ratio: zone.w / zone.h,
      contrast: (bodyLum + 0.05) / (LUM_BG + 0.05), bodyLum, faceLum, faceRatio: faceLum / Math.max(1e-3, bodyLum),
      hueBad: hueBad(f.def), iou: [], iouRun: [], iouRunMax: 0, ratioBad: false,
    };
  }
  shared.hullWidth.value = savedHull;
  const iou = (a, b) => {
    let i = 0;
    let u = 0;
    for (let k = 0; k < a.length; k += 1) {
      if (a[k] && b[k]) i += 1;
      if (a[k] || b[k]) u += 1;
    }
    return u ? i / u : 0;
  };
  for (const dir of DIRECTIONS) {
    for (const a of dir.fighters) {
      const r = out[a.id];
      for (const b of dir.fighters) {
        if (a === b) continue;
        const idle = iou(masks[a.id].full, masks[b.id].full);
        const run = iou(masks[a.id].run, masks[b.id].run);
        r.iou.push(idle);
        r.iouRun.push(run);
        r.iouRunMax = Math.max(r.iouRunMax, run);
        const rb = out[b.id];
        // The game's pair rule (DDC 2.3) asks for another shape only where two silhouettes are close.
        const near = (v, key) => (!r.runRatio || v > GAME_RULES.iouRatioOver) && Math.abs(r[key] - rb[key]) / Math.max(r[key], rb[key]) < RULES.ratioGap;
        if (near(idle, "ratio") || (r.runRatio && near(run, "runRatio"))) r.ratioBad = true;
      }
    }
  }
  rt.dispose();
  rtBig.dispose();
  return out;
}
const NO_FX = { bullet() {}, flash() {}, hit() {}, dust() {} };

// --- controls ---
const tabsEl = document.getElementById("tabs");
const tabNames = [...DIRECTIONS.map((d, i) => `${i + 1} ${d.short}`), "COMPARE"];
const tabButtons = tabNames.map((name, i) => {
  const b = document.createElement("button");
  b.textContent = name;
  b.className = "tab";
  b.addEventListener("click", () => setTab(i));
  tabsEl.append(b);
  return b;
});
const momentButtons = {};
const momentsEl = document.getElementById("moments");
for (const name of MOMENTS) {
  const b = document.createElement("button");
  b.textContent = name === "playall" ? "PLAY ALL" : name.toUpperCase();
  b.className = name === "playall" ? "primary" : "";
  b.addEventListener("click", () => setMoment(name));
  momentsEl.append(b);
  momentButtons[name] = b;
}
const togglesEl = document.getElementById("toggles");
const toggleDefs = {
  lights: () => (state.lit ? "LIGHTS ON" : "LIGHTS OFF"),
  size: () => (state.large ? "LARGE" : "40 PX"),
  team: () => ({ both: "P1 + P2", p1: "P1", p2: "P2" })[state.team],
  silhouette: () => "SILHOUETTE",
  grey: () => "GREYSCALE",
  glance: () => "BLIND GLANCE",
  reduce: () => "REDUCE FLASH",
  numbers: () => "NUMBERS",
};
const toggleButtons = {};
for (const key of Object.keys(toggleDefs)) {
  const b = document.createElement("button");
  b.addEventListener("click", () => setToggle(key));
  togglesEl.append(b);
  toggleButtons[key] = b;
}
function refreshControls() {
  tabButtons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === state.tab)));
  for (const [name, b] of Object.entries(momentButtons)) b.setAttribute("aria-pressed", String(name === state.moment));
  for (const [key, b] of Object.entries(toggleButtons)) {
    b.textContent = toggleDefs[key]();
    const on = { lights: state.lit, size: state.large, team: state.team !== "both", silhouette: state.silhouette, grey: state.grey, glance: !!state.glance, reduce: state.reduce, numbers: state.numbers }[key];
    b.setAttribute("aria-pressed", String(!!on));
  }
  canvas.style.filter = state.grey ? "grayscale(1)" : "";
}
function setTab(i) {
  state.tab = i;
  state.glance = null;
  msgEl.textContent = "";
  labelsEl.style.visibility = "";
  layout();
  refreshControls();
}
function setMoment(name) {
  state.moment = name;
  resetAll();
  refreshControls();
}
function setToggle(key) {
  if (key === "lights") state.lit = !state.lit;
  if (key === "size") {
    state.large = !state.large;
    layout();
  }
  if (key === "team") {
    state.team = { both: "p1", p1: "p2", p2: "both" }[state.team];
    for (const q of fighters) q.f.setTeam(teamOf(q));
  }
  if (key === "silhouette") state.silhouette = !state.silhouette;
  if (key === "grey") state.grey = !state.grey;
  if (key === "reduce") {
    state.reduce = !state.reduce;
    for (const q of fighters) q.m.reduce = state.reduce;
  }
  if (key === "glance") startGlance();
  if (key === "numbers") {
    state.numbers = !state.numbers;
    for (const q of fighters) if (q.label) fillReadout(q, q.label);
  }
  refreshControls();
}
window.addEventListener("resize", () => layout());

// --- start ---
state.metrics = computeMetrics();
layout();
refreshControls();
requestAnimationFrame(frame);

window.__options = {
  DIRECTIONS, RULES, state, fighters, baseline, renderer, scene, camera,
  get metrics() { return state.metrics; },
  setTab, setMoment, setToggle,
  // advance the simulation by n fixed steps and draw once (for scripted screenshots)
  step(n = 1) {
    for (let i = 0; i < n; i += 1) tick();
    renderFrame();
    return simSteps;
  },
  rebuild() {
    for (const q of fighters) {
      q.f.dispose();
      const f = buildFighter(q.f.def);
      scene.add(f.root, f.world);
      q.f = f;
      q.m = createMotion(f);
    }
    state.metrics = computeMetrics();
    layout();
  },
};
