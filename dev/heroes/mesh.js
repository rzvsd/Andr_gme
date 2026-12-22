// Turns a shape (sdf.js) into a smooth mesh: surface nets, then every point is pulled onto the real surface.
// Normals come from the shape itself, so joints look moulded, not like stuck-together balls.

const E = 0.004;
export function gradient(f, x, y, z) {
  const gx = f(x + E, y, z) - f(x - E, y, z), gy = f(x, y + E, z) - f(x, y - E, z), gz = f(x, y, z + E) - f(x, y, z - E);
  const l = Math.hypot(gx, gy, gz) || 1;
  return [gx / l, gy / l, gz / l, l / (2 * E)];
}

function findBounds(f) {
  const S = 0.4, s = 0.1, lo = [9, 9, 9], hi = [-9, -9, -9];
  for (let X = -2; X < 2; X += S) for (let Y = -0.5; Y < 3.4; Y += S) for (let Z = -2.2; Z < 2.2; Z += S) {
    if (f(X + S / 2, Y + S / 2, Z + S / 2) > 0.62) continue; // nothing near this big cube
    for (let x = X; x < X + S - 1e-6; x += s) for (let y = Y; y < Y + S - 1e-6; y += s) for (let z = Z; z < Z + S - 1e-6; z += s) {
      if (f(x, y, z) < 0.12) {
        if (x < lo[0]) lo[0] = x; if (y < lo[1]) lo[1] = y; if (z < lo[2]) lo[2] = z;
        if (x > hi[0]) hi[0] = x; if (y > hi[1]) hi[1] = y; if (z > hi[2]) hi[2] = z;
      }
    }
  }
  if (lo[0] > hi[0]) throw new Error("empty shape");
  return [lo.map((v) => v - 0.12), hi.map((v) => v + 0.12)];
}

export function polygonize(f, cell = 0.04) {
  const [lo, hi] = findBounds(f);
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / cell) + 1);
  const [nx, ny, nz] = n;
  const v = new Float32Array(nx * ny * nz);
  const at = (a, b, c) => a + nx * (b + ny * c);
  const K = 5, far = ((K - 1) / 2) * cell * 1.74 * 1.5 + cell * 2;
  for (let c = 0; c < nz; c += K) for (let b = 0; b < ny; b += K) for (let a = 0; a < nx; a += K) {
    const m = (K - 1) / 2, d = f(lo[0] + (a + m) * cell, lo[1] + (b + m) * cell, lo[2] + (c + m) * cell);
    const skip = Math.abs(d) > far; // a small cube far from the surface: all inside or all outside
    for (let k = c; k < Math.min(nz, c + K); k++) for (let j = b; j < Math.min(ny, b + K); j++) for (let i = a; i < Math.min(nx, a + K); i++) v[at(i, j, k)] = skip ? d : f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  }
  const id = new Int32Array(nx * ny * nz).fill(-1);
  const pos = [];
  const corner = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const edges = [];
  for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) edges.push([a, a | b]);
  const g = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0;
    for (let c = 0; c < 8; c++) {
      const o = corner[c];
      g[c] = v[at(i + o[0], j + o[1], k + o[2])];
      if (g[c] < 0) mask |= 1 << c;
    }
    if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, m = 0;
    for (const [a, b] of edges) {
      if ((g[a] < 0) === (g[b] < 0)) continue;
      const t = g[a] / (g[a] - g[b]), A = corner[a], B = corner[b];
      sx += A[0] + (B[0] - A[0]) * t; sy += A[1] + (B[1] - A[1]) * t; sz += A[2] + (B[2] - A[2]) * t;
      m++;
    }
    id[at(i, j, k)] = pos.length / 3;
    pos.push(lo[0] + (i + sx / m) * cell, lo[1] + (j + sy / m) * cell, lo[2] + (k + sz / m) * cell);
  }
  const idx = [];
  const quad = (a, b, c, d, flip) => (flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d));
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = v[at(i, j, k)] < 0;
    if (s !== v[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
    if (s !== v[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
    if (s !== v[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
  }
  const nor = new Array(pos.length);
  for (let i = 0; i < pos.length; i += 3) {
    let [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]];
    let gr;
    for (let r = 0; r < 4; r++) {
      gr = gradient(f, x, y, z);
      const d = Math.max(-cell * 0.6, Math.min(cell * 0.6, f(x, y, z) / Math.max(gr[3], 0.4)));
      x -= gr[0] * d; y -= gr[1] * d; z -= gr[2] * d;
    }
    pos[i] = x; pos[i + 1] = y; pos[i + 2] = z;
    nor[i] = gr[0]; nor[i + 1] = gr[1]; nor[i + 2] = gr[2];
  }
  return { pos, nor, idx };
}

// soft contact shade: how closed-in a point is by the whole body
export function openness(all, x, y, z, nx, ny, nz) {
  let o = 0, w = 1;
  for (let i = 1; i <= 5; i++) {
    const h = 0.045 * i;
    o += w * Math.max(0, h - all(x + nx * h, y + ny * h, z + nz * h));
    w *= 0.72;
  }
  return Math.max(0, 1 - 2.6 * o);
}
