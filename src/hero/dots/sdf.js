// Shape kit for the hero mockups. A shape is a function (x, y, z) => signed distance (negative inside).
// Units: the hero stands on y = 0, is about 1.9 tall, looks along +z. x < 0 is the side that holds the blaster.
// Angles are in degrees.

const D = Math.PI / 180;
const { sqrt, abs, min, max, hypot } = Math;

// inverse rotation by Euler [x, y, z] degrees, applied in the order x, then y, then z
function unrot(r) {
  if (!r || (!r[0] && !r[1] && !r[2])) return null;
  const [a, b, c] = r.map((v) => v * D);
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
  // R = Rz * Ry * Rx ; the inverse is its transpose
  const m = [
    cc * cb, cc * sb * sa - sc * ca, cc * sb * ca + sc * sa,
    sc * cb, sc * sb * sa + cc * ca, sc * sb * ca - cc * sa,
    -sb, cb * sa, cb * ca,
  ];
  return m;
}
export const rotMatrix = unrot;

// --- basic shapes ---------------------------------------------------------------------------------
export const ball = ([cx, cy, cz], r) => (x, y, z) => hypot(x - cx, y - cy, z - cz) - r;

export function egg(c, [a, b, d], rot) {
  const m = unrot(rot);
  const s = min(a, b, d);
  return (x, y, z) => {
    let px = x - c[0], py = y - c[1], pz = z - c[2];
    if (m) [px, py, pz] = [m[0] * px + m[3] * py + m[6] * pz, m[1] * px + m[4] * py + m[7] * pz, m[2] * px + m[5] * py + m[8] * pz];
    const k0 = sqrt((px / a) ** 2 + (py / b) ** 2 + (pz / d) ** 2);
    const k1 = sqrt((px / (a * a)) ** 2 + (py / (b * b)) ** 2 + (pz / (d * d)) ** 2);
    return k1 < 1e-6 ? -s : (k0 * (k0 - 1)) / k1;
  };
}

// box with half sizes h and rounded edges r
export function box(c, h, r = 0.05, rot) {
  const m = unrot(rot);
  return (x, y, z) => {
    let px = x - c[0], py = y - c[1], pz = z - c[2];
    if (m) [px, py, pz] = [m[0] * px + m[3] * py + m[6] * pz, m[1] * px + m[4] * py + m[7] * pz, m[2] * px + m[5] * py + m[8] * pz];
    const qx = abs(px) - h[0] + r, qy = abs(py) - h[1] + r, qz = abs(pz) - h[2] + r;
    return hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - r;
  };
}

// a limb from a (radius ra) to b (radius rb), round at both ends
export function limb(a, b, ra, rb = ra) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const l2 = bx * bx + by * by + bz * bz || 1e-9;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const t = max(0, min(1, (px * bx + py * by + pz * bz) / l2));
    return hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t);
  };
}

