// Geometry of a world map: solid ground out of boxes, and what a fighter can stand on. Pure numbers, no drawing.
// A box is { x0, x1, y0, y1 } in world units (a fighter is 1.9 tall), a floor { x0, x1, y }.

export const HEAD_ROOM = 2.2; // a place lower than this is no place to stand in
const EPS = 1e-6;

const cuts = (values) => [...new Set(values)].sort((a, b) => a - b);
const holds = (r, x, y) => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1;

// ops: ["add" | "cut" | "dig", box] in order, as with clay: a later one wins. "cut" makes a hollow (a cave, an arch: there
// is a wall behind it), "dig" takes ground away under the open sky. Returns the solid boxes that are left, as few as it
// can, or with kind "cut" the hollows.
export function sculpt(ops, kind = "add") {
  const xs = cuts(ops.flatMap(([, r]) => [r.x0, r.x1]));
  const ys = cuts(ops.flatMap(([, r]) => [r.y0, r.y1]));
  const boxes = [];
  let open = []; // boxes of the row below that can still grow
  for (let j = 0; j + 1 < ys.length; j += 1) {
    const y = (ys[j] + ys[j + 1]) / 2;
    const row = [];
    for (let i = 0; i + 1 < xs.length; i += 1) {
      const x = (xs[i] + xs[i + 1]) / 2;
      const last = ops.findLast(([, r]) => holds(r, x, y));
      if (last?.[0] !== kind) continue;
      if (kind === "cut" && !ops.some(([k, r]) => k === "add" && holds(r, x, y))) continue;
      const before = row.at(-1);
      if (before && before.x1 === xs[i]) before.x1 = xs[i + 1];
      else row.push({ x0: xs[i], x1: xs[i + 1], y0: ys[j], y1: ys[j + 1] });
    }
    open = row.map((r) => {
      const below = open.find((b) => b.x0 === r.x0 && b.x1 === r.x1 && b.y1 === r.y0);
      if (below) {
        below.y1 = r.y1;
        return below;
      }
      boxes.push(r);
      return r;
    });
  }
  return boxes;
}

// Takes the parts (list of [x0, x1]) out of the stretch x0..x1.
export function without(x0, x1, parts) {
  let left = [[x0, x1]];
  for (const [a, b] of parts) left = left.flatMap(([p, q]) => (b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]].filter(([u, v]) => v - u > EPS)));
  return left;
}

// The tops of the boxes on which a fighter has room to stand, joined where they meet.
export function topsOf(boxes, room = HEAD_ROOM) {
  const pieces = boxes.flatMap((r) => {
    const over = boxes.filter((o) => o !== r && o.y1 > r.y1 + EPS && o.y0 < r.y1 + room - EPS).map((o) => [o.x0, o.x1]);
    return without(r.x0, r.x1, over).map(([x0, x1]) => ({ x0, x1, y: r.y1 }));
  }).sort((a, b) => a.y - b.y || a.x0 - b.x0);
  const floors = [];
  for (const p of pieces) {
    const last = floors.at(-1);
    if (last && last.y === p.y && Math.abs(last.x1 - p.x0) < EPS) last.x1 = p.x1;
    else floors.push({ ...p });
  }
  return floors;
}

// A floor, cut where solid ground stands on it or leaves no room over it.
export function clearFloor(floor, boxes, room = HEAD_ROOM) {
  const over = boxes.filter((o) => o.y1 > floor.y + EPS && o.y0 < floor.y + room - EPS).map((o) => [o.x0, o.x1]);
  return without(floor.x0, floor.x1, over).map(([x0, x1]) => ({ ...floor, x0, x1 }));
}

// True when a solid box touches the box.
export const meets = (boxes, r) => boxes.some((o) => o.x0 < r.x1 - EPS && o.x1 > r.x0 + EPS && o.y0 < r.y1 - EPS && o.y1 > r.y0 + EPS);

// Free height over (x, y), up to `most`: to the next solid ground.
export const roomOver = (boxes, x, y, most = 20) => boxes.reduce((h, o) => (x > o.x0 && x < o.x1 && o.y0 >= y - EPS ? Math.min(h, o.y0 - y) : h), most);

// The mirror image of a thing with x, or with x0 and x1. A thing in the middle is its own image.
export function flip(o) {
  const out = { ...o };
  if ("ax" in o) return { ...o, ax: -o.ax, bx: -o.bx }; // a ride goes from a to b
  if ("x" in o) out.x = o.x === 0 ? 0 : -o.x;
  if ("x0" in o) Object.assign(out, { x0: o.x1 === 0 ? 0 : -o.x1, x1: o.x0 === 0 ? 0 : -o.x0 });
  return out;
}
const middle = (o) => {
  if ("ax" in o) return false;
  return "x" in o ? o.x === 0 : Math.abs(o.x0 + o.x1) < EPS;
};
export const both = (list) => list.flatMap((o) => (middle(o) ? [o] : [o, flip(o)]));
export const bothOps = (ops) => ops.flatMap(([kind, r]) => both([r]).map((b) => [kind, b]));
