// Things that every world has: doors, mushrooms, lifts, blocks. A world hands in its colours, and draws its own where the
// shape matters too. A thing is { size: [width, height] in units, draw(g, { d, variant }) } and stands on y = 0, x from
// -width / 2 to width / 2.

import { darker, dot, fade, lighter, line, oval, poly, puff, rect, vertical } from "../paint.js";

export function things({ wood, frame, cap = "#e2483f", spots = "#fff3dc", metal = "#7c8798", trim = "#ffd24a", blocks }) {
  return {
    lamp: { size: [1.3, 2.2], bulb: 0.4, draw: drawLamp(metal) },
    post: { size: [1.6, 4.2], draw: drawPost(metal) },
    crate: { size: [1.4, 1.3], draw: drawCrate(wood) },
    lift: { size: [1, 1.1], top: 0.95, draw: drawLift(metal, trim) },
    pad: { size: [2.9, 1.5], top: 1.12, draw: drawPad(cap, spots) },
    door: { size: [2, 3], draw: drawDoor(wood, frame) },
    doorOpen: { size: [3, 3.4], draw: doorShine },
    block: { size: [1.66, 2.1], crumbs: blocks, draw: (g, { variant, d }) => drawBlock(g, blocks[variant], d) },
  };
}

// The bulb hangs 0.4 over the lower end.
function drawLamp(metal) {
  return (g) => {
    line(g, [[0, 2.2], [0, 0.95]], 0.07, darker(metal, 0.45));
    poly(g, [[-0.5, 0.45], [-0.17, 0.98], [0.17, 0.98], [0.5, 0.45]], metal);
    poly(g, [[-0.5, 0.45], [-0.17, 0.98], [-0.06, 0.98], [-0.24, 0.45]], lighter(metal, 0.4));
    line(g, [[-0.5, 0.45], [0.5, 0.45]], 0.09, darker(metal, 0.4));
  };
}
function drawPost(metal) {
  return (g) => {
    rect(g, -0.32, 0.32, 0, 0.18, darker(metal, 0.4), 0.05);
    rect(g, -0.08, 0.08, 0, 3.5, darker(metal, 0.3), 0.04);
    rect(g, -0.08, -0.02, 0.1, 3.4, lighter(metal, 0.3));
    g.save();
    g.translate(0, 2.45);
    drawLamp(metal)(g);
    g.restore();
  };
}

export function drawCrate(wood) {
  return (g, { d }) => {
    rect(g, -0.56, 0.56, 0, 1.1, darker(wood, 0.35), 0.08);
    for (let i = 0; i < 3; i += 1) {
      rect(g, -0.5, 0.5, 0.07 + i * 0.34, 0.36 + i * 0.34, vertical(g, 0.07 + i * 0.34, 0.36 + i * 0.34, [lighter(wood, 0.25), wood]), 0.04);
      line(g, [[-0.4 + d.next() * 0.2, 0.2 + i * 0.34], [0.1 + d.next() * 0.3, 0.22 + i * 0.34]], 0.025, fade("#000000", 0.25));
    }
    for (const x of [-0.46, 0.46]) rect(g, x - 0.1, x + 0.1, 0, 1.1, vertical(g, 0, 1.1, [lighter(wood, 0.4), darker(wood, 0.1)]), 0.04);
    for (const x of [-0.46, 0.46]) for (const y of [0.14, 0.96]) dot(g, x, y, 0.035, darker(wood, 0.6));
    line(g, [[-0.54, 1.09], [0.54, 1.09]], 0.05, lighter(wood, 0.65));
  };
}

function drawLift(metal, trim) {
  return (g) => {
    rect(g, -0.5, 0.5, 0.52, 0.95, vertical(g, 0.5, 0.95, [lighter(metal, 0.45), metal, darker(metal, 0.45)]), 0.08);
    g.save();
    g.beginPath();
    g.rect(-0.5, 0.52, 1, 0.16);
    g.clip();
    for (let x = -0.6; x < 0.6; x += 0.12) poly(g, [[x, 0.5], [x + 0.06, 0.5], [x + 0.1, 0.7], [x + 0.04, 0.7]], trim);
    g.restore();
    rect(g, -0.5, 0.5, 0.87, 0.95, lighter(metal, 0.75), 0.03);
    rect(g, -0.06, 0.06, 0.15, 0.52, darker(metal, 0.4));
    rect(g, -0.16, 0.16, 0.05, 0.22, darker(metal, 0.2), 0.05);
  };
}

function drawBlock(g, color, d) {
  rect(g, -0.79, 0.79, 0.02, 2.04, vertical(g, 0, 2, [lighter(color, 0.3), color, darker(color, 0.25)]), 0.16);
  for (let i = 0; i < 7; i += 1) oval(g, -0.6 + d.next() * 1.2, 0.2 + d.next() * 1.6, 0.05 + d.next() * 0.12, 0.04 + d.next() * 0.08, fade(darker(color, 0.3), 0.5));
  line(g, [[-0.66, 1.98], [0.66, 1.98]], 0.07, fade("#ffffff", 0.7));
}