// a smooth tube through points [[x,y,z,r], ...] (tail, tentacle, curl)
export function tube(pts, k = 0.04, steps = 10) {
  const P = [];
  const n = pts.length;
  const at = (i) => pts[max(0, min(n - 1, i))];
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < steps; j++) {
      const t = j / steps, [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      P.push([0, 1, 2, 3].map((q) => 0.5 * (2 * p1[q] + (p2[q] - p0[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t * t + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * t ** 3)));
    }
  }
  P.push(pts[n - 1]);
  const segs = [];
  for (let i = 0; i < P.length - 1; i++) segs.push(limb(P[i], P[i + 1], P[i][3], P[i + 1][3]));
  return (x, y, z) => {
    let d = 1e9;
    for (const s of segs) d = min(d, s(x, y, z));
    return d;
  };
}

// a torus: ring radius R, thickness r, lying flat (axis y) before rot
export function ring(c, R, r, rot) {
  const m = unrot(rot);
  return (x, y, z) => {
    let px = x - c[0], py = y - c[1], pz = z - c[2];
    if (m) [px, py, pz] = [m[0] * px + m[3] * py + m[6] * pz, m[1] * px + m[4] * py + m[7] * pz, m[2] * px + m[5] * py + m[8] * pz];
    return hypot(hypot(px, pz) - R, py) - r;
  };
}

// a flat disc or pill box: radius R, half height h, rounded r, axis y before rot
export function disc(c, R, h, r = 0.04, rot) {
  const m = unrot(rot);
  return (x, y, z) => {
    let px = x - c[0], py = y - c[1], pz = z - c[2];
    if (m) [px, py, pz] = [m[0] * px + m[3] * py + m[6] * pz, m[1] * px + m[4] * py + m[7] * pz, m[2] * px + m[5] * py + m[8] * pz];
    const qx = hypot(px, pz) - R + r, qy = abs(py) - h + r;
    return min(max(qx, qy), 0) + hypot(max(qx, 0), max(qy, 0)) - r;
  };
}

// a rounded flat slab cut from a 2D outline [[u,v], ...] (fins, ears, comb). The outline lies in the x-y plane
// before `rot`, is `thick` half-thick in z, and moves to `c`. The outline is a smooth closed curve through the
// points; a point written [u, v, 1] stays a sharp corner. `soft` rounds the rim.
export function blade(outline, thick, soft = 0.04, c = [0, 0, 0], rot) {
  const pts = [], N = outline.length, at = (i) => outline[(i + N) % N];
  for (let i = 0; i < N; i++) {
    let [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    if (p1[2]) p0 = p1;
    if (p2[2]) p3 = p2;
    for (let j = 0; j < 5; j++) {
      const t = j / 5;
      pts.push([0, 1].map((q) => 0.5 * (2 * p1[q] + (p2[q] - p0[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t * t + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * t ** 3)));
    }
  }
  const m = unrot(rot), n = pts.length, R = thick * 1.7;
  return (x, y, z) => {
    let px = x - c[0], py = y - c[1], pz = z - c[2];
    if (m) [px, py, pz] = [m[0] * px + m[3] * py + m[6] * pz, m[1] * px + m[4] * py + m[7] * pz, m[2] * px + m[5] * py + m[8] * pz];
    let d = 1e9, s = 1;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[j];
      const ex = bx - ax, ey = by - ay, wx = px - ax, wy = py - ay;
      const t = max(0, min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey)));
      d = min(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2);
      const c1 = py >= ay, c2 = py < by, c3 = ex * wy > ey * wx;
      if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
    }
    const d2 = s * sqrt(d); // outline distance; the slab gets thinner to the edge, like a cushion
    const e = 1 - min(1, max(0, -d2) / R), qx = d2 + soft, qz = abs(pz) - thick * (0.35 + 0.65 * sqrt(1 - e * e)) + soft;
    return min(max(qx, qz), 0) + hypot(max(qx, 0), max(qz, 0)) - soft;
  };
}

// --- joining shapes -------------------------------------------------------------------------------
const smin = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k * 0.25;
};
// melt shapes together; k is how soft the joint is (0.05 tight, 0.3 very soft)
export const blend = (k, ...f) => (x, y, z) => {
  let d = f[0](x, y, z);
  for (let i = 1; i < f.length; i++) d = smin(d, f[i](x, y, z), k);
  return d;
};
export const join = (...f) => (x, y, z) => {
  let d = 1e9;
  for (const g of f) d = min(d, g(x, y, z));
  return d;
};
export const cut = (f, g, k = 0.05) => (x, y, z) => -smin(-f(x, y, z), g(x, y, z), k);
export const meet = (f, g, k = 0.03) => (x, y, z) => -smin(-f(x, y, z), -g(x, y, z), k);
export const grow = (f, d) => (x, y, z) => f(x, y, z) - d;
// the same shape on both sides (author it at x > 0)
export const both = (f) => (x, y, z) => f(abs(x), y, z);
export const flipX = (f) => (x, y, z) => f(-x, y, z);
export const move = (f, [a, b, c]) => (x, y, z) => f(x - a, y - b, z - c);
export function turn(f, c, rot) {
  const m = unrot(rot);
  if (!m) return f;
  return (x, y, z) => {
    const px = x - c[0], py = y - c[1], pz = z - c[2];
    return f(m[0] * px + m[3] * py + m[6] * pz + c[0], m[1] * px + m[4] * py + m[7] * pz + c[1], m[2] * px + m[5] * py + m[8] * pz + c[2]);
  };
}
// a surface with a wave on it: fn(x, y, z) is added to the distance (keep it under 0.06)
export const wavy = (f, fn) => (x, y, z) => f(x, y, z) + fn(x, y, z);