export function drawPad(cap, spots) {
  return (g) => {
    rect(g, -0.28, 0.28, 0, 0.7, "#e8dcc8", 0.12);
    g.beginPath();
    g.moveTo(-1.3, 0.55);
    g.bezierCurveTo(-1.35, 1.25, -0.7, 1.45, 0, 1.45);
    g.bezierCurveTo(0.7, 1.45, 1.35, 1.25, 1.3, 0.55);
    g.quadraticCurveTo(0, 0.35, -1.3, 0.55);
    g.fillStyle = vertical(g, 0.4, 1.45, [lighter(cap, 0.35), cap, darker(cap, 0.35)]);
    g.fill();
    for (const [x, y, r] of [[-0.75, 0.95, 0.17], [-0.15, 1.15, 0.22], [0.55, 1.0, 0.19], [0.95, 0.75, 0.1], [0.1, 0.72, 0.1]]) oval(g, x, y, r, r * 0.8, spots);
  };
}

export function drawDoor(wood, frame) {
  return (g, { variant }) => {
    const hue = DOOR_HUES[variant % DOOR_HUES.length];
    g.beginPath();
    g.moveTo(-0.95, 0);
    g.lineTo(-0.95, 1.9);
    g.bezierCurveTo(-0.95, 3.15, 0.95, 3.15, 0.95, 1.9);
    g.lineTo(0.95, 0);
    g.closePath();
    g.fillStyle = frame;
    g.fill();
    g.save();
    g.translate(0, -0.02);
    g.scale(0.8, 0.9);
    g.fillStyle = hue;
    g.beginPath();
    g.moveTo(-0.95, 0);
    g.lineTo(-0.95, 1.9);
    g.bezierCurveTo(-0.95, 3.15, 0.95, 3.15, 0.95, 1.9);
    g.lineTo(0.95, 0);
    g.closePath();
    g.fill();
    g.clip();
    for (const x of [-0.45, 0.02, 0.48]) line(g, [[x, 0], [x, 3]], 0.05, fade("#000000", 0.35));
    line(g, [[-1, 0.7], [1, 0.7]], 0.16, fade(wood, 0.9));
    line(g, [[-1, 2], [1, 2]], 0.16, fade(wood, 0.9));
    g.restore();
    sign(g, 0, 1.45, variant, 0.3);
    dot(g, 0.52, 1.05, 0.09, "#ffe2a0");
  };
}
// Two doors with the same colour and the same sign belong together.
export const DOOR_HUES = ["#d2574e", "#3f8fd6", "#57ad5b", "#c98a2e", "#9b62cf", "#d6699f", "#35a7a0", "#8a94a8", "#b8b23c", "#6b6fd8", "#d07a3c", "#4aa3c9"];
export function sign(g, x, y, i, r, color = "#fff6dc") {
  g.save();
  g.translate(x, y);
  g.fillStyle = g.strokeStyle = color;
  g.lineWidth = r * 0.32;
  g.beginPath();
  const star = (n, inner) => { for (let k = 0; k < n * 2; k += 1) { const a = Math.PI / 2 + (k * Math.PI) / n, q = k % 2 ? r * inner : r; g[k ? "lineTo" : "moveTo"](Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); };
  const kinds = [
    () => star(5, 0.45), () => { g.arc(0, 0, r * 0.75, 0, 7); g.fill(); }, () => star(3, 0.5), () => star(4, 0.4),
    () => { g.arc(0, 0, r * 0.7, 0, 7); g.stroke(); }, () => { g.moveTo(0, -r); g.bezierCurveTo(-r * 1.6, 0.1 * r, -r * 0.7, r * 1.2, 0, r * 0.4); g.bezierCurveTo(r * 0.7, r * 1.2, r * 1.6, 0.1 * r, 0, -r); g.fill(); },
    () => { g.rect(-r * 0.65, -r * 0.65, r * 1.3, r * 1.3); g.fill(); }, () => { g.moveTo(-r, 0); g.lineTo(r, 0); g.moveTo(0, -r); g.lineTo(0, r); g.stroke(); },
    () => { g.arc(0, 0, r * 0.85, 0.9, 5.4); g.arc(r * 0.45, 0, r * 0.62, 5, 1.3, true); g.fill(); }, () => star(6, 0.6),
    () => { g.moveTo(-r, -r * 0.6); g.lineTo(0, r * 0.7); g.lineTo(r, -r * 0.6); g.stroke(); }, () => { for (const k of [-0.6, 0.6]) { g.moveTo(k * r + r * 0.35, 0); g.arc(k * r, 0, r * 0.35, 0, 7); } g.fill(); },
  ];
  kinds[i % kinds.length]();
  g.restore();
}
export function doorShine(g, { variant }) {
  const hue = DOOR_HUES[variant % DOOR_HUES.length];
  puff(g, 0, 1.4, 1.5, hue, 0.75, 1.15);
  g.save();
  g.translate(0, -0.02);
  g.beginPath();
  g.ellipse(0, 1.3, 0.62, 1.2, 0, 0, 7);
  g.fillStyle = fade(lighter(hue, 0.5), 0.35);
  g.fill();
  g.restore();
  sign(g, 0, 1.45, variant, 0.3, fade("#ffffff", 0.9));
}
